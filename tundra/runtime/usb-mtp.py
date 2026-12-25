#!/usr/bin/env python3
# SPDX-License-Identifier: MPL-2.0
"""Add an opt-in MTP function alongside the Sargo maintenance link."""
from pathlib import Path
import dbus
import os
import shutil
import signal
import subprocess
import time

GADGET = Path('/sys/kernel/config/usb_gadget/tundra')
ENDPOINTS = Path('/run/tundra-mtp/endpoints')
SHARE = Path('/home/droidian/Downloads/USB')


def main():
    stopped = False
    def stop(*_):
        nonlocal stopped
        stopped = True
    signal.signal(signal.SIGTERM, stop)
    function = GADGET / 'functions/ffs.mtp'
    link = GADGET / 'configs/c.1/mtp'
    udc = GADGET / 'UDC'
    controller = udc.read_text().strip()
    if not controller:
        controllers = list(Path('/sys/class/udc').iterdir())
        if len(controllers) != 1:
            raise RuntimeError('USB controller unavailable')
        controller = controllers[0].name
    # Resolve each user-writable directory without following symlinks.
    flags = os.O_DIRECTORY | os.O_NOFOLLOW
    home = os.open(SHARE.parent.parent, flags)
    try:
        try:
            os.mkdir('Downloads', mode=0o700, dir_fd=home)
            created = True
        except FileExistsError:
            created = False
        downloads = os.open('Downloads', flags, dir_fd=home)
        try:
            if created:
                os.fchown(downloads, 32011, 32011)
            try:
                os.mkdir(SHARE.name, mode=0o700, dir_fd=downloads)
            except FileExistsError:
                pass
            share_fd = os.open(SHARE.name, flags, dir_fd=downloads)
            os.fchown(share_fd, 32011, 32011)
        finally:
            os.close(downloads)
    finally:
        os.close(home)
    # Give the network interface its maintenance address again after the
    # controller re-enumerates. NetworkManager owns it during tethering.
    def restore_network():
        for _ in range(20):
            interface = next((name for name in ('rndis0','usb0')
                              if Path('/sys/class/net', name).exists()), None)
            if interface:
                subprocess.run(['ip','link','set',interface,'up'], check=True)
                subprocess.run(['ip','address','replace','10.15.19.82/24','dev',interface], check=True)
                return
            time.sleep(.1)
    ENDPOINTS.mkdir(exist_ok=True)
    function.mkdir(exist_ok=True)
    bindings = []
    mounted = False
    responder = None
    manager = dbus.Interface(dbus.SystemBus().get_object(
        'org.freedesktop.login1', '/org/freedesktop/login1'), 'org.freedesktop.login1.Manager')
    def inhibit_idle():
        return manager.Inhibit('idle', 'Vulpes USB', 'Transfert de fichiers USB', 'block').take()
    usb_state = Path('/sys/class/udc', controller, 'state')
    idle_lock = None
    changed = False
    try:
        idle_lock = inhibit_idle()
        subprocess.run(['mount', '-t', 'functionfs', '-o', 'uid=32011,gid=32011',
                        'mtp', str(ENDPOINTS)], check=True)
        mounted = True
        # Only the exchange directory and the USB endpoints are visible to
        # the protocol daemon, including when a shared file is a symlink.
        jail = ENDPOINTS.parent / 'root'
        jail.mkdir(exist_ok=True)
        for dest, source in (
            ('umtprd', '/usr/bin/umtprd'),
            ('lib/ld-musl-aarch64.so.1', '/usr/lib/vulpes-mtp/ld-musl-aarch64.so.1'),
        ):
            target = jail / dest
            target.parent.mkdir(exist_ok=True)
            shutil.copyfile(source, target)
            target.chmod(0o755)
        for source, name in ((Path(f'/proc/{os.getpid()}/fd/{share_fd}'), 'exchange'), (ENDPOINTS, 'usb')):
            target = jail / name
            target.mkdir(exist_ok=True)
            subprocess.run(['mount', '--no-canonicalize', '--bind', str(source), str(target)], check=True)
            bindings.append(target)
        (jail / 'config').write_text('''storage "/exchange" "Vulpes USB" "rw"
manufacturer "Vulpes OS"
product "Vulpes OS - Pixel 3a"
no_inotify 1
interface "MTP"
usb_functionfs_mode 1
loop_on_disconnect 1
usb_dev_path "/usb/ep0"
usb_epin_path "/usb/ep1"
usb_epout_path "/usb/ep2"
usb_epint_path "/usb/ep3"
''')
        def isolate():
            os.chroot(jail)
            os.chdir('/')
            os.setgroups([])
            os.setgid(32011)
            os.setuid(32011)
        responder = subprocess.Popen(['/umtprd', '-conf', '/config'], preexec_fn=isolate, env={'LD_LIBRARY_PATH':'/lib'})
        for _ in range(50):
            if responder.poll() is not None or stopped:
                raise RuntimeError('MTP stopped during startup')
            if (ENDPOINTS / 'ep3').exists():
                break
            time.sleep(.1)
        else:
            raise RuntimeError('No MTP endpoints')
        if udc.read_text().strip():
            udc.write_text('\n')
            time.sleep(.5)  # Let the host observe removal of the old configuration.
        changed = True
        if link.is_symlink() and link.resolve() == function:
            link.unlink()
        (GADGET / 'strings/0x409/product').write_text('Vulpes OS - Pixel 3a')
        (GADGET / 'strings/0x409/manufacturer').write_text('Vulpes OS')
        link.symlink_to(function)
        udc.write_text(controller)
        restore_network()
        subprocess.run(['systemd-notify', '--ready'], check=True)
        while not stopped and responder.poll() is None:
            connected = usb_state.read_text().strip() == 'configured'
            if connected and idle_lock is None:
                idle_lock = inhibit_idle()
            elif not connected and idle_lock is not None:
                os.close(idle_lock)
                idle_lock = None
            time.sleep(.5)
        if not stopped:
            raise RuntimeError('MTP responder exited')
    finally:
        try:
            if changed:
                if udc.read_text().strip():
                    udc.write_text('\n')
                    time.sleep(.5)
                link.unlink(missing_ok=True)
                udc.write_text(controller)
                restore_network()
        finally:
            if idle_lock is not None:
                os.close(idle_lock)
            if responder is not None:
                responder.terminate()
                try:
                    responder.wait(timeout=3)
                except subprocess.TimeoutExpired:
                    responder.kill()
                    responder.wait()
            for mount in reversed(bindings):
                subprocess.run(['umount', str(mount)], check=True)
            if mounted:
                subprocess.run(['umount', str(ENDPOINTS)], check=True)
            os.close(share_fd)
            function.rmdir()


if __name__ == '__main__':
    main()
