export function validState(s) {
 const short = (v,n=500) => typeof v === 'string' && v.length <= n;
 return s && Number.isSafeInteger(s.version) && s.workspace && short(s.workspace.name,80) && short(s.workspace.sprint,120) && short(s.workspace.goal,1000) && short(s.workspace.dailyNote,1000)
 && Array.isArray(s.members) && s.members.length === 6 && s.members.every(m => short(m.id,40) && short(m.name,80) && short(m.role,150) && /^#[a-f0-9]{6}$/i.test(m.color) && /^#[a-f0-9]{6}$/i.test(m.ink) && short(m.initials,4)) && new Set(s.members.map(m=>m.id)).size===6
 && Array.isArray(s.tasks) && s.tasks.length <= 2000 && new Set(s.tasks.map(t=>t.id)).size===s.tasks.length && s.tasks.every(t => short(t.id,80) && short(t.title,200) && t.title.trim() && s.members.some(m=>m.id===t.owner) && (!t.reviewer || s.members.some(m=>m.id===t.reviewer)) && ['Backlog','Ready','In Progress','Review','Done'].includes(t.status) && ['High','Medium','Low'].includes(t.priority) && short(t.area,80) && short(t.description,10000) && short(t.evidence,2000) && short(t.blocker,2000) && typeof t.blocked==='boolean' && (t.due==='' || /^\d{4}-\d{2}-\d{2}$/.test(t.due)) && Array.isArray(t.checklist) && t.checklist.length<=100 && t.checklist.every(c=>short(c.text,1000) && typeof c.done==='boolean') && Array.isArray(t.comments) && t.comments.length<=200 && t.comments.every(c=>short(c.text,5000) && short(c.author,40) && short(c.at,40)))
 && Array.isArray(s.updates) && s.updates.length<=2000 && s.updates.every(u=>short(u.id,80)&&s.members.some(m=>m.id===u.member)&&short(u.completed,5000)&&short(u.next,5000)&&short(u.blocker,5000)&&short(u.at,40))
 && Array.isArray(s.activity) && s.activity.length<=1000 && s.activity.every(a=>short(a.id,80)&&short(a.text,1000)&&short(a.at,40));
}

export function validCompletion(s) { return !s.tasks.some(t=>t.status==='Done'&&(!t.reviewer||!t.evidence.trim()||t.blocked||!t.checklist.length||t.checklist.some(c=>!c.done))); }
