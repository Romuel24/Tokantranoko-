import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const android = path.join(root, 'android')
const res = path.join(android, 'app', 'src', 'main', 'res')
const manifest = path.join(android, 'app', 'src', 'main', 'AndroidManifest.xml')
const gradle = path.join(android, 'app', 'build.gradle')

if (!fs.existsSync(android)) {
  console.error('Dossier android absent. Lance d’abord: npx cap add android')
  process.exit(1)
}

const copyIfExists = (from, to) => {
  if (!fs.existsSync(from)) return
  fs.mkdirSync(path.dirname(to), { recursive: true })
  fs.copyFileSync(from, to)
}

for (const density of ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']) {
  const srcDir = path.join(root, 'android-assets', `mipmap-${density}`)
  const dstDir = path.join(res, `mipmap-${density}`)
  for (const file of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) {
    copyIfExists(path.join(srcDir, file), path.join(dstDir, file))
  }
}
copyIfExists(
  path.join(root, 'android-assets', 'drawable', 'ic_stat_tokantranoko.xml'),
  path.join(res, 'drawable', 'ic_stat_tokantranoko.xml'),
)

if (fs.existsSync(manifest)) {
  let xml = fs.readFileSync(manifest, 'utf8')
  if (!xml.includes('android:screenOrientation=')) {
    xml = xml.replace(/<activity\b/, '<activity android:screenOrientation="portrait"')
  }
  fs.writeFileSync(manifest, xml)
}

if (fs.existsSync(gradle)) {
  let text = fs.readFileSync(gradle, 'utf8')
  text = text.replace(/versionCode\s+\d+/, 'versionCode 20000')
  text = text.replace(/versionName\s+["'][^"']+["']/, 'versionName "2.0.0"')
  fs.writeFileSync(gradle, text)
}

console.log('✓ Ressources Android Tokantranoko appliquées')
console.log('✓ Orientation portrait configurée')
console.log('✓ versionName 2.0.0 / versionCode 20000 configurés')
