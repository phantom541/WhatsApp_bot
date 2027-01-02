import {readFile,readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
import {readDatabase,updateDatabase} from '../lib/database.js';
import {DUNGEONS,dungeonKey,dungeonCaption} from '../lib/dungeons.js';
import {canEnterDungeon} from '../lib/territories.js';
import {BESTIARY,BOSS_MOVES,dungeonEnemy} from '../lib/dungeon-combat.js';
import {MONSTER_MOVES} from '../lib/dungeon-monster-moves.js';
import {groupId,world,beginBattle,endBattle} from '../lib/world-events.js';
import {findCustomGateImage,findCustomBossImage,findCustomMonsterImage} from '../lib/dungeon-artwork.js';
import {partyDragon,setBattleLead} from '../lib/collection.js';
import {createBattleState} from '../lib/battle-state.js';
import {creditCurrency} from '../lib/economy.js';
import {createDungeonParty,joinDungeonParty,leaveDungeonParty,dungeonPartyInfo,startDungeonParty,activeDungeonPartyRun,endDungeonParty} from '../lib/dungeon-parties.js';
function sameDungeonRider(db,a,b){
 if(a===b)return true;
 const first=db.players?.[a],second=db.players?.[b];
 const aliasesA=new Set([a,...(first?.knownJids||[])].filter(Boolean));
 const aliasesB=new Set([b,...(second?.knownJids||[])].filter(Boolean));
 if([...aliasesA].some(id=>aliasesB.has(id)))return true;
 const digits=value=>String(value||'').split('@')[0].split(':')[0].replace(/\\D/g,'');
 const firstPhone=digits(first?.phoneNumber||a),secondPhone=digits(second?.phoneNumber||b);
 return firstPhone.length>=8&&secondPhone.length>=8&&firstPhone===secondPhone;
}
const root=join(dirname(fileURLToPath(import.meta.url)),'..','assets');
const bossCards=join(root,'dungeon_boss_cards');
const bossArtwork=join(root,'dungeon_bosses');
const monsterCards=join(root,'monster_cards');
const monsterArtwork=join(root,'dungeon_monsters');
const gateImages=join(root,'dungeon_gates');
const GATE_FILES=Object.freeze(Object.fromEntries(Object.entries(DUNGEONS).map(([key,gate])=>[key,gate.image])));
async function sendGateImage(sock,message,key,caption){
 const custom=await findCustomGateImage(key,root);
 if(custom)return sock.sendMessage(message.key.remoteJid,{image:custom,caption},{quoted:message});
 // Only the original six gates may use their original shared gate artwork.
 const legacyGates=new Set(['blue','orange','red','purple','black','purple-black']);
 if(legacyGates.has(key)){
  try{return await sock.sendMessage(message.key.remoteJid,{image:await readFile(join(gateImages,GATE_FILES[key])),caption},{quoted:message});}
  catch(error){if(error.code!=='ENOENT')throw error;}
 }
 return sock.sendMessage(message.key.remoteJid,{text:caption+'\n\n🖼️ This gate has no uploaded artwork yet: assets/dungeon_gates/'+key+'/'},{quoted:message});
}
const BOSS_FILES=Object.freeze({blue:'glacior',orange:'ignarok',red:'varkhaz',purple:'nyxara',black:'morvath','purple-black':'xalthor',green:'sylvaroth',silver:'argentis',gold:'aurexion',teal:'thalassor',crimson:'kharzun',white:'eiravelle',azure:'voltaris',bronze:'bronthelm',rose:'rosethorn'});
export default {name:'dungeon',requiresStarter:true,description:'Explore fifteen-floor dungeons',async execute({sender,reply,args,prefix,sock,message}){
 const action=(args[0]||'').toLowerCase(),group=groupId(message.key.remoteJid);
 if(action==='party'){
  if(!group)return reply('🏰 Dungeon parties work inside a WhatsApp group.');
  const sub=String(args[1]||'info').toLowerCase();
  if(sub==='create'){
   const result=await updateDatabase(db=>createDungeonParty(db,group,sender));
   if(result.error)return reply('🏰 '+result.error);
   return reply('🏰 *DUNGEON PARTY CREATED*\n\nLeader: @'+sender.split('@')[0]+'\nGate: '+DUNGEONS[result.party.gate].name+'\nFloor: '+result.party.floor+'/15\n\nEach rider must enter the same gate first, then use '+prefix+'dungeon party join.\nLeader advances with '+prefix+'dungeon next.');
  }
  if(sub==='join'){
   const result=await updateDatabase(db=>joinDungeonParty(db,group,sender));
   if(result.error)return reply('🏰 '+result.error);
   return reply('✅ You joined the dungeon party. Riders: '+result.party.members.length+'/4. The leader advances with '+prefix+'dungeon next.');
  }
  if(sub==='leave'){
   const result=await updateDatabase(db=>{
    if(activeDungeonPartyRun(db,group,sender))return {error:'A dungeon run is already active. You cannot abandon the shared team mid-floor.'};
    return leaveDungeonParty(db,group,sender);
   });
   if(result.error)return reply('🏰 '+result.error);
   return reply(result.disbanded?'🏰 The open dungeon party was disbanded.':'🚪 You left the open dungeon party.');
  }
  if(sub==='info'){
   const db=await readDatabase(),party=dungeonPartyInfo(db,group);
   if(!party)return reply('No open dungeon party. Enter the same gate, then use '+prefix+'dungeon party create.');
   const lines=['🏰 *DUNGEON PARTY*','', 'Gate: '+DUNGEONS[party.gate].name,'Floor: '+party.floor+'/15','Leader: '+(party.members.find(m=>m.leader)?.name||'Unknown'),'Riders: '+party.members.length+'/4','',...party.members.map((m,i)=>(i+1)+'. '+(m.leader?'👑 ':'')+m.name),'','Leader: '+prefix+'dungeon next'];
   return reply(lines.join('\n'));
  }
  if(sub==='start'){
   const result=await updateDatabase(db=>startDungeonParty(db,group,sender));
   if(result.error)return reply('🏰 '+result.error);
   const enemy=result.run.enemy;
   const members=result.party.members.map(id=>'@'+id.split('@')[0]);
   const lines=['✧ ═══ ◈ 𝐂𝐎-𝐎𝐏 𝐃𝐔𝐍𝐆𝐄𝐎𝐍 ◈ ═══ ✧','','🏰 Gate: *'+DUNGEONS[result.run.dungeonKey].name+'*','⚔️ Floor: '+result.run.floor+'/15','👾 Shared target: *'+enemy.species+'*'+(enemy.boss?' 👑 BOSS':''),'❤️ Shared HP: '+enemy.hp+' / '+enemy.maxHp,'👥 Party: '+members.join(', '),'','All riders attack the same enemy with '+prefix+'battlefight 1-4.','Each turn the enemy counterattacks the rider who acted.','Rewards are split among riders who take part in the fight.','If your lead faints, use '+prefix+'swap <slot>.'].join('\n');
   return sock?.sendMessage?sock.sendMessage(message.key.remoteJid,{text:lines,mentions:result.party.members},{quoted:message}):reply(lines);
  }
  return reply('Use '+prefix+'dungeon party create|join|info|start|leave.');
 }
 if(action==='leave'||action==='exit'){const result=await updateDatabase(db=>{const p=db.players[sender];if(p.dungeonBattle?.kind==='dungeon-party'||(group&&activeDungeonPartyRun(db,group,sender)))return 'A shared dungeon run is active. Finish the current floor together first.';if(group&&db.dungeonParties?.[group]?.members?.includes(sender))leaveDungeonParty(db,group,sender);if(!p.activeDungeon)return 'You are not inside a dungeon.';const name=DUNGEONS[p.activeDungeon].name,floor=p.dungeonFloor||1;const reward=floor>=6?floor*2:0;if(reward){const credited=creditCurrency(p,reward);if(credited.error)return credited.error;}p.activeDungeon=null;p.dungeonFloor=0;p.dungeonBattle=null;delete p.pendingBattleSwitch;if(group&&world(db).battles[group]?.player===sender)endBattle(db,group);return '🚪 Left '+name+'. '+(reward?'Partial reward: '+reward+' Berries.':'No partial reward before clearing floor 5.')});return reply(result)}
 if(action==='enter'){const key=dungeonKey(args.slice(1).join(' '));if(!key)return reply('Choose a gate: '+Object.keys(DUNGEONS).join(', '));const result=await updateDatabase(db=>{const p=db.players[sender];if(p.activeEncounter||p.pendingRecruit)return 'Finish your wild encounter first.';if(group&&(world(db).spawns[group]||world(db).battles[group]))return 'A spawn or battle is active in this group.';if(p.activeDungeon)return 'Already inside '+DUNGEONS[p.activeDungeon].name+'.';
const access=canEnterDungeon(db,key,sender);
if(!access.allowed)return '🚪 '+access.reason;
const fee=Math.max(0,Math.floor(Number(access.fee)||0));
if(fee){
 const balance=Math.max(0,Math.floor(Number(p.coins)||0));
 if(balance<fee)return '💰 Entry costs '+fee.toLocaleString('en-US')+' Berries, but your pouch has '+balance.toLocaleString('en-US')+'.';
 const guild=db.guilds?.[access.owner]||Object.values(db.guilds||{}).find(g=>g?.id===access.owner);
 if(!guild)return 'The controlling guild treasury could not be found. Entry was cancelled.';
 const treasury=Math.max(0,Math.floor(Number(guild.treasury)||0));
 if(treasury>Number.MAX_SAFE_INTEGER-fee)return 'The guild treasury is at its maximum safe limit. Entry was cancelled.';
 p.coins=balance-fee;guild.treasury=treasury+fee;
}
p.activeDungeon=key;p.dungeonFloor=1;p.dungeonBattle=null;p.dungeonEnteredAt=Date.now();return fee?'ENTRY_FEE:'+fee:null});if(typeof result==='string'&&result&&!result.startsWith('ENTRY_FEE:'))return reply(result);return sendGateImage(sock,message,key,[
 '✧ ═══ ◈ 𝐃𝐈𝐌𝐄𝐍𝐒𝐈𝐎𝐍𝐀𝐋 𝐁𝐑𝐄𝐀𝐂𝐇 ◈ ═══ ✧',
 '🔷 *'+DUNGEONS[key].name.toUpperCase()+'*',
 '╚══════════════════════════════╝',
 '',
 '🌀 *GATE LINK ESTABLISHED*',
 '🚪 STATUS  /  *ENTRY CONFIRMED*',
 (typeof result==='string'&&result.startsWith('ENTRY_FEE:')?'💰 ENTRY FEE  /  *'+Number(result.split(':')[1]).toLocaleString('en-US')+' BERRIES*':'💰 ENTRY FEE  /  *FREE*'),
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
 '➤ *'+prefix+'dungeon next* (solo / party leader)  •  *'+prefix+'dungeon party create* (co-op)'
].join('\n'));}
 if(action==='next'||action==='fight'){
  const r=await updateDatabase(db=>{
   const p=db.players[sender];
   if(!p.activeDungeon)return {error:'Enter a dungeon first.'};
   if(p.dungeonBattle)return {existing:true,enemy:p.dungeonBattle.enemy,floor:p.dungeonFloor};
   const party=group&&db.dungeonParties?.[group];
   const partyMember=party?.members?.find(id=>sameDungeonRider(db,id,sender));
   // An open co-op party must not block unrelated riders from running solo.
   if(party&&partyMember){
    if(!sameDungeonRider(db,party.leader,sender))return {error:'Only the dungeon party leader can advance the raid. Ask @'+String(party.leader||'').split('@')[0]+' to use '+prefix+'dungeon next.',mention:party.leader};
    const started=startDungeonParty(db,group,party.leader);
    if(started.error)return {error:started.error};
    return {coopStart:true,run:started.run,party:started.party};
   }
   delete p.pendingBattleSwitch;const lead=setBattleLead(p);if(!lead)return {error:'Your first party slot needs a healthy dragon or Colossus. Inside the dungeon lobby, use '+prefix+'swap <slot> to move a healthy member into position 1, or '+prefix+'rest to recover.'};
   if(group&&world(db).spawns[group])return {error:'A wild dragon is already spawned in this group.'};
   if(group&&world(db).battles[group]&&world(db).battles[group].player!==sender)return {error:'Another battle is active in this group.'};
   if(group&&!beginBattle(db,group,sender,'dungeon'))return {error:'This group is busy.'};
   const enemy=dungeonEnemy(p.activeDungeon,p.dungeonFloor||1);
   p.dungeonBattle=createBattleState({kind:'dungeon',enemy,cardSent:true});
   return {enemy,floor:p.dungeonFloor};
  });
  if(r.error){
   if(r.mention&&sock?.sendMessage)return sock.sendMessage(message.key.remoteJid,{text:r.error,mentions:[r.mention]},{quoted:message});
   return reply(r.error);
  }
  if(r.coopStart){
   const enemy=r.run.enemy,ids=r.party.members;
   const text=['✧ ═══ ◈ 𝐂𝐎-𝐎𝐏 𝐃𝐔𝐍𝐆𝐄𝐎𝐍 ◈ ═══ ✧','','🏰 Gate: *'+DUNGEONS[r.run.dungeonKey].name+'*','⚔️ Floor: '+r.run.floor+'/15','👾 Shared target: *'+enemy.species+'*'+(enemy.boss?' 👑 BOSS':''),'❤️ Shared HP: '+enemy.hp+' / '+enemy.maxHp,'👥 Party: '+ids.map(id=>'@'+id.split('@')[0]).join(', '),'','All riders attack with '+prefix+'battlefight 1-4.','If your lead faints, use '+prefix+'swap <slot>.'].join('\n');
   if(sock?.sendMessage)return sock.sendMessage(message.key.remoteJid,{text,mentions:ids},{quoted:message});
   return reply(text);
  }
  if(r.existing)return reply('⚔️ *BATTLE IN PROGRESS*\n\n👾 Target: *'+r.enemy.species+'*\n\n_Your current encounter is still active. Finish it before opening the next one._\n\n⚔️ Attack: '+prefix+'battlefight 1-4\n📊 Status: '+prefix+'dungeon status');
  if(r.enemy.boss&&sock?.sendMessage)await sock.sendMessage(message.key.remoteJid,{text:'⚠️ *BOSS WARNING* ⚠️\n\n👑 *'+r.enemy.species+'* guards Floor 15.\n❤️ HP: '+r.enemy.hp+'\n💥 It hits very hard. Heal with '+prefix+'rest first, then set your strongest dragon in slot 1 with '+prefix+'swap <slot>.'},{quoted:message});
  const dbNow=await readDatabase();const active=dbNow.players[sender]?partyDragon(dbNow.players[sender],1):null;const caption='⚔️ *DUNGEON BATTLE STARTED*\n\n🏰 Floor '+r.floor+'/15\n'+(active?.species||'Unknown')+' vs *'+r.enemy.species+'*'+(r.enemy.boss?' 👑 BOSS':'')+'\n❤️ *'+r.enemy.species+'* HP: '+r.enemy.hp+' / '+r.enemy.maxHp+'\n\nUse '+prefix+'battle fight to see your moves, then '+prefix+'battlefight 1-4 to attack.';
  const key=r.enemy.dungeonKey||(await readDatabase()).players[sender]?.activeDungeon;
  const safeName=r.enemy.species.toLowerCase().replace(/[^a-z0-9]+/g,'_');
  const cardFile=r.enemy.boss?BOSS_FILES[key]+'_card.png':safeName+'_card.png';
  const artworkFile=r.enemy.boss?BOSS_FILES[key]+'.png':safeName+'.png';
  const cardPaths=r.enemy.boss?[join(bossCards,key,'boss_card.png'),join(bossCards,cardFile)]:[join(monsterCards,key||'',cardFile)];
  const artworkPaths=r.enemy.boss?[join(bossArtwork,key,'boss.png'),join(bossArtwork,artworkFile)]:[join(monsterArtwork,key||'',artworkFile)];
  let artworkBuffer=r.enemy.boss?await findCustomBossImage(key,root):await findCustomMonsterImage(key,r.enemy,r.floor,root);
  for(const path of artworkBuffer?[]:[...cardPaths,...artworkPaths]){
   try{artworkBuffer=await readFile(path);break;}
   catch(error){if(error.code!=='ENOENT')throw error;}
  }
  // Never substitute artwork from another gate. Missing custom art stays missing.
  if(artworkBuffer)return sock.sendMessage(message.key.remoteJid,{image:artworkBuffer,caption},{quoted:message});
  return reply(caption+'\n🖼️ Dungeon artwork is not available in assets yet.');
 }if(action==='status'){const p=(await readDatabase()).players[sender];return reply(p.activeDungeon?'🌀 '+DUNGEONS[p.activeDungeon].name+' | Floor '+(p.dungeonFloor||1)+'/15\n'+(p.dungeonBattle?'Enemy: '+p.dungeonBattle.enemy.species+' HP '+p.dungeonBattle.enemy.hp:'Use '+prefix+'dungeon next'):'Not inside a dungeon.')}
 if(action==='monsters'){const key=dungeonKey(args.slice(1).join(' '));if(!key)return reply('Use '+prefix+'dungeon monsters blue');const b=BESTIARY[key];return reply('📖 '+DUNGEONS[key].name+'\nMonsters: '+b.mobs.join(', ')+'\nFloor 15 boss: '+b.boss)}
 const key=dungeonKey(args.join(' '));if(!key)return reply('Use '+prefix+'dungeons, '+prefix+'dungeon enter blue, or '+prefix+'dungeon status.');
 return sendGateImage(sock,message,key,dungeonCaption(key,prefix));
}};