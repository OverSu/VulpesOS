"""Enroll and compare two fingers in a temporary group using a Gatekeeper challenge."""

import ctypes as C
import json
import os
import secrets
import sys
import time
from collections import deque

capture = sys.argv[2:] == ["--capture"]
verifying = sys.argv[1:] == ["--verify"]
events = deque()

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
    reader = (P * 6)()
    api("remote_request_init_reader", None, P, P)(req, reader)

    def field(name, typ):
        value = typ()
        if not api("reader_read_" + name, I, P, P)(reader, C.byref(value)):
            raise ValueError("incomplete fingerprint event")
        return value.value

    if code in [1, 2, 3, 4, 5]:
        field("uint64", Q)
        value = field("uint32", U)
        gid = field("uint32", U) if code in (1, 3, 5) else None
        remaining = field("uint32", U) if code in (1, 5) else None
        events.append((code, value, gid, remaining))
        if code == 1 and gid == group:
            print("enroll remaining", remaining, flush=True)
        if code == 4:
            print("FPC error", value, flush=True)
    result[0] = 0


notify = api("servicemanager_new_local_object", P, P, S, cbtype, P)(
    sm, iface + b"ClientCallback", callback, None
)


class Buffer(C.Structure):
    _fields_ = [("data", P), ("size", C.c_size_t)]


def invoke(code, args=(), output=I, target=client):
    request = api("client_new_request", P, P)(target)
    for name, tp, value in args:
        if name in ("vec", "hat"):
            writer = (P * 12)()
            api("local_request_init_writer", None, P, P)(request, writer)
            if name == "vec":
                api("writer_append_hidl_vec", None, P, P, U, U)(
                    writer, value or None, len(value), 1
                )
            else:
                api("writer_append_buffer_object", U, P, P, C.c_size_t)(
                    writer, value, len(value)
                )
            continue
        api("local_request_append_" + name, None, P, tp)(request, value)
    reply = api("client_transact_sync_reply", P, P, U, P, C.POINTER(I))(
        target, code, request, C.byref(status)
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
        if output is bytes:
            take = api("reader_read_buffer", C.POINTER(Buffer), P)
            free = api("buffer_free", None, P)
            header = take(reader)
            if not header:
                raise RuntimeError("missing Gatekeeper response")
            try:
                if header.contents.size != 24:
                    raise RuntimeError("invalid Gatekeeper response")
                data = C.string_at(header.contents.data, 24)
                state = int.from_bytes(data[:4], "little", signed=True)
                if state != 0:
                    raise RuntimeError(("Gatekeeper status", code, state))
                length = int.from_bytes(data[16:20], "little")
            finally:
                free(header)
            if not length:
                return b""
            buf = take(reader)
            if not buf:
                raise RuntimeError("missing Gatekeeper payload")
            try:
                if buf.contents.size != length or length > 4096:
                    raise RuntimeError("invalid Gatekeeper payload")
                return C.string_at(buf.contents.data, length)
            finally:
                free(buf)
        return read("uint64" if output == Q else "int32", output)
    finally:
        api("remote_reply_unref", None, P)(reply)


if not invoke(1, [("local_object", P, notify)], Q):
    raise SystemExit("Callback registration failed")
gate = b"android.hardware.gatekeeper@1.0::IGatekeeper"
remote = api("servicemanager_get_service_sync", P, P, S, C.POINTER(I))(
    sm, gate + b"/default", C.byref(status)
)
if not remote:
    raise RuntimeError("Gatekeeper unavailable")
api("remote_object_ref", P, P)(remote)
gk = api("client_new", P, P, S)(remote, gate)
group = secrets.randbelow(0x10000000) + 0x40000000
user = ("int32", I, group)
password = secrets.token_bytes(32)
vec = lambda v: ("vec", P, v)
iterate = fn(glib, "g_main_context_iteration", I, P, I)


def check(rc):
    if rc != 0:
        raise RuntimeError(("Fingerprint status", rc))


def wait_event(code, timeout):
    until = time.monotonic() + timeout if timeout is not None else float("inf")
    while time.monotonic() < until:
        if (capture or verifying) and os.path.exists(os.environ["FPC_CANCEL"]):
            raise InterruptedError("capture cancelled")
        while iterate(None, 0):
            pass
        while events:
            kind, value, gid, remaining = events.popleft()
            if kind == 4:
                raise RuntimeError(("Fingerprint callback error", value))
            if verifying and kind == code == 3 and value == 0:
                return 0
            if kind == code and gid == group and (remaining is None or remaining == 0):
                return value
        if verifying:
            # Block on Binder or a cancellation file event while the screen sleeps.
            if not os.path.exists(os.environ["FPC_CANCEL"]):
                iterate(None, 1)
        else:
            time.sleep(0.025)
    raise TimeoutError("fingerprint step timed out")


if verifying:
    # Each existing enrollment owns a separate HAL group. A rejection moves
    # to the next group for the next touch. Accept only the stored finger ID.
    cancel_file = os.environ["FPC_CANCEL"]
    libc = C.CDLL(None, use_errno=True)
    fd = libc.inotify_init1(os.O_NONBLOCK | os.O_CLOEXEC)
    if fd < 0 or libc.inotify_add_watch(fd, os.fsencode(os.path.dirname(cancel_file)), 0x100) < 0:
        raise OSError(C.get_errno(), "fingerprint cancellation watch")
    callback_type = C.CFUNCTYPE(I, I, I, P)
    @callback_type
    def file_event(fd, condition, data):
        os.read(fd, 4096)
        return 1
    fn(glib, "g_unix_fd_add", U, I, I, callback_type, P)(fd, 1, file_event, None)
    records = json.loads(os.environ["FPC_RECORDS"])
    try:
        for index in range(min(5, len(records) * 2)):
            path, group, expected = records[index % len(records)]
            user = ("int32", I, group)
            check(invoke(9, [user, ("hidl_string", S, path.encode())]))
            check(invoke(10, [("int64", C.c_int64, 0), user]))
            print("READY VERIFY", flush=True)
            match = wait_event(3, None)
            if match == expected and match != 0:
                print("VERIFIED", flush=True)
                break
            check(invoke(6))
            # Drain the previous operation's cancellation callback before
            # registering another authentication operation.
            time.sleep(0.2)
            while iterate(None, 0):
                pass
            events.clear()
    finally:
        invoke(6)
    sys.exit(0)

handle = None
finger = 0
challenge = None
try:
    check(invoke(9, [user, ("hidl_string", S, sys.argv[1].encode())]))
    challenge = invoke(2, output=Q)
    if not challenge:
        raise RuntimeError("no enrollment challenge")
    handle = invoke(1, [user, vec(b""), vec(b""), vec(password)], bytes, gk)
    token = invoke(
        2,
        [user, ("int64", C.c_int64, challenge), vec(handle), vec(password)],
        bytes,
        gk,
    )
    if len(token) != 69:
        raise RuntimeError("invalid enrollment token length")
    check(invoke(3, [("hat", P, token), user, ("int32", I, 120)]))
    print("READY ENROLL", flush=True)
    finger = wait_event(1, 120)
    if not finger:
        raise RuntimeError("no enrolled finger")
    check(invoke(4))
    challenge = None
    if capture:
        print("CAPTURED", group, finger, flush=True)
    for stage in ([] if capture else ["SAME", "OTHER"]):
        # Give the operator time to relay the next gesture before accepting it.
        print("PREPARE", stage, flush=True)
        time.sleep(20)
        check(invoke(10, [("int64", C.c_int64, 0), user]))
        print("READY", stage, flush=True)
        matched = wait_event(3, 60)
        print(stage, "matched" if matched else "rejected", flush=True)
        if (stage == "SAME" and matched != finger) or (stage == "OTHER" and matched):
            raise RuntimeError("unexpected comparison result")
finally:
    invoke(6)
    if challenge is not None:
        invoke(4)
    if finger and not capture:
        check(invoke(8, [user, ("int32", I, finger)]))
    if handle:
        invoke(3, [user], bytes, gk)
