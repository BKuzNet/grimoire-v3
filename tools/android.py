"""Build a separate personal Android app with the installed standalone SDK."""
import json,os,sys,secrets,subprocess,zipfile,shutil,tempfile
from pathlib import Path
base=Path(__file__).resolve().parent.parent
os.chdir(base)
cfg=json.loads(Path(os.environ.get('ANDROID_TOOLS_JSON','../tmp/grimoire_ux/toolchain.json')).read_text('utf-8-sig'))
def run(key,*args):
    proc=subprocess.run([cfg.get(key,key),*map(str,args)],capture_output=True,encoding='utf-8',errors='replace')
    if proc.returncode: raise RuntimeError(proc.stdout+proc.stderr)
    return proc.stdout
keys=Path('private/signing')
keys.mkdir(parents=True,exist_ok=True)
secret=keys/'local.key'
p12=keys/'reader.p12'
if not p12.exists():
    if secret.exists():raise RuntimeError('Missing previous local key store')
    secret.write_text(secrets.token_urlsafe(32),encoding='ascii')
    run('keytool','-genkeypair','-keyalg','RSA','-keysize','3072','-validity','10000','-keystore',p12,'-storepass:file',secret,'-alias','reader','-dname','CN=Grimoire Personal')
apk=Path('release/Grimoire-3.apk')
with tempfile.TemporaryDirectory(dir='.work') as tmp:
    work=Path(tmp).resolve().relative_to(base)
    classes=work/'classes';dex=work/'dex';classes.mkdir();dex.mkdir()
    shutil.copytree('personal',work/'assets/www',ignore=shutil.ignore_patterns('sw.js'))
    run('javac','-encoding','UTF-8','-source','8','-target','8','-classpath',cfg['androidJar'],'-d',classes,'native/MainActivity.java')
    run('java','-cp',cfg['d8'],'com.android.tools.r8.D8','--release','--min-api','26','--lib',cfg['androidJar'],'--output',dex,*classes.rglob('*.class'))
    run('aapt2','compile','--dir','native/res','-o',work/'res.zip')
    args=['link','-I',cfg['androidJar'],'--manifest','native/AndroidManifest.xml','-R',work/'res.zip','-A',work/'assets','--auto-add-overlay','--min-sdk-version','26','--target-sdk-version','36']
    raw=work/'app.apk';aligned=work/'align.apk'
    run('aapt2',*args,'-o',raw)
    with zipfile.ZipFile(raw,'a') as z:z.write(dex/'classes.dex','classes.dex',compress_type=zipfile.ZIP_DEFLATED)
    run('zipalign','-f','4',raw,aligned)
    run('java','-jar',cfg['apksigner'],'sign','--ks',p12,'--ks-key-alias','reader','--ks-pass','file:'+str(secret),'--v4-signing-enabled','false','--out',apk,aligned)
    print(run('java','-jar',cfg['apksigner'],'verify','--verbose',apk))
    run('zipalign','-c','4',apk)
    print(run('aapt2','dump','badging',apk).splitlines()[:4])
    with zipfile.ZipFile(apk) as z:
        assert z.testzip() is None
        assert not any(p.lower().endswith(('.pdf','.p12','.key')) for p in z.namelist())
        for p in Path('personal').iterdir():
            if p.name!='sw.js':assert z.read('assets/www/'+p.name)==p.read_bytes()
    if os.environ.get('BUNDLETOOL_JAR'):
        tool=os.environ['BUNDLETOOL_JAR']
        proto=work/'proto.apk';module=work/'base.zip';out=work/'reader.aab'
        run('aapt2',*args,'--proto-format','-o',proto)
        with zipfile.ZipFile(proto) as src,zipfile.ZipFile(module,'w') as dst:
            for n in src.namelist():dst.writestr('manifest/'+n if n=='AndroidManifest.xml' else n,src.read(n))
            dst.write(dex/'classes.dex','dex/classes.dex')
        run('java','-jar',tool,'build-bundle','--modules='+str(module),'--output='+str(out))
        run(str(Path(cfg['java']).with_name('jarsigner.exe')),'-keystore',p12,'-storepass:file',secret,out,'reader')
        run('java','-jar',tool,'validate','--bundle='+str(out))
        shutil.copy2(out,'release/Grimoire-3-personal.aab')

