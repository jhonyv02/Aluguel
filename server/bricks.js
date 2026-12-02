export function paymentPayload(data, order, origin) {
 const method=data?.payment_method_id,email=data?.payer?.email;
 if(typeof email!=='string'||email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||typeof method!=='string'||!/^\w{1,40}$/.test(method))return null;
 const items=typeof order.items==='string'?JSON.parse(order.items):order.items;
 const payload={
  transaction_amount:order.total_cents/100,
  description:items.map(item=>item.title).join(' + ').slice(0,250),
  external_reference:order.id,
  notification_url:origin+'/api/mercadopago/webhook?source_news=webhooks',
  payment_method_id:method,
  payer:{email}
 };
 const document=data.payer.identification;
 if(document&&/^(CPF|CNPJ)$/.test(document.type)&&typeof document.number==='string'&&/^\d{11,14}$/.test(document.number))payload.payer.identification={type:document.type,number:document.number};
 if(method==='pix')return payload;
 const installments=Number(data.installments);
 if(typeof data.token!=='string'||!/^[-_a-zA-Z0-9]{12,160}$/.test(data.token)||!Number.isInteger(installments)||installments<1||installments>24)return null;
 if(data.issuer_id!=null&&!/^\d{1,15}$/.test(String(data.issuer_id)))return null;
 return {...payload,token:data.token,installments,three_d_secure_mode:'optional',...(data.issuer_id?{issuer_id:String(data.issuer_id)}:{})};
}
