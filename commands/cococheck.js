import {readDatabase} from '../lib/database.js';
import {roleOf,roleRank} from '../lib/roles.js';
import {inspectDatabase} from '../lib/diagnostics.js';

export default {
 name:'cococheck',
 description:'Run read-only COCO database and game integrity diagnostics',
 async execute({phone,reply}){
  if(roleRank(roleOf(await readDatabase(),phone))<1)return reply('⛔ COCO diagnostics are restricted to bot staff.');
  const report=inspectDatabase(await readDatabase());
  const lines=[
   '🩺 *COCO SYSTEM INTEGRITY REPORT*',
   '━━━━━━━━━━━━━━━━━━━━',
   '👥 Player records: '+report.players,
   '🐉 Creature records: '+report.dragons,
   '⚠️ Issues detected: '+report.issues.length,
   ''
  ];
  if(!report.issues.length)lines.push('✅ No structural or gameplay integrity issues detected.');
  else{
   lines.push('*Findings:*');
   for(const issue of report.issues.slice(0,15))lines.push('• ['+issue.area+'] '+issue.message);
   if(report.issues.length>15)lines.push('• ...and '+(report.issues.length-15)+' more findings.');
   lines.push('','Review the affected records before attempting repairs. This command does not modify player data.');
  }
  lines.push('','🔒 Read-only scan completed.');
  return reply(lines.join('\n'));
 }
};
