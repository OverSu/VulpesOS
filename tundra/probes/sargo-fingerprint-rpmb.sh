# SPDX-License-Identifier: MPL-2.0
# Sourced only for an explicitly requested Sargo enrollment trial.
secure_dir=$(mktemp -d /run/tundra/fpc-rpmb.XXXXXX)
secure_name=vulpes-fpc-rpmb
test "$(cat /sys/class/block/mmcblk0rpmb/dev)" = '179:32'
test "$(lxc-info -n "$secure_name" -sH 2>/dev/null || true)" != RUNNING
mkdir -p "$secure_dir/dev/block/platform/soc/7c4000.sdhci/by-name"
chmod 755 "$secure_dir/dev" "$secure_dir/dev/block" "$secure_dir/dev/block/platform" "$secure_dir/dev/block/platform/soc" "$secure_dir/dev/block/platform/soc/7c4000.sdhci" "$secure_dir/dev/block/platform/soc/7c4000.sdhci/by-name"
ln -s platform/soc/7c4000.sdhci "$secure_dir/dev/block/bootdevice"
cp "$ssd" "$secure_dir/dev/block/bootdevice/by-name/ssd"
mknod "$secure_dir/dev/block/mmcblk0rpmb" b 179 32
chmod 600 "$secure_dir/dev/block/mmcblk0rpmb"
chown 1000:1000 "$secure_dir/dev/block/mmcblk0rpmb"
for name in ion qseecom null zero random urandom binder hwbinder vndbinder ashmem; do
    set -- $(stat -c '%t %T' /dev/$name)
    mknod "$secure_dir/dev/$name" c "$((0x$1))" "$((0x$2))"
    chmod 666 "$secure_dir/dev/$name"
done
cat > "$secure_dir/config" <<EOF
lxc.rootfs.path = /android
lxc.uts.name = $secure_name
lxc.net.0.type = empty
lxc.arch = aarch64
lxc.apparmor.profile = unconfined
lxc.autodev = 0
lxc.init.cmd = /vendor/bin/qseecomd
lxc.cap.drop = sys_admin sys_boot sys_module sys_ptrace mknod net_admin mac_admin mac_override
lxc.cgroup.devices.deny = a
lxc.cgroup.devices.allow = b 179:32 rw
lxc.cgroup.devices.allow = c 237:0 rw
lxc.cgroup.devices.allow = c 10:62 rw
lxc.cgroup.devices.allow = c 1:3 rw
lxc.cgroup.devices.allow = c 1:5 rw
lxc.cgroup.devices.allow = c 1:8 rw
lxc.cgroup.devices.allow = c 1:9 rw
lxc.mount.entry = $secure_dir/dev dev none bind,dev 0 0
lxc.mount.entry = /dev/__properties__ dev/__properties__ none bind,create=dir 0 0
lxc.mount.entry = /dev/socket dev/socket none bind,create=dir 0 0
lxc.mount.entry = proc proc proc nodev,nosuid,noexec 0 0
lxc.mount.entry = sys sys sysfs ro,nodev,nosuid,noexec 0 0
EOF
guard=/run/tundra-device-controller/$secure_name
mkdir "$guard"
echo a > "$guard/devices.deny"
echo 'c *:* rwm' > "$guard/devices.allow"
echo 'b 179:32 rw' > "$guard/devices.allow"
/usr/bin/python3 - "$guard" "$secure_name" "$secure_dir" <<'PYGUARD' >"$secure_dir/launch.log" 2>&1 &
import errno,os,sys
from pathlib import Path
group,name,directory=sys.argv[1:]
Path(group,'cgroup.procs').write_text(str(os.getpid()))
try:
    fd=os.open('/dev/mmcblk0',os.O_RDONLY)
except OSError as e:
    if e.errno != errno.EPERM:raise
else:
    os.close(fd);raise RuntimeError('missing block restriction')
os.close(os.open('/dev/mmcblk0rpmb',os.O_RDONLY))
os.execl('/usr/bin/lxc-start','lxc-start','-F','-n',name,'-f',directory+'/config','-o',directory+'/log','-l','WARN')
PYGUARD
secure_pid=$!
lxc-wait -n "$secure_name" -s RUNNING -t 5
if ! kill -0 "$secure_pid" 2>/dev/null; then tail -8 "$secure_dir/launch.log"; grep ERROR "$secure_dir/log" | head -6; exit 1; fi

