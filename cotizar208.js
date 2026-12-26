const OH208=(()=>{
const base='https://lotefvfottgpofehemve.supabase.co',key='sb_publishable_IIWfnTeqGmiiUvBfKaNCow_rOxr3Qlq';
async function post(path,body,token){
const r=await fetch(base+path,{method:'POST',headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
if(!r.ok)throw Error(r.status===401?'Inicia sesión de nuevo.':'Revisa los datos y actualiza la cotización.');return r.status===201||r.status===204?{}:r.json()}
const rpc=(a,p={},token)=>post('/rest/v1/rpc/ohana_quote208',{a,p},token);
async function mail(data){const r=await fetch('https://script.google.com/macros/s/AKfycbyeThewaK163O5XHPgWX1H79xdEnUU23qb-_lf-XHZ10CHLgTYmzuJRqmzadf0bNEQ8/exec',{method:'POST',credentials:'omit',body:JSON.stringify(data)});if(!r.ok||!(await r.json()).ok)throw Error('No se confirmó el correo.')}
const money=x=>'$'+Number(x).toFixed(2)+' MXN';
const link=s=>'https://ohanasublim0205-code.github.io/ohana-sublim/cotizacion.html#'+s;
const wa=(phone,msg)=>'https://wa.me/'+(phone.length===10?'52':'')+phone+'?text='+encodeURIComponent(msg);
const msg=(q,s)=>'¡Hola, '+q.info.name+'! Tu cotización de OHANA SUBLIM está lista.\n'+q.f+' · '+q.info.article+' × '+q.info.qty+'\nPrecio unitario '+money(q.unit)+' · Total '+money(q.unit*q.info.qty)+'\nElaboración: '+q.days+'\nVigencia hasta '+new Date(q.expiry).toLocaleString('es-MX')+'\nRevisa tu cotización. Este enlace es privado.\n'+link(s);
return {rpc,post,mail,money,link,wa,msg}
})();
