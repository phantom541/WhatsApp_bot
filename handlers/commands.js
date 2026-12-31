import group from '../commands/group.js';
import announce from '../commands/announce.js';
import restart from '../commands/restart.js';
import join from '../commands/join.js';
import leave from '../commands/leave.js';
import play from '../commands/play.js';
import downloadMedia from '../commands/dl.js';
import guild from '../commands/guild.js';
import guilds from '../commands/guilds.js';
import colossus from '../commands/colossus.js';
import pvp from '../commands/pvp.js';
import tournament from '../commands/tournament.js';
import species from '../commands/species.js';
import types from '../commands/types.js';
import leaderboard from '../commands/leaderboard.js';
import rank from '../commands/rank.js';
import achievements from '../commands/achievements.js';
import titles from '../commands/titles.js';
import trivia from '../commands/trivia.js';
import ping from '../commands/ping.js';
import cococheck from '../commands/cococheck.js';
import bot from '../commands/bot.js';
import menu from '../commands/menu.js';
import register from '../commands/register.js';
import profile from '../commands/profile.js';
import starter from '../commands/starter.js';
import dragons from '../commands/dragons.js';
import allcreatures from '../commands/allcreatures.js';
import dragon from '../commands/dragon.js';
import classes from '../commands/classes.js';
import dungeons from '../commands/dungeons.js';
import dungeon from '../commands/dungeon.js';
import starthunt from '../commands/starthunt.js';
import starterdrgon from '../commands/starterdrgon.js';
import hunt from '../commands/hunt.js';
import battle from '../commands/battle.js';
import flee from '../commands/flee.js';
import rest from '../commands/rest.js';
import heal from '../commands/heal.js';
import catchDragon from '../commands/catch.js';
import capture from '../commands/capture.js';
import battlefight from '../commands/battlefight.js';
import recruit from '../commands/recruit.js';
import swap from '../commands/swap.js';
import bag from '../commands/bag.js';
import moves from '../commands/moves.js';
import teach from '../commands/teach.js';
import replacemove from '../commands/replacemove.js';
import removeMove from '../commands/remove.js';
import mart from '../commands/mart.js';
import shop from '../commands/shop.js';
import buy from '../commands/buy.js';
import equipcharm from '../commands/equipcharm.js';
import use from '../commands/use.js';
import prepare from '../commands/prepare.js';
import regions from '../commands/regions.js';
import travel from '../commands/travel.js';
import evolve from '../commands/evolve.js';
import party from '../commands/party.js';
import den from '../commands/den.js';
import transfer from '../commands/transfer.js';
import gdn from '../commands/gdn.js';
import spawn from '../commands/spawn.js';
import wild from '../commands/wild.js';
import {readDatabase,updateDatabase} from '../lib/database.js';
import {roleOf,roleRank} from '../lib/roles.js';
import {phoneFromMessage,ownJidFromSocket,messageSenderJid,resolvePlayerKey,rememberPlayerJids,phoneDigits} from '../lib/identity.js';
import daily from '../commands/daily.js';
import staff from '../commands/staff.js';
import quests from '../commands/quests.js';
import claimquest from '../commands/claimquest.js';
import ban from '../commands/ban.js';
import cmdban from '../commands/cmdban.js';
import unban from '../commands/unban.js';
import botmode from '../commands/botmode.js';
import groupmode from '../commands/groupmode.js';
import grant from '../commands/grant.js';
import staffperks from '../commands/staffperks.js';
import stafflog from '../commands/stafflog.js';
import grantitem from '../commands/grantitem.js';
import staffheal from '../commands/staffheal.js';
import resetplayer from '../commands/resetplayer.js';
import setcoins from '../commands/setcoins.js';
import staffdragon from '../commands/staffdragon.js';
import inspectrider from '../commands/inspectrider.js';
import forgedragon from '../commands/forgedragon.js';
import setdragonlevel from '../commands/setdragonlevel.js';
import eyes from '../commands/eyes.js';
import grantEye from '../commands/grant-eye.js';
import addmod from '../commands/addmod.js';
import addowner from '../commands/addowner.js';
import help from '../commands/help.js';
import slot from '../commands/slot.js';
import bank from '../commands/bank.js';
import deposit from '../commands/deposit.js';
import withdraw from '../commands/withdraw.js';
import creator from '../commands/creator.js';
import evalCommand from '../commands/eval.js';
import evalgrant from '../commands/evalgrant.js';
import evalrevoke from '../commands/evalrevoke.js';
import reputation from '../commands/reputation.js';
import artifacts from '../commands/artifacts.js';
import raid from '../commands/raid.js';
import bond from '../commands/bond.js';
import awaken from '../commands/awaken.js';
import breed from '../commands/breed.js';
import hatch from '../commands/hatch.js';
import explore from '../commands/explore.js';
import territory from '../commands/territory.js';
import sovereign from '../commands/sovereign.js';
import tch from '../commands/tch.js';
import {requireStarter} from '../lib/eligibility.js';
import {config} from '../config.js';
import {expireBans} from '../lib/admin.js';
import {promoteMoveLearn} from '../lib/moves.js';
import {reportError} from '../lib/error-handler.js';

const commandList=[restart,announce,group,join,leave,play,downloadMedia,guild,guilds,achievements,titles,trivia,pvp,tournament,colossus,species,types,leaderboard,rank,ping,cococheck,bot,menu,register,profile,starter,dragons,allcreatures,dragon,classes,dungeons,dungeon,starthunt,starterdrgon,hunt,battle,flee,rest,heal,catchDragon,capture,battlefight,recruit,swap,bag,moves,teach,replacemove,removeMove,mart,shop,buy,equipcharm,use,prepare,regions,travel,evolve,party,den,transfer,gdn,spawn,wild,daily,staff,quests,claimquest,ban,cmdban,unban,botmode,groupmode,grant,staffperks,stafflog,grantitem,staffheal,resetplayer,setcoins,staffdragon,inspectrider,forgedragon,setdragonlevel,eyes,grantEye,addmod,addowner,help,slot,bank,deposit,withdraw,creator,tch,evalCommand,evalgrant,evalrevoke,reputation,artifacts,raid,bond,awaken,breed,hatch,explore,territory,sovereign];
const SHORTCUTS={ restart:'re', announce:'an',
 group:'gp',join:'jn',leave:'lv',play:'ply',dl:'vd',guild:'gu',guilds:'gs',colossus:'co',pvp:'pv',tournament:'tn',species:'sp',types:'ty',leaderboard:'lb',rank:'rk',achievements:'ach',titles:'ttl',trivia:'tq',ping:'pi',bot:'bo',menu:'mn',register:'reg',profile:'p',starter:'ss',dragons:'dr',allcreatures:'ac',dragon:'pc',classes:'cl',dungeons:'dg',dungeon:'du',starthunt:'sth',starterdrgon:'std',hunt:'ht',battle:'bt',flee:'fl',rest:'rs',heal:'hl',catch:'ct',capture:'cap',battlefight:'bf',recruit:'rc',swap:'sw',bag:'bg',moves:'mv',teach:'te',replacemove:'rm',removeMove:'delm',remove:'rmv',mart:'m',shop:'sh',buy:'by',equipcharm:'ec',use:'us',prepare:'prep',regions:'rg',travel:'tv',evolve:'ev',party:'pt',den:'dn',transfer:'tr',gdn:'gdn',spawn:'sn',wild:'wl',daily:'dy',staff:'st',quests:'qs',claimquest:'cq',ban:'bn',cmdban:'cb',unban:'ub',botmode:'bm',groupmode:'gm',grant:'gr',staffperks:'sk',stafflog:'sg',grantitem:'gi',staffheal:'gh',resetplayer:'rp',setcoins:'sc',staffdragon:'sd',inspectrider:'ir',forgedragon:'fd',setdragonlevel:'dl',eyes:'ey',grantEye:'ge',addmod:'am',addowner:'ao',help:'h',slot:'sl',bank:'ba',deposit:'dep',withdraw:'wd',creator:'cr',tch:'tc',evalCommand:'ee',evalgrant:'eg',evalrevoke:'er',reputation:'rep',artifacts:'art',raid:'rd',bond:'bd',awaken:'awk',breed:'br',hatch:'hx',explore:'ex',territory:'tw',sovereign:'sov'
};
const COMMAND_COOLDOWNS={hunt:60_000,spawn:60_000,heal:160_000,rest:5*60_000,trivia:2*60_000,slot:10_000};
const cooldownText=ms=>{const total=Math.max(1,Math.ceil(ms/1000));if(total<60)return total+'s';const minutes=Math.floor(total/60),seconds=total%60;return minutes+'m'+(seconds?' '+seconds+'s':'');};
const commands=new Map();
for(const c of commandList){
 commands.set(c.name,c);
 for(const alias of c.aliases||[])commands.set(alias,c);
 const shortcut=SHORTCUTS[c.name];
 if(shortcut&&!commands.has(shortcut))commands.set(shortcut,c);
}

const moveLearnTimers=new Map();
async function notifyMoveLearning(sock,jid,message,sender){
 const snapshot=await readDatabase(),player=snapshot.players?.[sender];
 const dragon=player?.dragons?.find(d=>d.pendingMoveLearn);
 if(!dragon)return;
 const pending=dragon.pendingMoveLearn,key=sender+':'+pending.token;
 if(pending.expiresAt&&pending.expiresAt<=Date.now()){
  const expired=await updateDatabase(db=>{const d=db.players?.[sender]?.dragons?.find(x=>x.pendingMoveLearn?.token===pending.token);if(!d)return false;delete d.pendingMoveLearn;promoteMoveLearn(d);return true;});
  if(expired){await sock.sendMessage(jid,{text:'⌛ Move learning cancelled. The 60-second choice expired.'},{quoted:message});await notifyMoveLearning(sock,jid,message,sender);}
  return;
 }
 if(pending.announcedAt){
  if(!moveLearnTimers.has(key)){
   const remaining=Math.max(1,pending.expiresAt-Date.now());
   const timer=setTimeout(async()=>{
    moveLearnTimers.delete(key);
    try{
     const expired=await updateDatabase(db=>{const d=db.players?.[sender]?.dragons?.find(x=>x.pendingMoveLearn?.token===pending.token);if(!d)return false;delete d.pendingMoveLearn;promoteMoveLearn(d);return true;});
     if(expired){await sock.sendMessage(jid,{text:'⌛ Move learning cancelled. You did not choose a move within 60 seconds.'});await notifyMoveLearning(sock,jid,message,sender);}
    }catch(error){reportError(error,{scope:'move-learning',operation:'expiry'});}
   },remaining);
   timer.unref?.();moveLearnTimers.set(key,timer);
  }
  return;
 }
 const expiresAt=Date.now()+60000;
 const updated=await updateDatabase(db=>{
  const d=db.players?.[sender]?.dragons?.find(x=>x.pendingMoveLearn?.token===pending.token);
  if(!d)return null;
  d.pendingMoveLearn.announcedAt=Date.now();d.pendingMoveLearn.expiresAt=expiresAt;
  return {dragon:d.species,level:d.level,move:d.pendingMoveLearn.move,moves:d.moves||[]};
 });
 if(!updated)return;
 const desc=updated.move.description||'A newly mastered dragon technique ready to join the battle loadout.';
 const icon=updated.move.type?( ({storm:'⚡',ember:'🔥',stone:'🪨',shadow:'🌑',tide:'🌊',metal:'⚔️',steel:'⚙️',bloom:'🌿',venom:'☠️',frost:'❄️',earth:'🪨',mystery:'✨'})[String(updated.move.type).toLowerCase()]||'✨'):'✨';
 const equipped=updated.moves.map((m,i)=>'┃ '+(i+1)+'. '+(m.name)+'  •  PWR '+m.power+'  •  '+m.accuracy+'%').join('\n');
 const examples=updated.moves.slice(0,3).map((m,i)=>config.prefix+'teach '+(i+1)+' → forgets '+m.name).join('\n');
 const text='╭━━━『 🐉 *DRAGON SCROLL* 』━━━╮\n┃ ✦ *'+updated.dragon+'* reached Lv '+updated.level+'\n┃\n┃ ✨ *NEW TECHNIQUE:* '+icon+' '+updated.move.name+'\n┃ 📜 *WHAT IT DOES:* '+desc+'\n┃ 💥 Power '+updated.move.power+'  •  🎯 '+updated.move.accuracy+'%  •  🔋 '+updated.move.maxPP+' PP\n╰━━━━━━━━━━━━━━━━━━━╯\n\n@'+(sender.split('@')[0])+', *'+updated.dragon+'* can learn this move now. A dragon keeps 4 equipped moves.\n\n┏━━ 🔮 *CURRENT MOVES* ━━┓\n'+equipped+'\n┗━━━━━━━━━━━━━━━━━━┛\n\nTeach by slot (easy):\n'+examples+'\nOr forget by name: '+config.prefix+'remove --<old move name>\n\n_⚔️ Teach within 60 seconds or this offer expires._';
 await sock.sendMessage(jid,{text,mentions:[sender]},{quoted:message});
 const timer=setTimeout(async()=>{
  moveLearnTimers.delete(key);
  try{
   const expired=await updateDatabase(db=>{const d=db.players?.[sender]?.dragons?.find(x=>x.pendingMoveLearn?.token===pending.token);if(!d)return false;delete d.pendingMoveLearn;promoteMoveLearn(d);return true;});
   if(expired){await sock.sendMessage(jid,{text:'⌛ Move learning cancelled. You did not choose a move within 60 seconds.'});await notifyMoveLearning(sock,jid,message,sender);}
  }catch(error){console.error('Move-learning expiry failed:',error?.message||error);}
 },60000);
 timer.unref?.();moveLearnTimers.set(key,timer);
}
export function extractMessageText(message){
 let content=message?.message;
 for(let depth=0;depth<6&&content;depth++){
  const next=content.ephemeralMessage?.message||content.viewOnceMessage?.message||content.viewOnceMessageV2?.message||content.viewOnceMessageV2Extension?.message||content.documentWithCaptionMessage?.message;
  if(!next)break;
  content=next;
 }
 return content?.conversation||content?.extendedTextMessage?.text||content?.imageMessage?.caption||content?.videoMessage?.caption||content?.documentMessage?.caption||'';
}
export async function handleMessage(sock,message){
 const text=extractMessageText(message);

 if(!text.startsWith(config.prefix))return;
 const commandText=text.slice(config.prefix.length);
 const [name,...args]=commandText.trim().split(/\s+/);
 const command=commands.get(name?.toLowerCase());
 const invalidCommandReply='❓ Unknown command. Use '+config.prefix+'help to see all commands.';
 if(!name||(!command&&!['hunt','spawn','battle'].includes(name.toLowerCase()))){
  const jid=message.key.remoteJid;
  return sock.sendMessage(jid,{text:invalidCommandReply},{quoted:message});
 }
 const jid=message.key.remoteJid,phone=phoneFromMessage(message);
 const ownJid=ownJidFromSocket(sock);
 const rawSender=messageSenderJid(message,sock)||jid;
 const aliasJids=[rawSender,message.key.participant,message.key.participantPn,message.key.senderPn,message.key.remoteJidPn,ownJid].filter(value=>typeof value==='string'&&!value.endsWith('@g.us'));
 let sender=rawSender;
 const reply=text=>sock.sendMessage(jid,{text},{quoted:message});
 try{
  // Combine group tracking, identity resolution and ban expiry into one database transaction per command.
  sender=await updateDatabase(data=>{
   if(jid?.endsWith('@g.us')){
    data.worldEvents||={spawns:{},battles:{},lastColossusAt:0};
    data.worldEvents.knownGroups||={};
    if(!data.worldEvents.knownGroups[jid])data.worldEvents.knownGroups[jid]=true;
   }
   expireBans(data);
   const resolved=resolvePlayerKey(data.players,sender,phone||(ownJid?phoneDigits(ownJid):null),aliasJids);
   if(data.players?.[resolved])rememberPlayerJids(data.players[resolved],...aliasJids);
   return resolved;
  });
  const db=await readDatabase(),resolvedPhone=phone||db.players?.[sender]?.phoneNumber||null,role=roleOf(db,resolvedPhone);
  if(jid?.endsWith('@g.us')&&db.botSettings?.disabledGroups?.[jid]&&!['groupmode'].includes(name?.toLowerCase()))return reply('🔌 COCO is deactivated in this group.');
  if(role!=='creator'&&(resolvedPhone&&db.botBans?.[resolvedPhone]||Object.values(db.botBans||{}).some(b=>b.jid===sender)))return reply('⛔ You are temporarily banned from COCO.');
  const rescue=['botmode','groupmode','staff','ban','cmdban','unban','staffperks','stafflog','group','join','leave','addmod','addowner','creator','restart'];
  if(db.botSettings?.enabled===false&&!rescue.includes(name?.toLowerCase()))return reply('🔌 COCO game commands are paused by staff.');
  const staffSpawnBypass=command?.name==='spawn'&&roleRank(role)>=1;
  if(!staffSpawnBypass&&(['hunt','spawn','battle'].includes(name?.toLowerCase())||command?.requiresStarter)){
   if(!await requireStarter(sender,reply,config.prefix))return;
  }
  if(!command)return reply('That feature is not available yet.');
  const commandName=command.name,cooldownMs=COMMAND_COOLDOWNS[commandName]||0,bypassCooldown=roleRank(role)>=1;
  if(cooldownMs&&!bypassCooldown){
   const until=Number(db.players?.[sender]?.cooldowns?.[commandName])||0,remaining=until-Date.now();
   if(remaining>0)return reply('⏳ *'+commandName+'* is on cooldown. Try again in '+cooldownText(remaining)+'.');
  }
  await command.execute({sender,reply,prefix:config.prefix,commands,args,sock,message,phone:resolvedPhone});
  if(cooldownMs&&!bypassCooldown){
   await updateDatabase(data=>{const p=data.players?.[sender];if(p){p.cooldowns||={};p.cooldowns[commandName]=Date.now()+cooldownMs;}});
  }
  await notifyMoveLearning(sock,jid,message,sender);
  if(name?.toLowerCase()!=='leaderboard')await updateDatabase(data=>{const p=data.players?.[sender];if(p){p.engagement||={};p.engagement.commands=(p.engagement.commands||0)+1;p.engagement.lastActiveAt=new Date().toISOString();}});
 }catch(error){reportError(error,{scope:'command',operation:name||'unknown'});await reply('That command failed. Please try again.');}
}
