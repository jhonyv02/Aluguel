import 'dotenv/config';
import express from 'express';
import mysql from 'mysql2/promise';
import {randomUUID,randomBytes,createHash,createHmac,timingSafeEqual} from 'node:crypto';
import {existsSync} from 'node:fs';
import {installMembers} from './server/members.js';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildOrder,FILES} from './server/catalog.js';
import {paymentPayload} from './server/bricks.js';
const root=path.dirname(fileURLToPath(import.meta.url)),dist=path.join(root,'dist');
// Explicit references allow hosting platforms to discover configuration keys.
const env=Object.freeze({
 SITE_URL:process.env.SITE_URL,
 MP_MODE:process.env.MP_MODE,
 SALES_ENABLED:process.env.SALES_ENABLED,
 MERCADO_PAGO_ACCESS_TOKEN:process.env.MERCADO_PAGO_ACCESS_TOKEN,
 MERCADO_PAGO_PUBLIC_KEY:process.env.MERCADO_PAGO_PUBLIC_KEY,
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
const live=env.MP_MODE==='production';
const publicKey=String(env.MERCADO_PAGO_PUBLIC_KEY||'').trim();
const embeddedCheckout=/^(APP_USR|TEST)-[a-zA-Z0-9-]{20,120}$/.test(publicKey)&&publicKey.startsWith(live?'APP_USR-':'TEST-');
const requiredEnv=['MERCADO_PAGO_ACCESS_TOKEN','MERCADO_PAGO_WEBHOOK_SECRET','SITE_URL','DB_HOST','DB_USER','DB_PASSWORD','DB_NAME'];
const missingEnv=()=>requiredEnv.filter(k=>!String(env[k]||'').trim());
const dbEnv=['DB_HOST','DB_USER','DB_PASSWORD','DB_NAME'];
const dbConfigured=()=>dbEnv.every(k=>String(env[k]||'').trim())&&Number(env.DB_PORT||3306)>0&&Number(env.DB_PORT||3306)<=65535&&!/[:/]/.test(env.DB_HOST);
const configured=()=>['production','test'].includes(env.MP_MODE)&&missingEnv().length===0;
const missingMaterials=async()=>await members.missing();
const materialReady=async()=> (await missingMaterials()).length===0;
const hash=s=>createHash('sha256').update(s).digest('hex');
const equal=(a,b)=>{const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&timingSafeEqual(x,y);};
const site=()=>{const u=new URL(env.SITE_URL);if(u.protocol!=='https:'||u.pathname!=='/'||u.search||u.hash)throw Error('SITE_URL deve ser origem HTTPS');return u.origin;};
let pool,init;
async function db(){
 if(!dbConfigured())throw Object.assign(Error('Configuração MySQL incompleta ou endereço inválido'),{code:'DB_CONFIG'});
 if(!pool)pool=mysql.createPool({host:env.DB_HOST,port:Number(env.DB_PORT||3306),user:env.DB_USER,password:env.DB_PASSWORD,database:env.DB_NAME,connectionLimit:5,charset:'utf8mb4',connectTimeout:10000});
 if(!init)init=pool.query(`CREATE TABLE IF NOT EXISTS orders (id CHAR(36) PRIMARY KEY,access_hash CHAR(64) NOT NULL,items JSON NOT NULL,total_cents INT UNSIGNED NOT NULL,status VARCHAR(32) NOT NULL DEFAULT 'pending',preference_id VARCHAR(150),payment_id VARCHAR(80) UNIQUE,payer_email VARCHAR(254),created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`).catch(e=>{init=null;throw e;});await init;return pool;
}
async function mp(url,options={}){const response=await fetch('https://api.mercadopago.com'+url,{...options,headers:{Authorization:'Bearer '+env.MERCADO_PAGO_ACCESS_TOKEN,'Content-Type':'application/json',...options.headers},signal:AbortSignal.timeout(15000)});if(!response.ok){console.error('Mercado Pago HTTP',response.status);throw Object.assign(Error('Mercado Pago indisponível'),{httpStatus:response.status});}return response.json();}
// Resolve the seller identity from the authenticated account, never from a customer request.
let collectorPromise;
async function collectorId(){
 if(!collectorPromise)collectorPromise=(async()=>{
  const response=await fetch('https://api.mercadolibre.com/users/me',{headers:{Authorization:'Bearer '+env.MERCADO_PAGO_ACCESS_TOKEN},signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Object.assign(Error('Não foi possível validar a conta Mercado Pago'),{code:'MP_HTTP_'+response.status});
  const account=await response.json(),id=String(account.id??'');
  if(!/^\d+$/.test(id))throw Error('ID da conta Mercado Pago inválido');
  return id;
 })().catch(e=>{collectorPromise=undefined;throw e;});
 return collectorPromise;
}
const app=express();app.disable('x-powered-by');app.use(express.json({limit:'16kb'}));app.use(express.urlencoded({extended:false,limit:'8kb'}));
app.use((req,res,next)=>{res.set('X-Content-Type-Options','nosniff');res.set('Referrer-Policy','no-referrer');next();});
app.use(['/api','/pedido','/admin'],(req,res,next)=>{res.set('Cache-Control','no-store');next();});
const validId=id=>/^[a-f0-9-]{36}$/.test(id),parseItems=v=>typeof v==='string'?JSON.parse(v):v;
const money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function page(title,body){return '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+escape(title)+'</title><style>body{font:16px system-ui;background:#073b36;color:#fff;margin:0;padding:24px}main{max-width:720px;margin:30px auto;background:#092e2a;padding:24px;border-radius:16px}a{color:#ffdd87}li{margin:12px 0}table{width:100%;border-collapse:collapse}td,th{padding:8px;text-align:left;border-bottom:1px solid #35625d}</style><main><h1>'+escape(title)+'</h1>'+body+'</main></html>';}
const release='checkout-v4-bricks';
async function diagnose(){
 const checks={configuration:configured(),database:false,mercadoPago:false,materials:false,salesEnabled:env.SALES_ENABLED==='true'};
 const issues=[];const absent=missingEnv();if(absent.length)issues.push('Variáveis ausentes: '+absent.join(', '));
 if(!['production','test'].includes(env.MP_MODE))issues.push('MP_MODE deve ser production ou test.');
 try{site();}catch{checks.configuration=false;issues.push('SITE_URL inválida.');}
 if(!checks.salesEnabled)issues.push('SALES_ENABLED deve ser true para abrir o checkout.');
 let missing=[];
 await Promise.all([
  (async()=>{try{await db();checks.database=true;missing=await missingMaterials();checks.materials=missing.length===0;if(missing.length)issues.push('Materiais faltando: '+missing.join(', '));}catch(e){issues.push('MySQL/arquivos: '+String(e.code||'DB_ERROR').replace(/[^a-zA-Z0-9_-]/g,''));}})(),
  (async()=>{if(!String(env.MERCADO_PAGO_ACCESS_TOKEN||'').trim())return;try{await collectorId();checks.mercadoPago=true;}catch(e){issues.push('Mercado Pago: '+String(e.code||'MP_CONNECTION_ERROR').replace(/[^a-zA-Z0-9_-]/g,''));}})()
 ]);
 return {release,checks,issues,missing,checkoutReady:Object.values(checks).every(Boolean)};
}
app.get('/api/health',async(req,res)=>{const d=await diagnose();res.json({ok:true,release,checkoutReady:d.checkoutReady,embeddedCheckout,mode:['production','test'].includes(env.MP_MODE)?env.MP_MODE:'not-configured',checks:d.checks});});
app.get('/admin/diagnostico',adminAuth,async(req,res)=>{const d=await diagnose();res.send(page('Diagnóstico do checkout','<p>Versão: '+release+'</p><h2>'+(d.checkoutReady?'Pronto para testar pagamento':'Pagamento ainda não liberado')+'</h2><ul>'+Object.entries(d.checks).map(([k,v])=>'<li>'+escape(k)+': '+(v?'OK':'Pendente')+'</li>').join('')+'</ul><ul>'+d.issues.map(i=>'<li>'+escape(i)+'</li>').join('')+'</ul><p><a href="/admin/materiais">Importar ZIP dos materiais</a></p><p><a href="/">Abrir página de vendas</a> · <a href="/admin/diagnostico">Atualizar diagnóstico</a></p>'));});
let attempts=0,windowStart=Date.now();
app.post('/api/checkout',async(req,res)=>{try{
 if(!configured()||env.SALES_ENABLED!=='true'){
 console.warn('Checkout indisponível:',JSON.stringify({missingEnv:missingEnv(),validMode:['production','test'].includes(env.MP_MODE),salesEnabled:env.SALES_ENABLED==='true',missingMaterials:'não verificados'}));
 return res.status(503).json({error:'O pagamento está temporariamente indisponível. Nenhuma cobrança foi criada.',code:'CHECKOUT_NOT_READY'});
 }
 if(req.get('origin')!==site()||!req.is('application/json'))return res.status(403).json({error:'Origem inválida'});
 if(!await materialReady()){console.warn('Materiais faltando:',await missingMaterials());return res.status(503).json({error:'O pagamento está temporariamente indisponível. Nenhuma cobrança foi criada.',code:'MATERIALS_NOT_READY'});}
 if(Date.now()-windowStart>60000){attempts=0;windowStart=Date.now();}if(++attempts>120)return res.status(429).json({error:'Tente novamente em instantes'});
 let order;try{order=buildOrder(req.body?.bumpIds??[]);}catch{return res.status(400).json({error:'Adicionais inválidos'});}
 try{await collectorId();}catch(e){console.error('Mercado Pago:',e.code||'MP_CONNECTION_ERROR');return res.status(503).json({error:'Não foi possível conectar ao Mercado Pago. Tente novamente mais tarde.',code:'MP_ACCOUNT_NOT_READY'});}
 const id=randomUUID(),secret=randomBytes(32).toString('hex'),sql=await db();
 await sql.execute('INSERT INTO orders (id,access_hash,items,total_cents) VALUES (?,?,?,?)',[id,hash(secret),JSON.stringify(order.items),order.total]);
 const setOrderCookie=()=>res.cookie('order_access',secret,{httpOnly:true,secure:true,sameSite:'lax',path:'/pedido/'+id,maxAge:365*24*60*60*1000});
 if(embeddedCheckout&&req.body?.embedded===true){
  setOrderCookie();
  return res.json({orderId:id,publicKey,amount:order.total/100});
 }
 const returnUrl=site()+'/pedido/'+id;
 const preference=await mp('/checkout/preferences',{method:'POST',body:JSON.stringify({items:order.items.map(x=>({id:x.id,title:x.title,quantity:1,currency_id:'BRL',unit_price:x.cents/100})),external_reference:id,notification_url:site()+'/api/mercadopago/webhook?source_news=webhooks',back_urls:{success:returnUrl,pending:returnUrl,failure:returnUrl},auto_return:'approved'})});
 const url=new URL(live?preference.init_point:preference.sandbox_init_point);if(url.protocol!=='https:'||!/(^|\.)mercadopago\.com(\.br)?$/.test(url.hostname))throw Error('URL inválida');
 await sql.execute('UPDATE orders SET preference_id=? WHERE id=?',[String(preference.id),id]);setOrderCookie();res.json({checkoutUrl:url.href});
 }catch(e){console.error('Checkout:',e.code||e.message);res.status(502).json({error:'Não foi possível criar o pagamento. Tente novamente mais tarde.',code:'CHECKOUT_CREATE_FAILED'});}});
const retryableStatus=status=>['rejected','cancelled'].includes(status);
app.post('/pedido/:id/pagamento',async(req,res)=>{
 try{
  if(!embeddedCheckout||!configured()||env.SALES_ENABLED!=='true')return res.status(503).json({error:'Pagamento indisponível no momento.'});
  if(req.get('origin')!==site()||!req.is('application/json'))return res.sendStatus(403);
  const order=await authorizedOrder(req);
  if(!order||order.preference_id)return res.sendStatus(403);
  if(order.status==='approved')return res.json({status:'approved'});
  if(order.status!=='pending'||Date.now()-new Date(order.created_at).getTime()>60*60*1000){
   return res.status(409).json({error:'Esta sessão de pagamento expirou. Consulte a situação do pedido.'});
  }
  if(!await materialReady())return res.status(503).json({error:'Pagamento indisponível no momento.'});
  const payload=paymentPayload(req.body,order,site());
  if(!payload)return res.status(422).json({error:'Confira os dados e tente novamente.'});
  const payment=await mp('/v1/payments',{method:'POST',headers:{'X-Idempotency-Key':order.id},body:JSON.stringify(payload)});
  if(!/^\d+$/.test(String(payment.id))||!await verifyAndStorePayment(payment,order.id))throw Error('Resposta de pagamento inválida');
  const challenge=payment.status_detail==='pending_challenge'?payment.three_ds_info:null;
  return res.json({
   paymentId:String(payment.id),
   status:payment.status,
   ...(challenge?{challenge:{externalResourceURL:challenge.external_resource_url,creq:challenge.creq}}:{})
  });
 }catch(e){
  console.error('Checkout integrado:',e.code||e.httpStatus||e.message);
  if(e.httpStatus===400)return res.status(422).json({error:'O Mercado Pago não aceitou os dados. Confira o formulário e tente novamente.'});
  return res.status(502).json({error:'Não foi possível confirmar o envio. Tente novamente para verificar o mesmo pagamento.'});
 }
});
app.get('/pedido/:id/pagamento',async(req,res)=>{
 try{
  const order=await authorizedOrder(req);
  if(!order||order.preference_id)return res.sendStatus(403);
  if(order.status!=='pending')return res.json({status:order.status});
  const pid=String(req.query.id||'');
  if(!/^\d{1,20}$/.test(pid))return res.sendStatus(400);
  const payment=await mp('/v1/payments/'+pid);
  if(!await verifyAndStorePayment(payment,order.id))return res.sendStatus(404);
  return res.json({status:payment.status});
 }catch(e){console.error('Status do checkout integrado:',e.code||e.httpStatus||e.message);return res.sendStatus(503);}
});
function verifyWebhook(req){const id=String(req.query['data.id']??'').toLowerCase(),rid=req.get('x-request-id')||'';const parts=Object.fromEntries((req.get('x-signature')||'').split(',').map(x=>x.trim().split('=')));if(!/^\d+$/.test(id)||!rid||!/^\d+$/.test(parts.ts||'')||!/^[a-f0-9]{64}$/i.test(parts.v1||''))return null;const sig=createHmac('sha256',env.MERCADO_PAGO_WEBHOOK_SECRET).update('id:'+id+';request-id:'+rid+';ts:'+parts.ts+';').digest('hex');return equal(sig,parts.v1.toLowerCase())?id:null;}
async function syncPayment(paymentId,expectedOrder){
 return verifyAndStorePayment(await mp('/v1/payments/'+encodeURIComponent(paymentId)),expectedOrder);
}
async function verifyAndStorePayment(payment,expectedOrder){
 const id=String(payment.external_reference||'');
 if(!validId(id)||(expectedOrder&&id!==expectedOrder)||String(payment.collector_id)!==await collectorId()||payment.currency_id!=='BRL'||payment.live_mode!==live)return false;
 const sql=await db(),conn=await sql.getConnection();try{await conn.beginTransaction();const [[order]]=await conn.execute('SELECT * FROM orders WHERE id=? FOR UPDATE',[id]);if(!order||Math.round(Number(payment.transaction_amount)*100)!==order.total_cents){await conn.rollback();return false;}
 const pid=String(payment.id),refund=Number(payment.transaction_amount_refunded||0)>0||['refunded','charged_back','cancelled'].includes(payment.status);
 if(order.payment_id&&order.payment_id!==pid){await conn.rollback();return false;}
 if(order.status==='pending'&&!order.preference_id&&retryableStatus(payment.status))await conn.execute('UPDATE orders SET status=? WHERE id=?',[payment.status,id]);
 if(payment.status==='approved'&&!refund){if(!['refunded','charged_back','cancelled','rejected'].includes(order.status))await conn.execute('UPDATE orders SET status=?,payment_id=?,payer_email=? WHERE id=?',['approved',pid,String(payment.payer?.email||'').slice(0,254)||null,id]);}
 else if(refund&&order.payment_id===pid)await conn.execute('UPDATE orders SET status=? WHERE id=?',[payment.status==='charged_back'?'charged_back':payment.status==='cancelled'?'cancelled':'refunded',id]);
 await conn.commit();return true;}catch(e){await conn.rollback();throw e;}finally{conn.release();}}
app.post('/api/mercadopago/webhook',async(req,res)=>{if(!configured())return res.sendStatus(503);const id=verifyWebhook(req);if(!id)return res.sendStatus(401);if(req.body?.type!=='payment'&&req.query.type!=='payment')return res.sendStatus(200);try{await syncPayment(id);res.sendStatus(200);}catch(e){console.error('Webhook:',e.message);res.sendStatus(503);}});
async function authorizedOrder(req){if(!validId(req.params.id))return null;const token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('order_access='))?.slice(13);if(!token||!/^[a-f0-9]{64}$/.test(token))return null;const sql=await db(),[[order]]=await sql.execute('SELECT * FROM orders WHERE id=?',[req.params.id]);return order&&equal(hash(token),order.access_hash)?order:null;}
app.get('/pedido/:id',async(req,res)=>{try{let order=await authorizedOrder(req);if(!order)return res.status(403).send(page('Acesso ao pedido','<p>Abra o pedido no mesmo navegador usado na compra. Se precisar de ajuda, procure o suporte do vendedor.</p>'));const pid=String(req.query.payment_id||'');if(/^\d+$/.test(pid)){try{await syncPayment(pid,order.id);order=await authorizedOrder(req);}catch{}}const id=encodeURIComponent(order.id);if(order.status!=='approved')return res.send(page('Pagamento ainda não liberado','<p>Status: '+escape(order.status)+'</p><p>Aguarde a confirmação do Mercado Pago.</p><a href="/pedido/'+id+'">Atualizar situação</a>'));res.send(page('Pagamento confirmado!','<p>Crie sua senha para acessar os materiais em qualquer dispositivo.</p><p>Código do pedido: <strong>'+escape(order.id)+'</strong></p><p><a href="/pedido/'+id+'/ativar">Criar senha e entrar na área de membros</a></p><p><a href="/login">Já criei minha senha — entrar</a></p>'));}catch(e){console.error('Pedido:',e.message);res.status(503).send(page('Tente novamente','<p>Não foi possível consultar o pedido.</p>'));}});
app.get('/pedido/:id/material/:item/:index',async(req,res)=>{try{const order=await authorizedOrder(req);if(!order||order.status!=='approved')return res.sendStatus(403);const item=req.params.item;if(!parseItems(order.items).some(x=>x.id===item)||!/^\d+$/.test(req.params.index))return res.sendStatus(404);const f=FILES[item]?.[Number(req.params.index)];if(!f)return res.sendStatus(404);req.params.name=f;await members.send(req,res,[f]);}catch{res.sendStatus(503);}});
function adminAuth(req,res,next){const pass=env.ADMIN_PASSWORD||'';if(pass.length<24)return res.sendStatus(404);const header=req.get('authorization')||'';let credentials='';try{if(header.startsWith('Basic '))credentials=Buffer.from(header.slice(6),'base64').toString('utf8');}catch{}if(!equal(credentials,'admin:'+pass)){res.set('WWW-Authenticate','Basic realm="Pedidos"');return res.sendStatus(401);}next();}
const members=installMembers(app,{db,site,adminAuth,authorizedOrder});
app.put('/admin/materiais/:filename',adminAuth,express.raw({type:'application/octet-stream',limit:'15mb'}),async(req,res)=>{
 if(!members.originOK(req))return res.sendStatus(403);
 const name=req.params.filename;
 if(!members.names.includes(name)||!Buffer.isBuffer(req.body)||req.body.length===0)return res.sendStatus(400);
 if(name.endsWith('.pdf')&&req.body.subarray(0,5).toString()!=='%PDF-')return res.sendStatus(400);
 if(name.endsWith('.xlsx')&&req.body.subarray(0,2).toString()!=='PK')return res.sendStatus(400);
 if(name.endsWith('.html')&&!/^\s*<!doctype html>/i.test(req.body.toString('utf8').slice(0,100)))return res.sendStatus(400);
 try{await members.save(name,req.body);return res.sendStatus(200);}catch(e){console.error('Envio de material:',e.code||'erro');return res.sendStatus(503);}
});
app.get('/admin',adminAuth,async(req,res)=>{try{const sql=await db(),[rows]=await sql.query('SELECT id,status,total_cents,payment_id,created_at FROM orders ORDER BY created_at DESC LIMIT 100');res.send(page('Últimos 100 pedidos','<p><a href="/admin/materiais">Gerenciar materiais para entrega</a> · <a href="/admin/diagnostico">Diagnóstico do checkout</a></p><div style="overflow:auto"><table><tr><th>Pedido</th><th>Status</th><th>Total</th><th>Pagamento</th><th>Data</th></tr>'+rows.map(r=>'<tr>'+[r.id,r.status,money(r.total_cents),r.payment_id,r.created_at].map(x=>'<td>'+escape(x)+'</td>').join('')+'</tr>').join('')+'</table></div>'));}catch{res.sendStatus(503);}});
app.use('/api',(req,res)=>res.sendStatus(404));app.use(express.static(dist,{index:'index.html'}));app.get(['/','/oferta'],(req,res)=>{if(!existsSync(path.join(dist,'index.html')))return res.status(503).send('Execute npm run build antes de iniciar.');res.sendFile(path.join(dist,'index.html'));});app.use((err,req,res,next)=>{console.error('HTTP:',err.message);if(!res.headersSent)res.status(400).json({error:'Requisição inválida'});});app.listen(Number(env.PORT||3000),'0.0.0.0',()=>console.log('Servidor Aluguel por Temporada Ágil iniciado.'));
