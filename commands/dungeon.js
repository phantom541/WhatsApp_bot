import {readFile} from 'node:fs/promises';
import sharp from 'sharp';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
import {readDatabase,updateDatabase} from '../lib/database.js';
import {DUNGEONS,dungeonKey,dungeonCaption} from '../lib/dungeons.js';
import {BESTIARY,BOSS_MOVES,dungeonEnemy} from '../lib/dungeon-combat.js';
import {MONSTER_MOVES} from '../lib/dungeon-monster-moves.js';
import {groupId,world,beginBattle,endBattle} from '../lib/world-events.js';
const root=join(dirname(fileURLToPath(import.meta.url)),'..','assets');
const bossImages=join(root,'dungeon_bosses');
const monsterImages=join(root,'dungeon_monsters');
const gateImages=join(root,'dungeon_gates');
const GATE_FILES=Object.freeze({blue:'blue.png',orange:'orange.png',red:'red.png',purple:'purple.png',black:'black.png','purple-black':'purple-black.png'});
async function sendGateImage(sock,message,key,caption){
 try{return await sock.sendMessage(message.key.remoteJid,{image:await readFile(join(gateImages,GATE_FILES[key])),caption},{quoted:message});}
 catch(error){if(error.code!=='ENOENT')throw error;return sock.sendMessage(message.key.remoteJid,{text:caption+'\\n\\n🖼️ Gate image missing: assets/dungeon_gates/'+GATE_FILES[key]},{quoted:message});}
}
const BOSS_FILES=Object.freeze({blue:'glacior.png',orange:'ignarok.png',red:'varkhaz.png',purple:'nyxara.png',black:'morvath.png','purple-black':'xalthor.png'});
const xml=value=>String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
async function makeMonsterCard(enemy,floor,prefix,artworkBuffer){
 const palette={
  blue:{a:'#27d9ff',b:'#2457c5',c:'#071a36'},
  orange:{a:'#ffbd54',b:'#d65b20',c:'#351307'},
  red:{a:'#ff5a75',b:'#a51e45',c:'#300817'},
  purple:{a:'#d39aff',b:'#7138c5',c:'#1c1038'},
  black:{a:'#a8b5d0',b:'#45516e',c:'#0b1020'},
  'purple-black':{a:'#d58bff',b:'#542b9b',c:'#100b25'}
 };
 const colors=palette[enemy.dungeonKey]||palette.purple;
 const moves=(enemy.boss?BOSS_MOVES[enemy.dungeonKey]:MONSTER_MOVES[enemy.species])||[];
 const moveRows=moves.slice(0,6).map((move,i)=>{
  const y=1034+i*57;
  return '<rect x="62" y="'+(y-36)+'" width="1076" height="46" rx="13" fill="'+(i%2?'#151b31':'#1c2440')+'" stroke="'+colors.a+'" stroke-opacity=".18"/><circle cx="91" cy="'+(y-12)+'" r="15" fill="'+colors.b+'"/><text x="91" y="'+(y-5)+'" text-anchor="middle" font-family="Arial,sans-serif" font-size="17" font-weight="bold" fill="#ffffff">'+(i+1)+'</text><text x="122" y="'+y+'" font-family="Arial,sans-serif" font-size="24" font-weight="bold" fill="#f4f2ff">'+xml(move[0])+'</text><text x="1105" y="'+y+'" text-anchor="end" font-family="Arial,sans-serif" font-size="20" fill="'+colors.a+'">PWR '+move[1]+'  •  ACC '+move[2]+'%</text>';
 }).join('');
 const stat=(label,value,x,y,icon)=>'<rect x="'+x+'" y="'+y+'" width="236" height="142" rx="18" fill="#10182b" stroke="'+colors.a+'" stroke-opacity=".38"/><text x="'+(x+22)+'" y="'+(y+38)+'" font-family="Arial,sans-serif" font-size="19" font-weight="bold" fill="'+colors.a+'">'+icon+' '+label+'</text><text x="'+(x+22)+'" y="'+(y+100)+'" font-family="Arial,sans-serif" font-size="45" font-weight="bold" fill="#ffffff">'+xml(value)+'</text>';
 const art=artworkBuffer?'<image href="data:image/png;base64,'+artworkBuffer.toString('base64')+'" x="66" y="258" width="492" height="620" preserveAspectRatio="xMidYMid slice"/>':'<text x="312" y="570" text-anchor="middle" font-family="Arial,sans-serif" font-size="27" fill="#d7d5e8">ARTWORK NOT UPLOADED</text>';
 const title=xml(enemy.species);
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1450" viewBox="0 0 1200 1450"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+colors.c+'"/><stop offset=".52" stop-color="#11172c"/><stop offset="1" stop-color="#080d1b"/></linearGradient><linearGradient id="panel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#27314d"/><stop offset="1" stop-color="#11182b"/></linearGradient><linearGradient id="artShade" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#050914" stop-opacity="0"/><stop offset="1" stop-color="#050914" stop-opacity=".96"/></linearGradient><filter id="glow"><feGaussianBlur stdDeviation="12"/></filter><clipPath id="portrait"><rect x="66" y="258" width="492" height="620" rx="24"/></clipPath></defs><rect width="1200" height="1450" fill="url(#bg)"/><circle cx="1070" cy="115" r="210" fill="'+colors.a+'" opacity=".08" filter="url(#glow)"/><circle cx="1050" cy="120" r="115" fill="none" stroke="'+colors.a+'" stroke-opacity=".16" stroke-width="2"/><rect x="22" y="22" width="1156" height="1406" rx="32" fill="none" stroke="'+colors.a+'" stroke-width="3"/><rect x="34" y="34" width="1132" height="1382" rx="25" fill="none" stroke="#ffffff" stroke-opacity=".09" stroke-width="1"/><text x="64" y="91" font-family="Arial,sans-serif" font-size="25" font-weight="bold" letter-spacing="4" fill="'+colors.a+'">COCO  /  DIMENSIONAL BESTIARY</text><text x="64" y="169" font-family="Arial,sans-serif" font-size="51" font-weight="bold" fill="#ffffff">'+title+'</text><rect x="64" y="190" width="340" height="38" rx="19" fill="'+colors.b+'"/><text x="234" y="216" text-anchor="middle" font-family="Arial,sans-serif" font-size="17" font-weight="bold" letter-spacing="2" fill="#ffffff">'+(enemy.boss?'FLOOR GUARDIAN':'DUNGEON ENTITY')+'</text><text x="1128" y="216" text-anchor="end" font-family="Arial,sans-serif" font-size="20" fill="#d9e1f5">FLOOR '+String(floor).padStart(2,'0')+' / 10   •   LV '+xml(enemy.level)+'</text><g clip-path="url(#portrait)">'+art+'<rect x="66" y="258" width="492" height="620" fill="url(#artShade)"/></g><rect x="66" y="258" width="492" height="620" rx="24" fill="none" stroke="'+colors.a+'" stroke-width="3"/><path d="M88 288h75M88 288v75M536 288h-75M536 288v75M88 848h75M88 848v-75M536 848h-75M536 848v-75" fill="none" stroke="'+colors.a+'" stroke-width="4"/><text x="96" y="804" font-family="Arial,sans-serif" font-size="18" letter-spacing="3" fill="'+colors.a+'">ENTITY IDENTIFICATION</text><text x="96" y="842" font-family="Arial,sans-serif" font-size="29" font-weight="bold" fill="#ffffff">'+title+'</text><rect x="586" y="258" width="548" height="620" rx="24" fill="url(#panel)" stroke="'+colors.a+'" stroke-opacity=".55" stroke-width="2"/><text x="624" y="315" font-family="Arial,sans-serif" font-size="25" font-weight="bold" letter-spacing="2" fill="'+colors.a+'">COMBAT READOUT</text><text x="1100" y="315" text-anchor="end" font-family="Arial,sans-serif" font-size="17" fill="#aab6d2">SCAN / 100%</text>'+stat('HEALTH',enemy.hp,624,354,'♥')+stat('ATTACK',enemy.attack,880,354,'⚔')+stat('DEFENCE',enemy.defense,624,516,'⬡')+stat('SPEED',enemy.speed,880,516,'ϟ')+'<rect x="624" y="690" width="492" height="142" rx="18" fill="#0c1427" stroke="'+colors.a+'" stroke-opacity=".35"/><text x="652" y="735" font-family="Arial,sans-serif" font-size="18" fill="'+colors.a+'" letter-spacing="2">THREAT SIGNATURE</text><text x="652" y="783" font-family="Arial,sans-serif" font-size="28" font-weight="bold" fill="#ffffff">'+(enemy.boss?'FLOOR BOSS / EXTREME':'HOSTILE / ACTIVE')+'</text><text x="652" y="814" font-family="Arial,sans-serif" font-size="16" fill="#b7c2d9">DIMENSIONAL ENERGY DETECTED</text><text x="64" y="946" font-family="Arial,sans-serif" font-size="30" font-weight="bold" fill="#ffffff">⚡ TECHNIQUE MATRIX</text><text x="1136" y="946" text-anchor="end" font-family="Arial,sans-serif" font-size="17" letter-spacing="2" fill="'+colors.a+'">COMBAT DATA / '+moves.length+' MOVES</text>'+moveRows+'<text x="64" y="1400" font-family="Arial,sans-serif" font-size="18" letter-spacing="2" fill="'+colors.a+'">COCO HUNTER SYSTEM  •  BATTLE LINK: '+xml(prefix)+'battlefight 1-4</text><text x="1136" y="1400" text-anchor="end" font-family="Arial,sans-serif" font-size="16" fill="#8794b2">CLASSIFIED DOSSIER</text></svg>';
 return sharp(Buffer.from(svg,'utf8')).png().toBuffer();
}
export default {name:'dungeon',requiresStarter:true,description:'Explore ten-floor dungeons',async execute({sender,reply,args,prefix,sock,message}){
 const action=(args[0]||'').toLowerCase(),group=groupId(message.key.remoteJid);
 if(action==='leave'||action==='exit'){const result=await updateDatabase(db=>{const p=db.players[sender];if(!p.activeDungeon)return 'You are not inside a dungeon.';const name=DUNGEONS[p.activeDungeon].name,floor=p.dungeonFloor||1;const reward=floor>=6?floor*200:0;p.coins=(p.coins||0)+reward;p.activeDungeon=null;p.dungeonFloor=0;p.dungeonBattle=null;if(group&&world(db).battles[group]?.player===sender)endBattle(db,group);return '🚪 Left '+name+'. '+(reward?'Partial reward: '+reward+' coins.':'No partial reward before clearing floor 5.')});return reply(result)}
 if(action==='enter'){const key=dungeonKey(args.slice(1).join(' '));if(!key)return reply('Choose a gate: '+Object.keys(DUNGEONS).join(', '));const result=await updateDatabase(db=>{const p=db.players[sender];if(p.activeEncounter||p.pendingRecruit)return 'Finish your wild encounter first.';if(group&&(world(db).spawns[group]||world(db).battles[group]))return 'A spawn or battle is active in this group.';if(p.activeDungeon)return 'Already inside '+DUNGEONS[p.activeDungeon].name+'.';p.activeDungeon=key;p.dungeonFloor=1;p.dungeonBattle=null;p.dungeonEnteredAt=Date.now();return null});if(result)return reply(result);return sendGateImage(sock,message,key,[
 '✧ ═══ ◈ 𝐃𝐈𝐌𝐄𝐍𝐒𝐈𝐎𝐍𝐀𝐋 𝐁𝐑𝐄𝐀𝐂𝐇 ◈ ═══ ✧',
 '🔷 *'+DUNGEONS[key].name.toUpperCase()+'*',
 '╚══════════════════════════════╝',
 '',
 '🌀 *GATE LINK ESTABLISHED*',
 '🚪 STATUS  /  *ENTRY CONFIRMED*',
 '📍 DEPTH  /  *FLOOR 01 / 10*',
 '⚠️ THREAT  /  *UNKNOWN*',
 '🎯 MISSION  /  Clear all 10 floors',
 '💠 GATE CORE  /  *UNDETECTED*',
 '━━━━━━━━━━ ✦ ━━━━━━━━━━',
 '',
 '⌬ ENTRY PROTOCOL COMPLETE',
 '',
 '🔮 _'+DUNGEONS[key].scry+'_',
 '',
 '\n_The gate seals behind you. Heavy mana fills the air. Something is waiting deeper inside._',
 '',
 '\n⚔️ *MISSION LINK ACTIVE*',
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
  const dbNow=await readDatabase();const active=dbNow.players[sender]?.dragons?.find(d=>dbNow.players[sender]?.party?.includes(d.id)&&d.hp>0);const caption='⚔️ *DUNGEON BATTLE INITIATED* ⚔️\n━━━━━━━━━━━━━━━━━━\n🏰 Floor '+r.floor+'/10\n🐉 *Your dragon:* '+(active?.species||'Unknown')+' Lv.'+(active?.level||'?')+'\n🆚 *Opponent:* '+r.enemy.species+(r.enemy.boss?' 👑 BOSS':'')+'\n❤️ Enemy HP: '+r.enemy.hp+' | Level '+r.enemy.level+'\n━━━━━━━━━━━━━━━━━━\nUse '+prefix+'battlefight 1-4 to attack.';
  const key=r.enemy.dungeonKey||(await readDatabase()).players[sender]?.activeDungeon;
  const file=r.enemy.boss?BOSS_FILES[key]:r.enemy.species.toLowerCase().replace(/[^a-z0-9]+/g,'_')+'.png';
  const folder=r.enemy.boss?bossImages:join(monsterImages,key||'');
  let artworkBuffer=null;
  try{
   artworkBuffer=await readFile(join(folder,file));

  }catch(error){
   if(error.code!=='ENOENT')throw error;

  }
  const card=await makeMonsterCard(r.enemy,r.floor,prefix,artworkBuffer);
  const scanMoves=(r.enemy.boss?BOSS_MOVES[r.enemy.dungeonKey]:MONSTER_MOVES[r.enemy.species])||[];
  return sock.sendMessage(message.key.remoteJid,{image:card,caption},{quoted:message});
 }if(action==='status'){const p=(await readDatabase()).players[sender];return reply(p.activeDungeon?'🌀 '+DUNGEONS[p.activeDungeon].name+' | Floor '+(p.dungeonFloor||1)+'/10\n'+(p.dungeonBattle?'Enemy: '+p.dungeonBattle.enemy.species+' HP '+p.dungeonBattle.enemy.hp:'Use '+prefix+'dungeon next'):'Not inside a dungeon.')}
 if(action==='monsters'){const key=dungeonKey(args.slice(1).join(' '));if(!key)return reply('Use '+prefix+'dungeon monsters blue');const b=BESTIARY[key];return reply('📖 '+DUNGEONS[key].name+'\nMonsters: '+b.mobs.join(', ')+'\nFloor 10 boss: '+b.boss)}
 const key=dungeonKey(args.join(' '));if(!key)return reply('Use '+prefix+'dungeons, '+prefix+'dungeon enter blue, or '+prefix+'dungeon status.');
 return sendGateImage(sock,message,key,dungeonCaption(key,prefix));
}};