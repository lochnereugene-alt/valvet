import { paypalApiBaseUrl } from "../_shared/paypal-environment.ts";
const html=(status:number,title:string,message:string)=>new Response("<!doctype html><html><head><meta name='viewport' content='width=device-width,initial-scale=1'><title>"+title+"</title></head><body style='font:16px system-ui;background:#171321;color:white;padding:40px;text-align:center'><h1>"+title+"</h1><p>"+message+"</p><p>You may return to VALVET and refresh your wallet.</p></body></html>",{status,headers:{"content-type":"text/html; charset=utf-8"}});
Deno.serve(async(req:Request)=>{
 if(req.method!=="GET")return html(405,"Method not allowed","Please return to VALVET.");
 const base=paypalApiBaseUrl(Deno.env.get("PAYPAL_ENVIRONMENT"));
 if(!base)return html(503,"Sandbox payments only","The payment service is not configured for Sandbox. No coins were added.");
 const url=Deno.env.get("SUPABASE_URL"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),id=Deno.env.get("PAYPAL_CLIENT_ID"),secret=Deno.env.get("PAYPAL_CLIENT_SECRET"),amount=Deno.env.get("VALVET_100_COIN_AMOUNT"),currency=Deno.env.get("VALVET_100_COIN_CURRENCY");
 if(!url||!service||!id||!secret||!amount||!currency)return html(503,"Payment setup incomplete","The payment service is not configured yet. No coins were added.");
 const q=new URL(req.url).searchParams,orderId=q.get("order_id"),token=q.get("token");
 if(q.get("cancelled")==="true")return html(200,"Payment cancelled","No coins were added.");
 if(!orderId||!token)return html(400,"Missing payment reference","No coins were added.");
 try{
  const headers={apikey:service,authorization:"Bearer "+service};
  const rr=await fetch(url+"/rest/v1/coin_orders?id=eq."+encodeURIComponent(orderId)+"&paypal_order_id=eq."+encodeURIComponent(token)+"&select=id,status,package_code,paypal_order_id", {headers});
  if(!rr.ok)return html(500,"Could not verify order","Please contact VALVET support.");
  const rows=await rr.json(),order=rows[0];if(!order||order.package_code!=="coins_100")return html(404,"Order not found","No coins were added.");
  if(order.status==="paid")return html(200,"Payment confirmed","Your 100 coins have already been credited.");
  const tr=await fetch(base+"/v1/oauth2/token",{method:"POST",headers:{authorization:"Basic "+btoa(id+":"+secret),"content-type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials"});
  if(!tr.ok)return html(502,"Payment verification failed","Please contact VALVET support.");
  const access=(await tr.json()).access_token;
  const cr=await fetch(base+"/v2/checkout/orders/"+encodeURIComponent(token)+"/capture",{method:"POST",headers:{authorization:"Bearer "+access,"content-type":"application/json"}});
  if(!cr.ok)return html(502,"Payment capture pending","Please return to VALVET and contact support if your wallet does not update.");
  const captured=await cr.json(),pu=captured.purchase_units?.[0],cap=pu?.payments?.captures?.[0];
  if(captured.status!=="COMPLETED"||cap?.status!=="COMPLETED"||pu?.custom_id!==order.id||String(cap.amount?.value)!==amount||String(cap.amount?.currency_code)!==currency)return html(409,"Payment needs review","The payment did not match the VALVET coin pack. No coins were released.");
  const rpc=await fetch(url+"/rest/v1/rpc/credit_valvet_paypal_coin_order",{method:"POST",headers:{...headers,"content-type":"application/json"},body:JSON.stringify({p_order_id:order.id,p_paypal_capture_id:cap.id,p_paypal_event_id:"return-capture:"+cap.id})});
  if(!rpc.ok)return html(409,"Payment received — credit pending","Please contact VALVET support with order reference "+order.id+".");
  return html(200,"100 coins credited","Your payment has been verified and 100 coins have been added to your VALVET wallet.");
 }catch{return html(500,"Payment verification pending","Please return to VALVET and contact support if your wallet does not update.");}
});
