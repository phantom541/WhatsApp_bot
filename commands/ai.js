import {aiStatus,askAi,resetAiHistory} from '../lib/ai.js';
export default {
 name:'ai',
 aliases:['ask','cocoai'],
 description:'Ask COCO AI. Use search for live web results, status to check providers, or reset to clear your chat context.',
 async execute({sender,reply,args,sock,message}){
  const jid=message.key.remoteJid,historyKey=jid+':'+sender;
  const sub=String(args[0]||'').toLowerCase();
  if(sub==='status'){
   const s=aiStatus();
   return reply('🧠 *COCO AI STATUS*\nGemini: '+(s.gemini?'✅ configured':'❌ missing')+'\nGroq: '+(s.groq?'✅ configured':'❌ missing')+'\nTavily: '+(s.tavily?'✅ configured':'❌ missing')+'\n\nGemini is primary, Groq is fallback. Tavily powers !ai search.');
  }
  if(sub==='reset'){
   resetAiHistory(historyKey);
   return reply('🧠 Your AI conversation context has been cleared.');
  }
  const search=sub==='search';
  const query=(search?args.slice(1):args).join(' ').trim();
  if(!query)return reply('🧠 *COCO AI*\n!ai <question>\n!ai search <question>\n!ai status\n!ai reset');
  await sock.sendMessage(jid,{react:{text:'🧠',key:message.key}});
  try{
   const result=await askAi({query,historyKey,search});
   const prefix='🧠 *COCO AI* · '+result.provider+(result.searched?' + Tavily Search':'')+'\n\n';
   const text=prefix+result.answer;
   return reply(text.length>6500?text.slice(0,6450)+'\n\n_(Answer shortened for WhatsApp.)_':text);
  }catch(error){
   return reply('⚠️ AI request failed: '+String(error.message||error).slice(0,500));
  }
 }
};
