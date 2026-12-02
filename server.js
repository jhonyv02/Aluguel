import 'dotenv/config';
import express from 'express';
import mysql from 'mysql2/promise';
import {randomUUID,randomBytes,createHash,createHmac,timingSafeEqual} from 'node:crypto';
import {existsSync} from 'node:fs';
import {mkdir,writeFile,rename,unlink} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildOrder,FILES} from './server/catalog.js';
const root=path.dirname(fileURLToPath(import.meta.url)),dist=path.join(root,'dist');
// Explicit references allow hosting platforms to discover configuration keys.
const env=Object.freeze({
 SITE_URL:process.env.SITE_URL,
 MP_MODE:process.env.MP_MODE,
 SALES_ENABLED:process.env.SALES_ENABLED,
 MERCADO_PAGO_ACCESS_TOKEN:process.env.MERCADO_PAGO_ACCESS_TOKEN,
 MERCADO_PAGO_WEBHOOK_SECRET:process.env.MERCADO_PAGO_WEBHOOK_SECRET,
 DB_HOST:process.env.DB_HOST,
 DB_PORT:process.env.DB_PORT,
 DB_NAME:process.env.DB_NAME,
 DB_USER:process.env.DB_USER,
 DB_PASSWORD:process.env.DB_PASSWORD,
 ADMIN_PASSWORD:process.env.ADMIN_PASSWORD,
 PORT:process.env.PORT,
 MATERIALS_DIR:process.env.MATERIALS_DIR
});
const materials=path.resolve(env.MATERIALS_DIR||path.join(root,'materiais-pagos'));
const live=env.MP_MODE==='production';
const requiredEnv=['MERCADO_PAGO_ACCESS_TOKEN','MERCADO_PAGO_WEBHOOK_SECRET','SITE_URL','DB_HOST','DB_USER','DB_PASSWORD','DB_NAME'];
const missingEnv=()=>requiredEnv.filter(k=>!String(env[k]||'').trim());
const configured=()=>['production','test'].includes(env.MP_MODE)&&missingEnv().length===0;
const missingMaterials=()=>Object.values(FILES).flat().filter(f=>!existsSync(path.join(materials,f)));
const materialReady=()=>missingMaterials().length===0;
const hash=s=>createHash('sha256').update(s).digest('hex');
const equal=(a,b)=>{const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&timingSafeEqual(x,y);};
const site=()=>{const u=new URL(env.SITE_URL);if(u.protocol!=='https:'||u.pathname!=='/'||u.search||u.hash)throw Error('SITE_URL deve ser origem HTTPS');return u.origin;};
let pool,init;
async function db(){
 if(!configured())throw Error('Configuração incompleta');
 if(!pool)pool=mysql.createPool({host:env.DB_HOST,port:Number(env.DB_PORT||3306),user:env.DB_USER,password:env.DB_PASSWORD,database:env.DB_NAME,connectionLimit:5,charset:'utf8mb4',connectTimeout:10000});
 if(!init)init=pool.query(`CREATE TABLE IF NOT EXISTS orders (id CHAR(36) PRIMARY KEY,access_hash CHAR(64) NOT NULL,items JSON NOT NULL,total_cents INT UNSIGNED NOT NULL,status VARCHAR(32) NOT NULL DEFAULT 'pending',preference_id VARCHAR(150),payment_id VARCHAR(80) UNIQUE,payer_email VARCHAR(254),created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`).catch(e=>{init=null;throw e;});await init;return pool;
}
async function mp(url,options={}){const response=await fetch('https://api.mercadopago.com'+url,{...options,headers:{Authorization:'Bearer '+env.MERCADO_PAGO_ACCESS_TOKEN,'Content-Type':'application/json',...options.headers},signal:AbortSignal.timeout(15000)});if(!response.ok){console.error('Mercado Pago HTTP',response.status);throw Error('Mercado Pago indisponível');}return response.json();}
// Resolve the seller identity from the authenticated account, never from a customer request.
let collectorPromise;
async function collectorId(){
 if(!collectorPromise)collectorPromise=(async()=>{
  const response=await fetch('https://api.mercadolibre.com/users/me',{headers:{Authorization:'Bearer '+env.MERCADO_PAGO_ACCESS_TOKEN},signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('Não foi possível validar a conta Mercado Pago (HTTP '+response.status+')');
  const account=await response.json(),id=String(account.id??'');
  if(!/^\d+$/.test(id))throw Error('ID da conta Mercado Pago inválido');
  return id;
 })().catch(e=>{collectorPromise=undefined;throw e;});
 return collectorPromise;
}
const app=express();app.disable('x-powered-by');app.use(express.json({limit:'16kb'}));
app.use((req,res,next)=>{res.set('X-Content-Type-Options','nosniff');res.set('Referrer-Policy','no-referrer');next();});
app.use(['/api','/pedido','/admin'],(req,res,next)=>{res.set('Cache-Control','no-store');next();});
const validId=id=>/^[a-f0-9-]{36}$/.test(id),parseItems=v=>typeof v==='string'?JSON.parse(v):v;
const money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function page(title,body){return '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+escape(title)+'</title><style>body{font:16px system-ui;background:#073b36;color:#fff;margin:0;padding:24px}main{max-width:720px;margin:30px auto;background:#092e2a;padding:24px;border-radius:16px}a{color:#ffdd87}li{margin:12px 0}table{width:100%;border-collapse:collapse}td,th{padding:8px;text-align:left;border-bottom:1px solid #35625d}</style><main><h1>'+escape(title)+'</h1>'+body+'</main></html>';}
app.get('/api/health',async(req,res)=>{
 const configReady=configured(),salesEnabled=env.SALES_ENABLED==='true',materialsReady=materialReady();
 const checks={configuration:configReady,database:false,mercadoPago:false,materials:materialsReady,salesEnabled};
 if(configReady){
  try{site();}catch{checks.configuration=false;}
  if(checks.configuration){
   const results=await Promise.allSettled([db(),collectorId()]);
   checks.database=results[0].status==='fulfilled';checks.mercadoPago=results[1].status==='fulfilled';
   if(!checks.database)console.error('Diagnóstico MySQL:',results[0].reason?.code||'erro de conexão');
   if(!checks.mercadoPago)console.error('Diagnóstico Mercado Pago: conta não validada');
  }
 }
 const checkoutReady=Object.values(checks).every(Boolean);
 res.json({ok:true,checkoutReady,mode:['production','test'].includes(env.MP_MODE)?env.MP_MODE:'not-configured',accountVerified:checks.mercadoPago,checks});
});
let attempts=0,windowStart=Date.now();
app.post('/api/checkout',async(req,res)=>{try{
 if(!configured()||env.SALES_ENABLED!=='true'||!materialReady()){
 console.warn('Checkout indisponível:',JSON.stringify({missingEnv:missingEnv(),validMode:['production','test'].includes(env.MP_MODE),salesEnabled:env.SALES_ENABLED==='true',missingMaterials:missingMaterials()}));
 return res.status(503).json({error:'O pagamento está temporariamente indisponível. Nenhuma cobrança foi criada.',code:'CHECKOUT_NOT_READY'});
 }
 if(req.get('origin')!==site()||!req.is('application/json'))return res.status(403).json({error:'Origem inválida'});
 if(Date.now()-windowStart>60000){attempts=0;windowStart=Date.now();}if(++attempts>120)return res.status(429).json({error:'Tente novamente em instantes'});
 let order;try{order=buildOrder(req.body?.bumpIds??[]);}catch{return res.status(400).json({error:'Adicionais inválidos'});}
 await collectorId();
 const id=randomUUID(),secret=randomBytes(32).toString('hex'),sql=await db();
 await sql.execute('INSERT INTO orders (id,access_hash,items,total_cents) VALUES (?,?,?,?)',[id,hash(secret),JSON.stringify(order.items),order.total]);
 const returnUrl=site()+'/pedido/'+id;
 const preference=await mp('/checkout/preferences',{method:'POST',body:JSON.stringify({items:order.items.map(x=>({id:x.id,title:x.title,quantity:1,currency_id:'BRL',unit_price:x.cents/100})),external_reference:id,notification_url:site()+'/api/mercadopago/webhook?source_news=webhooks',back_urls:{success:returnUrl,pending:returnUrl,failure:returnUrl},auto_return:'approved'})});
 const url=new URL(live?preference.init_point:preference.sandbox_init_point);if(url.protocol!=='https:'||!/(^|\.)mercadopago\.com(\.br)?$/.test(url.hostname))throw Error('URL inválida');
 await sql.execute('UPDATE orders SET preference_id=? WHERE id=?',[String(preference.id),id]);res.cookie('order_access',secret,{httpOnly:true,secure:true,sameSite:'lax',path:'/pedido/'+id,maxAge:365*24*60*60*1000});res.json({checkoutUrl:url.href});
 }catch(e){console.error('Checkout:',e.message);res.status(502).json({error:'Não foi possível criar o pagamento'});}});
function verifyWebhook(req){const id=String(req.query['data.id']??'').toLowerCase(),rid=req.get('x-request-id')||'';const parts=Object.fromEntries((req.get('x-signature')||'').split(',').map(x=>x.trim().split('=')));if(!/^\d+$/.test(id)||!rid||!/^\d+$/.test(parts.ts||'')||!/^[a-f0-9]{64}$/i.test(parts.v1||''))return null;const sig=createHmac('sha256',env.MERCADO_PAGO_WEBHOOK_SECRET).update('id:'+id+';request-id:'+rid+';ts:'+parts.ts+';').digest('hex');return equal(sig,parts.v1.toLowerCase())?id:null;}
async function syncPayment(paymentId,expectedOrder){
 const payment=await mp('/v1/payments/'+encodeURIComponent(paymentId)),id=String(payment.external_reference||'');
 if(!validId(id)||(expectedOrder&&id!==expectedOrder)||String(payment.collector_id)!==await collectorId()||payment.currency_id!=='BRL'||payment.live_mode!==live)return false;
 const sql=await db(),conn=await sql.getConnection();try{await conn.beginTransaction();const [[order]]=await conn.execute('SELECT * FROM orders WHERE id=? FOR UPDATE',[id]);if(!order||Math.round(Number(payment.transaction_amount)*100)!==order.total_cents){await conn.rollback();return false;}
 const pid=String(payment.id),refund=Number(payment.transaction_amount_refunded||0)>0||['refunded','charged_back','cancelled'].includes(payment.status);
 if(order.payment_id&&order.payment_id!==pid){await conn.rollback();return false;}
 if(payment.status==='approved'&&!refund){if(!['refunded','charged_back','cancelled'].includes(order.status))await conn.execute('UPDATE orders SET status=?,payment_id=?,payer_email=? WHERE id=?',['approved',pid,String(payment.payer?.email||'').slice(0,254)||null,id]);}
 else if(refund&&order.payment_id===pid)await conn.execute('UPDATE orders SET status=? WHERE id=?',[payment.status==='charged_back'?'charged_back':payment.status==='cancelled'?'cancelled':'refunded',id]);
 await conn.commit();return true;}catch(e){await conn.rollback();throw e;}finally{conn.release();}}
app.post('/api/mercadopago/webhook',async(req,res)=>{if(!configured())return res.sendStatus(503);const id=verifyWebhook(req);if(!id)return res.sendStatus(401);if(req.body?.type!=='payment'&&req.query.type!=='payment')return res.sendStatus(200);try{await syncPayment(id);res.sendStatus(200);}catch(e){console.error('Webhook:',e.message);res.sendStatus(503);}});
async function authorizedOrder(req){if(!validId(req.params.id))return null;const token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('order_access='))?.slice(13);if(!token||!/^[a-f0-9]{64}$/.test(token))return null;const sql=await db(),[[order]]=await sql.execute('SELECT * FROM orders WHERE id=?',[req.params.id]);return order&&equal(hash(token),order.access_hash)?order:null;}
app.get('/pedido/:id',async(req,res)=>{try{let order=await authorizedOrder(req);if(!order)return res.status(403).send(page('Acesso ao pedido','<p>Abra o pedido no mesmo navegador usado na compra. Se precisar de ajuda, procure o suporte do vendedor.</p>'));const pid=String(req.query.payment_id||'');if(/^\d+$/.test(pid)){try{await syncPayment(pid,order.id);order=await authorizedOrder(req);}catch{}}const id=encodeURIComponent(order.id);if(order.status!=='approved')return res.send(page('Pagamento ainda não liberado','<p>Status: '+escape(order.status)+'</p><p>Aguarde a confirmação do Mercado Pago.</p><a href="/pedido/'+id+'">Atualizar situação</a>'));const links=parseItems(order.items).flatMap(x=>(FILES[x.id]||[]).map((f,i)=>'<li><a href="/pedido/'+id+'/material/'+encodeURIComponent(x.id)+'/'+i+'">'+escape(f)+'</a></li>')).join('');res.send(page('Pagamento confirmado!','<p>Seu acesso foi liberado. Guarde esta página e use o mesmo navegador.</p><ul>'+links+'</ul><p>Total: '+escape(money(order.total_cents))+'</p>'));}catch(e){console.error('Pedido:',e.message);res.status(503).send(page('Tente novamente','<p>Não foi possível consultar o pedido.</p>'));}});
app.get('/pedido/:id/material/:item/:index',async(req,res)=>{try{const order=await authorizedOrder(req);if(!order||order.status!=='approved')return res.sendStatus(403);const item=req.params.item;if(!parseItems(order.items).some(x=>x.id===item)||!/^\d+$/.test(req.params.index))return res.sendStatus(404);const f=FILES[item]?.[Number(req.params.index)];if(!f||!existsSync(path.join(materials,f)))return res.sendStatus(404);res.download(path.join(materials,f),f);}catch{res.sendStatus(503);}});
function adminAuth(req,res,next){const pass=env.ADMIN_PASSWORD||'';if(pass.length<24)return res.sendStatus(404);const header=req.get('authorization')||'';let credentials='';try{if(header.startsWith('Basic '))credentials=Buffer.from(header.slice(6),'base64').toString('utf8');}catch{}if(!equal(credentials,'admin:'+pass)){res.set('WWW-Authenticate','Basic realm="Pedidos"');return res.sendStatus(401);}next();}
app.get('/admin/materiais',adminAuth,(req,res)=>{
 const list=Object.values(FILES).flat().map(f=>'<li>'+escape(f)+' — '+(existsSync(path.join(materials,f))?'Disponível':'Faltando')+'</li>').join('');
 res.send(page('Materiais para entrega','<p>Extraia o ZIP dos materiais, selecione os arquivos e envie. Os arquivos não ficam no site público.</p><ul>'+list+'</ul><input id="files" type="file" multiple><button id="upload" type="button">Enviar arquivos</button><pre id="result" style="white-space:pre-wrap"></pre><p><a href="/admin/materiais">Atualizar lista</a> · <a href="/admin">Pedidos</a></p><script>document.getElementById("upload").onclick=async function(){const b=this,o=document.getElementById("result"),files=document.getElementById("files").files;b.disabled=true;o.textContent="";try{for(const f of files){const r=await fetch("/admin/materiais/"+encodeURIComponent(f.name),{method:"PUT",headers:{"Content-Type":"application/octet-stream"},body:f});o.textContent+=f.name+": "+(r.ok?"enviado":"erro HTTP "+r.status)+"\\n";}}catch(e){o.textContent+="Falha no envio."; }finally{b.disabled=false;}};</script>'));
});
app.put('/admin/materiais/:filename',adminAuth,express.raw({type:'application/octet-stream',limit:'15mb'}),async(req,res)=>{
 if(req.get('origin')!==site())return res.sendStatus(403);
 const name=req.params.filename,allowed=Object.values(FILES).flat();
 if(!allowed.includes(name)||!Buffer.isBuffer(req.body)||req.body.length===0)return res.sendStatus(400);
 if(name.endsWith('.pdf')&&req.body.subarray(0,5).toString()!=='%PDF-')return res.sendStatus(400);
 let tmp;
 try{await mkdir(materials,{recursive:true});tmp=path.join(materials,'.upload-'+randomUUID());await writeFile(tmp,req.body,{flag:'wx',mode:0o600});await rename(tmp,path.join(materials,name));return res.sendStatus(200);}
 catch(e){if(tmp)await unlink(tmp).catch(()=>{});console.error('Envio de material:',e.code||'erro');return res.sendStatus(503);}
});
app.get('/admin',adminAuth,async(req,res)=>{try{const sql=await db(),[rows]=await sql.query('SELECT id,status,total_cents,payment_id,created_at FROM orders ORDER BY created_at DESC LIMIT 100');res.send(page('Últimos 100 pedidos','<p><a href="/admin/materiais">Gerenciar materiais para entrega</a></p><div style="overflow:auto"><table><tr><th>Pedido</th><th>Status</th><th>Total</th><th>Pagamento</th><th>Data</th></tr>'+rows.map(r=>'<tr>'+[r.id,r.status,money(r.total_cents),r.payment_id,r.created_at].map(x=>'<td>'+escape(x)+'</td>').join('')+'</tr>').join('')+'</table></div>'));}catch{res.sendStatus(503);}});
app.use('/api',(req,res)=>res.sendStatus(404));app.use(express.static(dist,{index:'index.html'}));app.get('/',(req,res)=>{if(!existsSync(path.join(dist,'index.html')))return res.status(503).send('Execute npm run build antes de iniciar.');res.sendFile(path.join(dist,'index.html'));});app.use((err,req,res,next)=>{console.error('HTTP:',err.message);if(!res.headersSent)res.status(400).json({error:'Requisição inválida'});});app.listen(Number(env.PORT||3000),'0.0.0.0',()=>console.log('Servidor Aluguel por Temporada Ágil iniciado.'));
