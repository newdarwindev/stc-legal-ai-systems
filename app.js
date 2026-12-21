"use strict";
const slides = ["Intake","Jobs","Scale","Retry","RAG","Edits","Eval","Index"]
  .map((tag,i)=>({tag,id:"s0"+(i+1)}));

// Page numbers refer to the reviewed PDFs. Each beat belongs to one URL.
function beat(pages,title,scope,fields,check,detail){
  return {pages,title,scope,fields,check,detail};
}
const stories = {
  s01:[
    beat("4/1 8/11 4/2 4/10 12/1 4/8","From scans to page facts on EC2","Owner-reported stack · reconstructed paths",
      {owner:"sole engineer · pipeline end to end","2022":"OCR + NLP start inferred","2023":"daily use by year end",reported:"S3 · 10k+ pages · semantic search",design:"job protocol + placement inferred",output:"PaddleOCR → PostgreSQL · proposed flow"},
      "I built the pipeline end to end. The job protocol and host layout are reconstructed.",
      "V4 reports end-to-end ownership and the stack. The exact 2022 baseline, host layout, recovery protocol and rollout dates are reconstructed or unknown. The API persists the job before replying. Slide 02 expands that write."),
    beat("5/2 12/1 4/8","Batch barrier on the last scan","Synthetic · 43-page excerpt",
      {unit:"C7 / pages 1…43",ready:"42 / 43",pending:"p43 · upload incomplete",latency:"T_review ≥ max(T_page)",retry:"case restart without checkpoints"},
      "The last upload blocks review of every finished page.",
      "One case snapshot gives a single completeness check. Inject a late page and measure time to first reviewable fact. With no page checkpoints, a timeout repeats completed work."),
    beat("12/2 10/10","Page checkpoint + source locator","Proposed · synthetic IDs",
      {object:"C7/D2/r1.pdf",span:"page=42 · offsets=[80,96)",fact:"F8 = received(9)",source:"F8 → D2/r1/p42/B",gap:"p43 pending · draft partial"},
      "Review p42 now · withhold claims needing p43",
      "B names a span in the saved OCR text. Keep the scan with the text revision. The reviewer can inspect page 42 while page 43 is absent, provided the draft exposes the gap."),
    beat("4/1 4/8 8/11 12/1","Reviewer correction → summary rebuild","Reported use · synthetic edit",
      {"2022":"starting point reconstructed","end 2023":"6–15 lawyers daily","reported":"human edits · semantic search","rollup":"page → document → case","unknown":"rollout dates · edit protocol"},
      "Summary lacks a source span ⇒ reopen the scan",
      "Owner recollection supports document and case summaries and corrections. Recomputing parents from corrected facts is a design choice. Daily users do not establish peak concurrency.")
  ],
  s02:[
    beat("4/2 5/2 8/11","Synchronous OCR vs status GET","Reported EC2 · synthetic timing",
      {host:"EC2 / Docker Compose",load:"1 free request slot",upload:"POST /cases/C7/pages",poll:"GET /jobs/J-07",wait:"queue time ≥ residual OCR"},
      "When OCR takes every request slot, the status check waits.",
      "Run the bounded single-page variant inline only if it fits the request deadline. A second process or a worker pool changes the contention assumption."),
    beat("12/2 10/3 8/11","Object PUT before job COMMIT","Reconstructed · synthetic request",
      {body:"PDF bytes → S3",key:"C7/D2/r1.pdf",row:"jobs(J-07, key, pending)",reply:"202 J-07 · OCR pending",cleanup:"orphan key → reconcile"},
      "Commit a job that points to the saved file. OCR can still be pending.",
      "A local spool ties retries to a host. With shared storage, a failed database insert after PUT can orphan bytes. Reconcile unreferenced keys after a grace period. Retry with the same submission ID. This endpoint promises a durable job, while HTTP 202 alone only signals acceptance."),
    beat("5/2 10/3 12/3 8/11","Redis payload vs S3 body","Reported stack · proposed dispatch",
      {job_id:"J-07 (synthetic)",task:"{job_id, page, rev}",body:"worker GET C7/D2/r1.pdf",outbox:"pending until publish confirmed",repeat:"same page key → one result"},
      "Save dispatch intent with the job. Rescan pending rows and tolerate repeat delivery.",
      "Persist dispatch intent in the job transaction. A dispatcher can publish twice after a crash. Bound page concurrency and deduplicate results. Here 202 means durable acceptance. HTTP alone makes no persistence guarantee."),
    beat("8/11 7/11 4/7","Model routing + per-case tokens","Reported routes · synthetic test",
      {routine:"GPT-3.5 · routine pages",complex:"GPT-4 · hard tasks",meter:"Σ billed tokens × unit rates",limit:"429 → jittered retry within cap",unknown:"actual limits, spend + savings"},
      "Escalate only if fewer corrections justify cost",
      "Proposed policy. Limit concurrent calls and reserve case budget before each attempt. Meter input and output separately per model including billed retries. Compare blinded correction counts on the same hard pages within cost and latency limits. Minimize text before HTTPS."),
  ],
  s03:[
    beat("4/2 12/4 12/7","Status p95 vs oldest queued page","Synthetic load · shared-host hypothesis",
      {"GET p95":"flat · check API slots","DB waits":"flat · check pool headroom","job age":"↑ ⇒ check worker occupancy","provider":"429 ↑ ⇒ reduce concurrency"},
      "Check worker occupancy, database waits and rate limits first.",
      "Compare upload and no-upload intervals. Hold page mix fixed. A slow database can inflate both status time and job age. Inspect connection waits independently of host CPU."),
    beat("4/10 12/4","ALB with one healthy target","Proposed · synthetic health check",
      {vertical:"larger EC2 · same fault domain",ingress:"HTTPS → ALB → API A",probe:"GET /health → 200",failure:"A down ⇒ 0 healthy targets"},
      "No. Losing the only healthy target leaves nowhere to route requests.",
      "A larger host avoids replica coordination. A load balancer needs another healthy destination to tolerate target loss. Historical ALB use and availability zones are unknown."),
    beat("4/10 9/11 12/7","Stateless API replicas across AZs","Proposed ALB + AZs · deployment unknown",
      {upload:"POST bytes → A → S3",status:"GET J-07 → B → PostgreSQL",dispatch:"outbox → Redis → Celery",failure:"A down → retry via B",loss:"SQL down → no job commits"},
      "Shared DB down ⇒ both replicas lose status",
      "Use shared job state and idempotent submission keys. A retry after target loss must recover the same job. This diagram assumes healthy storage and makes no database failover claim."),
    beat("12/4 9/10","Queue drain under a provider cap","Synthetic · constant rates in pages/min",
      {backlog:"Q₀ = 450 · λ = 25",service:"μ = min(workers, provider)",drain:"450 / (40 − 25) = 30 min",capped:"μ = 25 ⇒ ΔQ = 0",signal:"oldest age ↑ + spare quota"},
      "The backlog stops shrinking. Slow intake or raise the limiting capacity.",
      "Assume a fixed page cost and no retries. Increase worker concurrency only when queue age rises and the provider has headroom. Adding web replicas leaves μ unchanged.")
  ],
  s04:[
    beat("4/7 12/3 10/4","Worker crash after COMMIT, before ACK","Reported duplicates · synthetic late ACK",
      {delivery:"J-07 / D2 / r1 / p42",broker:"in flight · late ACK",database:"result durable · 42 saved",failure:"whole worker or link lost",retry:"unacked → possible replay"},
      "No. The broker may redeliver a page that PostgreSQL already saved.",
      "Assume Redis visibility recovery and late ACK. A connection loss can leave the first invocation running during replay. ACK confirms delivery to the broker. Duplicate and ordering problems were reported, but the recovery path and Celery settings are unknown."),
    beat("10/6 12/3","Task child lost · parent still connected","Synthetic · Celery prefork · flags unknown",
      {assume:"late ACK · WorkerLostError",flag:"task_reject_on_worker_lost",default:"off → parent ACKs",enabled:"on → reject + requeue",risk:"poison page → retry loop"},
      "Compare expected pages with saved results, even with late ACK.",
      "Hold the committed row fixed. A surviving parent can acknowledge an abruptly lost child even with task_acks_late. Enabling rejection can loop, so track failures durably. If the loss preceded the write, default ACK leaves a gap. Early ACK also risks this. Historical settings are unknown."),
    beat("12/3 10/5 4/7","Redelivery hits the idempotency key","Proposed · synthetic replay",
      {key:"K = (T1,C7,D2,r1,p42,extract,v1)",guard:"UNIQUE(K) · check done first",hit:"reuse result → ACK",miss:"call → INSERT → COMMIT → ACK",race:"conflict → read winning row"},
      "No. Two calls can race before the unique insert saves one result.",
      "Include tenant, case, document, source revision, page, operation and pipeline version. A provider response lost before commit can incur a second charge. Use the same key on redelivery. A unique insert prevents duplicate saved results even if two workers miss the initial lookup."),
    beat("4/7 10/6","Retry budget exhausted on p42","Proposed · synthetic retry limit",
      {limit:"3 attempts per page",delay:"exponential backoff + jitter",terminal:"persist gap → ACK",status:"J-07 partial · p42 failed",review:"retry p42 after correction"},
      "No. Flag the gap and withhold claims that need the missing page.",
      "A persistent extraction failure should leave a durable review item. Other pages continue. A partial case cannot prove that a fact is absent.")
  ],
  s05:[
    beat("4/5 4/10 12/5 12/8 11/28 10/11","Candidate limit misses the receipt","Synthetic · plan A vs receipt B",
      {query:"How many boxes arrived?",grant:"team T1 → case C7 · else 403",scope:"active r1 ∩ index E1",eligible:"5 / 7 spans · top 3 shown",gold:"B = received(9)"},
      "The plan specifies twelve boxes. Only the receipt establishes delivery.",
      "Semantic search was reported. Ranking, index versions and the prompt are reconstructed. The plan and receipt quantities and their mapping to V11 scores are illustrative. Filter before ranking so another case cannot consume k. Join selected span IDs to facts on the same document, revision and page."),
    beat("11/28 12/8 10/26","Candidate width vs rerank cutoff","Synthetic V11 scores · labels illustrative",
      {dense:"N=3 includes B",lexical:"“received” → B · OCR risk",pairs:"depth 1 → A · depth 2 → B first",cutoff:"k=1 keeps B · k=2 adds A",skip:"clear hit or deadline → bypass"},
      "A reranker can’t recover a receipt missing from its candidate list.",
      "Sweep N against receipt recall, pair depth against rank gains per millisecond, then final k against support with token allowance fixed. Skip scoring if scoped lexical and fact hits already agree unambiguously. Compare order within each scorer, never raw scores across models. Merge lexical, fact and dense hits by span ID. A deadline miss restores the scoped first-stage order."),
    beat("11/33 11/34 12/12 12/5","Does receipt B fit?","Synthetic sizes",
      {fixed:"N=3 · pairs=2 · k=2",rank:"B receipt 720 · A plan 520",unit:"tokens including citations",rule:"skip whole span if too large"},
      "The receipt won the ranking but exceeded the prompt budget.",
      "The receipt sizes are invented for this example. Subtract instructions, history, query, schema and output allowance from the context window. V11 uses a different date query. Deduplicate span IDs and strip chunk overlap before packing. Sweep token allowance with ranking fixed."),
    beat("12/5 12/9 12/10","Generate · verify event and value","V12 synthetic · 80 events / 4 questions",
      {support:"9 boxes → D2/r1/p42/B",citation:"9 [A] → wrong source",answer:"12 [B] → wrong value",absent:"no receipt → abstain",target:"p95 ≤ 600 ms · 80 totals"},
      "Abstain if the evidence conflicts or fails to support both event and value.",
      "A valid locator alone cannot prove the answer. Verify the event and quantity at the active span. Repeated timings supply four distinct questions. Test selective reranking on fresh cases before paying its latency cost.")
  ],
  s06:[
    beat("8/11 12/6 10/10","Receipt r2 vs cached answer r1","Synthetic edit · proposed consistency check",
      {source:"C7/D2 active_rev = r2",index:"B → r1 / E1",cache:"Q → 9 [B@r1]",read:"SQL grant + rev before return",miss:"manual scan until rebuild"},
      "Suppress a stale answer and reopen the current scan.",
      "Reviewer corrections were reported. Keeping the previous answer visible during reindexing reduces gaps but risks citing a superseded value. Changing the active revision must block stale reads immediately."),
    beat("10/10 11/31","Reverse lookup for affected spans","Proposed · synthetic dependency map",
      {lookup:"D2/r1 → chunks → facts",index:"(doc, rev, page, span, E1)",replace:"p42 + overlapping chunks",retain:"reuse unchanged text vectors",audit:"diff locators against SQL"},
      "Missing dependency edge ⇒ rebuild wider scope",
      "A full case rebuild avoids maintaining a reverse map. Targeted work saves recomputation only if the map includes derived facts, rollups and cited drafts. Rebind unchanged spans to verified r2 locators. Dispatch from committed source revisions."),
    beat("12/6 11/30","Index rebuild while r1 is quarantined","Synthetic edit · proposed read checks",
      {evict:"r1 hits · summaries · answers",key:"T1/C7/rev/E1/query/settings",cache:"candidate IDs only",verify:"SQL at response · revoked → 403",publish:"r2 coverage verified → swap"},
      "Reject the hit if access or the active revision changed.",
      "Pin the embedding and index versions. Reconcile rebuilt IDs against current PostgreSQL rows before publishing. Recheck access and revision after loading candidate IDs, including during concurrent edits."),
    beat("10/15 12/6","Export r2 with r1 approval","Proposed · synthetic revision test",
      {draft:"r2 → reopen B on p42",stale:"approve(r1) → 409",denied:"missing case grant → 403",current:"approve(r2) → export r2",history:"r1 approvals retained"},
      "No. Recheck access and require approval of the current revision at export.",
      "Replay the quantity question on the replacement. Bind review to the exact draft and source revision. If either changes during review, block export until the new evidence is approved.")
  ],
  s07:[
    beat("7/9 10/26 12/10","Paired retrieval ablation","Proposed split · synthetic labels",
      {split:"group all revisions by case",freeze:"corpus · reader · k · prompt",gold:"3 source spans + 1 refusal",trace:"eligible → top k → pack → cite",review:"blind to retrieval variant"},
      "Letting revisions of one case appear in both training and test data.",
      "Tune only on development cases. Keep duplicate documents and related cases in one split. Pair outputs by question. For each miss, log the first missing gold span ID. For a packed gold span, grade the claim and citation separately. Score fee refusal outside answerable recall."),
    beat("10/26","Recall@3 rises, support falls","V10 synthetic · identical reader",
      {recall:"gold page in top k / 3",support:"correct + cited / 3",noise:"2 → 9 distractors at k=3",conflict:"date + place withheld",fee:"1/1 abstention per setting"},
      "No. Fewer answers had support. Retest hybrid search on noisy scans.",
      "The quantity miss clears at k=3, but extra material introduces two conflicts. Hybrid top-1 benefits from an exact cue on this fixture. Challenge it with paraphrases and new case IDs."),
    beat("11/30 12/9","End-to-end p95","Synthetic · V11 + example",
      {clock:"last byte − arrival",parallel:"max(87, 55) = 87 ms",sample:"4 questions × 20 repeats",p95:"sorted wall times · 76 of 80",limit:"no field quality estimate"},
      "All 80 simulated requests fell back to dense search order.",
      "The extra 55 ms lexical branch illustrates overlap. V11 itself disables lexical search. Its first event took 464 ms including a 60 ms pair timeout. Use nearest rank on complete requests, never stage percentiles. Sample more independent cases before judging support."),
    beat("8/10 12/10 12/7","Unsupported date vetoes release","Synthetic · proposed shadow test",
      {paired:"2 wins · 1 loss",veto:"new unsupported date",guards:"leakage = stale citations = 0",shadow:"mirror only · control serves",rollback:"stop mirror · pin control + live data"},
      "One new unsupported date. Stop the shadow test and add a regression case.",
      "This shadow failure is illustrative. Only a clean held-out gain within latency, review and cost limits enters shadow. Inject stale evidence and cross-case IDs. Stop on any leak, pin the control and send affected cases to manual review.")
  ],
  s08:[
    beat("4/5 4/10 12/11 11/31","Exact scan over eligible vectors","Proposed SQL · synthetic IDs + limits",
      {scope:"T1 ∩ C7 ∩ active revision",vector:"span ID + embedding E1",work:"N eligible × d dimensions",rank:"cosine descending · k=2",budget:"search p95 ≤ 80 ms (example)"},
      "When the filtered exact scan exceeds its p95 latency budget.",
      "PostgreSQL facts and semantic search were reported. Vector storage is unknown. The example maps illustrative IDs to the V11 bucket layout. Keep page links authoritative and record the exact neighbors per query."),
    beat("11/31 11/32 12/11","IVF probe count vs overlap@2","V11 synthetic buckets · proposed local ANN",
      {probe:"A={41,43,45} · B={42,44}",metric:"|ANN₂ ∩ exact₂| / 2",one:"3 scores · misses 42",both:"5 scores · exact work here",gate:"check support, lag + build cost"},
      "Matching neighbors can still yield stale or unsupported answers at higher cost.",
      "Expand probes or fall back to exact if filters leave too few hits. Compare a local Postgres approximate index with the same filtered exact scan. Overlap ignores answer support, stale sources, latency and cost. Require held-out support parity and a measured latency win. Retain the scan if extra probes eliminate the work savings."),
    beat("11/32 12/11","Vector service lags a committed edit","Proposed isolation · synthetic limits",
      {trigger:"write p95 > 50 ms with ANN",publish:"replay versioned upserts",return:"candidate IDs + revision",check:"SQL grant + revision join",lag:"t(searchable r2) − t(commit r2)"},
      "Keep the committed revision and access rules. Roll back search code only.",
      "A separate service isolates load but introduces a second recovery path. Replay duplicate and reordered edits. Reject older revisions, reconcile missing IDs and measure update lag under concurrent search."),
    beat("12/11 12/7 11/32","When to switch search backends","Proposed tests · synthetic p95 values",
      {load:"same writes + queries",gate:"support + freshness must hold",compare:"writes with search off → on",cost:"include rebuilds + operations",fallback:"exact on r2 or manual review"},
      "A stale citation stops rollout and sends the case to manual review.",
      "Illustrative p95 budgets in milliseconds at fixed load. Compare writes with search on and off. Require support parity, freshness, recovery and operating cost within budget before switching. Keep scoped exact search while it meets the budget. Add a local index only for measured latency pressure and isolate search only for measured contention. A standby index must reconcile to r2 before it can serve.")
  ]
};
// Spoken beats are independent of the animation and use the same PDF references.
const narration = {
  s01:[
    ["Owner account","I was the sole engineer on the pipeline. A case could run past 10,000 pages. I used PaddleOCR to read the scans and stored facts in PostgreSQL. Lawyers could search the material and make corrections.","What did you ship, and where does the reconstruction begin?"],
    ["2022 reconstruction · synthetic case","I’d start with OCR and NLP. Context limits and cost made a whole case hard to process at once. Imagine a lawyer waiting for one receipt while the last scan is still uploading.","What does a single completion flag cost the reviewer?"],
    ["Proposal · synthetic receipt","I’d save each page separately. On page 42 the lawyer can open the exact scan behind ‘received nine’ and check the text. Page 43 is still missing, so I’d flag the draft as partial.","Which claims can a reviewer check before upload finishes?"],
    ["Owner account · proposed rebuild","By the end of 2023, 6–15 lawyers used the system daily. I’d carry a correction from the page into both document and case summaries. Otherwise the lawyer could fix the receipt and still read the old answer.","How would you check a summary with no traceable evidence?"]
  ],
  s02:[
    ["Owner account · hypothetical load","I ran Docker Compose on EC2 with a bounded pool of page workers. To see why that separation matters, imagine OCR taking the last web request slot just as a lawyer asks for progress.","When does inline OCR block a status check?"],
    ["Reported storage · reconstruction","I kept originals in S3. In this reconstruction I’d commit a pending job in PostgreSQL. Only then would I hand back a tracking ID. If the insert fails, I’d reconcile the orphaned file and retry with the same submission ID.","What must survive before this API returns 202?"],
    ["Reported stack · proposed dispatch","I used Redis and Celery. I’d send a page reference and let the worker fetch the bytes. If dispatch fails after the database commit, the pending job gives me a way to find the missing work.","How would you recover a job Redis never received?"],
    ["Owner account · proposed comparison","In 2023 I routed routine tasks to GPT-3.5 and harder ones to GPT-4. Rate limits and cost mattered, so I tracked tokens per case. Today I’d include billed retries and compare corrections on the same hard pages.","When is a more expensive model worth using?"]
  ],
  s03:[
    ["Synthetic load test","Suppose progress checks stay fast while the oldest page waits longer. I’d check database waits, busy workers and provider throttling. More workers could make a rate limit worse.","Would another API host shorten this queue?"],
    ["Scaling proposal","If the web host itself fails, even a larger instance takes the API down with it. I’d put a load balancer in front only when I had another healthy target to send traffic to.","Can the load balancer alone survive target loss?"],
    ["Proposed comparison · deployment unknown","After a request can fail without losing the scan or job, I can ask which dependency actually prevents recovery. A second API process helps with an API outage; it cannot restore missing job state. I’d test retry against the same durable job ID before changing topology.","Which part of job recovery still fails if the API comes back but the job record does not?"],
    ["Synthetic capacity example","At 40 completions and 25 arrivals per minute, I can clear 450 waiting pages in half an hour. Cap completions at 25 and the queue never shrinks. Retries consume that same capacity.","What changes when arrivals catch up with throughput?"]
  ],
  s04:[
    ["Reported problem · hypothetical crash","I ran into duplicates and out-of-order work. Here’s how I’d test a recovery design today. A worker saves page 42 and loses its connection before it can acknowledge delivery. The broker may send it again.","Does a lost acknowledgement mean the write failed?"],
    ["Synthetic Celery example","Now lose only the task process. The parent can still acknowledge it under the default late-ACK behavior. If the child died before saving, I could have a hole with no redelivery. I don’t know the original flags.","How would you catch a page the parent acknowledged too soon?"],
    ["Proposed recovery","I’d give the page one result key covering tenant, case, document, revision, page, operation and pipeline version. A replay can reuse the saved result. Two workers racing before that write could still both spend money.","Does a unique result key also prevent a second bill?"],
    ["Proposed recovery · synthetic limit","After three failed attempts in this example, I’d mark the page for manual review and keep the rest moving. If the missing receipt is the only proof of delivery, the lawyer needs to see that gap.","Can a partial case establish that nothing arrived?"]
  ],
  s05:[
    ["Reported search · synthetic case","I shipped semantic search. To test it, I’d ask how many boxes arrived. The plan says twelve and the receipt says nine. If search returns only the plan, the reader has no evidence of delivery.","Why can’t we answer from the highest-ranked plan?"],
    ["Synthetic ranking test","I’d widen the candidate list until the receipt appears, then vary how many candidates get rescored. Only then would I tune how many to keep. If exact wording and the extracted fact agree, I’d test skipping that extra pass.","Which miss is impossible to fix by rescoring?"],
    ["Synthetic token budget","Even in first place, the 720-token receipt won’t fit in a 640-token allowance. The shorter plan slips through. I’d freeze the ranking and inspect the actual prompt before changing search again.","Where did the winning passage disappear?"],
    ["Synthetic answer test","Now the reader sees the receipt and still says twelve. I’d check the event and quantity against the cited words. A link can open the right page while the answer describes the wrong event.","When should the system withhold an answer?"]
  ],
  s06:[
    ["Reported corrections · synthetic edit","Lawyers could correct the material. Suppose one replaces the receipt while yesterday’s answer is cached. I’d check the active revision in PostgreSQL before returning anything, even if that means reopening the scan.","Can the cached answer serve while the index catches up?"],
    ["Proposed rebuild","I’d trace the edited page to overlapping passages, extracted facts, summaries and drafts. I could reuse unchanged vectors after checking their new source links. That saving depends on knowing every dependency.","What if the dependency map is incomplete?"],
    ["Proposed read policy","I’d cache candidate IDs and recheck access and revision in PostgreSQL just before responding. A lawyer could lose access during the rebuild. Even a perfectly fresh result would then be unsafe to show.","What invalidates a search hit at response time?"],
    ["Proposed export policy","The same rule follows the answer into a draft. If someone approved the first version, I’d keep that approval in the history and ask them to review the replacement before export.","Can approval of the old draft authorize the new one?"]
  ],
  s07:[
    ["Proposed evaluation","I’d test the retrieval change on unseen cases, keeping related documents and revisions together. I’d give both systems the same questions, prompt and reader, then have reviewers grade the answers blind.","What would invalidate this held-out comparison?"],
    ["V10 synthetic comparison","Going from one hit to three found all three target pages instead of two. Yet supported answers fell from two to one because extra passages introduced conflicts. I’d test the hybrid result on fresh scans with OCR errors.","Would you ship the higher-recall setting?"],
    ["Synthetic timing replay","I’d time each request from arrival to last byte because parallel searches overlap. Eighty timings here repeat just four questions. That helps me inspect delays but tells me little about quality across cases.","What happened when the V11 reranker ran out of time?"],
    ["Proposed veto · synthetic failure","I’d run the challenger in shadow while the existing system answers. One new unsupported date would outweigh two wins. I’d stop the comparison, keep the current system serving and turn that date into a regression test.","What would stop a release despite a better average?"]
  ],
  s08:[
    ["Proposed baseline · backend unknown","I can vouch for semantic search, but I can’t identify the original vector store. Today I’d start by scoring every eligible passage in the current case. That gives me a reference for both speed and missed evidence.","When would you try approximate nearest neighbors?"],
    ["Synthetic index test","Searching one bucket saves work but misses page 42. Searching both finds it and costs as many comparisons as the exact scan. I’d compare supported answers at the same load before accepting that trade.","What can neighbor overlap hide?"],
    ["Proposed isolation test","If local search slows writes, I’d test a separate service and time how long a correction takes to appear. If it returns the old receipt, I’d reject it and fall back to current facts or manual review.","What must stay current during rollback?"],
    ["Decision today · proposed tests","I’d keep exact search while it meets the latency budget. I’d try a local index for slow queries and isolate it only for measured contention. My final test is still the lawyer opening page 42 and finding the evidence behind the answer.","Which failure overrides a faster benchmark?"]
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
function render(index,previewOnly=false,play=true){
  const {slide,i,j,data}=frames[index];
  const previous=frames[active]?.slide;
  const from=active;
  play=play && from>=0 && from!==index;
  if(!previewOnly)active=index;
  progress(index,play);
  const {pages,title,scope,fields,check,detail}=data;
  $("chapter").textContent=slide.id.slice(1)+" / "+slide.tag;
  $("title").textContent=title;
  $("proof").textContent=scope;
  const [origin,spoken,question]=narration[slide.id][j];
  $("origin").textContent=origin;
  $("spoken").textContent=spoken;
  $("question").textContent=question;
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
  if(!previewOnly && previous!==slide){
    const select=$("anchor");
    select.replaceChildren();
    anchorOption(select,"slide:"+slide.id,"Slide "+(i+1)+" · "+slide.tag);
    if(previous) anchorOption(select,"transition:"+previous.id+"--"+slide.id,"Transition · "+previous.tag+" → "+slide.tag);
    resetDraft();
  }
  drawScene(index,play);
  if(play){
    const direction=Math.sign(index-from);
    enter($("diagram"),direction*18,0);
    enter($("title"),direction*16,0);
    // The notes wrapper dissolves into the grid when both text columns are open.
    if($("notes").getBoundingClientRect().width)enter($("notes"),direction*22,0);
    else for(const id of ["story","qa","evidence"])enter($(id),direction*16,0);
  }
}

const preference=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
let motion=!preference?.matches;
const panels={s:"story",d:"visual",q:"qa",e:"evidence"};
const interview=["d","q"];
const enabled=new Set(interview);

function syncLayers(){
  for(const [key,id] of Object.entries(panels)){
    const show=enabled.has(key);
    $(id).hidden=!show;
    $("toggle-"+key).setAttribute("aria-pressed",String(show));
  }
  $("pause").hidden=enabled.size!==0;
  $("solo").hidden=enabled.size===1;
  const canReplay=motion && enabled.has("d");
  if(!canReplay && document.activeElement===$("replay"))$("deck").focus({preventScroll:true});
  $("replay").disabled=!canReplay;
}
function stageFocus(){
  $("deck").focus({preventScroll:true});
}
function changeLayers(key){
  const hadDiagram=enabled.has("d");
  const old=new Map(["title","visual","story","qa","evidence","pause"].map(id=>
    [id,$(id).getBoundingClientRect()]));
  if(key==="0" || key==="1"){
    enabled.clear();
    for(const layer of key==="1"?["s"]:interview)enabled.add(layer);
  }else if(!enabled.delete(key))enabled.add(key);
  const focused=document.activeElement;
  if(focused===$("resume") || focused===$("solo") ||
     Object.entries(panels).some(([k,id])=>!enabled.has(k) && focused?.closest("#"+id)))stageFocus();
  syncLayers();
  if(hadDiagram!==enabled.has("d"))drawScene(active);
  else if(key==="0" && point>=0)inspect(-1);
  revealStage();
  // Reframe within the final bounds so arriving text never crosses
  // adjacent labels or the controls, even when reversing a shortcut.
  if(!motion)return;
  for(const [id,before] of old){
    const el=$(id);
    for(const a of el.getAnimations())a.cancel();
    const after=el.getBoundingClientRect();
    if(!after.width || (before.left===after.left && before.top===after.top && before.width===after.width))continue;
    el.animate([{scale:before.width ? .99 : .965,opacity:before.width ? .92 : .45},{scale:1,opacity:1}],
      {duration:225,easing:"cubic-bezier(.2,.75,.2,1)"});
  }
}
function enter(el,x,y,opacity=.69){
  if(!motion || el.hidden)return;
  for(const a of el.getAnimations())a.cancel();
  el.animate([{translate:x+"px "+y+"px",opacity},{translate:"0 0",opacity:1}],
    {duration:240,easing:"cubic-bezier(.2,.75,.2,1)"});
}
for(const key of Object.keys(panels))
  $("toggle-"+key).addEventListener("click",()=>changeLayers(key));
$("resume").addEventListener("click",()=>changeLayers("0"));
$("solo").addEventListener("click",()=>changeLayers("1"));
const guide=$("guide");
$("shortcuts").addEventListener("click",()=>guide.showModal());
$("close-guide").addEventListener("click",()=>guide.close());
guide.addEventListener("close",stageFocus);
function setMotion(on){
  motion=on;
  $("motion").setAttribute("aria-pressed",String(on));
  syncLayers();
  if(!on)for(const anim of $("deck").getAnimations({subtree:true}))anim.cancel();
}

let point=-1;
const points=[0,1,2].map(n=>$("point-"+n));
function inspect(n,index=active,animate=true){
  const items=windowsByStep[index],fields=frames[index].data.fields;
  const wasInspecting=point>=0;
  point=n;
  points.forEach((button,k)=>{
    button.textContent=items[k][0];
    button.setAttribute("aria-pressed",String(n===k));
    button.setAttribute("aria-controls","diagram");
  });
  // Inspect the final state, even if the trace was still playing.
  const camera=$("camera"),spot=$("spot"),tween=motion && animate;
  const from=tween ? [camera,spot].map(el=>getComputedStyle(el).transform) : [];
  for(const a of camera.getAnimations({subtree:true}))a.cancel();
  for(const a of $("playhead").getAnimations())a.cancel();
  $("visual").classList.toggle("inspecting",n>=0);
  const key=items[n]?.[1];
  $("trace-info").textContent=n<0?"Event trace":key+" · "+fields[key];
  for(const [i,field] of Object.keys(fields).entries()){
    for(const offset of [0,1])$("fields").children[i*2+offset].classList.toggle("selected",field===key);
  }
  let pose="none";
  if(n>=0){
    const [,,x,y,w,h]=items[n];
    // Wide rows stay registered to the whole chart. For a close-up,
    // centre the selected detail and mask cut-off neighbouring labels.
    const fit=Math.min(1.5,520/(w+4),360/(h+4));
    const closeUp=fit>1.1;
    const scale=closeUp ? fit : 1;
    const tx=closeUp ? 260-(x+w/2)*scale : 0;
    const ty=closeUp ? 180-(y+h/2)*scale : 0;
    $("shade").style.opacity=closeUp ? 1 : .72;
    pose="translate("+tx+"px,"+ty+"px) scale("+scale+")";
    spot.style.transform="translate("+x+"px,"+y+"px) scale("+w/100+","+h/100+")";
    $("target").setAttribute("rx",600/w);
    $("target").setAttribute("ry",600/h);
  }
  camera.style.transform=pose;
  if(!tween)return;
  const timing={duration:310,easing:"cubic-bezier(.25,.7,.2,1)"};
  camera.animate([{transform:from[0]},{transform:pose}],timing);
  if(wasInspecting && n>=0)
    spot.animate([{transform:from[1]},{transform:spot.style.transform}],timing);
  else spot.animate([{opacity:wasInspecting?1:0},{opacity:n>=0?1:0}],{duration:160});
  enter($("trace-info"),0,6);
}
function cycle(){inspect(point===2?-1:point+1)}
points.forEach((button,k)=>button.addEventListener("click",()=>inspect(point===k?-1:k)));
$("focus").addEventListener("click",cycle);
function drawScene(index,play=true){
  const {data,i,j}=frames[index];
  inspect(-1,index,false);
  const running=play && motion && enabled.has("d");
  const trace=illustrate(i,j,running);
  if(running){
    // Use the last actual event, including its delay. No timers or slide advance.
    const marks=$("graph").getAnimations({subtree:true});
    const duration=Math.max(0,...marks.map(a=>a.effect.getComputedTiming().endTime));
    if(duration)$("playhead").animate([{scale:"0 1"},{scale:"1 1"}],{duration,easing:"linear"});
  }
  $("diagram-title").textContent=data.title;
  $("diagram-summary").textContent=trace;
  $("diagram-text-body").textContent=trace;
}

function move(index,play=true){
  if(!frames[index] || (index===active && location.hash===frames[index].hash))return;
  const hash=frames[index].hash;
  try {
    history.pushState(null,"",hash);
  } catch {
    // Local viewers may reject History API writes.
    location.hash=hash;
  }
  render(index,false,play);
  revealStage();
}
function revealStage(){
  if($("deck").getBoundingClientRect().top<0)
    $("deck").scrollIntoView({behavior:"instant"});
}
function restore(){
  cancelSeek();
  if(location.hash==="#comments" && active>=0)return;
  const index=Math.max(0,frames.findIndex(f=>f.hash===location.hash));
  if(index!==active){
    render(index);
    if(location.hash!=="#comments")revealStage();
  }
}
slides.forEach((s,i)=>{
  const li=document.createElement("li"),b=document.createElement("button");
  b.type="button";
  const number=document.createElement("span"),label=document.createElement("span");
  number.textContent=String(i+1).padStart(2,"0");
  label.textContent=s.tag;
  b.append(number);
  b.append(label);
  b.title=s.tag;
  b.setAttribute("aria-label","Slide "+(i+1)+": "+s.tag);
  b.addEventListener("click",()=>move(frames.findIndex(f=>f.slide===s)));
  li.append(b);
  $("rail").append(li);
});
const scrub=$("scrub");
const ticks=frames.map(()=>{
  const tick=document.createElement("span");
  $("track").append(tick);
  return tick;
});
const steps=ticks.slice(0,4).map(()=>{
  const step=document.createElement("span");
  $("steps").append(step);
  return step;
});
function progress(index,play){
  const {slide,j,data}=frames[index];
  $("number").textContent=String(index+1).padStart(2,"0");
  $("position").textContent="Step "+(j+1)+"/4";
  steps.forEach((el,k)=>el.classList.toggle("done",k<=j));
  ticks.forEach((el,k)=>el.classList.toggle("done",k<=index));
  scrub.setAttribute("aria-valuenow",String(index+1));
  scrub.setAttribute("aria-valuetext",(index+1)+" of 32 · "+slide.tag+" · "+data.title);
  const thumb=$("thumb");
  const before=play && motion ? thumb.getBoundingClientRect().left : 0;
  for(const a of thumb.getAnimations())a.cancel();
  thumb.style.left=(index+.5)*100/frames.length+"%";
  if(play && motion)enter(thumb,before-thumb.getBoundingClientRect().left,0,1);
}
function atPointer(e){
  const {left,width}=scrub.getBoundingClientRect();
  return Math.max(0,Math.min(frames.length-1,Math.floor((e.clientX-left)*frames.length/width)));
}
let drag=null;
function preview(e){
  const index=atPointer(e);
  if(drag){
    if(drag.index!==index){
      drag.index=index;
      render(index,true,false);
    }
    return;
  }
  const tip=$("preview");
  if(!tip.hidden && tip.dataset.index===String(index))return;
  tip.dataset.index=String(index);
  tip.textContent=String(index+1).padStart(2,"0")+" · "+frames[index].data.title;
  tip.hidden=false;
  const width=tip.offsetWidth;
  tip.style.left="clamp(0px, "+(index+.5)*100/frames.length+"% - "+width/2+"px, 100% - "+width+"px)";
}
function cancelSeek(){
  $("preview").hidden=true;
  if(!drag)return;
  const {index,focus}=drag;
  drag=null;
  if(index!==active)render(active,true,false);
  if(focus>=0)inspect(focus,active,false);
}
scrub.addEventListener("pointerdown",e=>{
  if(!e.isPrimary || e.button!==0 || drag)return;
  e.preventDefault();
  scrub.setPointerCapture(e.pointerId);
  $("preview").hidden=true;
  drag={id:e.pointerId,index:active,focus:point};
  for(const a of $("deck").getAnimations({subtree:true}))a.cancel();
  preview(e);
});
scrub.addEventListener("pointermove",e=>{
  if(drag?drag.id===e.pointerId:e.pointerType==="mouse")preview(e);
});
scrub.addEventListener("pointerleave",()=>{if(!drag)$("preview").hidden=true});
scrub.addEventListener("pointercancel",cancelSeek);
scrub.addEventListener("lostpointercapture",cancelSeek);
addEventListener("blur",cancelSeek);
scrub.addEventListener("pointerup",e=>{
  if(drag?.id!==e.pointerId)return;
  const index=atPointer(e);
  if(index===active)cancelSeek();
  else {
    drag=null;
    $("preview").hidden=true;
    // Commit the still preview without rolling back to the start of the trace.
    move(index,false);
  }
  stageFocus();
});
scrub.addEventListener("keydown",e=>{
  if(e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.isComposing || drag)return;
  if(e.key==="Escape" || e.key==="Enter"){e.preventDefault();stageFocus();return}
  const next={ArrowLeft:active-1,ArrowRight:active+1,ArrowUp:active+1,ArrowDown:active-1,
    Home:0,End:frames.length-1,PageUp:active-4,PageDown:active+4}[e.key];
  if(Number.isInteger(next)){
    e.preventDefault();
    move(Math.min(frames.length-1,Math.max(0,next)));
  }
});
$("prev").addEventListener("click",()=>move(active-1));
$("next").addEventListener("click",()=>move(active+1));
function resetChapter(){move(active-frames[active].j)}
addEventListener("keydown",e=>{
  if(e.defaultPrevented || e.repeat || e.isComposing || e.altKey || e.metaKey || e.ctrlKey ||
     (e.shiftKey && e.key!=="?"))return;
  $("preview").hidden=true;
  if(drag){
    if(e.key==="Escape"){e.preventDefault();cancelSeek()}
    return;
  }
  if(guide.open){
    if(e.key==="?"){e.preventDefault();guide.close()}
    return;
  }
  if(e.target.closest?.("input,select,textarea,[contenteditable],[role=textbox],[role=slider],#comments,details,summary"))return;
  const key=e.key.toLowerCase();
  if(key==="?"){e.preventDefault();guide.showModal();return}
  if(key==="escape" && point>=0){e.preventDefault();inspect(-1);return}
  if(Object.hasOwn(panels,key) || key==="0" || key==="1"){
    e.preventDefault();
    changeLayers(key);
    return;
  }
  if(e.target.closest?.("button,a,[role=button]"))return;
  if(key==="t"){e.preventDefault();scrub.focus();return}
  if(key==="f" && enabled.has("d")){e.preventDefault();cycle();return}
  if(key==="r"){e.preventDefault();resetChapter();return}
  if(key==="p" && !$("replay").disabled){e.preventDefault();drawScene(active);return}
  const index=({ArrowLeft:active-1,ArrowRight:active+1,PageUp:active-1,PageDown:active+1,Home:0,End:frames.length-1})[e.key];
  if(Number.isInteger(index)){e.preventDefault();move(index)}
});
$("reset").addEventListener("click",resetChapter);
$("jump").addEventListener("click",e=>{
  e.preventDefault();
  $("anchor").focus();
  $("comments").scrollIntoView();
});
$("return").addEventListener("click",()=>{stageFocus();revealStage()});
setMotion(motion);
preference?.addEventListener?.("change",()=>{setMotion(!preference.matches)});
$("motion").addEventListener("click",()=>setMotion(!motion));
$("replay").addEventListener("click",()=>{drawScene(active)});
// Pointer navigation should allow the next arrow key. Keep keyboard focus for Tab users.
$("deck").addEventListener("click",e=>{
  if(!guide.open && e.detail && e.target.closest?.("button"))$("deck").focus({preventScroll:true});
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
