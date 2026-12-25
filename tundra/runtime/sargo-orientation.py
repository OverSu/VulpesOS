#!/usr/bin/env python3
# SPDX-License-Identifier: MPL-2.0
"""Derive chassis orientation from the physical BMI160 accelerometer from the Sargo sensors HAL."""
import ctypes as C
import json
import math
import time
from pathlib import Path

PTR = C.c_void_p
ACCELEROMETER = 1


class Module(C.Structure):
    _fields_ = [('tag', C.c_uint32), ('module_api', C.c_uint16), ('hal_api', C.c_uint16),
                ('id', PTR), ('name', PTR), ('author', PTR), ('methods', PTR),
                ('dso', PTR), ('reserved', C.c_uint64 * 25), ('get_list', PTR)]


class Sensor(C.Structure):
    _fields_ = [('name', PTR), ('vendor', PTR), ('version', C.c_int), ('handle', C.c_int),
                ('type', C.c_int), ('range', C.c_float), ('resolution', C.c_float),
                ('power', C.c_float), ('delay', C.c_int), ('fifo_reserved', C.c_uint),
                ('fifo_max', C.c_uint), ('string_type', PTR), ('permission', PTR),
                ('max_delay', C.c_int64), ('flags', C.c_uint), ('reserved', PTR * 2)]


class Device(C.Structure):
    _fields_ = [('tag', C.c_uint32), ('version', C.c_uint32), ('module', PTR),
                ('reserved', C.c_uint64 * 12), ('close', PTR), ('activate', PTR),
                ('set_delay', PTR), ('poll', PTR), ('batch', PTR)]


class Event(C.Structure):
    _fields_ = [('size', C.c_int), ('handle', C.c_int), ('type', C.c_int), ('reserved', C.c_int),
                ('timestamp', C.c_int64), ('values', C.c_float * 16), ('tail', C.c_uint32 * 4)]


def invoke(address, types, *args):
    result = C.CFUNCTYPE(C.c_int, *types)(address)(*args)
    if result < 0:
        raise OSError(-result, 'Sargo sensors HAL')
    return result


def orientation(x, y, z):
    # Reject flat poses, diagonal transitions and large transient accelerations.
    dominant, minor = max(abs(x), abs(y)), min(abs(x), abs(y))
    if dominant < 7 or dominant < abs(z) * 1.3 or minor > dominant * 0.6 or dominant > 13:
        return None
    if abs(y) > abs(x):
        return 'normal' if y > 0 else 'bottom-up'
    return 'right-up' if x > 0 else 'left-up'


class RotationFilter:
    def __init__(self):
        self.candidate = None
        self.since = 0
        self.previous_stamp = None
        self.previous_orientation = None
        self.last_change = 0
        self.last = None

    def change(self, value, timestamp):
        gap = self.previous_stamp is None or not 0 <= timestamp - self.previous_stamp <= 3000000000
        self.previous_stamp = timestamp
        if value != self.candidate or gap:
            self.candidate, self.since = value, timestamp
        returning = value == self.previous_orientation and timestamp - self.last_change < 2500000000
        dwell = 1000000000 if returning else 400000000
        if value and value != self.last and timestamp - self.since >= dwell:
            self.previous_orientation, self.last_change = self.last, timestamp
            self.last = value
            return value
        return None


def magnetic_orientation(gravity, magnetic):
    """Gaia orientation angles relative to magnetic north (device axes)."""
    length = math.hypot(*gravity)
    if not 6 <= length <= 14:
        return None
    x, y, z = (v / length for v in gravity)
    mx, my, mz = magnetic
    east = (my*z - mz*y, mz*x - mx*z, mx*y - my*x)
    norm = math.hypot(*east)
    if not math.isfinite(norm) or norm < 1:
        return None
    ex, ey, ez = (v / norm for v in east)
    north_y = z*ex - x*ez
    if math.hypot(ey, north_y) < 0.01:
        return None
    alpha = math.degrees(math.atan2(-ey, north_y)) % 360
    beta = math.degrees(math.asin(max(-1, min(1, y))))
    gamma = math.degrees(math.atan2(-x, z))
    if abs(gamma) > 90:
        gamma += -180 if gamma > 0 else 180
        beta = (180 - beta + 180) % 360 - 180
        alpha = (alpha + 180) % 360
    return dict(alpha=alpha, beta=beta, gamma=gamma)


def main():
    module = C.POINTER(Module)()
    hardware = C.CDLL('libhardware.so.2')
    if hardware.hw_get_module(b'sensors', C.byref(module)) or not module:
        raise RuntimeError('Missing sensors module')
    sensors = C.POINTER(Sensor)()
    count = invoke(module.contents.get_list, [PTR, PTR], module, C.byref(sensors))
    handle = next(sensor.handle for sensor in sensors[:count] if sensor.type == ACCELEROMETER)
    magnet = next((s.handle for s in sensors[:count] if s.type == 2 and not (s.flags & 1)), None)
    magnetic = None
    compass_active = False
    light = next((s.handle for s in sensors[:count] if s.type == 5 and not (s.flags & 1)), None)
    lease = Path('/run/user/32011/vulpes-light-request')
    lux = Path('/run/tundra/display-lux')
    motion_lease = Path('/run/user/32011/vulpes-motion-request')
    motion_file = Path('/run/tundra/acceleration.json')
    motion_active = False
    light_active = False
    next_check = 0
    device = C.POINTER(Device)()
    invoke(PTR.from_address(module.contents.methods).value, [PTR, C.c_char_p, PTR], module, b'poll', C.byref(device))
    api = device.contents
    try:
        # Batch at 5 Hz. The non-wakeup accelerometer allows system suspend.
        invoke(api.batch, [PTR, C.c_int, C.c_int, C.c_int64, C.c_int64], device, handle, 0, 200000000, 0)
        invoke(api.activate, [PTR, C.c_int, C.c_int], device, handle, 1)
        events = (Event * 16)()
        state = Path('/run/tundra/display-orientation')
        rotations = RotationFilter()
        first_sample = True
        while True:
            count = invoke(api.poll, [PTR, PTR, C.c_int], device, events, len(events))
            check_leases = time.monotonic() >= next_check
            if check_leases:
                next_check = time.monotonic() + 1
                try:
                    requested = 0 <= time.time() - motion_lease.stat().st_mtime < 4
                except FileNotFoundError:
                    requested = False
                if requested != motion_active:
                    try:
                        invoke(api.batch, [PTR, C.c_int, C.c_int, C.c_int64, C.c_int64],
                               device, handle, 0, 40000000 if requested else 200000000, 0)
                    except OSError as error:
                        # Keep delivering samples at the last accepted rate.
                        print(f'Accelerometer rate change: {error}', flush=True)
                    motion_active = requested
                    motion_file.unlink(missing_ok=True)
            if magnet is not None and check_leases:
                try:
                    wanted = 0 <= time.time() - Path('/run/user/32011/vulpes-compass-request').stat().st_mtime < 4
                except FileNotFoundError:
                    wanted = False
                if wanted != compass_active:
                    try:
                        if wanted:
                            invoke(api.batch, [PTR, C.c_int, C.c_int, C.c_int64, C.c_int64], device, magnet, 0, 100000000, 0)
                        invoke(api.activate, [PTR, C.c_int, C.c_int], device, magnet, int(wanted))
                        compass_active = wanted
                    except OSError as error:
                        print(f'Magnetometer: {error}', flush=True)
                    magnetic = None
            if light is not None and check_leases:
                try:
                    wanted = time.time() - lease.stat().st_mtime < 15
                except FileNotFoundError:
                    wanted = False
                if wanted != light_active:
                    try:
                        if wanted:
                            invoke(api.batch, [PTR, C.c_int, C.c_int, C.c_int64, C.c_int64], device, light, 0, 500000000, 0)
                        invoke(api.activate, [PTR, C.c_int, C.c_int], device, light, int(wanted))
                    except OSError as error:
                        print(f'Ambient light sensor: {error}', flush=True)
                        light = None
                        light_active = False
                        lux.unlink(missing_ok=True)
                    else:
                        light_active = wanted
                        if not wanted:
                            lux.unlink(missing_ok=True)
            for event in events[:count]:
                if compass_active and event.handle == magnet and event.type == 2:
                    magnetic = (event.timestamp, tuple(event.values[:3]))
                    continue
                if light_active and event.handle == light and event.type == 5:
                    value = event.values[0]
                    if math.isfinite(value) and value >= 0:
                        tmp = lux.with_suffix('.tmp')
                        tmp.write_text(str(value))
                        tmp.replace(lux)
                    continue
                if event.handle != handle or event.type != ACCELEROMETER:
                    continue
                if first_sample:
                    print('BMI160 first sample (m/s²):', *event.values[:3], flush=True)
                    first_sample = False
                if motion_active and all(math.isfinite(v) for v in event.values[:3]):
                    sample = dict(stamp=str(event.timestamp), time=round(time.time()*1000),
                                  x=event.values[0], y=event.values[1], z=event.values[2])
                    if magnetic and abs(event.timestamp - magnetic[0]) < 500000000:
                        sample['orientation'] = magnetic_orientation(event.values[:3], magnetic[1])
                    tmp = motion_file.with_suffix('.tmp')
                    tmp.write_text(json.dumps(sample))
                    tmp.replace(motion_file)
                value = orientation(*event.values[:3])
                if rotations.change(value, event.timestamp):
                    tmp = state.with_suffix('.tmp')
                    tmp.write_text(value)
                    tmp.replace(state)
                    print(f"Orientation: {value}", flush=True)
    finally:
        invoke(api.close, [PTR], device)


if __name__ == '__main__':
    main()
