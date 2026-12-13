#!/bin/sh
# Run in the Sargo native root with the Pie wait_for_keymaster test binary and
# sargo-fingerprint-client.py as arguments. Uses disposable Android data only.
set -eu
helper=${1:?expected path to wait_for_keymaster}
client=${2:?expected path to sargo-fingerprint-client.py}
expected=592fbd09c63a9911a8e88b4a0a990afaf074a54d207ec1a3fd1bf8f2a8e7f98a
echo "$expected  $helper" | sha256sum -c - >/dev/null
test -r "$client"
grep -qx 'PARTNAME=ssd' /sys/class/block/mmcblk0p43/uevent
test "$(cat /sys/class/block/mmcblk0p43/size)" = 16
ssd=/run/tundra/nv-block/bootdevice/by-name/ssd
test ! -e "$ssd"
hal() { lxc-attach -n tundra-hal -- /system/bin/sh -c "PATH=/system/bin:/vendor/bin; export PATH; $1"; }
services='android.hardware.biometrics.fingerprint@2.1-service.fpc android.hardware.gatekeeper@1.0-service-qti android.hardware.keymaster@4.0-service.citadel android.hardware.keymaster@4.0-service-qti citadeld qseecomd'
for service in $services; do
    if hal "pidof $service" >/dev/null; then
        echo "Service already in use: $service" >&2
        exit 1
    fi
done
umask 077
dir=$(mktemp -d /android/data/local/tmp/fpc-trial.XXXXXX)
android_dir=${dir#/android}
previous=$(hal 'getprop vendor.sys.listeners.registered') || { rm -rf "$dir"; exit 1; }
cleanup() {
    for service in $services; do
        hal "for pid in \$(pidof $service); do kill \$pid; done" || true
    done
    if [ -n "${secure_pid:-}" ]; then
        lxc-stop -n "$secure_name" -k 2>/dev/null || true
        wait "$secure_pid" || true
    fi
    if [ -n "${guard:-}" ]; then rmdir "$guard" || true; fi
    if [ -n "${secure_dir:-}" ]; then rm -rf "$secure_dir"; fi
    hal "setprop vendor.sys.listeners.registered '$previous'" || true
    rm -f "$ssd"
    rm -rf "$dir"
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM
dd if=/dev/mmcblk0p43 of="$ssd" bs=8192 count=1 2>/dev/null
test "$(wc -c < "$ssd")" -eq 8192
cp "$helper" "$dir/wait_for_keymaster"
chmod 755 "$dir/wait_for_keymaster"
chmod 711 "$dir"
mkdir "$dir/group"
chown 1000:1000 "$dir/group"
start() {
    lxc-attach -n tundra-hal -u "$1" -g "$1" -- "$2" >/dev/null 2>&1 &
}
mode=${3:-}
case "$mode" in
    --enroll|--capture|--verify) . "$(dirname "$0")/sargo-fingerprint-rpmb.sh" ;;
    "") start 0 /vendor/bin/qseecomd ;;
    *) echo "Unknown fingerprint test option: $3" >&2; exit 2 ;;
esac
start 1064 /vendor/bin/hw/citadeld
start 1064 /vendor/bin/hw/android.hardware.keymaster@4.0-service.citadel
start 1000 /vendor/bin/hw/android.hardware.keymaster@4.0-service-qti
start 1000 /vendor/bin/hw/android.hardware.gatekeeper@1.0-service-qti
wait_service() {
    until_time=$(( $(date +%s) + 10 ))
    while [ "$(date +%s)" -le "$until_time" ]; do
        if hal 'lshal 2>/dev/null' | grep -q "^Y .*::$1[[:space:]]"; then return 0; fi
        sleep 0.15
    done
    echo "Missing HAL: $1" >&2
    return 1
}
wait_service IKeymasterDevice/default
wait_service IKeymasterDevice/strongbox
lxc-attach -n tundra-hal -u 1000 -g 1000 -- /system/bin/timeout 12 "$android_dir/wait_for_keymaster" >/dev/null 2>&1
start 1000 /vendor/bin/hw/android.hardware.biometrics.fingerprint@2.1-service.fpc
wait_service IBiometricsFingerprint/default
if [ "$mode" = --verify ]; then
    /usr/bin/python3 -u "$client" --verify
    echo VERIFY_CLIENT_OK
elif [ "$mode" = --capture ]; then
    # The broker creates the private group before starting the HAL.
    /usr/bin/python3 -u "$client" "${FPC_GROUP:?}" --capture
else
    /usr/bin/python3 -u "$client" "$android_dir/group"
fi
