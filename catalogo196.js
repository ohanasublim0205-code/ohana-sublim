function bulkFields(base,enabled,rows=[]){
 let previous=Number(base),last=1;
 if(enabled&&!rows.length)throw Error('Agrega al menos un precio de mayoreo.');
 const bulk_prices=rows.map(row=>{
  const min=Number(row.min),raw=String(row.price).trim().replace(',','.'),price=Number(raw);
  if(!Number.isInteger(min)||min<=last||min>999)throw Error('Ordena los mínimos de menor a mayor, entre 2 y 999 piezas.');
  if(!/^\d+(\.\d{1,2})?$/.test(raw)||price<=0||price>=previous)throw Error('Cada precio de mayoreo debe ser positivo, menor al anterior y tener máximo dos decimales.');
  previous=price;last=min;return {min,price};
 });
 return {bulk_enabled:!!enabled,bulk_prices};
}
function bestUnit(base,rows=[],qty,pct=0){
 let cents=Math.max(1,Math.round(Math.round(base*100)*(100-pct)/100));
 for(const r of rows)if(qty>=r.min)cents=Math.min(cents,Math.round(r.price*100));
 return cents/100;
}
const base='https://lotefvfottgpofehemve.supabase.co';
const publicKey='sb_publishable_IIWfnTeqGmiiUvBfKaNCow_rOxr3Qlq';
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const legacy=[null,101,102,103,104,105,...Array.from({length:27},(_,j)=>j+1)];
function photo(row){
 const key=row.image_key||'';
 if(row.image_url && row.image_url.startsWith(base+'/storage/v1/object/public/ohana-product-images/products/') && /^[\w.-]+$/.test(row.image_url.split('/products/').at(-1)))return row.image_url;
 if(/^playera_(0[1-9]|1\d|2[0-7])\.jpg$/.test(key))return 'assets/playeras/'+key;
 if(/^(taza|stickers|etiquetas|invitaciones|papeleria|playera)\.png$/.test(key))return 'assets/'+key;
 return 'assets/ohana-logo.png';
}
async function catalog(){
 const rows=new Map();
 for(let offset=0;;offset+=500){
  const res=await fetch(base+'/rest/v1/products?select=id,name,price,category,description,image_url,image_key,active,editable,stock,bulk_prices,bulk_enabled,designs,bulk_group&active=eq.true&order=sort_order.asc,id.asc&limit=500&offset='+offset,{headers:{apikey:publicKey},cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Error('Catálogo no disponible');
  const page=await res.json();
  if(!Array.isArray(page))throw Error('Datos inválidos');
  for(const r of page){
   if(r.active!==true)continue;
   const id=Number(r.id),price=Number(r.price);
   if(!Number.isSafeInteger(id)||id<=0||!Number.isFinite(price)||price<=0||typeof r.name!=='string'||rows.has(id))throw Error('Producto inválido');
   const cat=r.category==='Playeras y ropa'?'ropa':r.category==='Tazas y termos'?'regalos':r.category==='Etiquetas y stickers'?'etiquetas':r.category==='Invitaciones'?'invitaciones':r.category==='CRISTAL'?'cristal':r.category==='ACRILICO'?'acrilico':'papeleria';
   if(r.stock!=null&&r.stock<=0)continue;rows.set(id,[cat,r.name,photo(r),price,r.description||'',r.editable===true,r.stock,r.bulk_enabled?r.bulk_prices:[],r.designs||[],r.bulk_enabled?r.bulk_group:""]);
  }
  if(page.length<500)return rows;
 }
}
function watchCatalog(apply){
 let busy=false,last='';
 const notice=document.getElementById('sync');
 async function refresh(){
  if(busy||document.hidden)return;
  busy=true;
  try{
   const rows=await catalog(),next=JSON.stringify([...rows]);
   if(next!==last){apply(rows);last=next}
   notice.textContent=rows.size?'':'Por ahora no hay productos disponibles.';
  }catch{
   notice.textContent=last?'No pudimos actualizar los precios. Confírmalos por WhatsApp.':'No pudimos cargar los productos. Vuelve a intentarlo o contáctanos por WhatsApp.';
  }finally{busy=false}
 }
 document.addEventListener('visibilitychange',refresh);
 setInterval(refresh,60000);
 refresh();
}