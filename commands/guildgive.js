import {readDatabase,updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {giveGuildDragon} from '../lib/guild-dragons.js';
import {phoneDigits} from '../lib/identity.js';

const clean=value=>String(value??'').replace(/[\r\n*_~]/g,' ').trim().slice(0,64);
function ownerGuild(db,sender){const id=db.players?.[sender]?.guildId;return id?(db.guilds?.[id]||Object.values(db.guilds||{}).find(g=>g?.id===id)):null;}

export default {
 name:'guildgive',
 aliases:['ggive','giveguilddragon','guildgivedragon'],
 description:'Guild leader gives a Guild Dragon copy to a guild member',
 async execute({sender,reply,args=[],prefix,phone,message}){
  const mentions=message?.message?.extendedTextMessage?.contextInfo?.mentionedJid||[];
  const quoted=message?.message?.extendedTextMessage?.contextInfo?.participant;
  const targetJid=quoted&&quoted!==sender?quoted:mentions.find(jid=>jid!==sender);
  const query=args.filter(x=>!/^\d+$/.test(x)&&!/^@/.test(x)).join(' ').trim();
  if(!targetJid)return reply('🐉 *GUILD GIVE*\nReply to a member or tag them.\nUsage: '+prefix+'guildgive <copy or species> @member');
  const result=await updateDatabase(db=>{
   const guild=ownerGuild(db,sender);
   if(!guild)return {error:'You are not in a guild.'};
   const recipient=targetJid;
   const copyQuery=query||args.find(x=>!/^\d+$/.test(x));
   return giveGuildDragon(db,guild,sender,recipient,copyQuery);
  });
  if(result.error)return reply('❌ '+result.error);
  return reply('🐉 *GUILD DRAGON GIVEN*\n━━━━━━━━━━━━━━━━━━\n🐉 *'+result.species+'* ('+result.copyId+')\n👤 From: *'+clean(result.ownerName)+'*\n🎯 To: *'+clean(result.recipientName)+'*\n📦 Added to recipient’s Den\n━━━━━━━━━━━━━━━━━━\nGuild Dragons stay guild-bound and cannot be bred or traded.');
 }
};
