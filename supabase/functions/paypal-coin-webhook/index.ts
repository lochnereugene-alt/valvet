import { paypalApiBaseUrl } from "../_shared/paypal-environment.ts";
import { normalizePayPalOrderReference } from "../_shared/paypal-order-reference.ts";
const json=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json"}});
async function token(base:string,id:string,secret:string){const r=await fetch(base+"/v1/oauth2/token",{method:"POST",headers:{authorization:"Basic "+btoa(id+":"+secret),"content-type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials"});if(!r.ok)throw new Error("paypal_auth_failed");return(await r.json()).access_token as string;}
Deno.serve(async(req:Request)=>{
 if(req.method!=="POST")return json(405,{error:"method_not_allowed"});
 const base=paypalApiBaseUrl(Deno.env.get("PAYPAL_ENVIRONMENT"));
 if(!base)return json(503,{error:"paypal_sandbox_only"});
 const id=Deno.env.get("PAYPAL_CLIENT_ID"),secret=Deno.env.get("PAYPAL_CLIENT_SECRET"),hook=Deno.env.get("PAYPAL_WEBHOOK_ID"),url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),amount=Deno.env.get("VALVET_100_COIN_AMOUNT"),currency=Deno.env.get("VALVET_100_COIN_CURRENCY");
 if(!id||!secret||!hook||!url||!key||!amount||!currency)return json(503,{error:"webhook_not_configured"});
 let event:any;try{event=await req.json()}catch{return json(400,{error:"invalid_json"})}
 const h=req.headers,payload={auth_algo:h.get("paypal-auth-algo"),cert_url:h.get("paypal-cert-url"),transmission_id:h.get("paypal-transmission-id"),transmission_sig:h.get("paypal-transmission-sig"),transmission_time:h.get("paypal-transmission-time"),webhook_id:hook,webhook_event:event};
 if(Object.values(payload).some(v=>!v))return json(400,{error:"missing_signature_headers"});
 try{
  const access=await token(base,id,secret),vr=await fetch(base+"/v1/notifications/verify-webhook-signature",{method:"POST",headers:{authorization:"Bearer "+access,"content-type":"application/json"},body:JSON.stringify(payload)});
  if(!vr.ok)return json(502,{error:"verification_unavailable"});if((await vr.json()).verification_status!=="SUCCESS")return json(401,{error:"signature_not_verified"});
  if(event.event_type!=="PAYMENT.CAPTURE.COMPLETED")return json(200,{received:true,ignored:true});
  const cap=event.resource??{},ref=normalizePayPalOrderReference(cap.custom_id)??normalizePayPalOrderReference(cap.invoice_id),amt=cap.amount??{};
  if(!ref||typeof cap.id!=="string")return json(202,{received:true,credited:false,reason:"missing_order_reference"});
  if(cap.status!=="COMPLETED"||String(amt.value)!==amount||String(amt.currency_code)!==currency)return json(202,{received:true,credited:false,reason:"amount_currency_or_status_mismatch"});
  const r=await fetch(url+"/rest/v1/rpc/credit_valvet_paypal_coin_order",{method:"POST",headers:{apikey:key,authorization:"Bearer "+key,"content-type":"application/json"},body:JSON.stringify({p_order_id:ref,p_paypal_capture_id:cap.id,p_paypal_event_id:String(event.id??cap.id)})});
  if(!r.ok)return json(409,{error:"coin_credit_rejected"});return json(200,{received:true,result:await r.json()});
 }catch{return json(502,{error:"webhook_processing_failed"})}
});
