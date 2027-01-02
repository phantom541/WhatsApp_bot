import test from 'node:test';
import assert from 'node:assert/strict';
import {aiStatus,askAi,resetAiHistory} from '../lib/ai.js';

test('AI status reports configured providers without exposing credentials',()=>{
 const old={GEMINI_API_KEY:process.env.GEMINI_API_KEY,GROQ_API_KEY:process.env.GROQ_API_KEY,TAVILY_API_KEY:process.env.TAVILY_API_KEY};
 try{
  process.env.GEMINI_API_KEY='gemini-test-secret';
  delete process.env.GROQ_API_KEY;
  process.env.TAVILY_API_KEY='tavily-test-secret';
  assert.deepEqual(aiStatus(),{gemini:true,groq:false,tavily:true,vision:true});
 }finally{
  for(const key of Object.keys(old)){if(old[key]===undefined)delete process.env[key];else process.env[key]=old[key];}
 }
});

test('AI gives a clear configuration error when no chat provider is configured',async()=>{
 const old={GEMINI_API_KEY:process.env.GEMINI_API_KEY,GROQ_API_KEY:process.env.GROQ_API_KEY};
 try{
  delete process.env.GEMINI_API_KEY;
  delete process.env.GROQ_API_KEY;
  await assert.rejects(()=>askAi({query:'Hello',historyKey:'test-chat'}),/GEMINI_API_KEY and\/or GROQ_API_KEY/);
 }finally{
  for(const key of Object.keys(old)){if(old[key]===undefined)delete process.env[key];else process.env[key]=old[key];}
  resetAiHistory('test-chat');
 }
});
