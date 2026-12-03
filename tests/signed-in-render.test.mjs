import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {initialState} from '../lib/seed.mjs';

test('successful login renders every dashboard view with HTML escaping',async()=>{
 const app={innerHTML:''},toast={textContent:'',className:''};
 const document={hidden:false,querySelector:q=>q==='#app'?app:q==='#toast'?toast:null,querySelectorAll:()=>[],body:{classList:{add(){},remove(){}}}};
 const sandbox={document,window:{addEventListener(){},scrollTo(){}},location:{},crypto:webcrypto,structuredClone,console,Date,Intl,setInterval(){},setTimeout,clearTimeout,fetch:async url=>({ok:true,status:200,json:async()=>url==='/api/auth'?{identity:{member:'sanath',name:'Sanath'}}:initialState()})};
 document.getElementById=()=>null;
 const context=vm.createContext(sandbox);
 vm.runInContext(readFileSync(new URL('../public/group-chat.js',import.meta.url),'utf8').replace('export function','function'),context);
 const source=readFileSync(new URL('../public/app.js',import.meta.url),'utf8').replace(/^\uFEFF?import .*;\r?\n/gm,'').replace(/^import .*;\r?\n/gm,'');
 vm.runInContext(source,context);
 await vm.runInContext('boot()',context);
 assert.match(app.innerHTML,/Project overview/);
 assert.doesNotMatch(app.innerHTML,/login-form/);
 for(const view of ['tasks','team','chat','updates','activity','settings']){
  vm.runInContext(`navigate('${view}')`,context);
  assert.ok(app.innerHTML.length>2000,view+' renders after authentication');
 }
 assert.equal(vm.runInContext(`esc('<img src=x> & "test"')`,context),'&lt;img src=x&gt; &amp; &quot;test&quot;');
});
