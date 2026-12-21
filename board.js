"use strict";
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,"0");
const frames=acts.flatMap((act,i)=>act.beats.map((beat,j)=>({
  ...beat,act,i,j,hash:"#"+act.id+"-"+(j+1)
})));
const last=frames.length-1;
let active=-1, depth=0, alternate=false, drag=null, motion=false;
let layers=new Set("dq");
const preference=matchMedia("(prefers-reduced-motion: reduce)");
const graph=$("graph"), wires=$("wires"), scrub=$("scrub");
const depthButtons=[...$("depth").querySelectorAll("button")].slice(1);
const panels={s:"story",d:"visual",q:"qa",e:"evidence"};
const nodes=new Map(), edges=new Map();
let previousTrace, currentTrace;

const icons={
  store:"M3 6a9 3 0 1 0 18 0a9 3 0 1 0 -18 0M3 6v12a9 3 0 0 0 18 0V6M3 12a9 3 0 0 0 18 0",
  page:"M5 2h9l5 5v15H5ZM14 2v6h5M9 12h6M9 16h4",
  api:"M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16",
  screen:"M2 4h20v13H2ZM12 17v4M7 21h10M2 8h20",
  read:"M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M7 9h10M7 13h10M7 17h5",
  list:"M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1",
  check:"M12 2l9 4v6q0 6-9 10Q3 18 3 12V6ZM8 12l3 3 5-6",
  hold:"M8 2h8l6 6v8l-6 6H8l-6-6V8ZM12 7v6m0 3v1",
  search:"M18 10a8 8 0 1 0-16 0 8 8 0 1 0 16 0M16 16l6 6",
  task:"M4 5h16v14H4ZM8 9l3 3-3 3M13 15h3"
};
function iconFor(key){
  for(const [icon,keys] of Object.entries({
    store:"pg s3 index log",api:"api call model",screen:"ui",read:"cv ocr span",list:"facts queue outbox rank plan pack",
    check:"scope gate review check",hold:"hold",search:"match search exact bench",
    page:"scan file draft export prompt section form"
  })) if(keys.split(" ").includes(key))return icon;
  return "task";
}
function makeNode(key){
  const el=document.createElement("div");
  el.className="node";
  el.dataset.key=key;
  el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[iconFor(key)]+'"/></svg><b></b><code></code>';
  graph.append(el);
  nodes.set(key,el);
  return el;
}
function stopAnimation(){
  for(const a of $("visual").getAnimations({subtree:true}))a.cancel();
  for(const a of $("receipt").getAnimations({subtree:true}))a.cancel();
  graph.querySelectorAll(".leaving").forEach(el=>el.remove());
}
function animate(el,frames,duration,delay=0){
  return el.animate(frames,{duration,delay,easing:"cubic-bezier(.22,.72,.27,1)",fill:"backwards"});
}
function position(trace){
  const w=graph.clientWidth,h=graph.clientHeight, small=w<580;
  const margin=small?5:22;
  const map=new Map();
  [trace.control,trace.artifacts].forEach((row,r)=>{
    const gap=small?(w<350?10:14):34;
    const width=Math.min(small?112:150,Math.floor((w-2*margin-gap*(row.length-1))/row.length));
    const pitch=Math.min(width+(small?35:112),(w-2*margin-width)/(row.length-1));
    row.forEach((item,i)=>{
      map.set(item.key,{...item,x:Math.round(w/2+(i-(row.length-1)/2)*pitch),y:Math.round(h*(r?.765:.255)),width,r,i});
    });
  });
  return map;
}
function draw(trace,play){
  stopAnimation();
  const layout=position(trace);
  const [start,end]=trace.handoff;
  const from=layout.get(start), to=layout.get(end);
  const moving=play && motion;
  const cargo=$("cargo");
  cargo.textContent=trace.token;
  cargo.style.left=Math.round((from.x+to.x)/2)+"px";
  cargo.style.top=Math.round((from.y+to.y)/2)+"px";
  graph.querySelector(".artifact").classList.toggle("right",to.x<145);
  const old=new Map([...nodes].map(([k,el])=>[k,{x:el.offsetLeft,y:el.offsetTop,w:el.offsetWidth,h:el.offsetHeight}]));
  // Removed boxes collapse into the nearest remaining stage in their lane.
  for(const [key,el] of nodes){
    if(layout.has(key))continue;
    nodes.delete(key);
    if(!moving){el.remove();continue}
    el.classList.add("leaving");
    const target=el.classList.contains("upper")?from:to;
    const dx=(target.x-old.get(key).x-old.get(key).w/2)*.35;
    animate(el,[{transform:"none"},{transform:"translateX("+dx+"px) scale(.2)",opacity:0}],240).onfinish=()=>el.remove();
  }
  for(const item of layout.values()){
    const {key,name,value,x,y,width,r,i}=item;
    const el=nodes.get(key)||makeNode(key);
    const changed=el.lastChild.textContent!==value;
    el.classList.toggle("upper",!r);
    el.classList.toggle("hot",trace.handoff.includes(key));
    el.querySelector("b").textContent=name;
    el.lastChild.textContent=value;
    el.style.width=width+"px";
    el.style.left=Math.round(x-width/2)+"px";
    el.style.top=(y-el.offsetHeight/2)+"px";
    if(!moving)continue;
    const before=old.get(key);
    if(before){
      const dx=before.x+before.w/2-x,dy=before.y+before.h/2-y;
      if(dx||dy||before.w!==width)animate(el,[
        {transform:"translate("+dx+"px,"+dy+"px) scaleX("+before.w/width+")"},{transform:"none"}
      ],460);
      if(changed)animate(el.lastChild,[{transform:"translateY(-6px)",opacity:0},{transform:"none",opacity:1}],320,200);
    }else{
      // Split out from the preceding stage, or enter from the start of the lane.
      const prev=(r?trace.artifacts:trace.control)[i-1];
      const dx=prev?(layout.get(prev.key).x-x)*.6:-18;
      animate(el,[{transform:"translateX("+dx+"px) scale(.35)",opacity:0},{transform:"none",opacity:1}],360,100+i*48);
    }
  }
  const live=new Set();
  function wire(a,b,kind){
    const id=a.key+"-"+b.key;
    live.add(id);
    let path=edges.get(id);
    if(!path){
      path=document.createElementNS("http://www.w3.org/2000/svg","path");
      path.dataset.edge=id;
      wires.append(path);
      edges.set(id,path);
    }
    const bridge=kind==="bridge";
    const half=nodes.get(start).offsetHeight/2;
    const mid=Math.round((a.y+b.y)/2);
    const d=bridge?
      `M${a.x} ${a.y+half} V${mid} H${b.x} V${b.y-half-3}`:
      `M${a.x+Math.floor(a.width/2)} ${a.y} H${b.x-Math.ceil(b.width/2)-2}`;
    path.setAttribute("d",d);
    path.setAttribute("class",kind);
    path.setAttribute("marker-end","url(#arrow)");
    if(moving){
      const len=path.getTotalLength();
      if(bridge){
        animate(path,[{strokeDasharray:len,strokeDashoffset:len},{strokeDasharray:len,strokeDashoffset:0}],530,450);
        animate(cargo,[{scale:0},{scale:1.12,offset:.7},{scale:1}],340,650);
        animate($("payload"),[{backgroundColor:"#ffe6ae"},{backgroundColor:"transparent"}],900,720);
        const packet=$("packet");
        packet.style.offsetPath='path("'+d+'")';
        animate(packet,[{offsetDistance:"0%",opacity:0},{offsetDistance:"7%",opacity:1,offset:.1},
          {offsetDistance:"95%",opacity:1,offset:.92},{offsetDistance:"100%",opacity:0}],800,475);
        animate(nodes.get(end),[{boxShadow:"0 0 0 0 #e59b2480"},{boxShadow:"0 0 0 10px #e59b2400"}],500,1220);
        animate($("result"),[{backgroundColor:"#ffdf85"},{backgroundColor:"transparent"}],420,1340);
      }else{
        // The control trace precedes the cross-lane handoff. Follow it
        // with a left-to-right sweep of the resulting artifacts.
        const delay=kind==="command"?230+a.i*95:1120+a.i*120;
        animate(path,[{strokeDasharray:len,strokeDashoffset:len},{strokeDasharray:len,strokeDashoffset:0}],210,delay);
        animate(nodes.get(b.key).querySelector("svg"),[{scale:1},{scale:1.35},{scale:1}],245,delay+110);
      }
    }
  }
  for(const row of [trace.control,trace.artifacts]){
    row.slice(1).forEach((item,i)=>wire(layout.get(row[i].key),layout.get(item.key),row===trace.control?"command":"data"));
  }
  wire(from,to,"bridge");
  for(const [id,path] of edges)if(!live.has(id)){path.remove();edges.delete(id)}
}

function diagram(frame,play=false){
  const exp=experiments[frame.i][["","","failure","tuning"][depth]];
  const t=exp?exp.run(alternate):frame.diagram;
  t.token=exp?t.control.find(n=>n.key===t.handoff[0]).value:frame.act.tokens[frame.j];
  const [a,b]=t.handoff.map(id=>components[id]);
  const hop=a+" → "+b;
  const sequence=row=>row.map(n=>n.name+" ("+n.value+")").join(" → ");
  $("transcript").textContent="Control · "+sequence(t.control)+". "+hop+" · "+t.payload+". Artifacts · "+sequence(t.artifacts)+". "+t.result;
  $("hop").textContent=hop;
  $("payload").textContent=t.payload;
  $("paper-title").textContent=exp?"Side test / "+frame.act.name:frame.act.paper;
  $("sample").replaceChildren(...t.record.map(line=>{
    const row=document.createElement("div");
    row.textContent=line;
    return row;
  }));
  $("result").textContent=t.result;
  $("receipt").classList.toggle("blocked",t.artifacts.some(n=>n.key==="hold"));
  $("inspect").hidden=!depth;
  $("experiment").hidden=!exp;
  if(exp){
    $("experiment").textContent=exp.buttons[+alternate];
    $("experiment").setAttribute("aria-keyshortcuts","X");
    $("detail-title").textContent=exp.title;
    $("detail").textContent=t.result;
  }else if(depth===1){
    $("detail-title").textContent="Sequence · "+hop;
    $("detail").textContent=contracts[frame.act.id][frame.j];
  }
  depthButtons.forEach((button,i)=>button.setAttribute("aria-pressed",i===depth));
  if(t!==currentTrace)previousTrace=currentTrace;
  currentTrace=t;
  if(layers.has("d"))draw(t,play);
}
function replay(){
  if(!motion||!layers.has("d"))return;
  const previous=previousTrace||frames[active-1]?.diagram;
  if(previous)draw(previous,false);
  draw(currentTrace,true);
}
function setMotion(on){
  motion=on;
  $("motion").setAttribute("aria-pressed",on);
  $("replay").disabled=!on;
  if(!on)stopAnimation();
}
function setDepth(next){
  if(!layers.has("d"))return;
  depth=next;
  alternate=false;
  diagram(frames[active],true);
}
function setLayers(key){
  if(key==="0"){layers=new Set("dq");depth=0;alternate=false}
  else if(key==="1")layers=new Set("s");
  else if(layers.has(key))layers.delete(key);
  else layers.add(key);
  for(const [k,id] of Object.entries(panels)){
    $(id).hidden=!layers.has(k);
    $("toggle-"+k).setAttribute("aria-pressed",layers.has(k));
  }
  $("receipt").hidden=!layers.has("d");
  $("solo").hidden=layers.size===1;
  $("workspace").classList.toggle("reading",!layers.has("d"));
  $("resume").hidden=!!layers.size;
  stopAnimation();
  if(document.activeElement.closest("[hidden]"))$("deck").focus({preventScroll:true});
  diagram(frames[active]);
}
function sourceLink(ref,link=document.createElement("a")){
  const [label,href]=typeof ref==="string"?releases[ref]:["V"+ref[0]+" p."+ref[1],"archive/v"+ref[0]+"-public.pdf#page="+ref[1]];
  link.textContent=label;
  link.href=href;
  link.target="_blank";
  link.rel="noopener noreferrer";
  return link;
}
// Keep the disclosure open across beats without adding history or changing depth.
const opsPanel=document.createElement("details");
opsPanel.id="production";
opsPanel.innerHTML=`
  <summary aria-keyshortcuts="O"><kbd>O</kbd> Production · <span></span></summary>
  <div class="label">Proposed · synthetic example</div>
  <p data-part="mechanism"></p>
  <p data-part="failure"></p>
  <div id="tool-refs" aria-label="Tool documentation"></div>
  <div class="production-comment"><a id="production-comment">Read and comment on these paragraphs ↗</a></div>`;
$("qa").append(opsPanel);
$("guide").querySelector("dl").insertAdjacentHTML("beforeend",
  "<dt>O</dt><dd>Expand or collapse production notes in Q&amp;A. The notes follow the current beat.</dd>");
function renderProduction(hash){
  const id=hash.slice(1);
  const note=production[id];
  opsPanel.querySelector("summary span").textContent=note.title;
  for(const p of opsPanel.querySelectorAll("[data-part]")){
    p.dataset.paragraph=id+"-"+p.dataset.part;
    p.textContent=note.paragraphs[p.dataset.part];
  }
  $("tool-refs").replaceChildren(...note.refs.map(ref=>sourceLink(ref)));
  $("production-comment").href="companion.html#p-ops-"+id+"-mechanism";
}
function render(index,preview=false,play=false){
  const frame=frames[index], {act,i,j}=frame;
  const prior=frames[active];
  if(!preview){
    if(prior?.act!==act)feedbackTarget(act,prior?.act);
    active=index;
    alternate=false;
    if(depth>1)depth=0;
  }
  $("era").textContent=act.era;
  $("step").textContent="Beat "+(j+1)+" / "+act.beats.length;
  $("title").textContent=frame.title;
  $("decision").textContent=frame.decision;
  $("beat-note").textContent=frame.story;
  const pivot=Math.min(i,decisions.length-1);
  const decision=decisions[pivot];
  if($("claim").textContent!==decision.title){
    $("claim").textContent=decision.title;
    $("reason").textContent=decision.body;
    $("alternative").textContent=decision.test;
    [...$("pivots").children].forEach((button,k)=>{
      if(k===pivot)button.setAttribute("aria-current","step");
      else button.removeAttribute("aria-current");
    });
  }
  $("question").textContent=frame.question;
  $("answer").textContent=frame.answer;
  renderProduction(frame.hash);
  $("reported").textContent=act.reported;
  $("limits").textContent=act.limits;
  $("citations").replaceChildren(...act.refs.map(ref=>sourceLink(ref)));
  sourceLink(act.refs[0],$("source"));
  $("source").prepend(["Stack","Search","Facts","Routing"][i]+" reported · ");
  $("count").textContent=pad(index+1)+" / "+frames.length;
  [...$("acts").children].forEach((button,k)=>{
    if(k===i)button.setAttribute("aria-current","step");
    else button.removeAttribute("aria-current");
  });
  scrub.setAttribute("aria-valuenow",index+1);
  scrub.setAttribute("aria-valuetext",(index+1)+" of "+frames.length+" · "+act.name+" · "+frame.title);
  [...$("ticks").children].forEach((tick,k)=>tick.className=k===index?"here":k<index?"past":"");
  $("prev").disabled=index===0;
  $("next").disabled=index===last;
  $("preview").hidden=!preview;
  diagram(frame,play);
}
function move(index,play=true){
  if(!frames[index]||index===active)return;
  const hash=frames[index].hash;
  try { history.pushState(null,"",hash) }
  catch { location.hash=hash }
  render(index,false,play);
  window.scrollTo(0,0);
}
function restore(){
  if(drag)cancelSeek();
  const index=Math.max(0,frames.findIndex(frame=>frame.hash===location.hash));
  if(active!==index){
    render(index,false,active>=0);
    window.scrollTo(0,0);
  }
}
function openDecision(k){
  if(!layers.has("s"))setLayers("s");
  move(frames.findIndex(f=>f.hash==="#"+decisions[k].route));
  window.scrollTo(0,0);
}
for(const [k,decision] of decisions.entries()){
  const button=document.createElement("button");
  button.textContent=decision.label;
  button.setAttribute("aria-keyshortcuts",String(6+k));
  button.onclick=()=>openDecision(k);
  $("pivots").append(button);
}
$("drill").onclick=()=>{
  setLayers("0");
  $("deck").focus();
  window.scrollTo(0,0);
};
for(const [i,act] of acts.entries()){
  const button=document.createElement("button");
  button.innerHTML="<span>"+pad(i+1)+"</span> "+act.name;
  button.onclick=()=>move(frames.findIndex(f=>f.act===act));
  $("acts").append(button);
}
for(const f of frames){
  const tick=document.createElement("i");
  if(!f.j)tick.dataset.start="";
  $("ticks").append(tick);
}
function seekIndex(e){
  const box=scrub.getBoundingClientRect();
  return Math.min(last,Math.max(0,Math.floor((e.clientX-box.left)*frames.length/box.width)));
}
function preview(e){
  if(!drag&&e.pointerType==="mouse"&&!e.buttons){
    const index=seekIndex(e);
    const tip=$("preview");
    tip.textContent=pad(index+1)+" · "+frames[index].title;
    tip.hidden=false;
    tip.style.left=Math.max(0,Math.min(scrub.clientWidth-tip.offsetWidth,
      (index+.5)*scrub.clientWidth/frames.length-tip.offsetWidth/2))+"px";
    return;
  }
  if(e.pointerId!==drag?.id)return;
  const index=seekIndex(e);
  if(drag.index===index)return;
  drag.index=index;
  render(index,true);
}
function cancelSeek(){
  if(!drag)return;
  const {id,prior,trace}=drag;
  drag=null;
  if(scrub.hasPointerCapture(id))scrub.releasePointerCapture(id);
  render(active,true);
  $("preview").hidden=true;
  previousTrace=prior;
  currentTrace=trace;
}
scrub.setAttribute("aria-valuemax",frames.length);
scrub.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||drag)return;
  $("preview").textContent="Preview";
  $("preview").style.left="0";
  scrub.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,prior:previousTrace,trace:currentTrace};
  preview(e);
};
scrub.onpointermove=preview;
scrub.onpointerleave=()=>{if(!drag)$("preview").hidden=true};
scrub.onpointercancel=scrub.onlostpointercapture=cancelSeek;
scrub.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  const index=seekIndex(e);
  cancelSeek();
  move(index,false);
};
function openFeedback(){
  $("support").close();
  $("comments").showModal();
  $("anchor").focus();
}
$("jump").onclick=$("comment-link").onclick=openFeedback;
$("help").onclick=()=>$("guide").showModal();
$("more").onclick=()=>$("support").showModal();
$("motion").onclick=()=>setMotion(!motion);
preference.addEventListener("change",()=>setMotion(!preference.matches));
$("replay").onclick=replay;
$("next").onclick=()=>move(active+1);
$("prev").onclick=()=>move(active-1);
$("reset").onclick=()=>move(active-frames[active].j);
$("cycle").onclick=()=>setDepth((depth+1)%4);
depthButtons.forEach((button,i)=>button.onclick=()=>setDepth(i));
$("experiment").onclick=()=>{
  alternate=!alternate;
  diagram(frames[active],true);
};
for(const k of Object.keys(panels))$("toggle-"+k).onclick=()=>setLayers(k);
$("solo").onclick=()=>setLayers("1");
$("resume").onclick=()=>setLayers("0");
$("deck").addEventListener("click",e=>{
  if(e.detail&&e.target.closest("button")&&!document.querySelector("dialog[open]"))$("deck").focus({preventScroll:true});
});
addEventListener("keydown",e=>{
  if(e.defaultPrevented||e.isComposing||e.metaKey||e.altKey||e.ctrlKey||e.repeat||(e.shiftKey&&e.key!=="?"))return;
  const key=e.key.toLowerCase();
  if(drag){if(key==="escape"){e.preventDefault();cancelSeek()}return}
  $("preview").hidden=true;
  if($("guide").open&&key==="?"){$("guide").close();return}
  if(document.querySelector("dialog[open]")||e.target.closest?.("input,select,textarea,[contenteditable]"))return;
  const delta=key==="arrowleft"?-1:key==="arrowright"?1:key==="pageup"?-1:key==="pagedown"?1:0;
  const slider=e.target===scrub;
  if(slider&&key==="escape")$("deck").focus();
  else if(key==="?")$("guide").showModal();
  else if("sdqe01".includes(key)&&key.length===1)setLayers(key);
  else if(/^[678]$/.test(key))openDecision(Number(key)-6);
  else if(key==="o"&&layers.has("q"))opsPanel.open=!opsPanel.open;
  else if(key==="t")scrub.focus();
  else if(key==="escape")setDepth(0);
  else if(key==="f")$("cycle").click();
  else if(/^[2-5]$/.test(key))setDepth(Number(key)-2);
  else if(key==="x"&&depth>=2&&layers.has("d"))$("experiment").click();
  else if(key==="r")$("reset").click();
  else if(key==="p")replay();
  else if(e.target.closest?.("button,a"))return;
  else if(delta)move(Math.max(0,Math.min(last,active+delta*(slider&&key.startsWith("page")?4:1))));
  else if(key==="home"||key==="end")move(key==="home"?0:last);
  else return;
  e.preventDefault();
});
let swipe;
$("scene").onpointerdown=e=>{
  swipe=e.isPrimary&&e.pointerType==="touch"&&!e.target.closest("button,a,summary")?e:null;
};
$("scene").onpointercancel=()=>{swipe=null};
$("scene").onpointerup=e=>{
  if(swipe?.pointerId!==e.pointerId)return;
  const dx=e.clientX-swipe.clientX,dy=e.clientY-swipe.clientY;
  swipe=null;
  if(Math.abs(dx)>55&&Math.abs(dx)>2*Math.abs(dy))move(active+(dx<0?1:-1));
};
addEventListener("hashchange",restore);
addEventListener("popstate",restore);
addEventListener("resize",()=>{if(layers.has("d"))draw(currentTrace,false)});

// Keep the public v1 submission format and explicit local preview.
function feedbackTarget(act,prior){
  const select=$("anchor");
  select.replaceChildren(new Option("Act · "+act.name,"slide:"+act.id));
  if(prior)select.add(new Option("Transition · "+prior.name+" → "+act.name,"transition:"+prior.id+"--"+act.id));
  resetDraft();
}
let draft=null;
const repo = document.querySelector('meta[name="stc-feedback-repository"]').content;
const validRepo = /^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/.test(repo);
function resetDraft(){
  draft=null;$("feedback-preview").textContent="";$("feedback-preview").hidden=true;$("github-submit").hidden=true;$("github-submit").removeAttribute("href");$("download").hidden=true;$("feedback-status").textContent="";
}
$("feedback").addEventListener("input",resetDraft);

$("feedback").addEventListener("submit",e=>{
  e.preventDefault();
  resetDraft();
  const note=$("note").value.trim();
  if(!note||note.length>1000||!$("consent").checked){$("feedback-status").textContent="Enter 1–1,000 characters and confirm public consent.";return;}
  const [type,id]=$("anchor").value.split(":");
  const body={schema:"stc-feedback/v1",presentation:"stc-system-design",anchor:{type,id},text:note,consent:true};
  const suffix=Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,"0")).join("");
  const filename="feedback/submissions/"+suffix+".json";
  draft={filename,value:JSON.stringify(body,null,2)+"\n"};
  $("feedback-preview").textContent=draft.value;$("feedback-preview").hidden=false;$("download").hidden=false;
  if(validRepo){
    const url=new URL("https://github.com/"+repo+"/new/main");
    url.search=new URLSearchParams({filename}).toString();
    $("github-submit").href=url.href;$("github-submit").hidden=false;
    $("feedback-status").textContent="Nothing has been sent. Review the JSON, then use GitHub to sign in and open a public pull request. Copy the preview and paste it into the empty editor at "+filename+".";
  }else $("feedback-status").textContent="Nothing has been sent. Download the JSON to share it with the repository owner.";
});
$("download").addEventListener("click",()=>{
  if(!draft)return;
  const url=URL.createObjectURL(new Blob([draft.value],{type:"application/json"}));
  const link=document.createElement("a");link.href=url;link.download=draft.filename.split("/").pop();link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
});
setMotion(!preference.matches);
restore();
if(!location.hash)setLayers("s");
