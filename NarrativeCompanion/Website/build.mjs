import {readFileSync, writeFileSync, mkdirSync, copyFileSync} from 'node:fs';
// Game downloads are linked directly to a pinned demo1 release.
const assets = {};
const types = {html:'text/html; charset=UTF-8',css:'text/css',js:'text/javascript'};
for (const path of ['index.html','games.html','downloads.html','statistics.html','data.js','app.js','style.css',
  'panel-preview.html']) {
  assets['/'+path] = {type:types[path.split('.').pop()], content:readFileSync(path).toString('base64')};
}
mkdirSync('dist/server',{recursive:true});
mkdirSync('dist/.openai',{recursive:true});
copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
writeFileSync('dist/server/index.js',readFileSync('data.js','utf8')+'\nconst assets = '+JSON.stringify(assets)+';\n'+readFileSync('worker.mjs','utf8'));
