#!/usr/bin/env python3
"""Watch the FPC interrupt count and line level during a manual touch test."""
import time
from pathlib import Path


def sample():
    for line in Path('/proc/interrupts').read_text().splitlines():
        if line.split()[-1:] != ['soc:fp_fpc1020']:
            continue
        count = 0
        for field in line.split(':', 1)[1].split():
            if not field.isdecimal():
                break
            count += int(field)
        level = Path('/sys/devices/platform/soc/soc:fp_fpc1020/irq').read_text().strip()
        return count, level
    raise SystemExit('FPC interrupt source unavailable')


def main():
    start = time.monotonic()
    previous = sample()
    print('Baseline (interrupt count, line level):', previous, flush=True)
    while time.monotonic() - start < 90:
        time.sleep(0.1)
        current = sample()
        if current != previous:
            print(f'{time.monotonic() - start:.1f}s:', current, flush=True)
            previous = current
    print('Final:', sample(), flush=True)


if __name__ == '__main__':
    main()
