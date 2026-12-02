import {config,send,sameOrigin,parseBody,setSession,authRequest,membership,authorize,errorResponse} from '../lib/backend.mjs';
export default async function handler(req,res){try{
 if(req.method==='GET'){const {identity}=await authorize(req,res);return send(res,200,{identity});}
 if(req.method!=='POST')return send(res,405,{error:'Method not allowed'});
 if(!sameOrigin(req))return send(res,403,{error:'Origin mismatch'});
 const body=parseBody(req);
 if(body.action==='logout'){try{const {c,token}=await authorize(req,res);await fetch(c.url+'/auth/v1/logout',{method:'POST',headers:{apikey:c.anon,Authorization:'Bearer '+token},signal:AbortSignal.timeout(8000)});}catch{}setSession(res,null);return send(res,200,{ok:true});}
 const c=config();
 if(typeof body.email!=='string'||typeof body.password!=='string'||body.password.length>1024||!c.team.some(m=>m.email.toLowerCase()===body.email.trim().toLowerCase()))return send(res,401,{error:'Unable to sign in. Check your team email and password.'});
 const r=await authRequest(c,'token?grant_type=password',{email:body.email.trim(),password:body.password});
 if(!r.ok)return send(res,r.status===429?429:401,{error:r.status===429?'Too many attempts. Please wait before retrying.':'Unable to sign in. Check your team email and password.'});
 const tokens=await r.json();const identity=membership(c,tokens.user);setSession(res,tokens);return send(res,200,{identity});
 }catch(e){return errorResponse(res,e);}}
