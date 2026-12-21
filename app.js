"use strict";
const slides = ["Intake","Jobs","Scale","Retry","RAG","Edits","Eval","Index"]
  .map((tag,i)=>({tag,id:"s0"+(i+1)}));

// Page numbers refer to the reviewed PDFs. Each beat belongs to one URL.
function beat(pages,title,scope,fields,check,detail){
  return {pages,title,scope,fields,check,detail};
}
const stories = {
  s01:[
    beat("4/1 4/2 4/10 12/1 4/8","EC2 boundary · scan → page facts","Reported stack · reconstructed paths",
      {owner:"sole engineer · pipeline end to end","2022":"OCR + NLP start inferred","2023":"daily use by year end",reported:"semantic search · 10k+ pages",design:"job protocol + placement inferred"},
      "API returns a job ID while OCR continues",
      "V4 reports end-to-end ownership and the stack. The exact 2022 baseline, host layout, recovery protocol and rollout dates are reconstructed or unknown. The API persists the job before replying. Slide 02 expands that write."),
    beat("5/2 12/1","Batch barrier on the last scan","Synthetic · 43-page excerpt",
      {unit:"C7 / pages 1…43",ready:"42 / 43",pending:"p43 · upload incomplete",latency:"T_review ≥ max(T_page)",retry:"case restart without checkpoints"},
      "p42 ready ∧ p43 pending ⇒ review blocked",
      "One case snapshot gives a single completeness check. Inject a late page and measure time to first reviewable fact. With no page checkpoints, a timeout repeats completed work."),
    beat("12/2 10/10","Page checkpoint + source locator","Proposed · synthetic IDs",
      {object:"C7/D2/r1.pdf",span:"page=42 · offsets=[80,96)",fact:"F8 = received(9)",source:"F8 → D2/r1/p42/B",gap:"p43 pending · draft partial"},
      "Review p42 now · withhold claims needing p43",
      "B names a span in the saved OCR text. Keep the scan with the text revision. The reviewer can inspect page 42 while page 43 is absent, provided the draft exposes the gap."),
    beat("4/8 8/11 12/1","Reviewer correction → summary rebuild","Reported use · synthetic edit",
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
      {body:"PDF bytes → S3",key:"C7/D2/r1.pdf",row:"jobs(J-07, key, pending)",reply:"202 J-07 · OCR pending",cleanup:"orphan key → reconcile"},
      "No durable job row ⇒ no 202",
      "A local spool ties retries to a host. With shared storage, a failed database insert after PUT can orphan bytes. Reconcile unreferenced keys after a grace period. Retry with the same submission ID. This endpoint promises a durable job, while HTTP 202 alone only signals acceptance."),
    beat("5/2 10/3 12/3","Redis payload vs S3 body","Reported stack · proposed dispatch",
      {job_id:"J-07 (synthetic)",task:"{job_id, page, rev}",body:"worker GET C7/D2/r1.pdf",outbox:"pending until publish confirmed",repeat:"same page key → one result"},
      "COMMIT without enqueue ⇒ rescan pending jobs",
      "Persist dispatch intent in the job transaction. A dispatcher can publish twice after a crash. Bound page concurrency and deduplicate results. Here 202 means durable acceptance. HTTP alone makes no persistence guarantee."),
    beat("8/11 7/11 4/7","Model routing + per-case tokens","Reported routes · synthetic test",
      {routine:"GPT-3.5 · routine pages",complex:"GPT-4 · hard tasks",meter:"Σ billed tokens × unit rates",limit:"429 → jittered retry within cap",unknown:"actual limits, spend + savings"},
      "Escalate only if fewer corrections justify cost",
      "Proposed policy. Limit concurrent calls and reserve case budget before each attempt. Meter input and output separately per model including billed retries. Compare blinded correction counts on the same hard pages within cost and latency limits. Minimize text before HTTPS."),
  ],
  s03:[
    beat("4/2 12/4 12/7","Status p95 vs oldest queued page","Synthetic load · shared-host hypothesis",
      {"GET p95":"flat · check API slots","DB waits":"flat · check pool headroom","job age":"↑ ⇒ check worker occupancy","provider":"429 ↑ ⇒ reduce concurrency"},
      "Fast GET + old jobs ⇒ API replicas miss the bottleneck",
      "Compare upload and no-upload intervals. Hold page mix fixed. A slow database can inflate both status time and job age. Inspect connection waits independently of host CPU."),
    beat("4/10 12/4","ALB with one healthy target","Proposed · synthetic health check",
      {vertical:"larger EC2 · same fault domain",ingress:"HTTPS → ALB → API A",probe:"GET /health → 200",failure:"A down ⇒ 0 healthy targets"},
      "One target ⇒ no spare API capacity",
      "A larger host avoids replica coordination. A load balancer needs another healthy destination to tolerate target loss. Historical ALB use and availability zones are unknown."),
    beat("4/10 9/11 12/7","Stateless API replicas across AZs","Proposed ALB + AZs · deployment unknown",
      {upload:"POST bytes → A → S3",status:"GET J-07 → B → PostgreSQL",dispatch:"outbox → Redis → Celery",failure:"A down → retry via B",loss:"SQL down → no job commits"},
      "Shared DB down ⇒ both replicas lose status",
      "Use shared job state and idempotent submission keys. A retry after target loss must recover the same job. This diagram assumes healthy storage and makes no database failover claim."),
    beat("12/4 9/10","Queue drain under a provider cap","Synthetic · constant rates in pages/min",
      {backlog:"Q₀ = 450 · λ = 25",service:"μ = min(workers, provider)",drain:"450 / (40 − 25) = 30 min",capped:"μ = 25 ⇒ ΔQ = 0",signal:"oldest age ↑ + spare quota"},
      "μ ≤ λ ⇒ throttle intake or raise the cap",
      "Assume a fixed page cost and no retries. Increase worker concurrency only when queue age rises and the provider has headroom. Adding web replicas leaves μ unchanged.")
  ],
  s04:[
    beat("4/7 12/3 10/4","Worker crash after COMMIT, before ACK","Reported duplicates · synthetic late ACK",
      {delivery:"J-07 / D2 / r1 / p42",broker:"in flight · late ACK",database:"result durable · 42 saved",failure:"whole worker or link lost",retry:"unacked → possible replay"},
      "Missing ACK ≠ missing result",
      "Assume Redis visibility recovery and late ACK. A connection loss can leave the first invocation running during replay. ACK confirms delivery to the broker. Duplicate and ordering problems were reported, but the recovery path and Celery settings are unknown."),
    beat("10/6 12/3","Task child lost · parent still connected","Synthetic · Celery prefork · flags unknown",
      {assume:"late ACK · WorkerLostError",flag:"task_reject_on_worker_lost",default:"off → parent ACKs",enabled:"on → reject + requeue",risk:"poison page → retry loop"},
      "Reconcile expected pages even with late ACK",
      "Hold the committed row fixed. A surviving parent can acknowledge an abruptly lost child even with task_acks_late. Enabling rejection can loop, so track failures durably. If the loss preceded the write, default ACK leaves a gap. Early ACK also risks this. Historical settings are unknown."),
    beat("12/3 10/5 4/7","Redelivery hits the idempotency key","Proposed · synthetic replay",
      {key:"K = (T1,C7,D2,r1,p42,extract,v1)",guard:"UNIQUE(K) · check done first",hit:"reuse result → ACK",miss:"call → INSERT → COMMIT → ACK",race:"conflict → read winning row"},
      "1 durable row per K ≠ exactly one provider call",
      "Include tenant, case, document, source revision, page, operation and pipeline version. A provider response lost before commit can incur a second charge. Use the same key on redelivery. A unique insert prevents duplicate saved results even if two workers miss the initial lookup."),
    beat("4/7 10/6","Retry budget exhausted on p42","Proposed · synthetic retry limit",
      {limit:"3 attempts per page",delay:"exponential backoff + jitter",terminal:"persist gap → ACK",status:"J-07 partial · p42 failed",review:"retry p42 after correction"},
      "Missing source ⇒ abstain on dependent claims",
      "A persistent extraction failure should leave a durable review item. Other pages continue. A partial case cannot prove that a fact is absent.")
  ],
  s05:[
    beat("4/5 12/5 12/8 11/28 10/11","Candidate limit misses the receipt","Synthetic · plan A vs receipt B",
      {query:"How many boxes arrived?",grant:"team T1 → case C7 · else 403",scope:"active r1 ∩ index E1",eligible:"5 / 7 spans · top 3 shown",gold:"B = received(9)"},
      "A = planned(12) ⇒ no delivery evidence",
      "Semantic search was reported. Ranking, index versions and the prompt are reconstructed. The plan and receipt quantities and their mapping to V11 scores are illustrative. Filter before ranking so another case cannot consume k. Join selected span IDs to facts on the same document, revision and page."),
    beat("11/28 12/8 10/26","Candidate width vs rerank cutoff","Synthetic V11 scores · labels illustrative",
      {dense:"N=3 includes B",lexical:"“received” → B · OCR risk",pairs:"depth 1 → A · depth 2 → B first",cutoff:"k=1 keeps B · k=2 adds A",skip:"clear hit or deadline → bypass"},
      "B filtered upstream ⇒ reranker cannot recover it",
      "Sweep N against receipt recall, pair depth against rank gains per millisecond, then final k against support with token allowance fixed. Skip scoring if scoped lexical and fact hits already agree unambiguously. Compare order within each scorer, never raw scores across models. Merge lexical, fact and dense hits by span ID. A deadline miss restores the scoped first-stage order."),
    beat("11/33 11/34 12/12 12/5","Does receipt B fit?","Synthetic sizes",
      {fixed:"N=3 · pairs=2 · k=2",rank:"B receipt 720 · A plan 520",unit:"tokens including citations",rule:"skip whole span if too large"},
      "B selected but absent in prompt ⇒ packing loss",
      "The receipt sizes are invented for this example. Subtract instructions, history, query, schema and output allowance from the context window. V11 uses a different date query. Deduplicate span IDs and strip chunk overlap before packing. Sweep token allowance with ranking fixed."),
    beat("12/5 12/9 12/10","Generate · verify event and value","V12 synthetic · 80 events / 4 questions",
      {support:"9 boxes → D2/r1/p42/B",citation:"9 [A] → wrong source",answer:"12 [B] → wrong value",absent:"no receipt → abstain",target:"p95 ≤ 600 ms · 80 totals"},
      "Skip pairs if hybrid suffices · abstain on conflict",
      "A valid locator alone cannot prove the answer. Verify the event and quantity at the active span. Repeated timings supply four distinct questions. Test selective reranking on fresh cases before paying its latency cost.")
  ],
  s06:[
    beat("8/11 12/6 10/10","Receipt r2 vs cached answer r1","Synthetic edit · proposed consistency check",
      {source:"C7/D2 active_rev = r2",index:"B → r1 / E1",cache:"Q → 9 [B@r1]",read:"SQL grant + rev before return",miss:"manual scan until rebuild"},
      "cached.rev ≠ active_rev ⇒ suppress answer",
      "Reviewer corrections were reported. Keeping the previous answer visible during reindexing reduces gaps but risks citing a superseded value. Changing the active revision must block stale reads immediately."),
    beat("10/10 11/31","Reverse lookup for affected spans","Proposed · synthetic dependency map",
      {lookup:"D2/r1 → chunks → facts",index:"(doc, rev, page, span, E1)",replace:"p42 + overlapping chunks",retain:"reuse unchanged text vectors",audit:"diff locators against SQL"},
      "Missing dependency edge ⇒ rebuild wider scope",
      "A full case rebuild avoids maintaining a reverse map. Targeted work saves recomputation only if the map includes derived facts, rollups and cited drafts. Rebind unchanged spans to verified r2 locators. Dispatch from committed source revisions."),
    beat("12/6 11/30","Index rebuild while r1 is quarantined","Synthetic edit · proposed read checks",
      {evict:"r1 hits · summaries · answers",key:"T1/C7/rev/E1/query/settings",cache:"candidate IDs only",verify:"SQL at response · revoked → 403",publish:"r2 coverage verified → swap"},
      "Grant revoked or revision changed ⇒ discard hit",
      "Pin the embedding and index versions. Reconcile rebuilt IDs against current PostgreSQL rows before publishing. Recheck access and revision after loading candidate IDs, including during concurrent edits."),
    beat("10/15 12/6","Export r2 with r1 approval","Proposed · synthetic revision test",
      {draft:"r2 → reopen B on p42",stale:"approve(r1) → 409",denied:"missing case grant → 403",current:"approve(r2) → export r2",history:"r1 approvals retained"},
      "Recheck grant + revision at export commit",
      "Replay the quantity question on the replacement. Bind review to the exact draft and source revision. If either changes during review, block export until the new evidence is approved.")
  ],
  s07:[
    beat("7/9 10/26 12/10","Paired retrieval ablation","Proposed split · synthetic labels",
      {split:"group all revisions by case",freeze:"corpus · reader · k · prompt",gold:"3 source spans + 1 refusal",trace:"eligible → top k → pack → cite",review:"blind to retrieval variant"},
      "Same case in train and test ⇒ discard comparison",
      "Tune only on development cases. Keep duplicate documents and related cases in one split. Pair outputs by question. For each miss, log the first missing gold span ID. For a packed gold span, grade the claim and citation separately. Score fee refusal outside answerable recall."),
    beat("10/26","Recall@3 rises, support falls","V10 synthetic · identical reader",
      {recall:"gold page in top k / 3",support:"correct + cited / 3",noise:"2 → 9 distractors at k=3",conflict:"date + place withheld",fee:"1/1 abstention per setting"},
      "Reject wider k · retest hybrid on OCR errors",
      "The quantity miss clears at k=3, but extra material introduces two conflicts. Hybrid top-1 benefits from an exact cue on this fixture. Challenge it with paraphrases and new case IDs."),
    beat("11/30 12/9","End-to-end p95","Synthetic · V11 + example",
      {clock:"last byte − arrival",parallel:"max(87, 55) = 87 ms",sample:"4 questions × 20 repeats",p95:"sorted wall times · 76 of 80",limit:"no field quality estimate"},
      "V11 · 80 timeouts → dense order",
      "The extra 55 ms lexical branch illustrates overlap. V11 itself disables lexical search. Its first event took 464 ms including a 60 ms pair timeout. Use nearest rank on complete requests, never stage percentiles. Sample more independent cases before judging support."),
    beat("8/10 12/10 12/7","Unsupported date vetoes release","Synthetic · proposed shadow test",
      {paired:"2 wins · 1 loss",veto:"new unsupported date",guards:"leakage = stale citations = 0",shadow:"mirror only · control serves",rollback:"stop mirror · pin control + live data"},
      "Veto ⇒ reject + add regression test",
      "This shadow failure is illustrative. Only a clean held-out gain within latency, review and cost limits enters shadow. Inject stale evidence and cross-case IDs. Stop on any leak, pin the control and send affected cases to manual review.")
  ],
  s08:[
    beat("4/5 12/11 11/31","Exact scan over eligible vectors","Proposed SQL · synthetic IDs + limits",
      {scope:"T1 ∩ C7 ∩ active revision",vector:"span ID + embedding E1",work:"N eligible × d dimensions",rank:"cosine descending · k=2",budget:"search p95 ≤ 80 ms (example)"},
      "Scoped scan p95 over budget ⇒ test ANN",
      "PostgreSQL facts and semantic search were reported. Vector storage is unknown. The example maps illustrative IDs to the V11 bucket layout. Keep page links authoritative and record the exact neighbors per query."),
    beat("11/31 11/32 12/11","IVF probe count vs overlap@2","V11 synthetic buckets · proposed local ANN",
      {probe:"A={41,43,45} · B={42,44}",metric:"|ANN₂ ∩ exact₂| / 2",one:"3 scores · misses 42",both:"5 scores · exact work here",gate:"check support, lag + build cost"},
      "Overlap misses support, staleness and cost",
      "Expand probes or fall back to exact if filters leave too few hits. Compare a local Postgres approximate index with the same filtered exact scan. Overlap ignores answer support, stale sources, latency and cost. Require held-out support parity and a measured latency win. Retain the scan if extra probes eliminate the work savings."),
    beat("11/32 12/11","Vector service lags a committed edit","Proposed isolation · synthetic limits",
      {trigger:"write p95 > 50 ms with ANN",publish:"replay versioned upserts",return:"candidate IDs + revision",check:"SQL grant + revision join",lag:"t(searchable r2) − t(commit r2)"},
      "Roll back code only · preserve SQL r2",
      "A separate service isolates load but introduces a second recovery path. Replay duplicate and reordered edits. Reject older revisions, reconcile missing IDs and measure update lag under concurrent search."),
    beat("12/11 12/7 11/32","When to switch search backends","Proposed tests · synthetic p95 values",
      {load:"same writes + queries",gate:"support + freshness must hold",compare:"writes with search off → on",cost:"include rebuilds + operations",fallback:"exact on r2 or manual review"},
      "Stale citation ⇒ stop rollout, manual review",
      "Illustrative p95 budgets in milliseconds at fixed load. Compare writes with search on and off. Require support parity, freshness, recovery and operating cost within budget before switching. Keep scoped exact search while it meets the budget. Add a local index only for measured latency pressure and isolate search only for measured contention. A standby index must reconcile to r2 before it can serve.")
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
function move(index){
  if(!frames[index] || (index===active && location.hash===frames[index].hash))return;
  const hash=frames[index].hash;
  try {
    history.pushState(null,"",hash);
  } catch {
    // Local viewers may reject History API writes.
    location.hash=hash;
  }
  render(index);
  if($("deck").getBoundingClientRect().top<0)
    $("deck").scrollIntoView({behavior:"instant"});
}
function restore(){
  if(location.hash==="#comments" && active>=0)return;
  const index=Math.max(0,frames.findIndex(f=>f.hash===location.hash));
  if(index!==active)render(index);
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
$("reset").addEventListener("click",()=>move(active-frames[active].j));
$("jump").addEventListener("click",e=>{
  e.preventDefault();
  $("anchor").focus();
  $("comments").scrollIntoView();
});
setMotion(motion);
preference?.addEventListener?.("change",()=>{setMotion(!preference.matches)});
$("motion").addEventListener("click",()=>{
  setMotion(!motion);
  if(motion)drawScene(active);
});
$("replay").addEventListener("click",()=>{drawScene(active)});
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
