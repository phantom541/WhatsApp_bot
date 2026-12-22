import {readDatabase,updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';

const FIELDS=[
 ['name','Tournament name (text only):'],
 ['rules','Tournament rules, separated by semicolons. Write each rule clearly:'],
 ['reward','Prize/reward (e.g. 5000 gold, item, or description):'],
 ['maxParticipants','Maximum participants (whole number, 2–128):'],
 ['requirements','Entry requirements (e.g. registered riders only, minimum rank; write "none" if open):'],
 ['fee','Entry fee in gold (0 for free):'],
 ['format','Match format (single elimination, double elimination, round robin, or custom):'],
 ['timer','Match time limit in minutes (0 for no limit):'],
 ['registration','Registration duration in minutes (e.g. 60):']
];
const clean=s=>String(s||'').replace(/[\r\n*_~`]/g,' ').trim().slice(0,1200);
const valid=(key,value)=>key==='maxParticipants'?Number.isInteger(Number(value))&&Number(value)>=2&&Number(value)<=128:key==='fee'||key==='timer'||key==='registration'?Number.isInteger(Number(value))&&Number(value)>=0&&Number(value)<=100000:key==='name'?value.length>=2&&value.length<=80:key==='reward'?value.length>=1&&value.length<=200:key==='rules'?value.length>=5&&value.length<=1200:key==='requirements'?value.length>=2&&value.length<=300:key==='format'?value.length>=2&&value.length<=100:true;
async function broadcast(sock,db,text){
 let groups=Object.keys(db.worldEvents?.knownGroups||{});
 try{const participating=await sock.groupFetchAllParticipating();groups=[...new Set([...groups,...Object.keys(participating||{})])]}catch{}
 const results=[];
 for(const jid of groups){if(!jid.endsWith('@g.us'))continue;try{await sock.sendMessage(jid,{text});results.push(jid)}catch(error){console.error('Tournament broadcast failed for group',jid,error?.message||error)}}
 return results.length;
}
export async function handleTournamentWizard(sock,message,text){
 const jid=message?.key?.remoteJid;if(!jid)return false;
 const actor=message.key.participant||jid;
 const db=await readDatabase(),session=db.tournamentSetupSessions?.[actor];
 if(!session||session.expiresAt<Date.now())return false;
 const answer=clean(text);
 if(!answer)return true;
 const field=FIELDS[session.step];
 if(!valid(field[0],answer)){
  await sock.sendMessage(jid,{text:'That answer does not fit the requested setting. '+field[1]});
  return true;
 }
 session.data[field[0]]=field[0]==='maxParticipants'||field[0]==='fee'||field[0]==='timer'||field[0]==='registration'?Number(answer):answer;
 session.step++;
 session.expiresAt=Date.now()+600000;
 if(session.step<FIELDS.length){
  await updateDatabase(data=>{data.tournamentSetupSessions[actor]=session});
  await sock.sendMessage(jid,{text:'Saved. '+FIELDS[session.step][1]});
  return true;
 }
 const tournament={...session.data,id:'tourney-'+Date.now(),createdBy:session.createdBy,createdAt:Date.now(),status:'registration',participants:[],disqualified:[],matches:[],rulesLocked:true,registrationEndsAt:Date.now()+session.data.registration*60000};
 await updateDatabase(data=>{data.activeTournament=tournament;delete data.tournamentSetupSessions[actor]});
 const announcement='🏆 *COCO BOT-WIDE TOURNAMENT* 🏆\n\n🎟️ *'+tournament.name+'*\n📜 *Rules:*\n'+tournament.rules.split(';').map((r,i)=>(i+1)+'. '+r.trim()).join('\n')+'\n🎁 *Prize:* '+tournament.reward+'\n👥 *Participants:* '+tournament.maxParticipants+' max\n📋 *Requirements:* '+tournament.requirements+'\n💰 *Entry fee:* '+tournament.fee+' gold\n⚔️ *Format:* '+tournament.format+'\n⏱️ *Match timer:* '+(tournament.timer||'No limit')+' min\n📝 *Registration:* '+tournament.registration+' min\n\nUse _tournament-join to register. Registration closes automatically at the listed time. Rules are locked after setup.';
 const count=await broadcast(sock,await readDatabase(),announcement);
 await sock.sendMessage(jid,{text:'✅ Tournament configured and broadcast to '+count+' groups. Rules and settings are locked.'});
 return true;
}
export default {name:'tournament-announce',aliases:['tournamentannounce'],description:'Owner-only guided setup and bot-wide tournament announcement',async execute({phone,reply,prefix,sender}) {
 const db=await readDatabase(),role=roleOf(db,phone);
 if(!['creator','owner'].includes(role))return reply('⛔ Owner or Creator access required.');
 if(db.activeTournament&&['registration','active'].includes(db.activeTournament.status))return reply('A tournament is already open. Use '+prefix+'tournament cancel before creating another.');
 await updateDatabase(data=>{data.tournamentSetupSessions||={};data.tournamentSetupSessions[sender]={step:0,data:{},createdBy:sender,expiresAt:Date.now()+600000}});
 return reply('🏆 *TOURNAMENT SETUP WIZARD*\nAnswer each question in a separate message. Setup expires after 10 minutes of inactivity.\n\n'+FIELDS[0][1]);
}};