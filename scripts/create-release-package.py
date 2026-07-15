from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'agon-release.zip'
EXCLUDES = {'.git', 'node_modules', 'dist', 'coverage', '.next', '.vercel', '.venv', 'venv', '__pycache__'}
FORBIDDEN_SUFFIXES = {'.log'}
FORBIDDEN_NAMES = {'desktop.ini', 'startup_log.txt', 'run_agon.bat', 'run_agon_silent.vbs', '.env'}

def excluded(path: Path) -> bool:
    parts = set(path.relative_to(ROOT).parts)
    if parts & EXCLUDES: return True
    if path.name in FORBIDDEN_NAMES: return True
    if path.suffix in FORBIDDEN_SUFFIXES: return True
    if path.name == OUT.name: return True
    return False

with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as zf:
    for path in sorted(ROOT.rglob('*')):
        if path.is_file() and not excluded(path):
            zf.write(path, path.relative_to(ROOT))
print(f'created {OUT}')
