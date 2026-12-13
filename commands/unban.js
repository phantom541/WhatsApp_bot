import {updateDatabase} from '../lib/database.js';
import {roleOf,canManage} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';
import {staffState,logStaff} from '../lib/admin.js';
import {targetPlayer} from '../lib/admin.js';
export default {name:'unban',description:'Lift a bot ban early',async execute({phone,reply,args,prefix}){
 const raw=args[0]||'',target=phoneDigits(raw);
 if(!raw)return reply('Usage: '+prefix+'unban 267XXXXXXXX or '+prefix+'unban PlayerID');
 const result=await updateDatabase(db=>{
  staffState(db);
  const actorRole=roleOf(db,phone);if(!['officer','mod','owner','creator'].includes(actorRole))return 'Bot staff permissions required.';
  const found=targetPlayer(db,raw),number=target.length>=8?target:(found?phoneDigits(found.player.phoneNumber):'');
  if(!number||!db.botBans[number])return 'That player is not currently banned.';
  const issuer=db.botBans[number].by;
  if(actorRole!=='creator'&&phoneDigits(issuer)!==phoneDigits(phone)&&!canManage(actorRole,roleOf(db,issuer)))return 'Higher-ranked staff must lift this ban.';
  delete db.botBans[number];logStaff(db,phone,'unban',number);return '✅ Ban lifted.';
 });
 return reply(result);
}};