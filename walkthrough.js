// Each lane is an ordered path. The named handoff connects a command to its
// artifact. Stable component keys survive value, position and act changes.
const components = {
  ui:"Case UI", api:"Case API", pg:"PostgreSQL", build:"Build job", job:"Page job", queue:"Redis",
  worker:"Celery", scan:"Scan", s3:"S3", ocr:"PaddleOCR", span:"Spans", facts:"Facts",
  lease:"Lease", outbox:"Outbox", scope:"ACL", plan:"Outline", section:"Section",
  match:"Lexical", rank:"Ranker", pack:"Packer", prompt:"Prompt", call:"Completion",
  parse:"Parser", check:"Validator", draft:"Draft", review:"Review", gate:"Gate",
  render:"Jinja2", file:"DOCX", export:"Export", audit:"Lineage", fix:"Correction",
  cases:"Cases", split:"Split", run:"Replay", gold:"Gold", score:"Scorer", route:"Router",
  meter:"Meter", bench:"Benchmark", search:"Search", index:"Index", exact:"Exact",
  hold:"Hold", form:"Template", log:"Ledger", model:"Model", diff:"Diff"
};

function path(spec) {
  return spec.split("|").map(pair=>{
    const [key,value]=pair.split("/");
    return {key,value,name:components[key]};
  });
}
function trace(control,artifacts,handoff,payload,record,result) {
  return {control:path(control),artifacts:path(artifacts),handoff:handoff.split(" "),
    payload,record:record.split("|"),result};
}
function beat(title,decision,diagram,question,answer,story) {
  return {title,decision,diagram,question,answer,story};
}

const releases = {
  embedding:["15 Dec 2022 · ada-002","https://openai.com/index/new-and-improved-embedding-model/"],
  turbo:["Mar 2023 · GPT-3.5 Turbo API","https://openai.com/index/introducing-chatgpt-and-whisper-apis/"],
  gpt4:["14 Mar 2023 · GPT-4","https://openai.com/index/gpt-4-research/"]
};

const acts = [
{
  id:"doc-intake", name:"Intake", era:"December 2022 · reconstruction", paper:"C7 / scan",
  reported:"Cases could exceed 10,000 pages. The owner reports EC2, Docker Compose, S3, PostgreSQL, Redis, Celery and PaddleOCR across 2022–23. Duplicate and ordering problems were reported.",
  limits:"The December starting point, page protocol, worker placement and recovery steps are proposed. Instance counts, retry flags and production timings are unknown.",
  tokens:["scan D2","v1 · h1","J42","J42 / p42","done","B @ p42"],
  refs:[[4,10],[4,1],[4,7],[12,2],[12,3]],
  beats:[
    beat("Draft a delivery section from 10,000 pages",
      "Start with one EC2 app under Docker Compose. If the upload request waits for OCR, a single slow page holds the case open.",
      trace("ui/upload|api/EC2|pg/case C7","scan/10k pages|ocr/inline|facts/p42","api ocr",
        "POST /cases/C7  ·  scan D2 → inline OCR","D2 · p7     planned 12|D2 · p42    received 9|Target      § Delivery","10,000 × 1 s = 2 h 46 m 40 s"),
      "What has to finish before I can return?",
      "I need a durable original and a job ID. At one second per page in a serial test, waiting for text would tie up the request for hours.",
      "I’d start with the smallest useful output, one cited paragraph about delivery. The scan contains a plan and a receipt. To distinguish them later I need a stable route back to each page, even if recognition stops halfway through."),
    beat("Give the scan a durable address",
      "Move bytes to S3. A small finalize request can now bind the object version to a case and survive a client retry.",
      trace("ui/finalize|api/EC2|pg/r1","scan/D2|s3/v1|ocr/inline|facts/p42","api s3",
        "verify object C7/D2/v1  ·  digest h1","object    C7/D2/v1|digest    h1|registry  D2 → r1","2 finalizes → 1 original"),
      "What if the object lands but SQL fails?",
      "Retry finalization with the same upload key. Verify the digest before binding it. Reconcile unbound objects separately.",
      "I’d hold the actual bytes in object storage and the active revision in PostgreSQL. A unique case and upload key collapses double submits. At this point OCR still blocks the caller."),
    beat("Split acceptance from recognition",
      "Commit a page job with the revision. Return 202 after that commit and let the UI poll while the worker reads the scan.",
      trace("ui/status|api/202|pg/r1|job/p42","s3/v1|ocr/worker|facts/p42","job ocr",
        "J42 = (C7, D2, r1, p42, ocr-v1)","POST    → 202 · J42|GET J42 → pending|worker  → reads v1","Request waits for 0 OCR calls"),
      "Why one page per job?",
      "A broken page should cost one retry. Per-page bookkeeping costs more writes, so I’d batch inserts and keep page identity.",
      "I’d split the scan into logical page references. That lets me show partial progress and retry page 42 without processing the preceding 41 again. I still need a way to deliver durable work."),
    beat("Close the gap between commit and dispatch",
      "A crash after SQL commit can strand J42. Write an outbox row in the same transaction, then relay the ID to Redis.",
      trace("pg/J42|outbox/unsent|queue/J42|worker/pull","s3/v1|ocr/p42|facts/pending","worker ocr",
        "claim J42  ·  fetch v1, page 42 only","SQL    J42 + event 8|Redis  {job: J42}|lease  attempt 1","Queue loss → rescan pending jobs"),
      "Is the broker the source of truth?",
      "PostgreSQL owns unfinished work. Relay unsent events and sweep unclaimed jobs after a deadline, even if a published message disappears.",
      "I’d keep the scan out of the broker. The relay can publish twice after a crash. A worker first claims the job in SQL, and an expired claim makes an unfinished job eligible again."),
    beat("Replay delivery without duplicating a fact",
      "Kill a worker after commit and before acknowledgement. A second delivery must find the committed page key.",
      trace("pg/done|queue/redeliver|worker/try 2|lease/closed","s3/v1|ocr/saved|span/B|facts/1 row","lease facts",
        "J42 done → read B@r1  ·  skip duplicate write","attempt 1   commit B|attempt 2   same J42|rows        1","2 deliveries → 1 visible result"),
      "What if the first worker comes back late?",
      "Fence the write with the current lease token and revision. A stale attempt cannot replace a newer result. Cap failures and isolate the page.",
      "I’d commit the fact and job status together, then acknowledge. Repeated computation is possible. I’m promising one selected result per versioned key, with a uniqueness constraint and a current-lease check."),
    beat("Turn a page into a citable span",
      "A bare 9 loses its meaning. Keep document, revision, page and text offsets with every extracted fact.",
      trace("ui/inspect|api/C7|pg/r1","s3/v1|ocr/p42|span/B|facts/9 boxes","pg span",
        "B → D2@r1 · p42 · text[80:96]","A  p7    planned 12|B  p42   received 9 boxes|SQL      received = 9","B resolves to the original page"),
      "Can I draft while a page is missing?",
      "Show the partial record. Keep the section pending if a required source is missing or the scan is ambiguous.",
      "I’d store the OCR text version with the offsets. A reviewer can open the corresponding scan page and correct it. The section builder can now request evidence by ID instead of loading a whole case.")
  ]
},
{
  id:"doc-retrieval", name:"Retrieval", era:"December 2022 · reconstruction", paper:"§ Delivery / evidence",
  reported:"The account describes PostgreSQL facts, semantic search and hierarchical summaries. The historical search backend, ranking algorithm and prompts are unknown.",
  limits:"This lexical baseline, ranking rule, span IDs and budget are invented for replay. Exact similarity is an optional comparison. The ada-002 announcement establishes availability only.",
  tokens:["C7 / r1","A, B","qty","640","896","9 ≠ 12"],
  refs:[[4,5],[4,8],[12,8],[12,9],[12,12],"embedding"],
  beats:[
    beat("Scope retrieval before taking top k",
      "A delivery section needs a receipt. Resolve access and the active revision first so a better match from another case cannot displace it.",
      trace("section/Delivery|scope/C7|pg/r1","facts/4 rows|span/2 eligible|match/query","pg span",
        "WHERE case = C7 AND rev = r1  ·  grant required","X  C8      denied|Y  C7/r0   stale|A, B       C7/r1","4 spans → 2 eligible"),
      "Why not filter after ranking?",
      "If X and Y take both slots, filtering returns nothing. Scope first and recheck permission and revision on fetch.",
      "I’d turn the outline slot into an evidence request. Its required field is received quantity. A summary can suggest where to look, but I want a current, authorized span for the claim."),
    beat("Retrieve IDs before loading text",
      "Try the words “delivery boxes”. A plan matches both words while the receipt only says “received 9 boxes”.",
      trace("section/Delivery|scope/C7|pg/r1","span/A + B|match/2 terms|rank/k = 2","pg match",
        "term overlap → [(A, 2), (B, 1)]","A  delivery plan · 12 boxes|B  received 9 boxes|gold  B @ p42","Recall@2 = 1 · recall@1 = 0"),
      "Would embeddings fix this?",
      "I’d compare exact similarity on the same case subset. A nearby plan can still be the wrong event. Keep lexical IDs as a baseline.",
      "I’d measure whether the receipt enters the candidate set before changing the model. A December 2022 embedding option gives me a second retrieval test. It tells me nothing about the historical backend."),
    beat("Rank the event the section asks for",
      "Keep both IDs. Add two points for an explicit receipt event and check whether B moves into the first slot.",
      trace("section/received|scope/C7|pg/r1","span/A + B|match/A › B|rank/B › A|pack/top 1","section rank",
        "score = overlap + 2 × received_event","A  plan       2 + 0 = 2|B  receipt    1 + 2 = 3|winner        B @ p42","Same candidates · new top 1"),
      "Why a boost instead of a hard filter?",
      "A missing event tag could erase the only receipt. Test bad tags on development cases and compare the first supported hit.",
      "I’d use a very small, inspectable ranking rule first. If retrieval found B but the first slot held A, that’s a ranking error. Adding a model call to rewrite the paragraph wouldn’t fix the input."),
    beat("Reserve space before packing evidence",
      "Set a synthetic 2,048-token budget. Subtract 384 for instructions, 256 for the outline and 768 for output. B needs 720.",
      trace("section/Delivery|scope/C7|pg/r1","match/A + B|rank/B › A|pack/640 free|hold/no B","section pack",
        "2,048 − 384 − 256 − 768 = 640 evidence tokens","B + locator   720 · skip|A + locator   520 · fits|remaining     120","A alone → withhold delivery"),
      "Did retrieval fail here?",
      "B won the ranking. Packing dropped it. Log candidate IDs, rank order and packed IDs separately so the fix goes to the right stage.",
      "I’d count whole evidence blocks including citation overhead. A smaller block fits, but the plan can’t establish delivery. These are application allocations for this fixture, independent of any provider limit."),
    beat("Trade output length for the receipt",
      "A short section can use a 512-token output reserve. Keep the same total and pack the receipt first.",
      trace("section/short|scope/C7|pg/r1","rank/B › A|pack/896 free|prompt/B only","section pack",
        "2,048 − 384 − 256 − 512 = 896  ·  B costs 720","B + locator   720 · keep|A + locator   520 · skip|remaining     176","Pack contains B · p42"),
      "Why not keep both blocks?",
      "Together they need 1,240 tokens. Enforce the output cap, check truncation, and split the task if the shorter answer loses a required field.",
      "I’d cut the output reserve only for this short slot. That buys 256 tokens for evidence without changing the total. I can now send the exact receipt text and its locator."),
    beat("Trace the first point where B disappears",
      "Replay the same section with a bad completion. B is present all the way to the prompt, yet the draft says 12.",
      trace("section/Delivery|scope/C7|pg/r1","rank/B first|pack/B|call/12 [B]|hold/conflict","pg hold",
        "retrieve [A,B] → rank [B,A] → pack [B] → 12 [B]","B  received 9 boxes|claim  received 12 [B]|match  false","Generation error → no claim"),
      "Which knob changes for each miss?",
      "B absent from candidates → coverage. B below cutoff → rank. B dropped for size → pack. B present but contradicted → generation or validation.",
      "I’d stop at the first divergence. For this replay the source reached the model. The product needs a draft contract and a check against the authoritative record before a reviewer ever sees the paragraph.")
  ]
},
{
  id:"doc-draft", name:"Draft & review", era:"December 2022 · reconstruction", paper:"D2 / delivery note",
  reported:"The owner reports field-level confidence and lawyer correction and approval of extracted facts before generation.",
  limits:"The outline, completion contract, validation, review and export protocol are proposals. Jinja2 and python-docx illustrate possible rendering tools. The reviewed PDFs do not establish renderer deployment.",
  tokens:["§2","v2 · B","9 [B]","no B","9 [B]","h7","r2 ≠ r1","h8","E8"],
  refs:[[4,5],[4,7],[7,11],[12,6]],
  beats:[
    beat("Give each section an evidence requirement",
      "A field is flagged for low confidence. The lawyer checks receipt B, approves 9 as received, and keeps it separate from 12 planned before generation.",
      trace("pg/r1|review/approve|plan/v3|section/Delivery","span/B p42|facts/9 approved|pack/B|prompt/slot 2","review facts",
        "C7/r1 · review flags field · receipt B confirms 9 received","§1  12 planned [A]|§2  9 received [B]|fact  approved before draft","Approve fact → generate section"),
      "Why not ask for the whole document?",
      "The plan could bleed into Delivery. Separate prompts bound the evidence and let one failed section retry without rewriting the other.",
      "We showed confidence by field and let lawyers correct and approve facts before generating. In this reconstructed example, receipt B yields a reviewed received quantity; then I use that fact and its locator to build the Delivery section. The later draft approval is a separate proposed gate."),
    beat("Ask a completion for a small record",
      "Use a plain text prompt with one example and a stop delimiter. Request a quantity, event and citation ID or UNKNOWN.",
      trace("plan/v3|section/Delivery|build/d7","pack/B|prompt/v2|call/text|parse/invalid","build prompt",
        "Receipt [B] received 9 boxes → event, qty, cite","expected   received|output     received / nine|missing    cite ID","Parse failed · 1 retry left"),
      "Who enforces the shape?",
      "Application code parses the text, checks the allowed event and integer type, and rejects extra fields. A prompt example gives no schema guarantee.",
      "I’d pin the prompt and completion configuration in the job. I only need a constrained record, so the renderer can own the sentence. A missing field gets one bounded retry against the same pack."),
    beat("Check the citation against the source",
      "The retry parses as received, 12, B. Resolve B again in PostgreSQL and compare event, quantity, units and page.",
      trace("section/Delivery|scope/C7|pg/r1","call/try 2|parse/valid|check/12 ≠ 9|hold/blocked","pg check",
        "B ∈ pack  ·  C7/D2@r1 p42  ·  received 9 boxes","parse     received,12,B|lookup    received,9,B|support   false","Valid shape · unsupported claim"),
      "Is an existing citation enough?",
      "No. Verify pack membership, current scope and field support. Open the scan for ambiguous text. Reject arbitrary prose that this check cannot verify.",
      "I’d separate syntax from evidence support. The model returned a real ID, but the quantity disagrees. The retry budget is spent, and this candidate cannot be approved."),
    beat("Abstain when the receipt is missing",
      "Remove B in a counterexample. A is still readable, but a plan supplies no received quantity. Stop the required section.",
      trace("plan/v3|section/Delivery|scope/C7","pack/A only|check/no proof|hold/unknown","section check",
        "received_qty = null  ·  reason = missing_receipt","§1  12 planned [A]|§2  UNKNOWN|DOCX  disabled","Missing evidence → manual queue"),
      "Could a template fill the gap?",
      "Only verified fields can populate the template. Keep a missing required slot open for review and block the whole document.",
      "I’d rather show a reviewer an explicit gap than turn a plan into proof. I’d measure both unsupported fills and avoidable abstentions. This missing-source branch never reaches export."),
    beat("Fall back to a verified field",
      "Restore B. With the model retry spent, build a deterministic sentence from the checked receipt and carry its locator forward.",
      trace("section/Delivery|scope/C7|pg/r1","facts/9 [B]|check/pass|form/v1|draft/d7","pg check",
        "received_qty = 9  ·  cite B@r1  ·  template v1","§2  Received 9 boxes [B].|B   D2/r1 · p42|state  unreviewed","Fallback draft d7 · no approval"),
      "What prevents two retries creating two drafts?",
      "Store attempts separately. Select one draft with a unique build key over case, revision, slot, evidence digest, prompt, model and template versions.",
      "I’d reuse a checked structured fact when the field is unambiguous. A deterministic template is enough for this slot. The build still needs review and the selected artifact stays immutable."),
    beat("Bind review to the exact document",
      "Assemble both sections. The reviewer opens pages 7 and 42 and approves the content digest with revision r1 and layout v1.",
      trace("pg/r1|audit/build 7|review/signed|gate/r1 ok","span/A + B|draft/d7|render/v1|file/preview","review draft",
        "approval = (C7, r1, d7, digest h7, layout v1)","Plan      12 [A] · p7|Delivery   9 [B] · p42|review    h7 approved","1 approval covers 1 snapshot"),
      "Can the renderer add wording?",
      "Render only the approved fields and fixed phrasing. Compare the preview with the selected draft. Any content or layout change needs another review.",
      "I’d make the human decision explicit. Jinja2 could populate the layout and python-docx could create a preview. The preview is private to the review flow until the release check succeeds."),
    beat("Revoke the preview on correction",
      "Correct page 42 from 9 to 8 before export. Advance the active revision first so an old approval fails even during reindexing.",
      trace("fix/p42|pg/r2|audit/dirty|gate/deny","span/B′ = 8|draft/d7 stale|file/h7|hold/blocked","gate hold",
        "active r2 ≠ approved r1 → reject export of h7","r1  B    9 boxes|r2  B′   8 boxes|h7  approval invalid","0 stale exports allowed"),
      "What if invalidation is delayed?",
      "Read the authoritative revision at release. Mark affected spans, packs and drafts dirty through lineage. Never rely solely on cache eviction.",
      "I’d test a correction between preview and download. The old preview can remain in audit history, but it must no longer be releasable. Rebuild the affected evidence before asking for another approval."),
    beat("Rebuild the affected section and review again",
      "Resolve the plan again, reuse unchanged text and repack B′. The reviewer compares the new sentence with the corrected page.",
      trace("pg/r2|section/Delivery|audit/build 8|review/signed","span/B′|check/8 [B′]|draft/d8|file/preview","review draft",
        "d8 ← A@r2 + B′@r2  ·  new approval h8/r2/v1","§1  12 planned [A]|§2  8 received [B′]|diff  9 → 8","h8 approved · h7 stays invalid"),
      "Why recheck unchanged fields?",
      "Unchanged bytes can be reused, but access and locators must resolve on the new snapshot. Approval covers the assembled document.",
      "I’d rebuild only the changed evidence and verify both slots against r2. That saves generation work without silently carrying an old approval forward."),
    beat("Release one reviewed DOCX",
      "Recheck permission, revision and approval together at release. Publish the reviewed bytes once and return the same artifact on retry.",
      trace("scope/C7|pg/r2|review/h8|gate/pass","draft/d8|render/v1|file/h8|export/ready","gate export",
        "release(C7, r2, h8, v1) → artifact E8","Plan      12 [A] · p7|Delivery   8 [B′] · p42|E8     reviewed DOCX","2 release calls → 1 artifact"),
      "Where is the final race?",
      "Serialize release with revision changes in SQL. Serve the stored preview by digest after authorization. A later correction blocks future downloads but cannot recall a prior copy.",
      "I’d use a unique release key and keep the file private until the transaction succeeds. The deliverable is a reviewed snapshot with page citations and lineage. Now I need a test that will catch a regression before release.")
  ]
},
{
  id:"doc-gate", name:"Release gate", era:"2023 options · proposed replay", paper:"Offline / case split",
  reported:"The owner reports daily production use by year-end 2023, tiered routing in 2023 and token accounting by case. Public model releases do not date STC adoption.",
  limits:"All comparisons, thresholds and failures here are synthetic. March 2023 introduced the GPT-3.5 Turbo API and GPT-4 as later options. Historical rollout dates, latency and savings are unknown.",
  tokens:["H01–10","9 / 10","tier","2 slots","veto","stale"],
  refs:[[7,11],[4,8],[12,1],[12,10],[12,11],"turbo","gpt4"],
  beats:[
    beat("Split by case before tuning",
      "Put all revisions of C7 in development. Lock ten other cases for a final comparison so near-duplicate scans cannot leak across sets.",
      trace("cases/14|split/by case|run/locked","span/labels|gold/10 tasks|draft/blind","split gold",
        "4 development cases  ·  10 held out  ·  1 task each","dev     C7/r1 + C7/r2|test    H01 … H10|overlap 0 cases","10 answerable tasks · 10 gold spans"),
      "Who decides whether a citation supports a claim?",
      "Blind reviewers to the system, label required spans and adjudicate disagreements. Freeze the rubric before comparing two builds.",
      "I’d tune event weights and pack size on four development cases. On the locked cases I’d compare a baseline and one candidate. Missing-source and stale-revision probes run separately from these ten answerable tasks."),
    beat("Separate retrieval recall from support",
      "Each held-out task needs one gold span. The candidate finds all ten in its top two, then cites one plan as proof of delivery.",
      trace("split/locked|run/A vs B|score/by claim","gold/10|rank/k = 2|draft/10 claims|check/9 pass","score check",
        "recall@2 = 10/10  ·  supported current claims = 9/10","H06  gold receipt found|H06  plan cited instead|H06  support = 0","100% recall · 90% support"),
      "Could abstention inflate support?",
      "Yes. Count supported claims over emitted claims and track coverage over all tasks. Report missing-source refusals and false refusals separately.",
      "I’d score the raw drafts before the export guard. Both builds emit ten claims in this comparison. One draft is unsupported even with perfect retrieval, so improving the index won’t repair that failure."),
    beat("Compare a later model route on the same pack",
      "Only in the 2023 comparison, test GPT-3.5 Turbo for routine slots and GPT-4 for ambiguous ones. Freeze evidence and review rules.",
      trace("run/paired|route/2023|meter/per case","pack/frozen|model/2 tiers|draft/blind|check/support","route model",
        "8 routine × 1 unit + 2 complex × 4 units = 16","baseline   10 × 4 = 40|candidate  8 + 8 = 16|units      synthetic","24 cost units saved across 10 tasks"),
      "What changed since December?",
      "March 2023 opened later API options. Compare tiers on the same prompts and spans, including parse errors and reviewer edits. Availability alone proves no adoption date.",
      "I’d keep the completion-era validator around both routes. The owner reports tiered routing, but this split and these unit costs are a thought experiment. A cheaper draft still has to pass the same support test."),
    beat("Bound retries under load",
      "In a separate burst test, submit six tasks per minute against four calls per minute. More workers cannot create provider capacity.",
      trace("queue/6 per min|worker/pull|meter/4 calls|route/overflow","pack/6 tasks|check/2 facts|form/2 slots|review/required","route form",
        "6 arrivals − 4 calls = 2 overflow tasks/min","2 verified → templates|0 verified → hold both|retry uses a call slot","Bound calls · preserve review"),
      "When would you add workers?",
      "If queue age rises while CPU is busy and provider quota remains, add bounded OCR capacity. With quota saturated, cap retries and defer unverified work.",
      "I’d split the timing into queue, retrieval, generation and review. Back off on rate limits and charge every attempt to the case. A template helps only when I have a verified fact."),
    beat("Veto the faster build",
      "Return to the locked comparison. The candidate saves 24 units and cuts p95 by two seconds, but H06 still makes an unsupported claim.",
      trace("run/10 pairs|score/support|gate/veto","draft/H06|check/failed|hold/no rollout","gate hold",
        "release rule → zero unsupported, stale or out-of-scope claims","base  8 s · 40u · 10/10|new   6 s · 16u ·  9/10|p95   slowest of 10","Reject candidate · keep baseline"),
      "Would the export guard make this acceptable?",
      "It blocks the file, but the draft still fails the release rule. Keep the baseline, reproduce the failure in development and reserve a fresh test set.",
      "I’d use nearest-rank p95 over these ten synthetic timings. It’s only the maximum in such a small sample. The hard veto is the unsupported claim. I wouldn’t trade that away for latency."),
    beat("Make the next service earn its place",
      "Keep scoped search local until it misses budget. Compare an isolated index against exact results under concurrent writes and corrections.",
      trace("bench/load|pg/current|gate/parity","span/scoped|exact/250 ms|index/90 ms|diff/stale 1","gate diff",
        "target p95 ≤ 150 ms  ·  require current IDs and equal support","local     250 ms · fresh|isolated   90 ms · stale|correction lag  1 case","Keep local · fix freshness first"),
      "What would change the design?",
      "Try a local index first. Isolate search if contention persists and the new path meets budget, matches scoped support and survives correction replay. Retain exact fallback.",
      "I’d finish by opening the cited page from the exported document. If a faster search path can’t reproduce that link under edits, it hasn’t earned the operational cost. That is the same constraint I started with.")
  ]
}
];

// Side experiments have no route or feedback identity of their own.
// Run them from either state without moving the main walkthrough.
const experiments = [
  {
    failure:{
      title:"Crash after page commit", buttons:["Redeliver J42","Crash again"],
      run:recovered=>trace("pg/done|queue/J42|worker/"+(recovered?"try 2":"lost"),
        "s3/v1|ocr/p42|facts/1 row"+(recovered?"|log/ACK":"|hold/no ACK"),
        recovered?"worker log":"worker hold",
        recovered?"J42 exists → skip OCR and acknowledge":"kill worker after COMMIT, before ACK",
        "J42  done · B@r1|rows 1|delivery "+(recovered?"acknowledged":"unconfirmed"),
        recovered?"Recovered · still 1 fact":"Pending redelivery · 1 fact")
    },
    tuning:{
      title:"Serial vs bounded OCR", buttons:["Use 4 workers","Use 1 worker"],
      run:parallel=>{
        const workers=parallel?4:1;
        return trace("pg/pending|queue/100 jobs|worker/"+workers+" slots","s3/v1|ocr/1 s each|facts/100 rows",
          "worker ocr","100 equal pages · ignore I/O and scheduling",
          "workers    "+workers+"|time       "+100/workers+" seconds|throughput "+workers+" pages/s",
          "Ideal CPU test · "+100/workers+" s");
      }
    }
  },{
    failure:{
      title:"Receipt absent from index",buttons:["Reindex B","Drop B"],
      run:ok=>trace("scope/C7|pg/r1|index/"+(ok?"rebuilt":"missing B"),
        "match/"+(ok?"A + B|rank/B first|pack/B":"A|rank/A only|hold/no B"),
        "index match",ok?"reconcile IDs with SQL → reindex B":"remove B before search · keep SQL current",
        "SQL     A, B|hits    "+(ok?"A, B":"A")+"|gold    B",ok?"Recovered · recall@2 = 1":"Retrieval miss · abstain")
    },
    tuning:{
      title:"Output reserve vs evidence",buttons:["Reserve 512","Reserve 768"],
      run:short=>{
        const output=short?512:768;
        let free=2048-384-256-output;
        const start=free, ids=[];
        for(const [id,size] of [["B",720],["A",520]]){
          if(size<=free){ids.push(id);free-=size}
        }
        const ok=ids.includes("B");
        return trace("section/Delivery|meter/"+output+" out","rank/B › A|pack/"+start+" free|"+(ok?"prompt/B":"hold/A only"),
          "meter pack","2,048 − 384 − 256 − "+output+" = "+start+" tokens",
          "B 720 · A 520|packed "+ids.join(", ")+"|remaining "+free,
          ok?"B fits · check output truncation":"B dropped · withhold delivery");
      }
    }
  },{
    failure:{
      title:"Edit between approval and export",buttons:["Rebuild & review","Replay edit"],
      run:ok=>trace("fix/p42|pg/r2|review/"+(ok?"h8":"h7")+"|gate/"+(ok?"match":"stale"),
        "span/B′|draft/"+(ok?"d8|file/h8|export/E8":"d7|file/h7|hold/deny"),
        ok?"gate export":"gate hold",ok?"repack B′ → compare page → approve h8/r2":"advance r1 → r2 before releasing h7",
        "current   r2|approval  "+(ok?"h8/r2":"h7/r1")+"|received  "+(ok?"8 [B′]":"9 [B]"),
        ok?"Recovered · release E8":"Revision mismatch · blocked")
    },
    tuning:{
      title:"Retry vs deterministic fallback",buttons:["Use template","Retry model"],
      run:form=>trace("section/Delivery|pg/r1|meter/"+(form?"0 calls":"1 retry"),
        form?"facts/9 [B]|check/pass|form/v1|review/pending":"pack/B|call/12 [B]|check/fail|hold/blocked",
        "pg check",form?"verified fact → fixed sentence → human check":"retry invalid record once → unsupported value",
        "receipt 9 [B]|output "+(form?"9 [B]":"12 [B]")+"|export disabled",
        form?"Draft only · needs review":"Retry spent · reject claim")
    }
  },{
    failure:{
      title:"Inject an unsupported claim",buttons:["Roll back","Inject H06"],
      run:ok=>trace("run/10 tasks|score/support|gate/"+(ok?"baseline":"veto"),
        "gold/receipt|draft/"+(ok?"receipt|check/pass|review/required":"plan|check/fail|hold/blocked"),
        "gate check",ok?"restore pinned baseline and rerun H06":"swap receipt for plan on H06",
        "recall@2 10/10|support "+(ok?10:9)+"/10|unsupported "+(ok?0:1),
        ok?"Recovered · baseline passes":"One violation · veto")
    },
    tuning:{
      title:"Isolated search under corrections",buttons:["Fence stale IDs","Remove fence"],
      run:fence=>trace("bench/20 queries|pg/r2|gate/"+(fence?"recheck":"unchecked"),
        "index/90 ms|"+(fence?"exact/1 retry|":"")+"diff/"+(fence?"fresh":"stale"),
        "gate diff",fence?"1 stale ID → retry exact at 250 ms extra":"1 stale ID escapes in 20 searches",
        "19 × 90 ms|1 × "+(fence?"340":"90")+" ms|nearest-rank p95 90 ms",
        fence?"Fresh · inspect 340 ms tail":"Fast · fails freshness")
    }
  }
];

// Wire examples are intentionally small enough to read alongside the graph.
const contracts={
  "doc-intake":[
    "POST scan(D2, pages=10000) → OCR loop → 200 only after page 10000",
    "PUT D2/v1 → finalize(upload=u1, digest=h1) → bind r1 or return existing r1",
    "BEGIN → insert revision + J42 → COMMIT → 202 {job:J42, state:pending}",
    "COMMIT(J42, event=8) → relay {job:J42} → claim(J42, lease=L1)",
    "commit(B, J42=done, L1) → crash → claim(J42, L2) returns DONE → ACK",
    "resolve(B, r1) → {doc:D2, page:42, textVersion:1, range:[80,96)} → open scan"
  ],
  "doc-retrieval":[
    "authorize(case=C7) → read active r1 → allow [A,B] · reject X before scoring",
    "query(delivery, boxes, k=2) → [A,B] → fetch only current C7/r1 text",
    "rank(field=received_qty, ids=[A,B]) → [(B,3),(A,2)] → first B",
    "pack(limit=640) → skip B → admit A → UNKNOWN(missing_receipt)",
    "pack(limit=896) → admit B → skip A → prompt.spans=[B@r1:p42]",
    "completion(B) → received,12,B → compare(B.qty=9) → reject(value_mismatch)"
  ],
  "doc-draft":[
    "build(C7, r1, outline=v3) → §1 planned_qty[A] + §2 received_qty[B] → join in order",
    "prompt(v2, B) → “received / nine” → parse_error(missing_cite) → retry(1)",
    "parse(received,12,B) → check(pack=[B], r1, qty=9) → reject unsupported",
    "check(pack=[A]) → {state:unknown, qty:null, cite:null} → block required slot",
    "checked(received,9,B) → template(v1) → select d7 once → pending_review",
    "preview(d7, layout=v1) → inspect p7 + p42 → approve(r1, d7, h7, v1)",
    "edit(p42) → commit(active=r2) → release(r1,h7) returns 409 → invalidate dependents",
    "resolve(A, B′, r2) → rebuild §2 → compare d7 vs d8 → approve(r2, d8, h8, v1)",
    "authorize(C7) → lock revision → match(r2, h8, v1) → get_or_create(E8) → reviewed bytes"
  ],
  "doc-gate":[
    "group(case_id) → freeze H01…H10 → label gold spans → blind paired replay",
    "H06 → gold in top 2 → cited plan ≠ receipt → {hit:1, emitted:1, supported:0}",
    "pin(pack, prompt, rubric) → route(8 routine, 2 complex) → aggregate units by case",
    "admit 4 calls → check 2 deferred slots → template if verified → review",
    "compare(base, candidate) → unsupported=1 → veto → keep baseline build ID",
    "replay correction → compare scoped IDs with SQL → stale=1 → refuse cutover"
  ]
};
