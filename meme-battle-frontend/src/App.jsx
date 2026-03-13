import { useState, useCallback, useRef, useEffect } from "react";

// ── Google Fonts ──────────────────────────────────────────────────
const fontLink = document.createElement("link");
fontLink.rel = "stylesheet";
fontLink.href = "https://fonts.googleapis.com/css2?family=Bangers&family=Nunito:wght@400;700;900&display=swap";
document.head.appendChild(fontLink);

// ── API CONFIG ────────────────────────────────────────────────────
// Set VITE_API_URL in your .env file (or Vercel env vars)
const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

async function api(path, options = {}, token = null) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res  = await fetch(`${API_BASE}${path}`, { ...options, headers: { ...headers, ...(options.headers||{}) } });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

// ── Canvas Share Card ─────────────────────────────────────────────
function roundRect(ctx,x,y,w,h,r){ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();}
function wrapText(ctx,text,x,y,maxW,lineH){const words=text.split(" ");let line="",cy=y;for(const w of words){const t=line?line+" "+w:w;if(ctx.measureText(t).width>maxW&&line){ctx.fillText(line,x,cy);line=w;cy+=lineH;}else line=t;}if(line)ctx.fillText(line,x,cy);}
function drawTag(ctx,text,x,y,color){ctx.font="bold 26px Nunito";const tw=ctx.measureText(text).width;const pw=tw+36,ph=60;ctx.fillStyle=color+"22";ctx.beginPath();roundRect(ctx,x,y,pw,ph,14);ctx.fill();ctx.strokeStyle=color+"99";ctx.lineWidth=2;ctx.beginPath();roundRect(ctx,x,y,pw,ph,14);ctx.stroke();ctx.fillStyle=color;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(text,x+pw/2,y+ph/2+1);return pw;}

async function generateShareCard(meme) {
  const W=1080,H=1080,canvas=document.createElement("canvas");
  canvas.width=W;canvas.height=H;const ctx=canvas.getContext("2d");
  await document.fonts.load("bold 60px Bangers");await document.fonts.load("bold 32px Nunito");
  const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,"#080812");bg.addColorStop(1,"#12041a");
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  ctx.strokeStyle="rgba(0,229,255,0.055)";ctx.lineWidth=1;
  for(let x=0;x<W;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
  for(let y=0;y<H;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
  [[150,150,"#ff2d78"],[950,850,"#00e5ff"],[580,520,"#ffcc00"]].forEach(([x,y,c])=>{const g=ctx.createRadialGradient(x,y,0,x,y,380);g.addColorStop(0,c+"33");g.addColorStop(1,"transparent");ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,380,0,Math.PI*2);ctx.fill();});
  const img=await new Promise((res,rej)=>{const i=new Image();i.crossOrigin="anonymous";i.onload=()=>res(i);i.onerror=()=>rej(new Error("img load failed"));i.src=meme.url;});
  const iX=60,iY=60,iW=W-120,iH=430;
  ctx.save();ctx.beginPath();roundRect(ctx,iX,iY,iW,iH,22);ctx.clip();
  const sc=Math.min(iW/img.width,iH/img.height);const sw=img.width*sc,sh=img.height*sc;
  ctx.drawImage(img,iX+(iW-sw)/2,iY+(iH-sh)/2,sw,sh);ctx.restore();
  ctx.strokeStyle="#ffffff18";ctx.lineWidth=2;ctx.beginPath();roundRect(ctx,iX,iY,iW,iH,22);ctx.stroke();
  const sc2=meme.score>=9?"#ff2d78":meme.score>=7?"#ffcc00":"#00e5ff";
  ctx.font="bold 52px Bangers";const st=`${meme.score.toFixed(1)}/10`;const spW=ctx.measureText(st).width+60,spH=62;
  ctx.fillStyle=sc2+"22";ctx.beginPath();roundRect(ctx,60,516,spW,spH,16);ctx.fill();
  ctx.strokeStyle=sc2;ctx.lineWidth=3;ctx.beginPath();roundRect(ctx,60,516,spW,spH,16);ctx.stroke();
  ctx.fillStyle=sc2;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(st,60+spW/2,516+spH/2+2);
  let tx=60+spW+16;tx+=drawTag(ctx,`${meme.relatability} Relatable`,tx,516,"#a78bfa")+12;drawTag(ctx,`${meme.virality} Viral`,tx,516,"#34d399");
  ctx.font="bold 62px Bangers";ctx.fillStyle="#ffffff";ctx.textAlign="left";ctx.textBaseline="top";ctx.fillText(meme.name.toUpperCase(),60,602);
  const rY=688;ctx.fillStyle="#ff2d7812";ctx.beginPath();roundRect(ctx,60,rY,W-120,238,18);ctx.fill();
  ctx.strokeStyle="#ff2d7844";ctx.lineWidth=2;ctx.beginPath();roundRect(ctx,60,rY,W-120,238,18);ctx.stroke();
  ctx.font="bold 22px Nunito";ctx.fillStyle="#ff2d78";ctx.textAlign="left";ctx.textBaseline="top";ctx.fillText("AI ROAST",92,rY+18);
  ctx.font="bold 33px Nunito";ctx.fillStyle="#ff9cb8";wrapText(ctx,`"${meme.roast}"`,92,rY+56,W-184,42);
  ctx.fillStyle="#ffffff07";ctx.fillRect(0,H-76,W,76);
  ctx.font="bold 36px Bangers";ctx.fillStyle="#ffffff55";ctx.textAlign="left";ctx.textBaseline="middle";ctx.fillText("MEME BATTLE",60,H-38);
  ctx.font="bold 26px Nunito";ctx.fillStyle="#ffffff33";ctx.textAlign="right";ctx.fillText("memebattle.app",W-60,H-38);
  return { dataUrl: canvas.toDataURL("image/png"), filename: `roast-card-${meme.name.replace(/\s+/g,"-").toLowerCase()}.png` };
}

// ── UI Atoms ──────────────────────────────────────────────────────
function ScoreBadge({ value }) {
  const color = value>=9?"#ff2d78":value>=7?"#ffcc00":"#00e5ff";
  return <div style={{display:"inline-flex",alignItems:"center",gap:4,background:color+"22",border:`2px solid ${color}`,borderRadius:8,padding:"2px 10px",color,fontFamily:"Bangers",fontSize:22,letterSpacing:1}}>{value.toFixed(1)}<span style={{fontSize:13,opacity:0.7}}>/10</span></div>;
}
function Tag({ children, color="#00e5ff" }) {
  return <span style={{background:color+"22",border:`1px solid ${color}66`,color,borderRadius:6,padding:"1px 8px",fontSize:11,fontFamily:"Nunito",fontWeight:700,letterSpacing:0.5}}>{children}</span>;
}

// ── Roast Card Modal ──────────────────────────────────────────────
function RoastCardModal({ meme, onClose }) {
  const [card,setCard]=useState(null);const[busy,setBusy]=useState(true);const[done,setDone]=useState(false);
  useEffect(()=>{generateShareCard(meme).then(r=>{setCard(r);setBusy(false);}).catch(e=>{alert("Card error: "+e.message);onClose();});},[]);
  const download=()=>{if(!card)return;const a=document.createElement("a");a.download=card.filename;a.href=card.dataUrl;a.click();setDone(true);setTimeout(()=>setDone(false),2500);};
  return (
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"#000000cc",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div onClick={e=>e.stopPropagation()} style={{background:"#0e0e1e",border:"1px solid #2a2a4d",borderRadius:20,padding:24,maxWidth:520,width:"100%",boxShadow:"0 0 60px #ff2d7833"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <div style={{fontFamily:"Bangers",fontSize:22,color:"#ffcc00",letterSpacing:2}}>ROAST CARD PREVIEW</div>
          <button onClick={onClose} style={{background:"none",border:"none",color:"#ffffff55",fontSize:24,cursor:"pointer"}}>x</button>
        </div>
        <div style={{borderRadius:12,overflow:"hidden",border:"1px solid #ffffff11",background:"#080812",minHeight:260,display:"flex",alignItems:"center",justifyContent:"center",marginBottom:18}}>
          {busy?(<div style={{textAlign:"center",padding:40}}><div style={{width:48,height:48,border:"3px solid #ff2d78",borderTopColor:"transparent",borderRadius:"50%",margin:"0 auto 14px",animation:"spin 0.9s linear infinite"}}/><div style={{fontFamily:"Bangers",color:"#ff2d78",fontSize:18,letterSpacing:2}}>RENDERING...</div></div>)
          :card?<img src={card.dataUrl} alt="Roast Card" style={{width:"100%",display:"block",borderRadius:12}}/>:null}
        </div>
        {!busy&&card&&<div style={{fontSize:12,color:"#ffffff44",fontFamily:"Nunito",marginBottom:14,lineHeight:1.6,textAlign:"center"}}>Post on X or Instagram — caption: <em style={{color:"#ff9cb8"}}>"AI rated my meme {meme.score}/10 and roasted me"</em></div>}
        <div style={{display:"flex",gap:10,justifyContent:"center"}}>
          <button onClick={download} disabled={busy||!card} style={{padding:"11px 28px",background:done?"linear-gradient(90deg,#34d399,#059669)":"linear-gradient(90deg,#ffcc00,#ff8c00)",border:"none",borderRadius:12,color:"#000",fontFamily:"Bangers",fontSize:18,letterSpacing:2,cursor:busy?"wait":"pointer",opacity:busy?0.5:1}}>
            {done?"DOWNLOADED!":"DOWNLOAD PNG"}
          </button>
          <button onClick={onClose} style={{padding:"11px 24px",background:"#1a1a2e",border:"1px solid #2a2a4d",borderRadius:12,color:"#fff",fontFamily:"Bangers",fontSize:18,letterSpacing:2,cursor:"pointer"}}>CLOSE</button>
        </div>
      </div>
    </div>
  );
}
function ShareBtn({ meme, size="normal" }) {
  const [open,setOpen]=useState(false);const small=size==="small";
  return (<>{open&&<RoastCardModal meme={meme} onClose={()=>setOpen(false)}/>}<button onClick={e=>{e.stopPropagation();setOpen(true);}} style={{padding:small?"6px 14px":"11px 24px",background:"linear-gradient(90deg,#ffcc00,#ff8c00)",border:"none",borderRadius:small?8:12,color:"#000",fontFamily:"Bangers",fontSize:small?13:18,letterSpacing:1.5,cursor:"pointer",whiteSpace:"nowrap"}}>VIEW ROAST CARD</button></>);
}

// ── Auth Modal ────────────────────────────────────────────────────
function AuthModal({ onSuccess, onClose }) {
  const [mode,setMode]=useState("login");const[form,setForm]=useState({username:"",password:""});const[error,setError]=useState("");const[busy,setBusy]=useState(false);
  const submit=async()=>{if(!form.username||!form.password)return setError("Fill in all fields");setBusy(true);setError("");
    try{const data=await api(`/api/auth/${mode}`,{method:"POST",body:JSON.stringify(form)});onSuccess(data.token,data.user);}catch(e){setError(e.message);}setBusy(false);};
  const inp={width:"100%",padding:"12px 14px",background:"#12121e",border:"1px solid #2a2a4d",borderRadius:10,color:"#fff",fontFamily:"Nunito",fontSize:15,marginBottom:12,boxSizing:"border-box",outline:"none"};
  return (
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"#000000cc",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div onClick={e=>e.stopPropagation()} style={{background:"#0e0e1e",border:"1px solid #2a2a4d",borderRadius:20,padding:28,maxWidth:400,width:"100%",boxShadow:"0 0 60px #00e5ff22"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:22}}>
          <div style={{fontFamily:"Bangers",fontSize:26,color:"#00e5ff",letterSpacing:2}}>{mode==="login"?"SIGN IN":"CREATE ACCOUNT"}</div>
          <button onClick={onClose} style={{background:"none",border:"none",color:"#ffffff55",fontSize:24,cursor:"pointer"}}>x</button>
        </div>
        {error&&<div style={{background:"#ff2d7822",border:"1px solid #ff2d7866",borderRadius:8,padding:"8px 12px",color:"#ff9cb8",fontSize:13,marginBottom:16}}>{error}</div>}
        <input placeholder="Username" value={form.username} onChange={e=>setForm(f=>({...f,username:e.target.value}))} style={inp}/>
        <input type="password" placeholder="Password (min 6 chars)" value={form.password} onChange={e=>setForm(f=>({...f,password:e.target.value}))} onKeyDown={e=>e.key==="Enter"&&submit()} style={{...inp,marginBottom:20}}/>
        <button onClick={submit} disabled={busy} style={{width:"100%",padding:"13px",background:"linear-gradient(90deg,#00e5ff,#0070ff)",border:"none",borderRadius:12,color:"#fff",fontFamily:"Bangers",fontSize:22,letterSpacing:2,cursor:"pointer",opacity:busy?0.7:1}}>
          {busy?"...":(mode==="login"?"SIGN IN":"CREATE ACCOUNT")}
        </button>
        <div style={{textAlign:"center",marginTop:16,fontSize:13,color:"#ffffff44"}}>
          {mode==="login"?"No account? ":"Have an account? "}
          <span onClick={()=>setMode(mode==="login"?"register":"login")} style={{color:"#00e5ff",cursor:"pointer",fontWeight:700}}>{mode==="login"?"Create one":"Sign in"}</span>
        </div>
      </div>
    </div>
  );
}

// ── MemeCard ──────────────────────────────────────────────────────
function MemeCard({ meme, onVote, highlight }) {
  const [hover,setHover]=useState(false);
  return (
    <div onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)} onClick={onVote}
      style={{flex:1,background:highlight?"linear-gradient(135deg,#ff2d7820,#ffcc0010)":"#12121e",border:`2px solid ${highlight?"#ff2d78":hover?"#00e5ff":"#2a2a3d"}`,borderRadius:18,overflow:"hidden",transition:"all 0.2s",transform:hover?"scale(1.02)":"scale(1)",boxShadow:hover?"0 0 30px #00e5ff33":"none",cursor:onVote?"pointer":"default"}}>
      <img src={meme.url} alt={meme.name} style={{width:"100%",aspectRatio:"1/1",objectFit:"cover",display:"block"}}/>
      <div style={{padding:"14px 16px"}}>
        <div style={{fontFamily:"Bangers",fontSize:20,color:"#fff",letterSpacing:1,marginBottom:6}}>{meme.name}</div>
        <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:8}}>
          <ScoreBadge value={meme.score}/><Tag color="#a78bfa">{meme.relatability} Relatable</Tag><Tag color="#34d399">{meme.virality} Viral</Tag>
        </div>
        {meme.roast&&<div style={{background:"#ff2d7811",border:"1px solid #ff2d7844",borderRadius:8,padding:"6px 10px",fontFamily:"Nunito",fontSize:12,color:"#ff9cb8",fontStyle:"italic",marginBottom:8}}>"{meme.roast}"</div>}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:4}}>
          {meme.votes!==undefined&&<div style={{fontFamily:"Bangers",color:"#ffcc00",fontSize:16,letterSpacing:1}}>{meme.votes.toLocaleString()} VOTES</div>}
          <ShareBtn meme={meme} size="small"/>
        </div>
        {onVote&&<button style={{width:"100%",marginTop:10,padding:"10px",background:highlight?"linear-gradient(90deg,#ff2d78,#ff6b35)":"linear-gradient(90deg,#00e5ff,#0070ff)",border:"none",borderRadius:10,color:"#fff",fontFamily:"Bangers",fontSize:20,letterSpacing:2,cursor:"pointer"}} onClick={e=>{e.stopPropagation();onVote();}}>VOTE THIS MEME</button>}
      </div>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────
export default function MemeBattleGame() {
  const [screen,setScreen]           = useState("home");
  const [memes,setMemes]             = useState([]);
  const [loadingMemes,setLoadingMemes] = useState(true);
  const [battlePair,setBattlePair]   = useState(null);
  const [lastWinner,setLastWinner]   = useState(null);
  const [uploadedMeme,setUploadedMeme] = useState(null);
  const [battleCount,setBattleCount] = useState(0);
  const [token,setToken]             = useState(()=>localStorage.getItem("mb_token"));
  const [user,setUser]               = useState(()=>{ try { return JSON.parse(localStorage.getItem("mb_user")); } catch { return null; }});
  const [showAuth,setShowAuth]       = useState(false);
  const [error,setError]             = useState("");
  const fileRef = useRef();

  // Persist auth to localStorage
  const onAuthSuccess = (tok, usr) => {
    setToken(tok); setUser(usr);
    localStorage.setItem("mb_token", tok);
    localStorage.setItem("mb_user", JSON.stringify(usr));
    setShowAuth(false);
  };
  const logout = () => {
    setToken(null); setUser(null);
    localStorage.removeItem("mb_token");
    localStorage.removeItem("mb_user");
  };

  // Load leaderboard
  useEffect(() => {
    api("/api/memes").then(setMemes).catch(()=>setMemes([])).finally(()=>setLoadingMemes(false));
  }, []);

  const leaderboard = [...memes].sort((a,b)=>b.votes-a.votes);

  const requireAuth = (cb) => { if (token) return cb(); setShowAuth(true); };

  const startBattle = useCallback((pool=memes)=>{
    if(pool.length<2) return setError("Upload some memes first to start a battle.");
    const s=[...pool].sort(()=>Math.random()-0.5);
    setBattlePair([s[0],s[1]]);setScreen("battle");setError("");
  },[memes]);

  const handleVote = async (winner) => {
    requireAuth(async () => {
      try {
        const data = await api(`/api/memes/${winner.id}/vote`,{method:"POST"},token);
        setMemes(prev=>prev.map(m=>m.id===winner.id?{...m,votes:data.votes}:m));
        setLastWinner({...winner,votes:data.votes});
        setBattleCount(c=>c+1);setScreen("result");
      } catch(e) { setError(e.message); }
    });
  };

  const handleFileUpload = async (e) => {
    const file=e.target.files[0];if(!file)return;e.target.value="";
    requireAuth(async()=>{
      setScreen("analyzing");
      const reader=new FileReader();
      reader.onload=async(ev)=>{
        const base64=ev.target.result.split(",")[1];
        try {
          const meme=await api("/api/memes/upload",{method:"POST",body:JSON.stringify({image:base64,mimeType:file.type||"image/jpeg"})},token);
          setUploadedMeme(meme);setMemes(prev=>[meme,...prev]);setScreen("uploaded");
        } catch(e){setError(e.message);setScreen("upload");}
      };
      reader.readAsDataURL(file);
    });
  };

  // ── Styles ────────────────────────────────────────────────────
  const redBtn   = {padding:"11px 24px",background:"linear-gradient(90deg,#ff2d78,#ff6b35)",border:"none",borderRadius:12,color:"#fff",fontFamily:"Bangers",fontSize:18,letterSpacing:2,cursor:"pointer",boxShadow:"0 0 20px #ff2d7855"};
  const blueBtn  = {padding:"11px 24px",background:"linear-gradient(90deg,#00e5ff,#0070ff)",border:"none",borderRadius:12,color:"#fff",fontFamily:"Bangers",fontSize:18,letterSpacing:2,cursor:"pointer",boxShadow:"0 0 20px #00e5ff44"};
  const ghostBtn = {padding:"11px 24px",background:"#1a1a2e",border:"1px solid #2a2a4d",borderRadius:12,color:"#fff",fontFamily:"Bangers",fontSize:18,letterSpacing:2,cursor:"pointer"};

  const Header = (
    <div style={{textAlign:"center",padding:"28px 0 14px"}}>
      <div style={{fontFamily:"Bangers",fontSize:"clamp(36px,8vw,70px)",letterSpacing:4,background:"linear-gradient(90deg,#ff2d78,#ffcc00,#00e5ff)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",filter:"drop-shadow(0 0 20px #ff2d7855)",lineHeight:1}}>MEME BATTLE</div>
      <div style={{fontSize:12,color:"#ffffff44",marginTop:6,letterSpacing:3,textTransform:"uppercase"}}>AI-Powered Meme Arena</div>
    </div>
  );

  const Nav = (
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:28,flexWrap:"wrap",gap:10}}>
      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
        {[{label:"Home",s:"home"},{label:"Upload",s:"upload"},{label:"Battle",action:()=>startBattle()},{label:"Leaderboard",s:"leaderboard"}].map(b=>(
          <button key={b.label} onClick={()=>b.action?b.action():setScreen(b.s)}
            style={{padding:"7px 18px",background:screen===b.s?"linear-gradient(90deg,#ff2d78,#ff6b35)":"#1a1a2e",border:`1px solid ${screen===b.s?"#ff2d78":"#2a2a4d"}`,borderRadius:30,color:"#fff",fontFamily:"Bangers",fontSize:15,letterSpacing:1.5,cursor:"pointer"}}>
            {b.label}
          </button>
        ))}
      </div>
      <div>
        {user?(
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <span style={{fontFamily:"Nunito",fontSize:13,color:"#ffffff55"}}>Hi, <strong style={{color:"#00e5ff"}}>{user.username}</strong></span>
            <button onClick={logout} style={{...ghostBtn,padding:"6px 14px",fontSize:13}}>Logout</button>
          </div>
        ):(
          <button onClick={()=>setShowAuth(true)} style={{...blueBtn,padding:"7px 18px",fontSize:15}}>Sign In</button>
        )}
      </div>
    </div>
  );

  // ── HOME ──────────────────────────────────────────────────────
  const HomeScreen = (
    <div style={{textAlign:"center"}}>
      <div style={{fontFamily:"Bangers",fontSize:"clamp(16px,4vw,28px)",color:"#ffcc00",letterSpacing:2,marginBottom:12}}>UPLOAD. ANALYZE. BATTLE. DOMINATE.</div>
      <p style={{color:"#ffffff66",maxWidth:460,margin:"0 auto 28px",lineHeight:1.7,fontSize:14}}>Upload your meme, get roasted by AI, then battle for leaderboard glory. Download a shareable Roast Card and watch it spread.</p>
      <div style={{display:"flex",gap:14,justifyContent:"center",flexWrap:"wrap",marginBottom:40}}>
        <button onClick={()=>setScreen("upload")} style={{...redBtn,fontSize:22,padding:"14px 32px"}}>UPLOAD MEME</button>
        <button onClick={()=>startBattle()} style={{...blueBtn,fontSize:22,padding:"14px 32px"}}>START BATTLE</button>
      </div>
      {error&&<div style={{background:"#ff2d7822",border:"1px solid #ff2d7866",borderRadius:10,padding:"10px 16px",color:"#ff9cb8",fontSize:13,marginBottom:20,maxWidth:460,margin:"0 auto 20px"}}>{error}</div>}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:16,textAlign:"left"}}>
        {[{label:"Savage Roast",desc:"LLaMA vision reads your meme and delivers a brutal one-liner"},{label:"Funny Score",desc:"Scored on humor, relatability, and virality potential"},{label:"Roast Card",desc:"Download a 1080x1080 PNG card built for X and Instagram"},{label:"Battle Arena",desc:"Head-to-head voting — only the funniest survives"}].map(f=>(
          <div key={f.label} style={{background:"#12121e",border:"1px solid #2a2a4d",borderRadius:14,padding:"18px 16px"}}>
            <div style={{fontFamily:"Bangers",fontSize:17,color:"#00e5ff",marginBottom:4}}>{f.label}</div>
            <div style={{fontSize:13,color:"#ffffff55",lineHeight:1.6}}>{f.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );

  // ── UPLOAD ────────────────────────────────────────────────────
  const UploadScreen = (
    <div style={{textAlign:"center"}}>
      <div style={{fontFamily:"Bangers",fontSize:36,color:"#ffcc00",letterSpacing:3,marginBottom:8}}>UPLOAD YOUR MEME</div>
      <p style={{color:"#ffffff55",marginBottom:16,fontSize:14}}>AI roasts it, scores it, then you get a shareable Roast Card.</p>
      {!user&&<div style={{background:"#00e5ff11",border:"1px solid #00e5ff33",borderRadius:10,padding:"10px 16px",color:"#00e5ffaa",fontSize:13,marginBottom:20,maxWidth:480,margin:"0 auto 20px"}}>You need to <span onClick={()=>setShowAuth(true)} style={{color:"#00e5ff",cursor:"pointer",fontWeight:700}}>sign in</span> to upload a meme.</div>}
      <div onClick={()=>user?fileRef.current?.click():setShowAuth(true)}
        style={{border:"2px dashed #00e5ff55",borderRadius:20,padding:"70px 30px",cursor:"pointer",background:"#12121e",transition:"all 0.2s",maxWidth:480,margin:"0 auto"}}
        onMouseEnter={e=>{e.currentTarget.style.borderColor="#00e5ff";e.currentTarget.style.background="#00e5ff09";}}
        onMouseLeave={e=>{e.currentTarget.style.borderColor="#00e5ff55";e.currentTarget.style.background="#12121e";}}>
        <div style={{fontFamily:"Bangers",fontSize:26,color:"#00e5ff",letterSpacing:2}}>CLICK TO UPLOAD</div>
        <div style={{color:"#ffffff33",fontSize:13,marginTop:8}}>PNG, JPG, GIF, WEBP</div>
      </div>
      <input ref={fileRef} type="file" accept="image/*" style={{display:"none"}} onChange={handleFileUpload}/>
    </div>
  );

  // ── ANALYZING ─────────────────────────────────────────────────
  const AnalyzingScreen = (
    <div style={{textAlign:"center",padding:"80px 20px"}}>
      <div style={{width:72,height:72,border:"4px solid #ff2d78",borderTopColor:"transparent",borderRadius:"50%",margin:"0 auto 24px",animation:"spin 0.9s linear infinite"}}/>
      <div style={{fontFamily:"Bangers",fontSize:32,color:"#ff2d78",letterSpacing:3,marginBottom:10}}>AI IS JUDGING YOUR MEME...</div>
      <div style={{color:"#ffffff33",fontSize:14}}>Evaluating humor, relatability, and existential dread...</div>
    </div>
  );

  // ── UPLOADED ──────────────────────────────────────────────────
  const UploadedScreen = uploadedMeme&&(
    <div style={{textAlign:"center"}}>
      <div style={{fontFamily:"Bangers",fontSize:36,color:"#34d399",letterSpacing:3,marginBottom:4}}>AI VERDICT IS IN</div>
      <div style={{color:"#ffffff33",fontSize:13,marginBottom:24}}>Hit "View Roast Card" to preview and share your result</div>
      <div style={{maxWidth:420,margin:"0 auto 24px"}}><MemeCard meme={uploadedMeme}/></div>
      <div style={{display:"flex",gap:12,justifyContent:"center",flexWrap:"wrap"}}>
        <button onClick={()=>{const opp=memes.find(m=>m.id!==uploadedMeme.id);if(opp){setBattlePair([uploadedMeme,opp]);setScreen("battle");}else setError("Need more memes to battle!");}} style={redBtn}>SEND TO BATTLE</button>
        <button onClick={()=>setScreen("leaderboard")} style={ghostBtn}>LEADERBOARD</button>
      </div>
    </div>
  );

  // ── BATTLE ────────────────────────────────────────────────────
  const BattleScreen = battlePair&&(
    <div>
      <div style={{textAlign:"center",marginBottom:20}}>
        <div style={{fontFamily:"Bangers",fontSize:"clamp(28px,6vw,52px)",letterSpacing:4,background:"linear-gradient(90deg,#ff2d78,#ffcc00)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>WHICH IS FUNNIER?</div>
        <div style={{color:"#ffffff33",fontSize:12,letterSpacing:2,marginTop:4}}>CLICK A MEME OR HIT VOTE</div>
      </div>
      {error&&<div style={{background:"#ff2d7822",border:"1px solid #ff2d7866",borderRadius:10,padding:"10px",color:"#ff9cb8",fontSize:13,marginBottom:16,textAlign:"center"}}>{error}</div>}
      <div style={{display:"grid",gridTemplateColumns:"1fr auto 1fr",gap:16,alignItems:"start"}}>
        <MemeCard meme={battlePair[0]} onVote={()=>handleVote(battlePair[0])}/>
        <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:8,paddingTop:80}}>
          <div style={{fontFamily:"Bangers",fontSize:"clamp(28px,5vw,48px)",color:"#ff2d78",letterSpacing:2,textShadow:"0 0 20px #ff2d78"}}>VS</div>
          <div style={{width:2,height:60,background:"linear-gradient(180deg,#ff2d78,transparent)"}}/>
          <div style={{color:"#ffffff22",fontSize:11}}>Battle #{battleCount+1}</div>
        </div>
        <MemeCard meme={battlePair[1]} onVote={()=>handleVote(battlePair[1])}/>
      </div>
    </div>
  );

  // ── RESULT ────────────────────────────────────────────────────
  const ResultScreen = lastWinner&&(
    <div style={{textAlign:"center"}}>
      <div style={{fontFamily:"Bangers",fontSize:"clamp(28px,6vw,52px)",letterSpacing:4,color:"#ffcc00",textShadow:"0 0 30px #ffcc00",marginBottom:6}}>WINNER!</div>
      <div style={{maxWidth:400,margin:"0 auto 20px"}}><MemeCard meme={lastWinner}/></div>
      <div style={{display:"flex",gap:12,justifyContent:"center",flexWrap:"wrap"}}>
        <button onClick={()=>startBattle()} style={redBtn}>NEXT BATTLE</button>
        <button onClick={()=>setScreen("leaderboard")} style={ghostBtn}>LEADERBOARD</button>
      </div>
    </div>
  );

  // ── LEADERBOARD ───────────────────────────────────────────────
  const LeaderboardScreen = (
    <div>
      <div style={{textAlign:"center",marginBottom:24}}>
        <div style={{fontFamily:"Bangers",fontSize:"clamp(28px,6vw,52px)",letterSpacing:4,background:"linear-gradient(90deg,#ffd700,#ff8c00)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>HALL OF MEMES</div>
        <div style={{color:"#ffffff44",fontSize:12,marginTop:4,letterSpacing:2}}>TOP VOTED MEMES</div>
      </div>
      {loadingMemes?(
        <div style={{textAlign:"center",padding:40,color:"#ffffff33",fontFamily:"Bangers",fontSize:22,letterSpacing:2}}>LOADING...</div>
      ):leaderboard.length===0?(
        <div style={{textAlign:"center",padding:40}}>
          <div style={{color:"#ffffff44",fontFamily:"Bangers",fontSize:22,letterSpacing:2,marginBottom:16}}>NO MEMES YET</div>
          <button onClick={()=>setScreen("upload")} style={redBtn}>UPLOAD THE FIRST MEME</button>
        </div>
      ):(
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          {leaderboard.map((meme,i)=>(
            <div key={meme.id} style={{display:"grid",gridTemplateColumns:"44px 80px 1fr auto",alignItems:"center",gap:14,background:i<3?"#1a1520":"#12121e",border:`1px solid ${i===0?"#ffd700":i===1?"#c0c0c0":i===2?"#cd7f32":"#2a2a4d"}`,borderRadius:12,padding:"12px 14px"}}>
              <div style={{fontFamily:"Bangers",fontSize:22,color:i===0?"#ffd700":i===1?"#c0c0c0":i===2?"#cd7f32":"#ffffff33",textAlign:"center"}}>#{i+1}</div>
              <img src={meme.url} alt={meme.name} style={{width:80,height:56,objectFit:"cover",borderRadius:8}}/>
              <div>
                <div style={{fontFamily:"Bangers",fontSize:17,color:"#fff",letterSpacing:1}}>{meme.name}</div>
                <div style={{display:"flex",gap:6,marginTop:3,flexWrap:"wrap"}}><ScoreBadge value={meme.score}/><Tag color="#a78bfa">{meme.relatability}</Tag></div>
              </div>
              <div style={{textAlign:"right",display:"flex",flexDirection:"column",alignItems:"flex-end",gap:8}}>
                <div style={{fontFamily:"Bangers",fontSize:20,color:"#ffcc00"}}>{meme.votes.toLocaleString()} <span style={{fontSize:11,color:"#ffffff33"}}>votes</span></div>
                <ShareBtn meme={meme} size="small"/>
              </div>
            </div>
          ))}
        </div>
      )}
      <div style={{textAlign:"center",marginTop:28}}>
        <button onClick={()=>startBattle()} style={redBtn}>BATTLE NOW</button>
      </div>
    </div>
  );

  const screens={home:HomeScreen,upload:UploadScreen,analyzing:AnalyzingScreen,uploaded:UploadedScreen,battle:BattleScreen,result:ResultScreen,leaderboard:LeaderboardScreen};

  return (
    <div style={{minHeight:"100vh",background:"#080812",color:"#fff",fontFamily:"Nunito,sans-serif",position:"relative",overflow:"hidden"}}>
      <style>{`@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
      {showAuth&&<AuthModal onSuccess={onAuthSuccess} onClose={()=>setShowAuth(false)}/>}
      <div style={{position:"fixed",inset:0,backgroundImage:"linear-gradient(#00e5ff07 1px,transparent 1px),linear-gradient(90deg,#00e5ff07 1px,transparent 1px)",backgroundSize:"40px 40px",pointerEvents:"none"}}/>
      {[["−10%","−10%","#ff2d78"],["62%","42%","#00e5ff"],["22%","68%","#ffcc00"]].map(([x,y,c],k)=>(
        <div key={k} style={{position:"fixed",width:400,height:400,borderRadius:"50%",background:`radial-gradient(circle,${c}22 0%,transparent 70%)`,left:x,top:y,pointerEvents:"none",filter:"blur(40px)"}}/>
      ))}
      <div style={{maxWidth:880,margin:"0 auto",padding:"0 20px 80px",position:"relative",zIndex:1}}>
        {Header}{Nav}
        {screens[screen]||HomeScreen}
      </div>
    </div>
  );
}
