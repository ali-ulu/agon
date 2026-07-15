from pathlib import Path
import re
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'agon-release.zip'
FORBIDDEN = re.compile(
    r'(^|/)(\.git|node_modules|dist|\.next|\.vercel|\.venv|venv|__pycache__|desktop\.ini|startup_log\.txt|run_agon\.bat|run_agon_silent\.vbs|\.env)(/|$)|\.log$',
    re.I,
)

with zipfile.ZipFile(OUT) as zf:
    names = zf.namelist()
    bad = [n for n in names if FORBIDDEN.search(n)]
    print(f'files: {len(names)}')
    if bad:
        print('forbidden artifacts:')
        print('\n'.join(bad))
        sys.exit(1)
    print('forbidden artifact check: clean')
