import {authorize,send,sameOrigin,parseBody,db,readState,errorResponse} from '../lib/backend.mjs';
import {validState,validCompletion} from '../lib/validation.mjs';
export default async function handler(req,res){try{
 if(!['GET','PUT'].includes(req.method))return send(res,405,{error:'Method not allowed'});
 if(req.method==='PUT'&&!sameOrigin(req))return send(res,403,{error:'Origin mismatch'});
 const {c,identity}=await authorize(req,res);
 const previous=await readState(c);
 if(req.method==='GET')return send(res,200,previous);
 const s=parseBody(req);
 if(!validState(s)||!validCompletion(s))return send(res,400,{error:'Check task fields, complete checklist items and clear blockers.'});
 if(s.version!==previous.version)return send(res,409,{error:'A teammate changed the workspace. Your changes were not saved. Reload the task and try again.'});
 if(JSON.stringify(s.members)!==JSON.stringify(previous.members))return send(res,403,{error:'Team identities cannot be changed in a task update.'});
 if(identity.member!=='sanath'&&(JSON.stringify(s.workspace)!==JSON.stringify(previous.workspace)||previous.tasks.some(t=>!s.tasks.some(n=>n.id===t.id))))return send(res,403,{error:'Only Sanath can change workspace settings, delete tasks or restore a complete backup.'});
 const oldUpdates=new Map(previous.updates.map(u=>[u.id,u]));
 const restoring=s.restore===true&&identity.member==='sanath';
 if(s.restore&&!restoring)return send(res,403,{error:'Only Sanath can restore a backup.'});
 if(!restoring&&(previous.updates.some(u=>!s.updates.some(n=>n.id===u.id))||s.updates.some(u=>oldUpdates.has(u.id)?JSON.stringify(u)!==JSON.stringify(oldUpdates.get(u.id)):u.member!==identity.member)))return send(res,403,{error:'Post updates using your own signed-in identity. Existing updates are retained.'});
 if(!restoring)for(const task of s.tasks){const old=previous.tasks.find(t=>t.id===task.id);if(old&&JSON.stringify(task.comments.slice(0,old.comments.length))!==JSON.stringify(old.comments))return send(res,403,{error:'Existing comments cannot be rewritten.'});if(task.comments.slice(old?.comments.length||0).some(c=>c.author!==identity.member))return send(res,403,{error:'Comments must use your signed-in identity.'});}
 delete s.restore;
 s.version=previous.version+1;
 s.activity=[{id:crypto.randomUUID(),at:new Date().toISOString(),text:identity.name+(restoring?' restored a workspace backup.':' saved workspace changes.')},...previous.activity].slice(0,500);
 const rows=await db(c,'PATCH','?id=eq.1&version=eq.'+previous.version,{version:s.version,document:s},'return=representation');
 if(!rows?.length)return send(res,409,{error:'A teammate saved first. Reload and try again.'});
 return send(res,200,s);
 }catch(e){return errorResponse(res,e);}}

