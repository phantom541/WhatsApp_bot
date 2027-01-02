import {readDatabase,updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {GUILD_DRAGONS,guildDragonStockStatus,issueGuildDragon,guildDragonInfo} from '../lib/guild-dragons.js';
import {ensureCollection,addDragon} from '../lib/collection.js';
import {targetFromMessage} from '../lib/admin.js';
const clean=value=>String(value??'').replace(/[\\r\\n*_~]/g,' ').trim().slice(0,64);
function ownerGuild(db,sender){const id=db.players?.[sender]?.guildId;return id?(db.guilds?.[id]||Object.values(db.guilds||{}).find(g=>g?.id===id)):null;}
export default {name:'guilddragons',aliases:['guilddragon','gdragons'],description:'View exclusive Guild Dragons, distribute one as Creator, or transfer one as Guild Leader',async execute({sender,reply,args=[],prefix,phone,message,sock}){
 const action=String(args[0]||'list').toLowerCase(),db=await readDatabase(),guild=ownerGuild(db,sender);
 if(action==='transfer'){
  const resolved=targetFromMessage(message,args.slice(1));
  const target=resolved.fromContext?resolved.target:null;
  const position=Number(resolved.args.find(value=>String(value).trim()!==''&&Number.isInteger(Number(value))));
  if(!target||!Number.isInteger(position)||position<1)return reply('🐉 *GUILD DRAGON TRANSFER*\\nUsage: '+prefix+'guilddragons transfer <position> @member\\nOr reply to the member with: '+prefix+'guilddragons transfer <position>');
  const result=await updateDatabase(data=>{
   const currentGuild=ownerGuild(data,sender);
   if(!currentGuild)return {error:'You must belong to a guild to transfer its Guild Dragons.'};
   if(currentGuild.leader!==sender)return {error:'Only the Guild Leader can transfer Guild Dragons.'};
   if(!currentGuild.members?.includes(target)||data.players?.[target]?.guildId!==currentGuild.id)return {error:'The recipient must be a member of your guild.'};
   if(target===sender)return {error:'You cannot transfer a Guild Dragon to yourself.'};
   const giver=data.players?.[sender],receiver=data.players?.[target];
   if(!giver||!receiver)return {error:'Both riders must be registered with COCO.'};
   if(giver.activeEncounter||receiver.activeEncounter||giver.pendingRecruit||receiver.pendingRecruit||giver.dungeonBattle||receiver.dungeonBattle)return {error:'Both riders must be out of battles and recruitment before a Guild Dragon transfer.'};
   const record=currentGuild.guildDragons?.[position-1];
   if(!record)return {error:'There is no Guild Dragon at position '+position+'. Check '+prefix+'guilddragons to view the guild roster.'};
   ensureCollection(giver);ensureCollection(receiver);
   const dragon=giver.dragons.find(item=>item&&String(item.id)===String(record.dragonId)&&item.guildBound&&item.guildId===currentGuild.id);
   if(!dragon)return {error:'The Guild Dragon at position '+position+' could not be found in the Guild Leader’s Den. Transfer cancelled.'};
   if(receiver.dragons.some(item=>item&&String(item.id)===String(dragon.id)))return {error:'That Guild Dragon is already in the recipient’s collection.'};
   giver.dragons=giver.dragons.filter(item=>String(item?.id)!==String(dragon.id));
   giver.party=giver.party.filter(id=>String(id)!==String(dragon.id));
   giver.den=giver.den.filter(id=>String(id)!==String(dragon.id));
   if(String(giver.activeDragonId)===String(dragon.id))delete giver.activeDragonId;
   dragon.guildOwnerId=target;
   const destination=addDragon(receiver,dragon,'den');
   record.ownerPlayerId=target;
   record.dragonId=dragon.id;
   record.dragon=structuredClone(dragon);
   const stock=data.guildDragonStock;
   if(stock&&typeof stock==='object')for(const entry of Object.values(stock))for(const copy of entry?.distributed||[])if(copy.copyId===record.copyId)copy.ownerPlayerId=target;
   return {species:dragon.species,copyId:record.copyId,guildName:currentGuild.name,from:clean(giver.whatsappName||giver.username||'Guild Leader'),to:clean(receiver.whatsappName||receiver.username||'Rider'),destination};
  });
  if(result.error)return reply('❌ '+result.error);
  const text='🏰 *GUILD DRAGON TRANSFER COMPLETE*\\n━━━━━━━━━━━━━━━━━━\\n🐉 Creature: *'+result.species+'*\\n🆔 Guild copy: '+result.copyId+'\\n🏰 Guild: *'+result.guildName+'*\\n👑 From: @'+sender.split('@')[0]+'\\n🎯 To: @'+target.split('@')[0]+'\\n📦 Recipient location: *'+(result.destination==='den'?'Den':result.destination)+'*\\n━━━━━━━━━━━━━━━━━━\\nThe Guild Dragon remains bound to the guild.';
  if(sock?.sendMessage&&message?.key?.remoteJid)return sock.sendMessage(message.key.remoteJid,{text,mentions:[sender,target]},{quoted:message});
  return reply(text);
 }
 if(action==='give'){
  if(roleOf(db,phone)!=='creator')return reply('🔒 Only the Creator can distribute Guild Dragons.');
  const raw=args.slice(1).join(' ').trim(),entry=Object.values(GUILD_DRAGONS).sort((a,b)=>b.species.length-a.species.length).find(item=>raw.toLowerCase().endsWith(item.species.toLowerCase()));
  if(!entry)return reply('Usage: '+prefix+'guilddragons give <guild name> <Voidark|Voltharion|Aetherion Omega>');
  const guildQuery=raw.slice(0,-entry.species.length).trim();
  const target=Object.values(db.guilds||{}).find(item=>item.name.toLowerCase()===guildQuery.toLowerCase()||item.id===guildQuery);
  if(!target)return reply('Guild not found. Use '+prefix+'guilds to inspect guild names.');
  const result=await updateDatabase(data=>{const current=data.guilds?.[target.id]||Object.values(data.guilds||{}).find(item=>item.id===target.id);return issueGuildDragon(data,current,entry.species);});
  if(result.error)return reply(result.error);
  return reply(['✧ ═══ ◈ 𝐆𝐔𝐈𝐋𝐃 𝐃𝐑𝐀𝐆𝐎𝐍 𝐃𝐈𝐒𝐓𝐑𝐈𝐁𝐔𝐓𝐈𝐎𝐍 ◈ ═══ ✧','', '🐉 *'+result.record.species+'* · '+result.record.tier+' / '+result.record.rank,'🏰 Guild: *'+result.record.guildName+'*','👑 Added to leader’s Den: '+clean(db.players?.[target.leader]?.whatsappName||db.players?.[target.leader]?.username||'Guild Leader'),'🆔 Copy: '+result.record.copyId,'📦 Remaining supply: '+result.remaining+'/6','', 'The copy is guild-bound, starts at Level 100, has four fixed moves and cannot be bred or gifted.'].join('\\n'));
 }
 if(action==='info'){
  const entry=guildDragonInfo(args.slice(1).join(' '));if(!entry)return reply('Inspect with '+prefix+'guilddragons info <species>.');
  const status=guildDragonStockStatus(db).find(item=>item.species===entry.species);
  const owned=guild?.guildDragons?.filter(item=>item.species===entry.species)||[];
  return reply(['🐉 *'+entry.species+'*','✦ '+entry.title,'Tier: '+entry.tier+'  •  Rank: '+entry.rank,'Supply remaining: '+status.remaining+'/6','Your guild copies: '+owned.length,'','*Fixed techniques*',...entry.moves.map((move,index)=>(index+1)+'. '+move[0]+'  ·  '+move[2]+' power  ·  '+move[3]+'% accuracy  ·  '+move[4]+' PP')].join('\\n'));
 }
 const status=guildDragonStockStatus(db),own=guild?.guildDragons||[];
 const lines=['✧ ═══ ◈ 𝐆𝐔𝐈𝐋𝐃 𝐃𝐑𝐀𝐆𝐎𝐍 𝐀𝐑𝐂𝐇𝐈𝐕𝐄 ◈ ═══ ✧','',...status.map(item=>'🐉 *'+item.species+'* · '+item.tier+' / '+item.rank+'\\n   Distributed: '+item.distributed+'/6  •  Remaining: '+item.remaining),''];
 if(guild){lines.push('🏰 *'+guild.name+'*','Your guild copies: '+(own.length?own.map((item,index)=>(index+1)+'. '+item.copyId+' · '+item.species+' · '+(item.ownerPlayerId===sender?'In your Den':'Held by a guild member')).join('\\n'):'None yet.'));if(guild.leader===sender)lines.push('','Transfer to a guild member: '+prefix+'guilddragons transfer <position> @member (or reply).');}else lines.push('You are not currently in a guild.');
 lines.push('','Use '+prefix+'guilddragons info <species> to inspect moves and stock.','Only the Creator can use '+prefix+'guilddragons give <guild name> <species>.');
 return reply(lines.join('\\n'));
}};