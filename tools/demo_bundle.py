"""Build an Android App Bundle with the public sample only. Validate using bundletool if supplied."""
import os,zipfile,shutil,subprocess,json,tempfile,secrets
from pathlib import Path
root=Path(__file__).resolve().parent.parent
os.chdir(root)
cfg=json.loads(Path(os.environ.get('ANDROID_TOOLS_JSON','../tmp/grimoire_ux/toolchain.json')).read_text('utf-8-sig'))
def run(key,*args):
    result=subprocess.run([cfg.get(key,key),*map(str,args)],capture_output=True,encoding='utf8',errors='replace')
    if result.returncode:raise RuntimeError(result.stdout+result.stderr)
    return result.stdout
sign=Path('private/demo-signing')
sign.mkdir(exist_ok=True,parents=True)
pwd=sign/'demo.key';p12=sign/'demo.p12'
if not p12.exists():
    if pwd.exists():raise RuntimeError('Check existing demo signing files')
    pwd.write_text(secrets.token_urlsafe(32),encoding='ascii')
    run('keytool','-genkeypair','-keyalg','RSA','-keysize','3072','-validity','10000','-keystore',p12,'-storepass:file',pwd,'-alias','demo','-dname','CN=Grimoire Sample Build')
jarsigner=str(Path(cfg['java']).with_name('jarsigner.exe'))
destination=Path('release/Grimoire-3-demo-test.aab')
tool=os.environ.get('BUNDLETOOL_JAR')
with tempfile.TemporaryDirectory(dir='.work') as d:
    w=Path(d).resolve().relative_to(root)
    for f in ['AndroidManifest.xml','MainActivity.java']:
        text=Path('native',f).read_text(encoding='utf8').replace('app.grimoire.reader.personal','app.grimoire.reader.demo')
        (w/f).write_text(text,encoding='utf8')
    classes=w/'classes';classes.mkdir()
    dex=w/'dex';dex.mkdir()
    assets=w/'assets/www';assets.mkdir(parents=True)
    for file in ['app.css','app.js','index.html','demo.gpack','icon-192.png','icon-512.png','manifest.webmanifest']:
        shutil.copyfile(Path('dist',file),assets/file)
    run('javac','-encoding','UTF-8','-source','8','-target','8','-classpath',cfg['androidJar'],'-d',classes,w/'MainActivity.java')
    run('java','-cp',cfg['d8'],'com.android.tools.r8.D8','--release','--min-api','26','--lib',cfg['androidJar'],'--output',dex,*classes.rglob('*.class'))
    run('aapt2','compile','--dir','native/res','-o',w/'res.zip')
    proto=w/'proto.apk';module=w/'base.zip';out=w/'demo.aab'
    run('aapt2','link','--proto-format','-I',cfg['androidJar'],'--manifest',w/'AndroidManifest.xml','-R',w/'res.zip','-A',w/'assets','--auto-add-overlay','--min-sdk-version','26','--target-sdk-version','36','-o',proto)
    with zipfile.ZipFile(proto) as src,zipfile.ZipFile(module,'w') as dst:
        for n in src.namelist():dst.writestr('manifest/'+n if n=='AndroidManifest.xml' else n,src.read(n))
        dst.write(dex/'classes.dex','dex/classes.dex')
    if tool:run('java','-jar',tool,'build-bundle','--modules='+str(module),'--output='+str(out))
    else:
        # Single base module using the bundletool 1.18.2 wire format.
        # Local smoke-test artifact only. Rebuild with bundletool before distribution.
        compatibility=b'1.18.2'
        cfg_bytes=bytes([10,2+len(compatibility),18,len(compatibility)])+compatibility
        with zipfile.ZipFile(module) as src,zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as dst:
            dst.writestr('BundleConfig.pb',cfg_bytes)
            for n in src.namelist():dst.writestr('base/'+n,src.read(n))
    run(jarsigner,'-keystore',p12,'-storepass:file',pwd,out,'demo')
    print(run(jarsigner,'-J-Duser.language=en','-verify',out).splitlines()[:3])
    if tool:run('java','-jar',tool,'validate','--bundle='+str(out))
    with zipfile.ZipFile(out) as z:
        assert z.testzip() is None
        for key in ['BundleConfig.pb','base/manifest/AndroidManifest.xml','base/dex/classes.dex','base/resources.pb','base/assets/www/demo.gpack']:assert len(z.read(key))
        assert not any(n.lower().endswith(('.key','.p12','.pdf')) or 'Shadow-RU' in n for n in z.namelist())
        with zipfile.ZipFile(w/'verify.apk','w') as v:
            for name in z.namelist():
                if name.startswith('base/manifest/'):v.writestr('AndroidManifest.xml',z.read(name))
                elif name.startswith('base/res/') or name=='base/resources.pb':v.writestr(name[5:],z.read(name))
        run('aapt2','convert','--output-format','binary','-o',w/'binary.apk',w/'verify.apk')
        print(run('aapt2','dump','badging',w/'binary.apk').splitlines()[:3])
    shutil.copyfile(out,destination)
    print('Bundletool validated' if tool else 'Local experimental build. Bundletool not installed.')
