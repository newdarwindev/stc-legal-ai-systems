"use strict";
const slides = [
 {id:"s01", tag:"Problem", title:"A case is larger than a prompt.", lede:"Turn a growing case file into traceable, reviewable drafts without asking a lawyer to wait for a whole case to process.", trade:"Optimize for provenance and resumability before optimizing model quality.", proof:"REPORTED GOAL · SYNTHETIC EXAMPLE", cap:"Inputs and outputs are representative. No real document, name, or case number appears.", n:[["uploads","Scans + PDFs","many pages; uneven quality",60,90],["case","Case workspace","incremental submissions",260,154,"accent"],["review","Draft + evidence","reviewable output",460,220]], e:[["uploads","case"],["case","review"]]},
 {id:"s02", tag:"Baseline", title:"Start with the EC2 boxes.", lede:"The reported stack used AWS EC2 and S3 with self-managed PostgreSQL, Redis and Celery. This teaching diagram reconstructs their service boundaries; it does not assume one VM per box.", trade:"Use familiar services and durable boundaries first. Do not introduce a distributed platform before measuring the bottleneck.", proof:"REPORTED STACK · RECONSTRUCTED TOPOLOGY", cap:"App and worker boxes are roles on EC2. Instance count, topology and availability configuration are not asserted.", n:[["client","Browser","case workspace",30,47],["app","EC2 · Web/API","accept & authorize",253,47,"accent"],["db","PostgreSQL","case + job metadata",477,47],["files","Amazon S3","original pages",30,223],["queue","Redis","Celery broker",253,223],["worker","EC2 · Celery workers","OCR & extraction",477,223,"accent"]], e:[["client","app"],["app","db"],["client","files"],["app","queue"],["queue","worker"],["worker","db"]]},
 {id:"s03", tag:"Interactive load", title:"Separate web traffic from batch work.", lede:"A load balancer is a design response to interactive demand, not a cure for slow OCR. Keep upload and lookup paths responsive while bounding background concurrency.", trade:"Scale API capacity on response latency; scale worker capacity on queue age and resource pressure.", proof:"RECONSTRUCTED DESIGN OPTION", cap:"Load balancing, multiple API instances and isolated worker pools are interview design choices, not claims about the original topology.", n:[["bal","Load balancer","interactive requests",25,141,"bound"],["w1","EC2 · API A","stateless request path",250,42,"accent"],["w2","EC2 · API B","stateless request path",250,242,"accent"],["state","S3 + PostgreSQL","durable shared state",481,42],["jobs","Redis + Celery","bounded background work",481,242]],e:[["bal","w1"],["bal","w2"],["w1","state"],["w2","jobs"]]},
 {id:"s04", tag:"Reliability", title:"Commit the result, then ACK the job.", lede:"Make work retryable at a revision-aware chunk boundary. Persist an idempotent result before acknowledging delivery, so a lost ACK does not produce duplicate facts.", trade:"At-least-once delivery is simpler to operate than exactly-once execution; enforce idempotence where effects become visible.", proof:"PROPOSED FAILURE-HANDLING PATTERN", cap:"The diagram shows intentional commit-before-ACK ordering, not a claim about the exact historical Celery configuration.", n:[["source","S3 + case revision","immutable input reference",29,55],["broker","Redis / Celery","deliver retryable work",254,55],["exec","EC2 · worker","extract bounded chunk",474,55,"accent"],["ledger","PostgreSQL ledger","upsert result, then ACK",474,239,"bound"],["triage","Retry or quarantine","bounded attempts",254,239]],e:[["source","broker"],["broker","exec"],["exec","ledger"],["ledger","broker"],["exec","triage"]]},
 {id:"s05", tag:"RAG", title:"Follow the case, then follow the evidence.", lede:"Scope by authorized case and revision, retrieve candidate facts and passages, then pack only the evidence needed for the requested answer.", trade:"A wider context is not a substitute for scoped retrieval. Separate better ranking from spending more input tokens.", proof:"REPORTED CAPABILITIES · RECONSTRUCTED FLOW", cap:"Embeddings search and structured facts were reported; the precise hybrid, reranking and citation stages shown are design reconstruction.", n:[["scope","Case + revision gate","filter before retrieval",24,85,"bound"],["lex","Lexical + fact path","IDs, dates, known facts",258,24],["vec","Vector candidate path","semantic matches",258,145],["pack","Fuse, rank, pack","dedupe + token budget",482,85,"accent"],["draft","Generate + cite","abstain if unsupported",482,251,"accent"]],e:[["scope","lex"],["scope","vec"],["lex","pack"],["vec","pack"],["pack","draft"]]},
 {id:"s06", tag:"Evidence integrity", title:"When a page changes, old evidence expires.", lede:"Tie retrieval records and citations to document, page and revision. A stale index can answer fluently with evidence that no longer exists.", trade:"A temporarily incomplete answer is better than a polished draft grounded in a superseded page.", proof:"DESIGN RECONSTRUCTION · SYNTHETIC REPLAY", cap:"Revision IDs are fictional. Stale evidence must not cross the case/revision gate; this is a proposed invariant.", n:[["r1","Page revision 01","superseded",25,50],["r2","Page revision 02","active source",25,226],["idx","Index manifest","tracks active revision",253,139,"accent"],["gate","Citation verifier","match active source",479,139,"bound"]],e:[["r1","idx"],["r2","idx"],["idx","gate"]]},
 {id:"s07", tag:"Evaluation", title:"What would make me change the design?", lede:"A synthetic replay separates missing evidence, ranking mistakes and unsupported generation. Compare variants on the same cases before changing infrastructure or model routing.", trade:"Tune the smallest failing stage. A faster pipeline is not a winner if it drops required citations or leaks across case boundaries.", proof:"PROPOSED EVALUATION · SYNTHETIC DATA", cap:"Measure stage latency, evidence recall, citation validity and abstention. Treat authorization and unsupported claims as separate release gates.", n:[["suite","Frozen fixture set","same cases per variant",25,144],["retrieve","Retrieval checks","evidence recall & scope",250,25],["draft","Draft checks","citation and abstention",250,144],["perf","Operating checks","p95, cost, queue age",250,263],["gate","Release gate","veto critical regressions",478,144,"bound"]],e:[["suite","retrieve"],["suite","draft"],["suite","perf"],["retrieve","gate"],["draft","gate"],["perf","gate"]]},
 {id:"s08", tag:"Decision", title:"Scale the stage with evidence.", lede:"Start with durable files, workers and a clear state model. Add retrieval quality and replay gates. Change the actual bottleneck, not the box that looks least modern.", trade:"Keep public discussion centered on decisions, not real cases or unsupported estimates.", proof:"INTERVIEW SYNTHESIS", cap:"This is a design walkthrough, not a production benchmark report.", n:[["own","Durability","S3 + PostgreSQL",25,133],["elastic","Responsiveness","EC2 + bounded workers",251,133,"accent"],["trust","Trust","scoped RAG + eval gates",480,133,"bound"]],e:[["own","elastic"],["elastic","trust"]]}
];
const $ = id => document.getElementById(id);
const NS = "http://www.w3.org/2000/svg";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const repo = document.querySelector('meta[name="stc-feedback-repository"]').content;
const validRepo = /^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/.test(repo);
let active = 0, origin = null, timer = null, draft = null;
function svg(name, attrs, parent, content) {
  const el = document.createElementNS(NS,name);
  for(const [k,v] of Object.entries(attrs)) el.setAttribute(k,v);
  if(content != null) el.textContent = content;
  parent.append(el);
  return el;
}
const boxW=187, boxH=66;
function draw(slide) {
  const graph=$("graph");
  graph.replaceChildren();
  $("diagram-title").textContent=slide.title;
  $("diagram-summary").textContent=slide.n.map(n=>n[1]+": "+n[2]).join(". ")+". Connections: "+slide.e.map(([a,b])=>slide.n.find(n=>n[0]===a)[1]+" to "+slide.n.find(n=>n[0]===b)[1]).join("; ")+".";
  $("diagram-text-body").textContent=$("diagram-summary").textContent;
  const nodes=new Map(slide.n.map(n=>[n[0],n]));
  slide.e.forEach(([a,b],i)=>{
    const A=nodes.get(a), B=nodes.get(b);
    const [,, ,ax,ay]=A, [,, ,bx,by]=B;
    const direct=Math.abs(ax-bx)>100;
    let path;
    if(direct) {
      const fromX=ax+(ax<bx?boxW:0), toX=bx+(ax<bx?-5:boxW+5);
      const fromY=ay+boxH/2, toY=by+boxH/2;
      const mid=(fromX+toX)/2;
      path="M "+fromX+" "+fromY+" C "+mid+" "+fromY+", "+mid+" "+toY+", "+toX+" "+toY;
    } else {
      const x1=ax+boxW/2, x2=bx+boxW/2;
      const y1=ay+(ay<by?boxH:0), y2=by+(ay<by?-5:boxH+5);
      path="M "+x1+" "+y1+" L "+x2+" "+y2;
    }
    svg("path",{d:path,pathLength:"1",class:"edge animated",style:"--delay:"+(100+75*i)+"ms"},graph);
  });
  slide.n.forEach(([,label,sub,x,y,type],i)=>{
    const group=svg("g",{transform:"translate("+x+" "+y+")",class:"node animated "+(type||""),style:"--delay:"+(35*i)+"ms"},graph);
    svg("rect",{width:boxW,height:boxH,rx:10},group);
    svg("text",{class:"label",x:11,y:27},group,label);
    svg("text",{class:"sub",x:11,y:48},group,sub);
  });
}
function resetDraft(){
  draft=null;$("feedback-preview").hidden=true;$("github-submit").hidden=true;$("github-submit").removeAttribute("href");$("download").hidden=true;$("feedback-status").textContent="";
}
function anchorOption(select, value, label){
  const o=document.createElement("option");o.value=value;o.textContent=label;select.append(o);
}
function render(i, from=active, hash=true){
  if(i<0||i>=slides.length) return;
  const slide=slides[i], prior=slides[from];
  active=i;origin=from!==i ? prior : null;
  $("chapter").textContent=("0"+(i+1)).slice(-2)+" / "+slide.tag.toUpperCase();
  $("title").textContent=slide.title;$("lede").textContent=slide.lede;$("tradeoff").textContent=slide.trade;
  $("proof").textContent=slide.proof;$("caption").textContent=slide.cap;
  $("count").textContent=(i+1)+" / "+slides.length;
  $("prev").disabled=i===0;$("next").disabled=i===slides.length-1;
  document.querySelectorAll("#rail button").forEach((button,j)=>{if(i===j)button.setAttribute("aria-current","true");else button.removeAttribute("aria-current");});
  const story=document.querySelector(".story");story.classList.remove("animated");void story.offsetWidth;story.classList.add("animated");
  const select=$("anchor");select.replaceChildren();
  anchorOption(select,"slide:"+slide.id,"Slide "+(i+1)+" · "+slide.tag);
  if(origin) anchorOption(select,"transition:"+origin.id+"--"+slide.id,"Transition · "+origin.tag+" → "+slide.tag);
  if(hash)history.replaceState(null,"","#"+slide.id);
  resetDraft();draw(slide);
}
function stop(){clearInterval(timer);timer=null;$("play").textContent="▶ Play";$("play").setAttribute("aria-pressed","false");}
function move(i){if(i===active)return;stop();render(i)}
slides.forEach((s,i)=>{
  const li=document.createElement("li"),b=document.createElement("button");b.type="button";b.textContent=String(i+1).padStart(2,"0");b.setAttribute("aria-label","Slide "+(i+1)+": "+s.tag);b.addEventListener("click",()=>move(i));li.append(b);$("rail").append(li);
});
$("prev").addEventListener("click",()=>move(active-1));$("next").addEventListener("click",()=>move(active+1));
$("play").addEventListener("click",()=>{
  if(timer){stop();return} if(active===slides.length-1)render(0);
  $("play").textContent="Ⅱ Pause";$("play").setAttribute("aria-pressed","true");
  timer=setInterval(()=>{if(active===slides.length-1){stop();return}render(active+1)},5500);
});
addEventListener("keydown",e=>{
  if(e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.target.closest?.("input,select,textarea,a,[contenteditable],#comments button"))return;
  const i=({ArrowLeft:active-1,ArrowRight:active+1,Home:0,End:slides.length-1})[e.key];
  if(i!==undefined){e.preventDefault();move(i)}
});
function hashIndex(){return slides.findIndex(s=>location.hash==="#"+s.id)}
addEventListener("hashchange",()=>{const idx=hashIndex();if(idx>=0)move(idx)});
const start=hashIndex();
render(start<0?0:start,start<0?0:start,false);
if(reduced.matches)stop();
reduced.addEventListener("change",()=>{if(reduced.matches)stop()});
$("feedback").addEventListener("input",resetDraft);
$("feedback").addEventListener("focusin",stop);
$("feedback").addEventListener("submit",e=>{
  e.preventDefault();stop();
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
    url.search=new URLSearchParams({filename,value:draft.value}).toString();
    $("github-submit").href=url.href;$("github-submit").hidden=false;
    $("feedback-status").textContent="Nothing has been sent. Review the JSON, then use GitHub to sign in and open a public pull request. If the editor does not prefill, add the downloaded JSON at "+filename+".";
  }else $("feedback-status").textContent="Nothing has been sent. Download the JSON to share it with the repository owner.";
});
$("download").addEventListener("click",()=>{
  if(!draft)return;
  const url=URL.createObjectURL(new Blob([draft.value],{type:"application/json"}));
  const link=document.createElement("a");link.href=url;link.download=draft.filename.split("/").pop();link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
});
