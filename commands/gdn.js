import {updateDatabase} from '../lib/database.js';
import {ensureCollection,addDragon,activeDragon} from '../lib/collection.js';
import {hasStarter} from '../lib/eligibility.js';
import {groupId,world} from '../lib/world-events.js';
import {roleOf} from '../lib/roles.js';
import {logStaff,targetFromMessage} from '../lib/admin.js';
import {isMythicalSpecies} from '../lib/mythicals.js';

const starterDragon=(p,d)=>Boolean(d?.creatorBound||d?.isStarter===true||d?.starterGrowth===true||d?.starterOrigin||(p?.starterDragonId&&d?.id===p.starterDragonId));
const cleanName=p=>String(p?.whatsappName||p?.username||p?.name||'Rider').replace(/[\\*_~]/g,'').slice(0,50);

export default {
 name:'gdn',
 aliases:['give dragon'],
 description:'Gift a non-starter dragon from your party to a tagged or replied-to player by party position',
 async execute({sender,reply,args,prefix,message,phone,sock}){
  const resolved=targetFromMessage(message,args);
  const target=resolved.fromContext?resolved.target:null;
  const requestedSlot=Number(resolved.args.find(value=>String(value).trim()!==''&&Number.isInteger(Number(value))));
  if(!target||!Number.isInteger(requestedSlot)||requestedSlot<1||requestedSlot>6){
   return reply('🐉 *GIVE DRAGON*\\nUsage: '+prefix+'gdn <party position> @player\\nOr reply to the player with: '+prefix+'gdn <party position>');
  }
  const group=groupId(message.key.remoteJid);
  const result=await updateDatabase(db=>{
   const giver=db.players?.[sender],receiver=db.players?.[target];
   if(!giver||!receiver)return {error:'Both players must register with COCO first.'};
   if(target===sender)return {error:'You cannot give a dragon to yourself.'};
   ensureCollection(giver);ensureCollection(receiver);
   if(!hasStarter(receiver))return {error:'The recipient must start their hunt and claim a starter dragon before receiving dragons.'};
   if(giver.activeEncounter||receiver.activeEncounter||giver.pendingRecruit||receiver.pendingRecruit)return {error:'Dragon gifting is blocked during active encounters or recruitment.'};
   const activePvp=Object.values(db.worldEvents?.battles||{}).some(b=>b?.kind==='pvp'&&[b.player,b.opponent].some(id=>id===sender||id===target));
   if(activePvp||group&&world(db).battles[group])return {error:'Finish the active battle first. Dragon gifting is disabled during PvP and dungeon battles.'};
   if(giver.party.length<=1)return {error:'Keep at least one dragon in your party. You cannot gift your last party dragon.'};
   const id=giver.party[requestedSlot-1];
   if(!id)return {error:'No dragon in party position '+requestedSlot+'.'};
   const dragon=giver.dragons.find(item=>item&&typeof item==='object'&&item.id===id);
   if(!dragon)return {error:'That dragon is missing from your collection.'};
   if(starterDragon(giver,dragon))return {error:'Starter dragons are permanently non-tradable. Choose another party dragon.'};
   if(dragon.guildBound||dragon.guildDragon)return {error:'Guild Dragons are bound to their guild and cannot be gifted or traded.'};
   const mythical=Boolean(dragon.mythical)||isMythicalSpecies(dragon.species);
   if(mythical&&roleOf(db,phone)!=='creator')return {error:'Only the Creator can give a Mythical dragon to another player.'};
   if(receiver.dragons.some(item=>item&&typeof item==='object'&&item.id===dragon.id))return {error:'That dragon is already registered to the recipient.'};
   giver.dragons=giver.dragons.filter(item=>item?.id!==id);
   giver.party=giver.party.filter(item=>item!==id);
   giver.den=(giver.den||[]).filter(item=>item!==id);
   if(giver.activeDragonId===id)giver.activeDragonId=activeDragon(giver)?.id||giver.party[0];
   dragon.giftedFrom=sender;dragon.giftedAt=Date.now();
   if(mythical)logStaff(db,phone,'gmythical',dragon.species+' from '+sender+' to '+target);
   const destination=addDragon(receiver,dragon);
   return {species:dragon.species,level:dragon.level||1,destination,giver:cleanName(giver),receiver:cleanName(receiver)};
  });
  if(result.error)return reply('❌ '+result.error);
  const text='🎁 *DRAGON GIFT SUCCESSFUL*\\n━━━━━━━━━━━━━━━━━━\\n🐉 Creature: *'+result.species+'* Lv.'+result.level+'\\n👤 From: @'+sender.split('@')[0]+' ('+result.giver+')\\n🎯 To: @'+target.split('@')[0]+' ('+result.receiver+')\\n📦 Added to recipient’s *'+result.destination+'*\\n━━━━━━━━━━━━━━━━━━';
  if(sock?.sendMessage&&message?.key?.remoteJid)return sock.sendMessage(message.key.remoteJid,{text,mentions:[sender,target]},{quoted:message});
  return reply(text);
 }
};
