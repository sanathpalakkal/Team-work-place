import { initialState } from './seed.mjs';
export function config(){
 const url=process.env.SUPABASE_URL?.replace(/\/$/,'');
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 const anon=process.env.SUPABASE_ANON_KEY;
 let team;try{team=JSON.parse(process.env.KUTO_TEAM_MEMBERS||'null');}catch{}
 const ids=initialState().members.map(m=>m.id);
 if(!url?.startsWith('https://')||!key||!anon||!Array.isArray(team)||team.length!==6||new Set(team.map(m=>m.member)).size!==6||new Set(team.map(m=>m.email?.toLowerCase())).size!==6||team.some(m=>!ids.includes(m.member)||typeof m.email!=='string'||!/^\S+@\S+\.\S+$/.test(m.email)))throw Object.assign(Error('Workspace setup is incomplete. Ask Sanath to check the Vercel environment settings.'),{status:503});
 return {url,key,anon,team};
}
export function send(res,status,value){res.setHeader('Cache-Control','no-store');return res.status(status).json(value);}
export function sameOrigin(req){try{return new URL(req.headers.origin).host===req.headers.host;}catch{return false;}}
export function parseBody(req){const b=typeof req.body==='string'?JSON.parse(req.body):req.body;if(!b||JSON.stringify(b).length>4_000_000)throw Object.assign(Error('Invalid request body'),{status:400});return b;}
function cookies(req){return Object.fromEntries((req.headers.cookie||'').split(';').map(p=>{const i=p.indexOf('=');return i<0?['','']:[p.slice(0,i).trim(),p.slice(i+1)];}));}
export function setSession(res,tokens){res.setHeader('Set-Cookie',[
 `__Host-kuto_access=${tokens?.access_token||''}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${tokens?3600:0}`,
 `__Host-kuto_refresh=${tokens?.refresh_token||''}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${tokens?604800:0}`,
 ]);}
export async function authRequest(c,path,body,token){return fetch(c.url+'/auth/v1/'+path,{method:body?'POST':'GET',headers:{apikey:c.anon,...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(12000)});}
export function membership(c,user){const row=c.team.find(m=>m.email.toLowerCase()===user?.email?.toLowerCase());if(!row||!user.email_confirmed_at)throw Object.assign(Error('This account is not an approved, confirmed KUTO team account.'),{status:403});return {id:user.id,email:user.email,member:row.member,name:initialState().members.find(m=>m.id===row.member).name};}
export async function authorize(req,res){
 const c=config(),jar=cookies(req);let token=jar['__Host-kuto_access'];let r=token?await authRequest(c,'user',null,token):null;
 if((!r||r.status===401||r.status===403)&&jar['__Host-kuto_refresh']){
  const refresh=await authRequest(c,'token?grant_type=refresh_token',{refresh_token:jar['__Host-kuto_refresh']});
  if(refresh.ok){const tokens=await refresh.json();token=tokens.access_token;r=await authRequest(c,'user',null,token);if(r.ok)setSession(res,tokens);}
 }
 if(!r?.ok)throw Object.assign(Error('Please sign in to the KUTO team workspace.'),{status:401});
 const user=await r.json();return {c,identity:membership(c,user),token};
}
export async function db(c,method,query,body,prefer){const r=await fetch(c.url+'/rest/v1/kuto_team_workspace'+query,{method,headers:{apikey:c.key,Authorization:'Bearer '+c.key,'Content-Type':'application/json',...(prefer?{Prefer:prefer}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(12000)});if(!r.ok)throw Object.assign(Error('Shared database unavailable. Check that the setup SQL has been applied.'),{status:503});const text=await r.text();return text?JSON.parse(text):null;}
export async function readState(c){let rows=await db(c,'GET','?id=eq.1&select=version,document');if(!rows.length){const s=initialState();await db(c,'POST','?on_conflict=id',{id:1,version:s.version,document:s},'resolution=ignore-duplicates,return=minimal');rows=await db(c,'GET','?id=eq.1&select=version,document');}return rows[0].document;}
export function errorResponse(res,e){return send(res,e.status||500,{error:e.status?e.message:'The workspace request could not be completed. Please retry.'});}
