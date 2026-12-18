import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArrowLeft, ArrowUpRight, BookOpen, Camera, Check, ChevronDown, ChevronLeft, ChevronRight, Download, Image as ImageIcon, Plus, Printer, Sparkles, Upload, X, Moon, Sun } from "lucide-react";
import "./styles.css";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);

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

function App(){
 const [session,setSession]=useState(null),[authLoading,setAuthLoading]=useState(true);
 const [authEmail,setAuthEmail]=useState(""),[authPassword,setAuthPassword]=useState(""),[authMode,setAuthMode]=useState("signin"),[authBusy,setAuthBusy]=useState(false),[authMessage,setAuthMessage]=useState("");
 const [tripId,setTripId]=useState(null);
 const [screen,setScreen]=useState("home"),[day,setDay]=useState(1),[selected,setSelected]=useState(null);
 const [night,setNight]=useState(()=>localStorage.getItem("lapc-night-mode")==="true");
 useEffect(()=>{localStorage.setItem("lapc-night-mode",String(night));},[night]);
 const [photos,setPhotos]=useState([]),[checks,setChecks]=useState({});
 const [toast,setToast]=useState(""),[lightbox,setLightbox]=useState(null),[urls,setUrls]=useState({});
 const [bookTitle,setBookTitle]=useState("Los Angeles — A Photo Journal");
 const [uploadTarget,setUploadTarget]=useState(null);
 const picker=useRef(null),bulkPicker=useRef(null);
 useEffect(()=>{
   if(!tripId)return;
   let cancelled=false;
   (async()=>{
     const [{data:progress,error:progressError},{data:records,error:photoError}]=await Promise.all([
       supabase.from("challenge_progress").select("challenge_id,completed").eq("trip_id",tripId),
       supabase.from("photos").select("*").eq("trip_id",tripId).order("created_at")
     ]);
     if(cancelled)return;
     if(progressError||photoError){notify("Cloud data couldn't load. Check your Supabase table permissions.");return;}
     const nextChecks={};(progress||[]).forEach(row=>{nextChecks[row.challenge_id]=row.completed;});
     setChecks(nextChecks);
     const normalized=(records||[]).map(p=>({...p,challengeId:p.challenge_id,day:p.challenge_id?Number(p.challenge_id.split("-")[0]):null,title:p.file_name}));
     setPhotos(normalized);
     const signed={};
     await Promise.all(normalized.map(async photo=>{
       const {data}=await supabase.storage.from("la-photo-club").createSignedUrl(photo.storage_path,3600);
       if(data?.signedUrl)signed[photo.id]=data.signedUrl;
     }));
     if(!cancelled)setUrls(signed);
   })();
   return ()=>{cancelled=true;};
 },[tripId]);
 const notify=(s)=>{setToast(s);setTimeout(()=>setToast(""),2600)};
 useEffect(()=>{
   supabase.auth.getSession().then(({data})=>{setSession(data.session);setAuthLoading(false);});
   const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>{setSession(next);setAuthLoading(false);});
   return ()=>subscription.unsubscribe();
 },[]);
 useEffect(()=>{
   if(!session?.user)return;
   let cancelled=false;
   (async()=>{
     const {data:existing,error}=await supabase.from("trips").select("id").eq("owner_id",session.user.id).limit(1).maybeSingle();
     if(error){notify("Couldn't load your cloud journal: "+error.message);return;}
     let id=existing?.id;
     if(!id){
       const {data:created,error:createError}=await supabase.from("trips").insert({name:"Los Angeles Photo Club",owner_id:session.user.id}).select("id").single();
       if(createError){notify("Couldn't create your cloud journal: "+createError.message);return;}
       id=created.id;
     }
     if(!cancelled)setTripId(id);
   })();
   return ()=>{cancelled=true;};
 },[session?.user?.id]);
 const submitAuth=async(e)=>{
   e.preventDefault();setAuthBusy(true);setAuthMessage("");
   const result=authMode==="signup"
     ? await supabase.auth.signUp({email:authEmail,password:authPassword})
     : await supabase.auth.signInWithPassword({email:authEmail,password:authPassword});
   setAuthBusy(false);
   if(result.error){setAuthMessage(result.error.message);return;}
   if(authMode==="signup"&&!result.data.session)setAuthMessage("Check your email for a confirmation link, then come back here to sign in.");
   else setAuthMessage("Signed in successfully.");
 };
 const signOut=async()=>{await supabase.auth.signOut();setTripId(null);setPhotos([]);setChecks({});setScreen("home");};
 const count=Object.values(checks).filter(Boolean).length, total=30;
 const challengeId=(d,i)=>`${d}-${i}`;
 const findPhoto=(id)=>photos.find(p=>(p.challenge_id||p.challengeId)===id);
 const done=(id)=>!!checks[id]||!!findPhoto(id);
 const setDone=async(id,v)=>{
   setChecks(p=>({...p,[id]:v}));
   if(!tripId)return;
   const {error}=await supabase.from("challenge_progress").upsert({trip_id:tripId,challenge_id:id,completed:v,updated_by:session.user.id},{onConflict:"trip_id,challenge_id"});
   if(error)notify("Couldn't save progress to the cloud: "+error.message);
 };
 const openChallenge=(d,i)=>{setSelected({d,i,id:challengeId(d,i)});setDay(d);setScreen("challenge");};
 const chooseFile=(target)=>{setUploadTarget(target);picker.current?.click();};
 const uploadPhoto=async(file,challenge=null)=>{
   if(!tripId)throw new Error("Your cloud journal is still opening. Try again in a moment.");
   const id=`${Date.now()}-${Math.random().toString(36).slice(2)}`;
   const path=`${tripId}/${id}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;
   const {error:uploadError}=await supabase.storage.from("la-photo-club").upload(path,file,{contentType:file.type||"image/jpeg",upsert:false});
   if(uploadError)throw uploadError;
   const d=challenge?Number(challenge.split("-")[0]):null;
   const title=challenge?days[d-1].challenges[Number(challenge.split("-")[1])][0]:file.name;
   const {data:record,error:recordError}=await supabase.from("photos").insert({trip_id:tripId,challenge_id:challenge,storage_path:path,file_name:title,created_by:session.user.id}).select("*").single();
   if(recordError){await supabase.storage.from("la-photo-club").remove([path]);throw recordError;}
   const {data:signed}=await supabase.storage.from("la-photo-club").createSignedUrl(path,3600);
   const normalized={...record,challengeId:record.challenge_id,day:d,title:record.file_name};
   setPhotos(p=>[...p,normalized]);
   if(signed?.signedUrl)setUrls(p=>({...p,[record.id]:signed.signedUrl}));
   if(challenge)await setDone(challenge,true);
 };
 const onSingle=async(e)=>{const f=e.target.files?.[0];if(!f||!uploadTarget)return;try{const old=findPhoto(uploadTarget.id);if(old)await del(old);await uploadPhoto(f,uploadTarget.id);setUploadTarget(null);notify("Photograph safely uploaded.");}catch(err){notify("Upload failed: "+err.message);}e.target.value="";};
 const onBulk=async(e)=>{const fs=Array.from(e.target.files||[]);if(!fs.length)return;let added=0;try{for(const f of fs){await uploadPhoto(f);added++;}notify(`${added} photo${added===1?"":"s"} backed up to your photo desk.`);}catch(err){notify(`Uploaded ${added} of ${fs.length}. Error: ${err.message}`);}e.target.value="";};
 const assign=async(photo,id)=>{const [d,i]=id.split("-").map(Number);const {error}=await supabase.from("photos").update({challenge_id:id,file_name:days[d-1].challenges[i][0]}).eq("id",photo.id).eq("trip_id",tripId);if(error){notify("Couldn't assign photo: "+error.message);return;}setPhotos(p=>p.map(x=>x.id===photo.id?{...x,challenge_id:id,challengeId:id,day:d,title:days[d-1].challenges[i][0],file_name:days[d-1].challenges[i][0]}:x));await setDone(id,true);notify("Photo matched to its challenge.");};
 const del=async(p)=>{const {error}=await supabase.storage.from("la-photo-club").remove([p.storage_path]);if(error){notify("Couldn't delete photo: "+error.message);return;}const {error:rowError}=await supabase.from("photos").delete().eq("id",p.id).eq("trip_id",tripId);if(rowError){notify("Photo file deleted, but its record couldn't be removed: "+rowError.message);return;}setPhotos(list=>list.filter(x=>x.id!==p.id));setUrls(list=>{const next={...list};delete next[p.id];return next;});setLightbox(null);notify("Photograph removed from your cloud journal.");};
 const mapped=photos.filter(p=>p.challenge_id||p.challengeId),inbox=photos.filter(p=>!(p.challenge_id||p.challengeId));
 const percent=Math.round(count/total*100);
 const startPrint=()=>{setScreen("book");setTimeout(()=>window.print(),500);};
 const bookPages=days.flatMap(d=>d.challenges.map((c,i)=>({d,i,c,p:findPhoto(challengeId(d.id,i))})));
 if(!tripId&&session)return <div className="auth-screen"><div className="auth-card"><span className="eyebrow">LA PHOTO CLUB</span><h1>Preparing your journal<em>.</em></h1><p>Connecting your private cloud collection…</p></div></div>;
 if(authLoading)return <div className="auth-screen"><div className="auth-card"><span className="eyebrow">LA PHOTO CLUB</span><h1>Opening your journal<em>.</em></h1></div></div>;
 if(!session)return <div className="auth-screen"><form className="auth-card" onSubmit={submitAuth}><span className="eyebrow">LA PHOTO CLUB · PRIVATE JOURNAL</span><h1>{authMode==="signup"?"Create your account":"Welcome back"}<em>.</em></h1><p>Sign in to keep your LA adventure and photographs safely backed up.</p><label>Email address<input type="email" required autoComplete="email" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input type="password" required minLength={6} autoComplete={authMode==="signup"?"new-password":"current-password"} value={authPassword} onChange={e=>setAuthPassword(e.target.value)} placeholder="At least 6 characters"/></label><button className="primary-button" disabled={authBusy}>{authBusy?"PLEASE WAIT":authMode==="signup"?"Create account":"Sign in"} <ArrowUpRight size={16}/></button>{authMessage&&<p className="auth-message">{authMessage}</p>}<button type="button" className="auth-switch" onClick={()=>{setAuthMode(authMode==="signup"?"signin":"signup");setAuthMessage("");}}>{authMode==="signup"?"Already have an account? Sign in":"New to LA Photo Club? Create an account"}</button></form></div>;
 return <div className={`app-shell ${night?"night-mode":""}`}>
  <input ref={picker} className="hidden-input" type="file" accept="image/*" onChange={onSingle}/>
  <input ref={bulkPicker} className="hidden-input" type="file" accept="image/*" multiple onChange={onBulk}/>
  <header className="topbar no-print"><button className="brand" onClick={()=>setScreen("home")}><span className="brand-mark">LA<span>•</span>PC</span><span className="brand-name">PHOTO CLUB</span></button><div className="top-meta"><span className="live-dot"/> LOS ANGELES <span className="meta-divider">/</span> VOL. 01</div><button className="theme-toggle" onClick={()=>setNight(v=>!v)} aria-label={night?"Switch to day mode":"Switch to night mode"} title={night?"Switch to day mode":"Switch to night mode"}>{night?<Sun size={17}/>:<Moon size={17}/>}<span>{night?"DAY MODE":"NIGHT MODE"}</span></button><button className="signout-button" onClick={signOut} title={session.user.email}>SIGN OUT</button></header>
  {screen==="home"&&<main>
   <section className="hero"><div className="hero-copy"><div className="eyebrow"><span>FIELD NOTES NO. 001</span><span>3 DAYS · 30 FRAMES</span></div><h1>A little<br/><em>LA adventure.</em></h1><p className="hero-desc">Thirty little things to find, frame and keep. Take the pictures on your new camera. Upload them when you're home. Make a book of it all.</p><button className="primary-button" onClick={()=>setScreen("hunt")}>Explore the challenges <ArrowUpRight size={17}/></button></div><div className="hero-art"><div className="sun-disc"/><div className="palm palm-one">♧</div><div className="palm palm-two">♧</div><div className="road-lines"/><div className="hero-stamp"><span>THE</span><strong>LOS<br/>ANGELES</strong><span>PHOTO DIARY</span></div></div></section>
   <section className="progress-section"><div className="section-heading"><div><span className="eyebrow">YOUR PHOTO JOURNAL</span><h2>The trip, in frames.</h2></div><span className="progress-number">{String(count).padStart(2,"0")}<small> / 30</small></span></div><div className="progress-track"><div style={{width:`${percent}%`}}/></div><div className="progress-caption"><span>{count?`${count} little moments collected.`:"Your first frame is waiting."}</span><span>{percent}% COMPLETE</span></div><div className="day-cards">{days.map(d=><button key={d.id} className={`day-card ${["terracotta","olive","blue"][d.id-1]}`} style={night?{backgroundColor:"#302e29",borderColor:"#514c42",color:"#f5eddf"}:undefined} onClick={()=>{setDay(d.id);setScreen("hunt")}}><div className="day-card-top" style={night?{color:"#c9c0b0"}:undefined}><span>{d.title.toUpperCase()}</span><span>{d.challenges.filter((_,i)=>done(challengeId(d.id,i))).length}/10</span></div><div className="day-card-title" style={night?{color:"#f5eddf"}:undefined}>{d.title}</div><div className="day-card-sub" style={night?{color:"#c9c0b0"}:undefined}>{d.subtitle}</div><div className="mini-track"><i style={{width:`${d.challenges.filter((_,i)=>done(challengeId(d.id,i))).length*10}%`}}/></div><span className="card-arrow" style={night?{color:"#c9c0b0"}:undefined}><ArrowUpRight size={16}/></span></button>)}</div></section>
   
   <section className="home-finish"><div><span className="eyebrow">WHEN THE ADVENTURE IS OVER</span><h2>Back from the big wide world?</h2><p>Once you have finished exploring and ticking off your prompts, bring your camera-roll photos here and build your journal.</p></div><button className="primary-button" onClick={()=>setScreen("gallery")}>I’m done — add my photos <ArrowUpRight size={16}/></button><button className="secondary-button" onClick={()=>setScreen("book")}><BookOpen size={16}/> Preview your photo book <ArrowUpRight size={15}/></button></section>
   <footer className="footer"><span>LA PHOTO CLUB © 2026</span><span>THIRTY FRAMES. ONE LITTLE BOOK.</span></footer>
  </main>}
  {screen==="hunt"&&<main className="inner-page"><button className="back-link" onClick={()=>setScreen("home")}><ChevronLeft size={16}/> THE JOURNAL</button><div className="page-intro"><span className="eyebrow">FIELD GUIDE</span><h1>{days[day-1].title}<em>.</em></h1><p>{days[day-1].intro}</p></div><div className="day-switch">{days.map(d=><button className={day===d.id?"selected":""} key={d.id} onClick={()=>setDay(d.id)}>{d.title.toUpperCase()}</button>)}</div><div className="challenge-list">{days[day-1].challenges.map((c,i)=>{const id=challengeId(day,i),p=findPhoto(id);return <div className="challenge-row" key={id}><span className="challenge-index">{String(i+1).padStart(2,"0")}</span><button className="challenge-main" onClick={()=>openChallenge(day,i)}><strong>{c[0]}</strong><small>{c[1]}</small></button><label className="hunt-checkbox" aria-label={`Mark ${c[0]} as done`}><input type="checkbox" checked={!!checks[id]} onChange={e=>setDone(id,e.target.checked)}/><span className="check-box">{checks[id]&&<Check size={14}/>}</span></label></div>})}</div><div className="day-bottom"><span>{days[day-1].challenges.filter((_,i)=>done(challengeId(day,i))).length} OF 10 COLLECTED</span><span>TAKE THEM ON YOUR CAMERA</span></div></main>}
  {screen==="challenge"&&selected&&(()=>{const d=days[selected.d-1],c=d.challenges[selected.i],p=findPhoto(selected.id);return <main className="inner-page challenge-detail"><button className="back-link" onClick={()=>setScreen("hunt")}><ChevronLeft size={16}/> {days[selected.d-1].title.toUpperCase()} CHALLENGES</button><div className="detail-number">FRAME {String(selected.i+1).padStart(2,"0")} </div><h1>{c[0]}<em>.</em></h1><p className="detail-prompt">{c[1]}</p><p className="detail-tip">{c[2]}</p><div className="photo-stage">{p&&urls[p.id]?<img src={urls[p.id]} alt={c[0]} onClick={()=>setLightbox(p)}/>:<div className="empty-photo"><ImageIcon size={35}/><span>YOUR FRAME GOES HERE</span><small>Take it on your camera. Add it when you're home.</small></div>}</div><button className={`complete-toggle ${done(selected.id)?"checked":""}`} onClick={()=>setDone(selected.id,!checks[selected.id])}><span className="check-box">{done(selected.id)&&<Check size={14}/>}</span>{done(selected.id)?"Marked as collected":"Mark as collected"}<span className="manual-note">PHOTO OPTIONAL</span></button><div className="detail-nav"><button disabled={selected.i===0} onClick={()=>openChallenge(selected.d,selected.i-1)}><ChevronLeft size={16}/> PREVIOUS</button><button disabled={selected.i===9} onClick={()=>openChallenge(selected.d,selected.i+1)}>NEXT FRAME <ChevronRight size={16}/></button></div></main>})()}
  {screen==="gallery"&&<main className="inner-page gallery-page"><button className="back-link" onClick={()=>setScreen("home")}><ChevronLeft size={16}/> THE JOURNAL</button><div className="page-intro"><span className="eyebrow">YOUR CAMERA-ROLL IMPORT</span><h1>The photo desk<em>.</em></h1><p>Move the pictures from your camera to your phone, then bring them in here. Add a whole batch at once, and match each image to a challenge.</p></div><div className="upload-panel"><div><strong>Import from your phone</strong><small>Select one or more images from your camera roll.</small></div><button className="primary-button" onClick={()=>bulkPicker.current?.click()}><Upload size={16}/> Choose photos</button></div>{inbox.length>0&&<><div className="section-heading compact-heading"><div><span className="eyebrow">READY TO FILE</span><h2>Unassigned photographs</h2></div><span className="progress-number">{inbox.length}</span></div><div className="inbox-grid">{inbox.map(p=><div className="inbox-card" key={p.id}><img src={urls[p.id]} alt={p.title}/><div><strong>{p.title}</strong><select defaultValue="" onChange={e=>e.target.value&&assign(p,e.target.value)}><option value="">Choose a challenge…</option>{days.map(d=><optgroup label={`Day ${d.id} — ${d.title}`}>{d.challenges.map((c,i)=><option value={challengeId(d.id,i)}>{c[0]}</option>)}</optgroup>)}</select></div><button className="remove-photo" onClick={()=>del(p)} aria-label="Delete photo"><X size={15}/></button></div>)}</div></>}{mapped.length>0&&<><div className="section-heading compact-heading"><div><span className="eyebrow">YOUR COLLECTION</span><h2>Filed photographs</h2></div><span className="progress-number">{mapped.length}</span></div><div className="gallery-grid">{mapped.map(p=><button className="gallery-photo" key={p.id} onClick={()=>setLightbox(p)}><img src={urls[p.id]} alt={p.title}/><span>{days[p.day-1].title.toUpperCase()} · {p.title}</span></button>)}</div></>}{photos.length===0&&<div className="gallery-empty"><ImageIcon size={34}/><strong>Your photo desk is ready.</strong><span>Import the photos from your camera roll when you're home.</span></div>}<div className="privacy-note">PHOTOS ARE STORED PRIVATELY IN YOUR LA PHOTO CLUB CLOUD JOURNAL.</div></main>}
  {screen==="book"&&<main className="book-screen"><div className="book-toolbar no-print"><button className="back-link" onClick={()=>setScreen("home")}><ChevronLeft size={16}/> THE JOURNAL</button><div><button className="secondary-button" onClick={()=>window.print()}><Printer size={16}/> Print / Save PDF</button></div></div><section className="book-cover"><div className="book-cover-top">LA PHOTO CLUB <span>VOL. 01</span></div><div className="book-cover-art"><div className="cover-sun"/><div className="cover-palms">♧ ♧</div><span>LOS ANGELES</span></div><div className="book-cover-bottom"><h1>{bookTitle}</h1><p>THIRTY FRAMES · THREE DAYS · ONE LITTLE ADVENTURE</p></div></section><div className="book-intro"><span className="eyebrow">A PERSONAL PHOTO JOURNAL</span><h2>Los Angeles, through her lens.</h2><p>Thirty prompts. Three days. A collection of moments, details and unexpected discoveries.</p><div className="book-completion">{mapped.length} OF 30 PHOTOGRAPHS UPLOADED</div></div>{days.map(d=><section className="book-chapter" key={d.id}><div className="chapter-opener"><span>{d.title.toUpperCase()}</span><h2>{d.title}<em>.</em></h2><p>{d.subtitle}</p></div>{d.challenges.map((c,i)=>{const p=findPhoto(challengeId(d.id,i));return <article className={`book-entry ${p?"has-photo":""}`} key={i}><div className="book-entry-number">0{String(i+1).padStart(2,"0")}</div>{p&&urls[p.id]?<img src={urls[p.id]} alt={c[0]}/>:<div className="book-placeholder"><ImageIcon size={25}/><span>PHOTOGRAPH NOT ADDED</span></div>}<div className="book-entry-copy"><h3>{c[0]}</h3><p>{c[1]}</p>{p&&<small>LOS ANGELES · {d.title.toUpperCase()}</small>}</div></article>})}</section>)}<section className="book-ending"><span>THE END — OR JUST THE BEGINNING</span><h2>Keep looking.<br/><em>Keep collecting.</em></h2><p>Los Angeles · LA Photo Club · 2026</p></section><div className="book-actions no-print"><button className="primary-button" onClick={()=>window.print()}><Download size={16}/> Download print-ready PDF</button><p>Use your browser's print dialog and choose “Save as PDF”. For best results, enable background graphics.</p></div></main>}
  {lightbox&&<div className="modal-backdrop no-print" onClick={()=>setLightbox(null)}><div className="lightbox" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setLightbox(null)}><X/></button><img src={urls[lightbox.id]} alt={lightbox.title}/><div className="lightbox-caption"><div><span>{lightbox.day?days[lightbox.day-1].title.toUpperCase():""}</span><strong>{lightbox.title}</strong></div><button onClick={()=>del(lightbox)}><X size={15}/> REMOVE</button></div></div></div>}
  <button className="bonus-fab no-print" onClick={()=>setScreen("book")}><BookOpen size={16}/><span>PHOTO BOOK</span></button>{toast&&<div className="toast no-print"><Check size={15}/>{toast}</div>}
 </div>;
}
createRoot(document.getElementById("root")).render(<App/>);
