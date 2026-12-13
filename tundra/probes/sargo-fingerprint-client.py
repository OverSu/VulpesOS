"""Listen to HIDL acquisition events in an empty, temporary fingerprint group."""

import ctypes as C
import sys
import time
from pathlib import Path

P = C.c_void_p
I = C.c_int32
U = C.c_uint32
Q = C.c_uint64
S = C.c_char_p
lib = C.CDLL("libgbinder.so.1")
glib = C.CDLL("libglib-2.0.so.0")


def fn(lib, name, ret, *args):
    f = getattr(lib, name)
    f.restype = ret
    f.argtypes = args
    return f


def api(name, ret, *args):
    return fn(lib, "gbinder_" + name, ret, *args)


status = I()
iface = b"android.hardware.biometrics.fingerprint@2.1::IBiometricsFingerprint"
sm = api("servicemanager_new", P, S)(b"/dev/hwbinder")
service = api("servicemanager_get_service_sync", P, P, S, C.POINTER(I))(
    sm, iface + b"/default", C.byref(status)
)
if not service:
    raise SystemExit("HAL unavailable")
api("remote_object_ref", P, P)(service)
client = api("client_new", P, P, S)(service, iface)
cbtype = C.CFUNCTYPE(P, P, P, U, U, C.POINTER(I), P)


@cbtype
def callback(obj, req, code, flags, result, user):
    print(
        "HAL event",
        {2: "acquired", 3: "authentication result", 4: "error"}.get(code, code),
        flush=True,
    )
    result[0] = 0


notify = api("servicemanager_new_local_object", P, P, S, cbtype, P)(
    sm, iface + b"ClientCallback", callback, None
)


def invoke(code, args=(), output=I):
    request = api("client_new_request", P, P)(client)
    for name, tp, value in args:
        api("local_request_append_" + name, None, P, tp)(request, value)
    reply = api("client_transact_sync_reply", P, P, U, P, C.POINTER(I))(
        client, code, request, C.byref(status)
    )
    api("local_request_unref", None, P)(request)
    if not reply or status.value:
        raise RuntimeError(("binder", code, status.value))
    reader = (P * 6)()
    api("remote_reply_init_reader", None, P, P)(reply, reader)

    def read(name, tp):
        n = tp()
        if not api("reader_read_" + name, I, P, P)(reader, C.byref(n)):
            raise ValueError(("short reply", code))
        return n.value

    try:
        if read("int32", I) != 0:
            raise ValueError(("HIDL status", code))
        return read("uint64" if output == Q else "int32", output)
    finally:
        api("remote_reply_unref", None, P)(reply)


if not invoke(1, [("local_object", P, notify)], Q):
    raise SystemExit("Callback registration failed")
group = 27001
print("callback registered", flush=True)
rc = invoke(9, [("int32", I, group), ("hidl_string", S, sys.argv[1].encode())])
print("setActiveGroup", rc, flush=True)
if rc:
    raise SystemExit(1)
rc = invoke(10, [("int64", C.c_int64, 0), ("int32", I, group)])
print("authenticate", rc, flush=True)
if rc:
    raise SystemExit(1)


def irq_count():
    for line in Path("/proc/interrupts").read_text().splitlines():
        if line.endswith("soc:fp_fpc1020"):
            total = 0
            for field in line.split(":", 1)[1].split():
                if not field.isdecimal():
                    break
                total += int(field)
            return total
    raise RuntimeError("FPC IRQ is unavailable")


iterate = fn(glib, "g_main_context_iteration", I, P, I)
try:
    previous = irq_count()
    print("Listening, initial IRQ count:", previous, flush=True)
    end = time.monotonic() + 70
    while time.monotonic() < end:
        while iterate(None, 0):
            pass
        current = irq_count()
        if current != previous:
            print("FPC IRQ count:", current, flush=True)
            previous = current
        time.sleep(0.1)
finally:
    print("cancel", invoke(6), flush=True)
