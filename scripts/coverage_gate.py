#!/usr/bin/env python3
"""Reject missing/empty/wrongly scoped reports as well as line/branch rates under 95%."""
import sys
import xml.etree.ElementTree as ET
from pathlib import Path


def verify(path):
    root = ET.parse(path).getroot()
    classes = root.findall('.//class')
    names = {c.attrib['name'] for c in classes}
    required = ['HealthCheckJsonResponseWriter', 'RedisHealthCheck', 'VaultHealthCheck', 'UptimeHealthCheck',
                'AppMetrics', 'OperationalConfiguration', 'VaultSettings', 'SafeJsonFormatter',
                'OpenTelemetryExtensions', 'HealthCheckExtensions', 'RequestLoggingExtensions']
    if any(not any(name.endswith(suffix) for name in names) for suffix in required):
        raise ValueError('Coverage omits an operational module; check active assembly/filter names')
    for kind in ('line', 'branch'):
        plural = 'lines' if kind == 'line' else 'branches'
        total = int(root.attrib[f'{plural}-valid'])
        covered = int(root.attrib[f'{plural}-covered'])
        if total <= 0 or covered / total < .95:
            raise ValueError(f'{kind} coverage below 95% or empty')


if __name__ == '__main__':
    verify(Path(sys.argv[1]))
    print('Operational line and branch coverage >=95%; nonempty scope verified')
