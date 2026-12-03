import test from 'node:test';
import assert from 'node:assert/strict';
import chat,{recipients} from '../api/chat.mjs';
import {members} from '../lib/seed.mjs';
const team=members.map(({id})=>({member:id,email:id+'@example.test'}));

test('mentions recognise whole KUTO handles, exclude emails, repeats and self',()=>{
  assert.deepEqual(recipients('Hi @Nandana, @NANDANA and (@Jishnu). skip a@nihal.com, @aswin-extra @sanath @other',team,'sanath'),['nandana','jishnu']);
});

test('shared group chat, idempotent sends and member-specific unread messages',async t=>{
  const store=[], original=globalThis.fetch;
  const env={SUPABASE_URL:'https://fixture.invalid',SUPABASE_ANON_KEY:'anon',SUPABASE_SERVICE_ROLE_KEY:'server',KUTO_TEAM_MEMBERS:JSON.stringify(team)};
  const old=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]]));Object.assign(process.env,env);
  t.after(()=>{globalThis.fetch=original;for(const [k,v] of Object.entries(old))if(v===undefined)delete process.env[k];else process.env[k]=v;});
  globalThis.fetch=async(url,opts)=>{
    const u=new URL(url),q=u.searchParams;
    if(u.pathname.endsWith('/auth/v1/user')){
      const id=opts.headers.Authorization.slice(7);
      return Response.json({id,email:id+'@example.test',email_confirmed_at:'today'});
    }
    assert.equal(opts.headers.apikey,'server');
    const body=opts.body&&JSON.parse(opts.body);
    if(u.pathname.endsWith('/rpc/kuto_read_mention')){
      const m=store.find(m=>m.id===body.message_id);if(m)m.unread_for=m.unread_for.filter(id=>id!==body.recipient);
      return new Response(null,{status:204});
    }
    assert.equal(u.pathname,'/rest/v1/kuto_chat_messages');
    if(opts.method==='POST'){
      assert.equal(q.get('on_conflict'),'author,client_id');
      if(!store.some(m=>m.author===body.author&&m.client_id===body.client_id))store.push({...body,id:store.length+1,created_at:new Date().toISOString()});
      return new Response(null,{status:201});
    }
    const recipient=q.get('unread_for')?.slice(4,-1);
    const rows=store.filter(m=>(!recipient||m.unread_for.includes(recipient))&&(!q.has('id')||m.id<Number(q.get('id').slice(3)))).reverse();
    return Response.json(rows.slice(0,Number(q.get('limit'))),{headers:{'Content-Range':'*/'+rows.length}});
  };
  async function call(who,body,query='',origin='https://kuto.test'){
    const res={setHeader(){},status(n){this.code=n;return this;},json(v){this.data=v;}};
    await chat({url:'/api/chat'+query,method:body?'POST':'GET',body,headers:{host:'kuto.test',origin,cookie:who?'__Host-kuto_access='+who:''}},res);
    return res;
  }
  const msg={action:'send',text:'Thanks @Jishnu and @Nandana',clientId:crypto.randomUUID(),author:'aswin',unread_for:['nihal']};
  assert.equal((await call('',null)).code,401);assert.equal((await call('other',msg)).code,403);
  assert.equal((await call('sanath',msg,'','https://other.test')).code,403);
  assert.equal((await call('sanath',{...msg,text:'  '})).code,400);
  await Promise.all([call('sanath',msg),call('nihal',{...msg,text:'Second update'})]);
  await call('sanath',msg);assert.equal(store.length,2);
  const timeline=(await call('aswin',null)).data;
  assert.deepEqual(timeline.messages.map(m=>m.author).sort(),['nihal','sanath']);
  const tagged=(await call('jishnu',null,'?view=mentions')).data;
  assert.equal(tagged.unread,1);assert.equal(tagged.messages[0].unread,true);assert.equal(tagged.messages[0].text,msg.text);
  assert.equal((await call('nihal',null,'?view=summary')).data.unread,0);
  await call('jishnu',{action:'read',id:tagged.messages[0].id,recipient:'nandana'});
  assert.equal((await call('jishnu',null,'?view=summary')).data.unread,0);
  assert.equal((await call('nandana',null,'?view=summary')).data.unread,1);
  for(let i=0;i<40;i++)await call('sanath',{...msg,clientId:crypto.randomUUID(),text:'Update '+i});
  const latest=(await call('sanath',null)).data;assert.equal(latest.more,true);assert.equal(latest.messages.length,40);
  const older=(await call('sanath',null,'?before='+latest.messages[0].id)).data;
  assert.equal(older.more,false);assert.equal(older.messages.length,2);
});
