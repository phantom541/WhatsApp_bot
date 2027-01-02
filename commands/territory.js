import {readDatabase,updateDatabase} from '../lib/database.js';
import {TERRITORIES,TERRITORY_CHALLENGE_COST,TERRITORY_WAR_TARGET,TERRITORY_COIN_BONUS,challengeTerritory,territoryList,expireTerritories,territoryEventLines,findTerritory,dungeonAccessSettings,setDungeonEntryFee,setDungeonMemberEntry,setDungeonOutsideEntry,issueDungeonPermit,regionalHuntingSettings,setRegionalVisitorFee,issueRegionalHuntPermit,TERRITORY_UPGRADES,setTerritoryUpgrade,territoryUpgradeSummary} from '../lib/territories.js';
import {DUNGEONS,dungeonKey} from '../lib/dungeons.js';
import {phoneDigits} from '../lib/identity.js';
import {targetPlayer,targetFromMessage} from '../lib/admin.js';

const leftText=ms=>{const total=Math.max(1,Math.ceil(ms/1000));if(total<3600)return Math.ceil(total/60)+'m';const d=Math.floor(total/86400),h=Math.floor((total%86400)/3600);return (d?d+'d ':'')+h+'h';};
const warLine=war=>{
 if(!war)return '📜 No active war.';
 const side=war.defenderName?('*'+war.attackerName+'* vs *'+war.defenderName+'*'):('*'+war.attackerName+'* vs the wild');
 return '⚔️ War: '+side+' — '+war.attackerPoints+'/'+(war.attackerTarget||TERRITORY_WAR_TARGET)+' vs '+war.defenderPoints+'  •  '+leftText(war.remainingMs)+' left';
};

export default {name:'territory',aliases:['territories','war'],description:'Seasonal guild territory wars for the seven regions',async execute({sender,reply,args,prefix,message}){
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
  '• '+prefix+'territory dungeon <gate> permit @player [hours]  · Issue a permit',
  '• '+prefix+'territory region <region> info  · View regional hunting access',
  '• '+prefix+'territory region <region> fee <berries|off>  · Set the visitor fee per spawn',
  '• '+prefix+'territory region <region> permit @player [hours] [price]  · Issue a hunting permit',
  '• '+prefix+'territory upgrade <region> info  · Inspect region upgrades',
  '• '+prefix+'territory upgrade <region> buy <upgrade>  · Buy a guild upgrade',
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
   const resolved=targetFromMessage(message,args.slice(3)),query=resolved.target,rest=resolved.fromContext?resolved.args:resolved.args.slice(1),hours=Number(rest[0]??24);
   if(!query||!Number.isSafeInteger(hours)||hours<0)return reply('Usage: '+prefix+'territory dungeon '+key+' permit @player [hours], or reply to them');
   const db=await readDatabase(),found=targetPlayer(db,query),target=found?.jid;
   if(!target)return reply('Registered rider not found. Tag them or reply to their message.');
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
 if(action==='upgrade'){
  const found=findTerritory(args[1]);
  if(!found)return reply('Usage: '+prefix+'territory upgrade <region> info|buy <upgrade>');
  const sub=String(args[2]||'info').toLowerCase();
  if(sub==='info'){
   const db=await readDatabase(),settings=territoryUpgradeSummary(db,found.id);
   const guildId=db.territories?.[found.id]?.owner,guild=guildId?(db.guilds?.[guildId]||Object.values(db.guilds||{}).find(g=>g?.id===guildId)):null;
   return reply(['🏗️ *TERRITORY UPGRADES*','',found.icon+' *'+found.name+'*','🏰 Owner: '+(guild?.name||'Unclaimed'),...settings.map(item=>'• *'+item.label+'*  Lv '+item.level+'/3'+(item.nextCost?'  ·  Next: '+item.nextCost.toLocaleString('en-US')+' Berries':'  ·  MAX')+'\n  '+item.effect),'','Buy with '+prefix+'territory upgrade '+found.id+' buy <upgrade>.'].join('\n'));
  }
  if(!['buy','purchase'].includes(sub))return reply('Use '+prefix+'territory upgrade '+found.id+' info or buy <upgrade>.');
  const upgrade=args.slice(3).join(' ').trim();
  if(!upgrade)return reply('Upgrades: '+Object.values(TERRITORY_UPGRADES).map(item=>item.label).join(', '));
  const result=await updateDatabase(db=>setTerritoryUpgrade(db,sender,found.id,upgrade));
  if(result.error)return reply('🏗️ '+result.error);
  return reply(['🏗️ *TERRITORY UPGRADED*','',found.icon+' *'+found.name+'*','⬆️ '+result.label+'  ·  Lv '+result.fromLevel+' → '+result.level,'💰 Cost: '+result.cost.toLocaleString('en-US')+' Berries','🏦 Treasury: '+result.treasury.toLocaleString('en-US')+' Berries','⚙️ '+result.effect].join('\n'));
 }
 if(action==='region'){
  const found=findTerritory(args[1]);
  if(!found)return reply('Usage: '+prefix+'territory region <region> info|fee|permit');
  const sub=String(args[2]||'info').toLowerCase();
  if(sub==='info'){
   const db=await readDatabase(),settings=regionalHuntingSettings(db,found.id);
   const guild=settings.owner?(db.guilds?.[settings.owner]||Object.values(db.guilds||{}).find(g=>g?.id===settings.owner)):null;
   const active=settings.permits.filter(p=>!p.expiresAt||Number(p.expiresAt)>Date.now());
   return reply(['🌍 *REGIONAL HUNTING CONTROL*','',found.icon+' *'+found.name+'*','👑 Controlling guild: '+(guild?.name||'Unclaimed / Public'),'💰 Visitor fee per spawn: '+settings.visitorFee.toLocaleString('en-US')+' Berries','🎟️ Active hunting permits: '+active.length,'','Only the leader of the controlling guild can change regional settings.','Use '+prefix+'territory region '+found.id+' fee <berries|off> or permit <number> [hours] [price].'].join('\n'));
  }
  if(sub==='fee'){
   const raw=String(args[3]||'').toLowerCase();
   if(!/^(off|free|\\d+)$/.test(raw))return reply('Usage: '+prefix+'territory region '+found.id+' fee <berries|off>');
   const result=await updateDatabase(db=>setRegionalVisitorFee(db,found.id,sender,['off','free'].includes(raw)?0:Number(raw)));
   if(result.error)return reply(result.error);
   return reply('💰 '+found.name+' visitor fee set to '+result.visitorFee.toLocaleString('en-US')+' Berries per wild spawn.');
  }
  if(sub==='permit'){
   const resolved=targetFromMessage(message,args.slice(3)),query=resolved.target,rest=resolved.fromContext?resolved.args:resolved.args.slice(1),hours=Number(rest[0]??24),price=Number(rest[1]??0);
   if(!query||!Number.isSafeInteger(hours)||!Number.isSafeInteger(price))return reply('Usage: '+prefix+'territory region '+found.id+' permit @player [hours] [price], or reply to them');
   const db=await readDatabase(),player=targetPlayer(db,query),target=player?.jid;
   if(!target)return reply('Registered rider not found. Tag them or reply to their message.');
   const result=await updateDatabase(data=>issueRegionalHuntPermit(data,found.id,sender,target,{duration:hours,price}));
   if(result.error)return reply(result.error);
   return reply('🎟️ Regional hunting permit issued to *'+(db.players[target]?.username||db.players[target]?.whatsappName||'Rider')+'* for '+found.name+'.'+(hours?' Expires in '+hours+' hour(s).':' No expiry.')+'\n💰 Permit charge: '+result.price.toLocaleString('en-US')+' Berries.');
  }
  return reply('Unknown regional setting. Use '+prefix+'territory region '+found.id+' info|fee|permit.');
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
