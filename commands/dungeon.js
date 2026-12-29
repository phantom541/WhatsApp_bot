import {readFile,readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
import {readDatabase,updateDatabase} from '../lib/database.js';
import {DUNGEONS,dungeonKey,dungeonCaption} from '../lib/dungeons.js';
import {BESTIARY,BOSS_MOVES,dungeonEnemy} from '../lib/dungeon-combat.js';
import {MONSTER_MOVES} from '../lib/dungeon-monster-moves.js';
import {groupId,world,beginBattle,endBattle} from '../lib/world-events.js';
const root=join(dirname(fileURLToPath(import.meta.url)),'..','assets');
const bossCards=join(root,'dungeon_boss_cards');
const bossArtwork=join(root,'dungeon_bosses');
const monsterCards=join(root,'monster_cards');
const monsterArtwork=join(root,'dungeon_monsters');
const gateImages=join(root,'dungeon_gates');
const GATE_FILES=Object.freeze(Object.fromEntries(Object.entries(DUNGEONS).map(([key,gate])=>[key,gate.image])));
async function sendGateImage(sock,message,key,caption){
 const preferred=[join(gateImages,key,'gate.png'),join(gateImages,GATE_FILES[key])];
 for(const path of preferred){
  try{return await sock.sendMessage(message.key.remoteJid,{image:await readFile(path),caption},{quoted:message});}
  catch(error){if(error.code!=='ENOENT')throw error;}
 }
 // Uploaded gate artwork may have its original/random filename. Find an image in that gate folder.
 let files=[];
 try{files=(await readdir(join(gateImages,key))).filter(file=>/\\.(png|jpe?g|webp)$/i.test(file)).sort();}
 catch(error){if(error.code!=='ENOENT')throw error;}
 for(const file of files){
  try{return await sock.sendMessage(message.key.remoteJid,{image:await readFile(join(gateImages,key,file)),caption},{quoted:message});}
  catch(error){if(error.code!=='ENOENT')throw error;}
 }
 return sock.sendMessage(message.key.remoteJid,{text:caption+'\\n\\n🖼️ Add a gate image at assets/dungeon_gates/'+key+'/'},{quoted:message});
}
const BOSS_FILES=Object.freeze({blue:'glacior',orange:'ignarok',red:'varkhaz',purple:'nyxara',black:'morvath','purple-black':'xalthor',green:'sylvaroth',silver:'argentis',gold:'aurexion',teal:'thalassor',crimson:'kharzun',white:'eiravelle',azure:'voltaris',bronze:'bronthelm',rose:'rosethorn'});
const customMonsterArtwork=join(root,'custom_dungeon_content');
async function findCustomMonsterImage(key,enemy,floor){
 if(enemy.boss)return null;
 const folder=join(customMonsterArtwork,key,'monsters');
 let files=[];
 try{files=(await readdir(folder)).filter(file=>/\\.(png|jpe?g|webp)$/i.test(file)).sort();}
 catch(error){if(error.code!=='ENOENT')throw error;}
 if(!files.length)return null;
 const normalized=String(enemy.species||'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');
 const exact=files.find(file=>file.toLowerCase().replace(/\\.(png|jpe?g|webp)$/i,'').replace(/^\\d+_/,'').toLowerCase()===normalized);
 const selected=exact||files[Math.max(0,((Number(floor)||1)-1)%files.length)];
 try{return await readFile(join(folder,selected));}
 catch(error){if(error.code!=='ENOENT')throw error;return null;}
}
export default {name:'dungeon',requiresStarter:true,description:'Explore fifteen-floor dungeons',async execute({sender,reply,args,prefix,sock,message}){
 const action=(args[0]||'').toLowerCase(),group=groupId(message.key.remoteJid);
 if(action==='leave'||action==='exit'){const result=await updateDatabase(db=>{const p=db.players[sender];if(!p.activeDungeon)return 'You are not inside a dungeon.';const name=DUNGEONS[p.activeDungeon].name,floor=p.dungeonFloor||1;const reward=floor>=6?floor*200:0;p.coins=(p.coins||0)+reward;p.activeDungeon=null;p.dungeonFloor=0;p.dungeonBattle=null;if(group&&world(db).battles[group]?.player===sender)endBattle(db,group);return '🚪 Left '+name+'. '+(reward?'Partial reward: '+reward+' coins.':'No partial reward before clearing floor 5.')});return reply(result)}
 if(action==='enter'){const key=dungeonKey(args.slice(1).join(' '));if(!key)return reply('Choose a gate: '+Object.keys(DUNGEONS).join(', '));const result=await updateDatabase(db=>{const p=db.players[sender];if(p.activeEncounter||p.pendingRecruit)return 'Finish your wild encounter first.';if(group&&(world(db).spawns[group]||world(db).battles[group]))return 'A spawn or battle is active in this group.';if(p.activeDungeon)return 'Already inside '+DUNGEONS[p.activeDungeon].name+'.';p.activeDungeon=key;p.dungeonFloor=1;p.dungeonBattle=null;p.dungeonEnteredAt=Date.now();return null});if(result)return reply(result);return sendGateImage(sock,message,key,[
 '✧ ═══ ◈ 𝐃𝐈𝐌𝐄𝐍𝐒𝐈𝐎𝐍𝐀𝐋 𝐁𝐑𝐄𝐀𝐂𝐇 ◈ ═══ ✧',
 '🔷 *'+DUNGEONS[key].name.toUpperCase()+'*',
 '╚══════════════════════════════╝',
 '',
 '🌀 *GATE LINK ESTABLISHED*',
 '🚪 STATUS  /  *ENTRY CONFIRMED*',
 '📍 DEPTH  /  *FLOOR 01 / 15*',
 '⚠️ THREAT  /  *UNKNOWN*',
 '👾 *CREATURES IN THIS DUNGEON*',
 ...BESTIARY[key].mobs.map(name=>'• '+name),
 '👑 *FLOOR 15 BOSS:* '+BESTIARY[key].boss,
 '🎯 MISSION  /  Clear all 15 floors',
 '💠 GATE CORE  /  *UNDETECTED*',
 '━━━━━━━━━━ ✦ ━━━━━━━━━━',
 '',
 '⌬ ENTRY PROTOCOL COMPLETE',
 '',
 '🔮 _'+DUNGEONS[key].scry+'_',
 '',
 '_The gate seals behind you. Heavy mana fills the air. Something is waiting deeper inside._',
 '',
 '⚔️ *MISSION LINK ACTIVE*',
 '➤ *'+prefix+'dungeon next*'
].join('\n'));}
 if(action==='next'||action==='fight'){
  const r=await updateDatabase(db=>{
   const p=db.players[sender];
   if(!p.activeDungeon)return {error:'Enter a dungeon first.'};
   if(p.dungeonBattle)return {existing:true,enemy:p.dungeonBattle.enemy,floor:p.dungeonFloor};
   if(group&&world(db).spawns[group])return {error:'A wild dragon is already spawned in this group.'};
   if(group&&world(db).battles[group]&&world(db).battles[group].player!==sender)return {error:'Another battle is active in this group.'};
   if(group&&!beginBattle(db,group,sender,'dungeon'))return {error:'This group is busy.'};
   const enemy=dungeonEnemy(p.activeDungeon,p.dungeonFloor||1);
   p.dungeonBattle={enemy,cardSent:true};
   return {enemy,floor:p.dungeonFloor};
  });
  if(r.error)return reply(r.error);
  if(r.existing)return reply('⚔️ *BATTLE IN PROGRESS*\n\n👾 Target: *'+r.enemy.species+'*\n\n_Your current encounter is still active. Finish it before opening the next one._\n\n⚔️ Attack: '+prefix+'battlefight 1-4\n📊 Status: '+prefix+'dungeon status');
  const dbNow=await readDatabase();const active=dbNow.players[sender]?.dragons?.find(d=>dbNow.players[sender]?.party?.includes(d.id)&&d.hp>0);const caption='⚔️ *DUNGEON BATTLE INITIATED* ⚔️\n━━━━━━━━━━━━━━━━━━\n🏰 Floor '+r.floor+'/15\n🐉 *Your dragon:* '+(active?.species||'Unknown')+' Lv.'+(active?.level||'?')+'\n🆚 *Opponent:* '+r.enemy.species+(r.enemy.boss?' 👑 BOSS':'')+'\n❤️ Enemy HP: '+r.enemy.hp+' | Level '+r.enemy.level+'\n━━━━━━━━━━━━━━━━━━\nUse '+prefix+'battlefight 1-4 to attack.';
  const key=r.enemy.dungeonKey||(await readDatabase()).players[sender]?.activeDungeon;
  const safeName=r.enemy.species.toLowerCase().replace(/[^a-z0-9]+/g,'_');
  const cardFile=r.enemy.boss?BOSS_FILES[key]+'_card.png':safeName+'_card.png';
  const artworkFile=r.enemy.boss?BOSS_FILES[key]+'.png':safeName+'.png';
  const cardPaths=r.enemy.boss?[join(bossCards,key,'boss_card.png'),join(bossCards,cardFile)]:[join(monsterCards,key||'',cardFile)];
  const artworkPaths=r.enemy.boss?[join(bossArtwork,key,'boss.png'),join(bossArtwork,artworkFile)]:[join(monsterArtwork,key||'',artworkFile)];
  let artworkBuffer=null;
  for(const path of [...cardPaths,...artworkPaths]){
   try{artworkBuffer=await readFile(path);break;}
   catch(error){if(error.code!=='ENOENT')throw error;}
  }
  // New gates and later-floor monsters may not have individual art yet.
  // Reuse existing art from this gate first, then any committed dungeon monster image.
  if(!artworkBuffer){
   const folders=[key,...Object.keys(DUNGEONS).filter(g=>g!==key)];
   for(const folder of folders){
    let files=[];try{files=(await readdir(join(monsterArtwork,folder))).filter(file=>file.toLowerCase().endsWith('.png')).sort();}
    catch(error){if(error.code!=='ENOENT')throw error;}
    if(!files.length)continue;
    try{artworkBuffer=await readFile(join(monsterArtwork,folder,files[0]));break;}
    catch(error){if(error.code!=='ENOENT')throw error;}
   }
  }
  if(artworkBuffer)return sock.sendMessage(message.key.remoteJid,{image:artworkBuffer,caption},{quoted:message});
  return reply(caption+'\\n🖼️ Dungeon artwork is not available in assets yet.');
 }if(action==='status'){const p=(await readDatabase()).players[sender];return reply(p.activeDungeon?'🌀 '+DUNGEONS[p.activeDungeon].name+' | Floor '+(p.dungeonFloor||1)+'/15\n'+(p.dungeonBattle?'Enemy: '+p.dungeonBattle.enemy.species+' HP '+p.dungeonBattle.enemy.hp:'Use '+prefix+'dungeon next'):'Not inside a dungeon.')}
 if(action==='monsters'){const key=dungeonKey(args.slice(1).join(' '));if(!key)return reply('Use '+prefix+'dungeon monsters blue');const b=BESTIARY[key];return reply('📖 '+DUNGEONS[key].name+'\nMonsters: '+b.mobs.join(', ')+'\nFloor 15 boss: '+b.boss)}
 const key=dungeonKey(args.join(' '));if(!key)return reply('Use '+prefix+'dungeons, '+prefix+'dungeon enter blue, or '+prefix+'dungeon status.');
 return sendGateImage(sock,message,key,dungeonCaption(key,prefix));
}};