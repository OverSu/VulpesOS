#!/usr/bin/env python3
"""Extract satellite status from GeoClue's Sargo NMEA stream without retaining coordinates."""
import json
import re
import sys
import time
from pathlib import Path

SENTENCE = re.compile(r'\$([A-Z]{2})(GSV|GGA),([^*\s]+)')
OUTPUT = Path('/run/tundra-gnss/satellites.json')


def collect(lines, output):
    groups = {}
    pending = {}
    used = None
    used_time = written = 0
    for line in lines:
        match = SENTENCE.search(line)
        if not match:
            continue
        talker, kind, payload = match.groups()
        fields = payload.split(',')
        now = time.monotonic()
        try:
            if kind == 'GGA':
                if not fields[5].isdigit():
                    continue
                used = 0 if fields[5] == '0' else int(fields[6])
                used_time = now
            else:
                pages, page, total = map(int, fields[:3])
                if not 1 <= page <= pages <= 32 or not 0 <= total <= 128:
                    continue
                signal = fields[-1] if len(fields[3:]) % 4 == 1 else ''
                key = (talker, signal)
                if page == 1:
                    pending[key] = (1, [])
                expected, rows = pending.get(key, (0, []))
                if expected != page:
                    continue
                for i in range(3, len(fields)-3, 4):
                    if fields[i].isdigit():
                        raw = fields[i+3]
                        level = float(raw) if re.fullmatch(r'\d{1,2}(\.\d+)?', raw) else None
                        rows.append({'id': int(fields[i]), 'signal': level})
                pending[key] = (page+1, rows)
                if page == pages:
                    groups[key] = (now, dict(talker=talker, band=signal, count=total, satellites=rows))
        except (ValueError, IndexError):
            continue
        if now-written >= 1:
            state = dict(time=int(time.time()*1000), used=used if now-used_time < 8 else None,
                         groups=[data for stamp,data in groups.values() if now-stamp < 8])
            tmp = output.with_suffix('.tmp')
            tmp.write_text(json.dumps(state))
            tmp.replace(output)
            written = now


if __name__ == '__main__':
    collect(sys.stdin, OUTPUT)
