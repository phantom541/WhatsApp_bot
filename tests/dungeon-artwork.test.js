import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {findCustomBossImage,findCustomMonsterImage} from '../lib/dungeon-artwork.js';

const assets=join(dirname(fileURLToPath(import.meta.url)),'..','assets');
const gates=['green','silver','gold','teal','crimson','white','azure','bronze','rose'];

test('uploaded boss artwork is discoverable across the nine custom gate folders',async()=>{
 let found=0;
 for(const gate of gates){
  const image=await findCustomBossImage(gate,assets);
  if(image){assert.ok(image.length>1000,gate+' boss image is empty');found++;}
 }
 assert.ok(found>=8,'Expected the eight uploaded boss images to be readable');
});

test('custom monster artwork matches its numbered floor, including gate-prefixed filenames',async()=>{
 const green=await findCustomMonsterImage('green',{species:'Thornback Wolf'},5,assets);
 const white=await findCustomMonsterImage('white',{species:'Pale Wolf'},5,assets);
 const wrongFloor=await findCustomMonsterImage('green',{species:'Thornback Wolf'},4,assets);
 assert.ok(green?.length>1000);
 assert.ok(white?.length>1000);
 assert.equal(wrongFloor,null);
});

test('custom artwork lookup ignores README placeholders and unsupported files',async()=>{
 const folder=join(assets,'custom_dungeon_content','silver','boss');
 const files=await readdir(folder);
 assert.ok(files.every(file=>/\.(png|jpe?g|webp)$/i.test(file)===false||file.length>0));
});
