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
const assets=join(root,'dungeons');
const bossImages=join(root,'dungeon_bosses');
const monsterImages=join(root,'dungeon_monsters');
const BOSS_FILES=Object.freeze({blue:'glacior.png',orange:'ignarok.png',red:'varkhaz.png',purple:'nyxara.png',black:'morvath.png','purple-black':'xalthor.png'});
const xml=value=>String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
async function makeMonsterCard(enemy,floor,prefix,artworkBuffer){
 const moves=enemy.boss?BOSS_MOVES[enemy.dungeonKey]:MONSTER_MOVES[enemy.species];
 const moveRows=(moves||[]).slice(0,6).map((move,i)=>{
  const y=1010+i*54;
  return '<rect x="62" y="'+(y-36)+'" width="1076" height="46" rx="10" fill="'+(i%2?'#29213f':'#211c35')+'"/><text x="84" y="'+y+'" font-family="Arial,sans-serif" font-size="25" fill="#f1edff">'+(i+1)+'. '+xml(move[0])+'</text><text x="1110" y="'+y+'" text-anchor="end" font-family="Arial,sans-serif" font-size="22" fill="#c4b5fd">PWR '+move[1]+'  •  ACC '+move[2]+'%</text>';
 }).join('');
 const stat=(label,value,x,y,icon)=>'<text x="'+x+'" y="'+y+'" font-family="Arial,sans-serif" font-size="21" font-weight="bold" fill="#c9b8ff">'+icon+' '+label+'</text><text x="'+x+'" y="'+(y+48)+'" font-family="Arial,sans-serif" font-size="40" font-weight="bold" fill="#ffffff">'+value+'</text>';
 const art=artworkBuffer?'<image href="data:image/png;base64,'+artworkBuffer.toString('base64')+'" x="78" y="260" width="440" height="570" preserveAspectRatio="xMidYMid meet"/>':'<text x="298" y="540" text-anchor="middle" font-family="Arial,sans-serif" font-size="28" fill="#c4b5fd">ARTWORK UNAVAILABLE</text>';
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1400" viewBox="0 0 1200 1400"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#10172d"/><stop offset=".55" stop-color="#241936"/><stop offset="1" stop-color="#422054"/></linearGradient><linearGradient id="glow" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8064c9" stop-opacity=".28"/><stop offset="1" stop-color="#241936" stop-opacity=".05"/></linearGradient></defs><rect width="1200" height="1400" fill="url(#bg)"/><rect x="26" y="26" width="1148" height="1348" rx="30" fill="none" stroke="#b5a0f0" stroke-width="4"/><text x="64" y="88" font-family="Arial,sans-serif" font-size="27" font-weight="bold" letter-spacing="2" fill="#c9b8ff">✧ COCO  /  DUNGEON BESTIARY ✧</text><text x="64" y="164" font-family="Arial,sans-serif" font-size="49" font-weight="bold" fill="#ffffff">'+xml(enemy.species)+'</text><text x="66" y="212" font-family="Arial,sans-serif" font-size="25" fill="#d9d5ed">'+(enemy.boss?'DUNGEON BOSS':'DUNGEON MONSTER')+'  •  FLOOR '+String(floor).padStart(2,'0')+' / 10  •  LEVEL '+enemy.level+'</text><rect x="58" y="244" width="484" height="620" rx="22" fill="url(#glow)" stroke="#8064c9" stroke-opacity=".55" stroke-width="2"/>'+art+'<rect x="566" y="244" width="576" height="620" rx="22" fill="#211c35" stroke="#8064c9" stroke-opacity=".5" stroke-width="2"/><text x="606" y="300" font-family="Arial,sans-serif" font-size="25" font-weight="bold" fill="#c9b8ff">COMBAT ATTRIBUTES</text>'+stat('HEALTH',enemy.hp,610,380,'HP')+stat('ATTACK',enemy.attack,875,380,'ATK')+stat('DEFENSE',enemy.defense,610,560,'DEF')+stat('SPEED',enemy.speed,875,560,'SPD')+'<rect x="606" y="730" width="496" height="88" rx="14" fill="#302544"/><text x="632" y="766" font-family="Arial,sans-serif" font-size="20" fill="#c9b8ff">THREAT CLASS</text><text x="632" y="800" font-family="Arial,sans-serif" font-size="27" font-weight="bold" fill="#ffffff">'+(enemy.boss?'FLOOR GUARDIAN':'HOSTILE ENTITY')+'</text><text x="64" y="930" font-family="Arial,sans-serif" font-size="32" font-weight="bold" fill="#c9b8ff">TECHNIQUE MATRIX</text>'+moveRows+'<text x="64" y="1360" font-family="Arial,sans-serif" font-size="22" fill="#c4b5fd">BATTLE LINK  /  '+xml(prefix)+'battlefight 1-4</text></svg>';
 return sharp(Buffer.from(svg,'utf8')).png().toBuffer();
}
export default {name:'dungeon',requiresStarter:true,description:'Explore ten-floor dungeons',async execute({sender,reply,args,prefix,sock,message}){
 const action=(args[0]||'').toLowerCase(),group=groupId(message.key.remoteJid);
 if(action==='leave'||action==='exit'){const result=await updateDatabase(db=>{const p=db.players[sender];if(!p.activeDungeon)return 'You are not inside a dungeon.';const name=DUNGEONS[p.activeDungeon].name,floor=p.dungeonFloor||1;const reward=floor>=6?floor*200:0;p.coins=(p.coins||0)+reward;p.activeDungeon=null;p.dungeonFloor=0;p.dungeonBattle=null;if(group&&world(db).battles[group]?.player===sender)endBattle(db,group);return '🚪 Left '+name+'. '+(reward?'Partial reward: '+reward+' coins.':'No partial reward before clearing floor 5.')});return reply(result)}
 if(action==='enter'){const key=dungeonKey(args.slice(1).join(' '));if(!key)return reply('Choose a gate: '+Object.keys(DUNGEONS).join(', '));const result=await updateDatabase(db=>{const p=db.players[sender];if(p.activeEncounter||p.pendingRecruit)return 'Finish your wild encounter first.';if(group&&(world(db).spawns[group]||world(db).battles[group]))return 'A spawn or battle is active in this group.';if(p.activeDungeon)return 'Already inside '+DUNGEONS[p.activeDungeon].name+'.';p.activeDungeon=key;p.dungeonFloor=1;p.dungeonBattle=null;p.dungeonEnteredAt=Date.now();return null});if(result)return reply(result);return reply([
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
   await sock.sendMessage(message.key.remoteJid,{image:artworkBuffer,caption},{quoted:message});
  }catch(error){
   if(error.code!=='ENOENT')throw error;
   await reply(caption+'\\n(Monster artwork is not installed yet.)');
  }
  const card=await makeMonsterCard(r.enemy,r.floor,prefix,artworkBuffer);
  const scanMoves=(r.enemy.boss?BOSS_MOVES[r.enemy.dungeonKey]:MONSTER_MOVES[r.enemy.species])||[];
  const scanText='✧ 𝐃𝐔𝐍𝐆𝐄𝐎𝐍 𝐄𝐍𝐓𝐈𝐓𝐘 𝐒𝐂𝐀𝐍 ✧\\n\\n🌌 *'+r.enemy.species+'*  /  '+(r.enemy.boss?'BOSS':'MONSTER')+'\\n🏰 FLOOR  /  '+String(r.floor).padStart(2,'0')+' OF 10   •   LEVEL '+r.enemy.level+'\\n\\n📊 *COMBAT ATTRIBUTES*\\n❤️ HP  /  '+r.enemy.hp+'\\n⚔️ ATTACK  /  '+r.enemy.attack+'\\n🛡️ DEFENCE  /  '+r.enemy.defense+'\\n💨 SPEED  /  '+r.enemy.speed+'\\n🎯 THREAT  /  '+(r.enemy.boss?'FLOOR GUARDIAN':'HOSTILE ENTITY')+'\\n\\n⚡ *TECHNIQUE MATRIX*\\n'+scanMoves.slice(0,6).map((m,i)=>(i+1)+'. '+m[0]+'  |  PWR '+m[1]+'  |  ACC '+m[2]+'%').join('\\n')+'\\n\\n⌬ HUNTER DATABASE  /  RECORD COMPLETE';
  return sock.sendMessage(message.key.remoteJid,{image:card,caption:scanText},{quoted:message});
 }if(action==='status'){const p=(await readDatabase()).players[sender];return reply(p.activeDungeon?'🌀 '+DUNGEONS[p.activeDungeon].name+' | Floor '+(p.dungeonFloor||1)+'/10\n'+(p.dungeonBattle?'Enemy: '+p.dungeonBattle.enemy.species+' HP '+p.dungeonBattle.enemy.hp:'Use '+prefix+'dungeon next'):'Not inside a dungeon.')}
 if(action==='monsters'){const key=dungeonKey(args.slice(1).join(' '));if(!key)return reply('Use '+prefix+'dungeon monsters blue');const b=BESTIARY[key];return reply('📖 '+DUNGEONS[key].name+'\nMonsters: '+b.mobs.join(', ')+'\nFloor 10 boss: '+b.boss)}
 const key=dungeonKey(args.join(' '));if(!key)return reply('Use '+prefix+'dungeons, '+prefix+'dungeon enter blue, or '+prefix+'dungeon status.');
 const caption=dungeonCaption(key,prefix);try{const image=await readFile(join(assets,DUNGEONS[key].image));return sock.sendMessage(message.key.remoteJid,{image,caption},{quoted:message})}catch(error){if(error.code!=='ENOENT')throw error;return reply(caption+'\n(Gate image missing on server.)')}
}};