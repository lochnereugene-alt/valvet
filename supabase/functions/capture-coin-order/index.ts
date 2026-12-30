import { paypalApiBaseUrl } from "../_shared/paypal-environment.ts";
const json=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json"}});
Deno.serve(async(req:Request)=>{
 if(req.method!=="POST")return json(405,{error:"method_not_allowed"});
 const base=paypalApiBaseUrl(Deno.env.get("PAYPAL_ENVIRONMENT"));
 if(!base)return json(503,{error:"paypal_sandbox_only"});
 const url=Deno.env.get("SUPABASE_URL"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),anon=Deno.env.get("SUPABASE_ANON_KEY"),id=Deno.env.get("PAYPAL_CLIENT_ID"),secret=Deno.env.get("PAYPAL_CLIENT_SECRET"),amount=Deno.env.get("VALVET_100_COIN_AMOUNT"),currency=Deno.env.get("VALVET_100_COIN_CURRENCY"),auth=req.headers.get("authorization");
 if(!url||!service||!anon||!id||!secret||!amount||!currency||!auth)return json(503,{error:"capture_not_configured"});
 try{
  const ur=await fetch(url+"/auth/v1/user",{headers:{apikey:anon,authorization:auth}});
  if(!ur.ok)return json(401,{error:"sign_in_required"});const user=await ur.json();
  const body=await req.json(),orderId=body.order_id;
  if(typeof orderId!=="string")return json(400,{error:"order_id_required"});
  const rr=await fetch(url+"/rest/v1/coin_orders?id=eq."+encodeURIComponent(orderId)+"&user_id=eq."+encodeURIComponent(user.id)+"&select=id,status,package_code,paypal_order_id",{headers:{apikey:service,authorization:"Bearer "+service}});
  if(!rr.ok)return json(500,{error:"order_lookup_failed"});const rows=await rr.json(),order=rows[0];
  if(!order||order.package_code!=="coins_100"||!order.paypal_order_id)return json(404,{error:"order_not_found"});
  if(order.status==="paid")return json(200,{credited:true,already_credited:true,coins:100});
  const tr=await fetch(base+"/v1/oauth2/token",{method:"POST",headers:{authorization:"Basic "+btoa(id+":"+secret),"content-type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials"});
  if(!tr.ok)return json(502,{error:"paypal_auth_failed"});const access=(await tr.json()).access_token;
  const cr=await fetch(base+"/v2/checkout/orders/"+encodeURIComponent(order.paypal_order_id)+"/capture",{method:"POST",headers:{authorization:"Bearer "+access,"content-type":"application/json"}});
  if(!cr.ok)return json(502,{error:"paypal_capture_failed"});const captured=await cr.json();
  const pu=captured.purchase_units?.[0],cap=pu?.payments?.captures?.[0],ref=pu?.custom_id;
  if(captured.status!=="COMPLETED"||cap?.status!=="COMPLETED"||ref!==order.id||String(cap.amount?.value)!==amount||String(cap.amount?.currency_code)!==currency)return json(409,{error:"captured_payment_did_not_match_order"});
  const rpc=await fetch(url+"/rest/v1/rpc/credit_valvet_paypal_coin_order",{method:"POST",headers:{apikey:service,authorization:"Bearer "+service,"content-type":"application/json"},body:JSON.stringify({p_order_id:order.id,p_paypal_capture_id:cap.id,p_paypal_event_id:"capture-api:"+cap.id})});
  if(!rpc.ok)return json(409,{error:"coin_credit_rejected"});return json(200,{credited:true,coins:100,result:await rpc.json()});
 }catch{return json(500,{error:"capture_processing_failed"});}
});
