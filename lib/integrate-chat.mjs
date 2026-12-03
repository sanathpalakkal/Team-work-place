// Applied to the generated online app only; the offline tracker has no shared chat.
export function integrateChat(source) {
  function edit(from,to) {
    if(!source.includes(from))throw Error('Chat integration point missing: '+from);
    source=source.replace(from,to);
  }
  edit("const offline=false;", "const offline=false;\nconst groupChat=createGroupChat({esc:v=>esc(v),member:id=>member(id),members:()=>state.members,user:()=>identity?.member,page:()=>page,navigate:p=>navigate(p),avatar:(...args)=>avatar(...args)});");
  edit("['updates','chat','Daily updates']", "['chat','chat','Group chat'],['updates','chat','Daily updates']");
  edit("team:'Your team',updates:", "team:'Your team',chat:'Group chat',updates:");
  edit("${key==='tasks'?", "${key==='chat'?'<span class=\"nav-count\" id=\"room-badge\" hidden></span>':''}${key==='tasks'?");
  edit('<div class="topbar-right">','<div class="topbar-right"><button id="mention-alert" class="room-alert" hidden></button>');
  edit("page==='updates'?'What moved", "page==='chat'?'Share updates, ask questions and mention a teammate.':page==='updates'?'What moved");
  edit("page==='updates'?updatesView()", "page==='chat'?groupChat.markup():page==='updates'?updatesView()");
  edit("render=function(){renderBase();", "render=function(){renderBase();groupChat.mount();");
  edit("identity=null;state=null;closeModal();", "groupChat.reset();page='overview';identity=null;state=null;closeModal();");
  source=source.replaceAll("['updates','settings'].includes(page)","['updates','settings','chat'].includes(page)");
  edit('boot();\n', "setInterval(()=>{if(identity)void groupChat.refresh();},12000);\nwindow.addEventListener('focus',()=>{if(identity)void groupChat.refresh();});\nboot();\n");
  return "import { createGroupChat } from './group-chat.js';\n"+source;
}
