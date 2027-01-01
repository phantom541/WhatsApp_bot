import {readDatabase,updateDatabase} from '../lib/database.js';
import {TERRITORIES,TERRITORY_CHALLENGE_COST,TERRITORY_WAR_TARGET,TERRITORY_COIN_BONUS,challengeTerritory,territoryList,expireTerritories,territoryEventLines,findTerritory,dungeonAccessSettings,setDungeonEntryFee,setDungeonMemberEntry,setDungeonOutsideEntry,issueDungeonPermit} from '../lib/territories.js';
import {DUNGEONS,dungeonKey} from '../lib/dungeons.js';
import {phoneDigits} from '../lib/identity.js';

const leftText=ms=>{const total=Math.max(1,Math.ceil(ms/1000));if(total<3600)return Math.ceil(total/60)+'m';const d=Math.floor(total/86400),h=Math.floor((total%86400)/3600);return (d?d+'d ':'')+h+'h';};
const warLine=war=>{
 if(!war)return '📜 No active war.';
 const side=war.defenderName?('*'+war.attackerName+'* vs *'+war.defenderName+'*'):('*'+war.attackerName+'* vs the wild');
 return '⚔️ War: '+side+' — '+war.attackerPoints+' vs '+war.defenderPoints+'  •  '+leftText(war.remainingMs)+' left';
};

export default {name:'territory',aliases:['territories','war'],description:'Seasonal guild territory wars for the seven regions',async execute({sender,reply,args,prefix}){
 const action=String(args[0]||'list').toLowerCase();
 if(action==='help')return reply([
  '⚔️ *TERRITORY WARS*','',
  'Guilds fight for control of the seven regions. A guild leader starts a war from the guild treasury.',
  'While a war is active, guild members earn war points from normal activity: wild wins, captures, dungeon floors, bosses, PvP, raids, tournaments and sovereign trials.',
  'The attacker captures the region at '+TERRITORY_WAR_TARGET+' war points or when time runs out with more points than the defender.',
  'An owned region gives the guild +'+Math.round(TERRITORY_COIN_BONUS*100)+'% Berries from wild and PvP wins per region.',
  '',
  '• '+prefix+'territory  · View all regions',
  '• '+prefix+'territory info <region>  · View owner and war status',
  '• '+prefix+'territory challenge <region>  · Leader starts a war (cost '+TERRITORY_CHALLENGE_COST+' treasury Berries)',
  '• '+prefix+'territory dungeon <gate> info  · View dungeon access settings',
  '• '+prefix+'territory dungeon <gate> fee <berries>  · Set entry fee',
  '• '+prefix+'territory dungeon <gate> members on|off  · Control guild member access',
  '• '+prefix+'territory dungeon <gate> outsiders on|off  · Allow or restrict outsiders',
  '• '+prefix+'territory dungeon <gate> permit <player number> [hours]  · Issue a permit',
  '',
  'Regions: '+Object.values(TERRITORIES).map(t=>t.name).join(', ')
 ].join('\n'));
 if(action==='dungeon'){
  const key=dungeonKey(args[1]);
  if(!key)return reply('Usage: '+prefix+'territory dungeon <gate> info|fee|members|outsiders|permit');
  const sub=String(args[2]||'info').toLowerCase();
  if(sub==='info'){
   const db=await readDatabase(),settings=dungeonAccessSettings(db,key),region=settings.region?TERRITORIES[settings.region]?.name:'Independent';
   return reply(['🏰 *DUNGEON CONTROL*','',DUNGEONS[key].name,'📍 Region: '+region,'👑 Controlling guild: '+(settings.owner?(db.guilds?.[settings.owner]?.name||'Unknown'):'Unclaimed / Public'),'👥 Member entry: '+(settings.memberEntry?'ON':'OFF'),'🌐 Outsider entry: '+(settings.outsideEntry?'ON':'OFF'),'💰 Entry fee: '+settings.entryFee.toLocaleString('en-US')+' Berries','🎟️ Active permits: '+settings.permits.filter(p=>!p.expiresAt||Number(p.expiresAt)>Date.now()).length,'','Only the controlling guild leader can change these settings.'].join('\n'));
  }
  if(!['fee','members','outsiders','permit'].includes(sub))return reply('Unknown dungeon setting. Use '+prefix+'territory dungeon '+key+' info.');
  if(sub==='permit'){
   const query=args[3]||'',hoursRaw=args[4]??'24',hours=Number(hoursRaw);
   if(!query||!Number.isSafeInteger(hours)||hours<0)return reply('Usage: '+prefix+'territory dungeon '+key+' permit <player number> [hours]');
   const db=await readDatabase(),digits=phoneDigits(query);
   const target=Object.keys(db.players||{}).find(id=>id===query||phoneDigits(id)===digits||phoneDigits(db.players[id]?.phoneNumber)===digits);
   if(!target)return reply('Registered rider not found. Use their WhatsApp number.');
   const result=await updateDatabase(data=>issueDungeonPermit(data,key,sender,target,{duration:hours}));
   if(result.error)return reply('🎟️ '+result.error);
   return reply('🎟️ Permit issued for *'+(db.players[target]?.username||db.players[target]?.whatsappName||'Rider')+'* to enter '+DUNGEONS[key].name+'.'+(hours?' Expires in '+hours+' hour(s).':' No expiry.'));
  }
  const raw=String(args[3]||'').toLowerCase();
  let result;
  if(sub==='fee'){
   if(!/^(off|free|\\d+)$/.test(raw))return reply('Usage: '+prefix+'territory dungeon '+key+' fee <berries|off>');
   result=await updateDatabase(db=>setDungeonEntryFee(db,key,sender,['off','free'].includes(raw)?0:Number(raw)));
   if(result.error)return reply(result.error);
   return reply('💰 '+DUNGEONS[key].name+' entry fee set to '+result.entryFee.toLocaleString('en-US')+' Berries.');
  }
  if(!['on','off'].includes(raw))return reply('Usage: '+prefix+'territory dungeon '+key+' '+sub+' on|off');
  result=await updateDatabase(db=>sub==='members'?setDungeonMemberEntry(db,key,sender,raw==='on'):setDungeonOutsideEntry(db,key,sender,raw==='on'));
  if(result.error)return reply(result.error);
  return reply((sub==='members'?'👥 Guild member':'🌐 Outsider')+' access for '+DUNGEONS[key].name+' is now '+raw.toUpperCase()+'.');
 }
 if(action==='challenge'||action==='declare'||action==='attack'){
  const query=args.slice(1).join(' ').trim();
  if(!query)return reply('Usage: '+prefix+'territory challenge <region>');
  const r=await updateDatabase(db=>challengeTerritory(db,sender,query));
  if(r.error)return reply('⚔️ *TERRITORY WAR*\n'+r.error);
  return reply([
   '✧ ═══ ◈ 𝐖𝐀𝐑 𝐃𝐄𝐂𝐋𝐀𝐑𝐄𝐃 ◈ ═══ ✧','',
   r.icon+' *'+r.regionName+'*',
   '🏰 Attacker: *'+r.guildName+'*',
   r.defender?'🛡️ Defender: *'+r.defender.name+'*':'🏳️ The region has no owner.',
   '💰 Treasury cost: '+r.cost.toLocaleString('en-US')+' Berries  •  Left: '+r.treasury.toLocaleString('en-US'),
   '⏳ War ends in '+leftText(r.endsAt-Date.now())+'.',
   '',
   'Guild members earn war points by playing: wild wins, captures, dungeon floors, bosses, PvP, raids and tournaments.',
   'Reach '+TERRITORY_WAR_TARGET+' points to capture the region.'
  ].join('\n'));
 }
 if(action==='info'){
  const query=args.slice(1).join(' ').trim();
  if(!query)return reply('Usage: '+prefix+'territory info <region>');
  const found=findTerritory(query);
  if(!found)return reply('Unknown region. Use '+prefix+'territory to see all regions.');
  const data=await updateDatabase(db=>{
   const results=expireTerritories(db);
   return {item:territoryList(db).find(t=>t.id===found.id),results};
  });
  const t=data.item;
  const lines=[
   '✧ ═══ ◈ 𝐓𝐄𝐑𝐑𝐈𝐓𝐎𝐑𝐘 ◈ ═══ ✧','',
   t.icon+' *'+t.name+'*',
   '🏰 Owner: '+(t.ownerName?'*'+t.ownerName+'*':'Unclaimed'),
   '🛡️ Garrison: '+t.garrison+'/'+TERRITORY_WAR_TARGET,
   warLine(t.war)
  ];
  for(const result of data.results)lines.push(...territoryEventLines({resolved:true,result}));
  lines.push('','⌬ '+prefix+'territory challenge '+t.name+'  •  '+prefix+'territory');
  return reply(lines.join('\n'));
 }
 const data=await updateDatabase(db=>{
  const results=expireTerritories(db);
  return {list:territoryList(db),results};
 });
 const lines=['✧ ═══ ◈ 𝐓𝐄𝐑𝐑𝐈𝐓𝐎𝐑𝐘 𝐖𝐀𝐑𝐒 ◈ ═══ ✧',''];
 for(const t of data.list){
  lines.push(t.icon+' *'+t.name+'* — '+(t.ownerName?'🏰 '+t.ownerName:'Unclaimed'));
  if(t.war)lines.push('   '+warLine(t.war));
 }
 for(const result of data.results)lines.push(...territoryEventLines({resolved:true,result}));
 const db=await readDatabase(),player=db.players?.[sender],guild=player?.guildId?(db.guilds?.[player.guildId]||Object.values(db.guilds||{}).find(g=>g?.id===player.guildId)):null;
 lines.push('',''+(guild?'🏰 Guild: *'+guild.name+'*  •  🏦 Treasury: '+(Number(guild.treasury)||0).toLocaleString('en-US')+' Berries':'You are not in a guild.'),'⌬ '+prefix+'territory info <region>  •  '+prefix+'territory challenge <region>');
 return reply(lines.join('\n'));
}};
