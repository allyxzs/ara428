'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
const DATA_FILE = path.join(DATA_DIR, 'events.json');
const PORT = Number(process.env.PORT || 4280);
const INGEST_TOKEN = process.env.ARA428_INGEST_TOKEN || '';
const NETWORKS = new Set(['instagram', 'tiktok', 'x']);
const KINDS = new Set(['follow', 'like']);
fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '[]');
let events = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
const clients = new Set();
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.webp':'image/webp', '.svg':'image/svg+xml', '.json':'application/json; charset=utf-8' };
function persist() { fs.writeFileSync(DATA_FILE, JSON.stringify(events.slice(0, 500), null, 2)); }
function broadcast(event) { const line = `data: ${JSON.stringify(event)}\n\n`; for (const res of clients) res.write(line); }
function json(res, code, value) { res.writeHead(code, { 'content-type':'application/json; charset=utf-8', 'cache-control':'no-store' }); res.end(JSON.stringify(value)); }
function safeEqual(a, b) { const aa=Buffer.from(a), bb=Buffer.from(b); return aa.length===bb.length && crypto.timingSafeEqual(aa,bb); }
function addEvent(input, demo=false) {
  const network=String(input.network||'').toLowerCase(); const kind=String(input.kind||'').toLowerCase();
  if (!NETWORKS.has(network) || !KINDS.has(kind)) throw new Error('Rede ou tipo de evento inválido.');
  const event={ id:crypto.randomUUID(), network, kind, actor:String(input.actor||'Alguém').slice(0,100), target:String(input.target||'sua conta').slice(0,100), text:String(input.text||'').slice(0,240), createdAt:new Date().toISOString(), demo };
  events.unshift(event); events=events.slice(0,500); persist(); broadcast(event); return event;
}
async function body(req) { let raw=''; for await (const chunk of req) { raw+=chunk; if(raw.length>100_000) throw new Error('Corpo muito grande.'); } return JSON.parse(raw||'{}'); }
const server=http.createServer(async (req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(req.method==='GET' && url.pathname==='/api/health') return json(res,200,{ok:true,service:'ARA 428',version:'0.1.0',ingestion:INGEST_TOKEN?'protected':'disabled'});
  if(req.method==='GET' && url.pathname==='/api/events') return json(res,200,{events:events.slice(0,100)});
  if(req.method==='GET' && url.pathname==='/api/stream') { res.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-cache','connection':'keep-alive','x-accel-buffering':'no'}); res.write(`data: ${JSON.stringify({type:'ready'})}\n\n`); clients.add(res); req.on('close',()=>clients.delete(res)); return; }
  if(req.method==='POST' && url.pathname==='/api/demo') { try { const data=await body(req); const choices=[['instagram','follow','@marina.lima'],['tiktok','like','@leo.cria'],['x','follow','@ana_dev'],['instagram','like','@bruno.jpg'],['tiktok','follow','@bia.art']]; const [network,kind,actor]=choices[Math.floor(Math.random()*choices.length)]; const event=addEvent({network,kind,actor,target:data.account||'sua conta'},true); return json(res,201,{event}); } catch(e) { return json(res,400,{error:e.message}); } }
  if(req.method==='POST' && url.pathname.startsWith('/api/events/')) {
    if(!INGEST_TOKEN) return json(res,503,{error:'Ingestão externa desativada. Configure ARA428_INGEST_TOKEN no servidor.'});
    const supplied=(req.headers.authorization||'').replace(/^Bearer\s+/i,''); if(!safeEqual(supplied,INGEST_TOKEN)) return json(res,401,{error:'Token inválido.'});
    const network=url.pathname.split('/').at(-1).toLowerCase(); try { const data=await body(req); const event=addEvent({...data,network: data.network||network},false); return json(res,201,{event}); } catch(e) { return json(res,400,{error:e.message}); }
  }
  if(req.method==='DELETE' && url.pathname==='/api/events') { events=[]; persist(); broadcast({type:'cleared'}); return json(res,200,{ok:true}); }
  let file=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1)); const target=path.resolve(PUBLIC,file); if(!target.startsWith(PUBLIC+path.sep) && target!==PUBLIC) return json(res,403,{error:'Forbidden'});
  fs.readFile(target,(err,data)=>{ if(err) return json(res,404,{error:'Not found'}); res.writeHead(200,{'content-type':mime[path.extname(target)]||'application/octet-stream','x-content-type-options':'nosniff'}); res.end(data); });
});
server.listen(PORT,()=>console.log(`ARA 428 ativo em http://localhost:${PORT}`));
