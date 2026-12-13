#!/bin/bash
# Test Sargo's FPC reset and interrupt lines with the fingerprint service stopped.
set -eu
device=/sys/bus/platform/drivers/fpc1020/soc:fp_fpc1020
irq_count() {
    local -a fields
    local field total=0
    while read -ra fields; do
        [[ ${fields[-1]:-} == soc:fp_fpc1020 ]] || continue
        for field in "${fields[@]:1}"; do
            [[ $field =~ ^[0-9]+$ ]] || break
            ((total += field)) || true
        done
        echo "$total"
        return
    done </proc/interrupts
    return 1
}
for proc in /proc/[0-9]*/cmdline; do
    if IFS= read -rd '' name <"$proc" && [[ $name == *android.hardware.biometrics.fingerprint@2.1-service.fpc ]]; then
        echo 'Fingerprint service is active; skipping reset.' >&2
        exit 1
    fi
done
before=$(irq_count)
echo reset > "$device/hw_reset"
sleep 0.1
after=$(irq_count)
printf 'FPC reset: IRQ count %s -> %s\n' "$before" "$after"
((after > before))
