const prefPath='/functions/v1/mercadopago-create-preference';
const checkPath='/functions/v1/mercadopago-check-payment';
const receiptKey='ohana-receipt-v1';
let sending=false,snapshot='',receiptData=null;
const amount=()=>cart.reduce((sum,x)=>sum+Math.round(x.price*100)*x.q,0)/100;
function itemsForApp(){
 return cart.map(x=>{
  const [cat,name,,price]=products[x.i];
  const variant=cat==='ropa'&&/^Talla (CH|M|G|XG) · (Blanco|Negro|Rojo|Azul|Rosa)(?: · |$)/.exec(x.detail);
  return {id:x.i,name,price,qty:x.q,size:variant?variant[1]:'',shirtColor:variant?variant[2]:'',notes:variant?x.detail.slice(variant[0].length):x.detail};
 });
}
function paymentURL(raw){
 try{
  const url=new URL(raw);
  if(url.protocol==='https:'&&['www.mercadopago.com.mx','mercadopago.com.mx','www.mercadopago.com','mercadopago.com'].includes(url.hostname)&&!url.username&&!url.password&&!url.port&&url.pathname.startsWith('/checkout/')&&url.searchParams.has('pref_id'))return url.href;
 }catch{}
 return '';
}
async function post(path,payload){
 const res=await fetch(base+path,{method:'POST',headers:{apikey:publicKey,'Content-Type':'application/json',...(path==='/rest/v1/orders'?{Prefer:'return=minimal'}:{})},body:JSON.stringify(payload),signal:AbortSignal.timeout(30000)});
 if(!res.ok)throw Error('Sin confirmación');
 return path==='/rest/v1/orders'?{}:res.json();
}
function transferPayload(o){
 const c=o.customer;
 return {folio:o.id,created_at:o.createdAt,customer_name:c.name,phone:c.phone,email:c.email||null,delivery_method:o.deliveryMethod,street:c.street||null,exterior_number:c.number||null,interior_number:c.interior||null,colonia:c.colonia||null,city:c.city||null,postal_code:c.cp||null,state:c.state||null,total:o.total,payment_method:'Transferencia',payment_status:'Pendiente',order_status:'Recibido',items:o.items};
}
function present(r){
 receiptData=r;
 try{sessionStorage.setItem(receiptKey,JSON.stringify(r))}catch{}
 const mp=r.method==='Mercado Pago',url=paymentURL(r.url);
 $('lastPurchase').hidden=false;
 $('folio').textContent=r.id+' · '+money(r.total)+' · '+r.method;
 $('receiptTitle').textContent=r.unknown?'Por verificar':'Pedido registrado';
 $('resultPay').textContent=r.unknown?'No recibimos confirmación. Antes de repetir el pedido o pagar, consulta tu folio por WhatsApp.':mp?'Completa el pago en Mercado Pago y vuelve aquí para consultar el estado. Para transferir, elige SPEI si aparece disponible.':'Pago pendiente. Pide los datos bancarios por WhatsApp con este folio y envía el comprobante en el mismo chat. Confirmaremos el depósito.';
 if(r.state)$('resultPay').textContent='Último estado verificado: '+r.state;
 $('mpLink').hidden=!mp||!url||r.unknown;
 $('mpLink').href=url||'#';
 $('verifyPay').hidden=!mp||r.unknown;
 const ask=!mp&&!r.unknown;
 $('contactOrder').textContent=ask?'Pedir datos de transferencia ↗':'Consultar por WhatsApp ↗';
 $('contactOrder').href='https://wa.me/5217776149962?text='+encodeURIComponent('Hola OHANA SUBLIM. '+(ask?'Solicito los datos para transferir por mi pedido ':'Quiero consultar el estado de mi pedido ')+r.id+' por '+money(r.total)+'.');
 if(!$('receipt').open)$('receipt').showModal();
}
$('lastPurchase').onclick=()=>present(receiptData);
try{const r=JSON.parse(sessionStorage.getItem(receiptKey));if(r&&/^WEB-[A-F0-9]{16}$/.test(r.id)&&Number.isFinite(r.total)){receiptData=r;$('lastPurchase').hidden=false}}catch{}
$('verifyPay').onclick=async()=>{
 const r=receiptData;
 $('verifyPay').disabled=true;
 try{
  const data=await post(checkPath,{order_id:r.id,payment_id:null});
  if(r!==receiptData)return;
  const state=data.payment_status;
  if(!['Pagado','Reembolsado','Pendiente','Rechazado'].includes(state))throw Error();
  if(['Pagado','Reembolsado'].includes(state)){r.state=state;r.url='';try{sessionStorage.setItem(receiptKey,JSON.stringify(r))}catch{}}
  $('resultPay').textContent='Estado del pago: '+state+(state==='Pendiente'?'. Si ya pagaste, espera la confirmación sin repetir el pago.':'');
  $('mpLink').hidden=['Pagado','Reembolsado'].includes(state);
 }catch{if(r===receiptData)$('resultPay').textContent='No pudimos verificar el pago. Si ya pagaste, no lo repitas. Consulta tu folio por WhatsApp.'}
 finally{$('verifyPay').disabled=false}
};
function hints(){
 const mp=$('method').value==='Mercado Pago';
 $('hintPay').textContent=mp?'Paga en Mercado Pago. Para una transferencia con confirmación automática, selecciona SPEI si está disponible.':'Transferencia directa. Al registrar tu pedido, podrás solicitar los datos por WhatsApp. El depósito se revisa manualmente.';
 $('confirmOrder').textContent=mp?'Crear pedido y continuar a Mercado Pago':'Registrar pedido por transferencia';
}
$('method').onchange=hints;
$('buy').onclick=()=>{
 if(!cart.length)return;
 snapshot=JSON.stringify(itemsForApp());
 const ship=$('delivery').selectedIndex===1;
 $('address').hidden=$('address').disabled=!ship;
 $('summaryPay').textContent=$('delivery').value+' · Total de productos '+money(amount())+(ship?'. Envío no incluido. Confirma el costo por WhatsApp antes de pagar.':'');
 $('payError').textContent='';
 hints();$('cart').close();$('pay').showModal();
};
$('backCart').onclick=()=>{$('pay').close();$('basket').onclick()};
$('pay').oncancel=e=>{if(sending)e.preventDefault()};
$('payForm').onsubmit=async e=>{
 e.preventDefault();
 if(sending)return;
 const fields=Object.fromEntries([...new FormData($('payForm'))].map(([key,value])=>[key,value.trim()]));
 if(!fields.customer||(!$('address').disabled&&['street','number','colonia','city','state','cp'].some(k=>!fields[k]))){$('payError').textContent='Completa tus datos de entrega.';return}
 const method=$('method').value;
 sending=true;
 $('payForm').querySelectorAll('button,select,input').forEach(b=>b.disabled=true);
 $('payError').textContent='Verificando disponibilidad y precios…';
 let pending;
 try{
  const fresh=await catalog();
  const items=itemsForApp();
  if(!items.length||JSON.stringify(items)!==snapshot||items.some(x=>JSON.stringify(fresh.get(x.id))!==JSON.stringify(products[x.id]))){
   $('payError').textContent='El carrito cambió. Vuelve al carrito y actualiza la página para revisar los productos.';return;
  }
  const id='WEB-'+crypto.randomUUID().replaceAll('-','').slice(0,16).toUpperCase();
  const {customer:name,...rest}=fields;
  const o={id,createdAt:new Date().toISOString(),customer:{name,...rest},items,total:amount(),deliveryMethod:$('delivery').value,paymentMethod:method,status:'Recibido',paymentStatus:'Pendiente'};
  pending={id,total:o.total,method,unknown:true};
  try{sessionStorage.setItem(receiptKey,JSON.stringify(pending))}catch{}
  $('payError').textContent='Registrando pedido…';
  if(method==='Mercado Pago'){
   const result=await post(prefPath,{order:o});
   pending.url=paymentURL(result.init_point);
   if(!pending.url)throw Error();
  }else await post('/rest/v1/orders',transferPayload(o));
  pending.unknown=false;
  cart=[];renderCart();$('payForm').reset();
  $('pay').close();present(pending);
 }catch{
  if(pending){$('pay').close();present(pending)}
  else $('payError').textContent='No se pudo verificar el catálogo. Intenta más tarde.';
 }finally{
  sending=false;
  $('payForm').querySelectorAll('button,select,input').forEach(b=>b.disabled=false);
 }
};
// Consultar el servidor al regresar de Mercado Pago, sin confiar en parámetros del navegador.
let waitingForReturn=false;
$('mpLink').onclick=()=>{waitingForReturn=true};
function verifyOnReturn(){
 if(!waitingForReturn||document.hidden||!$('receipt').open||$('verifyPay').hidden||$('verifyPay').disabled)return;
 waitingForReturn=false;
 $('verifyPay').onclick();
}
document.addEventListener('visibilitychange',verifyOnReturn);
window.addEventListener('focus',verifyOnReturn);
$('receipt').addEventListener('close',()=>{waitingForReturn=false});