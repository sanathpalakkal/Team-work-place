import {integrateChat} from './lib/integrate-chat.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
let js=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const start=js.indexOf('const offline=');
const end=js.indexOf('const esc =');
js=js.slice(0,start)+`const offline=false;
let identity=null;
async function api(method='GET',body){
 const r=await fetch('/api/state',{method,credentials:'same-origin',headers:method==='PUT'?{'Content-Type':'application/json'}:{},...(body?{body:JSON.stringify(body)}:{})});
 return {ok:r.ok,status:r.status,data:await r.json()};
}
`+js.slice(end);
js=js.replace('!data.reviewer||','').replace('Done requires a reviewer, completed criteria','Done requires completed criteria').replace('Done needs a reviewer, evidence','Done needs evidence').replace('<label>Reviewer<select','<label>Reviewer (optional)<select').replace('Local workspace<small>Saved on this computer</small>','Shared workspace<small>Private team access</small>')
 .replace('<span></span>Saved locally','<span></span>Shared database')
 .replace('<span class="header-avatar">SP</span>', '<button class="text-button" data-action="logout">Sign out</button><span class="header-avatar" title="'+ '${esc(identity.name)}' +'">'+'${esc(identity.name.slice(0,2).toUpperCase())}'+'</span>')
 .replace('Local edition ·','Team edition ·')
 .replace("function action(a){", "function action(a){if(a==='logout'){logout();return;}")
 .replace("const data=Object.fromEntries(new FormData(e.target));if(![data.completed", "const data=Object.fromEntries(new FormData(e.target));data.member=identity.member;if(![data.completed")
 .replace('const {comment,commentAuthor,...fields}=data;', 'const {comment,commentAuthor=identity.member,...fields}=data;')
 .replace('Object.assign(s,data,{version});', 'Object.assign(s,data,{version});s.restore=true;')
 .replace('Selected names label updates; they are not separate signed-in accounts.','Updates are posted under your signed-in account.')
 .replace('Your records are saved in a SQLite database on this computer. Refreshing the page will preserve them.','Your team shares one Supabase database. Updates are visible to all approved team accounts.')
 .replace('This version does not have individual accounts or remote team access. Hosting and access setup are needed before teammates can use it from their own computers.','Team sign-in is required. Sanath manages workspace details and task deletion. All six members can manage tasks and post their own updates.')
 .replace('Local workspace</h2>','Shared workspace</h2>');
// Remove the local-only bootstrap and replace it with the authenticated entry point.
js=js.slice(0,js.lastIndexOf('reload().catch(e=>'))+`
async function boot(){
 try {const r=await fetch('/api/auth',{credentials:'same-origin'});const data=await r.json();if(!r.ok){showLogin(r.status===401?'':data.error);return;}identity=data.identity;await reload();}
 catch{showLogin('Could not connect to the workspace. Please retry.');}
}
function showLogin(error=''){
 document.querySelector('#app').innerHTML='<main class="login-page"><section class="login-card"><div class="login-brand">kuto<span>.</span></div><div class="eyebrow">TEAM WORKSPACE</div><h1>Good work starts together.</h1><p>Sign in with your approved KUTO team account.</p><form id="login-form"><label>Email<input name="email" type="email" autocomplete="username" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required maxlength="1024"></label><p id="login-error" role="alert"></p><button class="button primary" type="submit">Sign in</button></form><small>Sanath · Nandana · Jishnu · Aswin · Nihal · Sreethu</small></section></main>';
 document.querySelector('#login-error').textContent=error;
 document.querySelector('#login-form').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;try{const data=Object.fromEntries(new FormData(e.target));const r=await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const result=await r.json();if(!r.ok)throw Error(result.error);identity=result.identity;await reload();}catch(err){document.querySelector('#login-error').textContent=err.message;}finally{b.disabled=false;}};
}
async function logout(){try{const r=await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'logout'})});if(!r.ok)throw Error();identity=null;state=null;closeModal();showLogin();}catch{toast('Could not sign out. Please retry.',true);}}
const renderBase=render;
render=function(){renderBase();const author=document.querySelector('#update-form [name=member]');if(author){author.value=identity.member;author.disabled=true;}if(identity.member!=='sanath'){document.querySelector('#settings-form')?.querySelectorAll('input,textarea,button').forEach(e=>e.disabled=true);document.querySelector('#restore')?.setAttribute('disabled','');}};
const openTaskBase=openTask;
openTask=function(...args){openTaskBase(...args);const a=document.querySelector('[name=commentAuthor]');if(a){a.value=identity.member;a.disabled=true;}if(identity.member!=='sanath')document.querySelector('#delete-task')?.remove();};
setInterval(async()=>{if(!identity||busy||document.hidden||document.querySelector('#task-dialog')||['updates','settings'].includes(page))return;try{const r=await api();if(r.ok&&r.data.version!==state.version){state=r.data;render();}}catch{}},20000);
boot();
`;
js=js.replace('!data.evidence.trim()||','').replace('!data.checklist.length||','').replace('<label>Review evidence<textarea','<label>Review evidence (optional)<textarea').replace('PR link, test results or reviewer sign-off. Required to mark Done.','Optional: PR link, test results or completion notes.').replace('Done requires completed criteria, review evidence and no active blocker.','Reviewer and evidence are optional. Complete any checklist items and clear blockers to mark Done.').replace('Done needs evidence, completed acceptance criteria and no blocker.','Complete the checklist items and clear blockers before marking Done.').replaceAll('Add review evidence before saving as done.','Complete checklist items and clear blockers before saving as Done.');
js=js.replaceAll("if(s==='Done'){openTask(id);", "if(s==='Done'&&(state.tasks.find(t=>t.id===id).blocked||state.tasks.find(t=>t.id===id).checklist.some(c=>!c.done))){openTask(id);");
const checklistStart=js.indexOf('<div class="checklist-heading">');
const checklistEnd=js.indexOf('<label>Review evidence',checklistStart);
if(checklistStart<0||checklistEnd<0)throw Error('Checklist section not found');
const checklist=js.slice(checklistStart,checklistEnd).replace('<label>Acceptance criteria</label>','<label>Work checklist (optional)</label>');
js=js.slice(0,checklistStart)+js.slice(checklistEnd);
js=js.replace('<div class="form-grid">','<section class="work-checklist" aria-label="Work checklist">'+checklist+'<p class="form-hint">Break the task into smaller steps. Add items now and tick them off as you work.</p></section><div class="form-grid">')
 .replace('aria-label="Criterion complete"','aria-label="Checklist item complete"')
 .replace('aria-label="Acceptance criterion" placeholder="A specific, testable result"','aria-label="Checklist item" placeholder="Add a work step, e.g. check mobile navigation"')
 .replace('aria-label="Remove criterion"','aria-label="Remove checklist item"');
writeFileSync(new URL('./public/app.js',import.meta.url),integrateChat(js.replace(/^\uFEFF/,'').replaceAll('\r\n','\n')));
const css=readFileSync(new URL('../public/styles.css',import.meta.url),'utf8')+'\n.work-checklist{padding:16px;border:1px solid var(--line);border-radius:9px;background:#fafcf9}.work-checklist .checklist-heading{margin-bottom:12px}.work-checklist #checklist:empty{margin:0}.work-checklist .form-hint{margin-top:8px}\n';
writeFileSync(new URL('./public/styles.css',import.meta.url),css+`\n.login-page{min-height:100vh;display:grid;place-items:center;padding:25px;background:#eaf1e8}.login-card{background:white;border:1px solid #dce7d8;border-radius:18px;width:460px;max-width:100%;padding:42px;box-shadow:0 20px 70px #1e4e2910}.login-brand{font-weight:750;letter-spacing:-3px;font-size:50px;color:#174f3b;margin-bottom:25px}.login-brand span{color:#9bbb6d}.login-card h1{font-size:27px;margin-top:18px}.login-card p{font-size:14px;line-height:1.8;color:#829278}.login-card form{display:flex;flex-direction:column;gap:19px;margin:28px 0}.login-card small{font-size:11px;line-height:2;color:#97a58f}.login-card #login-error{color:#ac5545;margin:0}.login-card .button{width:100%}\n`);
console.log('Prepared authenticated shared frontend.');


