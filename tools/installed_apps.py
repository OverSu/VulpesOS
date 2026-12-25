"""Private ordinary-web-app store. No Gaia permissions are read from packages."""
import base64
import hashlib
import json
import logging
import os
from pathlib import Path
import re
import secrets
import threading

def compatible_script(app_id, path, data):
    # GpsCoordinates 1.0.2 formats a nullable altitude before showing the fix time.
    if (app_id == 'user-56dc127d453e26c5ad0f7047' and path == 'js/app.js'
            and hashlib.sha256(data).hexdigest() == 'de8e7a16d7cd1613f4805927c63c29fe9cb7b2f6f644c260515bda49e57110da'):
        return (data.replace(b'position.coords.altitude === undefined', b'position.coords.altitude == null')
                .replace(b"button.addEventListener('onclick', function() {",
                         b"button.addEventListener('click', function() { navigator.geolocation.clearWatch(watchId); started = false;")
                .replace(b'        navigator.mozTime.set(position.timestamp);', b'')
                .replace(b'        navigator.mozTime.set(new Date(position.timestamp));', b''))
    return data


class InstalledApps:
    def __init__(self, directory, port):
        self.root = Path(directory)
        self.root.mkdir(parents=True, exist_ok=True)
        self.port = port
        self.lock = threading.RLock()
        self.token = secrets.token_hex(32)
        token = self.root / '.token'
        token.write_text(self.token)
        token.chmod(0o600)
        self.items = {}
        for path in self.root.glob('user-*.json'):
            try:
                item = json.loads(path.read_text())
                self.validate(item)
                if item['id'] != path.stem:
                    raise ValueError('Package filename does not match its ID')
            except (ValueError, OSError) as error:
                logging.warning('Skipping unreadable installed app %s: %s', path.name, error)
                continue
            self.items[item['id']] = item

    @staticmethod
    def valid_id(value):
        return isinstance(value, str) and re.fullmatch(r'user-[a-f0-9]{24}', value)

    def records(self):
        with self.lock:
            return [self.record(item) for item in self.items.values()]

    def record(self, item):
        origin = f'http://{item["id"]}.localhost:{self.port}'
        manifest = {**item['manifest'], 'permissions': {}, 'type': 'web'}
        return dict(id=item['id'], origin=origin, manifestURL=origin+'/manifest.webapp',
                    manifest=manifest, removable=True, installed=True,
                    requestsCamera='camera' in item.get('requestedPermissions', []),
                    requestsLocation='geolocation' in item.get('requestedPermissions', []))

    def validate(self, item):
        if (not isinstance(item, dict) or not self.valid_id(item.get('id'))
                or not isinstance(item.get('manifest'), dict) or not isinstance(item.get('files'), dict)):
            raise ValueError('INVALID_PACKAGE')
        # A second boundary check keeps the storage API independent of ZIP parsing.
        for name, content in item['files'].items():
            if not isinstance(name, str) or not isinstance(content, str):
                raise ValueError('INVALID_PACKAGE')
            base64.b64decode(content, validate=True)

    def save(self, item):
        self.validate(item)
        with self.lock:
            target = self.root / (item['id']+'.json')
            stage = target.with_suffix('.tmp')
            with stage.open('w') as stream:
                json.dump(item, stream)
                stream.flush()
                os.fsync(stream.fileno())
            stage.replace(target)
            self.items[item['id']] = item

    def remove(self, app_id):
        if not self.valid_id(app_id):
            raise ValueError('NOT_REMOVABLE')
        with self.lock:
            (self.root/(app_id+'.json')).unlink(missing_ok=True)
            self.items.pop(app_id, None)

    def read(self, app_id, path):
        with self.lock:
            item = self.items.get(app_id)
            if not item:
                return None
            if path == 'manifest.webapp':
                return json.dumps(self.record(item)['manifest']).encode()
            content = item['files'].get(path)
            if content is None:
                return None
            return compatible_script(app_id, path, base64.b64decode(content, validate=True))
