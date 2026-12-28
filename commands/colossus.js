import {sendColossusMessage} from '../lib/colossus-images.js';
import {updateDatabase,readDatabase} from '../lib/database.js';
import {COLOSSI,createColossus,awardColossus} from '../lib/colossi.js';
import {targetPlayer,logStaff} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';
import {roleOf,roleRank} from '../lib/roles.js';
import {ensureCollection,PARTY_LIMIT} from '../lib/collection.js';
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
  const caption='🌌 *COLOSSUS ARCHIVE*\n*'+base.name+'*\nType: '+base.type+'\nHP: '+base.hp+'\nAttack: '+base.attack+'\nDefense: '+base.defense+'\nSpeed: '+base.speed+'\n👁️ Linked Sea Eye: '+(eye?'Eye of '+eye.name+' ('+eye.power+')':'Unassigned');
  return sendColossusMessage(sock,message.key.remoteJid,beast,caption);
 }
 if(action==='list')return reply('🌌 *THE SEVEN COLOSSI* 🌌\n━━━━━━━━━━━━━━━━━━\n'+COLOSSI.map((b,i)=>{const eye=SEA_EYES.find(item=>item.beastId===b.id);return '『'+(i+1)+'』 *'+b.name+'*\n      👁️ Eye of '+(eye?.name||'Unassigned')+'  •  '+(eye?.power||'Unknown')}).join('\n\n')+'\n━━━━━━━━━━━━━━━━━━\n⚔️ Defeat and capture each Colossus to claim its linked Sea Eye.\n🔒 Each Eye can be earned only once per rider.\n✨ Track your collection with '+prefix+'eyes.');
 if(action==='status'){const db=await readDatabase(),w=world(db),wait=Math.max(0,COLOSSUS_INTERVAL-(Date.now()-(w.lastColossusAt||0)));return reply('🌌 Next random anomaly: '+(w.lastColossusAt?Math.ceil(wait/3600000)+' hours':'Awaiting first world cycle')+'.')}
 if(action==='gift'){const r=await updateDatabase(db=>{if(roleOf(db,phone)!=='creator')return {error:'Only the creator may gift a Colossus.'};const target=phoneDigits(args[1]);if(target.length<8)return {error:'Usage: '+prefix+'colossus gift NUMBER lycagon'};const found=targetPlayer(db,target);if(!found)return {error:'Player not found.'};const requested=args.slice(2).join(' ').toLowerCase();if(!requested)return {error:'Specify a Colossus.'};const idx=COLOSSI.findIndex(b=>b.name.toLowerCase().includes(requested)||b.id===requested);if(idx<0)return {error:'Unknown Colossus.'};const beast=createColossus(idx),location=awardColossus(found.player,beast);logStaff(db,phone,'colossus gift',beast.species);return {name:beast.species,location}});return reply(r.error||'🌌 Gifted '+r.name+' to the player’s '+r.location+'.')}
 if(action==='add'||action==='party'){
  const result=await updateDatabase(db=>{
   if(roleRank(roleOf(db,phone))<2)return {error:'Owner or Creator access required to add a Colossus to your party.'};
   const p=db.players?.[sender];if(!p)return {error:'Register first.'};ensureCollection(p);
   const requested=args.slice(1).join(' ').toLowerCase();
   if(!requested)return {error:'Usage: '+prefix+'colossus add <beast name/id>.'};
   if(p.party.length>=PARTY_LIMIT)return {error:'Party is full (six slots). Move a dragon to your den first with '+prefix+'transfer.'};
   let beast=p.dragons.find(d=>d.isColossus&&(d.colossusId===requested||d.species.toLowerCase().includes(requested)||d.id===requested));
   if(beast&&p.party.includes(beast.id))return {error:beast.species+' is already in your party.'};
   if(!beast){
    const idx=COLOSSI.findIndex(b=>b.name.toLowerCase().includes(requested)||b.id===requested);
    if(idx<0)return {error:'Unknown Colossus. Use '+prefix+'colossus list.'};
    beast=createColossus(idx);p.dragons.push(beast);
   }
   p.den=p.den.filter(id=>id!==beast.id);p.party.push(beast.id);
   return {name:beast.species};
  });
  return reply(result.error||'🌌 '+result.name+' added to your party. Check '+prefix+'party.');
 }
 if(action!=='spawn')return reply('Use '+prefix+'colossus list | search <name/id> | status | spawn [name] | add <beast name/id> | gift NUMBER [name].');
 if(!await requireStarter(sender,reply,prefix))return;
 if(!group)return reply('Anomalies must spawn inside a group.');
 const r=await updateDatabase(db=>{if(roleRank(roleOf(db,phone))<2)return {error:'Only owners and the creator can summon a Colossus.'};const w=world(db);if(w.spawns[group]||w.battles[group])return {error:'This group already has a spawn or battle.'};const requested=args.slice(1).join(' ').toLowerCase();const idx=requested?COLOSSI.findIndex(b=>b.name.toLowerCase().includes(requested)||b.id===requested):-1;if(requested&&idx<0)return {error:'Unknown Colossus. Use '+prefix+'colossus list.'};const beast=createColossus(requested?idx:undefined);if(!createSpawn(db,group,beast,sender,false))return {error:'Group busy.'};const eye=SEA_EYES.find(item=>item.beastId===beast.colossusId);return {beast,eye}});if(r.error)return reply(r.error);return sendColossusMessage(sock,group,r.beast,'🌌 *COLOSSAL ANOMALY*\n'+r.beast.species+'\nHP '+r.beast.hp+' | Attack '+r.beast.attack+' | Defense '+r.beast.defense+' | Speed '+r.beast.speed+'\n👁️ Reward: Eye of '+r.eye.name+' ('+r.eye.power+'). Defeat and capture this Colossus to claim it. '+prefix+'catch to initiate battle.');
}};