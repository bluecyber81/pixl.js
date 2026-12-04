import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {publicAsset} from '../public/offline-core.mjs';
const dist=path.resolve(process.argv[2]);
const identity=JSON.parse(await fs.readFile(path.join(dist,'web-build-identity.json'),'utf8'));
async function walk(dir){
  const files=[];
  for(const item of await fs.readdir(dir,{withFileTypes:true})){
    const abs=path.join(dir,item.name);
    if(item.isDirectory())files.push(...await walk(abs));
    else if(item.isFile()&&publicAsset(path.relative(dist,abs).split(path.sep).join('/')))files.push(abs);
  }
  return files;
}
const entries=[];
for(const abs of (await walk(dist)).sort()){
  const data=await fs.readFile(abs);
  entries.push({path:path.relative(dist,abs).split(path.sep).join('/'),bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')});
}
const manifest={schema:1,basePath:identity.basePath,version:identity.applicationVersion,sourceId:identity.sourceId,bytes:entries.reduce((n,f)=>n+f.bytes,0),files:entries};
await fs.writeFile(path.join(dist,'offline-manifest.json'),JSON.stringify(manifest)+'\n');
console.log(JSON.stringify({offlineFiles:entries.length,offlineBytes:manifest.bytes,base:manifest.basePath}));
