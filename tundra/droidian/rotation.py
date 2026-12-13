# SPDX-License-Identifier: MPL-2.0
"""Follow the chassis sensor on the built-in Wayland screen."""
import json
from pathlib import Path
import subprocess
import sys

TRANSFORM = {'normal': 'normal', 'left-up': '90', 'bottom-up': '180', 'right-up': '270'}


def internal_output(outputs):
    panels = [output for output in outputs if output['enabled'] and
              output['name'].upper().startswith(('DSI-', 'EDP-', 'LVDS-', 'HWCOMPOSER-'))]
    return panels[0] if len(panels) == 1 else None


def main(settings):
    from gi.repository import Gio, GLib

    native = Path('/etc/tundra/sargo-orientation.py').exists()
    state = Path('/run/tundra/display-orientation')
    proxy = None if native else Gio.DBusProxy.new_for_bus_sync(Gio.BusType.SYSTEM, Gio.DBusProxyFlags.NONE,
        None, 'net.hadess.SensorProxy', '/net/hadess/SensorProxy', 'net.hadess.SensorProxy', None)
    if not native and not proxy.get_name_owner():
        return
    claimed = False

    def update(*_):
        nonlocal claimed
        try:
            locked = json.loads(settings.read_text()).get('screen.orientation.lock', False) if settings.exists() else False
            available = proxy and proxy.get_cached_property('HasAccelerometer')
            needed = bool(available and available.unpack() and not locked)
            if needed != claimed:
                proxy.call_sync('ClaimAccelerometer' if needed else 'ReleaseAccelerometer', None,
                                Gio.DBusCallFlags.NONE, 3000, None)
                claimed = needed
            orientation = proxy and proxy.get_cached_property('AccelerometerOrientation')
            transform = TRANSFORM.get(orientation.unpack()) if claimed and orientation else None
            if native and not locked and state.exists():
                transform = TRANSFORM.get(state.read_text().strip())
            if transform:
                outputs = json.loads(subprocess.check_output(['wlr-randr', '--json'], timeout=3))
                panel = internal_output(outputs)
                if panel and panel['transform'] != transform:
                    subprocess.run(['wlr-randr', '--output', panel['name'], '--transform', transform],
                                   check=True, timeout=3)
        except (OSError, ValueError, GLib.Error, subprocess.SubprocessError) as error:
            print(f'Orientation: {error}', file=sys.stderr, flush=True)

    def settings_changed(_monitor, file, other, _event):
        if any(f and f.get_path() == str(settings) for f in (file, other)):
            update()

    monitor = Gio.File.new_for_path(str(settings.parent)).monitor_directory(Gio.FileMonitorFlags.WATCH_MOVES, None)
    monitor.connect('changed', settings_changed)
    if native:
        # Watch the directory so atomic state replacements keep notifying us.
        state_monitor = Gio.File.new_for_path(str(state.parent)).monitor_directory(Gio.FileMonitorFlags.WATCH_MOVES, None)
        state_monitor.connect('changed', lambda m, f, other, event: update()
                              if any(p and p.get_path() == str(state) for p in (f, other)) else None)
    else:
        proxy.connect('g-properties-changed', update)
    update()
    GLib.MainLoop().run()


if __name__ == '__main__':
    main(Path(sys.argv[1]))
