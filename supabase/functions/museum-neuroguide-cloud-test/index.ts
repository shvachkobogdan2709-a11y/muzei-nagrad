import catalog from "./catalog.json" with {type:"json"};
import {prepare,renderSelection} from "./core.mjs";
const ORIGIN="https://shvachkobogdan2709-a11y.github.io";
const headers={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"authorization, apikey, content-type","Vary":"Origin","Cache-Control":"no-store","Content-Type":"application/json"};
const respond=(payload:unknown,status=200)=>new Response(JSON.stringify(payload),{status,headers});
function config(){
 const endpoint=Deno.env.get("MUSEUM_AI_CHAT_URL"),key=Deno.env.get("MUSEUM_AI_KEY"),model=Deno.env.get("MUSEUM_AI_MODEL");
 if(Deno.env.get("MUSEUM_AI_ENABLED")!=="true"||!endpoint||!key||!model)return null;
 try{if(new URL(endpoint).protocol!=="https:")return null;}catch{return null;}
 return {endpoint,key,model};
}
async function quota(){
 const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),base=Deno.env.get("SUPABASE_URL");
 if(!service||!base)return false;
 try{
  const r=await fetch(base+"/rest/v1/rpc/museum_ai_take_quota",{method:"POST",headers:{apikey:service,Authorization:"Bearer "+service,"Content-Type":"application/json"},body:"{}",signal:AbortSignal.timeout(5000)});
  return r.ok&&(await r.json())===true;
 }catch{return false;}
}
Deno.serve(async(req)=>{
 if(req.headers.get("origin")&&req.headers.get("origin")!==ORIGIN)return respond({error:"forbidden"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 const cfg=config();
 if(req.method==="GET")return respond({ready:!!cfg,mode:"cloud",catalogSize:Object.keys(catalog).length});
 if(req.method!=="POST")return respond({error:"method_not_allowed"},405);
 if(!cfg)return respond({error:"model_not_configured"},503);
 if(!req.headers.get("content-type")?.startsWith("application/json"))return respond({error:"invalid_content_type"},415);
 let body;try{const raw=await req.text();if(raw.length>1500)return respond({error:"too_large"},413);body=JSON.parse(raw);}catch{return respond({error:"invalid_request"},400);}
 const prepared=prepare(body,catalog);if(!prepared)return respond({error:"invalid_request"},400);
 if(!await quota())return respond({error:"quota_or_configuration"},429);
 try{
  const r=await fetch(cfg.endpoint,{method:"POST",headers:{Authorization:"Bearer "+cfg.key,"Content-Type":"application/json"},body:JSON.stringify({model:cfg.model,messages:prepared.messages,temperature:0,max_tokens:200}),signal:AbortSignal.timeout(18000),redirect:"error"});
  if(!r.ok)return respond({error:"model_unavailable"},503);
  const j=await r.json();
  const result=renderSelection(j.choices?.[0]?.message?.content,prepared,catalog);
  return result?respond(result):respond({error:"no_grounded_answer"},422);
 }catch{return respond({error:"model_unavailable"},503);}
});