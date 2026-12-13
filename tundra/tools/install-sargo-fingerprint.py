#!/usr/bin/env python3
"""Stage Sargo's enrollment broker in a native root, using the verified Pie helper."""

import argparse
import hashlib
from pathlib import Path
import shutil

tundra = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("root", type=Path)
parser.add_argument("wait_for_keymaster", type=Path)
args = parser.parse_args()
if (
    hashlib.sha256(args.wait_for_keymaster.read_bytes()).hexdigest()
    != "592fbd09c63a9911a8e88b4a0a990afaf074a54d207ec1a3fd1bf8f2a8e7f98a"
):
    parser.error("unexpected wait_for_keymaster binary")
target = args.root / "etc/tundra/fingerprint"
target.mkdir(parents=True, exist_ok=True)
for source in [
    args.wait_for_keymaster,
    tundra / "runtime/fingerprint-control.py",
    *(
        tundra / "probes" / ("sargo-fingerprint-" + s)
        for s in ("hal.sh", "rpmb.sh", "enroll.py")
    ),
]:
    destination = target / (
        "wait_for_keymaster" if source == args.wait_for_keymaster else source.name
    )
    shutil.copyfile(source, destination)
    destination.chmod(0o644)
units = args.root / "etc/systemd/system"
link = units / "tundra.target.wants/tundra-fingerprint.service"
link.parent.mkdir(parents=True, exist_ok=True)
shutil.copyfile(tundra / "runtime/tundra-fingerprint.service", units / link.name)
if not link.is_symlink():
    link.symlink_to("../" + link.name)
