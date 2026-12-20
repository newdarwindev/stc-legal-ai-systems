"use strict";
const slides = [
 {id:"s01", tag:"Problem", title:"A case is larger than a prompt.", proof:"REPORTED PROJECT · ILLUSTRATIVE FLOW", cap:"Inputs and outputs are representative. No real document, name, or case number appears.", n:[["uploads","Scans + PDFs","many pages; uneven quality",60,90],["case","Case workspace","incremental submissions",260,154,"accent"],["review","Draft + evidence","reviewable output",460,220]], e:[["uploads","case"],["case","review"]]},
 {id:"s02", tag:"Baseline", title:"Start with the EC2 boxes.", proof:"REPORTED STACK · RECONSTRUCTED TOPOLOGY", cap:"We ran EC2 with Docker Compose. The arrows, worker placement and job protocol are reconstructed.", n:[["client","Browser","case workspace",30,47],["app","EC2 · Web/API","Docker Compose",253,47,"accent"],["db","PostgreSQL","facts + page references",477,47],["files","Amazon S3","original pages",30,194],["queue","Redis","Celery broker",253,194],["worker","Celery workers","bounded page jobs",477,194,"accent"],["model","Model API","tiered routing",477,294]], e:[["client","app"],["app","db"],["app","files"],["app","queue"],["queue","worker"],["worker","db"],["worker","model"]]},
 {id:"s03", tag:"Interactive load", title:"Separate web traffic from batch work.", proof:"RECONSTRUCTED DESIGN OPTION", cap:"The ALB and replicas are proposals. Rates and queue sizes are illustrative.", n:[["bal","AWS ALB","healthy targets",25,141,"bound"],["w1","EC2 · API A","stateless request path",250,42,"accent"],["w2","EC2 · API B","stateless request path",250,242,"accent"],["state","S3 + PostgreSQL","durable shared state",481,42],["jobs","Redis + Celery","bounded background work",481,242]],e:[["bal","w1"],["bal","w2"],["w1","state"],["w2","state"],["w1","jobs"],["w2","jobs"]]},
 {id:"s04", tag:"Reliability", title:"Commit the result, then ACK the job.", proof:"PROPOSED FAILURE-HANDLING PATTERN", cap:"ACK means the worker confirms delivery to the broker. The historical Celery settings are unknown.", n:[["source","S3 + case revision","immutable input reference",29,55],["broker","Redis / Celery","deliver retryable work",254,55],["exec","Page worker","extract bounded chunk",474,55,"accent"],["ledger","PostgreSQL ledger","unique chunk result",474,239,"bound"],["triage","Retry or quarantine","bounded attempts",254,239]],e:[["source","broker"],["broker","exec"],["exec","ledger"],["exec","broker"],["exec","triage"]]},
 {id:"s05", tag:"RAG", title:"Follow the case, then follow the evidence.", proof:"PROPOSED RAG · SYNTHETIC REPLAY", cap:"We used PostgreSQL facts, summaries and semantic search. The historical ranking and prompt assembly are unknown.", n:[["scope","Team, case, revision","filter before retrieval",24,85,"bound"],["lex","Words + facts","IDs, dates, known facts",258,24],["vec","Semantic search","semantic matches",258,145],["pack","Fuse, rank, pack","dedupe + token budget",482,85,"accent"],["draft","Generate + cite","abstain if unsupported",482,251,"accent"]],e:[["scope","lex"],["scope","vec"],["lex","pack"],["vec","pack"],["pack","draft"]]},
 {id:"s06", tag:"Evidence integrity", title:"When a page changes, old evidence expires.", proof:"DESIGN RECONSTRUCTION · SYNTHETIC REPLAY", cap:"In this fictional correction, a reviewer must reopen the active page before approving the revised draft.", n:[["r1","Page revision 01","superseded",25,50],["r2","Page revision 02","active source",25,226],["idx","Index manifest","tracks active revision",253,139,"accent"],["gate","Citation verifier","match active source",479,139,"bound"]],e:[["r1","idx"],["r2","idx"],["idx","gate"]]},
 {id:"s07", tag:"Evaluation", title:"What would make me change the design?", proof:"PROPOSED EVALUATION · SYNTHETIC DATA", cap:"Measure stage latency, evidence recall, citation validity and abstention. Treat authorization and unsupported claims as separate release gates.", n:[["suite","Frozen fixture set","same cases per variant",25,144],["retrieve","Retrieval checks","evidence recall & scope",250,25],["draft","Draft checks","citation and abstention",250,144],["perf","Operating checks","p95, cost, queue age",250,263],["gate","Release gate","veto critical regressions",478,144,"bound"]],e:[["suite","retrieve"],["suite","draft"],["suite","perf"],["retrieve","gate"],["draft","gate"],["perf","gate"]]},
 {id:"s08", tag:"Decision", title:"Which index earns its cost?", proof:"RETROSPECTIVE · DESIGN OPTIONS", cap:"We used PostgreSQL. The historical vector index is unknown. These are options for the same authorized case.", n:[["own","Scoped exact scan","recall reference",25,140,"accent"],["elastic","Postgres ANN","approximate search",251,45],["trust","Vector service","isolated capacity",251,235],["test","Replay edits","recall, freshness, p95",480,140,"bound"]],e:[["own","elastic"],["own","trust"],["elastic","test"],["trust","test"]]}
];
// Each frame lists the visible nodes and the part under discussion.
const stories = {
  s01: [
    ["uploads","uploads","12/1 4/10","Owner account","I was the sole engineer. We used PaddleOCR to read scans for lawyers. A large case could exceed 10,000 pages. How much could we fit into one prompt?","Even a good transcription leaves a question for the reviewer. Which page supports this claim?"],
    ["uploads case","case","5/2","Alternative","One option is to wait for every upload and process the case in one pass. That gives the reader a single snapshot.","A late scan holds up review and forces us to revisit work on unchanged pages."],
    ["uploads case review","review","12/2","Reconstruction","Start review with one useful page. Keep the scan and carry its location alongside each extracted fact into the draft.","Page references take work to maintain. They give the lawyer a way to check the draft while the case grows."],
    ["uploads case review","case review","12/1 8/11","Reported milestone","By the end of 2023, 6–15 lawyers used it daily. We kept document and case summaries and took corrections from reviewers.","If a page cannot be traced back to its scan, fix storage before tuning the reader."]
  ],
  s02: [
    ["client app","app","4/2 5/2","Reported build","We ran the application on EC2 with Compose. A browser request could start work that took much longer than a status lookup.","Keeping OCR in the request would be simple, but a slow scan would tie up the web process."],
    ["client app db files","files db","12/2 4/10","Reconstructed split","We used S3 and self-managed PostgreSQL. Here the original goes to S3 and the case record points to it.","Local files would simplify the first upload. Shared references let another process reopen the same input."],
    ["client app db files queue worker","queue worker","6/1 8/11","Reported build","We used Redis and Celery for bounded page work. In this reconstruction the API records a job and hands its reference to a worker through Redis.","Returning a job ID frees the request. Now the interface has to show pending work."],
    ["client app db files queue worker model","worker model","7/11 9/9","Reported routing","In 2023 we routed routine work to GPT-3.5 and complex work to GPT-4. We tracked tokens per case. Savings are unknown.","Calling the stronger model every time simplifies routing. Before paying for more calls, check queue age and provider limits."]
  ],
  s03: [
    ["w1 state jobs","w1 jobs","4/2 12/4","Capacity scenario","We ran EC2 and Celery. Suppose status checks slow down during an upload burst. The API and the workers may be competing for capacity.","Adding workers could make contention worse. Check API latency alongside queue age."],
    ["bal w1 state jobs","bal w1","4/3 6/2","Alternative","A larger EC2 instance keeps deployment simple but leaves one failure point. An Application Load Balancer (ALB) can route around a failed replica.","With a single API target, the same process still handles every request."],
    ["bal w1 w2 state jobs","w2 state","9/11 12/7","Proposed split","Rule out database waits first. If the API itself is saturated, route requests across healthy stateless replicas. Both read the same case records and can enqueue work.","Shared state makes either replica usable, but both still depend on the database."],
    ["bal w1 w2 state jobs","jobs","9/10 12/4","Illustrative capacity","Suppose 25 pages arrive each minute. At 40 processed per minute, 450 queued pages drain in 30 minutes. A provider cap of 25 leaves the queue flat.","With fast status checks and no provider headroom, limit intake. Neither API replicas nor more workers can lift that cap."]
  ],
  s04: [
    ["source broker exec","exec","4/7 10/4","Reported issue · synthetic crash","We saw duplicates and ordering problems. To explore a possible cause, imagine a worker disappearing after saving a page but before acknowledging it.","The historical recovery path is uncertain. How could a retry tell what was saved?"],
    ["source broker exec ledger","ledger","10/6 12/3","Alternative","Acknowledging on receipt would cut repeat deliveries. A crash before the database write could then leave a missing page.","Waiting for commit permits retries, but an external call may still run twice."],
    ["source broker exec ledger","ledger broker exec","12/3","Proposed replay","Key the result by case, revision and chunk. Commit it before acknowledging. On redelivery, look up that key and reuse a completed result.","The unique write protects the saved result. It cannot recover an unsaved provider response."],
    ["source broker exec ledger triage","triage","4/7","Change trigger","If the same scan repeatedly fails, stop retrying and flag the page for review. Let other pages finish.","A partial case needs explicit gaps. Retrieval must distinguish a missing source from a negative answer."]
  ],
  s05: [
    ["scope vec","scope vec","4/5 12/8","Synthetic miss","We built semantic search. Try it on a fictional question. How many boxes arrived? The closest passage is the plan. It says how many were expected.","Even within the right case, reading just the top hit saves tokens but leaves delivery unproven."],
    ["scope vec lex","lex vec","12/8 5/5","Compare candidates","In the replay, taking three semantic hits finds the receipt but adds a conflicting date on another question. Exact words and reviewed fields can separate a receipt from a plan.","Exact matching alone can miss paraphrases or OCR errors. Keep the same reader and test both paths together."],
    ["scope vec lex pack","scope pack","8/5 12/5 12/12","Proposed choice","Authorize the team and case first. Search only the active revision, using words and facts alongside semantic matches in parallel. Merge duplicate spans and prefer the receipt for delivery.","Reserve output space and keep citations whole. In a separate synthetic test, expanding from 4K to 8K admits conflicting evidence and the reader abstains."],
    ["scope vec lex pack draft","pack draft","12/9 11/28","Synthetic timing · change trigger","Cite the receipt or abstain. Start with parallel hybrid search at 539 ms p95. Dense search with two reranked pairs took 654 ms against a 600 ms target in this replay.","If the receipt is missing, fix retrieval. If it ranks too low, test selective reranking on new cases. Keep it only if support improves within budget."]
  ],
  s06: [
    ["r1 idx","r1","8/11 12/6","Synthetic correction","We took reviewer corrections. Suppose a lawyer replaces the receipt. The index still points to the old page, so a previously supported answer can now mislead.","Keeping the last answer available avoids a gap at the cost of showing a superseded value."],
    ["r1 r2 idx","r2","10/10","Alternative","Rebuilding the entire case would simplify invalidation. A targeted refresh needs a map from each revision to chunks and facts.","That extra bookkeeping lets unrelated pages stay searchable."],
    ["r2 idx gate","idx gate","12/6","Proposed correction","Quarantine the old entries and invalidate dependent summaries and answers. Admit the replacement only when the citation matches the active page.","While the index catches up, withhold affected claims and retain old approvals as history."],
    ["r2 idx gate","gate","10/15 12/6","Change trigger","Require fresh review before exporting the revised draft. Replay the original question against the corrected page.","If the old citation survives, block export and trace the stale reference before adjusting ranking."]
  ],
  s07: [
    ["suite retrieve","retrieve","4/5 7/9","Proposed control","We used semantic search. To test its contribution, freeze cases and label each supporting page or expected refusal. Compare words and facts alone with the same search plus semantic matches.","Keep each case in one split. Trace the receipt from candidate list to prompt to citation before blaming the reader."],
    ["suite retrieve draft","draft","10/26","Synthetic comparison","In V10, widening from one hit to three raised page recall from 2/3 to 3/3. Yet supported answers fell from 2/3 to 1/3. Hybrid search with one hit supported all three.","The fourth question had no source. Score that refusal separately so a system that always abstains cannot win."],
    ["suite retrieve draft perf","perf","11/30 12/9","Synthetic latency test","In V11, a 60 ms reranking deadline kept p95 at 599 ms. With a five-pair cap, all 80 calls fell back to the original order.","Only 67% of answerable events had support. Repeating four questions gives more timings, but the test still has only four questions."],
    ["suite retrieve draft perf gate","gate","8/10 12/10","Synthetic release decision","In a separate V8 example, the challenger improves from 2/4 to 3/4 correct but adds an unsupported date. Reject it. Keep the control and add the failure to regression tests.","Block stale citations and cross-case evidence too. Require a clean gain on fresh cases before a shadow trial."]
  ],
  s08: [
    ["own","own","4/5 12/11","Proposed baseline","We kept facts in PostgreSQL and originals in S3. Start by comparing the query with every eligible vector in the case. Keep the page links in the database.","An exact scan gives a recall reference for approximate search. It gets slower as the eligible set grows."],
    ["own elastic","elastic","11/31 12/11","Local index","If exact search misses the latency budget, try an approximate nearest-neighbor index in Postgres. It can reduce search work while keeping updates close to the facts.","Building the index costs time. Check whether filtering leaves too few eligible hits, especially in small cases."],
    ["own elastic trust","trust","11/32 12/11","Separate service","Move vectors out only if concurrent search interferes with case updates or needs independent capacity. A separate service can isolate that load.","Now access checks, correction replay and recovery must work across two stores. Measure lag after a page replacement."],
    ["own elastic trust test","test own","12/11 12/7","Decision rule","Replay the lawyer’s question while the receipt changes. Compare recall with exact search, check p95 during updates and open the cited page from the draft.","Keep the simplest option that meets the budget and cites the current receipt. If a stale answer survives, stop rollout and return to manual review."]
  ]
};
// V8 pairs two parallel stories. The public copy omits the original opening.
const year = {
  s05:[
    ["0–3","A timeout repeats the whole case. Queue pages separately."],
    ["6","A summary drops the receipt. Link each fact to its source."],
    ["9","Keep the event, value and citation in the same passage."],
    ["12","Replace the receipt with a signature and require abstention."]
  ],
  s07:[
    ["0–3","A plausible date fools a reviewer. Label missing inputs first."],
    ["6","Trace where the receipt disappears with the question fixed."],
    ["9","Blind reviewers to which system produced each answer."],
    ["12","An unsupported date vetoes the higher score."]
  ]
};
const $ = id => document.getElementById(id);
const NS = "http://www.w3.org/2000/svg";

const repo = document.querySelector('meta[name="stc-feedback-repository"]').content;
const validRepo = /^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/.test(repo);
let active = -1, draft = null;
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
  const nodes=new Map(slide.n.map(n=>[n[0],n]));
  slide.e.forEach(([a,b])=>{
    const A=nodes.get(a), B=nodes.get(b);
    const [,, ,ax,ay]=A, [,, ,bx,by]=B;
    const direct=Math.abs(ax-bx)>100;
    let path;
    if(a==="exec" && b==="broker"){
      // Return acknowledgement runs above the delivery arrow.
      path="M 568 55 V 20 H 348 V 50";
    } else if(direct) {
      const fromX=ax+(ax<bx?boxW:0), toX=bx+(ax<bx?-5:boxW+5);
      const fromY=ay+boxH/2, toY=by+boxH/2;
      const mid=(fromX+toX)/2;
      path="M "+fromX+" "+fromY+" C "+mid+" "+fromY+", "+mid+" "+toY+", "+toX+" "+toY;
    } else {
      const x1=ax+boxW/2, x2=bx+boxW/2;
      const y1=ay+(ay<by?boxH:0), y2=by+(ay<by?-5:boxH+5);
      path="M "+x1+" "+y1+" L "+x2+" "+y2;
    }
    svg("path",{d:path,pathLength:"1",class:"edge"},graph);
  });
  slide.n.forEach(([,label,sub,x,y,type])=>{
    const group=svg("g",{transform:"translate("+x+" "+y+")",class:"node "+(type||"")},graph);
    svg("rect",{width:boxW,height:boxH,rx:10},group);
    svg("text",{class:"label",x:11,y:27},group,label);
    svg("text",{class:"sub",x:11,y:48},group,sub);
  });
}
function resetDraft(){
  draft=null;$("feedback-preview").textContent="";$("feedback-preview").hidden=true;$("github-submit").hidden=true;$("github-submit").removeAttribute("href");$("download").hidden=true;$("feedback-status").textContent="";
}
function anchorOption(select, value, label){
  const o=document.createElement("option");o.value=value;o.textContent=label;select.append(o);
}
const frames=slides.flatMap((slide,i)=>stories[slide.id].map((data,j)=>({
  slide,i,j,data,hash:"#"+slide.id+(j ? "-"+(j+1) : "")
})));
function render(index){
  const {slide,i,j,data}=frames[index];
  const previous=frames[active]?.slide;
  active=index;
  const [visible,focus,page,phase,lede,trade]=data;
  $("chapter").textContent=slide.tag+" · "+phase;
  $("title").textContent=slide.title;
  $("lede").textContent=lede;
  $("tradeoff").textContent=trade;
  $("proof").textContent=slide.proof;
  $("caption").textContent=slide.cap;
  $("sources").replaceChildren();
  const milestone=year[slide.id]?.[j];
  $("year").hidden=!milestone;
  const refs=new Set(page.split(" "));
  if(milestone){
    const [month,lesson]=milestone;
    $("year").textContent="V8 · Fictional year · Month "+month+" — "+lesson;
    const parity=slide.id==="s05" ? 1 : 2;
    if(!j)refs.add("8/"+parity);
    refs.add("8/"+(parity+2*(j+1)));
  }
  for(const ref of refs){
    const [version,p]=ref.split("/");
    const link=document.createElement("a");
    link.href="archive/v"+version+"-public.pdf#page="+p;
    link.target="_blank";
    link.rel="noopener";
    link.textContent="V"+version+" · p. "+p+" ↗";
    $("sources").append(link);
  }
  $("count").textContent="Slide "+(i+1)+"/"+slides.length+" · Step "+(j+1)+"/"+stories[slide.id].length;
  $("prev").disabled=index===0;
  $("next").disabled=index===frames.length-1;
  document.querySelectorAll("#rail button").forEach((button,k)=>{
    if(i===k)button.setAttribute("aria-current","true");
    else button.removeAttribute("aria-current");
  });
  if(previous!==slide){
    const select=$("anchor");
    select.replaceChildren();
    anchorOption(select,"slide:"+slide.id,"Slide "+(i+1)+" · "+slide.tag);
    if(previous) anchorOption(select,"transition:"+previous.id+"--"+slide.id,"Transition · "+previous.tag+" → "+slide.tag);
    resetDraft();
    draw(slide);
  }
  const shown=visible.split(" "), hot=focus.split(" ");
  const labels=new Map(slide.n.map(([id,label])=>[id,label]));
  const connections=[];
  // Keep coordinates fixed as the synthetic example changes state.
  const details={
    s01:{case:j===1 ? "wait for all uploads" : "review page by page", review:j===3 ? "reviewer corrections" : "fact + page link"},
    s02:{worker:j===3 ? "route by complexity" : "bounded page jobs"},
    s03:{jobs:j===3 ? "25 in / 25 out per min" : "bounded background work"},
    s04:{exec:["crash before ACK","early ACK risks loss","ACK after commit","stop repeated failures"][j],
      ledger:["","missing on crash","reuse saved result","mark partial case"][j]},
    s05:{vec:["top 1 · plan only","top 3 include receipt","match paraphrases","match paraphrases"][j], lex:"ID + document type",
      pack:j===3 ? "hybrid · 539 ms p95" : "receipt + span ID", draft:"receipt or abstain"},
    s06:{idx:["old page indexed","refresh pending","replacement indexed","verify on export"][j]},
    s07:{retrieve:j===1 ? "3/3 pages at k = 3" : "did the receipt surface?",draft:j===1 ? "1/3 supported at k = 3" : "does the claim match?",
      perf:j===2 ? "80/80 timeouts" : "p95, cost, review load", gate:"reject unsupported date"}
  }[slide.id] || {};
  const description=([id,,sub])=>details[id] || sub;
  [...$("graph").children].forEach((el,k)=>{
    const edge=slide.e[k];
    const ids=edge || [slide.n[k-slide.e.length][0]];
    if(!edge)el.children[2].textContent=description(slide.n[k-slide.e.length]);
    const ack=edge && edge[0]==="exec" && edge[1]==="broker";
    const on=ids.every(id=>shown.includes(id)) && (!ack || j>=2);
    el.classList.toggle("shown",on);
    el.classList.toggle("hot",ids.some(id=>hot.includes(id)));
    if(edge && on)connections.push(ids.map(id=>labels.get(id)).join(" → ")+(ack ? " (ACK after commit)" : ""));
  });
  const summary="Focus on "+hot.map(id=>labels.get(id)).join(" and ")+". "+
    slide.n.filter(([id])=>shown.includes(id)).map(node=>node[1]+" — "+description(node)).join(". ")+". "+connections.join(", ");
  $("compact").replaceChildren();
  for(const node of slide.n){
    if(!shown.includes(node[0]))continue;
    const item=document.createElement("li");
    item.textContent=node[1]+" · "+description(node);
    item.classList.toggle("hot",hot.includes(node[0]));
    $("compact").append(item);
  }
  $("diagram-summary").textContent=summary;
  $("diagram-text-body").textContent=summary;
  $("focus-label").textContent="Focus · "+hot.map(id=>labels.get(id)).join(" + ");
}
let timer=null;
function pause(){
  if(timer!==null)clearInterval(timer);
  timer=null;
  $("play").textContent="Play";
}
function move(index,automatic=false){
  if(!automatic)pause();
  if(!frames[index] || (index===active && location.hash===frames[index].hash))return;
  const hash=frames[index].hash;
  try {
    history.pushState(null,"",hash);
  } catch {
    // Local viewers may reject History API writes.
    location.hash=hash;
  }
  render(index);
  if(index===frames.length-1)pause();
  if(!automatic && $("deck").getBoundingClientRect().top<0)
    $("deck").scrollIntoView({behavior:"instant"});
}
function restore(){
  if(location.hash==="#comments" && active>=0)return;
  const index=Math.max(0,frames.findIndex(f=>f.hash===location.hash));
  if(index!==active){pause();render(index)}
}
slides.forEach((s,i)=>{
  const li=document.createElement("li"),b=document.createElement("button");
  b.type="button";
  b.textContent=String(i+1).padStart(2,"0");
  b.setAttribute("aria-label","Slide "+(i+1)+": "+s.tag);
  b.addEventListener("click",()=>move(frames.findIndex(f=>f.slide===s)));
  li.append(b);
  $("rail").append(li);
});
$("prev").addEventListener("click",()=>move(active-1));
$("next").addEventListener("click",()=>move(active+1));
addEventListener("keydown",e=>{
  if(e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.target.closest?.("input,select,textarea,a,[contenteditable],#comments,details"))return;
  const index=({ArrowLeft:active-1,ArrowRight:active+1,Home:0,End:frames.length-1})[e.key];
  if(index!==undefined){e.preventDefault();move(index)}
});
$("play").addEventListener("click",()=>{
  if(timer!==null){pause();return}
  if(active===frames.length-1)move(0);
  $("play").textContent="Pause";
  timer=setInterval(()=>move(active+1,true),15000);
});
$("feedback").addEventListener("focusin",pause);
$("jump").addEventListener("click",e=>{
  e.preventDefault();
  pause();
  $("anchor").focus();
  $("comments").scrollIntoView();
});
globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.addEventListener?.("change",pause);
addEventListener("hashchange",restore);
addEventListener("popstate",restore);
restore();
$("feedback").addEventListener("input",resetDraft);

$("feedback").addEventListener("submit",e=>{
  e.preventDefault();
  pause();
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
