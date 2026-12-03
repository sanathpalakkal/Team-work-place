import { authorize, errorResponse, parseBody, sameOrigin, send } from '../lib/backend.mjs';

const fail = (status, message) => Object.assign(new Error(message), {status});
const positiveId = value => /^\d{1,15}$/.test(String(value)) && Number(value) > 0;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function recipients(body, team, author) {
  const names = new Set(team.map(m => m.member));
  return [...new Set([...body.matchAll(/(?<![\w@.+-])@([a-z][\w-]*)/gi)]
    .map(m => m[1].toLowerCase()).filter(id => names.has(id) && id !== author))];
}
async function rest(c, path, method='GET', body, prefer) {
  const headers = {apikey:c.key, Authorization:'Bearer '+c.key, 'Content-Type':'application/json'};
  if (prefer) headers.Prefer = prefer;
  const r = await fetch(c.url+'/rest/v1/'+path, {method, headers, signal:AbortSignal.timeout(12000),
    ...(body ? {body:JSON.stringify(body)} : {})});
  if (!r.ok) throw fail(503, 'Group chat is unavailable. Check the connection and that supabase/group-chat.sql has been applied.');
  return r;
}
export default async function handler(req,res) {
  try {
    if (!['GET','POST'].includes(req.method)) return send(res,405,{error:'Method not allowed'});
    if (req.method==='POST' && !sameOrigin(req)) return send(res,403,{error:'Origin mismatch'});
    const {c,identity} = await authorize(req,res), me = identity.member;
    const table = 'kuto_chat_messages';
    if (req.method==='POST') {
      const data = parseBody(req);
      if (data.action==='read' && positiveId(data.id)) {
        await rest(c,'rpc/kuto_read_mention','POST',{message_id:Number(data.id),recipient:me});
      } else if (data.action==='send') {
        const body = typeof data.text==='string' ? data.text.trim() : '';
        if (!body || body.length>4000 || !uuid.test(data.clientId)) throw fail(400,'Enter a message of 1 to 4,000 characters and retry.');
        await rest(c,table+'?on_conflict=author,client_id','POST',{
          author:me, client_id:data.clientId, body, unread_for:recipients(body,c.team,me)
        },'resolution=ignore-duplicates,return=minimal');
      } else throw fail(400,'Unknown chat action or message.');
      return send(res,200,{ok:true});
    }
    const q = new URL(req.url || '/api/chat','https://workspace.invalid').searchParams;
    const view = q.get('view') || 'room', before = q.get('before');
    if (!['room','mentions','summary'].includes(view) || (before!==null && !positiveId(before))) throw fail(400,'Invalid chat view.');
    const filter = '&unread_for=cs.{'+me+'}';
    const countRequest = rest(c,table+'?select=id&limit=1'+filter,'GET',undefined,'count=exact');
    const rowsRequest = view==='summary' ? [] : rest(c,table+'?select=id,author,body,created_at,unread_for&order=id.desc&limit=41'
      +(view==='mentions'?filter:'')+(before?'&id=lt.'+before:'')).then(r=>r.json());
    const [countResponse,rows] = await Promise.all([countRequest,rowsRequest]);
    const total = Number(countResponse.headers.get('content-range')?.split('/').pop());
    if (!Number.isSafeInteger(total) || total<0) throw fail(503,'Mention count unavailable.');
    return send(res,200,{unread:total,more:rows.length>40,messages:rows.slice(0,40).reverse().map(row=>({
      id:row.id,author:row.author,text:row.body,at:row.created_at,unread:row.unread_for.includes(me)
    }))});
  } catch(e) { return errorResponse(res,e); }
}
