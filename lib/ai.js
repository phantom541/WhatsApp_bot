import {ALL_DRAGON_SPECIES} from './dragons.js';
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const TAVILY_URL = 'https://api.tavily.com/search';
const MODEL = 'openai/gpt-oss-120b';
const HISTORY_LIMIT = 8;
const IMAGE_LIMIT = 8 * 1024 * 1024;
const histories = new Map();
const lastImages = new Map();
const MAX_LAST_IMAGES = 5;
const DRAGON_CATALOG_NAMES = [...new Set(ALL_DRAGON_SPECIES.map(entry => String(entry.species || '').trim()).filter(Boolean))].sort((a,b)=>b.length-a.length);

function timeoutSignal(ms=30000){ return AbortSignal.timeout(ms); }
function getHistory(key){ return histories.get(key) || []; }
function saveTurn(key, user, assistant){
 const next=[...getHistory(key),{role:'user',content:user},{role:'assistant',content:assistant}].slice(-HISTORY_LIMIT);
 histories.set(key,next);
}
async function readJson(response, provider){
 const body=await response.json().catch(()=>({}));
 if(!response.ok) throw new Error(provider+' API returned HTTP '+response.status+': '+String(body.error?.message||body.message||'request failed').slice(0,180));
 return body;
}
const SYSTEM_PROMPT="You are COCO, a helpful and accurate WhatsApp assistant. Answer clearly and directly, adapt explanations to the user's question, and distinguish established facts from uncertainty. Do not invent facts or sources.";
const IMAGE_SYSTEM_PROMPT='You are COCO, a precise visual-analysis assistant. Identify the image category (photograph, screenshot, meme, fan art, official artwork, diagram, chart, document, poster, profile picture, wallpaper, game capture, etc.) and its likely purpose. Name recognisable people, characters, creatures, objects, locations, logos, brands and media/franchise references only when the visual evidence supports it. Explain the main subject and likely objective. Describe actions, scene layout and relationships between subjects. For memes, identify the template/reference when possible and explain the joke or intended reaction. For documents, diagrams and charts, explain their type, structure and key information. Read visible text accurately. Infer plausible context, origin or intended use but label it as inference and never invent a source or event. Give confidence labels for uncertain identities and distinguish direct observations from guesses. Mention blur, low resolution, cropping, edits, filters or other image-quality limits. If a recognised creature may belong to the COCO creature catalogue, use its exact species name when supported; do not force a match. Use clear sections: IMAGE TYPE; IDENTIFIED SUBJECTS; MAIN OBJECTIVE; SCENE AND RELATIONSHIPS; POSSIBLE CONTEXT / PURPOSE; MEME OR REFERENCE (when relevant); VISIBLE TEXT; VISUAL CONDITION; UNCERTAINTIES. Be concise but meaningfully detailed.';
async function askGemini(prompt, history){
 const key=process.env.GEMINI_API_KEY;
 if(!key) throw new Error('GEMINI_API_KEY is not configured');
 const contents=[...history,{role:'user',content:prompt}].map(item=>({
  role:item.role==='assistant'?'model':'user',
  parts:[{text:String(item.content||'')}]
 }));
 const response=await fetch(GEMINI_URL+'?key='+encodeURIComponent(key),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({systemInstruction:{parts:[{text:SYSTEM_PROMPT}]},contents,generationConfig:{temperature:0.7,maxOutputTokens:1600}}),signal:timeoutSignal()});
 const data=await readJson(response,'Gemini');
 const answer=data.candidates?.[0]?.content?.parts?.map(part=>part.text||'').join('').trim();
 if(!answer) throw new Error('Gemini returned an empty response');
 return answer;
}
async function askGeminiImage(prompt, history, image, mimeType){
 const key=process.env.GEMINI_API_KEY;
 if(!key) throw new Error('Image examination currently requires GEMINI_API_KEY. Configure Gemini to enable vision.');
 if(!Buffer.isBuffer(image)||!image.length) throw new Error('The attached image could not be read.');
 if(image.length>IMAGE_LIMIT) throw new Error('Image is larger than the 8 MB examination limit.');
 const contents=[...history,{role:'user',content:prompt}].map(item=>({
  role:item.role==='assistant'?'model':'user',
  parts:[{text:String(item.content||'')}]
 }));
 contents[contents.length-1].parts.push({inlineData:{mimeType,data:image.toString('base64')}});
 const response=await fetch(GEMINI_URL+'?key='+encodeURIComponent(key),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({systemInstruction:{parts:[{text:IMAGE_SYSTEM_PROMPT}]},contents,generationConfig:{temperature:0.4,maxOutputTokens:1600}}),signal:timeoutSignal()});
 const data=await readJson(response,'Gemini Vision');
 const answer=data.candidates?.[0]?.content?.parts?.map(part=>part.text||'').join('').trim();
 if(!answer) throw new Error('Gemini Vision returned an empty response');
 return answer;
}
async function askGroq(prompt, history){
 const key=process.env.GROQ_API_KEY;
 if(!key) throw new Error('GROQ_API_KEY is not configured');
 const messages=[{role:'system',content:SYSTEM_PROMPT},...history,{role:'user',content:prompt}];
 const response=await fetch(GROQ_URL,{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model:MODEL,messages,temperature:0.7,max_tokens:1600}),signal:timeoutSignal()});
 const data=await readJson(response,'Groq');
 const answer=data.choices?.[0]?.message?.content?.trim();
 if(!answer) throw new Error('Groq returned an empty response');
 return answer;
}
export function aiStatus(){
 return {gemini:Boolean(process.env.GEMINI_API_KEY),groq:Boolean(process.env.GROQ_API_KEY),tavily:Boolean(process.env.TAVILY_API_KEY),vision:Boolean(process.env.GEMINI_API_KEY)};
}
export function resetAiHistory(key){ histories.delete(key); }
export async function searchWeb(query){
 const key=process.env.TAVILY_API_KEY;
 if(!key) throw new Error('TAVILY_API_KEY is not configured');
 const response=await fetch(TAVILY_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({api_key:key,query,search_depth:'basic',max_results:5,include_answer:true}),signal:timeoutSignal()});
 const data=await readJson(response,'Tavily');
 const results=(data.results||[]).slice(0,5).map((item,index)=>(index+1)+'. '+item.title+'\\n'+(item.content||'').slice(0,500)+'\\n'+item.url);
 return [data.answer?'Search summary: '+data.answer:'',...results].filter(Boolean).join('\\n\\n')||'No useful results found.';
}
export async function askAi({query,historyKey,search=false}){
 const prompt=String(query||'').trim().slice(0,4000);
 if(!prompt) throw new Error('Type a question after !ai.');
 const history=getHistory(historyKey);
 let finalPrompt=prompt;
 if(search){
  const results=await searchWeb(prompt);
  finalPrompt='Answer the user using these web search results. Separate verified facts from uncertainty and include source URLs in the answer.\\n\\nSEARCH RESULTS:\\n'+results+'\\n\\nUSER QUESTION: '+prompt;
 }
 const errors=[];
 if(process.env.GEMINI_API_KEY){
  try{const answer=await askGemini(finalPrompt,history);saveTurn(historyKey,prompt,answer);return {answer,provider:'Gemini',searched:search};}
  catch(error){errors.push(error.message);}
 }
 if(process.env.GROQ_API_KEY){
  try{const answer=await askGroq(finalPrompt,history);saveTurn(historyKey,prompt,answer);return {answer,provider:'Groq fallback',searched:search};}
  catch(error){errors.push(error.message);}
 }
 if(!process.env.GEMINI_API_KEY&&!process.env.GROQ_API_KEY) throw new Error('Add GEMINI_API_KEY and/or GROQ_API_KEY to your environment, then restart COCO.');
 throw new Error('AI providers unavailable. '+errors.join(' | '));
}
export async function examineImage({query,historyKey,image,mimeType='image/jpeg'}){
 const prompt=String(query||'Give a complete visual analysis of this image using the standard COCO sections. Name identifiable subjects, explain its likely purpose and context, and clearly separate visible facts from inferences.').trim().slice(0,3000);
 if(image){
  if(!Buffer.isBuffer(image)||!image.length)throw new Error('The attached image could not be read.');
  if(image.length>IMAGE_LIMIT)throw new Error('Image is larger than the 8 MB examination limit.');
  lastImages.set(historyKey,{buffer:Buffer.from(image),mimeType});
  while(lastImages.size>MAX_LAST_IMAGES)lastImages.delete(lastImages.keys().next().value);
 }
 const remembered=lastImages.get(historyKey);
 const source=image?{buffer:image,mimeType}:remembered;
 if(!source)throw new Error('Attach or reply to an image first. Follow-up questions can reuse the most recently examined image in this chat.');
 const history=getHistory(historyKey);
 let answer=await askGeminiImage(prompt,history,source.buffer,source.mimeType||mimeType);
 const lower=answer.toLocaleLowerCase();
 const matches=DRAGON_CATALOG_NAMES.filter(name=>lower.includes(name.toLocaleLowerCase()));
 if(matches.length)answer+='\\n\\n*COCO CATALOGUE CROSS-CHECK*\\nNames mentioned above that also exist in COCO’s creature index: '+matches.slice(0,12).join(', ')+'. This confirms catalogue entries, not the visual identity by itself.';
 saveTurn(historyKey,'[Image follow-up] '+prompt,answer);
 return {answer,provider:'Gemini Vision'};
}
