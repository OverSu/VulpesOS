#!/bin/sh
set -eu
test "$(id -u)" = 0
dev=/dev/block/by-name/userdata
test -b "$dev" || dev=/dev/mmcblk0p72
uuid=4e2a0eec-cd82-4a0a-ac57-70e79b3faebb
blkid "$dev" | grep -F "UUID=\"$uuid\"" >/dev/null
cd /tmp
actual=$(gzip -dc engine.tar.gz | sha256sum)
test "${actual%% *}" = "ebe0c80498f2a520f83e52e04cecda82c948f427b725605a7cac6b1135313a68"
vol=$(mktemp -d /tmp/vulpes-volume.XXXXXX)
mount -t ext4 -o rw "$dev" "$vol"
trap 'umount "$vol" && rmdir "$vol"' EXIT
test "$(cat "$vol/tundra-volume-id")" = "$uuid"
test -f "$vol/tundra/images/c3017c3decc0824ed4a64124b5f7c47a7ceac5d116419bfd4fecdc4bdffd70b0.ext4"
mkdir -p "$vol/tundra/engines"
dest="$vol/tundra/engines/p26-161"
test ! -e "$dest" || { echo "Engine directory already exists; inspect before proceeding." >&2; exit 1; }
stage=$(mktemp -d "$vol/tundra/engines/.p26-161.XXXXXX")
trap 'rm -rf "$stage"; umount "$vol" && rmdir "$vol"' EXIT
tar -xzpf engine.tar.gz -C "$stage"
chown -R 32011:32011 "$stage/firefox/vulpes" "$stage/firefox/defaults/pref" "$stage/firefox/vulpes.cfg"
chmod 755 "$stage"
test -x "$stage/firefox/firefox"
grep -qx 'Milestone=161.0' "$stage/firefox/platform.ini"
mv "$stage" "$dest"
sync
umount "$vol"
trap - EXIT
rmdir "$vol"
echo 'Vulpes engine ready'
