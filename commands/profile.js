import {readDatabase} from '../lib/database.js';
import {playerTag} from '../lib/identity.js';
import {roleOf} from '../lib/roles.js';
import {activeTitle,earnedAchievements} from '../lib/achievements.js';
import {riderRank,riderPhase,riderPhaseCount,riderXpNeeded,RIDER_LEVEL_CAP} from '../lib/rider-progression.js';
import {reputationOf,reputationRank} from '../lib/reputation.js';
import {ensureArtifacts} from '../lib/artifacts.js';
const safe=v=>String(v||'Unknown').replace(/[\r\n*_~`]/g,'').slice(0,45);
export default {name:'profile',aliases:['p'],description:'View rider profile, progression and WhatsApp profile picture',async execute({sender,phone,reply,prefix,sock,message}){
 const db=await readDatabase(),p=db.players[sender];if(!p)return reply('Register first with '+prefix+'register');
 const level=Math.max(1,Math.min(RIDER_LEVEL_CAP,Number(p.riderLevel)||1)),name=safe(p.whatsappName||'Dragon Rider');
 const caption='╭━━〔 🐉 *RIDER PROFILE* 〕━━╮\n'+
 '👤 *'+name+'*\n'+
 '🪪 Rider ID: '+safe(playerTag(p.whatsappName,p.phoneNumber))+'\n'+
 '🏷️ Rank: *'+riderRank(p)+'*\n'+
 '🎖️ Title: '+safe(activeTitle(p))+'\n'+
 '🛡️ Role: '+roleOf(db,phone)+'\n'+
 '━━━━━━━━━━━━━━━━━━\n'+
 '⭐ Stage: '+level+'/'+RIDER_LEVEL_CAP+' | Phase '+riderPhase(p)+'/'+riderPhaseCount(level)+'\n'+
 (level===RIDER_LEVEL_CAP&&riderPhase(p)===5?'✨ Ascension XP: '+(p.ascensionXp||0):'📈 Rider XP: '+(p.riderXp||0)+'/'+riderXpNeeded(level,riderPhase(p)))+'\n'+
 '🏆 Achievements: '+(p.achievementsClaimed?.length||0)+'/'+earnedAchievements(p).length+' claimed\n'+
 '🎖️ Reputation: 🎯 '+reputationOf(p).hunter+' ('+reputationRank(p.reputation.hunter).name+') | 🛡️ '+reputationOf(p).protector+' ('+reputationRank(p.reputation.protector).name+') | 🐉 '+reputationOf(p).rider+' ('+reputationRank(p.reputation.rider).name+')\n'+
 '🗿 Artifacts equipped: '+ensureArtifacts(p).equipped.length+'/3\n'+
 '🐲 Dragon level: '+(p.level||1)+' | XP: '+(p.xp||0)+'\n'+
 '🪙 Pouch: '+(p.coins||0)+' Berries\n🏦 Bank: '+(p.bank||0)+' Berries\n🐉 Collection: '+(p.dragons?.length||0)+' creatures\n'+
 '━━━━━━━━━━━━━━━━━━\n📌 Shortcuts: '+prefix+'p | '+prefix+'party | '+prefix+'den | '+prefix+'rank';
 try{const url=await sock.profilePictureUrl(sender,'image');if(url){const response=await fetch(url);if(response.ok){const image=Buffer.from(await response.arrayBuffer());return sock.sendMessage(message.key.remoteJid,{image,caption},{quoted:message});}}}catch(error){console.warn('Profile picture unavailable:',error?.message||error);}
 return reply(caption+'\n🖼️ WhatsApp profile picture could not be loaded, showing text profile.');
}};
