import {MongoClient} from 'mongodb'
let client
async function directory(){
 const uri=process.env.MONGO_URI
 if(!uri){console.warn('Directory config missing');return null}
 client??=new MongoClient(uri,{maxPoolSize:3,serverSelectionTimeoutMS:3500,connectTimeoutMS:3000,socketTimeoutMS:4000})
 const rows=await client.db('bloodbank360').collection('public_centres').find(
 {published:true,district:'Coimbatore',verifiedAt:{$lte:new Date(),$gte:new Date(Date.now()-90*86400000)}},
 {projection:{_id:0,name:1,area:1,url:1,verifiedAt:1},maxTimeMS:2000}
 ).sort({verifiedAt:-1}).limit(100).toArray()
 return rows.flatMap(({name,area,url,verifiedAt})=>{
  if(typeof name!=='string'||typeof area!=='string'||!name.trim()||!area.trim()||typeof url!=='string'||!(verifiedAt instanceof Date))return []
  try{const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password)return []}catch{return []}
  return [{name:name.slice(0,100),area:area.slice(0,100),url,verifiedAt}]
 })
}
const district='https://coimbatore.nic.in/notice_category/announcements/';
async function notices(){
 const res=await fetch(district,{signal:AbortSignal.timeout(6500)});
 if(!res.ok) throw Error();
 const html=await res.text();
 if(!/Coimbatore/i.test(html)||!/<table/i.test(html))throw Error();
 return [...html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].flatMap(([,row])=>{
 const title=row.match(/<td[^>]*>([\s\S]*?)<\/td>/i)?.[1].replace(/<[^>]*>/g,' ').replace(/&#8211;|&ndash;/g,'–').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
 if(!title||!/blood.*(donation|camp|bank)/i.test(title))return [];
 const url=row.match(/https:\/\/cdn\.s3waas\.gov\.in\/[\w/.-]+\.pdf/i)?.[0]||district;
 return [{title:title.slice(0,180),url}];
 }).slice(0,5)
}
async function centres(host){
 const query='[out:json][timeout:6];nwr(10.88,76.84,11.18,77.15)["amenity"="blood_bank"];out center 80;';
 const res=await fetch('https://'+host+'/api/interpreter?data='+encodeURIComponent(query),{signal:AbortSignal.timeout(7800),headers:{'User-Agent':'BloodBank360/1.0 (+https://bloodbank360.vercel.app)'}});
 if(!res.ok)throw Error();
 const data=await res.json();
 if(data.remark)throw Error();
 if(!data.elements.length)throw Error();return {asOf:data.osm3s?.timestamp_osm_base,items:data.elements.flatMap(e=>{
 const p=e.center||e;
 if(!e.tags?.name||!Number.isFinite(p.lat)||!Number.isFinite(p.lon))return [];
 return [{name:e.tags.name,lat:p.lat,lon:p.lon,url:'https://www.openstreetmap.org/'+e.type+'/'+e.id}]
 })}
}
export default async(req,res)=>{
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({message:'Method not allowed'})}
 const [a,b,c]=await Promise.allSettled([notices(),Promise.any(['overpass-api.de','overpass.kumi.systems'].map(centres)),directory()]);
 if(c.status==='rejected'){
  const e=c.reason
  console.warn('Directory query failed',e?.name,e?.code,e?.cause?.code,e?.reason?.type,Array.from(e?.reason?.servers?.values?.()||[],s=>s.error?.cause?.code||s.error?.name))
 }
 res.setHeader('Cache-Control',[a,b,c].some(x=>x.status==='rejected'||x.value==null)?'no-store':'public, max-age=60, s-maxage=600');
 res.status(200).json({checked:new Date().toISOString(),directory:c.value??null,notices:a.value??null,centres:b.value??null})
}