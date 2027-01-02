import {sendColossusMessage} from '../lib/colossus-images.js';
import {updateDatabase,readDatabase} from '../lib/database.js';
import {COLOSSI,createColossus,awardColossus} from '../lib/colossi.js';
import {targetPlayer,logStaff,targetFromMessage} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';
import {roleOf,roleRank} from '../lib/roles.js';
import {ensureCollection,addDragon,PARTY_LIMIT} from '../lib/collection.js';
import {normalizeEyes} from '../lib/sea-eyes.js';
import {groupId,world,createSpawn,COLOSSUS_INTERVAL} from '../lib/world-events.js';
import {SEA_EYES} from '../lib/sea-eyes.js';
import {requireStarter} from '../lib/eligibility.js';
export default {name:'colossus',description:'Seven Colossi world anomalies and collection tools',async execute({sender,reply,args,phone,message,prefix,sock}){
 const action=(args[0]||'list').toLowerCase(),group=groupId(message.key.remoteJid);
 const searchQuery=(action==='search'?args.slice(1):args).join(' ').trim().toLowerCase();
 if(action==='search'||(!['list','status','gift','add','party','spawn'].includes(action)&&searchQuery)){
  if(!searchQuery)return reply('Usage: '+prefix+'colossus search <beast name or ID>.');
  const index=COLOSSI.findIndex(b=>b.id===searchQuery||b.name.toLowerCase().includes(searchQuery));
  if(index<0)return reply('Colossus not found. Use '+prefix+'colossus list to see all seven.');
  const base=COLOSSI[index],beast={...base,colossusId:base.id,species:base.name,level:100,maxHp:base.hp,isColossus:true,rarity:'Colossus'};
  const eye=SEA_EYES.find(item=>item.beastId===base.id);
  const caption='✧ 𝐂𝐎𝐋𝐎𝐒𝐒𝐔𝐒 𝐀𝐑𝐂𝐇𝐈𝐕𝐄 ✧\n\n🌌 *'+base.name+'*\n\n🜂 CLASS  /  UNIQUE EXISTENCE\n🧬 TYPE  /  '+base.type+'\n\n❤️ HP  /  '+base.hp+'\n⚔️ ATTACK  /  '+base.attack+'\n🛡️ DEFENSE  /  '+base.defense+'\n⚡ SPEED  /  '+base.speed+'\n\n👁️ LINKED SEA EYE\n💠 '+(eye?'Eye of '+eye.name+'  •  '+eye.power:'Unassigned')+'\n\n⌬ SCAN COMPLETE  /  COMBAT DATA SEALED';
  return sendColossusMessage(sock,message.key.remoteJid,beast,caption);
 }
 if(action==='list')return reply('✧ ═══ ◈ 𝐓𝐇𝐄 𝐒𝐄𝐕𝐄𝐍 𝐂𝐎𝐋𝐎𝐒𝐒𝐈 ◈ ═══ ✧\n\n🜂 UNIQUE EXISTENCES  /  LEVEL 100\n\n'+COLOSSI.map((b,i)=>{const eye=SEA_EYES.find(item=>item.beastId===b.id);return '〔 '+String(i+1).padStart(2,'0')+' 〕  🌌 *'+b.name+'*\n\n👁️ SEA EYE  /  '+(eye?.name||'Unassigned')+'\n💠 POWER  /  '+(eye?.power||'Unknown')}).join('\n\n◈ ─────── ◈\n\n')+'\n\n━━━━━━━━━━ ✦ ━━━━━━━━━━\n\n⚔️ Defeat and capture each Colossus to claim its linked Sea Eye.\n\n🔒 Each Eye can be earned only once per rider.\n\n⌬ Track your collection  /  '+prefix+'eyes');
 if(action==='status'){const db=await readDatabase(),w=world(db),wait=Math.max(0,COLOSSUS_INTERVAL-(Date.now()-(w.lastColossusAt||0)));return reply('🌌 Next random anomaly: '+(w.lastColossusAt?Math.ceil(wait/3600000)+' hours':'Awaiting first world cycle')+'.')}
 if(action==='gift'){const resolved=targetFromMessage(message,args.slice(1)),target=resolved.target,rest=resolved.fromContext?resolved.args:resolved.args.slice(1);const r=await updateDatabase(db=>{if(!['owner','creator'].includes(roleOf(db,phone)))return {error:'Only an Owner or the Creator may gift a Colossus.'};if(!target)return {error:'Usage: '+prefix+'colossus gift @player lycagon, or reply to their message with '+prefix+'colossus gift lycagon.'};const found=targetPlayer(db,target);if(!found)return {error:'Player not found.'};const requested=rest.join(' ').toLowerCase();if(!requested)return {error:'Specify a Colossus.'};const idx=COLOSSI.findIndex(b=>b.name.toLowerCase().includes(requested)||b.id===requested);if(idx<0)return {error:'Unknown Colossus.'};const beast=createColossus(idx),location=awardColossus(found.player,beast);logStaff(db,phone,'colossus gift',beast.species);return {name:beast.species,location,target:found.jid}});if(r.error)return reply(r.error);const text='🌌 Gifted *'+r.name+'* to @'+r.target.split('@')[0]+' in the player’s '+r.location+'.';if(sock?.sendMessage&&message?.key?.remoteJid)return sock.sendMessage(message.key.remoteJid,{text,mentions:[r.target]},{quoted:message});return reply(text)}
 if(action==='add'||action==='party'){
  const result=await updateDatabase(db=>{
   if(roleRank(roleOf(db,phone))<2)return {error:'Owner or Creator access required to add a Colossus to your party.'};
   const p=db.players?.[sender];if(!p)return {error:'Register first.'};ensureCollection(p);
   const requested=args.slice(1).join(' ').toLowerCase();
   if(!requested)return {error:'Usage: '+prefix+'colossus add <beast name/id>.'};
   if(p.party.length>=PARTY_LIMIT)return {error:'Party is full (six slots). Move a dragon to your den first with '+prefix+'transfer.'};
   let beast=p.dragons.find(d=>d&&typeof d==='object'&&d.isColossus&&(d.colossusId===requested||String(d.species||'').toLowerCase().includes(requested)||d.id===requested));
   if(beast&&p.party.includes(beast.id))return {error:beast.species+' is already in your party.'};
   if(!beast){
    const idx=COLOSSI.findIndex(b=>b.name.toLowerCase().includes(requested)||b.id===requested);
    if(idx<0)return {error:'Unknown Colossus. Use '+prefix+'colossus list.'};
    beast=createColossus(idx);addDragon(p,beast,'party');normalizeEyes(p);return {name:beast.species};
   }
   p.den=p.den.filter(id=>id!==beast.id);p.party.push(beast.id);
   return {name:beast.species};
  });
  return reply(result.error||'🌌 '+result.name+' added to your party. Check '+prefix+'party.');
 }
 if(action!=='spawn')return reply('Use '+prefix+'colossus list | search <name/id> | status | spawn [name] | add <beast name/id> | gift @player [name].');
 if(!await requireStarter(sender,reply,prefix))return;
 if(!group)return reply('Anomalies must spawn inside a group.');
 const r=await updateDatabase(db=>{
  if(roleRank(roleOf(db,phone))<1)return {error:'⛔ Staff access is required to trigger a Colossus anomaly.'};
  const w=world(db),now=Date.now();
  if(w.spawns[group]||w.battles[group])return {error:'This group already has an active encounter.'};
  const remaining=COLOSSUS_INTERVAL-(now-(w.lastColossusAt||0));
  if(remaining>0)return {error:'🌌 The next Colossus anomaly can be triggered in '+Math.ceil(remaining/60000)+' minute(s).'};
  const requested=args.slice(1).join(' ').trim().toLowerCase();
  const index=requested?COLOSSI.findIndex(b=>b.id===requested||b.name.toLowerCase().includes(requested)):-1;
  if(requested&&index<0)return {error:'Unknown Colossus. Use '+prefix+'colossus list.'};
  const beast=createColossus(index<0?undefined:index);
  if(!createSpawn(db,group,beast,sender,true,now))return {error:'This group already has an active encounter.'};
  w.lastColossusAt=now;
  const eye=SEA_EYES.find(item=>item.beastId===beast.colossusId);
  return {beast,eye};
 });
 if(r.error)return reply(r.error);
 if(sock?.sendMessage)await sock.sendMessage(group,{text:'⚠️ *COLOSSUS WARNING* ⚠️\n\n🌌 *'+r.beast.species+'* has appeared!\n🜂 Level 100 unique existence.\n💥 It can defeat a weak party. Heal with '+prefix+'rest and check '+prefix+'party before '+prefix+'catch.'},{quoted:message});
 return sendColossusMessage(sock,group,r.beast,'✧ 𝐀𝐍𝐎𝐌𝐀𝐋𝐘 𝐌𝐀𝐍𝐈𝐅𝐄𝐒𝐓𝐄𝐃 ✧\n\n🌌 *'+r.beast.species+'*\n🜂 UNIQUE COLOSSUS  /  LV.100\n\n❤️ HP  /  '+r.beast.hp+'\n⚔️ ATK  /  '+r.beast.attack+'\n🛡️ DEF  /  '+r.beast.defense+'\n⚡ SPD  /  '+r.beast.speed+'\n\n👁️ REWARD  /  Eye of '+(r.eye?.name||'Unknown')+'\n💠 POWER  /  '+(r.eye?.power||'Unknown')+'\n\n⚔️ Defeat and capture to claim the Eye.\n⌬ Initiate encounter  /  '+prefix+'catch');
}};