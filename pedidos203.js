const prefPath='/functions/v1/mercadopago-create-preference';
const checkPath='/functions/v1/mercadopago-check-payment';
const receiptKey='ohana-receipt-v1';
let sending=false,snapshot='',receiptData=null;
let coupon='',pct=0;
const cents=i=>Math.round(cartUnit(i,pct)*100);
function resetPromo(){coupon='';pct=0;if($('discount'))$('discount').textContent=''}
if($('coupon')){
 $('coupon').oninput=resetPromo;
 $('applyCoupon').onclick=async()=>{
  if(sending)return;
  resetPromo();
  const c=$('coupon').value.trim().toUpperCase();
  if(!c)return;
  try{const rate=await post('/rest/v1/rpc/ohana_discount',{c});
   if(sending||!$('pay').open||c!==$('coupon').value.trim().toUpperCase())return;
   if(!rate){$('discount').textContent='Cupón no válido';return}
   pct=rate;coupon=c;
   $('discount').textContent='Cupón '+pct+' % · Mejor precio por producto, sin acumular con mayoreo. Total a pagar '+money(amount());
  }catch{$('discount').textContent='No se pudo validar el cupón.'}
 };
 async function track(){
  const ticket=location.hash.slice(8);
  if(!/^#pedido=[0-9a-f]{32}$/.test(location.hash))return;
  $('tracking').hidden=false;$('trackStatus').textContent='Consultando…';
  try{const d=await post('/rest/v1/rpc/ohana_track',{ticket});
   if(ticket===location.hash.slice(8))$('trackStatus').textContent=d?d.folio+' · '+d.status+' · Pago: '+d.payment:'Pedido no encontrado.';
  }catch{$('trackStatus').textContent='No se pudo consultar el pedido.'}
 }
 $('trackRefresh').onclick=track;window.addEventListener('hashchange',track);track();
}
const amount=()=>cart.reduce((sum,x)=>sum+cents(x.i)*x.q,extraFee()*100)/100;
function itemsForApp(){
 return cart.map(x=>{
  const [cat,name,,price]=products[x.i];
  const variant=cat==='ropa'&&/^Talla (CH|M|G|XG) · (Blanco|Negro|Rojo|Azul|Rosa)(?: · |$)/.exec(x.detail);
  return {id:x.i,design:x.design||'',name:x.design?name+' · '+x.design:name,price:cents(x.i)/100,coupon,qty:x.q,size:variant?variant[1]:'',shirtColor:variant?variant[2]:'',notes:variant?x.detail.slice(variant[0].length):x.detail};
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
 if($('trackLink')){
 $('trackLink').hidden=!/^[a-f0-9]{32}$/.test(r.tracking);
 $('trackLink').href='#pedido='+r.tracking;
 $('trackLink').onclick=()=>{$('receipt').close();setTimeout(()=>$('tracking').scrollIntoView(),50)}
 }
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
 $('receipt203').hidden=!r.requested;
 if(r.requested){
  $('receipt203').textContent=r.requested+' · Cargo de $30.00 MXN incluido. Abre WhatsApp y pulsa Enviar para confirmar disponibilidad.';
  $('contactOrder').textContent=ask?'Enviar horario y pedir datos de transferencia ↗':'Enviar horario por WhatsApp ↗';
  const msg=['Hola, OHANA SUBLIM. ¿Me confirman la disponibilidad para mi pedido '+r.id+'?',r.requested,'Total: '+money(r.total)+' (incluye $30.00 MXN por entrega fuera de horario).',ask?'También solicito los datos para transferir.':r.unknown?'¿Pueden verificar si quedó registrado?':''].filter(Boolean).join('\n');
  $('contactOrder').href='https://wa.me/5217776149962?text='+encodeURIComponent(msg);
 }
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
 if(extraFee()&&slot203<=now203()){open203();return}
 resetPromo();if($('coupon'))$('coupon').value='';snapshot=JSON.stringify(cart);
 const ship=$('delivery').value==='Envío a domicilio';
 $('address').hidden=$('address').disabled=!ship;
 $('summaryPay').textContent=$('delivery').value+' · Total antes del cupón '+money(amount())+(ship?'. Envío no incluido. Confirma el costo por WhatsApp antes de pagar.':'');
 $('payError').textContent='';
 hints();$('cart').close();$('pay').showModal();
 if(member190)$('payForm').elements.email.value=member190.email;
 if(offer190){$('coupon').value=offer190;$('applyCoupon').click();offer190=''}
};
$('backCart').onclick=()=>{$('pay').close();$('basket').onclick()};
$('pay').oncancel=e=>{if(sending)e.preventDefault()};
$('payForm').onsubmit=async e=>{
 e.preventDefault();
 if(sending)return;
 if(extraFee()&&slot203<=now203()){$('payError').textContent='Vuelve al carrito y elige una hora futura.';return}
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
  if(!items.length||JSON.stringify(cart)!==snapshot||items.some(x=>JSON.stringify(fresh.get(x.id))!==JSON.stringify(products[x.id]))){
   $('payError').textContent='El carrito cambió. Vuelve al carrito y actualiza la página para revisar los productos.';return;
  }
  if($('coupon')&&$('coupon').value.trim()&&!coupon){$('payError').textContent='Aplica tu cupón o borra el código.';return}
  if(coupon&&await post('/rest/v1/rpc/ohana_discount',{c:coupon})!==pct){resetPromo();$('payError').textContent='El cupón cambió. Vuelve a aplicarlo.';return}
  if(items.some(x=>fresh.get(x.id)[6]!=null&&items.filter(i=>i.id===x.id).reduce((s,i)=>s+i.qty,0)>fresh.get(x.id)[6])){$('payError').textContent='Existencias insuficientes. Reduce las cantidades.';return}
  if(extraFee())items.push({id:0,name:'Entrega fuera de horario',price:30,qty:1});
  const tracking=crypto.randomUUID().replaceAll('-','');items[0].tracking=tracking;
  const id='WEB-'+crypto.randomUUID().replaceAll('-','').slice(0,16).toUpperCase();
  const {customer:name,...rest}=fields;
  const o={id,createdAt:new Date().toISOString(),customer:{name,...rest},items,total:amount(),deliveryMethod:pickupMethod(),paymentMethod:method,status:'Recibido',paymentStatus:'Pendiente'};
  await club.reserve(member190,id,tracking);pending={tracking,id,total:o.total,method,unknown:true,requested:extraFee()?o.deliveryMethod:''};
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
 }catch(err){
  if(pending){$('pay').close();present(pending)}
  else $('payError').textContent=member190?'Revisa tu conexión o vuelve a iniciar sesión en Mi cuenta. No se envió el pedido.':'No se pudo verificar el catálogo. Intenta más tarde.';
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