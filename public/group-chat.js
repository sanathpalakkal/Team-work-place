// One team room. All writes and unread state belong to the authenticated server session.
export function createGroupChat({esc, member, members, user, page, navigate, avatar}) {
  let session=null, draft='', retry=null, sending=false, view='room', cursors=[null], rows=[], unread=0,
    more=false, loaded=false, error='', generation=0, sequence=0;
  const $=id=>document.getElementById(id);
  const active=()=>page()==='chat';
  const token=()=>session;
  async function request(method, body, query='') {
    const r=await fetch('/api/chat'+query,{method,credentials:'same-origin',cache:'no-store',
      ...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
    const data=await r.json();
    if(!r.ok) throw Error(data.error||'Could not reach group chat.');
    return data;
  }
  function reset() {
    generation++;sequence++;session=null;draft='';retry=null;sending=false;
    view='room';cursors=[null];rows=[];unread=0;more=false;loaded=false;error='';
  }
  function badge() {
    for(const id of ['room-badge','mention-alert']) {
      const el=$(id);if(!el)continue;
      el.hidden=!unread;el.textContent=id==='room-badge'?'@'+unread:'@ '+unread+' mention'+(unread===1?'':'s');
      el.setAttribute('aria-label',unread+' unread mentions');
    }
  }
  function bodyText(text) {
    const re=/(?<![\w@.+-])@([a-z][\w-]*)/gi;
    let out='',end=0;
    for(const match of text.matchAll(re)) {
      if(!member(match[1].toLowerCase()))continue;
      out+=esc(text.slice(end,match.index))+'<mark>'+esc(match[0])+'</mark>';end=match.index+match[0].length;
    }
    return out+esc(text.slice(end));
  }
  function draw(force=false) {
    badge();
    const feed=$('room-feed');if(!feed)return;
    const status=$('room-status');status.textContent=error||(!loaded?'Loading conversation…':'');
    $('room-older').hidden=!more;$('room-newer').hidden=cursors.length===1;
    $('room-tabs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(view===b.dataset.roomView)));
    const html=rows.map(m=>{
      const person=member(m.author), mine=m.author===session;
      const date=new Date(m.at);
      return '<article class="room-message'+(mine?' mine':'')+(m.unread?' tagged':'')+'">'+avatar(person,true)
        +'<div class="room-detail"><header><strong>'+esc(person.name)+'</strong>'+(mine?' <small>You</small>':'')+' <time datetime="'+esc(m.at)+'">'+esc(date.toLocaleString(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}))+'</time></header><p>'+bodyText(m.text)+'</p>'
        +(m.unread?'<button class="room-read" data-read="'+Number(m.id)+'">Mentioned you · Mark read</button>':'')+'</div></article>';
    }).join('')||(loaded?'<div class="room-empty"><strong>'+(view==='mentions'?'You’re caught up':'Start the conversation')+'</strong><p>'+(view==='mentions'?'Unread mentions addressed to you appear here.':'Post a message for the six members of KUTO.')+'</p></div>':'');
    if(feed._content!==html){
      const bottom=feed.scrollHeight-feed.clientHeight-feed.scrollTop<48, first=!feed._content;
      feed.innerHTML=html;feed._content=html;
      if(view==='room'&&(force||bottom||first))feed.scrollTop=feed.scrollHeight;
    }
  }
  async function refresh(force=false) {
    if(!session||document.hidden)return;
    const g=generation, n=++sequence, inRoom=active(), before=cursors.at(-1);
    try{
      const data=await request('GET',null,'?view='+(inRoom?view:'summary')+(inRoom&&before?'&before='+before:''));
      if(g!==generation||n!==sequence)return;
      unread=data.unread;error='';
      if(inRoom){rows=data.messages;more=data.more;loaded=true;}
      draw(force);
    }catch(e){if(g===generation&&n===sequence){error=e.message;draw();}}
  }
  function switchView(next) {
    view=next;cursors=[null];clearPage();
    if(!active())navigate('chat');else{draw();void refresh(true);}
  }
  function clearPage(){generation++;rows=[];loaded=false;more=false;error='';}
  function pageTo(older){
    if(older&&rows.length)cursors.push(rows[0].id);else if(!older&&cursors.length>1)cursors.pop();else return;
    clearPage();draw();void refresh(true);
  }
  function markup(){
    return '<section class="room-panel" aria-label="Team conversation"><header class="room-head"><div><span class="room-kicker">KUTO TEAM</span><h2>Team room</h2></div><span class="room-members">'+members().length+' members</span></header>'
      +'<div class="room-tools"><div id="room-tabs" class="room-tabs"><button data-room-view="room">Conversation</button><button data-room-view="mentions">My mentions</button></div><div class="room-pager"><button id="room-older" hidden>Older</button><button id="room-newer" hidden>Newer</button></div></div>'
      +'<div id="room-feed" class="room-feed" role="region" aria-label="Messages" tabindex="0"></div><div id="room-status" role="status"></div>'
      +'<form id="room-compose"><label for="room-input">Message the team</label><textarea id="room-input" maxlength="4000" rows="2" placeholder="Write a message, or use @ to mention a teammate."></textarea><div class="room-compose-tools"><select id="room-picker" aria-label="Mention a teammate"><option value="">@ Mention</option>'+members().filter(m=>m.id!==session).map(m=>'<option value="'+esc(m.id)+'">'+esc(m.name)+'</option>').join('')+'</select><button class="button primary" type="submit">Send message</button></div><small id="room-feedback" role="status"></small></form></section>';
  }
  function mount(){
    if(session!==user()){reset();session=user();}
    // Supersede an outstanding room request after navigation.
    generation++;
    const alert=$('mention-alert');if(alert)alert.onclick=()=>switchView('mentions');
    badge();
    const input=$('room-input');
    if(!input){void refresh();return;}
    input.value=draft;
    const form=$('room-compose'), send=form.querySelector('[type=submit]');
    send.disabled=sending||!draft.trim();
    input.oninput=()=>{draft=input.value;send.disabled=sending||!draft.trim();};
    $('room-tabs').onclick=e=>{const v=e.target.closest('[data-room-view]')?.dataset.roomView;if(v)switchView(v);};
    $('room-older').onclick=()=>pageTo(true);$('room-newer').onclick=()=>pageTo(false);
    $('room-feed').onclick=async e=>{
      const b=e.target.closest('[data-read]');if(!b)return;
      const owner=token();b.disabled=true;
      try{await request('POST',{action:'read',id:b.dataset.read});if(owner===token())await refresh();}
      catch(err){if(owner===token()){b.disabled=false;$('room-feedback')&&($('room-feedback').textContent=err.message);}}
    };
    $('room-picker').onchange=e=>{
      if(!e.target.value)return;
      const start=input.selectionStart,end=input.selectionEnd, prefix=start&&!/\s/.test(input.value[start-1])?' ':'';
      const tag=prefix+'@'+member(e.target.value).name+' ';
      if(input.value.length-(end-start)+tag.length<=4000)input.setRangeText(tag,start,end,'end');
      e.target.value='';input.focus();input.oninput();
    };
    input.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();if(!send.disabled)form.requestSubmit();}};
    form.onsubmit=async e=>{
      e.preventDefault();const text=input.value.trim();if(!text||sending)return;
      const owner=token(), submitted=input.value;
      if(!retry||retry.text!==text)retry={action:'send',text,clientId:crypto.randomUUID()};
      sending=true;send.disabled=true;$('room-feedback').textContent='';
      try{
        await request('POST',retry);
        if(owner!==token())return;
        if(draft===submitted){draft='';if($('room-input'))$('room-input').value='';}
        retry=null;switchViewAfterSend();
        if($('room-feedback'))$('room-feedback').textContent='Message sent.';
      }catch(err){if(owner===token()&&$('room-feedback'))$('room-feedback').textContent=err.message+' Your draft is saved in this tab.';}
      finally{if(owner===token()){sending=false;const current=$('room-compose');if(current)current.querySelector('[type=submit]').disabled=!draft.trim();}}
    };
    draw();void refresh(true);
  }
  function switchViewAfterSend(){view='room';cursors=[null];generation++;void refresh(true);}
  return {markup,mount,refresh,reset};
}
