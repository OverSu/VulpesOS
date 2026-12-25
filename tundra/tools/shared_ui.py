# SPDX-License-Identifier: MPL-2.0
"""Shared Gaia payload used by full builds and private UI-only RAM updates."""
import io
import importlib.util
import lzma
import json
from pathlib import Path
import stat
import tarfile
from tundra import ROOT, digest

_PROJECT = importlib.util.spec_from_file_location("vulpes_project", ROOT.parent/"tools/project.py")
project = importlib.util.module_from_spec(_PROJECT)
_PROJECT.loader.exec_module(project)


def differential_payload(payload, system_root):
    """Keep only files not already identical in the immutable system image."""
    root = Path(system_root).resolve()
    output = io.BytesIO()
    omitted = 0
    with tarfile.open(fileobj=io.BytesIO(payload)) as source, tarfile.open(fileobj=output, mode='w') as target:
        for item in source:
            path = root / item.name
            if item.name.startswith('/') or '..' in Path(item.name).parts:
                raise ValueError('Unsafe shared UI path: ' + item.name)
            same = False
            data = source.extractfile(item).read() if item.isfile() else None
            if path.parent.resolve().is_relative_to(root):
                if item.isfile() and path.is_file() and not path.is_symlink():
                    same = path.read_bytes() == data and stat.S_IMODE(path.stat().st_mode) == item.mode
                elif item.issym() and path.is_symlink():
                    same = str(path.readlink()) == item.linkname
            if same:
                omitted += 1
            else:
                target.addfile(item, io.BytesIO(data) if data is not None else None)
    return compress_archive(output.getvalue()), omitted


def compress_archive(payload):
    """Keep the language dictionaries within Sargo's 64 MiB boot partition.

    The ramdisk uses BusyBox tar -xJf; the outer cpio remains gzip for the kernel.
    """
    return lzma.compress(payload, preset=9)


def selected_files():
    sources = [ROOT.parent/'gaia/apps'/app/name
               for app, names in project.SOURCE_OVERRIDES.items() for name in names]
    return [*sources,*sorted((ROOT.parent/'host').rglob('*')),
                *sorted((ROOT.parent/'services').rglob('*.mjs')),
                *sorted((ROOT/'mms-codec').glob('*')),
                *sorted((ROOT.parent/'assets/webapps/marketplace.gaiamobile.org').rglob('*')),
                ROOT.parent/'assets/webapps/system.gaiamobile.org/style/system/system.css',
                ROOT.parent/'assets/webapps/system.gaiamobile.org/style/system/initlogo.css',
                ROOT.parent/'assets/webapps/system.gaiamobile.org/js/airplane_mode.js',
                ROOT.parent/'assets/webapps/costcontrol.gaiamobile.org/gaia_build_defer_index.js',
                ROOT.parent/'assets/webapps/settings.gaiamobile.org/js/panels/simpin/panel.js',
                ROOT.parent/'assets/webapps/settings.gaiamobile.org/js/panels/simpin_dialog/panel.js',
                ROOT.parent/'assets/webapps/settings.gaiamobile.org/style/simcard.css',
                ROOT.parent/'tools/installed_apps.py',
                *sorted((ROOT.parent/'gaia/shared/elements/vulpes-fonts').rglob('*')),
                *sorted((ROOT.parent/'overrides').rglob('*')),
                ROOT.parent/'assets/webapps/communications.gaiamobile.org/contacts/js/views/form.js',
                ROOT.parent/'assets/webapps/communications.gaiamobile.org/contacts/js/contacts.js',
                ROOT.parent/'assets/webapps/communications.gaiamobile.org/contacts/js/activities.js',
                ROOT.parent/'assets/webapps/communications.gaiamobile.org/dialer/index.html',
                ROOT.parent/'assets/webapps/settings.gaiamobile.org/js/panels/sound/panel.js',
                ROOT.parent/'assets/webapps/communications.gaiamobile.org/dialer/js/call_log.js',
                ROOT.parent/'assets/webapps/communications.gaiamobile.org/dialer/gaia_build_defer_index.js',
                *(ROOT.parent/'assets/webapps/gallery.gaiamobile.org'/name for name in (
                    'js/frame_scripts.js','gaia_build_defer_open.js','open.html',
                    'style/open.css','shared/js/media/media_frame.js')),
                ROOT.parent/'assets/webapps/clock.gaiamobile.org/js/panels/alarm_edit/main.js',
                ROOT.parent/'assets/webapps/clock.gaiamobile.org/js/panels/timer/main.js',
                ROOT.parent/'assets/webapps/clock.gaiamobile.org/js/panels/stopwatch/main.js',
                *(ROOT.parent/'assets/webapps'/f'{name}.gaiamobile.org/manifest.webapp'
                  for name in ('search', 'camera', 'gallery', 'video')),
                ROOT.parent/'assets/webapps/homescreen.gaiamobile.org/gaia_build_defer_index.js',
                ROOT.parent/'assets/webapps/settings.gaiamobile.org/index.html',
                ROOT.parent/'assets/webapps/settings.gaiamobile.org/js/panels/about_more_info/panel.js',
                ROOT.parent/'assets/webapps/settings.gaiamobile.org/js/panels/root/panel.js',
                ROOT.parent/'assets/webapps/settings.gaiamobile.org/js/firefox_accounts/menu_loader.js',
                ROOT.parent/'assets/webapps/settings.gaiamobile.org/js/telephony_settings.js',
                ROOT.parent/'assets/webapps/settings.gaiamobile.org/resources/open_source_license.html',
                ROOT.parent/'assets/webapps/settings.gaiamobile.org/resources/obtaining_source_code.html',
                ROOT.parent/'assets/webapps/settings.gaiamobile.org/js/panels/app_permissions_list/panel.js',
                ROOT.parent/'assets/webapps/settings.gaiamobile.org/js/panels/screen_lock_passcode/panel.js',
                ROOT.parent/'assets/webapps/verticalhome.gaiamobile.org/gaia_build_defer_index.js',
                ROOT.parent/'assets/webapps/verticalhome.gaiamobile.org/js/init.json',
                ROOT.parent/'gaia/apps/verticalhome/js/sources/application.js',
                ROOT.parent/'assets/webapps/wallpaper.gaiamobile.org/style/wallpaper.css',
                ROOT.parent/'assets/webapps/wallpaper.gaiamobile.org/resources/list.json',
                ROOT.parent/'assets/webapps/ringtones.gaiamobile.org/gaia_build_defer_pick.js',
                ROOT.parent/'assets/webapps/ringtones.gaiamobile.org/gaia_build_defer_manage.js',
                ROOT.parent/'assets/webapps/ringtones.gaiamobile.org/js/tone_player.js',
                ROOT.parent/'tools/project.py',
                ROOT.parent/'tools/serve-gaia.py',
                ROOT.parent/'release.json', ROOT.parent/'tests/ProbeChild.sys.mjs',
                ROOT/'droidian/probe.sys.mjs', ROOT/'droidian/rotation.py', ROOT/'droidian/session.py']


def build_payload():
    buffer = io.BytesIO()
    hashes = {}
    def owned(info):
        info.uid = info.gid = 0
        info.uname = info.gname = 'root'
        info.mtime = 0
        return info
    with tarfile.open(fileobj=buffer, mode='w') as archive:
        stamp = project.build_info(ROOT.parent)
        if stamp["timestamp"] is not None:
            data = json.dumps(stamp).encode()
            info = tarfile.TarInfo("opt/vulpes/assets/source-revision.json")
            info.size = len(data)
            archive.addfile(owned(info), io.BytesIO(data))
        for path in selected_files():
            if not path.is_file():
                continue
            relative = str(path.relative_to(ROOT.parent))
            target = 'trial/' + path.name if path in (ROOT/'droidian/probe.sys.mjs', ROOT/'droidian/rotation.py', ROOT/'droidian/session.py') else relative
            if path.suffix.lower() == '.md':
                if path.stem.lower() not in ('license', 'copying', 'notice'):
                    continue
                target = target[:-3]
            archive.add(path, arcname='opt/vulpes/' + target, filter=owned)
            hashes[relative] = digest(path)
    return compress_archive(buffer.getvalue()), hashes
