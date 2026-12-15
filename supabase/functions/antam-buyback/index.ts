// Deploy as Supabase Edge Function: antam-buyback. No scheduled trigger.
const SOURCE = "https://www.logammulia.com/id/sell/gold?npwp=off";
const ORIGIN = "https://keluargamubina.github.io";
const cors = {"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
function reply(data:unknown,status=200){return new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}})}
function parse(html:string){
 const clean=html.replace(/<!--[\s\S]*?-->/g," ").replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi," ");
 const label=/Harga\s*(?:<[^>]+>\s*)*Buyback\s*:?/i.exec(clean);
 if(!label)throw Error("Label harga buyback tidak ditemukan");
 const section=clean.slice(label.index+label[0].length,label.index+label[0].length+2500);
 const stop=section.search(/Perubahan\s*(?:<[^>]+>\s*)*:/i);
 const pricePart=stop>=0?section.slice(0,stop):section.slice(0,1000);
 const plain=(s:string)=>s.replace(/<[^>]*>/g," ").replace(/&nbsp;|&#160;/gi," ").replace(/\s+/g," ").trim();
 const value=plain(pricePart).match(/Rp\s*([1-9]\d{0,2}(?:[.,]\d{3})+|\d{6,8})\b/i) || pricePart.match(/\bvalue\s*=\s*["'](?:Rp\s*)?([1-9]\d{0,2}(?:[.,]\d{3})+|\d{6,8})["']/i);
 if(!value)throw Error("Nominal buyback tidak dapat dibaca");
 const price=Number(value[1].replace(/[.,]/g,""));
 if(!Number.isSafeInteger(price)||price<100000||price>100000000)throw Error("Nominal harga tidak wajar");
 const text=plain(section);
 const date=text.match(/Perubahan Terakhir\s*:?\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/i);
 if(!date)throw Error("Tanggal harga resmi tidak ditemukan");
 const months:Record<string,number>={jan:1,feb:2,mar:3,apr:4,mei:5,may:5,jun:6,jul:7,agu:8,aug:8,sep:9,okt:10,oct:10,nov:11,des:12,dec:12};
 const month=months[date[2].slice(0,3).toLowerCase()];
 if(!month)throw Error("Bulan harga tidak dikenali");
 const priceDate=date[3]+"-"+String(month).padStart(2,"0")+"-"+date[1].padStart(2,"0");
 const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const age=(Date.parse(today)-Date.parse(priceDate))/86400000;
 if(!Number.isFinite(age)||age<0||age>7||new Date(priceDate).toISOString().slice(0,10)!==priceDate)throw Error("Tanggal harga tidak valid atau terlalu lama; harga lama dipertahankan");
 return {price,price_date:priceDate,source:SOURCE,fetched_at:new Date().toISOString()};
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
  const response=await fetch(SOURCE,{headers:{"Accept":"text/html","Cache-Control":"no-cache"},signal:AbortSignal.timeout(15000),redirect:"error"});
  if(!response.ok)throw Error("Situs ANTAM tidak dapat diakses (HTTP "+response.status+")");
  return reply(parse(await response.text()));
 }catch(e){const message=e instanceof Error?e.message:"Harga belum dapat diambil";console.error("ANTAM refresh failed:",message);return reply({error:message},502)}
});