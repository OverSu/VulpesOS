#!/usr/bin/env python3
"""Read one fresh Sargo GNSS fix. stdout is a private pipe to the Settings broker."""
import argparse
import json
import math
import time
import threading

from gi.repository import Gio, GLib


def position(allow_approximate=False):
    service = 'org.freedesktop.GeoClue2'
    bus = Gio.bus_get_sync(Gio.BusType.SYSTEM, None)

    def call(path, interface, method, args=None):
        reply = bus.call_sync(service, path, interface, method, args, None,
                              Gio.DBusCallFlags.NONE, 5000, None)
        return reply.unpack()

    manager = '/org/freedesktop/GeoClue2/Manager'
    # Tundra has no desktop session agent. GeoClue queues even allowlisted
    # clients until an agent for this uid announces its accuracy level.
    xml = """<node><interface name="org.freedesktop.GeoClue2.Agent">
      <property name="MaxAccuracyLevel" type="u" access="read"/>
      <method name="AuthorizeApp"><arg type="s" direction="in"/><arg type="u" direction="in"/>
      <arg type="b" direction="out"/><arg type="u" direction="out"/></method>
    </interface></node>"""
    agent = Gio.DBusNodeInfo.new_for_xml(xml)
    def authorize(conn, sender, path, iface, method, params, invocation):
        # The broker's own client is explicitly configured. Never approve
        # requests from other applications on behalf of the phone owner.
        invocation.return_value(GLib.Variant('(bu)', (False, 0)))

    bus.register_object('/org/freedesktop/GeoClue2/Agent', agent.interfaces[0], authorize,
                        lambda *_: GLib.Variant('u', 8), None)
    loop = GLib.MainLoop()
    threading.Thread(target=loop.run, daemon=True).start()
    call(manager, service + '.Manager', 'AddAgent', GLib.Variant('(s)', ('org.vulpes.LocationAgent',)))
    client, = call(manager, service + '.Manager', 'GetClient')
    properties = 'org.freedesktop.DBus.Properties'
    interface = service + '.Client'
    for name, value in [('DesktopId', GLib.Variant('s', 'org.vulpes.Settings')),
                        ('RequestedAccuracyLevel', GLib.Variant('u', 8))]:
        call(client, properties, 'Set', GLib.Variant('(ssv)', (interface, name, value)))
    start = int(time.time())
    call(client, interface, 'Start')
    try:
        until = time.monotonic() + 120
        while time.monotonic() < until:
            path, = call(client, properties, 'Get', GLib.Variant('(ss)', (interface, 'Location')))
            if path != '/':
                data, = call(path, properties, 'GetAll', GLib.Variant('(s)', (service + '.Location',)))
                latitude, longitude, accuracy = (data[key] for key in ('Latitude', 'Longitude', 'Accuracy'))
                # Older GeoClue builds can return GeoIP even with Wi-Fi and cell sources disabled.
                # Keep the client running while the GNSS receiver acquires satellites.
                source = data.get('Description', '').casefold()
                satellite = any(name in source for name in ('hybris', 'gnss', 'gps'))
                if (allow_approximate or satellite) and (data['Timestamp'][0] >= start and -90 <= latitude <= 90 and -180 <= longitude <= 180
                        and math.isfinite(accuracy) and accuracy >= 0):
                    altitude = data.get('Altitude')
                    return dict(state='ok', latitude=latitude, longitude=longitude, accuracy=accuracy,
                                altitude=altitude if altitude is not None and math.isfinite(altitude)
                                and altitude > -1e300 else None, timestamp=data['Timestamp'][0] * 1000)
            time.sleep(1)
        return dict(state='timeout')
    finally:
        call(client, interface, 'Stop')


if __name__ == '__main__':
    try:
        parser = argparse.ArgumentParser()
        parser.add_argument('--allow-approximate', action='store_true')
        result = position(parser.parse_args().allow_approximate)
    except GLib.Error as error:
        status = Gio.DBusError.get_remote_error(error) or ''
        result = dict(state='providerDenied' if status.endswith(('AccessDenied', 'NotAuthorized')) else 'unavailable')
    print(json.dumps(result, allow_nan=False))
