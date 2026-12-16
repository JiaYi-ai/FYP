import {existsSync, readFileSync, writeFileSync, mkdirSync, copyFileSync} from 'node:fs';
// In the site checkout the four published ZIPs are staged in downloads/.
// Rebuild from the web repository by fetching the exact demo release.

const release = 'https://raw.githubusercontent.com/JiaYi-ai/demo1/7080b1334dd41ef77f30db31578a9004cdb1cbc0/NarrativeCompanion/Downloads/';
const assets = {};
const types = {html:'text/html; charset=UTF-8',css:'text/css',js:'text/javascript',zip:'application/zip'};
for (const path of ['index.html','games.html','downloads.html','statistics.html','data.js','app.js','preview.js','scenes.js','style.css',
  'downloads/NarrativePanel.zip','downloads/detective.zip','downloads/romance.zip','downloads/adventure.zip']) {
  if (path.startsWith('downloads/') && !existsSync(path)) {
    const response = await fetch(release + path.slice('downloads/'.length));
    if (!response.ok) throw new Error('Missing player package: ' + path);
    mkdirSync('downloads', {recursive: true});
    writeFileSync(path, new Uint8Array(await response.arrayBuffer()));
  }
  assets['/'+path] = {type:types[path.split('.').pop()], content:readFileSync(path).toString('base64')};
}
mkdirSync('dist/server',{recursive:true});
mkdirSync('dist/.openai',{recursive:true});
copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
writeFileSync('dist/server/index.js',readFileSync('data.js','utf8')+'\nconst assets = '+JSON.stringify(assets)+';\n'+readFileSync('worker.mjs','utf8'));
