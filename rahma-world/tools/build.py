"""Makes the two files for a free host: dist/setup.php and dist/rahma.zip"""
import pathlib, shutil, subprocess, zipfile
root = pathlib.Path(__file__).resolve().parent.parent
dist = root / 'dist'
dist.mkdir(exist_ok=True)
parts = ['.htaccess', '.env.example', 'index.php', 'install.php', 'app', 'config', 'database', 'public', 'storage']
files = subprocess.run(['git', 'ls-files', '-z', '--', *parts], cwd=root, capture_output=True, check=True).stdout.decode().split('\0')
with zipfile.ZipFile(dist / 'rahma.zip', 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for f in filter(None, files):
        z.write(root / f, f)
shutil.copy(root / 'tools/setup.php', dist)
size = (dist / 'rahma.zip').stat().st_size
print(f'rahma.zip: {size} bytes, {len(files) - 1} files')
if size >= 10_000_000:
    raise SystemExit('The zip is over the 10 MB limit of the free host')
