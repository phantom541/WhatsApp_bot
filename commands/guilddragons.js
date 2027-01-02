import {readDatabase,updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {GUILD_DRAGONS,guildDragonStockStatus,issueGuildDragon,guildDragonInfo} from '../lib/guild-dragons.js';
const clean=value=>String(value??'').replace(/[\r\n*_~]/g,' ').trim().slice(0,64);
function ownerGuild(db,sender){const id=db.players?.[sender]?.guildId;return id?(db.guilds?.[id]||Object.values(db.guilds||{}).find(g=>g?.id===id)):null;}
export default {name:'guilddragons',aliases:['guilddragon','gdragons'],description:'View exclusive Guild Dragons or distribute one as Creator',async execute({sender,reply,args=[],prefix,phone}){
 const action=String(args[0]||'list').toLowerCase(),db=await readDatabase(),guild=ownerGuild(db,sender);
 if(action==='give'){
  if(roleOf(db,phone)!=='creator')return reply('🔒 Only the Creator can distribute Guild Dragons.');
  const raw=args.slice(1).join(' ').trim(),entry=Object.values(GUILD_DRAGONS).sort((a,b)=>b.species.length-a.species.length).find(item=>raw.toLowerCase().endsWith(item.species.toLowerCase()));
  if(!entry)return reply('Usage: '+prefix+'guilddragons give <guild name> <Voidark|Voltharion|Aetherion Omega>');
  const guildQuery=raw.slice(0,-entry.species.length).trim();
  const target=Object.values(db.guilds||{}).find(item=>item.name.toLowerCase()===guildQuery.toLowerCase()||item.id===guildQuery);
  if(!target)return reply('Guild not found. Use '+prefix+'guilds to inspect guild names.');
  const result=await updateDatabase(data=>{const current=data.guilds?.[target.id]||Object.values(data.guilds||{}).find(item=>item.id===target.id);return issueGuildDragon(data,current,entry.species);});
  if(result.error)return reply(result.error);
  return reply(['✧ ═══ ◈ 𝐆𝐔𝐈𝐋𝐃 𝐃𝐑𝐀𝐆𝐎𝐍 𝐃𝐈𝐒𝐓𝐑𝐈𝐁𝐔𝐓𝐈𝐎𝐍 ◈ ═══ ✧','', '🐉 *'+result.record.species+'* · '+result.record.tier+' / '+result.record.rank,'🏰 Guild: *'+result.record.guildName+'*','👑 Added to leader’s Den: '+clean(db.players?.[target.leader]?.whatsappName||db.players?.[target.leader]?.username||'Guild Leader'),'🆔 Copy: '+result.record.copyId,'📦 Remaining supply: '+result.remaining+'/6','', 'The copy is guild-bound, starts at Level 100, has four fixed moves and cannot be bred or gifted.'].join('\n'));
 }
 if(action==='info'){
  const entry=guildDragonInfo(args.slice(1).join(' '));if(!entry)return reply('Inspect with '+prefix+'guilddragons info <species>.');
  const status=guildDragonStockStatus(db).find(item=>item.species===entry.species);
  const owned=guild?.guildDragons?.filter(item=>item.species===entry.species)||[];
  return reply(['🐉 *'+entry.species+'*','✦ '+entry.title,'Tier: '+entry.tier+'  •  Rank: '+entry.rank,'Supply remaining: '+status.remaining+'/6','Your guild copies: '+owned.length,'','*Fixed techniques*',...entry.moves.map((move,index)=>(index+1)+'. '+move[0]+'  ·  '+move[2]+' power  ·  '+move[3]+'% accuracy  ·  '+move[4]+' PP')].join('\n'));
 }
 const status=guildDragonStockStatus(db);
 const own=guild?.guildDragons||[];
 const lines=['✧ ═══ ◈ 𝐆𝐔𝐈𝐋𝐃 𝐃𝐑𝐀𝐆𝐎𝐍 𝐀𝐑𝐂𝐇𝐈𝐕𝐄 ◈ ═══ ✧','',...status.map(item=>'🐉 *'+item.species+'* · '+item.tier+' / '+item.rank+'\n   Distributed: '+item.distributed+'/6  •  Remaining: '+item.remaining),''];
 if(guild){lines.push('🏰 *'+guild.name+'*','Your guild copies: '+(own.length?own.map(item=>item.copyId+' · '+item.species).join(', '):'None yet.'));}else lines.push('You are not currently in a guild.');
 lines.push('','Use '+prefix+'guilddragons info <species> to inspect moves and stock.','Only the Creator can use '+prefix+'guilddragons give <guild name> <species>.');
 return reply(lines.join('\n'));
}};