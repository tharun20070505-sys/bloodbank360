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
 const [a,b]=await Promise.allSettled([notices(),Promise.any(['overpass-api.de','overpass.kumi.systems'].map(centres))]);
 res.setHeader('Cache-Control','public, max-age=60, s-maxage=600, stale-while-revalidate=300');
 res.status(200).json({checked:new Date().toISOString(),notices:a.value??null,centres:b.value??null})
}