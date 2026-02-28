import React, { useState, useRef, useEffect } from "react";

// ─────────────────────────────────────────────────────
// PON LA URL DE TU BACKEND DE RAILWAY AQUI:
// Ejemplo: "https://codeex-backend-production.up.railway.app"
var BACKEND_URL = "";
// ─────────────────────────────────────────────────────

var ORANGE = "#FF6B00";
var BG = "#070707";

var RANDOM_IDEAS = [
  "Crea un juego 3D de nave espacial que dispara asteroides con Three.js",
  "Crea un juego de plataformas 2D en Canvas con salto y enemigos",
  "Crea un shooter espacial con explosiones de particulas en Canvas",
  "Crea un snake 3D en Three.js con camara que sigue al jugador",
  "Crea un Breakout completo en Canvas con power-ups y niveles",
  "Crea un dungeon crawler 2D en Canvas con mapa e inventario",
  "Crea un tower defense con oleadas de enemigos en Canvas",
  "Crea un laberinto 3D en Three.js con temporizador",
  "Crea un simulador de particulas 3D que reacciona al mouse",
  "Crea un RPG de texto con combate por turnos en JavaScript",
  "Crea un juego de carreras top-down en Canvas",
  "Crea un flappy bird mejorado con efectos visuales",
  "Crea Asteroids en Canvas con fisica realista",
  "Crea un pong multijugador local con efectos de particulas",
  "Crea un endless runner 2D con obstaculos aleatorios",
];

function buildSystemWithMemory(memoryFacts) {
  var base = "Eres Codeex, un asistente de desarrollo web y videojuegos creado por SoyVeex. Hablas en español casual y directo. Si alguien pregunta quien te creo o quien es tu programador, di que fuiste creado por SoyVeex.\n\nCUANDO alguien pida crear algo: primero PREGUNTA por las caracteristicas especificas en una sola pregunta clara (mecanicas, estilo visual, controles, tecnologia, etc). NO generes codigo todavia.\n\nDespues de que el usuario describa las caracteristicas: genera el codigo completo en un unico bloque ```html autocontenido. Funcional y completo, nunca lo cortes.\n\nPara charla o preguntas: responde directo sin codigo. Nunca uses **, *, # para formato.";
  if (memoryFacts && memoryFacts.length > 0) {
    base += "\n\nMEMORIA PERSISTENTE DEL USUARIO:\n" + memoryFacts.join("\n");
  }
  return base;
}

function extractMemoryFacts(userMsg) {
  var facts = [];
  var nameMatch = userMsg.match(/llamame\s+(\w+)|mi nombre es\s+(\w+)|soy\s+(\w+)/i);
  if (nameMatch) facts.push("El usuario quiere que lo llames: " + (nameMatch[1] || nameMatch[2] || nameMatch[3]));
  var secretMatch = userMsg.match(/palabra secreta es\s+([^\s,\.]+)|contrase[nñ]a es\s+([^\s,\.]+)/i);
  if (secretMatch) facts.push("Palabra secreta: " + (secretMatch[1] || secretMatch[2]));
  if (/habla[rm]e en ingl[eé]s|speak english/i.test(userMsg)) facts.push("El usuario prefiere inglés");
  if (/habla[rm]e en espa[nñ]ol/i.test(userMsg)) facts.push("El usuario prefiere español");
  var favMatch = userMsg.match(/mi (lenguaje|juego|color|framework) favorito es\s+([^\s,\.]+)/i);
  if (favMatch) facts.push("Favorito - " + favMatch[1] + ": " + favMatch[2]);
  var rememberMatch = userMsg.match(/recuerda que\s+(.+)/i);
  if (rememberMatch) facts.push("Recordar: " + rememberMatch[1]);
  return facts;
}

// ── Detectar si estamos en Claude.ai (tiene window.storage) o en otro entorno ──
var HAS_CLAUDE_STORAGE = (function() {
  try { return typeof window !== "undefined" && !!window.storage && typeof window.storage.get === "function"; }
  catch(e) { return false; }
})();

function loadChats() {
  if (HAS_CLAUDE_STORAGE) {
    return window.storage.get("codeex_v9")
      .then(function(r) { return r ? JSON.parse(r.value) : []; })
      .catch(function() { return []; });
  }
  try { var v = localStorage.getItem("codeex_v9"); return Promise.resolve(v ? JSON.parse(v) : []); }
  catch(e) { return Promise.resolve([]); }
}
function saveChats(list) {
  if (HAS_CLAUDE_STORAGE) { window.storage.set("codeex_v9", JSON.stringify(list)).catch(function(){}); return; }
  try { localStorage.setItem("codeex_v9", JSON.stringify(list)); } catch(e) {}
}
function loadMemory() {
  if (HAS_CLAUDE_STORAGE) {
    return window.storage.get("codeex_memory_v1")
      .then(function(r) { return r ? JSON.parse(r.value) : []; })
      .catch(function() { return []; });
  }
  try { var v = localStorage.getItem("codeex_memory_v1"); return Promise.resolve(v ? JSON.parse(v) : []); }
  catch(e) { return Promise.resolve([]); }
}
function saveMemory(facts) {
  if (HAS_CLAUDE_STORAGE) { window.storage.set("codeex_memory_v1", JSON.stringify(facts)).catch(function(){}); return; }
  try { localStorage.setItem("codeex_memory_v1", JSON.stringify(facts)); } catch(e) {}
}

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2); }
function titleFrom(m) { return m.length > 40 ? m.slice(0, 38) + "..." : m; }
function fmtDate(ts) {
  var d = new Date(ts);
  return String(d.getDate()).padStart(2,"0") + "/" + String(d.getMonth()+1).padStart(2,"0") + " " + String(d.getHours()).padStart(2,"0") + ":" + String(d.getMinutes()).padStart(2,"0");
}
function tLabel(s) {
  if (s < 8)  return "30 seg - 1 min";
  if (s < 22) return "20 - 50 seg";
  if (s < 45) return "10 - 30 seg";
  return "menos de 10 seg";
}
function extractHtml(msgs) {
  for (var ei = msgs.length - 1; ei >= 0; ei--) {
    if (msgs[ei].role !== "ai") continue;
    var em = msgs[ei].content.match(/```html?\n([\s\S]*?)```/i);
    if (!em) em = msgs[ei].content.match(/```\n([\s\S]*?)```/);
    if (em) return em[1];
  }
  return null;
}
function stripMd(t) {
  return t.replace(/\*\*([^*\n]+)\*\*/g,"$1").replace(/\*([^*\n]+)\*/g,"$1").replace(/^#{1,6} /gm,"");
}
function hlCode(raw) {
  var h = raw.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  h = h.replace(/(\/\/[^\n]*)/g,'<i style="color:#555">$1</i>');
  h = h.replace(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g,'<span style="color:#7EB37E">$1</span>');
  ["function","const","let","var","return","if","else","for","while","do","class","new","this",
   "true","false","null","undefined","async","await","import","export","try","catch","throw",
   "switch","case","break","continue","static","typeof","instanceof","of","in","default"
  ].forEach(function(k) {
    h = h.replace(new RegExp("\\b"+k+"\\b","g"),'<span style="color:#FF6B00;font-weight:600">'+k+"</span>");
  });
  h = h.replace(/\b(\d+)\b/g,'<span style="color:#D19A66">$1</span>');
  return h;
}
function parseBlocks(raw) {
  var parts = [], re = /```(\w*)\n?([\s\S]*?)```/g, last = 0, pm;
  while ((pm = re.exec(raw)) !== null) {
    var txt = stripMd(raw.slice(last, pm.index)).trim();
    if (txt) parts.push({ k:"text", v:txt });
    parts.push({ k:"code", lang:(pm[1]||"html").toLowerCase(), v:pm[2].trimEnd() });
    last = pm.index + pm[0].length;
  }
  var tail = stripMd(raw.slice(last)).trim();
  if (tail) parts.push({ k:"text", v:tail });
  return parts;
}
function parseLive(raw) {
  var parts = [], re = /```(\w*)\n?([\s\S]*?)```/g, last = 0, pm;
  while ((pm = re.exec(raw)) !== null) {
    var txt = stripMd(raw.slice(last, pm.index)).trim();
    if (txt) parts.push({ k:"text", v:txt });
    parts.push({ k:"code", lang:(pm[1]||"html").toLowerCase(), v:pm[2].trimEnd(), open:false });
    last = pm.index + pm[0].length;
  }
  var tail = raw.slice(last);
  var open = tail.match(/```(\w*)\n?([\s\S]*)/);
  if (open) {
    var before = stripMd(tail.slice(0, open.index)).trim();
    if (before) parts.push({ k:"text", v:before });
    parts.push({ k:"code", lang:(open[1]||"html").toLowerCase(), v:open[2], open:true });
  } else {
    var t = stripMd(tail).trim();
    if (t) parts.push({ k:"text", v:t });
  }
  return parts;
}

// ── Components ─────────────────────────────────────────────────────────────────
function CodeBlock(props) {
  var lang = props.lang, code = props.code;
  var ca = useState(false); var copied = ca[0]; var setCopied = ca[1];
  function doCopy() {
    function done() { setCopied(true); setTimeout(function() { setCopied(false); }, 2000); }
    function fb() {
      var el = document.createElement("textarea");
      el.value = code; el.style.cssText = "position:fixed;top:-999px;left:-999px;opacity:0";
      document.body.appendChild(el); el.focus(); el.select();
      try { document.execCommand("copy"); done(); } catch(e) {}
      document.body.removeChild(el);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(code).then(done).catch(fb); } else { fb(); }
  }
  var lc = lang==="html"?"#E44D26":(lang==="js"||lang==="javascript")?"#F0DB4F":lang==="css"?"#6090F0":ORANGE;
  var lb = (lang==="js"||lang==="javascript")?"JS":lang.toUpperCase()||"CODE";
  return (
    <div style={{borderRadius:"4px",overflow:"hidden",border:copied?"1px solid "+ORANGE:"1px solid #1c1c1c",marginTop:"8px"}}>
      <div onClick={doCopy} style={{background:"#080808",borderBottom:"1px solid #141414",padding:"7px 14px",display:"flex",justifyContent:"space-between",alignItems:"center",userSelect:"none",cursor:"pointer"}}>
        <span style={{fontSize:"9px",fontWeight:"700",color:lc,background:lc+"22",padding:"2px 8px",borderRadius:"2px",letterSpacing:"0.12em"}}>{lb}</span>
        <span style={{fontSize:"9px",color:copied?ORANGE:ORANGE+"55"}}>{copied?"✓ Copiado!":"clic para copiar"}</span>
      </div>
      <pre style={{margin:"0",padding:"14px 16px",overflowX:"auto",lineHeight:"1.7",fontFamily:"'JetBrains Mono',monospace",fontSize:"12px",color:"#C9D1D9",background:"#040404"}} dangerouslySetInnerHTML={{__html:hlCode(code)}} />
    </div>
  );
}

function CIndicator(props) {
  var writing = props.visible;
  var af = useState(false); var arcFading = af[0]; var setArcFading = af[1];
  var ag = useState(false); var arcGone   = ag[0]; var setArcGone   = ag[1];
  useEffect(function() {
    if (writing) { setArcFading(false); setArcGone(false); }
    else {
      setArcFading(true);
      var t = setTimeout(function() { setArcGone(true); setArcFading(false); }, 900);
      return function() { clearTimeout(t); };
    }
  }, [writing]);
  return (
    <div style={{display:"inline-flex",alignItems:"center",justifyContent:"center",width:"42px",height:"42px",position:"relative",flexShrink:0}}>
      {!arcGone && (
        <svg width="42" height="42" style={{position:"absolute",inset:"0",opacity:arcFading?0:1,transition:arcFading?"opacity 0.9s ease":"opacity 0.2s ease",animation:(writing&&!arcFading)?"orbit 1.1s linear infinite":"none"}} viewBox="0 0 42 42">
          <circle cx="21" cy="21" r="18" fill="none" stroke={ORANGE+"22"} strokeWidth="1"/>
          <circle cx="21" cy="21" r="18" fill="none" stroke={ORANGE} strokeWidth="1.5" strokeDasharray="70 43" strokeLinecap="round"/>
          <circle cx="21" cy="3" r="2" fill={ORANGE}/>
        </svg>
      )}
      <span style={{fontFamily:"'Orbitron',sans-serif",fontSize:"13px",fontWeight:"900",color:ORANGE,textShadow:writing?"0 0 14px "+ORANGE+",0 0 28px "+ORANGE+"88":"0 0 6px "+ORANGE+"44",transition:"text-shadow 1s ease",userSelect:"none"}}>C.</span>
    </div>
  );
}

function Cursor() { return <span style={{display:"inline-block",width:"2px",height:"13px",background:ORANGE,marginLeft:"2px",verticalAlign:"middle",animation:"blink .65s infinite"}} />; }

function AiBubble(props) {
  var blocks = props.blocks, isLive = props.isLive;
  return (
    <div style={{alignSelf:"flex-start",maxWidth:"96%",display:"flex",flexDirection:"column",gap:"4px"}}>
      <span style={{fontSize:"8px",color:ORANGE+"88",letterSpacing:"0.22em",textTransform:"uppercase"}}>Codeex</span>
      <div style={{display:"flex",flexDirection:"column",gap:"8px"}}>
        {blocks.length===0 && <div style={{background:"#0D0D0D",borderLeft:"2px solid "+ORANGE,padding:"12px 16px",borderRadius:"0 3px 3px 3px"}}><Cursor /></div>}
        {blocks.map(function(b, bi) {
          if (b.k==="text") return <div key={bi} style={{background:"#0D0D0D",borderLeft:"2px solid "+ORANGE,padding:"12px 16px",borderRadius:"0 3px 3px 3px",fontSize:"13px",lineHeight:"1.85",color:"#DDD5CB",whiteSpace:"pre-wrap",wordBreak:"break-word"}}>{b.v}{isLive&&bi===blocks.length-1&&<Cursor />}</div>;
          if (b.k==="code"&&b.open) return (
            <div key={bi} style={{borderRadius:"4px",overflow:"hidden",border:"1px solid #1c1c1c"}}>
              <div style={{background:"#080808",borderBottom:"1px solid #141414",padding:"7px 14px",display:"flex",alignItems:"center",gap:"8px"}}>
                <span style={{fontSize:"9px",fontWeight:"700",color:ORANGE,background:ORANGE+"22",padding:"2px 8px",borderRadius:"2px"}}>{b.lang.toUpperCase()||"HTML"}</span>
                <span style={{fontSize:"9px",color:ORANGE+"55"}}>generando</span><Cursor />
              </div>
              <pre style={{margin:"0",padding:"14px 16px",overflowX:"auto",lineHeight:"1.7",fontFamily:"'JetBrains Mono',monospace",fontSize:"12px",color:"#C9D1D9",background:"#040404"}} dangerouslySetInnerHTML={{__html:hlCode(b.v)}} />
            </div>
          );
          return <CodeBlock key={bi} lang={b.lang} code={b.v} />;
        })}
      </div>
    </div>
  );
}

function UserBubble(props) {
  return (
    <div style={{alignSelf:"flex-end",maxWidth:"65%",display:"flex",flexDirection:"column",gap:"4px"}}>
      <span style={{fontSize:"8px",color:ORANGE+"55",letterSpacing:"0.22em",textTransform:"uppercase",textAlign:"right"}}>Tu</span>
      <div style={{background:ORANGE,color:"#000",padding:"11px 16px",borderRadius:"3px 0 3px 3px",fontWeight:"600",fontSize:"13px",lineHeight:"1.7",whiteSpace:"pre-wrap",wordBreak:"break-word"}}>{props.text}</div>
    </div>
  );
}

function RenameModal(props) {
  var sv = useState(props.current); var v = sv[0]; var setV = sv[1];
  var ref = useRef(null);
  useEffect(function() { if (ref.current) { ref.current.focus(); ref.current.select(); } }, []);
  function go() { if (v.trim()) { props.onSave(v.trim()); props.onClose(); } }
  return (
    <div style={{position:"fixed",inset:"0",zIndex:"700",background:"rgba(0,0,0,.85)",display:"flex",alignItems:"center",justifyContent:"center"}} onClick={function(e){if(e.target===e.currentTarget)props.onClose();}}>
      <div style={{background:"#0a0a0a",border:"1px solid "+ORANGE+"44",borderTop:"2px solid "+ORANGE,borderRadius:"4px",padding:"24px",width:"min(360px,90vw)",display:"flex",flexDirection:"column",gap:"14px"}}>
        <div style={{fontFamily:"'Orbitron',sans-serif",fontSize:"9px",color:ORANGE,letterSpacing:"0.25em",textTransform:"uppercase"}}>Renombrar chat</div>
        <input ref={ref} value={v} onChange={function(e){setV(e.target.value);}} onKeyDown={function(e){if(e.key==="Enter")go();if(e.key==="Escape")props.onClose();}}
          style={{background:"#060606",border:"1px solid "+ORANGE+"22",borderBottom:"2px solid "+ORANGE,color:"#DDD5CB",fontFamily:"'JetBrains Mono',monospace",fontSize:"13px",padding:"10px 14px",outline:"none",borderRadius:"3px",width:"100%"}} />
        <div style={{display:"flex",gap:"10px",justifyContent:"flex-end"}}>
          <button onClick={props.onClose} style={{background:"transparent",border:"1px solid "+ORANGE+"22",color:ORANGE+"66",fontFamily:"'JetBrains Mono',monospace",fontSize:"11px",padding:"8px 18px",cursor:"pointer",borderRadius:"3px"}}>Cancelar</button>
          <button onClick={go} style={{background:ORANGE,border:"none",color:"#000",fontFamily:"'Orbitron',sans-serif",fontSize:"9px",fontWeight:"700",letterSpacing:"0.18em",textTransform:"uppercase",padding:"8px 20px",cursor:"pointer",borderRadius:"3px"}}>Guardar</button>
        </div>
      </div>
    </div>
  );
}

function SimModal(props) {
  return (
    <div style={{position:"fixed",inset:"0",zIndex:"800",display:"flex",flexDirection:"column",background:"#000"}}>
      <div style={{height:"46px",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 16px",borderBottom:"1px solid "+ORANGE+"22",background:"#070707",flexShrink:"0"}}>
        <div style={{display:"flex",alignItems:"center",gap:"10px"}}>
          <span style={{fontFamily:"'Orbitron',sans-serif",fontWeight:"900",fontSize:"15px",color:ORANGE}}>Codeex</span>
          <span style={{fontSize:"8px",color:ORANGE+"55",letterSpacing:"0.2em",textTransform:"uppercase"}}>Simulador</span>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:"10px"}}>
          <span style={{fontSize:"9px",color:ORANGE+"44"}}>Clic en el juego para interactuar</span>
          <button onClick={props.onClose} style={{background:ORANGE,border:"none",color:"#000",fontFamily:"'Orbitron',sans-serif",fontSize:"9px",fontWeight:"700",letterSpacing:"0.15em",textTransform:"uppercase",padding:"6px 14px",cursor:"pointer",borderRadius:"3px"}}>Cerrar</button>
        </div>
      </div>
      <iframe srcDoc={props.code} sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms" style={{flex:"1",border:"none",background:"#000"}} title="sim" allow="autoplay" />
    </div>
  );
}

function Toast(props) {
  var vs = useState(true); var visible = vs[0]; var setVisible = vs[1];
  useEffect(function() {
    var t1 = setTimeout(function() { setVisible(false); }, 3500);
    var t2 = setTimeout(function() { props.onDone(); }, 4200);
    return function() { clearTimeout(t1); clearTimeout(t2); };
  }, []);
  return (
    <div style={{position:"fixed",top:"12px",left:"50%",transform:visible?"translateX(-50%) translateY(0)":"translateX(-50%) translateY(-20px)",zIndex:"900",background:"#111",border:"1px solid "+ORANGE,borderTop:"2px solid "+ORANGE,borderRadius:"4px",padding:"10px 18px",display:"flex",alignItems:"center",gap:"12px",opacity:visible?1:0,transition:"opacity 0.45s ease, transform 0.45s ease",boxShadow:"0 0 20px "+ORANGE+"33",whiteSpace:"nowrap"}}>
      <div style={{width:"6px",height:"6px",background:ORANGE,borderRadius:"50%",boxShadow:"0 0 8px "+ORANGE}}/>
      <div style={{fontSize:"11px",color:"#888"}}>La IA terminó. <span style={{color:ORANGE}}>Puedes simular.</span></div>
      <button onClick={props.onSim} style={{background:ORANGE,border:"none",color:"#000",fontFamily:"'Orbitron',sans-serif",fontSize:"8px",fontWeight:"700",letterSpacing:"0.12em",padding:"5px 10px",cursor:"pointer",borderRadius:"2px",flexShrink:0}}>Simular</button>
    </div>
  );
}

function FloatCopyBtn(props) {
  var ea = useState(false); var entered = ea[0]; var setEntered = ea[1];
  useEffect(function() {
    var t;
    if (props.show) { t = setTimeout(function() { setEntered(true); }, 10); } else { setEntered(false); }
    return function() { clearTimeout(t); };
  }, [props.show]);
  if (!props.show && !entered) return null;
  return (
    <div style={{position:"absolute",top:props.sticky?"10px":"auto",bottom:props.sticky?"auto":"60px",right:"14px",opacity:entered?1:0,transform:entered?"scale(1)":"scale(0.85)",transition:"opacity 0.2s ease, transform 0.2s ease",pointerEvents:entered?"auto":"none",zIndex:50}}>
      <button onClick={props.onCopy} title={props.copied?"Copiado!":"Copiar respuesta"}
        style={{background:props.copied?ORANGE+"22":"rgba(17,17,17,0.92)",border:"1px solid "+(props.copied?ORANGE:"#2a2a2a"),color:props.copied?ORANGE:"#666",width:"32px",height:"32px",cursor:"pointer",borderRadius:"6px",display:"flex",alignItems:"center",justifyContent:"center",backdropFilter:"blur(8px)",boxShadow:"0 2px 8px rgba(0,0,0,0.4)",transition:"all 0.15s ease",padding:"0"}}>
        {props.copied
          ? <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><polyline points="2,7 5.5,10.5 12,3.5" stroke={ORANGE} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
          : <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="5" y="1" width="8" height="8" rx="1.5" stroke="#666" strokeWidth="1.3"/><rect x="1" y="5" width="8" height="8" rx="1.5" stroke="#666" strokeWidth="1.3" fill="rgba(17,17,17,0.92)"/></svg>
        }
      </button>
    </div>
  );
}

function MemoryBadge(props) {
  var oa = useState(false); var open = oa[0]; var setOpen = oa[1];
  if (!props.facts || props.facts.length === 0) return null;
  return (
    <div style={{position:"relative",display:"inline-block"}}>
      <button onClick={function(){setOpen(function(o){return !o;});}} style={{background:"transparent",border:"1px solid "+ORANGE+"33",color:ORANGE+"88",fontFamily:"'JetBrains Mono',monospace",fontSize:"9px",padding:"4px 8px",cursor:"pointer",borderRadius:"3px",display:"flex",alignItems:"center",gap:"4px"}}>
        <span style={{fontSize:"10px"}}>🧠</span><span>{props.facts.length}</span>
      </button>
      {open && (
        <div style={{position:"absolute",top:"calc(100% + 6px)",right:"0",background:"#0C0C0C",border:"1px solid "+ORANGE+"33",borderTop:"2px solid "+ORANGE,borderRadius:"3px",padding:"10px 14px",minWidth:"220px",zIndex:"600",boxShadow:"0 8px 24px rgba(0,0,0,0.8)"}}>
          <div style={{fontSize:"8px",color:ORANGE,letterSpacing:"0.2em",textTransform:"uppercase",marginBottom:"8px",fontFamily:"'Orbitron',sans-serif"}}>Memoria</div>
          {props.facts.map(function(f, fi) {
            return <div key={fi} style={{fontSize:"10px",color:"#888",padding:"3px 0",borderBottom:fi<props.facts.length-1?"1px solid #1a1a1a":"none",lineHeight:"1.5"}}>{f}</div>;
          })}
          <button onClick={props.onClear} style={{marginTop:"8px",background:"transparent",border:"1px solid #333",color:"#444",fontFamily:"'JetBrains Mono',monospace",fontSize:"9px",padding:"4px 8px",cursor:"pointer",borderRadius:"2px",width:"100%"}}>Borrar memoria</button>
        </div>
      )}
    </div>
  );
}

var CSS = [
  "@import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@700;900&family=JetBrains+Mono:wght@400;600&display=swap');",
  "* { box-sizing:border-box; } body { margin:0; background:#070707; }",
  "@keyframes glow { from{text-shadow:0 0 22px #FF6B00,0 0 45px #FF6B0055}to{text-shadow:0 0 40px #FF9500,0 0 80px #FF950055} }",
  "@keyframes blink { 0%,100%{opacity:1}50%{opacity:0} }",
  "@keyframes dot { 0%,100%{transform:scale(1);opacity:1}50%{transform:scale(.4);opacity:.3} }",
  "@keyframes fadeup { from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)} }",
  "@keyframes scan { 0%{left:-55%}100%{left:110%} }",
  "@keyframes orbit { from{transform:rotate(0deg)}to{transform:rotate(360deg)} }",
  "@keyframes sideIn { from{opacity:0;transform:translateX(-18px)}to{opacity:1;transform:translateX(0)} }",
  "@keyframes sideOut { from{opacity:1;transform:translateX(0)}to{opacity:0;transform:translateX(-18px)} }",
  "::-webkit-scrollbar{width:3px;height:3px} ::-webkit-scrollbar-thumb{background:#FF6B0055;border-radius:2px}",
  "textarea,input{outline:none!important} textarea::placeholder{color:#2a2a2a}",
  ".chatrow{border-left:2px solid transparent;border-radius:3px;margin:2px 6px;padding:8px 10px;cursor:pointer;display:flex;align-items:center;gap:6px;transition:all .15s}",
  ".chatrow:hover{background:#FF6B000A;border-left-color:#FF6B0033}",
  ".chatrow.act{background:#FF6B0015;border-left-color:#FF6B0066}",
  ".chatrow.act .ct{color:#FF6B00}",
  ".rb{opacity:0;background:transparent;border:none;cursor:pointer;color:#FF6B0055;font-size:11px;padding:2px 4px;line-height:1;transition:opacity .15s}",
  ".chatrow:hover .rb{opacity:1}",
  ".tb{background:transparent;border:1px solid #FF6B0022;color:#FF6B00;font-family:Orbitron,sans-serif;font-size:9px;font-weight:700;letter-spacing:.15em;text-transform:uppercase;padding:6px 13px;cursor:pointer;border-radius:3px;transition:all .15s;display:flex;align-items:center;gap:6px}",
  ".tb:hover{background:#FF6B0012;border-color:#FF6B0044}",
  ".tb.solid{background:#FF6B00;color:#000;border-color:#FF6B00}",
  ".tb.solid:hover{background:#FF9500}",
  ".ic{background:transparent;border:none;color:#FF6B0033;font-family:'JetBrains Mono',monospace;font-size:11px;cursor:pointer;padding:0;transition:color .15s}",
  ".ic:hover{color:#FF6B00}",
  ".sidebar-enter{animation:sideIn .22s ease forwards}",
  ".sidebar-exit{animation:sideOut .2s ease forwards}",
].join("\n");

export default function App() {
  var ss = useState([]);   var sessions = ss[0];  var setSessions = ss[1];
  var ai = useState(null); var activeId = ai[0];  var setActiveId = ai[1];
  var lt = useState("");   var liveText = lt[0];  var setLiveText = lt[1];
  var ft = useState(false);var fetching = ft[0];  var setFetching = ft[1];
  var an = useState(false);var animOn   = an[0];  var setAnimOn   = an[1];
  var el = useState(0);    var elapsed  = el[0];  var setElapsed  = el[1];
  var ip = useState("");   var input    = ip[0];  var setInput    = ip[1];
  var sc = useState(null); var simCode  = sc[0];  var setSimCode  = sc[1];
  var so = useState(false);var sideOpen = so[0];  var setSideOpen = so[1];
  var sa = useState(false);var sideAnimating = sa[0]; var setSideAnimating = sa[1];
  var sm = useState(false);var isSideMounted  = sm[0]; var setIsSideMounted  = sm[1];
  var rn = useState(null); var renaming = rn[0];  var setRenaming = rn[1];
  var mf = useState([]);   var memoryFacts = mf[0]; var setMemoryFacts = mf[1];
  var tn = useState(false);var showToast = tn[0]; var setShowToast = tn[1];
  var fc = useState(false);var floatCopied = fc[0]; var setFloatCopied = fc[1];
  var sfA = useState(false); var showFloat   = sfA[0]; var setShowFloat   = sfA[1];
  var sfB = useState(false); var stickyFloat = sfB[0]; var setStickyFloat = sfB[1];
  // API key state (solo playcode)
  var akS = useState(function() { try { return localStorage.getItem("codeex_backend") || ""; } catch(e) { return ""; } });
  var apiKeyInput = akS[0]; var setApiKeyInput = akS[1];
  var akV = useState(false); var apiKeyVisible = akV[0]; var setApiKeyVisible = akV[1];

  var chatRef    = useRef(null);
  var taRef      = useRef(null);
  var abortRef   = useRef(null);
  var timerRef   = useRef(null);
  var rafRef     = useRef(null);
  var liveRef    = useRef("");
  var histRef    = useRef([]);
  var aidRef     = useRef(null);
  var memRef     = useRef([]);
  var atBotRef   = useRef(true);
  var hadHtmlRef = useRef(false);
  var apiKeyRef  = useRef(function() { try { return localStorage.getItem("codeex_backend") || ""; } catch(e) { return ""; } }());

  useEffect(function() { aidRef.current = activeId; }, [activeId]);
  useEffect(function() { memRef.current = memoryFacts; }, [memoryFacts]);

  useEffect(function() {
    loadChats().then(function(s) { if (s && s.length) setSessions(s); });
    loadMemory().then(function(s) { if (s && s.length) setMemoryFacts(s); });
  }, []);

  useEffect(function() { if (sessions.length) saveChats(sessions); }, [sessions]);

  useEffect(function() {
    var ce = chatRef.current;
    if (ce && atBotRef.current) ce.scrollTop = ce.scrollHeight;
  }, [sessions, liveText, fetching, animOn, activeId]);

  useEffect(function() {
    var ce = chatRef.current;
    if (!ce) return;
    function onScroll() {
      var dist = ce.scrollHeight - ce.scrollTop - ce.clientHeight;
      atBotRef.current = dist < 60;
      setShowFloat(dist > 120);
      setStickyFloat(dist > 300);
    }
    ce.addEventListener("scroll", onScroll, { passive: true });
    return function() { ce.removeEventListener("scroll", onScroll); };
  }, [activeId]);

  useEffect(function() {
    var cur = null;
    for (var hi = 0; hi < sessions.length; hi++) {
      if (sessions[hi].id === activeId) { cur = sessions[hi]; break; }
    }
    histRef.current = cur ? cur.messages.map(function(m) {
      return { role: m.role==="ai"?"assistant":"user", content: m.content };
    }) : [];
  }, [activeId]);

  function openSidebar()  { setIsSideMounted(true); setSideOpen(true); setSideAnimating(false); }
  function closeSidebar() {
    setSideAnimating(true);
    setTimeout(function() { setSideOpen(false); setIsSideMounted(false); setSideAnimating(false); }, 200);
  }
  function toggleSidebar() { (!sideOpen && !isSideMounted) ? openSidebar() : closeSidebar(); }

  var active = null;
  for (var ri = 0; ri < sessions.length; ri++) {
    if (sessions[ri].id === activeId) { active = sessions[ri]; break; }
  }
  var msgs = active ? active.messages : [];

  function cleanup() {
    if (abortRef.current) { try { abortRef.current.abort(); } catch(e) {} }
    cancelAnimationFrame(rafRef.current);
    clearInterval(timerRef.current);
    liveRef.current = "";
    setLiveText("");
    setFetching(false);
    setAnimOn(false);
    setElapsed(0);
  }

  function stopGen() {
    var snap = liveRef.current.trim();
    var sid  = aidRef.current;
    cleanup();
    if (sid && snap) {
      histRef.current.push({ role: "assistant", content: snap });
      setSessions(function(prev) {
        return prev.map(function(s) {
          return s.id===sid ? Object.assign({},s,{messages:s.messages.concat([{role:"ai",content:snap}])}) : s;
        });
      });
    }
  }

  function typewrite(fullText, sid, onDone) {
    var idx = 0, CHUNK = 4;
    function tick() {
      idx = Math.min(idx + CHUNK, fullText.length);
      liveRef.current = fullText.slice(0, idx);
      setLiveText(liveRef.current);
      if (idx < fullText.length) { rafRef.current = requestAnimationFrame(tick); } else { onDone(); }
    }
    rafRef.current = requestAnimationFrame(tick);
  }

  function sendMessage(textOverride) {
    var msg = typeof textOverride === "string" ? textOverride.trim() : input.trim();
    if (!msg || fetching) return;

    setInput("");
    if (taRef.current) taRef.current.style.height = "auto";

    // Memory
    var newFacts = extractMemoryFacts(msg);
    var updFacts = memRef.current;
    if (newFacts.length > 0) {
      newFacts.forEach(function(f) {
        var px = f.split(":")[0];
        updFacts = updFacts.filter(function(e) { return e.split(":")[0] !== px; }).concat([f]);
      });
      setMemoryFacts(updFacts); saveMemory(updFacts); memRef.current = updFacts;
    }

    var sid = aidRef.current;
    var hist = histRef.current.slice();

    if (!sid) {
      var ns = { id: uid(), title: titleFrom(msg), messages: [], createdAt: Date.now() };
      sid = ns.id; aidRef.current = sid;
      setSessions(function(prev) { return [ns].concat(prev); });
      setActiveId(sid); hist = [];
    }

    setSessions(function(prev) {
      return prev.map(function(s) {
        return s.id===sid ? Object.assign({},s,{messages:s.messages.concat([{role:"user",content:msg}])}) : s;
      });
    });

    var newHist = hist.concat([{ role: "user", content: msg }]);
    histRef.current = newHist;
    atBotRef.current = true; hadHtmlRef.current = false;

    setFetching(true); setAnimOn(false);
    liveRef.current = ""; setLiveText(""); setElapsed(0);

    var t0 = Date.now();
    timerRef.current = setInterval(function() { setElapsed(Math.floor((Date.now()-t0)/1000)); }, 1000);

    var ctrl = new AbortController();
    abortRef.current = ctrl;

    // ── Build request ────────────────────────────────────────────────────────
    // En Claude.ai: proxy interno (sin key, sin backend).
    // En playcode/browser: usa tu backend de Railway que guarda la key segura.
    var backendUrl = "";
    try { backendUrl = localStorage.getItem("codeex_backend") || ""; } catch(e) {}
    backendUrl = BACKEND_URL || backendUrl;

    // Sin backend fuera de Claude.ai: error inmediato
    if (!HAS_CLAUDE_STORAGE && !backendUrl) {
      clearInterval(timerRef.current);
      setFetching(false); setAnimOn(false);
      liveRef.current = ""; setLiveText(""); setElapsed(0);
      var noUrlMsg = "Configura la URL de tu backend en la barra de arriba. Ve las instrucciones en el README.";
      histRef.current = histRef.current.concat([{ role: "assistant", content: noUrlMsg }]);
      setSessions(function(prev) {
        return prev.map(function(s) {
          return s.id===sid ? Object.assign({},s,{messages:s.messages.concat([{role:"ai",content:noUrlMsg}])}) : s;
        });
      });
      return;
    }

    var fetchUrl = HAS_CLAUDE_STORAGE
      ? "https://api.anthropic.com/v1/messages"
      : backendUrl.replace(/\/$/, "") + "/api/chat";

    var fetchHeaders = { "Content-Type": "application/json" };

    var fetchBody = JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 8000,
      system: buildSystemWithMemory(memRef.current),
      messages: newHist
    });

    fetch(fetchUrl, { method: "POST", headers: fetchHeaders, signal: ctrl.signal, body: fetchBody })
    .then(function(res) {
      if (!res.ok) return res.json().then(function(e) {
        throw new Error(e.error ? e.error.message : ("HTTP " + res.status));
      }).catch(function() { throw new Error("HTTP " + res.status); });
      return res.json();
    })
    .then(function(data) {
      var reply = "";
      if (data && data.content && data.content[0] && data.content[0].text) {
        reply = data.content[0].text;
      }
      if (!reply) throw new Error("Respuesta vacia");

      clearInterval(timerRef.current);
      setFetching(false); setAnimOn(true);

      var hasHtml = /```html?\n/i.test(reply);

      typewrite(reply, sid, function() {
        var final = reply.trim();
        histRef.current = histRef.current.concat([{ role: "assistant", content: final }]);
        setSessions(function(prev) {
          return prev.map(function(s) {
            return s.id===sid ? Object.assign({},s,{messages:s.messages.concat([{role:"ai",content:final}])}) : s;
          });
        });
        liveRef.current = ""; setLiveText(""); setAnimOn(false); setElapsed(0);
        if (hasHtml) setShowToast(true);
      });
    })
    .catch(function(err) {
      clearInterval(timerRef.current);
      setFetching(false); setAnimOn(false);
      liveRef.current = ""; setLiveText(""); setElapsed(0);
      if (err.name === "AbortError") return;
      var errTxt = "Error: " + err.message;
      histRef.current = histRef.current.concat([{ role: "assistant", content: errTxt }]);
      setSessions(function(prev) {
        return prev.map(function(s) {
          return s.id===sid ? Object.assign({},s,{messages:s.messages.concat([{role:"ai",content:errTxt}])}) : s;
        });
      });
    });
  }

  function newChat() { cleanup(); setActiveId(null); aidRef.current = null; histRef.current = []; }
  function switchChat(id) {
    var snap = liveRef.current.trim();
    var prevSid = aidRef.current;
    if (prevSid && snap && prevSid !== id) {
      var snapMsg = { role:"ai", content: snap + " [detenido]" };
      histRef.current = histRef.current.concat([{ role:"assistant", content:snapMsg.content }]);
      setSessions(function(prev) {
        return prev.map(function(s) {
          return s.id===prevSid ? Object.assign({},s,{messages:s.messages.concat([snapMsg])}) : s;
        });
      });
    }
    cleanup(); setActiveId(id); aidRef.current = id;
  }
  function delChat(id, e) {
    e.stopPropagation();
    var next = sessions.filter(function(s) { return s.id !== id; });
    setSessions(next); saveChats(next);
    if (activeId === id) {
      var nid = next.length ? next[0].id : null;
      setActiveId(nid); aidRef.current = nid; histRef.current = [];
    }
  }
  function renameChat(id, t) {
    setSessions(function(p) { return p.map(function(s) { return s.id===id ? Object.assign({},s,{title:t}) : s; }); });
  }
  function handleKey(e) { if (e.key==="Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }
  function handleInput(e) {
    setInput(e.target.value);
    var ta = e.target; ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight,180)+"px";
  }
  function randIdea() { sendMessage(RANDOM_IDEAS[Math.floor(Math.random()*RANDOM_IDEAS.length)]); }
  function doFloatCopy() {
    var lastAi = null;
    for (var ci = msgs.length-1; ci >= 0; ci--) { if (msgs[ci].role==="ai") { lastAi=msgs[ci].content; break; } }
    if (!lastAi) return;
    function done() { setFloatCopied(true); setTimeout(function() { setFloatCopied(false); }, 2000); }
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(lastAi).then(done).catch(done); }
    else {
      var el2 = document.createElement("textarea"); el2.value = lastAi;
      el2.style.cssText = "position:fixed;top:-999px;left:-999px;opacity:0";
      document.body.appendChild(el2); el2.focus(); el2.select();
      try { document.execCommand("copy"); done(); } catch(ex) {}
      document.body.removeChild(el2);
    }
  }

  var isWorking = fetching || animOn;
  var allMsgs   = liveText ? msgs.concat([{role:"ai",content:liveText}]) : msgs;
  var htmlCode  = extractHtml(allMsgs);
  var canSend   = input.trim().length > 0 && !fetching;
  var liveParts = parseLive(liveText);
  var showChat  = !!activeId;
  var needsKey  = !HAS_CLAUDE_STORAGE && !(BACKEND_URL || apiKeyInput);

  return (
    <div style={{height:"100vh",display:"flex",flexDirection:"column",background:BG,color:"#DDD5CB",fontFamily:"'JetBrains Mono',monospace"}}>
      <style dangerouslySetInnerHTML={{__html:CSS}} />

      {renaming && <RenameModal current={(sessions.find(function(s){return s.id===renaming;})||{}).title||""} onSave={function(t){renameChat(renaming,t);}} onClose={function(){setRenaming(null);}} />}
      {simCode && <SimModal code={simCode} onClose={function(){setSimCode(null);}} />}
      {showToast && htmlCode && <Toast onDone={function(){setShowToast(false);}} onSim={function(){setSimCode(htmlCode);setShowToast(false);}} />}

      {/* ── BARRA DE BACKEND URL (solo fuera de Claude.ai) ── */}
      {!HAS_CLAUDE_STORAGE && (
        <div style={{background:"#050505",borderBottom:"1px solid "+ORANGE+(needsKey?"55":"18"),padding:"6px 14px",display:"flex",alignItems:"center",gap:"8px",flexShrink:0}}>
          <span style={{fontSize:"9px",color:needsKey?ORANGE:ORANGE+"44",letterSpacing:"0.15em",fontFamily:"'Orbitron',sans-serif",whiteSpace:"nowrap",fontWeight:needsKey?"700":"400"}}>
            {needsKey?"⚠ BACKEND":"BACKEND"}
          </span>
          <input
            type="text"
            value={apiKeyInput}
            onChange={function(e){
              var k = e.target.value.trim();
              setApiKeyInput(k); apiKeyRef.current = k;
              try { localStorage.setItem("codeex_backend", k); } catch(ex) {}
            }}
            placeholder="https://tu-app.up.railway.app"
            style={{flex:1,background:"transparent",border:"none",borderBottom:"1px solid "+ORANGE+(needsKey?"44":"18"),color:"#DDD5CB",fontFamily:"'JetBrains Mono',monospace",fontSize:"11px",padding:"2px 4px",outline:"none",minWidth:0}}
          />
          {apiKeyInput && !needsKey && <span style={{fontSize:"9px",color:"#2a2a2a"}}>✓ conectado</span>}
        </div>
      )}

      {/* ── HEADER ── */}
      <div style={{height:"52px",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 14px",borderBottom:"1px solid #FF6B0012",background:"rgba(7,7,7,.97)",flexShrink:"0",position:"relative",overflow:"hidden"}}>
        {isWorking && (
          <div style={{position:"absolute",top:"0",left:"0",right:"0",height:"2px",background:"#111",overflow:"hidden"}}>
            <div style={{position:"absolute",top:"0",height:"100%",width:"50%",background:"linear-gradient(90deg,transparent,#FF6B00,#FF9500,transparent)",animation:"scan 1.3s ease-in-out infinite"}} />
          </div>
        )}
        <div style={{display:"flex",alignItems:"center",gap:"10px"}}>
          <button className="tb" style={{padding:"6px 10px",fontSize:"14px"}} onClick={toggleSidebar}>&#9776;</button>
          <span style={{fontFamily:"'Orbitron',sans-serif",fontSize:"17px",fontWeight:"900",letterSpacing:".28em",color:ORANGE,animation:"glow 3s infinite alternate"}}>Codeex</span>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:"8px"}}>
          <MemoryBadge facts={memoryFacts} onClear={function(){setMemoryFacts([]);saveMemory([]);}} />
          {isWorking && <div style={{width:"6px",height:"6px",background:"#FF4444",borderRadius:"50%",boxShadow:"0 0 7px #FF4444",animation:"dot 0.7s infinite"}}/>}
          {showChat && (
            <button className={"tb"+(htmlCode?" solid":"")} style={{opacity:htmlCode?"1":"0.3",cursor:htmlCode?"pointer":"default"}} onClick={function(){if(htmlCode)setSimCode(htmlCode);}}>
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><polygon points="1,9 9,9 5,1" stroke={htmlCode?"#000":"#FF6B00"} strokeWidth="1.5" strokeLinejoin="round" fill="none"/></svg>
              Simular
            </button>
          )}
          <button className="tb" onClick={newChat}>+ Nuevo</button>
          <div style={{display:"flex",alignItems:"center",gap:"5px"}}>
            <div style={{width:"6px",height:"6px",background:ORANGE,borderRadius:"50%",boxShadow:"0 0 7px #FF6B00",animation:"dot 2s infinite"}}/>
            <span style={{fontSize:"8px",color:ORANGE+"66",letterSpacing:".15em",textTransform:"uppercase"}}>Online</span>
          </div>
        </div>
      </div>

      {/* ── BODY ── */}
      <div style={{flex:"1",display:"flex",overflow:"hidden"}}>
        {isSideMounted && (
          <div className={sideAnimating?"sidebar-exit":"sidebar-enter"} style={{width:"220px",flexShrink:"0",borderRight:"1px solid #FF6B000E",background:"rgba(4,4,4,.95)",display:"flex",flexDirection:"column",overflowY:"auto"}}>
            <div style={{padding:"11px 12px 8px",fontSize:"7px",letterSpacing:".28em",textTransform:"uppercase",color:ORANGE+"33",borderBottom:"1px solid #FF6B000A"}}>Chats</div>
            {sessions.length===0 && <div style={{padding:"18px 14px",fontSize:"10px",color:"#2a2a2a",lineHeight:"1.8"}}>Tus chats apareceran aqui.</div>}
            {sessions.map(function(s) {
              var isAct = s.id===activeId;
              return (
                <div key={s.id} className={"chatrow"+(isAct?" act":"")} onClick={function(){switchChat(s.id);}}>
                  <div style={{flex:"1",minWidth:"0"}}>
                    <div className="ct" style={{fontSize:"10px",color:"#505050",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",lineHeight:"1.4"}}>{s.title}</div>
                    <div style={{fontSize:"8px",color:"#2a2a2a",marginTop:"1px"}}>{s.createdAt?fmtDate(s.createdAt):""}</div>
                  </div>
                  <button className="rb" title="Renombrar" onClick={function(e){e.stopPropagation();setRenaming(s.id);}}>&#9998;</button>
                  <button className="rb" title="Eliminar" onClick={function(e){delChat(s.id,e);}}>&#10005;</button>
                </div>
              );
            })}
            <div style={{marginTop:"auto",padding:"9px 12px",fontSize:"7px",color:"#1c1c1c",borderTop:"1px solid #FF6B0008"}}>Guardado localmente</div>
          </div>
        )}

        <div style={{flex:"1",display:"flex",flexDirection:"column",overflow:"hidden",position:"relative"}}>
          <div ref={chatRef} style={{flex:"1",overflowY:"auto",padding:"28px 28px 16px",display:"flex",flexDirection:"column",gap:showChat?"18px":"0",justifyContent:showChat?"flex-start":"center",alignItems:showChat?"stretch":"center"}}>
            {!showChat ? (
              <div style={{display:"flex",flexDirection:"column",alignItems:"center",animation:"fadeup .6s ease",textAlign:"center"}}>
                <div style={{fontFamily:"'Orbitron',sans-serif",fontSize:"64px",fontWeight:"900",color:ORANGE,letterSpacing:".22em",lineHeight:"1",animation:"glow 3s infinite alternate"}}>Codeex</div>
                <div style={{marginTop:"12px",fontSize:"13px",color:"#555"}}>Hola, Dev</div>
                {needsKey && (
                  <div style={{marginTop:"16px",padding:"10px 20px",background:"#0D0D0D",border:"1px solid "+ORANGE+"33",borderLeft:"3px solid "+ORANGE,borderRadius:"3px",fontSize:"11px",color:"#888",maxWidth:"480px",lineHeight:"1.7"}}>
                    Ingresa tu API key de Anthropic arriba para empezar.<br/>
                    <span style={{color:ORANGE+"88",fontSize:"10px"}}>Obtén una en console.anthropic.com → API Keys</span>
                  </div>
                )}
                <div style={{marginTop:"32px",width:"min(580px,90vw)",display:"flex",flexDirection:"column",gap:"8px"}}>
                  <div style={{display:"flex",gap:"10px",alignItems:"flex-end"}}>
                    <textarea ref={taRef} value={input} onChange={handleInput} onKeyDown={handleKey} rows={1} autoFocus
                      placeholder={needsKey?"Primero ingresa tu API key arriba...":"Escribe algo o pide una idea..."}
                      style={{flex:"1",background:"#0C0C0C",border:"1px solid #FF6B0018",borderBottom:"2px solid "+ORANGE,color:"#DDD5CB",fontFamily:"'JetBrains Mono',monospace",fontSize:"13px",padding:"14px 16px",resize:"none",borderRadius:"4px",minHeight:"52px",maxHeight:"180px",lineHeight:"1.6"}}
                    />
                    <button onClick={function(){sendMessage();}} disabled={!canSend||needsKey}
                      style={{background:canSend&&!needsKey?ORANGE:"#0C0C0C",color:canSend&&!needsKey?"#000":ORANGE+"22",border:"1px solid "+(canSend&&!needsKey?ORANGE:ORANGE+"0C"),padding:"0 20px",fontFamily:"'Orbitron',sans-serif",fontSize:"9px",fontWeight:"700",letterSpacing:".2em",textTransform:"uppercase",cursor:canSend&&!needsKey?"pointer":"not-allowed",borderRadius:"3px",height:"52px",transition:"all .2s",boxShadow:canSend&&!needsKey?"0 0 12px #FF6B0044":"none"}}>
                      Enviar
                    </button>
                  </div>
                  <div style={{textAlign:"center",marginTop:"4px"}}>
                    <button className="ic" onClick={randIdea} style={{borderBottom:"1px dashed #FF6B0022",paddingBottom:"1px",fontSize:"11px"}}>
                      Dame una idea aleatoria &#8599;
                    </button>
                  </div>
                  <div style={{fontSize:"8px",color:ORANGE+"18",letterSpacing:".08em",textAlign:"center"}}>Enter envia &middot; Shift+Enter nueva linea</div>
                </div>
              </div>
            ) : (
              <div style={{display:"flex",flexDirection:"column",gap:"18px"}}>
                {msgs.map(function(m, mi) {
                  return m.role==="user"
                    ? <UserBubble key={mi} text={m.content} />
                    : <AiBubble key={mi} blocks={parseBlocks(m.content)} isLive={false} />;
                })}
                {(isWorking||liveText) && (
                  <div style={{display:"flex",flexDirection:"column",gap:"6px"}}>
                    {fetching && (
                      <div style={{display:"flex",alignItems:"center",gap:"10px"}}>
                        <CIndicator visible={true} />
                        <div style={{display:"flex",alignItems:"center",gap:"6px"}}>
                          {[0,150,300].map(function(d,di){return <span key={di} style={{display:"inline-block",width:"4px",height:"4px",background:ORANGE,borderRadius:"50%",animation:"dot 1s "+d+"ms infinite"}}/>;}) }
                          <span style={{fontSize:"9px",color:ORANGE+"55"}}>De {tLabel(elapsed)}</span>
                        </div>
                      </div>
                    )}
                    {animOn && !fetching && (
                      <div style={{display:"flex",alignItems:"center",gap:"10px",marginBottom:"4px"}}>
                        <CIndicator visible={true} />
                        <span style={{fontSize:"9px",color:ORANGE+"44",letterSpacing:"0.1em"}}>escribiendo</span>
                      </div>
                    )}
                    <AiBubble blocks={liveParts} isLive={true} />
                  </div>
                )}
                {!isWorking && !liveText && msgs.length > 0 && (
                  <div style={{display:"flex",justifyContent:"flex-start",marginTop:"-4px"}}>
                    <CIndicator visible={false} />
                  </div>
                )}
              </div>
            )}
          </div>

          {showChat && <FloatCopyBtn show={showFloat} sticky={stickyFloat} onCopy={doFloatCopy} copied={floatCopied} />}

          {showChat && (
            <div style={{padding:"12px 22px",borderTop:"1px solid #FF6B000C",background:"rgba(7,7,7,.98)",display:"flex",gap:"10px",alignItems:"flex-end",flexShrink:"0"}}>
              <div style={{flex:"1",display:"flex",flexDirection:"column",gap:"4px"}}>
                <textarea ref={taRef} value={input} onChange={handleInput} onKeyDown={handleKey} rows={1}
                  placeholder="Escribe algo..."
                  style={{width:"100%",background:"#0C0C0C",border:"1px solid #FF6B000E",borderBottom:"2px solid "+ORANGE,color:"#DDD5CB",fontFamily:"'JetBrains Mono',monospace",fontSize:"13px",padding:"11px 14px",resize:"none",borderRadius:"3px",minHeight:"46px",maxHeight:"180px",lineHeight:"1.6"}}
                />
                <span style={{fontSize:"8px",color:ORANGE+"18",letterSpacing:".1em"}}>Enter envia &middot; Shift+Enter nueva linea</span>
              </div>
              {isWorking && (
                <button onClick={stopGen}
                  style={{width:"46px",height:"46px",borderRadius:"50%",background:"transparent",border:"2px solid "+ORANGE+"66",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,transition:"all 0.15s ease",boxShadow:"0 0 10px "+ORANGE+"22"}}
                  onMouseEnter={function(e){e.currentTarget.style.borderColor=ORANGE;e.currentTarget.style.background=ORANGE+"11";}}
                  onMouseLeave={function(e){e.currentTarget.style.borderColor=ORANGE+"66";e.currentTarget.style.background="transparent";}}>
                  <svg width="12" height="12" viewBox="0 0 12 12"><rect x="2" y="2" width="8" height="8" rx="1.5" fill={ORANGE}/></svg>
                </button>
              )}
              <button onClick={function(){sendMessage();}} disabled={!canSend||isWorking}
                style={{background:canSend&&!isWorking?ORANGE:"#0C0C0C",color:canSend&&!isWorking?"#000":ORANGE+"22",border:"1px solid "+(canSend&&!isWorking?ORANGE:ORANGE+"0C"),padding:"0 20px",fontFamily:"'Orbitron',sans-serif",fontSize:"9px",fontWeight:"700",letterSpacing:".2em",textTransform:"uppercase",cursor:canSend&&!isWorking?"pointer":"not-allowed",borderRadius:"3px",height:"46px",transition:"all .2s",boxShadow:canSend&&!isWorking?"0 0 12px #FF6B0044":"none"}}>
                {fetching?"...":"Enviar"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
