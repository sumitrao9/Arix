const { downloadArtifact } = require('@electron/get');
const extract = require('extract-zip');
const path = require('path');
const fs = require('fs');

async function run() {
  try {
    const version = require('./node_modules/electron/package.json').version;
    console.log('Downloading Electron ' + version + '...');

    const zipPath = await downloadArtifact({
      version,
      artifactName: 'electron',
      platform: 'win32',
      arch: 'x64'
    });
    
    console.log('Extracting to dist from ' + zipPath + '...');
    const dist = path.join(__dirname, 'node_modules/electron/dist');
    
    await extract(zipPath, { dir: dist });
    
    fs.writeFileSync(path.join(__dirname, 'node_modules/electron/path.txt'), 'electron.exe');
    console.log('Successfully installed Electron!');
  } catch (err) {
    console.error(err);
  }
}

run();
