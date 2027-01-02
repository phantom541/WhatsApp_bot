import {updateDatabase} from '../lib/database.js';
import {targetPlayer,targetFromMessage} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';

const MAX_PAY=1_000_000_000;
const cleanName=p=>String(p?.whatsappName||p?.username||p?.name||'Rider').replace(/[\\r\\n*_~`]/g,'').slice(0,50);

export default {
 name:'pay',
 aliases:['sendberries','sendcoins','tip','giveberries'],
 description:'Send Berries to a tagged or replied-to registered rider',
 async execute({sender,phone,reply,args,prefix,message,sock}){
  const resolved=targetFromMessage(message,args),targetQuery=resolved.target;
  const amountToken=resolved.args.find(token=>/^\\d+$/.test(String(token)));
  const usage='💸 *SEND BERRIES*\\nUsage: '+prefix+'pay <amount> @player\\nOr reply to a player’s message with '+prefix+'pay <amount>\\nExample: '+prefix+'pay 500 @player';
  if(!amountToken)return reply(usage);
  const amount=Number(amountToken);
  if(!Number.isSafeInteger(amount)||amount<=0||amount>MAX_PAY)return reply('⚠️ Enter a whole number from 1 to '+MAX_PAY.toLocaleString('en-US')+'.');
  if(!targetQuery)return reply(usage);
  const result=await updateDatabase(db=>{
   const giver=db.players?.[sender];
   if(!giver)return {error:'Register first with '+prefix+'register.'};
   const receiverEntry=targetPlayer(db,targetQuery);
   if(!receiverEntry?.player)return {error:'Player not found. Tag or reply to a registered rider.'};
   const receiverJid=receiverEntry.jid,receiver=receiverEntry.player;
   if(receiverJid===sender||phoneDigits(phone)&&phoneDigits(giver.phoneNumber||phone)===phoneDigits(receiver.phoneNumber||receiverJid))return {error:'You cannot send Berries to yourself.'};
   const giverBalance=giver.coins===undefined?0:Number(giver.coins),receiverBalance=receiver.coins===undefined?0:Number(receiver.coins);
   if(!Number.isSafeInteger(giverBalance)||giverBalance<0||!Number.isSafeInteger(receiverBalance)||receiverBalance<0)return {error:'A balance is invalid. Please contact staff.'};
   if(giverBalance<amount)return {error:'Not enough Berries in your pouch. You have '+giverBalance.toLocaleString('en-US')+'.'};
   if(receiverBalance>Number.MAX_SAFE_INTEGER-amount)return {error:'The recipient’s pouch is at its safe limit.'};
   giver.coins=giverBalance-amount;
   receiver.coins=receiverBalance+amount;
   return {amount,giverBalance:giver.coins,receiverBalance:receiver.coins,giver:cleanName(giver),receiver:cleanName(receiver),receiverJid};
  });
  if(result.error)return reply('❌ '+result.error);
  const text='💸 *BERRIES SENT*\\n━━━━━━━━━━━━━━━━━━\\n👤 From: *'+result.giver+'*\\n🎯 To: @'+result.receiverJid.split('@')[0]+' (*'+result.receiver+'*)\\n🍓 Sent: *'+result.amount.toLocaleString('en-US')+' Berries*\\n\\n👛 Your pouch: '+result.giverBalance.toLocaleString('en-US')+' Berries\\n👛 Their pouch: '+result.receiverBalance.toLocaleString('en-US')+' Berries\\n━━━━━━━━━━━━━━━━━━\\n_Only pouch Berries are sent. Bank Berries are not used._';\n  if(sock?.sendMessage&&message?.key?.remoteJid)return sock.sendMessage(message.key.remoteJid,{text,mentions:[result.receiverJid]},{quoted:message});\n  return reply(text);
 }
};
