"use strict";
const slides = ["Intake","Jobs","Scale","Retry","RAG","Edits","Eval","Index"]
  .map((tag,i)=>({tag,id:"s0"+(i+1)}));

// Page numbers refer to the reviewed PDFs. Each beat belongs to one URL.
function beat(pages,title,scope,fields,check,detail){
  return {pages,title,scope,fields,check,detail};
}
const stories = {
  s01:[
    beat("4/2 4/10 12/1 4/8","EC2 boundary · scan → page facts","Reported stack · reconstructed paths",
      {"2022":"OCR + NLP baseline (inferred)","input":">10,000 pages / large case","request":"EC2 / Docker Compose","batch":"Redis → Celery → PaddleOCR","state":"S3 bytes · PostgreSQL facts"},
      "Inline OCR ⇒ slow scan holds an API slot",
      "Owner report covers components and case size. Ingress, host placement and exact edges are unknown. Separate the upload response from the lifetime of a page task."),
    beat("5/2 12/1","Batch barrier on the last scan","Synthetic · one batch per case",
      {unit:"C7 / pages 1…43",ready:"42 / 43",pending:"p43 · upload incomplete",latency:"T_review ≥ max(T_page)",retry:"case restart without checkpoints"},
      "p42 ready ∧ p43 pending ⇒ review blocked",
      "One case snapshot gives a single completeness check. Inject a late page and measure time to first reviewable fact. With no page checkpoints, a timeout repeats completed work."),
    beat("12/2 10/10","Page checkpoint + source locator","Proposed · synthetic IDs",
      {object:"C7/D2/r1.pdf",span:"page=42 · offsets=[80,96)",fact:"F8 = received(9)",source:"F8 → D2/r1/p42/B",pending:"p43 · omitted from draft"},
      "Reject F8 if B cannot reopen the same revision",
      "B names a span in the saved OCR text. Keep the scan with the text revision. The reviewer can inspect page 42 while page 43 is absent, provided the draft exposes the gap."),
    beat("4/8 8/11 12/1","Reviewer correction → summary rebuild","Reported use · proposed invalidation",
      {"2022":"starting point reconstructed","end 2023":"6–15 lawyers daily","reported":"human edits · semantic search","rollup":"page → document → case","unknown":"rollout dates · edit protocol"},
      "Summary lacks a source span ⇒ reopen the scan",
      "Owner recollection supports document and case summaries and corrections. Recomputing parents from corrected facts is a design choice. Daily users do not establish peak concurrency.")
  ],
  s02:[
    beat("4/2 5/2","Synchronous OCR vs status GET","Reported EC2 · synthetic timing",
      {host:"EC2 / Docker Compose",load:"1 free request slot",upload:"POST /cases/C7/pages",poll:"GET /jobs/J-07",wait:"queue time ≥ residual OCR"},
      "All slots in OCR ⇒ status GET waits",
      "Run the bounded single-page variant inline only if it fits the request deadline. A second process or a worker pool changes the contention assumption."),
    beat("12/2 10/3","Object PUT before job COMMIT","Reconstructed · synthetic request",
      {body:"PDF bytes → S3",key:"C7/D2/r1.pdf",row:"jobs(J-07, key, pending)",reply:"202 {job_id: J-07}",cleanup:"orphan key → reconcile"},
      "No durable job row ⇒ no 202",
      "A local spool ties retries to a host. With shared storage, a failed database insert after PUT can orphan bytes. Reconcile unreferenced keys after a grace period."),
    beat("5/2 10/3 12/3","Redis payload vs S3 body","Reported services · proposed job protocol",
      {job_id:"J-07 (synthetic)",task:"{job_id, page, rev}",body:"worker GET C7/D2/r1.pdf",state:"pending → running → done",poll:"GET /jobs/J-07 → 41 saved"},
      "COMMIT without enqueue ⇒ rescan pending jobs",
      "Persist dispatch intent in the job transaction. A dispatcher can publish twice after a crash. Bound page concurrency and deduplicate results. The 202 acknowledges persistence only."),
    beat("8/11 7/11 4/7","Model routing + per-case tokens","Reported 2023 routes · proposed egress",
      {routine:"GPT-3.5",complex:"GPT-4",meter:"Σ(input + output) per case",egress:"minimize text before HTTPS",unknown:"snapshots · savings · limits"},
      "429 ⇒ back off within the case budget",
      "One model simplifies dispatch. Tiering adds a classification decision. Compare correction rates and tokens per case before inferring savings. Historical payload controls were not audited.")
  ],
  s03:[
    beat("4/2 12/4 12/7","Status p95 vs oldest queued page","Synthetic load · shared-host hypothesis",
      {"GET p95":"↑ · inspect API CPU / slots","DB waits":"↑ ⇒ trace SQL before scaling","job age":"↑ ⇒ check worker occupancy","provider":"429 ↑ ⇒ reduce concurrency"},
      "Fast GET + old jobs ⇒ API replicas miss the bottleneck",
      "Compare upload and no-upload intervals. Hold page mix fixed. A slow database can inflate both status time and job age. Inspect connection waits independently of host CPU."),
    beat("4/10 12/4","ALB with one healthy target","Proposal · synthetic health check",
      {vertical:"larger EC2 · same fault domain",ingress:"HTTPS → ALB → API A",probe:"GET /health → 200",failure:"A down ⇒ 0 healthy targets"},
      "One target ⇒ no spare API capacity",
      "A larger host avoids replica coordination. A load balancer needs another healthy destination to tolerate target loss. Historical ALB use and availability zones are unknown."),
    beat("4/10 9/11 12/7","Stateless API replicas across AZs","ALB + AZ layout proposed · synthetic IDs",
      {upload:"POST bytes → A → S3",status:"GET J-07 → B → PostgreSQL",dispatch:"either API → Redis → Celery",failure:"A down → retry via B",scale:"GET p95 ↑ · DB waits flat"},
      "Shared DB down ⇒ both replicas lose status",
      "Use shared job state and idempotent submission keys. A retry after target loss must recover the same job. This diagram assumes healthy storage and makes no database failover claim."),
    beat("12/4 9/10","Queue drain under a provider cap","Synthetic · constant rates in pages/min",
      {backlog:"Q₀ = 450 · λ = 25",service:"μ = min(workers, provider)",drain:"450 / (40 − 25) = 30 min",capped:"μ = 25 ⇒ ΔQ = 0",signal:"oldest age ↑ + spare quota"},
      "μ ≤ λ ⇒ throttle intake or raise the cap",
      "Assume a fixed page cost and no retries. Increase worker concurrency only when queue age rises and the provider has headroom. Adding web replicas leaves μ unchanged.")
  ],
  s04:[
    beat("4/7 12/3 10/4","Worker crash after COMMIT, before ACK","Reported duplicates · synthetic trace",
      {delivery:"J-07 / D2 / r1 / p42",broker:"in flight · late ACK",database:"result durable · 42 saved",failure:"worker exits · ACK absent",retry:"lease expiry → redelivery"},
      "Missing ACK ≠ missing result",
      "Assume at-least-once delivery with a visibility timeout. ACK confirms delivery to the broker. Duplicate and ordering problems were reported, but the recovery path and Celery settings are unknown."),
    beat("10/6 12/3","Early ACK + crash before write","Synthetic counterexample · early ACK",
      {t0:"p42 delivered",t1:"broker removes task",t2:"worker exits before INSERT",ledger:"41 saved · p42 missing",retry:"none from broker"},
      "ACK ∧ no result ⇒ silent gap without reconciliation",
      "Early acknowledgement suppresses redelivery. Compare expected pages to committed keys to find the missing page. The early ACK is a counterfactual variant of the pre-commit crash."),
    beat("12/3 10/5 4/7","Redelivery hits the idempotency key","Proposed · synthetic replay",
      {key:"K = (C7,D2,r1,p42,OCR)",guard:"UNIQUE(K) · check done first",hit:"reuse result → ACK",miss:"call → INSERT → COMMIT → ACK",race:"conflict → read winning row"},
      "1 durable row per K ≠ exactly one provider call",
      "A provider response lost before commit can incur a second charge. Use the same key on redelivery. A unique insert prevents duplicate saved results even if two workers miss the initial lookup."),
    beat("4/7 10/6","Retry budget exhausted on p42","Proposed · synthetic retry limit",
      {limit:"3 attempts per page",delay:"exponential backoff + jitter",terminal:"persist gap → ACK",status:"J-07 partial · p42 failed",review:"retry p42 after correction"},
      "Missing source ⇒ abstain on dependent claims",
      "A persistent OCR failure should leave a durable review item. Other pages continue. A partial case cannot prove that a fact is absent.")
  ],
  s05:[
    beat("4/5 12/5 12/8 11/28 10/11","Dense top-1 misses the receipt","Synthetic · plan A vs receipt B",
      {query:"How many boxes arrived?",grant:"team T1 → case C7 · else 403",scope:"active r1 ∩ index E1",eligible:"5 / 7 spans · top 3 shown",gold:"B = received(9)"},
      "A = planned(12) ⇒ no delivery evidence",
      "Semantic search was reported. Ranking, index versions and the prompt are reconstructed. The plan and receipt quantities and their mapping to V11 scores are illustrative. Filter before ranking so another case cannot consume k. Join selected span IDs to facts on the same document, revision and page."),
    beat("11/28 12/8 10/26","Candidate width vs rerank cutoff","V11 synthetic scores · A/B mapping illustrative",
      {dense:"N=5 → top 3 includes B",lexical:"“received” → B · OCR risk",pairs:"score first 2 · tail unchanged",cutoff:"final k=1 → B",probe:"dense ≥ 0.90 would drop B"},
      "B filtered upstream ⇒ reranker cannot recover it",
      "The V11 replay has its field floor off. The 0.90 dense threshold is a counterexample. Compare order within each scorer, never raw scores across models. Merge lexical, fact and dense hits by span ID. A deadline miss restores the scoped first-stage order."),
    beat("11/33 11/34 12/12 12/5","Retrieval miss vs context drop","V11 synthetic · date query · k=3",
      {window:"4,096 − 384 instructions",chat:"− 1,200 query + history",schema:"− 320 − 1,024 output",budget:"1,168 incl. citations",drop:"720 > 648 left after 520"},
      "8K admits conflicting date ⇒ abstain",
      "Absent from candidates means a retrieval miss. Present but below k means a rank loss. A selected section may still exceed the token budget. Reassemble 512-token chunks, remove 64-token overlap once, deduplicate neighbors and keep citations intact."),
    beat("12/5 12/9 12/10","Citation check + end-to-end p95","V12 synthetic · 80 events / 4 questions",
      {support:"9 boxes → D2/r1/p42/B",citation:"9 [A] → wrong source",answer:"12 [B] → wrong value",absent:"no receipt → abstain",target:"p95 ≤ 600 ms · 80 totals"},
      "Only parallel hybrid ≤ 600 ms here",
      "A valid locator alone cannot prove the answer. Verify the event and quantity at the active span. Repeated timings supply four distinct questions. Test selective reranking on fresh cases before paying its latency cost.")
  ],
  s06:[
    beat("8/11 12/6 10/10","Receipt r2 vs cached answer r1","Synthetic edit · proposed consistency check",
      {source:"C7/D2 active_rev = r2",index:"B → r1 / E1",cache:"Q → 9 [B@r1]",read:"compare active_rev on hit",miss:"manual scan until rebuild"},
      "cached.rev ≠ active_rev ⇒ suppress answer",
      "Reviewer corrections were reported. Keeping the previous answer visible during reindexing reduces gaps but risks citing a superseded value. Changing the active revision must block stale reads immediately."),
    beat("10/10 11/31","Reverse lookup for affected spans","Proposed · synthetic dependency map",
      {lookup:"D2/r1 → chunks → facts",index:"(doc, rev, page, span, E1)",replace:"upsert D2/r2 only",retain:"independent documents",audit:"diff locators against SQL"},
      "Missing dependency edge ⇒ rebuild wider scope",
      "A full case rebuild avoids maintaining a reverse map. Targeted work saves recomputation only if the map includes derived facts, rollups and cited drafts. Dispatch from committed source revisions."),
    beat("12/6 11/30","Index rebuild while r1 is quarantined","Synthetic edit · proposed read checks",
      {evict:"r1 hits · summaries · answers",key:"T1/C7/rev/E1/query/settings",cache:"candidate IDs only",verify:"grant + live span on every hit",publish:"r2 coverage verified → swap"},
      "Grant revoked or revision changed ⇒ discard hit",
      "Pin the embedding and index versions. Reconcile rebuilt IDs against current PostgreSQL rows before publishing. Recheck access and revision after loading candidate IDs, including during concurrent edits."),
    beat("10/15 12/6","Export r2 with r1 approval","Proposed · synthetic revision test",
      {draft:"r2 → reopen B on p42",stale:"approve(r1) → 409",denied:"missing case grant → 403",current:"approve(r2) → export r2",history:"r1 approvals retained"},
      "Recheck grant + revision at export commit",
      "Replay the quantity question on the replacement. Bind review to the exact draft and source revision. If either changes during review, block export until the new evidence is approved.")
  ],
  s07:[
    beat("7/9 10/26 12/10","Paired retrieval ablation","Proposed split · synthetic labels",
      {split:"disjoint case IDs",freeze:"corpus · reader · k · prompt",gold:"3 source spans + 1 refusal",trace:"eligible → top k → pack → cite",review:"blind to retrieval variant"},
      "Same case in train and test ⇒ discard comparison",
      "Pair outputs by question. For each miss, log the first missing gold span ID. For a packed gold span, grade the claim and citation separately. Score fee refusal outside answerable recall."),
    beat("10/26","Recall@3 rises, support falls","V10 synthetic · identical reader",
      {recall:"gold page in top k / 3",support:"correct + cited / 3",noise:"2 → 9 distractors at k=3",conflict:"date + place withheld",fee:"1/1 abstention per setting"},
      "Reject wider k · retest hybrid on OCR errors",
      "The quantity miss clears at k=3, but extra material introduces two conflicts. Hybrid top-1 benefits from an exact cue on this fixture. Challenge it with paraphrases and new case IDs."),
    beat("11/30 12/9","Rerank deadline restores dense order","V11 synthetic · 5 pairs · cache off",
      {search:"max(42 + 45, 0) = 87 ms",total:"auth + search + pair + pack + TTFT + decode",event:"16+87+60+16+130+155 = 464 ms",p95:"sorted totals[76 of 80]",support:"67% of 60 answerable events"},
      "599 ms p95 · all 80 reranks discarded",
      "Search overlaps embedding plus vector scan with the lexical branch, disabled here. TTFT is model start to first token. Use the 76th complete request, never a sum of stage percentiles. Four unique questions cannot establish production gains."),
    beat("8/10 12/10 12/7","Unsupported date vetoes release","Synthetic · 4 questions",
      {paired:"2 wins · 1 loss",veto:"new unsupported date",guards:"leakage = stale citations = 0",shadow:"control serves · compare costs",rollback:"pin build · keep r2"},
      "Veto ⇒ reject + add regression test",
      "Only a clean held-out gain within latency, review and cost limits enters shadow. Inject stale evidence and cross-case IDs. Stop on any leak, pin the control and send affected cases to manual review.")
  ],
  s08:[
    beat("4/5 12/11 11/31","Exact scan over eligible vectors","Proposed PostgreSQL path · synthetic IDs",
      {scope:"T1 ∩ C7 ∩ active revision",vector:"span ID + embedding E1",work:"N eligible × d dimensions",rank:"cosine descending · k=2",control:"exact top 2 = {41, 42}"},
      "Scoped scan p95 over budget ⇒ test ANN",
      "PostgreSQL facts and semantic search were reported. Vector storage is unknown. The example maps illustrative IDs to the V11 bucket layout. Keep page links authoritative and record the exact neighbors per query."),
    beat("11/31 11/32 12/11","IVF probe count vs overlap@2","V11 synthetic buckets · proposed local ANN",
      {probe:"A={41,43,45} · B={42,44}",metric:"|ANN₂ ∩ exact₂| / 2",one:"3 scores · misses 42",both:"5 scores · exact work here",cost:"build time + filter underfill"},
      "Fewer than k eligible hits ⇒ expand or scan",
      "Compare a local Postgres approximate index with the same filtered exact scan. Overlap measures agreement with exact neighbors, not answer quality. Retain the scan if extra probes eliminate the work savings."),
    beat("11/32 12/11","Vector service lags a committed edit","Proposed isolation · synthetic replay",
      {trigger:"search stalls case writes",publish:"replay versioned upserts",return:"candidate IDs + revision",check:"SQL grant + revision join",lag:"t(searchable r2) − t(commit r2)"},
      "Service returns r1 ⇒ reject and read source",
      "A separate service isolates load but introduces a second recovery path. Replay duplicate and reordered edits. Reject older revisions, reconcile missing IDs and measure update lag under concurrent search."),
    beat("12/11 12/7 11/32","Rollback during a receipt update","Proposed rollout · synthetic fault injection",
      {control:"pin build + exact scan",t0:"replace receipt r1 → r2",t1:"query under concurrent writes",compare:"overlap@2 · p95 · active span",rollback:"app only · preserve r2"},
      "Stale citation ⇒ stop rollout, manual review",
      "Keep scoped exact search while it meets the budget. Add a local index only for measured latency pressure and isolate search only for measured contention. A standby index must reconcile to r2 before it can serve.")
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
  const {pages,title,scope,fields,check,detail}=data;
  $("chapter").textContent=slide.id.slice(1)+" / "+slide.tag;
  $("title").textContent=title;
  $("proof").textContent=scope;
  $("fields").replaceChildren();
  for(const [key,value] of Object.entries(fields)){
    const term=document.createElement("dt"),definition=document.createElement("dd");
    term.textContent=key;
    definition.textContent=value;
    $("fields").append(term);
    $("fields").append(definition);
  }
  $("check").textContent=check;
  $("scope").textContent=detail;
  $("sources").replaceChildren();
  const milestone=year[slide.id]?.[j];
  $("year").hidden=!milestone;
  const refs=new Set(pages.split(" "));
  if(milestone){
    const [month,lesson]=milestone;
    $("proof").textContent+=" · V8 fictional M"+month;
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
    link.textContent="V"+version+" p."+p;
    $("sources").append(link);
  }
  $("count").textContent="Slide "+(i+1)+"/"+slides.length+" · Step "+(j+1)+"/"+stories[slide.id].length;
  const focused=document.activeElement;
  $("prev").disabled=index===0;
  $("next").disabled=index===frames.length-1;
  // A button disabled by its own keyboard activation loses native focus.
  if(focused===$("prev") && index===0)$("next").focus({preventScroll:true});
  if(focused===$("next") && index===frames.length-1)$("prev").focus({preventScroll:true});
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
  }
  drawScene(index);
}

const preference=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
let motion=!preference?.matches;
function setMotion(enabled){
  motion=enabled;
  $("motion").setAttribute("aria-pressed",String(enabled));
  $("replay").disabled=!enabled;
  if(!enabled)for(const anim of $("deck").getAnimations?.({subtree:true}) || [])anim.cancel();
}
function drawScene(index){
  const {data,i,j}=frames[index];
  const trace=illustrate(i,j,motion);
  $("diagram-title").textContent=data.title;
  $("diagram-summary").textContent=trace;
  $("diagram-text-body").textContent=trace;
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
  const number=document.createElement("span");
  number.textContent=String(i+1).padStart(2,"0");
  b.append(number);
  b.title=s.tag;
  b.setAttribute("aria-label","Slide "+(i+1)+": "+s.tag);
  b.addEventListener("click",()=>move(frames.findIndex(f=>f.slide===s)));
  li.append(b);
  $("rail").append(li);
});
$("prev").addEventListener("click",()=>move(active-1));
$("next").addEventListener("click",()=>move(active+1));
addEventListener("keydown",e=>{
  if(e.defaultPrevented||e.isComposing||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.target.closest?.("input,select,textarea,button,a,summary,[contenteditable],[role=button],[role=slider],#comments,details"))return;
  const index=({ArrowLeft:active-1,ArrowRight:active+1,PageUp:active-1,PageDown:active+1,Home:0,End:frames.length-1})[e.key];
  if(Number.isInteger(index)){e.preventDefault();move(index)}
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
setMotion(motion);
preference?.addEventListener?.("change",()=>{pause();setMotion(!preference.matches)});
$("motion").addEventListener("click",()=>{
  pause();
  setMotion(!motion);
  if(motion)drawScene(active);
});
$("replay").addEventListener("click",()=>{pause();drawScene(active)});
// Pointer navigation should allow the next arrow key. Keep keyboard focus for Tab users.
$("deck").addEventListener("click",e=>{
  if(e.detail && e.target.closest?.("button"))$("deck").focus({preventScroll:true});
});
let swipe;
$("scene").addEventListener("pointerdown",e=>{
  swipe=e.pointerType==="touch" && e.isPrimary && !e.target.closest("button,a") ? e : null;
});
$("scene").addEventListener("pointercancel",()=>{swipe=null});
$("scene").addEventListener("pointerup",e=>{
  if(!swipe || swipe.pointerId!==e.pointerId)return;
  const dx=e.clientX-swipe.clientX,dy=e.clientY-swipe.clientY;
  swipe=null;
  if(Math.abs(dx)>55 && Math.abs(dx)>2*Math.abs(dy))move(active+(dx<0?1:-1));
});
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
