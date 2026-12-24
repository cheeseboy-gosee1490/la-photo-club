import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArrowLeft, ArrowUpRight, BookOpen, Camera, Check, ChevronDown, ChevronLeft, ChevronRight, Download, Image as ImageIcon, Plus, Printer, Sparkles, Upload, X, Moon, Sun } from "lucide-react";
import { jsPDF } from "jspdf";
import "./styles.css";

const days = [
 {id:1,title:"The City",subtitle:"A first impression",intro:"Find the big, unmistakable moments that make this place feel like nowhere else.",challenges:[
 ["Palm reader","A classic LA palm tree shot.","Look for a single palm against a big open sky. Give it room to breathe."],
 ["American muscle","An American car you wouldn't see at home.","A parked classic, a huge pickup or something gloriously oversized."],
 ["Movie still","Something that looks like it belongs in a film.","Frame an ordinary moment as if the opening credits are about to roll."],
 ["Above it all","A photograph of the city from above.","Find a rooftop, hill, car park or lookout and let the city stretch out."],
 ["Say it in neon","The most interesting sign you can find.","Old lettering, faded paint, glowing neon. Let the sign do the talking."],
 ["Dream address","A house you'd love to live in.","Photograph the details that make you imagine living there."],
 ["Wildflower","Something beautiful growing somewhere unexpected.","A tiny bit of nature in a crack, on a wall or beside the road."],
 ["Made in America","A photograph with a distinctly American feel.","A diner, gas station, flag, drive-through or wide suburban street."],
 ["Chasing light","The best use of sunlight you can find.","Look for hard shadows, bright patches and warm late-afternoon light."],
 ["A passing moment","A stranger captured naturally (respectfully).","A candid-feeling street scene. Keep a respectful distance and avoid intrusive close-ups."]
 ]},
 {id:2,title:"The Details",subtitle:"Look a little closer",intro:"Today is about the little things. Slow down, notice the edges and look twice.",challenges:[
 ["First coffee","The perfect coffee shop photograph.","Capture the atmosphere, not just the cup. Find a little corner of the place."],
 ["Lunch break","The most photogenic food you eat.","Get close. Notice the colours, textures and light on the table."],
 ["Wall story","The best piece of street art.","Find a mural, sticker, painted shutter or tiny piece of visual chaos."],
 ["Come on in","An interesting doorway.","Look for colour, symmetry, worn paint or a doorway with a story."],
 ["Palm shadows","Shadows cast by palm trees.","Let the shadows become the subject. Try shooting straight down."],
 ["Unspoken","Something that tells a story without using words.","A left-behind object, an empty chair, a handwritten note. Make us wonder."],
 ["Colour study","Two colours that look brilliant together.","Compose the frame around a colour pairing you love."],
 ["Double take","A reflection in a window.","Mix the world outside with something reflected in the glass."],
 ["Window shopping","The most interesting shopfront.","Find a display, sign or window that makes you stop walking."],
 ["Nearly missed it","Something you almost walked past.","Your smallest, strangest or most unexpected find of the day."]
 ]},
 {id:3,title:"The Feeling",subtitle:"Make it yours",intro:"The last day. Forget the checklist for a minute and make pictures that feel like your trip.",challenges:[
 ["Album cover","Recreate a photograph you've seen on an album cover.","Borrow the mood or composition of a favourite record sleeve."],
 ["The Pacific","Capture the Pacific Ocean.","A wide view, a detail of the waves or the edge where sea meets sky."],
 ["After hours","Take a photograph after dark.","Neon, headlights, lit windows or the quiet of a late-night street."],
 ["A little piece of home","Something that reminds you of home.","It could be a colour, a familiar object or a feeling. Make the connection yours."],
 ["New angle","A photograph from an unusual perspective.","Get low, look up, shoot through something or find a surprising viewpoint."],
 ["Another movie still","A scene that looks like a movie still.","Think about foreground, background and the feeling just before something happens."],
 ["In good company","A photograph of someone you love (or yourself).","A portrait that feels natural. A smile is optional."],
 ["Golden memory","Your favourite moment of the trip.","Photograph the moment, object or place you want to remember most."],
 ["One colour","Take a photograph where one colour dominates.","Build the frame around one colour. Let everything else play a supporting role."],
 ["The keeper","Your photograph of the entire trip – the one you'd print.","No rules. This is the picture that says Los Angeles to you."]
 ]}
];
const bonus=[["The accidental postcard","Find a view that could be printed on a postcard."],["Tiny details","Photograph something smaller than your palm."],["The long way round","Take a picture down a street you've never walked before."],["A perfect stranger","Find an interesting silhouette."],["Last roll","Take one final picture without looking at the screen."]];
const DB="la-photo-club-v2", STORE="photos";
function dbOpen(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE,{keyPath:"id"});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function allPhotos(){const db=await dbOpen();return new Promise((res,rej)=>{const r=db.transaction(STORE).objectStore(STORE).getAll();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
async function putPhoto(p){const db=await dbOpen();return new Promise((res,rej)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).put(p);tx.oncomplete=res;tx.onerror=()=>rej(tx.error);});}
async function removePhoto(id){const db=await dbOpen();return new Promise((res,rej)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).delete(id);tx.oncomplete=res;tx.onerror=()=>rej(tx.error);});}
const progressKey="la-photo-club-checks-v2";

async function photoBlobToJpeg(blob){
 let bitmap;
 try { bitmap=await createImageBitmap(blob); }
 catch {
  const src=URL.createObjectURL(blob);
  try {
   bitmap=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src;});
  } finally { URL.revokeObjectURL(src); }
 }
 const canvas=document.createElement("canvas");
 const scale=Math.min(1,2200/Math.max(bitmap.width,bitmap.height));
 canvas.width=Math.max(1,Math.round(bitmap.width*scale));
 canvas.height=Math.max(1,Math.round(bitmap.height*scale));
 const ctx=canvas.getContext("2d");
 ctx.fillStyle="#f3eee4";ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
 if(bitmap.close)bitmap.close();
 return {data:canvas.toDataURL("image/jpeg",0.9),width:canvas.width,height:canvas.height};
}

function App(){
 const [screen,setScreen]=useState("home"),[day,setDay]=useState(1),[selected,setSelected]=useState(null);
 const [night,setNight]=useState(()=>localStorage.getItem("lapc-night-mode")==="true");
 useEffect(()=>{localStorage.setItem("lapc-night-mode",String(night));},[night]);
 const [photos,setPhotos]=useState([]),[checks,setChecks]=useState(()=>{try{return JSON.parse(localStorage.getItem(progressKey)||"{}")}catch{return {}}});
 const [toast,setToast]=useState(""),[lightbox,setLightbox]=useState(null),[urls,setUrls]=useState({});
 const [bookTitle,setBookTitle]=useState("Los Angeles — A Photo Journal");
 const [exporting,setExporting]=useState(false);
 const [uploadTarget,setUploadTarget]=useState(null);
 const picker=useRef(null),bulkPicker=useRef(null);
 useEffect(()=>{allPhotos().then(setPhotos).catch(()=>notify("Photo storage isn't available in this browser."));},[]);
 useEffect(()=>{localStorage.setItem(progressKey,JSON.stringify(checks));},[checks]);
 useEffect(()=>{const u={};photos.forEach(p=>u[p.id]=URL.createObjectURL(p.blob));setUrls(u);return()=>Object.values(u).forEach(URL.revokeObjectURL);},[photos]);
 const notify=(s)=>{setToast(s);setTimeout(()=>setToast(""),2600)};
 const count=Object.values(checks).filter(Boolean).length, total=30;
 const challengeId=(d,i)=>`${d}-${i}`;
 const findPhoto=(id)=>photos.find(p=>p.challengeId===id);
 const done=(id)=>!!checks[id]||!!findPhoto(id);
 const setDone=(id,v)=>setChecks(p=>({...p,[id]:v}));
 const openChallenge=(d,i)=>{setSelected({d,i,id:challengeId(d,i)});setDay(d);setScreen("challenge");};
 const chooseFile=(target)=>{setUploadTarget(target);picker.current?.click();};
 const onSingle=async(e)=>{const f=e.target.files?.[0];if(!f||!uploadTarget)return;const old=findPhoto(uploadTarget.id);if(old)await removePhoto(old.id);const p={id:`${uploadTarget.id}-${Date.now()}`,challengeId:uploadTarget.id,day:uploadTarget.day,title:uploadTarget.title,blob:f,created:Date.now()};await putPhoto(p);setPhotos(await allPhotos());setDone(uploadTarget.id,true);setUploadTarget(null);e.target.value="";notify("Photograph added to your journal.");};
 const onBulk=async(e)=>{const fs=Array.from(e.target.files||[]);if(!fs.length)return;for(const f of fs){await putPhoto({id:`inbox-${Date.now()}-${Math.random().toString(36).slice(2)}`,challengeId:null,day:null,title:f.name,blob:f,created:Date.now()});}setPhotos(await allPhotos());e.target.value="";notify(`${fs.length} photo${fs.length===1?"":"s"} added to your photo inbox.`);};
 const assign=async(photo,id)=>{const [d,i]=id.split("-").map(Number);const old=findPhoto(id);if(old)await removePhoto(old.id);const next={...photo,challengeId:id,day:d,title:days[d-1].challenges[i][0]};await putPhoto(next);setPhotos(await allPhotos());setDone(id,true);notify("Photo matched to its challenge.");};
 const del=async(p)=>{await removePhoto(p.id);setPhotos(await allPhotos());setLightbox(null);notify("Photograph removed.");};
 const mapped=photos.filter(p=>p.challengeId),inbox=photos.filter(p=>!p.challengeId);
 const assignedChallengeIds=new Set(mapped.map(p=>p.challengeId));
 const exportPhotoBook=async()=>{
  if(exporting)return;
  setExporting(true);notify("Building your photo journal…");
  try{
   const pdf=new jsPDF({orientation:"portrait",unit:"mm",format:"a4",compress:true});
   const W=210,H=297;
   const C={ink:[19,27,45],cream:[25,34,54],paper:[34,45,68],coral:[255,126,99],orange:[255,174,105],yellow:[255,211,112],blue:[103,183,211],green:[132,177,139],pink:[241,145,169],muted:[207,211,218]};
   const fill=(c)=>pdf.setFillColor(...c), text=(c)=>pdf.setTextColor(...c);
   // Render text with the exact web fonts used by the site, then place it sharply in the PDF.
   await document.fonts.load('700 32px "Lilita One"');
   await document.fonts.load('700 16px "Nunito Sans"');
   await document.fonts.load('400 16px "Nunito Sans"');
   const drawText=(value,x,y,size,color=C.ink,font="Nunito Sans",weight="400",align="left")=>{
    const str=String(value),scale=3,canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
    ctx.font=`${weight} ${size*scale}px "${font}"`;
    const width=Math.max(2,Math.ceil(ctx.measureText(str).width+8));
    const height=Math.ceil(size*scale*1.65);
    canvas.width=width;canvas.height=height;
    const c=canvas.getContext("2d");c.font=`${weight} ${size*scale}px "${font}"`;c.textBaseline="middle";
    c.fillStyle=`rgb(${color.join(",")})`;c.textAlign=align==="center"?"center":align==="right"?"right":"left";
    c.fillText(str,align==="center"?width/2:align==="right"?width-4:4,height/2);
    const mm=25.4/(72*scale),w=width*mm,h=height*mm;
    pdf.addImage(canvas.toDataURL("image/png"),"PNG",align==="center"?x-w/2:align==="right"?x-w:x,y-h/2,w,h,undefined,"FAST");
   };
   const label=(t,x,y,color=C.muted,size=7)=>drawText(String(t).toUpperCase(),x,y,size,color,"Nunito Sans","800");
   const wrap=(t,x,y,max,size,color=C.ink,font="Nunito Sans",leading=1.25)=>{
    const scale=3,canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
    ctx.font=`400 ${size*scale}px "${font}"`;
    const words=String(t).split(/\\s+/),lines=[];let line="";
    for(const word of words){const test=line?line+" "+word:word;if(ctx.measureText(test).width>max/(25.4/(72*scale))&&line){lines.push(line);line=word;}else line=test;}
    if(line)lines.push(line);
    lines.forEach((ln,i)=>drawText(ln,x,y+i*size*leading,size,color,font,"400"));
    return lines.length;
   };
   const heading=(t,x,y,size,color=C.ink,align="left")=>drawText(t,x,y,size,color,"Lilita One","400",align);
   const bodyText=(t,x,y,size,color=C.ink,align="left")=>drawText(t,x,y,size,color,"Nunito Sans","400",align);
   const fitImage=(data,iw,ih,x,y,w,h)=>{const r=Math.min(w/iw,h/ih);const dw=iw*r,dh=ih*r;pdf.addImage(data,"JPEG",x+(w-dw)/2,y+(h-dh)/2,dw,dh,undefined,"FAST");};
   const footer=(n,chapter)=>{pdf.setDrawColor(220,211,195);pdf.setLineWidth(.3);pdf.line(16,280,194,280);label("LA PHOTO CLUB  ·  LOS ANGELES",16,286,C.muted,6);label(chapter,194,286,C.coral,6);drawText(String(n).padStart(2,"0"),194,292,7,C.muted,"Nunito Sans","400","right");};
   // Cover — a cleaner, editorial Los Angeles postcard
   fill(C.ink);pdf.rect(0,0,W,H,"F");
   label("LA PHOTO CLUB",17,20,[245,232,205],8);label("VOL. 01",193,20,[245,232,205],8);
   // Simple, solid sunset disc — no concentric rings
   fill(C.yellow);pdf.circle(145,91,37,"F");
   // Distant hills and a pared-back LA skyline
   fill(C.blue);pdf.triangle(0,157,70,117,135,157,"F");
   fill(C.paper);pdf.triangle(88,157,145,119,210,157,"F");
   fill(C.ink);pdf.rect(0,157,210,28,"F");
   fill(C.blue);pdf.rect(12,139,13,18,"F");pdf.rect(29,130,17,27,"F");
   pdf.rect(51,143,11,14,"F");pdf.rect(69,134,18,23,"F");
   pdf.rect(94,145,12,12,"F");pdf.rect(113,136,15,21,"F");
   pdf.rect(174,139,12,18,"F");pdf.rect(190,130,9,27,"F");
   // One elegant palm silhouette instead of the confusing stick figures
   pdf.setDrawColor(...C.green);pdf.setLineWidth(2.4);
   pdf.line(48,165,54,111);
   pdf.setLineWidth(1.8);
   pdf.line(54,111,31,99);pdf.line(54,111,35,85);pdf.line(54,111,57,81);
   pdf.line(54,111,77,88);pdf.line(54,111,83,105);
   pdf.line(54,111,26,110);pdf.line(54,111,80,119);
   // Fine horizon detail
   pdf.setDrawColor(...C.yellow);pdf.setLineWidth(.7);pdf.line(15,185,195,185);
   fill(C.yellow);pdf.roundedRect(17,196,57,12,2,2,"F");
   label("LOS ANGELES",45.5,202,C.ink,7);
   heading("Georgia’s LA",17,231,32,[245,232,205]);
   heading("adventure.",17,254,32,[245,232,205]);
   label("THIRTY FRAMES  ·  THREE DAYS  ·  ONE LITTLE ADVENTURE",17,269,C.orange,7);
   bodyText("A little photographic journal",17,281,9,[238,226,205]);
   // Introduction
   pdf.addPage();fill(C.yellow);pdf.rect(0,0,W,H,"F");fill(C.paper);pdf.roundedRect(12,12,186,273,4,4,"F");
   label("A PERSONAL PHOTO JOURNAL",24,45,C.coral,8);
   heading("Los Angeles,",24,75,31,[245,232,205]);heading("through her lens.",24,91,31,[245,232,205]);
   wrap("Thirty prompts. Three days. A collection of moments, details and unexpected discoveries.",24,105,150,13,[220,224,230],"normal",1.4);
   fill(C.coral);pdf.roundedRect(24,145,162,31,3,3,"F");label(`${photos.filter(p=>p.challengeId).length} PHOTOGRAPHS IN THE COLLECTION`,34,163,C.paper,8);
   label("THE CITY  /  THE DETAILS  /  THE FEELING",24,260,C.yellow,7);
   // Chapters and frames
   let page=3;
   const chapterColors=[C.blue,C.orange,C.pink];
   for(const d of days){
    pdf.addPage();page++;
    const cc=chapterColors[d.id-1];fill(cc);pdf.rect(0,0,W,H,"F");
    fill(C.ink);pdf.circle(166,83,39,"F");fill(C.yellow);pdf.circle(166,83,27,"F");
    label(`CHAPTER 0${d.id}`,18,28,C.paper,8);
    heading(d.title,18,142,37,C.ink);
    bodyText(d.subtitle,18,155,13,C.paper);
    pdf.setDrawColor(...C.ink);pdf.setLineWidth(1);pdf.line(18,174,192,174);
    wrap(d.intro,18,190,150,12,C.ink,"normal",1.35);
    label("TEN FRAMES  ·  ONE CITY",18,265,C.ink,7);
    for(let i=0;i<d.challenges.length;i++){
     const c=d.challenges[i],p=photos.find(q=>q.challengeId===`${d.id}-${i}`);
     // Only include challenge pages that have an assigned photograph.
     if(!p)continue;
     pdf.addPage();page++;
     fill(C.cream);pdf.rect(0,0,W,H,"F");
     fill(cc);pdf.roundedRect(14,13,182,9,2,2,"F");
     label(`0${String(i+1).padStart(2,"0")}   /   THE ${d.title.toUpperCase()}`,18,19,C.ink,6.5);
     fill(C.paper);pdf.roundedRect(14,29,182,194,2,2,"F");
     if(p?.blob){
      try{const im=await photoBlobToJpeg(p.blob);fitImage(im.data,im.width,im.height,18,33,174,186);}
      catch{fill([38,48,69]);pdf.rect(18,33,174,186,"F");label("IMAGE COULD NOT BE READ",24,125,C.muted,8);}
     }else{
      fill([38,48,69]);pdf.roundedRect(18,33,174,186,2,2,"F");
      fill(cc);pdf.circle(105,112,18,"F");label("PHOTO TO COME",105,146,C.ink,8);
     }
     label(`PROMPT  ${String(i+1).padStart(2,"0")}`,17,239,C.coral,7);
     heading(c[0],17,252,23,[245,232,205]);
     wrap(c[1],17,261,170,9,C.muted,"normal",1.2);
     footer(page,d.title);
    }
   }
   pdf.addPage();fill(C.ink);pdf.rect(0,0,W,H,"F");
   label("THE END — OR JUST THE BEGINNING",18,75,C.yellow,8);
   heading("Keep looking.",18,132,34,[245,232,205]);heading("Keep collecting.",18,150,34,C.coral);
   label("LOS ANGELES  ·  LA PHOTO CLUB  ·  2026",18,265,C.yellow,7);
   pdf.save("Georgias-LA-Photo-Journal.pdf");
   notify("Your photo journal PDF is ready.");
  }catch(err){console.error(err);notify("Couldn't build the PDF. Please try again.");}
  finally{setExporting(false);}
 };

 const percent=Math.round(count/total*100);
 const startPrint=()=>{setScreen("book");setTimeout(()=>window.print(),500);};
 const bookPages=days.flatMap(d=>d.challenges.map((c,i)=>({d,i,c,p:findPhoto(challengeId(d.id,i))})));
 return <div className={`app-shell ${night?"night-mode":""}`}>
  <input ref={picker} className="hidden-input" type="file" accept="image/*" onChange={onSingle}/>
  <input ref={bulkPicker} className="hidden-input" type="file" accept="image/*" multiple onChange={onBulk}/>
  <header className="topbar no-print"><button className="brand" onClick={()=>setScreen("home")}><span className="brand-mark">LA<span>•</span>PC</span><span className="brand-name">PHOTO CLUB</span></button><div className="top-meta"><span className="live-dot"/> LOS ANGELES <span className="meta-divider">/</span> VOL. 01</div><button className="theme-toggle" onClick={()=>setNight(v=>!v)} aria-label={night?"Switch to day mode":"Switch to night mode"} title={night?"Switch to day mode":"Switch to night mode"}>{night?<Sun size={17}/>:<Moon size={17}/>}<span>{night?"DAY MODE":"NIGHT MODE"}</span></button></header>
  {screen==="home"&&<main>
   <section className="hero"><div className="hero-copy"><h1>Georgia’s<br/><em>LA adventure.</em></h1><p className="hero-desc">Thirty little things to find, frame and keep. Take the pictures on your new camera. Upload them when you're home. Make a book of it all.</p><button className="primary-button" onClick={()=>setScreen("hunt")}>Explore the challenges <ArrowUpRight size={17}/></button></div><div className="hero-art"><div className="sun-disc"/><div className="palm palm-one">♧</div><div className="palm palm-two">♧</div><div className="road-lines"/><div className="hero-stamp"><span>THE</span><strong>LOS<br/>ANGELES</strong><span>PHOTO DIARY</span></div></div></section>
   <section className="progress-section"><div className="section-heading"><div><span className="eyebrow">YOUR PHOTO JOURNAL</span><h2>The trip, in frames.</h2></div><span className="progress-number">{String(count).padStart(2,"0")}<small> / 30</small></span></div><div className="progress-track"><div style={{width:`${percent}%`}}/></div><div className="progress-caption"><span>{count?`${count} little moments collected.`:"Your first frame is waiting."}</span><span>{percent}% COMPLETE</span></div><div className="day-cards">{days.map(d=><button key={d.id} className={`day-card ${["terracotta","olive","blue"][d.id-1]}`} onClick={()=>{setDay(d.id);setScreen("hunt")}}><div className="day-card-top"><span>{d.title.toUpperCase()}</span><span>{d.challenges.filter((_,i)=>done(challengeId(d.id,i))).length}/10</span></div><div className="day-card-title">{d.title}</div><div className="day-card-sub">{d.subtitle}</div><div className="mini-track"><i style={{width:`${d.challenges.filter((_,i)=>done(challengeId(d.id,i))).length*10}%`}}/></div><span className="card-arrow"><ArrowUpRight size={16}/></span></button>)}</div></section>
   
   <section className="home-finish"><div><span className="eyebrow">WHEN THE ADVENTURE IS OVER</span><h2>Back from the big wide world?</h2><p>Once you have finished exploring and ticking off your prompts, bring your camera-roll photos here and build your journal.</p></div><button className="primary-button" onClick={()=>setScreen("gallery")}>I’m done — add my photos <ArrowUpRight size={16}/></button><button className="secondary-button" onClick={()=>setScreen("book")}><BookOpen size={16}/> Preview your photo book <ArrowUpRight size={15}/></button></section>
   <footer className="footer"><span>LA PHOTO CLUB © 2026</span><span>THIRTY FRAMES. ONE LITTLE BOOK.</span></footer>
  </main>}
  {screen==="hunt"&&<main className="inner-page"><button className="back-link" onClick={()=>setScreen("home")}><ChevronLeft size={16}/> THE JOURNAL</button><div className="page-intro"><span className="eyebrow">FIELD GUIDE</span><h1>{days[day-1].title}<em>.</em></h1><p>{days[day-1].intro}</p></div><div className="day-switch">{days.map(d=><button className={day===d.id?"selected":""} key={d.id} onClick={()=>setDay(d.id)}>{d.title.toUpperCase()}</button>)}</div><div className="challenge-list">{days[day-1].challenges.map((c,i)=>{const id=challengeId(day,i),p=findPhoto(id);return <div className="challenge-row" key={id}><span className="challenge-index">{String(i+1).padStart(2,"0")}</span><button className="challenge-main" onClick={()=>openChallenge(day,i)}><strong>{c[0]}</strong><small>{c[1]}</small></button><label className="hunt-checkbox" aria-label={`Mark ${c[0]} as done`}><input type="checkbox" checked={!!checks[id]} onChange={e=>setDone(id,e.target.checked)}/><span className="check-box">{checks[id]&&<Check size={14}/>}</span></label></div>})}</div><div className="day-bottom"><span>{days[day-1].challenges.filter((_,i)=>done(challengeId(day,i))).length} OF 10 COLLECTED</span><span>TAKE THEM ON YOUR CAMERA</span></div></main>}
  {screen==="challenge"&&selected&&(()=>{const d=days[selected.d-1],c=d.challenges[selected.i],p=findPhoto(selected.id);return <main className="inner-page challenge-detail"><button className="back-link" onClick={()=>setScreen("hunt")}><ChevronLeft size={16}/> {days[selected.d-1].title.toUpperCase()} CHALLENGES</button><div className="detail-number">FRAME {String(selected.i+1).padStart(2,"0")} </div><h1>{c[0]}<em>.</em></h1><p className="detail-prompt">{c[1]}</p><p className="detail-tip">{c[2]}</p><div className="photo-stage">{p&&urls[p.id]?<img src={urls[p.id]} alt={c[0]} onClick={()=>setLightbox(p)}/>:<div className="empty-photo"><ImageIcon size={35}/><span>YOUR FRAME GOES HERE</span><small>Take it on your camera. Add it when you're home.</small></div>}</div><button className={`complete-toggle ${done(selected.id)?"checked":""}`} onClick={()=>setDone(selected.id,!checks[selected.id])}><span className="check-box">{done(selected.id)&&<Check size={14}/>}</span>{done(selected.id)?"Marked as collected":"Mark as collected"}<span className="manual-note">PHOTO OPTIONAL</span></button><div className="detail-nav"><button disabled={selected.i===0} onClick={()=>openChallenge(selected.d,selected.i-1)}><ChevronLeft size={16}/> PREVIOUS</button><button disabled={selected.i===9} onClick={()=>openChallenge(selected.d,selected.i+1)}>NEXT FRAME <ChevronRight size={16}/></button></div></main>})()}
  {screen==="gallery"&&<main className="inner-page gallery-page"><button className="back-link" onClick={()=>setScreen("home")}><ChevronLeft size={16}/> THE JOURNAL</button><div className="page-intro"><span className="eyebrow">YOUR CAMERA-ROLL IMPORT</span><h1>The photo desk<em>.</em></h1><p>Move the pictures from your camera to your phone, then bring them in here. Add a whole batch at once, and match each image to a challenge.</p></div><div className="upload-panel"><div><strong>Import from your phone</strong><small>Select one or more images from your camera roll.</small></div><button className="primary-button" onClick={()=>bulkPicker.current?.click()}><Upload size={16}/> Choose photos</button></div>{inbox.length>0&&<><div className="section-heading compact-heading"><div><span className="eyebrow">READY TO FILE</span><h2>Unassigned photographs</h2></div><span className="progress-number">{inbox.length}</span></div><div className="inbox-grid">{inbox.map(p=><div className="inbox-card" key={p.id}><img src={urls[p.id]} alt={p.title}/><div><strong>{p.title}</strong><select defaultValue="" onChange={e=>e.target.value&&assign(p,e.target.value)}><option value="">Choose a challenge…</option>{days.map(d=><optgroup label={`Day ${d.id} — ${d.title}`}>{d.challenges.map((c,i)=>{const id=challengeId(d.id,i);return !assignedChallengeIds.has(id)?<option key={id} value={id}>{c[0]}</option>:null;})}</optgroup>)}</select></div><button className="remove-photo" onClick={()=>del(p)} aria-label="Delete photo"><X size={15}/></button></div>)}</div></>}{mapped.length>0&&<><div className="section-heading compact-heading"><div><span className="eyebrow">YOUR COLLECTION</span><h2>Filed photographs</h2></div><span className="progress-number">{mapped.length}</span></div><div className="gallery-grid">{mapped.map(p=><button className="gallery-photo" key={p.id} onClick={()=>setLightbox(p)}><img src={urls[p.id]} alt={p.title}/><span>{days[p.day-1].title.toUpperCase()} · {p.title}</span></button>)}</div></>}{photos.length===0&&<div className="gallery-empty"><ImageIcon size={34}/><strong>Your photo desk is ready.</strong><span>Import the photos from your camera roll when you're home.</span></div>}<div className="privacy-note">PHOTOS ARE CURRENTLY STORED IN THIS BROWSER ON THIS DEVICE. CLOUD BACKUP WILL BE CONFIGURED BEFORE THE FINAL DEPLOYMENT.</div></main>}
  {screen==="book"&&<main className="book-screen"><div className="book-toolbar no-print"><button className="back-link" onClick={()=>setScreen("home")}><ChevronLeft size={16}/> THE JOURNAL</button><button className="primary-button" onClick={exportPhotoBook} disabled={exporting}><Download size={16}/> {exporting?"Building your journal…":"Download designed PDF"}</button></div><div className="book-preview-intro"><span className="eyebrow">YOUR PHOTO BOOK</span><h1>Thirty frames.<br/><em>One LA adventure.</em></h1><p>A colourful, print-ready journal made from your photographs.</p><div className="book-preview-stats"><strong>{mapped.length} / 30</strong><span>photographs matched</span></div></div><div className="book-preview-grid">{days.map(d=><section className="book-preview-day" key={d.id}><span className="eyebrow">CHAPTER 0{d.id}</span><h2>{d.title}</h2><p>{d.subtitle}</p><div className="book-preview-strip">{d.challenges.slice(0,3).map((c,i)=>{const p=findPhoto(challengeId(d.id,i));return <div key={i}>{p&&urls[p.id]?<img src={urls[p.id]} alt={c[0]}/>:<span className="preview-empty">✳</span>}</div>})}</div></section>)}</div><div className="book-export-note">THE PDF IS BUILT DIRECTLY FROM YOUR ORIGINAL PHOTOS — NO BROWSER PRINT DIALOG OR SCALING REQUIRED.</div></main>}
  {lightbox&&<div className="modal-backdrop no-print" onClick={()=>setLightbox(null)}><div className="lightbox" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setLightbox(null)}><X/></button><img src={urls[lightbox.id]} alt={lightbox.title}/><div className="lightbox-caption"><div><span>{lightbox.day?days[lightbox.day-1].title.toUpperCase():""}</span><strong>{lightbox.title}</strong></div><button onClick={()=>del(lightbox)}><X size={15}/> REMOVE</button></div></div></div>}
  <button className="bonus-fab no-print" onClick={()=>setScreen("book")}><BookOpen size={16}/><span>PHOTO BOOK</span></button>{toast&&<div className="toast no-print"><Check size={15}/>{toast}</div>}
 </div>;
}
createRoot(document.getElementById("root")).render(<App/>);
