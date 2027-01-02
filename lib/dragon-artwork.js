import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {dragonSpeciesInfo} from './dragons.js';
import {dragonProfile} from './dragon-combat-profile.js';

const CACHE_DIR=join(process.cwd(),'data','dragon-artwork');
const GUILD_DRAGON_ART={voidark:'voidark.png',voltharion:'voltharion.png','aetherion omega':'aetherion_omega.png'};
const MODEL=process.env.OPENAI_IMAGE_MODEL||'gpt-image-2.5-flare';
const safe=value=>String(value||'').replace(/[\r\n]+/g,' ').trim().slice(0,400);
function artworkPrompt(encounter){
 const meta=dragonSpeciesInfo(encounter.species)||{};
 const profile=dragonProfile(encounter.species,encounter.dragonClass);
 const description=meta.description||'A distinctive '+(meta.dragonClass||encounter.dragonClass||'fantasy')+' dragon. Design original visual features that communicate its species identity and elemental nature.';
 return [
  'Create one original, premium fantasy creature concept-art image for a dragon in a collectible creature RPG.',
  'Dragon species/name: '+safe(encounter.species)+'.',
  'Class: '+safe(encounter.dragonClass||meta.dragonClass||'Unknown')+'.',
  'Rarity: '+safe(encounter.rarity||meta.rarity||'Unknown')+'.',
  'Known lore/description: '+safe(description),
  'Elemental combat identity: '+safe(profile.type)+'.',
  'Visual direction: highly detailed full-body dragon, anatomically coherent, distinctive silhouette, expressive face, visible wings/limbs/tail appropriate to the species, dynamic but readable pose, cinematic atmospheric environment matching its element, rich controlled lighting, polished game concept art, strong focal subject.',
  'Make this species visually recognizable and not a generic dragon. Do not include text, labels, logos, borders, cards, watermarks, UI, or multiple creatures.',
  'Portrait composition, subject fully visible, 1024x1536.'
 ].join('\n');
}
export async function getDragonArtwork(encounter){
 const guildImage=GUILD_DRAGON_ART[String(encounter?.species||'').trim().toLowerCase()];
 if(guildImage){
  try{return await readFile(join(process.cwd(),'assets','guild_dragons',guildImage));}
  catch(error){if(error.code!=='ENOENT')throw error;}
 }
 const key=process.env.OPENAI_API_KEY;
 if(!key)throw new Error('OPENAI_API_KEY is not configured');
 const speciesKey=createHash('sha256').update(String(encounter.species||'unknown').toLowerCase()).digest('hex').slice(0,24);
 await mkdir(CACHE_DIR,{recursive:true});
 const file=join(CACHE_DIR,speciesKey+'.png');
 try{return await readFile(file);}catch(error){if(error.code!=='ENOENT')throw error;}
 const response=await fetch('https://api.openai.com/v1/images/generations',{
  method:'POST',
  headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
  body:JSON.stringify({model:MODEL,prompt:artworkPrompt(encounter),size:'1024x1536',quality:'medium',output_format:'png',n:1}),
  signal:AbortSignal.timeout(120000)
 });
 if(!response.ok){const detail=await response.text().catch(()=> '');throw new Error('OpenAI image API '+response.status+': '+detail.slice(0,500));}
 const payload=await response.json();
 const encoded=payload.data?.[0]?.b64_json;
 if(!encoded)throw new Error('Image API returned no image data');
 // Keep artwork generation independent from Sharp so Android test/runtime imports work.
 const png=Buffer.from(encoded,'base64');
 await writeFile(file,png);
 return png;
}
