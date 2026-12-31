import {getGroupAuth, isGroupAdmin, isGroupOwner, memberName} from '../lib/group-tools.js';
export default {name:'groupinfo',aliases:['ginfo','groupdetails'],description:'Show group summary and settings',async execute({sock,message,reply}){
 const auth=await getGroupAuth(sock,message);
 if(auth.error)return reply(auth.error);
 const {metadata,participants,jid}=auth;
 const owner=participants.find(isGroupOwner)||participants.find(isGroupAdmin);
 const created=metadata.creation?new Date(metadata.creation*1000).toISOString().slice(0,10):'Unknown';
 return reply('👥 *GROUP INFO*\n*Name:* '+(metadata.subject||'Unknown')+'\n*Members:* '+participants.length+'\n*Admins:* '+participants.filter(isGroupAdmin).length+'\n*Owner:* '+(owner?memberName(owner):'Unknown')+'\n*Created:* '+created+'\n*Description:* '+(metadata.desc||'None')+'\n*Messages:* '+(metadata.announce?'Admins only':'Everyone')+'\n*Group ID:* '+jid);
}};
