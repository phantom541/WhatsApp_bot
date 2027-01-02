import {updateDatabase} from '../lib/database.js';
import {ensureCollection,partyDragon,addDragon,setBattleLead,activeDragon,PARTY_LIMIT} from '../lib/collection.js';
import {targetFromMessage} from '../lib/admin.js';

const clean=value=>String(value||'Rider').replace(/[\\r\\n*_~`]/g,'').slice(0,50);
const inBattle=p=>Boolean(p?.activeEncounter||p?.dungeonBattle||p?.pendingBattleSwitch);

export default {
 name:'give',
 aliases:['givecreature','giftcreature'],
 requiresStarter:true,
 description:'Give a creature from your party to a tagged or replied-to rider by party position',
 async execute({sender,reply,args,prefix,message,sock}){
  const resolved=targetFromMessage(message,args);
  const targetJid=resolved.fromContext?resolved.target:null;
  const positionToken=resolved.args[0];
  const position=Number(positionToken);
  if(!targetJid||!Number.isInteger(position)||position<1||position>PARTY_LIMIT){
   return reply('🐉 *GIVE A CREATURE*\\nUsage: '+prefix+'give <party position>\\nTag the recipient or reply to their message.\\nExample: '+prefix+'give 3');
  }
  const result=await updateDatabase(db=>{
   const giver=db.players?.[sender];
   const receiver=db.players?.[targetJid];
   if(!giver)return {error:'Register first with '+prefix+'register.'};
   if(!receiver)return {error:'That recipient is not registered with COCO.'};
   if(targetJid===sender)return {error:'You cannot give a creature to yourself.'};
   if(inBattle(giver)||inBattle(receiver))return {error:'Both riders must be out of battle before a creature can be transferred.'};
   ensureCollection(giver);
   ensureCollection(receiver);
   const creature=partyDragon(giver,position);
   if(!creature)return {error:'Your party position '+position+' is empty.'};
   if(giver.party.length<=1)return {error:'You must keep at least one creature in your party.'};
   if(creature.guildDragon||creature.guildId||creature.guildBound)return {error:'Guild-bound creatures cannot be transferred.'};
   if(receiver.dragons.some(d=>d&&String(d.id)===String(creature.id)))return {error:'That creature is already in the recipient’s collection.'};
   const wasActive=String(giver.activeDragonId)===String(creature.id);
   giver.party=giver.party.filter(id=>String(id)!==String(creature.id));
   giver.den=(giver.den||[]).filter(id=>String(id)!==String(creature.id));
   giver.dragons=giver.dragons.filter(d=>d&&String(d.id)!==String(creature.id));
   if(wasActive)setBattleLead(giver);
   const destination=addDragon(receiver,{...creature},receiver.party.length>=PARTY_LIMIT?'den':'party');
   if(destination==='party'&&!activeDragon(receiver))setBattleLead(receiver);
   return {species:creature.species,from:clean(giver.whatsappName||giver.username),to:clean(receiver.whatsappName||receiver.username),destination,position,targetJid:targetJid};
  });
  if(result.error)return reply('❌ '+result.error);
  const text='🎁 *CREATURE TRANSFERRED*\\n━━━━━━━━━━━━━━━━━━\\n🐉 Creature: *'+result.species+'*\\n👤 From: *'+result.from+'*\\n🎯 To: @'+result.targetJid.split('@')[0]+' (*'+result.to+'*)\\n📦 Recipient location: *'+(result.destination==='party'?'Party':'Den')+'*\\n🔢 Sender party position: *'+result.position+'*\\n━━━━━━━━━━━━━━━━━━';if(sock?.sendMessage&&message?.key?.remoteJid)return sock.sendMessage(message.key.remoteJid,{text,mentions:[sender,result.targetJid]},{quoted:message});return reply(text);
 }
};
