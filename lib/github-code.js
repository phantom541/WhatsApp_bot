// GitHub Contents API helpers used by the privileged WhatsApp !eval command.
// They let trusted Cocreator/Owner users read, rewrite, patch, replace and remove repository files directly.
const apiBase=repo=>'https://api.github.com/repos/'+repo+'/contents/';

export function githubSettings(env=process.env){
 const token=env.GITHUB_TOKEN||env.GH_TOKEN;
 if(!token)throw new Error('Set GITHUB_TOKEN or GH_TOKEN in the bot host environment to enable GitHub writes.');
 return {token,repo:env.GITHUB_REPOSITORY||'phantom541/WhatsApp_bot',branch:env.GITHUB_BRANCH||'main'};
}

export function safeRepoPath(file){
 let relative=String(file??'').replace(/\\/g,'/').replace(/^\/+/,'');
 if(!relative||relative.split('/').some(part=>part==='..'||part==='.')||relative.startsWith('.git/'))throw new Error('Invalid repository path.');
 return relative;
}

function headers(token,json=false){
 const result={Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};
 if(json)result['Content-Type']='application/json';
 return result;
}

async function githubRequest({file,method='GET',body,settings,allowMissing=false}){
 const {token,repo,branch}=settings||githubSettings();
 const relative=safeRepoPath(file);
 const encoded=relative.split('/').map(encodeURIComponent).join('/');
 const url=apiBase(repo)+encoded+(method==='GET'?'?ref='+encodeURIComponent(branch):'');
 const response=await fetch(url,{method,headers:headers(token,body!==undefined),body:body===undefined?undefined:JSON.stringify(body)});
 if(method==='GET'&&response.status===404){
  if(allowMissing)return null;
  throw new Error('GitHub file not found: '+relative);
 }
 if(!response.ok)throw new Error('GitHub '+method+' failed ('+response.status+'): '+(await response.text()).slice(0,800));
 return {relative,repo,branch,result:await response.json()};
}

export async function githubReadFile(file,options={}){
 const response=await githubRequest({file,method:'GET',settings:options.settings,allowMissing:options.allowMissing});
 if(!response)return null;
 const data=response.result;
 return {file:response.relative,sha:data.sha,source:Buffer.from(String(data.content||'').replace(/\n/g,''),'base64').toString('utf8')};
}

function commitMessage(message,fallback){return String(message||fallback).slice(0,120);}

// Create a new file or rewrite an existing file with full content.
export async function githubWriteFile(file,content,message='Update file via COCO eval',options={}){
 const settings=options.settings||githubSettings();
 const existing=await githubReadFile(file,{settings,allowMissing:true});
 const body={message:commitMessage(message,'Update file via COCO eval'),content:Buffer.from(String(content??''),'utf8').toString('base64'),branch:settings.branch};
 if(existing?.sha)body.sha=existing.sha;
 const response=await githubRequest({file,method:'PUT',body,settings});
 return 'Committed to GitHub '+response.repo+'/'+response.relative+' on '+response.branch+' (commit '+response.result.commit.sha.slice(0,7)+').';
}

function applyReplacement(source,search,replacement,all,file){
 if(search instanceof RegExp){
  const flags=all||search.global?search.flags:(search.flags+'g');
  const regex=new RegExp(search.source,flags);
  if(!regex.test(source))throw new Error('Pattern not found in GitHub file '+file);
  return {updated:source.replace(regex,String(replacement)),count:1};
 }
 const needle=String(search);
 if(!needle)throw new Error('Patch search text cannot be empty.');
 const count=source.split(needle).length-1;
 if(!count)throw new Error('Patch search text not found in GitHub file '+file);
 if(!all&&count!==1)throw new Error('Patch text matches '+count+' locations. Pass all=true to replace every match.');
 return {updated:all?source.split(needle).join(String(replacement)):source.replace(needle,String(replacement)),count:all?count:1};
}

// Edit exact text or a RegExp inside a GitHub file and commit the result.
export async function githubEditFile(file,search,replacement,message='Edit source via COCO eval',all=false,options={}){
 const settings=options.settings||githubSettings();
 const existing=await githubReadFile(file,{settings});
 const {updated}=applyReplacement(existing.source,search,replacement,all,existing.file);
 const body={message:commitMessage(message,'Edit source via COCO eval'),content:Buffer.from(updated,'utf8').toString('base64'),branch:settings.branch,sha:existing.sha};
 const response=await githubRequest({file,method:'PUT',body,settings});
 return 'Edited GitHub '+response.relative+' ('+response.branch+', commit '+response.result.commit.sha.slice(0,7)+').';
}

// Replace the whole file by reusing the write helper (kept as a clear name for full rewrites).
export async function githubReplaceFile(file,content,message='Replace file via COCO eval',options={}){
 return githubWriteFile(file,content,message||'Replace file via COCO eval',options);
}

// Remove a file from the configured GitHub branch.
export async function githubDeleteFile(file,message='Delete file via COCO eval',options={}){
 const settings=options.settings||githubSettings();
 const existing=await githubReadFile(file,{settings});
 const body={message:commitMessage(message,'Delete file via COCO eval'),sha:existing.sha,branch:settings.branch};
 const response=await githubRequest({file,method:'DELETE',body,settings});
 return 'Deleted GitHub '+response.relative+' ('+response.branch+', commit '+response.result.commit.sha.slice(0,7)+').';
}

// Backwards-compatible alias used by older eval snippets.
export const githubPatchFile=(file,search,replacement,message='Patch source via COCO eval',all=false)=>githubEditFile(file,search,replacement,message,all);
