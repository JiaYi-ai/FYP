import {existsSync, readFileSync, writeFileSync, mkdirSync, copyFileSync} from 'node:fs';
// In the site checkout the three adapter ZIPs are staged in downloads/.
// Rebuild from the web repository by fetching the exact demo release.

const release = 'https://raw.githubusercontent.com/JiaYi-ai/demo1/c814d5b58ddaf21b2b72dd36bd8cb1cafaa7b57d/NarrativeCompanion/Downloads/';
const assets = {};
const types = {html:'text/html; charset=UTF-8',css:'text/css',js:'text/javascript',zip:'application/zip'};
for (const path of ['index.html','games.html','downloads.html','statistics.html','data.js','app.js','style.css',
  'panel-preview.html','downloads/detective.zip','downloads/romance.zip','downloads/adventure.zip']) {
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
