#!/usr/bin/env python3
import json
import subprocess
result = subprocess.run(['dotnet', 'list', 'NomaOS.Onboarding.slnx', 'package', '--vulnerable', '--include-transitive', '--format', 'json'], capture_output=True, text=True, check=True)
report = json.loads(result.stdout)
if report.get('problems'): raise SystemExit('Dependency audit reported problems')
projects = report.get('projects', [])
if not projects: raise SystemExit('Missing dependency audit results')
for project in projects:
    for framework in project.get('frameworks', []):
        for key in ('topLevelPackages', 'transitivePackages'):
            if any(package.get('vulnerabilities') for package in framework.get(key, [])):
                raise SystemExit('Vulnerable dependency detected; review locally without publishing secrets')
print('Dependency vulnerability gate passed')
