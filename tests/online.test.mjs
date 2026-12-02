import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import stateHandler from '../api/state.mjs';
import authHandler from '../api/auth.mjs';
import {initialState} from '../lib/seed.mjs';

function response(){return {code:200,headers:{},setHeader(k,v){this.headers[k]=v;},status(s){this.code=s;return this;},json(body){this.body=body;return this;}};}
function req(method,body,who='sanath'){return {method,body,headers:{host:'workspace.example',origin:'https://workspace.example',cookie:who?'__Host-kuto_access='+who:''}};}
test('online authentication, membership, permissions, persistence and concurrent saves',async t=>{
 const originalFetch=globalThis.fetch,previousEnv={...process.env};let stored;
 const ids=initialState().members.map(m=>m.id);
 process.env.SUPABASE_URL='https://kuto-test.example';process.env.SUPABASE_ANON_KEY='fixture-public';process.env.SUPABASE_SERVICE_ROLE_KEY='fixture-server-only';process.env.KUTO_TEAM_MEMBERS=JSON.stringify(ids.map(member=>({member,email:member+'@example.test'})));
 t.after(()=>{globalThis.fetch=originalFetch;for(const name of ['SUPABASE_URL','SUPABASE_ANON_KEY','SUPABASE_SERVICE_ROLE_KEY','KUTO_TEAM_MEMBERS']){if(previousEnv[name]===undefined)delete process.env[name];else process.env[name]=previousEnv[name];}});
 const user=id=>({id,email:id+'@example.test',email_confirmed_at:'2026-12-02T00:00:00Z'});
 globalThis.fetch=async(url,opts={})=>{
  const u=new URL(url);
  if(u.pathname==='/auth/v1/user'){const id=opts.headers.Authorization?.replace('Bearer ','');return Response.json(user(id),{status:200});}
  if(u.pathname==='/auth/v1/token'){const body=JSON.parse(opts.body);return Response.json({access_token:'test-access',refresh_token:'test-refresh',user:user(body.email.split('@')[0])});}
  assert.equal(u.pathname,'/rest/v1/kuto_team_workspace');assert.equal(opts.headers.apikey,'fixture-server-only');
  if(opts.method==='GET')return Response.json(stored?[stored]:[]);
  if(opts.method==='POST'){stored=JSON.parse(opts.body);return new Response(null,{status:201});}
  if(opts.method==='PATCH'){const body=JSON.parse(opts.body);if(Number(u.searchParams.get('version').slice(3))!==stored.version)return Response.json([]);stored={...stored,...body};return Response.json([stored]);}
  throw Error('Unexpected boundary call');
 };
 let r=response();await stateHandler(req('GET',null,''),r);assert.equal(r.code,401);
 r=response();await stateHandler(req('GET',null,'outsider'),r);assert.equal(r.code,403);
 r=response();await authHandler(req('POST',{email:'sanath@example.test',password:'fixture-password'}),r);assert.equal(r.code,200);assert.equal(r.body.identity.member,'sanath');assert.ok(r.headers['Set-Cookie'].every(c=>c.includes('HttpOnly; Secure; SameSite=Strict')));assert.ok(!JSON.stringify(r.body).includes('test-access'));
 r=response();await stateHandler(req('GET'),r);assert.equal(r.code,200);assert.equal(r.body.tasks.length,18);const first=structuredClone(r.body);
 const edit=structuredClone(first);edit.tasks[0].title='Edited by teammate';r=response();await stateHandler(req('PUT',edit,'nandana'),r);assert.equal(r.code,200);assert.equal(stored.document.tasks[0].title,'Edited by teammate');assert.equal(stored.document.version,2);
 r=response();await stateHandler(req('PUT',first),r);assert.equal(r.code,409);
 const spoof=structuredClone(stored.document);spoof.updates.unshift({id:'spoof',member:'sanath',completed:'not mine',next:'',blocker:'',at:new Date().toISOString()});r=response();await stateHandler(req('PUT',spoof,'nandana'),r);assert.equal(r.code,403);
 const del=structuredClone(stored.document);del.tasks.pop();r=response();await stateHandler(req('PUT',del,'nandana'),r);assert.equal(r.code,403);
 const origin=req('PUT',stored.document);origin.headers.origin='https://foreign.example';r=response();await stateHandler(origin,r);assert.equal(r.code,403);
 const complete=structuredClone(stored.document);complete.tasks[0].status='Done';r=response();await stateHandler(req('PUT',complete),r);assert.equal(r.code,400);
 complete.tasks[0].checklist=[];complete.tasks[0].reviewer='';complete.tasks[0].evidence='';r=response();await stateHandler(req('PUT',complete),r);assert.equal(r.code,200);assert.equal(stored.document.tasks[0].status,'Done');
});

test('client bundle is online-only and does not contain backend secrets or local seed fallbacks',()=>{
 const js=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 assert.ok(js.includes("fetch('/api/auth'"));assert.ok(js.includes("fetch('/api/state'"));
 for(const forbidden of ['SUPABASE_SERVICE_ROLE_KEY','localStorage.setItem','KUTO_INITIAL'])assert.ok(!js.includes(forbidden));
 assert.ok(js.includes('identity.member'));assert.ok(js.includes('s.restore=true'));
});
