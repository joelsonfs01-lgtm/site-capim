import { createClient } from 'npm:@supabase/supabase-js@2.94.1';

const site = 'https://capimcidreiraspa.com.br';
const merchant = Deno.env.get('CAPIM_INFINITEPAY_TAG') || 'edilene-barbosa-ck7';
const api = 'https://api.checkout.infinitepay.io';
const project = Deno.env.get('SUPABASE_URL')!;
const db = createClient(project, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {auth:{persistSession:false,autoRefreshToken:false}});
const ignored = new Set(['11118849-dbc5-4172-9e27-5966846226fd','37a9d2ae-c3d8-42ca-9700-2d30b078f8df','99a12eca-109d-47a6-ba28-b0198bbf09ea','33b064bc-ea67-4d22-84e3-e56c64e0f138']);
const templates = new Set(['botanical','gold','celebration','affection','candles','couple','foot_therapy']);
const uuid = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
const json = (body: unknown, status=200) => Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
const fail = (message: string, status=400) => json({ok:false,error:message},status);
const bytesHex = (v: Uint8Array) => Array.from(v, b => b.toString(16).padStart(2,'0')).join('');
const rand = (len: number) => bytesHex(crypto.getRandomValues(new Uint8Array(len)));
const digest = async (s: string) => bytesHex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))));
type Body = Record<string, unknown>;
const clean = (v: unknown, max: number) => typeof v === 'string' && [...v].length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v) ? v.trim() : null;
async function processor(path: string, body: Body) {
  const headers: Record<string,string> = {'Content-Type':'application/json'};
  const key = Deno.env.get('CAPIM_INFINITEPAY_API_KEY');
  if (key) headers['X-Api-Key']=key;
  const response = await fetch(api+'/'+path,{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(10000)});
  return response.ok ? await response.json() : null;
}
async function checkout(b: Body) {
  const name=clean(b.customer_name,120), email=clean(b.customer_email,254);
  const digits=String(b.customer_phone || '').replace(/\D/g,'');
  const phone=/^\d{10,11}$/.test(digits) ? '+55'+digits : /^55\d{10,11}$/.test(digits) ? '+'+digits : '';
  if (!uuid(b.service_id) || !name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !phone) return fail('Revise o serviço e os dados do comprador.');
  const {data:service,error}=await db.from('spa_services').select('id,name,price').eq('id',b.service_id).maybeSingle();
  if(error) throw error;
  if(!service) return fail('Serviço não encontrado.',404);
  let price=Number(service.price);
  if(b.promotion_id) {
    if(!uuid(b.promotion_id)) return fail('Promoção inválida.');
    const {data:promo,error}=await db.rpc('capim_weekly_promotion');
    if(error) throw error;
    if(!promo || promo.id!==b.promotion_id || promo.service_id!==service.id || Number(promo.promo_price)>=price) return fail('Esta promoção não está disponível. Atualize a página para ver a oferta desta semana.',409);
    price=Number(promo.promo_price);
  }
  const cents=Math.round(price*100);
  if(!Number.isSafeInteger(cents)||cents<=0) return fail('Preço indisponível.',422);
  let gift: Body={kind:'personal',template:'botanical',recipient:name,service_name:service.name,validity_days:90};
  if(b.voucher!=null) {
    if(typeof b.voucher!=='object'||Array.isArray(b.voucher)) return fail('Voucher inválido.');
    const v=b.voucher as Body, template=clean(v.template,20),recipient=clean(v.recipient,70),sender=clean(v.sender,70),message=clean(v.message,240);
    if(!template||!templates.has(template)||!recipient||!sender||message===null) return fail('Revise a personalização do voucher.',422);
    gift={template,recipient,sender,message,service_name:service.name,validity_days:90};
  }
  const token=rand(32),id=crypto.randomUUID();
  const {error:insertError}=await db.from('spa_orders').insert({id,service_id:service.id,service_name:service.name,price,customer_name:name,
    customer_phone:phone,customer_email:email,voucher_data:gift,voucher_token_hash:await digest(token),voucher_code:'CC-'+rand(8).toUpperCase()});
  if(insertError) throw insertError;
  const voucherUrl=site+'/voucher.html?order_id='+id+'#token='+token;
  const link=await processor('links',{handle:merchant,order_nsu:id,redirect_url:voucherUrl,webhook_url:site+'/infinitepay-webhook.php',
    items:[{quantity:1,price:cents,description:service.name}],customer:{name,email,phone_number:phone}});
  const url=typeof link?.url==='string' ? new URL(link.url) : null;
  if(!url||url.protocol!=='https:'||!/(^|\.)infinitepay\.(io|com\.br)$/.test(url.hostname)) return fail('Não foi possível abrir o checkout.',502);
  return json({ok:true,order_id:id,checkout_url:url.href,voucher_url:voucherUrl});
}
async function confirm(b: Body) {
  const id=b.order_nsu,nsu=clean(b.transaction_nsu,256),slug=clean(b.invoice_slug,256);
  if(!uuid(id)) return fail('Pedido inválido.');
  if(ignored.has(id)) return json({ok:true,ignored:true});
  if(!nsu||!slug) return fail('Identificadores do pagamento ausentes.');
  const {data:order,error}=await db.from('spa_orders').select('price,status,transaction_nsu,historical').eq('id',id).maybeSingle();
  if(error) throw error;
  if(!order) return fail('Pedido não encontrado.',404);
  if(order.status==='paid' && (order.historical || order.transaction_nsu===nsu)) return json({ok:true,status:'paid',order_id:id});
  if(order.status==='paid') return fail('Pedido vinculado a outra transação.',409);
  const v=await processor('payment_check',{handle:merchant,order_nsu:id,transaction_nsu:nsu,slug});
  if(v?.success!==true || v.paid!==true || !Number.isSafeInteger(Number(v.amount)) || Number(v.amount)!==Math.round(Number(order.price)*100)) return fail('Pagamento ou valor não confirmado.');
  const {error:writeError}=await db.rpc('capim_record_payment',{p_id:id,p_amount_cents:Number(v.amount),p_nsu:nsu,p_slug:slug,
    p_capture:typeof v.capture_method==='string'?v.capture_method:null,p_installments:v.installments??null,p_paid_cents:v.paid_amount??null,p_at:new Date().toISOString()});
  if(writeError) throw writeError;
  return json({ok:true,status:'paid',order_id:id});
}
async function voucher(b: Body) {
  if(!uuid(b.order_id)||typeof b.token!=='string'||!/^[0-9a-f]{64}$/.test(b.token)) return fail('Link inválido.',404);
  const {data:o,error}=await db.from('spa_orders').select('status,voucher_data,voucher_code,voucher_expires_at,voucher_redeemed_at')
    .eq('id',b.order_id).eq('voucher_token_hash',await digest(b.token)).maybeSingle();
  if(error) throw error;
  if(!o?.voucher_data) return fail('Link inválido.',404);
  if(o.status!=='paid'||!o.voucher_expires_at) return json({ok:true,status:'pending'});
  return json({ok:true,status:o.voucher_redeemed_at?'redeemed':Date.parse(o.voucher_expires_at)<Date.now()?'expired':'available',
    voucher:o.voucher_data,code:o.voucher_code,expires_at:o.voucher_expires_at});
}
async function redeem(b: Body, auth: string|null) {
  if(!uuid(b.order_id)) return fail('Pedido inválido.');
  if(!auth?.startsWith('Bearer ')) return fail('Entre no painel.',401);
  const userDb=createClient(project,Deno.env.get('SUPABASE_ANON_KEY')!,{global:{headers:{Authorization:auth}},auth:{persistSession:false}});
  const {data:manager,error:authError}=await userDb.rpc('capim_is_manager');
  if(authError || manager!==true) return fail('Acesso negado.',403);
  const now=new Date().toISOString();
  const {data,error}=await db.from('spa_orders').update({voucher_redeemed_at:now}).eq('id',b.order_id).eq('status','paid')
    .is('voucher_redeemed_at',null).not('voucher_code','is',null).gt('voucher_expires_at',now).select('id').maybeSingle();
  if(error) throw error;
  return data ? json({ok:true}) : fail('Voucher já utilizado, vencido ou aguardando pagamento.',409);
}
Deno.serve(async req=>{
  const action=new URL(req.url).pathname.split('/').pop();
  if(req.method==='GET' && action==='webhook') return json({ok:true});
  if(req.method!=='POST') return fail('Método não permitido.',405);
  if(Number(req.headers.get('content-length'))>20000) return fail('Solicitação muito grande.',413);
  try {
    const raw=await req.text(); if(raw.length>20000) return fail('Solicitação muito grande.',413);
    let b; try { b=JSON.parse(raw); } catch { return fail('Dados inválidos.'); }
    if(!b||typeof b!=='object'||Array.isArray(b)) return fail('Dados inválidos.');
    switch(action) {
      case 'checkout': return await checkout(b);
      case 'webhook': return await confirm(b);
      case 'voucher': return await voucher(b);
      case 'redeem': return await redeem(b,req.headers.get('Authorization'));
      default: return fail('Operação desconhecida.',404);
    }
  } catch (e) { console.error('capim-store',action,typeof e==='object'&&e&&'code' in e ? e.code : 'upstream_error'); return fail('Serviço temporariamente indisponível.',503); }
});
