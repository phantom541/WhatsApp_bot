import {updateDatabase,readDatabase} from '../lib/database.js';
import {ensureCollection,addDragon,activeDragon} from '../lib/collection.js';
import {hasStarter} from '../lib/eligibility.js';
import {groupId,world} from '../lib/world-events.js';
import {roleOf} from '../lib/roles.js';
import {logStaff} from '../lib/admin.js';
import {isMythicalSpecies} from '../lib/mythicals.js';

const starterDragon=(p,d)=>Boolean(d?.creatorBound||d?.isStarter===true||d?.starterGrowth===true||d?.starterOrigin||(p?.starterDragonId&&d?.id===p.starterDragonId));
const cleanName=p=>String(p?.whatsappName||p?.username||p?.name||'Rider').replace(/[\\*_~]/g,'').slice(0,50);

export default {
 name:'gdn',
 aliases:['give dragon'],
 description:'Gift a non-starter dragon from your party to another player',
 async execute({sender,reply,args,prefix,message,phone}){
  const mentions=message.message?.extendedTextMessage?.contextInfo?.mentionedJid||[];
  const quoted=message.message?.extendedTextMessage?.contextInfo?.participant;
  const target=quoted&&quoted!==sender?quoted:mentions.find(jid=>jid!==sender);
  if(!target)return reply('🐉 *GIVE DRAGON*\nReply to a player’s message or tag them with @to.\nUsage: '+prefix+'gdn <party slot 1-6> @to @player');
  const slotToken=args.find(x=>/^\\d+$/.test(x));
  const requestedSlot=slotToken?Number(slotToken):null;
  const requestedName=args.filter(x=>!/^\\d+$/.test(x)&&!/^@/.test(x)&&!/^to$/i.test(x)).join(' ').trim().toLowerCase();
  if(!requestedSlot&&!requestedName)return reply('Choose the dragon’s party slot or name.\nExample: '+prefix+'gdn 2 @to @player');
  const group=groupId(message.key.remoteJid);
  const result=await updateDatabase(db=>{
   const giver=db.players?.[sender],receiver=db.players?.[target];
   if(!giver||!receiver)return {error:'Both players must register with COCO first.'};
   ensureCollection(giver);ensureCollection(receiver);
   if(!hasStarter(receiver))return {error:'The recipient must start their hunt and claim a starter dragon before receiving dragons.'};
   if(giver.activeEncounter||receiver.activeEncounter||giver.pendingRecruit||receiver.pendingRecruit)return {error:'Dragon gifting is blocked during active encounters or recruitment.'};
   const activePvp=Object.values(db.worldEvents?.battles||{}).some(b=>b?.kind==='pvp'&&[b.player,b.opponent].some(id=>id===sender||id===target));
   if(activePvp||group&&world(db).battles[group])return {error:'Finish the active battle first. Dragon gifting is disabled during PvP and dungeon battles.'};
   if(giver.party.length<=1)return {error:'Keep at least one dragon in your party. You cannot gift your last party dragon.'};
   let id;
   if(requestedSlot){id=giver.party[requestedSlot-1];if(!id)return {error:'No dragon in party slot '+requestedSlot+'.'};}
   else {const d=giver.dragons.find(x=>x&&typeof x==='object'&&giver.party.includes(x.id)&&String(x.species||'').toLowerCase()===requestedName);if(!d)return {error:'No party dragon named '+requestedName+'.'};id=d.id;}
   const dragon=giver.dragons.find(d=>d&&typeof d==='object'&&d.id===id);
   if(!dragon)return {error:'That dragon is missing from your collection.'};
   if(starterDragon(giver,dragon))return {error:'Starter dragons are permanently non-tradable. Choose another party dragon.'};
   if(dragon.guildBound||dragon.guildDragon)return {error:'Guild Dragons are bound to their guild and cannot be gifted or traded.'};
   const mythical=Boolean(dragon.mythical)||isMythicalSpecies(dragon.species);
   if(mythical&&roleOf(db,phone)!=='creator')return {error:'Only the Creator can give a Mythical dragon to another player.'};
   if(receiver.dragons.some(d=>d&&typeof d==='object'&&d.id===dragon.id))return {error:'That dragon is already registered to the recipient.'};
   giver.dragons=giver.dragons.filter(d=>d.id!==id);
   giver.party=giver.party.filter(x=>x!==id);
   giver.den=(giver.den||[]).filter(x=>x!==id);
   if(giver.activeDragonId===id)giver.activeDragonId=activeDragon(giver)?.id||giver.party[0];
   dragon.giftedFrom=sender;dragon.giftedAt=Date.now();
   if(mythical)logStaff(db,phone,'gmythical',dragon.species+' from '+sender+' to '+target);
   const destination=addDragon(receiver,dragon);
   return {species:dragon.species,level:dragon.level||1,destination,giver:cleanName(giver),receiver:cleanName(receiver)};
  });
  if(result.error)return reply('❌ '+result.error);
  return reply('🎁 *DRAGON GIFT SUCCESSFUL*\n━━━━━━━━━━━━━━━━━━\n🐉 *'+result.species+'* Lv.'+result.level+'\n👤 From: *'+result.giver+'*\n🎯 To: *'+result.receiver+'*\n📦 Added to recipient’s *'+result.destination+'*\n━━━━━━━━━━━━━━━━━━\nStarter dragons cannot be gifted. PvP battles stay protected.');
 }
};