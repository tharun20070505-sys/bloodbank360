import React,{useEffect,useState,useRef} from 'react'
import {Link} from 'react-router-dom'
import {ArrowUpRight,ArrowRight,MapPin,Phone,RefreshCw,LocateFixed,CalendarDays,Search,Droplet,Building2} from 'lucide-react'
const stock='https://www.eraktkosh.mohfw.gov.in/BLDAHIMS/bloodbank/stockAvailability.cnt'
const district='https://coimbatore.nic.in/notice_category/announcements/'
const fixed=[
{name:'PSG Hospitals Blood Bank',area:'Peelamedu',url:'https://www.psghospitals.com/facilities/blood-bank/'},
{name:'Ganga Hospital Blood Centre',area:'Mettupalayam Road, Saibaba Kovil',url:'https://mail.gangahospital.com/blood_bank'}]
function distance(p,x){
 const rad=Math.PI/180
 return 12742*Math.asin(Math.sqrt(Math.sin((x.lat-p.latitude)*rad/2)**2+Math.cos(x.lat*rad)*Math.cos(p.latitude*rad)*Math.sin((x.lon-p.longitude)*rad/2)**2))
}
const css=`
body:has(.bb)>div[style*="maroon"]{display:none}
.bb{--red:#ba123c;--ink:#241a28;background:#faf8f6;color:var(--ink);min-height:100vh;font:16px/1.55 Inter,Arial,sans-serif;padding-bottom:85px}
.bb *{box-sizing:border-box;letter-spacing:normal}
.bb a,.bb button{display:inline-flex;gap:8px;align-items:center;color:var(--red);font:600 14px/1.4 Inter,Arial;text-decoration:none;cursor:pointer;background:none;border:none;padding:8px 0}
.bb a:hover,.bb button:hover{text-decoration:underline}
.bb svg{width:18px;height:18px;flex-shrink:0}
.bb .bbwrap{width:min(1160px,92%);margin:auto}
.bb nav,.bb .flex{display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap}
.bb nav{padding:20px 0}
.bb .brand{font:800 23px Outfit,Arial;letter-spacing:-1px;color:var(--ink);gap:0}
.bb .brand svg{height:32px;width:32px;margin-right:6px;color:var(--red)}
.bb .brand span{color:var(--red)}
.bb nav a{color:var(--ink)}
.bb .bbhero{position:relative;overflow:hidden;border-radius:30px;padding:clamp(28px,5vw,68px);background:linear-gradient(115deg,#640d30,#bd123e 75%,#e64257);color:white}
.bb .art{position:absolute;width:43%;height:100%;right:1%;top:0;pointer-events:none}
.bb h1,.bb h2,.bb h3{color:inherit;font-family:Outfit,Arial;margin:0;line-height:1.12}
.bb h1{font-size:clamp(42px,5.4vw,78px);font-weight:700;letter-spacing:-.045em;margin:19px 0}
.bb h2{font-size:29px;letter-spacing:-1px}
.bb h3{font-size:19px}
.bb .bbhero p{max-width:52%;color:#ffe5eb;font-size:17px;margin:0 0 20px}
.bb .label{display:flex;align-items:center;gap:7px;font-size:11px;font-weight:700;letter-spacing:1.8px;text-transform:uppercase}
.bb .action{background:white;color:#971333;padding:15px 19px;border-radius:12px;margin:5px 15px 5px 0}
.bb .white{color:white}
.bb .bbgrid{display:grid;grid-template-columns:1.55fr 1fr;align-items:start;gap:22px;margin-top:24px}
.bb .panel{background:white;border:1px solid #e9e3e4;border-radius:22px;padding:26px;min-width:0}
.bb .panel p,.bb .note{font-size:14px;color:#665e69;margin:9px 0 15px}
.bb .line{border-top:1px solid #eee7e7;padding-top:19px;margin-top:18px}
.bb .line p{margin:5px 0}
.bb .field{display:flex;align-items:center;gap:9px;padding:0 12px;background:#faf8f7;border:1px solid #ded7d8;border-radius:10px;margin:14px 0}
.bb input{border:none;background:none;width:100%;padding:12px 0;color:var(--ink);font:inherit}
.bb .pill{background:#fff0f2;border-radius:12px;padding:11px;color:#931333}
.bb .stack{display:grid;gap:20px}
.bb .note{padding-top:22px}
.bb .rowTitle{display:flex;align-items:center;gap:9px}
.bb .rowTitle svg{color:var(--red)}
@media(max-width:820px){.bb .bbgrid{grid-template-columns:1fr}.bb .art{opacity:.18;right:-10%;width:65%}.bb .bbhero>*:not(svg){position:relative}.bb .bbhero p{max-width:100%}.bb .panel{padding:20px}.bb nav,.bb .flex{gap:10px}.bb .toplinks{width:100%}.bb .bbhero{padding:26px 20px}.bb .brand{font-size:22px}}
`
export default function Community(){
 const [data,set]=useState(null),[busy,wait]=useState(true),[q,search]=useState(''),[pos,locate]=useState(null),[msg,say]=useState('')
 const watch=useRef(null)
 const [group,setGroup]=useState(''),[range,setRange]=useState(60)
 const [locActive,setLocActive]=useState(false)
 function stop(){if(watch.current!=null)navigator.geolocation.clearWatch(watch.current);watch.current=null;setLocActive(false);locate(null);say('')}
 async function refresh(){
 wait(true)
 try{const res=await fetch('/api/community',{signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error();const d=await res.json();if(!d.checked)throw Error();set(d)}
 catch{set(null)}finally{wait(false)}
 }
 useEffect(()=>{refresh();let id=setInterval(()=>{if(!document.hidden)refresh()},600000);return()=>{clearInterval(id);stop()}},[])
 function track(){
 if(watch.current!=null)return stop()
 if(!navigator.geolocation)return say('Location unavailable. Search by name instead.')
 setLocActive(true);say('Waiting for location permission…')
 watch.current=navigator.geolocation.watchPosition(p=>{locate(p.coords);say('Distances update as you move. Straight-line estimates only.')},()=>{stop();say('Location unavailable. Search by name instead.')},{timeout:15000,maximumAge:30000})
 }
 const places=[...(data?.directory||[]).map(x=>({...x,source:'Reviewed directory'})),...(data?.centres?.items||[]).map(x=>({...x,source:'Community map · unverified'})),...fixed.map(x=>({...x,source:'Hospital website link'}))].filter((x,i,a)=>a.findIndex(y=>y.url===x.url)===i).filter(x=>(x.name+' '+(x.area||'')).toLowerCase().includes(q.trim().toLowerCase())).map(x=>({...x,km:pos&&Number.isFinite(x.lat)&&Number.isFinite(x.lon)?distance(pos,x):Infinity})).filter(x=>!Number.isFinite(x.km)||x.km<=range).sort((a,b)=>a.km-b.km)
 const date=s=>new Date(s).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'})+' IST'
 return <div className="bb"><style>{css}</style><div className="bbwrap">
 <nav><Link to="/" className="brand"><Droplet fill="currentColor"/>BloodBank<span>360</span></Link><div className="flex toplinks"><a href="#centres">Centres</a><a href="#camps">Camps</a><Link to="/demo">Explore demo <ArrowRight/></Link></div><a href="tel:1910" className="pill"><Phone/>Blood info · 1910</a></nav>
 <div className="bbhero">
 <svg className="art" viewBox="0 0 420 400" aria-hidden="true">
 <defs><pattern id="dots" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="1.3" fill="#fff" opacity=".25"/></pattern><linearGradient id="blood" x2="0" y2="1"><stop stopColor="#ff5362"/><stop offset="1" stopColor="#940329"/></linearGradient></defs>
 <circle cx="218" cy="203" r="187" fill="url(#dots)"/><circle cx="218" cy="203" r="156" fill="#ffbac8" opacity=".17"/>
 <path d="M185 292 C165 400 355 391 345 285 S405 188 460 200" fill="none" stroke="#ffd8d9" strokeWidth="9"/>
 <g transform="rotate(11 210 200)"><rect x="191" y="273" width="29" height="43" rx="7" fill="#ffe1e1"/><rect x="121" y="54" width="179" height="236" rx="32" fill="#ffe6e7" stroke="#fff" strokeWidth="5"/><rect x="185" y="65" width="51" height="10" rx="5" fill="#bf2344"/>
 <path d="M132 119 Q170 93 210 113 T289 110 V253 Q289 278 263 278 H158 Q132 278 132 253Z" fill="url(#blood)"/>
 <path d="M210 235 C122 181 186 143 210 176 C234 143 298 181 210 235" fill="#fff7ed"/></g></svg>
 <div className="label"><MapPin/>Coimbatore · Tamil Nadu</div>
 <h1>Find a centre.<br/>Check blood stock.</h1>
 <p>Search local blood centres here. Check availability on India’s e‑RaktKosh portal and call the centre to confirm before travelling.</p>
 <a className="action" href={stock}>Check stock on e‑RaktKosh <ArrowUpRight/></a><a className="white" href="#centres">Browse centres ↓</a></div>
 <div className="panel" style={{marginTop:20}} role="note"><h3>Important: confirm before you travel</h3><p>This independent student project is a directory, not an emergency service. Stock and donor eligibility must be confirmed by an authorized blood centre. In a medical emergency, contact your treating hospital or local emergency services immediately. Do not delay treatment while searching.</p><label htmlFor="requiredGroup" style={{fontWeight:600}}>Blood group to check on the official portal</label><div className="flex"><select id="requiredGroup" value={group} onChange={e=>setGroup(e.target.value)} style={{padding:10,border:'1px solid #ded7d8',borderRadius:8}}><option value="">Select prescribed group</option>{['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(g=><option key={g}>{g}</option>)}</select><a href={stock}>Open official stock checker <ArrowUpRight/></a></div>{group&&<p role="status">Select {group} and the component prescribed by your hospital on e-RaktKosh. Availability is not checked by this website.</p>}</div>
 <div className="bbgrid"><section className="panel" id="centres">
 <div className="flex"><h2>Blood centres</h2><button disabled={busy} onClick={refresh}><RefreshCw/>{busy?'Checking…':'Refresh'}</button></div>
 <p>Directory only. No live inventory or donor information is displayed.</p>
 <label className="field"><Search/><input aria-label="Search by centre or area" placeholder="Search by centre or area" value={q} onChange={e=>search(e.target.value)}/></label>
 {data?.centres?.items?.length>0?<><button onClick={track}><LocateFixed/>{locActive?'Stop location':'Sort mapped centres by distance'}</button><p aria-live="polite">{msg||'Your position stays on this device.'}</p></>:!busy&&<p>Map listings are unavailable. Use the centre links below.</p>}
 {pos&&<div><label htmlFor="range">Maximum mapped distance: {range} km</label><select id="range" value={range} onChange={e=>setRange(Number(e.target.value))} style={{marginLeft:8,padding:8}}>{[5,15,30,60].map(k=><option key={k} value={k}>{k} km</option>)}</select><p>Centres without map coordinates remain listed separately as distance unknown. Distances are straight-line estimates, not travel times.</p></div>}
 <p role="status">{places.length} {places.length===1?"centre":"centres"} {q?"matching your search":"in the directory"}</p>{places.map(x=><div key={x.url} className="line"><div className="rowTitle"><Building2/><h3>{x.name}</h3></div><p>{x.verifiedAt && <span>Reviewed {date(x.verifiedAt)} · </span>}{x.area||'Community map listing'} · {x.source}{Number.isFinite(x.km)?' · '+x.km.toFixed(1)+' km':pos?' · Distance unknown':''}</p><a href={x.url}>{x.source==='Community map · unverified'?'OpenStreetMap':'Centre website'} <ArrowUpRight/></a>　<a href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(x.lat?x.lat+','+x.lon:x.name+' Coimbatore')}>Map <MapPin/></a></div>)}
 {!places.length&&<p>No matches. <button onClick={()=>search('')}>Clear search</button></p>}
 </section><div className="stack"><section id="camps" className="panel"><div className="rowTitle"><CalendarDays/><h2>Donation camps</h2></div>
 <p>Coimbatore district announcements. Dates are tentative. Confirm with the organiser.</p>
 {data?.notices?.length?data.notices.map(n=><a key={n.title} href={n.url}>{n.title}<ArrowUpRight/></a>):<p>{busy?'Checking district notices…':data?.notices?'No matching notice found.':'District feed unavailable.'}</p>}
 <div className="line"><a href={district}>District announcements <ArrowUpRight/></a></div></section>
 <section className="panel"><h2>Data sources</h2><div className="line" aria-live="polite">{[["District notices",data?.notices],["Centre database",data?.directory],["Map listings",data?.centres]].map(([label,value])=><div key={label} className="flex" style={{paddingBottom:10,fontSize:14}}><strong>{label}</strong><span style={{background:value?"#def6ed":"#f3efeb",color:value?"#155943":"#574a44",padding:"3px 10px",borderRadius:20}}>{busy?"Checking":value?"Loaded":"Unavailable"}</span></div>)}</div><p aria-live="polite">{data?.centres?'Map data · '+date(data.centres.asOf||data.checked):''}</p>
 {data?.notices&&<p>District notices checked {date(data.checked)}</p>}
 <p>Public feeds refresh every 10 minutes while this page is visible. Map entries are community maintained and may be incomplete.</p>
 <p>Built-in hospital links are reference links, not evidence of partnership or live stock. No patient or donor records are shown.</p><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors ↗</a><br/><a href="https://coimbatore.nic.in/helpline/">District helpline directory ↗</a></section></div></div>
 <section className="panel" style={{marginTop:22}}><h2>Project validation</h2><p>Prototype and public directory stage. Hospital adoption, successful transfusions, and search-time improvements have not been independently measured. The project is seeking authorized healthcare partners for controlled validation.</p><a href="https://github.com/tharun20070505-sys/bloodbank360">Source code and project evidence <ArrowUpRight/></a></section><div className="note">BloodBank 360 is an independent student project. It cannot reserve blood or dispatch emergency help. <Link to="/demo">View the simulated workflow →</Link></div></div></div>
}
