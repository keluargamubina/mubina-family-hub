// Deploy as Supabase Edge Function: antam-buyback. No scheduled trigger.
const SOURCE = "https://api.zapi.ink/v1/finance:antam/buyback";
const ORIGIN = "https://keluargamubina.github.io";
const cors = {"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
function reply(data:unknown,status=200){return new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}})}
function parse(payload:any){
 const d=payload?.data;
 const norm=(v:unknown)=>typeof v==="string"?v.trim().toLowerCase():"";
 const safe=(v:unknown)=>typeof v==="string"&&/^[a-zA-Z0-9_:\- ]{1,60}$/.test(v)?v:typeof v;
 const keys=(v:any)=>v&&typeof v==="object"?Object.keys(v).filter(k=>/^[a-zA-Z0-9_]{1,50}$/.test(k)).slice(0,30).join(","):"none";
 const diagnostic=()=> " [project="+safe(payload?.project)+", metal="+safe(d?.metal)+", dataset="+safe(d?.dataset)+", currency="+safe(d?.currency)+", provider="+safe(d?.provider)+", data keys="+keys(d)+", root keys="+keys(payload)+"]";
 if(!["finance:antam","finance:antam:buyback"].includes(norm(payload?.project))||!d||typeof d!=="object"||Array.isArray(d))throw Error("Format Zapi tidak dikenali"+diagnostic());
 for(const [k,expected] of [["metal","gold"],["dataset","buyback"],["currency","idr"],["provider","antam"]]){
  if(d[k]!=null&&norm(d[k])!==expected)throw Error("Metadata Zapi berbeda: "+k+diagnostic());
 }
 const raw=d.pricePerGram;
 const price=typeof raw==="string"&&/^\d{6,8}$/.test(raw)?Number(raw):raw;
 if(!Number.isSafeInteger(price)||price<100000||price>100000000)throw Error("Nominal buyback tidak tersedia atau tidak valid"+diagnostic());
 const stamp=Date.parse(payload.timestamp);
 if(!Number.isFinite(stamp)||stamp>Date.now()+300000||Date.now()-stamp>86400000)throw Error("Data Zapi terlalu lama atau waktu tidak valid"+diagnostic());
 const date=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Makassar",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(stamp));
 return {price,price_date:date,source:SOURCE,fetched_at:new Date(stamp).toISOString(),date_kind:"provider_timestamp"};
}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{headers:cors});
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 if(req.headers.get("Origin")!==ORIGIN)return reply({error:"Origin not allowed"},403);
 const token=req.headers.get("Authorization");
 if(!token?.startsWith("Bearer "))return reply({error:"Login diperlukan"},401);
 try{
  const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_ANON_KEY");
  if(!url||!key)throw Error("Konfigurasi Supabase tidak tersedia");
  const authHeaders={Authorization:token,apikey:key};
  const user=await fetch(url+"/auth/v1/user",{headers:authHeaders,signal:AbortSignal.timeout(8000)});
  if(!user.ok)return reply({error:"Login tidak valid"},401);
  const u=await user.json();
  const member=await fetch(url+"/rest/v1/family_members?select=user_id&user_id=eq."+encodeURIComponent(u.id)+"&limit=1",{headers:authHeaders,signal:AbortSignal.timeout(8000)});
  if(!member.ok||!(await member.json()).length)return reply({error:"Akses keluarga diperlukan"},403);
  const apiKey=Deno.env.get("ZAPI_API_KEY");
  if(!apiKey)throw Error("Secret ZAPI_API_KEY belum tersedia");
  const response=await fetch(SOURCE,{headers:{"Accept":"application/json","x-api-key":apiKey},signal:AbortSignal.timeout(15000),redirect:"error"});
  if(!response.ok)throw Error("Zapi gagal (HTTP "+response.status+")");
  return reply(parse(await response.json()));
 }catch(e){const message=e instanceof Error?e.message:"Harga belum dapat diambil";console.error("ANTAM refresh failed:",message);return reply({error:message},502)}
});