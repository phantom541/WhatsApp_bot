import {updateDatabase} from '../lib/database.js';
import {targetPlayer} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';

const MAX_PAY=1_000_000_000;
const cleanName=p=>String(p?.whatsappName||p?.username||p?.name||'Rider').replace(/[\r\n*_~`]/g,'').slice(0,50);
function contextTarget(message,sender){
 const content=message?.message?.extendedTextMessage?.contextInfo||message?.message?.imageMessage?.contextInfo||message?.message?.ephemeralMessage?.message?.extendedTextMessage?.contextInfo||{};
 const mentions=(content?.mentionedJid||[]).filter(jid=>typeof jid==='string'&&jid!==sender);
 const quoted=content?.participant&&content.participant!==sender?content.participant:null;
 return mentions[0]||quoted||null;
}

export default {
 name:'pay',
 aliases:['sendberries','sendcoins','tip','giveberries'],
 description:'Send Berries from your pouch to another registered rider',
 async execute({sender,phone,reply,args,prefix,message}){
  const usage='💸 *SEND BERRIES*\nUsage: '+prefix+'pay <amount> @player\nOr reply to a player’s message with '+prefix+'pay <amount>\nOr use their number: '+prefix+'pay <amount> <country-code+number>\nExample: '+prefix+'pay 500 @player';
  const amountToken=args.find(token=>/^\d+$/.test(String(token)));
  const targetQuery=args.filter(token=>token!==amountToken&&!/^@/.test(String(token))).join(' ').trim();
  const mentioned=contextTarget(message,sender);
  if(!amountToken)return reply(usage);
  const amount=Number(amountToken);
  if(!Number.isSafeInteger(amount)||amount<=0||amount>MAX_PAY)return reply('⚠️ Enter a whole number from 1 to '+MAX_PAY.toLocaleString('en-US')+'.');
  if(!mentioned&&!targetQuery)return reply(usage);
  const result=await updateDatabase(db=>{
   const giver=db.players?.[sender];
   if(!giver)return {error:'Register first with '+prefix+'register.'};
   const receiverEntry=mentioned?{jid:mentioned,player:db.players?.[mentioned]}:targetPlayer(db,targetQuery);
   if(!receiverEntry?.player)return {error:'Player not found. Tag or reply to a registered rider, or use their number.'};
   const receiverJid=receiverEntry.jid||targetQuery,receiver=receiverEntry.player;
   if(receiverJid===sender||phoneDigits(phone)&&phoneDigits(giver.phoneNumber||phone)===phoneDigits(receiver.phoneNumber||receiverJid))return {error:'You cannot send Berries to yourself.'};
   const giverBalance=giver.coins===undefined?0:Number(giver.coins),receiverBalance=receiver.coins===undefined?0:Number(receiver.coins);
   if(!Number.isSafeInteger(giverBalance)||giverBalance<0||!Number.isSafeInteger(receiverBalance)||receiverBalance<0)return {error:'A balance is invalid. Please contact staff.'};
   if(giverBalance<amount)return {error:'Not enough Berries in your pouch. You have '+giverBalance.toLocaleString('en-US')+'.'};
   if(receiverBalance>Number.MAX_SAFE_INTEGER-amount)return {error:'The recipient’s pouch is at its safe limit.'};
   giver.coins=giverBalance-amount;
   receiver.coins=receiverBalance+amount;
   return {amount,giverBalance:giver.coins,receiverBalance:receiver.coins,giver:cleanName(giver),receiver:cleanName(receiver)};
  });
  if(result.error)return reply('❌ '+result.error);
  return reply('💸 *BERRIES SENT*\n━━━━━━━━━━━━━━━━━━\n👤 From: *'+result.giver+'*\n🎯 To: *'+result.receiver+'*\n🍓 Sent: *'+result.amount.toLocaleString('en-US')+' Berries*\n\n👛 Your pouch: '+result.giverBalance.toLocaleString('en-US')+' Berries\n👛 Their pouch: '+result.receiverBalance.toLocaleString('en-US')+' Berries\n━━━━━━━━━━━━━━━━━━\n_Only pouch Berries are sent. Bank Berries are not used._');
 }
};
