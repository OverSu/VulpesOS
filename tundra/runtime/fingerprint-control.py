#!/usr/bin/env python3
"""Broker single-user Sargo enrollment. The UI only receives names and progress."""

import json
import os
from pathlib import Path
import secrets
import shutil
import socketserver
import subprocess
import threading
import time

TOOLS = Path("/etc/tundra/fingerprint")
RUN = Path("/run/tundra-fingerprint")
# Visible to the Android HAL under /data/vendor; metadata remains root-only.
STORE = Path("/android/data/vendor/vulpes-fingerprints")
lock = threading.Lock()
updated = threading.Condition(lock)
current = {}
verification_worker = None
active = {"starting", "ready", "reading", "cancelling"}


def enroll(token, name):
    pending = STORE / ("." + token)
    cancel = RUN / (token + ".cancel")
    final = "failed"
    try:
        pending.mkdir(mode=0o711)
        pending.chmod(0o711)
        group = pending / "group"
        group.mkdir(mode=0o700)
        os.chown(group, 1000, 1000)
        shell = (
            ["/run/rescue-root/bin/busybox", "sh"]
            if Path("/run/rescue-root/bin/busybox").exists()
            else ["/bin/sh"]
        )
        cmd = [
            *shell,
            str(TOOLS / "sargo-fingerprint-hal.sh"),
            str(TOOLS / "wait_for_keymaster"),
            str(TOOLS / "sargo-fingerprint-enroll.py"),
            "--capture",
        ]
        metadata = None
        with subprocess.Popen(
            cmd,
            stdout=subprocess.PIPE,
            text=True,
            env={
                **os.environ,
                "FPC_GROUP": "/" + str(group.relative_to("/android")),
                "FPC_CANCEL": str(cancel),
            },
        ) as proc:
            for line in proc.stdout:
                parts = line.split()
                with lock:
                    if current["state"] == "cancelling":
                        continue
                    if parts == ["READY", "ENROLL"]:
                        current["state"] = "ready"
                    elif parts[:2] == ["enroll", "remaining"] and len(parts) == 3:
                        current.update(state="reading", remaining=int(parts[2]))
                    elif len(parts) == 3 and parts[0] == "CAPTURED":
                        metadata = dict(
                            name=name, group=int(parts[1]), finger=int(parts[2])
                        )
            ok = proc.wait() == 0
        if ok and metadata:
            final = "complete"
    except (OSError, ValueError):
        final = "failed"
    finally:
        with lock:
            if cancel.exists():
                final = "cancelled"
            if final == "complete":
                try:
                    record = pending / "record.tmp"
                    record.write_text(json.dumps(metadata))
                    record.replace(pending / "record.json")
                except OSError:
                    final = "failed"
            if final != "complete":
                shutil.rmtree(pending, ignore_errors=True)
            cancel.unlink(missing_ok=True)
            current["state"] = final


def verify(token, records):
    cancel = RUN / (token + ".cancel")
    matched = False
    try:
        groups = []
        for record in records:
            data = json.loads(record.read_bytes())
            groups.append(["/" + str((record.parent / "group").relative_to("/android")),
                           data["group"], data["finger"]])
        shell = "/run/rescue-root/bin/busybox"
        command = ([shell, "sh"] if Path(shell).exists() else ["/bin/sh"]) + [
            str(TOOLS / "sargo-fingerprint-hal.sh"), str(TOOLS / "wait_for_keymaster"),
            str(TOOLS / "sargo-fingerprint-enroll.py"), "--verify"]
        with subprocess.Popen(command, stdout=subprocess.PIPE, text=True,
                              env={**os.environ, "FPC_CANCEL": str(cancel),
                                   "FPC_RECORDS": json.dumps(groups)}) as proc:
            for line in proc.stdout:
                if line.strip() == "READY VERIFY":
                    with lock:
                        if not cancel.exists():
                            current["state"] = "ready"
                elif line.strip() == "VERIFIED":
                    matched = True
                elif line.strip() == "VERIFY_CLIENT_OK" and matched:
                    # The trusted client exited successfully after the HAL match.
                    # Release Gaia now, while the shell tears down the HAL.
                    with lock:
                        if current.get("token") == token and not cancel.exists() and (RUN / "enabled").exists():
                            current.update(state="matched", ended=time.monotonic())
                            updated.notify_all()
    except (OSError, KeyError, ValueError):
        matched = False
    finally:
        with lock:
            if current.get("token") == token and current.get("state") in active:
                current["state"] = "rejected"
            updated.notify_all()
            cancel.unlink(missing_ok=True)


def request(data):
    global verification_worker
    action = data.get("action")
    with lock:
        enabled = RUN / "enabled"
        busy = current.get("state") in active or (verification_worker is not None and verification_worker.is_alive())
        if action == "status" and "token" not in data:
            return {"enabled": enabled.exists()}
        if action == "delete":
            if busy:
                return {"error": "BUSY"}
            record = next((p for p in STORE.glob(".*/record.json")
                           if p.parent.name[1:] == data.get("id")), None)
            if record is None:
                return {"error": "NOT_FOUND"}
            # Each record owns its own HAL database. Remove it from the
            # enrollment namespace before deleting its template and metadata.
            retired = STORE / ("removing-" + record.parent.name[1:])
            if current.get("kind") == "verify":
                current.clear()
                updated.notify_all()
            record.parent.rename(retired)
            shutil.rmtree(retired)
            if not any(STORE.glob(".*/record.json")):
                enabled.unlink(missing_ok=True)
            return {"deleted": True}
        if action == "configure":
            value = data.get("enabled")
            if not isinstance(value, bool) or (value and not any(STORE.glob(".*/record.json"))):
                return {"error": "INVALID_SETTING"}
            if value:
                enabled.touch(mode=0o600)
            else:
                enabled.unlink(missing_ok=True)
                if current.get("state") == "matched":
                    current.clear()
                    updated.notify_all()
                if current.get("kind") == "verify" and current.get("state") in active:
                    (RUN / (current["token"] + ".cancel")).touch(mode=0o600)
                    current["state"] = "cancelling"
            return {"enabled": value}
        if action == "verify":
            records = sorted(STORE.glob(".*/record.json"))
            if not enabled.exists() or not records:
                return {"error": "DISABLED"}
            if busy:
                return {"error": "BUSY"}
            token = secrets.token_hex(16)
            current.clear()
            current.update(kind="verify", token=token, state="starting")
            verification_worker = threading.Thread(target=verify, args=(token, records), daemon=True)
            verification_worker.start()
            return current.copy()
        if action == "list":
            records = [
                {"id": p.parent.name[1:], "name": json.loads(p.read_bytes())["name"]}
                for p in sorted(
                    STORE.glob(".*/record.json"), key=lambda p: p.stat().st_mtime
                )
            ]
            return {"records": records, "names": [r["name"] for r in records],
                    "enabled": bool(records) and enabled.exists()}
        if action == "start":
            name = data.get("name")
            if not isinstance(name, str) or not 1 <= len(name.strip()) <= 64:
                return {"error": "INVALID_NAME"}
            if busy:
                return {"error": "BUSY"}
            if sum(1 for _ in STORE.glob(".*/record.json")) >= 5:
                return {"error": "LIMIT"}
            token = secrets.token_hex(16)
            current.clear()
            current.update(token=token, state="starting")
            threading.Thread(
                target=enroll, args=(token, name.strip()), daemon=True
            ).start()
        elif (
            action in ("status", "cancel")
            and current
            and data.get("token") == current["token"]
        ):
            if action == "status" and data.get("wait") is True and current.get("kind") == "verify":
                token = current["token"]
                updated.wait_for(lambda: current.get("token") != token or current.get("state") not in active, 20)
                if current.get("token") != token:
                    return {"error": "UNKNOWN_SESSION"}
            if action == "cancel" and current["state"] == "matched":
                current.clear()
                updated.notify_all()
                return {"state": "cancelled"}
            if action == "cancel" and current["state"] in active:
                (RUN / (current["token"] + ".cancel")).touch(mode=0o600)
                current["state"] = "cancelling"
        else:
            return {"error": "UNKNOWN_SESSION"}
        result = current.copy()
        if result["state"] == "matched":
            current.clear()
            if not enabled.exists() or time.monotonic() - result["ended"] > 5:
                result["state"] = "rejected"
        return result


class Client(socketserver.StreamRequestHandler):
    def handle(self):
        self.connection.settimeout(2)
        try:
            data = json.loads(self.rfile.readline(1024))
            reply = (
                request(data)
                if isinstance(data, dict)
                else {"error": "INVALID_REQUEST"}
            )
            self.wfile.write(json.dumps(reply).encode() + b"\n")
        except (ValueError, OSError):
            pass


class Server(socketserver.ThreadingUnixStreamServer):
    daemon_threads = True


if __name__ == "__main__":
    os.umask(0o077)
    # The HAL unit can start before its vendor data directory is available.
    deadline = time.monotonic() + 30
    while not STORE.parent.is_dir() and time.monotonic() < deadline:
        time.sleep(0.25)
    STORE.mkdir(mode=0o711, exist_ok=True)
    STORE.chmod(0o711)
    RUN.mkdir(mode=0o750, exist_ok=True)
    os.chown(RUN, 0, 32011)
    RUN.chmod(0o750)
    path = RUN / "control.sock"
    path.unlink(missing_ok=True)
    with Server(str(path), Client) as server:
        os.chown(path, 0, 32011)
        path.chmod(0o660)
        server.serve_forever()
