// Produces fresh native projects using only the checked-in public sample.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const platform=process.argv[2]
if(!['android','ios'].includes(platform))throw Error('android | ios')
function cap(...args){execFileSync(process.execPath,['node_modules/@capacitor/cli/bin/capacitor',...args],{stdio:'inherit'})}
if(!fs.existsSync('dist/demo.gpack')||fs.existsSync('dist/Shadow-RU.gpack'))throw Error('Build demo first')
if(!fs.existsSync(platform))cap('add',platform)
cap('sync',platform)
if(platform==='ios'){
 const project='ios/App/App.xcodeproj/project.pbxproj'
 const version=JSON.parse(fs.readFileSync('package.json','utf8')).version
 const build=process.env.GRIMOIRE_BUILD_NUMBER||'30002'
 if(!/^[1-9][0-9]*$/.test(build))throw Error('Invalid iOS build number')
 const config=fs.readFileSync(project,'utf8')
  .replace(/MARKETING_VERSION = [^;]+;/g,'MARKETING_VERSION = '+version+';')
  .replace(/CURRENT_PROJECT_VERSION = [^;]+;/g,'CURRENT_PROJECT_VERSION = '+build+';')
 fs.writeFileSync(project,config)
 const file='ios/App/App/Info.plist'
 let xml=fs.readFileSync(file,'utf8')
 if(!xml.includes('UIFileSharingEnabled'))xml=xml.replace(/<\/dict>\s*<\/plist>/,'<key>UIFileSharingEnabled</key><false/>\n</dict></plist>')
 fs.writeFileSync(file,xml)
 const iconDirectory='ios/App/App/Assets.xcassets/AppIcon.appiconset/'
 if(fs.existsSync(iconDirectory)){
   const image=JSON.parse(fs.readFileSync(iconDirectory+'Contents.json','utf8')).images.find(x=>x.size==='1024x1024')
   if(image?.filename)fs.copyFileSync('native/icon-1024.png',iconDirectory+image.filename)
 }
}
if(platform==='android'){
 const file='android/app/build.gradle'
 const src=fs.readFileSync(file,'utf8').replace(/versionCode \d+/, 'versionCode 30002').replace(/versionName "[^"]+"/, 'versionName "3.0.2"')
 fs.writeFileSync(file,src)
}
