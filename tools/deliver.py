from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from hashlib import sha256
import shutil,os
base=Path(__file__).resolve().parent.parent
os.chdir(base)
files=[Path(k) for k in ['AGENTS.md','CLAUDE.md','README.md','index.html','package.json','tsconfig.json','vite.config.js','capacitor.config.json','codemagic.yaml','.gitignore','private/Shadow-RU.gpack','private/ids.json','private/audit-update.json','private/audit-303.json','private/audit-304.json','private/deities-lore.json','private/monsters.json','private/guide-expanded.json','release/Grimoire-3.apk','release/Grimoire-3.html','release/Grimoire-3-demo-test.aab']]
for sub in ('src','docs','native','public','tools','personal','dist','tests'):
    files.extend(p for p in sorted(Path(sub).rglob('*')) if p.is_file() and '__pycache__' not in p.parts)
out=Path('release/Grimoire-3.zip')
with ZipFile(out,'w',compression=ZIP_DEFLATED,compresslevel=7) as z:
    for p in files:
        assert p.resolve().is_relative_to(base) and p.suffix.lower() not in ('.p12','.key','.pdf','.keystore','.jks','.pyc','.env')
        z.write(p)
with ZipFile(out) as z:
    assert z.testzip()==None and len(z.namelist())==len(files)
    for p in files:assert z.read(p.as_posix())==p.read_bytes()
    print('Verified',len(files),'entries')
for p in [out,Path('release/Grimoire-3.apk'),Path('release/Grimoire-3.html')]:
    print(p,p.stat().st_size,sha256(p.read_bytes()).hexdigest())
