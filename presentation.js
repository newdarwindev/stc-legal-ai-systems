(() => {
"use strict";

const citations = {
  workload:"Workload", cloud:"Intake", "cloud-title":"Fig. 01 · State",
  receipt:"Confirmation", "receipt-title":"Fig. 02 · Publish",
  dispatch:"Backpressure", "dispatch-title":"Fig. 03 · Fairness",
  recovery:"Redelivery", "retry-title":"Fig. 04 · Retry",
  limits:"Provider limits", "quota-title":"Fig. 05 · Quota",
  pools:"Worker pools", "pools-title":"Fig. 06 · Limits",
  capacity:"Capacity math", "capacity-title":"Fig. 07 · Drain",
  chatops:"Operations", "ops-title":"Fig. 08 · Incident",
  evaluation:"Review", "review-title":"Fig. 09 · Approval",
  "context-title":"Fig. 10 · Context", "audit-title":"Fig. 11 · Audit",
  "eval-rubric":"Rubric", rollout:"Release plan",
  "eval-trace":"First loss", "eval-judge":"Claim check", "eval-calibration":"Calibration",
  "eval-audit":"Audit sample", "eval-pair":"Paired case", "eval-fix":"Packing fix",
  "eval-slices":"Stress cases", "eval-cost":"Review cost"
};

// Keep the original step addresses. Extend each argument after its old last step.
const scenes = [
  {
    id:"cloud", topic:"Case ingestion", title:"When can I say “received”?",
    status:"Reported stack · Reconstructed flow", sources:["cloud","cloud-title"],
    draw:cloud, steps:[
      ["Small team, large bursts", "By late 2023, 6–15 lawyers used STC daily. One case could exceed 10,000 pages. Would you keep the upload open through OCR?", null, ["workload","cloud-title"]],
      ["Separate files from processes", "S3 held originals. The application and workers ran on EC2 with Docker Compose. Restarting a process should leave the files intact."],
      ["Move page work off the request", "Redis and Celery carried background work. Several hours per 100 pages was tolerable in this workflow. That was never a latency SLA."],
      ["What actually finished?", "PostgreSQL held structured results. An empty queue could also mean nobody ever published the job."],
      ["Crash after upload", "A finalized object alone earns no receipt. Match it to the upload session and verify its checksum before accepting the revision.", "Reconstructed failure", ["receipt","receipt-title"]],
      ["Commit before confirming", "Save the manifest and a pending publish record together. If the reply is lost, the same upload key returns the same receipt.", "Proposed control plane", ["receipt","receipt-title"]],
      ["Recover the missing job", "A relay retries unsent work from the outbox. A crash after sending can deliver the same job twice.", "Proposed control plane", ["receipt","receipt-title"]],
      ["Bound the fan-out", "Keep the page list durable. Dispatch references only as slots open. Parallel workers fetch bytes directly and commit each result.", "Proposed data plane", ["dispatch","dispatch-title"]],
      ["Leave room for a second case", "A finishes page 2. Give B the slot under per-case and global caps. When the next stage fills, stop refilling the window.", "Proposed backpressure", ["dispatch","dispatch-title"]]
    ]
  },
  {
    id:"recovery", topic:"Recovery and capacity", title:"What does another worker buy?",
    status:"Reconstructed recovery", sources:["recovery","retry-title"],
    draw:recovery, steps:[
      ["Crash before commit", "The lease expires. Only B needs another attempt. A and C already have results for this revision."],
      ["Crash before ACK", "Commit the result and completion together, then acknowledge delivery. A unique job key protects the write even if attempts race."],
      ["Keep the second scan", "A retry reuses the same source revision. A new scan with an extra mark has its own identity and needs review.", "Reconstructed retry · Fictional scans"],
      ["Retries compete with fresh work", "I saw provider limits. Here a 429 pauses admission. Back off with jitter and cap attempts so retries can’t consume the queue.", "Reported limits · Proposed retry", ["limits","quota-title"]],
      ["Count both routes", "In 2023 I routed routine work to GPT-3.5 and harder work to GPT-4. Tokens per case tracked spend. What caps throughput?", "Reported 2023 routing", ["limits","quota-title"]],
      ["Scale the saturated stage", "Add API replicas for slow confirmations under CPU pressure. For an aging OCR queue, add CPU only with room for peak raster memory.", "Proposed scaling policy", ["pools","pools-title"]],
      ["Protect the connection pool", "A worker holding a database connection during a model call can stall receipts. Reserve API capacity and borrow only for short writes.", "Proposed pool limits", ["pools","pools-title"]],
      ["Convert every limit to pages", "Assume one request and 1,000 tokens per page. At 60 RPM and 40,000 TPM, tokens cap the model at 40 pages/min.", "Synthetic capacity plan", ["capacity","pools-title"]],
      ["Find the bottleneck", "Four OCR slots at 3 seconds/page give 80 pages/min. Assume 90 writes/min and one write/page. The model still caps output at 40.", "Synthetic capacity plan", ["capacity","pools-title"]],
      ["Price the burst", "Start empty. Feed 60 pages/min for 10 minutes with no retries. At 40 completions/min, 200 pages remain outstanding.", "Synthetic capacity plan", ["capacity","capacity-title"]]
    ]
  },
  {
    id:"chatops", topic:"Queue operations", title:"How long until we catch up?",
    status:"Proposed operations", sources:["chatops","ops-title"], draw:incident, steps:[
      ["Drain while work still arrives", "Arrivals fall to 20 pages/min. The model stage clears 40, so the backlog shrinks by 20 pages/min. Clearing 200 takes 10 minutes.", "Synthetic capacity plan", ["capacity","capacity-title"]],
      ["Inspect progress by stage", "Behind 200 pages in FIFO, a page waits about 5 minutes at 40/min. Fair rotation changes that. Measure actual waits.", "Synthetic wait · Proposed metrics"],
      ["Retry pending work only", "For a sustained stall, send a run ID and stage to read-only chat. Inspect failures in the restricted console before redrive."],
      ["Reject stale redrives", "Recheck authorization, source revision and pending state at execution. Reject a finished job or a superseded scan."],
      ["Demand a completion receipt", "Redrive in small batches under the same limits. Link the outcome to the run. A retry request alone proves nothing."],
      ["What if counts disagree?", "If workers report success but a required page is missing, reconcile against the manifest. Hold the draft until the gap is resolved.",null,["dispatch","ops-title"]]
    ]
  },
  {
    id:"review", topic:"Lawyer review", title:"Which revision did we approve?",
    status:"Synthetic field · Proposed checks", sources:["evaluation","review-title"],
    draw:review, steps:[
      ["Read the source", "Every page finished. The model still says B gave the statement. The scan says B recorded it."],
      ["Correct the role", "A lawyer fixes the field against this scan. A correction alone shouldn’t unlock the draft."],
      ["Approve this revision", "Bind approval to the reviewed evidence. In this example the writer carries the corrected verb into the draft."],
      ["Invalidate stale approval", "If a replacement scan arrives, reopen affected fields and block the old export. Check the draft for invented facts too."]
    ]
  },
  {
    id:"evaluation", topic:"Paired replay", title:"Can we trust the draft?",
    status:"Proposed evaluation", sources:["eval-rubric","audit-title"], draw:evaluate, steps:[
      ["Keep whole cases together", "Here’s how I’d evaluate the 2022–23 system today. Keep every revision of a case in one set to prevent leakage."],
      ["Freeze the input", "Pin the question, manifest and evidence revision. Lawyers mark required spans and when to abstain before seeing either draft."],
      ["Run deterministic checks first", "Reject missing or duplicate pages, stale IDs and malformed fields. Verify each quote at its locator before judging meaning."],
      ["Score separately, from 0 to 2", "A material claim without support scores zero for grounding and blocks release. Record actual review minutes separately."],
      ["Blind both reviewers", "Hide version names. Shuffle baseline and candidate, then reverse the order for the LLM. Send flips to a lawyer.",null,["eval-judge","audit-title"]],
      ["Find the first failure", "Trace the marked span from scan to draft. If the heading reached the writer intact, changing search won’t fix the verb.",null,["eval-trace","context-title"]],
      ["Compare like with like", "Report paired changes by slice. Count omissions and needless refusals so silence can’t win on grounding alone."],
      ["An exact quote can mislead", "The locator checks out. The name alone can’t tell us who spoke. The LLM flags the claim for a lawyer.", "Proposed LLM judge · Synthetic case",["eval-judge","audit-title"]],
      ["Count the missed critical error", "Lawyers labeled every held-out case independently. The judge disagrees on three, including one missed critical role error.", "Synthetic calibration · 20 held-out cases",["eval-calibration","audit-title"]],
      ["Audit the agreements too", "Route disagreements, high risk and low confidence. Sample agreements by slice. The audit catches the miss. Widen review.", "Synthetic audit · Same 20 cases",["eval-audit","audit-title"]]
    ]
  },
  {
    id:"veto", topic:"Evidence loss", title:"Is faster review enough?",
    status:"Synthetic example · 40 paired cases", sources:["eval-pair","context-title"],
    draw:veto, steps:[
      ["Check retrieval", "Now take a separate set of 40 pairs. Both versions find this case’s required passage in the top five. Did the heading reach the writer?"],
      ["Keep the prompt budget fixed", "Both prompts fit two lines. The candidate keeps a conflicting note and drops “Recorded by” above B."],
      ["Block an unsupported role", "Draft A says B gave the statement. Draft B says B recorded it. The lawyer checks the scan, vetoes A, then unblinds the pair."],
      ["One critical error vetoes release", "Median review falls from 12 to 8 minutes across 40 cases. The new unsupported claim still blocks release.",null,["eval-pair","audit-title"]],
      ["Pack the heading with the name", "Replay the failed revision. Keep the same search hits, two lines and writer. Protect the heading and flag the displaced conflict.", "Synthetic regression · Same case",["eval-fix","context-title"]],
      ["Test the fix on hard cases", "Lawyers compare the failed and repaired packers. One noisy scan still prompts a needless refusal. Keep it as a regression.", "Synthetic stress test · 12 separate cases",["eval-slices","audit-title"]],
      ["Price the review time saved", "The fix costs 60¢ more across 12 cases and saves 12 lawyer minutes. I’d fund a fresh sealed test against the current version.", "Synthetic costs · Same 12 cases",["eval-cost","audit-title"]]
    ]
  },
  {
    id:"rollout", topic:"Release decision", title:"Can the live queue afford a trial?",
    status:"Proposed rollout", sources:["rollout","capacity-title"], draw:rollout, steps:[
      ["Shadow only with headroom", "After lawyer sign-off, cap shadow and judge work separately. Spend the spare 20 pages/min on shadow traffic and the 200-page backlog cannot drain.", "Proposed trial · Synthetic load"],
      ["Check both outcomes", "Compare missing pages, p95 waits and reviewer disagreements. Log each revision, sampled agreement and lawyer decision.",null,["rollout","audit-title"]],
      ["Stop on a regression", "A missed critical claim stops the trial. Keep the current version, expand the audit and replay the same revision and burst."],
      ["Expand only on evidence", "Start small if lawyers clear the drafts and queue age recovers. Track review minutes and cost per completed case, including retries."]
    ]
  }
];

const $ = selector => document.querySelector(selector);
const mobile = matchMedia("(max-width:760px)");
const reduced = matchMedia("(prefers-reduced-motion:reduce)");
const number = n => String(n).padStart(2,"0");
let page, step;

// Only locally authored labels go into SVG markup. Narrow screens use a
// second arrangement with the same nodes, branches and reading order.
const symbolPaths = {
  pages:"M6 4H2v26h21v-4M8 2h15l6 6v16H8zM22 2v7h7M13 13h11m-11 5h8",
  api:"M2 4h28v24H2zM2 10h28M6 7h1m3 0h1m1 8-4 4 4 4m8-8 4 4-4 4m-3-9-2 10",
  worker:"M4 3h24v11H4zM4 18h24v11H4zM9 8h1m-1 15h1M16 8h7m-7 15h7",
  bucket:"M3 7q0-5 13-5t13 5-13 5T3 7Zm0 0 4 19q9 6 18 0l4-19M14 17h4v5h-4z",
  queue:"M2 9l14-6 14 6-14 6zM2 16l14 6 14-6M2 23l14 6 14-6",
  db:"M4 7C4 0 28 0 28 7S4 14 4 7V25C4 32 28 32 28 25V7M4 16c0 7 24 7 24 0",
  thread:"M3 3h26v21H14l-8 6v-6H3zM9 10h14M9 16h10",
  console:"M2 4h28v21H2zM12 29h8M8 11l4 4-4 4m8 0h6",
  check:"M4 16l8 8L28 7",
  stop:"M6 6l20 20M26 6 6 26",
  lock:"M5 13h22v16H5zM9 13V9a7 7 0 0 1 14 0v4M16 19v4",
  clock:"M16 2a14 14 0 1 0 .01 0M16 8v9l6 3",
  folder:"M2 6h11l4 4h13v17H2zM2 14h28"
};
function icon(id,x,y,size=32,color="blue") {
  return `<path class="symbol ${color}" transform="translate(${x-size/2} ${y-size/2}) scale(${size/32})" d="${symbolPaths[id]}"/>`;
}
function text(x,y,value,style="") {
  return `<text x="${x}" y="${y}" class="${style}">${value}</text>`;
}
function rect(x,y,w,h,style="frame",radius=9) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" class="${style}"/>`;
}
const group = (style,content) => `<g class="${style}">${content}</g>`;
const reveal = (active,content) => active ? group("arrive",content) : content;
const rule = d => `<path class="rule" d="${d}"/>`;
function wire(d,color="blue",active=true) {
  return `<path pathLength="1" d="${d}" marker-end="url(#tip-${color})" class="wire ${color} ${active?"trace":""}"/>`;
}
const mark = (d,color="blue") => `<path class="symbol mark ${color}" pathLength="1" d="${d}" style="stroke-width:3"/>`;
function box(x,y,w,h,title,note,color="",symbol="") {
  const m=mobile.matches;
  const top=y-h/2;
  return group(color,rect(x-w/2,top,w,h,color?"focus":"frame")+
    (symbol?icon(symbol,x,top+h*.26,m?23:32,color||"blue"):"")+
    text(x,y+(symbol? h*.14 : note?-3:6),title,"title")+
    (note?text(x,y+(symbol?h*.35:m?16:23),note,"small "+(color||"quiet")):""));
}

function cloud(s,m) {
  if(s===4)return flow(m,[["S3","Object finalized","bucket"],["API crash","Before commit","stop"],["No receipt","Job missing","queue"]],["Verify","Gap"],"Reconcile the upload session",1,"stop");
  if(s===5)return flow(m,[["Upload session","Verify checksum","bucket"],["PostgreSQL","Manifest + outbox","db"],["Receipt","Same key, same revision","check"]],["Commit","Reply"],"Durable intent · pages pending",1,"good");
  if(s===6)return flow(m,[["Outbox","Unsent revision","db"],["Relay","Retry publish","worker"],["Redis","Job reference","queue"]],["Read","Send"],"Duplicate delivery is possible",2);
  if(s>=7)return dispatch(m,s===8);
  const paths = m ?
    ["M98 59H143","M144 85H99","M188 100V121H54V147","M101 257H118V194H169","M232 222V242"] :
    ["M166 108H301","M306 145H167","M392 174V210","M624 214V177","M717 122H882V208"];
  const active = [0,0,1,2,3];
  let out = m ?
    rect(127,9,182,224,"boundary")+text(218,28,"EC2 / Compose","small blue") :
    rect(265,24,481,171,"boundary")+text(505,52,"AWS EC2 / Docker Compose","blue");
  if (m) {
    out+=icon("pages",54,34,26)+text(54,65,"Lawyer","title")+text(54,110,"Received","blue small")+
      box(190,68,88,60,"API","",s===0?"blue":"")+
      box(232,191,118,60,"Celery","Page work",s===2?"blue":"")+
      box(54,179,94,56,"S3","Originals",s===1?"blue":"")+
      box(54,258,94,56,"Redis","Queue",s===2?"blue":"")+
      box(232,270,137,50,"PostgreSQL","Results",s===3?"good":"")+
      text(218,146,"Background work","small quiet");
  } else {
    out+=icon("pages",95,87,50)+text(95,143,"Lawyer","title")+text(95,171,"Case files","quiet")+
      box(392,122,170,102,"API","Web request",s===0?"blue":"","api")+
      box(624,122,178,102,"Celery","Page workers",s===2?"blue":"","worker")+
      text(218,95,"Upload","small blue")+text(218,166,"Received","small blue")+
      icon("clock",58,246,29)+text(151,252,"Receipt","title blue")+
      icon("clock",58,284,29,"good")+text(155,290,"Page work","title good");
    for(const [x,id,name,note,on] of [[392,"bucket","S3","Original files",1],[624,"queue","Redis","Queued work",2],[882,"db","PostgreSQL","Structured results",3]]){
      const color=s===on?(s===3?"good":"blue"):"";
      out+=group(color,rect(x-102,215,204,80,color?"focus":"frame")+icon(id,x-72,255,35,color||"blue")+
        text(x+20,251,name,"title")+text(x+20,276,note,"small "+(color||"quiet")));
    }
    out+=text(815,108,"Save result","small quiet");
  }
  paths.forEach((path,i)=>out+=group(i===1?"response":"",wire(path, i===1?"blue":i===4?"good":active[i]===s?"blue":"quiet",active[i]===s)));
  const marks = m?["M23 115h62","M21 201h65","M188 215h85","M192 291h82"]:
    ["M181 173q34-4 74 0","M361 285h104","M567 166h114","M832 284h139"];
  return out+mark(marks[s],s===3?"good":"blue");
}

// A connected three-stop path folds vertically on small screens.
function flow(m,nodes,links,foot,active=0,tone="blue") {
  let out="";
  nodes.forEach(([name,note,symbol],i)=>{
    const x=m?160:155+345*i, y=m?38+97*i:146;
    const color=i===active?tone:"";
    const node=m?
      group(color,rect(24,y-28,272,56,color?"focus":"frame")+icon(symbol,53,y,24,color||"blue")+
        text(175,y-3,name,"title")+text(175,y+16,note,"small "+(color||"quiet"))) :
      box(x,y,232,148,name,note,color,symbol);
    out+=reveal(i===active,node);
    if (i<2) {
      const engaged=active===i+1;
      out+=wire(m?`M98 ${y+29}v35`:`M${x+118} 146h102`,engaged?tone:"quiet",engaged)+
        text(m?192:x+172,m?y+54:130,links[i],"small "+(engaged?tone:"quiet"));
    }
  });
  return out+reveal(true,text(m?160:500,m?289:281,foot,tone+(m?"":" title")));
}

// The manifest stays put as the scheduler admits references into a finite window.
function dispatch(m,fair) {
  const x=m?160:500, a=m?77:266, b=2*x-a;
  let out=box(a,42,m?132:250,56,"Case A","Large manifest","blue")+
    box(b,42,m?132:250,56,"Case B",fair?"Eligible":"Waiting",fair?"good":"");
  const dx=m?49:117;
  for(const side of [-1,1]){
    const dest=x+side*dx, source=side===1&&fair?b:a, color=source===b?"good":"blue";
    out+=wire(`M${source} 71V88H${dest}V113`,color)+
      reveal(true,box(dest,141,m?88:180,46,source===b?"B · p1":side===1?"A · p2":"A · p1","",color))+
      wire(`M${dest} 166V196`,color)+
      box(dest,223,m?92:187,44,"Worker","",color);
  }
  out+=rect(x-dx-(m?53:102),105,2*dx+(m?106:204),68,"window");
  return out+reveal(true,text(x,284,fair?"Downstream full → pause refill":"Bounded window · page IDs only",fair?"stop":"blue"));
}

// A fluid example. Horizontal position is elapsed time, height is outstanding pages.
function backlog(m,drain) {
  const left=m?38:157, right=m?282:843, mid=(left+right)/2;
  let out=text(mid,30,drain?"Model stage · drain":"Model stage · burst","title")+
    rule(`M${left} 58V212H${right}`)+
    text(left,237,"0","small quiet")+text(mid,237,"10 min","small quiet")+
    text(right,237,"20 min","small quiet")+
    text(mid,65,"200 pages","title stop")+
    wire(`M${left} 211L${mid} 84`,"stop",!drain);
  if(drain)out+=wire(`M${mid} 84L${right} 211`,"good");
  return out+reveal(true,text(mid,282,drain?"40 out − 20 in = 20 pages/min":"60 in − 40 out = 20 pages/min",drain?"good":"stop"));
}

function bottleneck(m) {
  const start=m?73:260, unit=m?1.95:6.4;
  let out=text(m?160:500,35,"Capacity · pages/min","title");
  ["OCR","Model","DB"].forEach((label,i)=>{
    const y=68+60*i, n=[80,40,90][i];
    out+=text(m?36:177,y+22,label)+rect(start,y,n*unit,30,i===1?"constraint":"baseline",4)+
      reveal(true,text(start+n*unit+(m?21:41),y+22,n,i===1?"title stop":"title"));
  });
  return out+mark(`M${start+unit*40} 57V235`,"stop")+
    reveal(true,text(m?160:500,277,"Token ceiling · 40 pages/min","title stop"));
}

function recovery(s,m) {
  if(s===5)return flow(m,[["API","Receipt latency","api"],["OCR pool","CPU + raster memory","worker"],["Model pool","Shared quota","queue"]],["Admit","Text"],"More processes can exhaust RAM",1,"stop");
  if(s===6)return flow(m,[["Model call","No DB connection","clock"],["Write pool","Bound connections","db"],["API reserve","Receipts stay live","api"]],["Result","Protect"],"Release the connection on commit",1,"good");
  if(s===7)return flow(m,[["One page","1 request · 1,000 tokens","pages"],["Shared limits","60 RPM · 40,000 TPM","clock"],["Model","40 pages/min","worker"]],["Budget","Lower cap"],"min(60, 40,000 ÷ 1,000) = 40",2,"stop");
  if(s===8)return bottleneck(m);
  if(s===9)return backlog(m,false);
  if(s<2) {
    let out=text(m?160:500,m?30:40,"Same job · same input revision","blue")+
      rect(m?11:130,m?50:66,m?298:740,m?157:159,"frame")+
      rule(m?"M11 89H309M11 128H309M11 167H309M93 50V207M191 50V207":
        "M130 106H870M130 146H870M130 186H870M345 66V225M610 66V225");
    const cols=m?[52,142,250]:[237,477,740];
    ["Page","Result","State"].forEach((v,i)=>out+=text(cols[i],m?75:92,v,"label quiet"));
    ["A","B","C"].forEach((v,i)=>{
      const y=m?114+39*i:133+40*i;
      const open=i===1&&!s;
      const color=i===1?(open?"stop":"good"):"";
      const row=text(cols[0],y,v)+text(cols[1],y,open?"—":v)+text(cols[2],y,open?"Pending":"Done");
      out+=reveal(i===1,group(color,row));
    });
    return out+wire(m?"M310 147h6v79H4v-79h6":"M875 166h64v95H66v-95h57",s?"good":"stop")+
      reveal(true,text(m?160:500,m?268:298,s?"Lost ACK · one saved result":"Resume B · no saved result",s?"title good":"title stop"));
  }
  if (s===2) {
    const x=m?82:308, gap=m?156:384, w=m?122:214;
    let out=text(m?160:500,40,"Two sources for review","title");
    for(let i=0;i<2;i++){
      const a=x+i*gap;
      out+=reveal(i,rect(a-w/2,67,w,152,"frame",3)+text(a,99,i?"Scan D":"Scan B","blue")+
        [0,1,2,3].map(j=>rule(`M${a-w*.34} ${121+j*17}h${w*(j===2?.48:.68)}`)).join(""));
    }
    return out+mark(`M${x+gap-28} 195q23-43 33 0t-15 0t37-4`,"stop")+
      text(m?160:500,266,"Keep both · inspect the extra mark","stop");
  }
  if (s===3) return flow(m,[["Page workers","More requests","worker"],["Provider quota","429 · rate limit","stop"],["Retry later","Same limit","clock"]],["Requests","Wait"],"Job age ↑   ·   Completion rate ↓",1,"stop");
  let out="";
  for(const i of [0,1]){
    const y=m?52+i*85:91+i*134;
    out+=text(m?54:139,y+6,i?"Harder":"Routine","title")+
      wire(m?`M99 ${y}h41`:`M218 ${y}h131`)+
      box(m?220:465,y,m?145:220,m?52:78,i?"GPT-4":"GPT-3.5","","blue")+
      wire(m?`M${i?220:293} ${y+(i?26:0)}${i?"v44":"h16V186H265v21"}`:`M578 ${y}H710V${i?189:127}h44`,"good");
  }
  return out+reveal(true,box(m?160:865,m?242:158,m?233:208,m?63:116,"Case tokens","Both routes","good"));
}

function incident(s,m) {
  if(s===0)return backlog(m,true);
  if(s===1)return rows(m,"Inspect progress · each stage",[
    ["Count pages","Eligible / running / delayed / done"],
    ["Oldest eligible age","Now − earliest ready time"],
    ["p95 queue wait","Ready → start for recent attempts"],
    ["Progress","Completions/min · retries/min"]
  ]);
  if(s===5)return flow(m,[["Manifest","Page B required","folder"],["Results","B missing","stop"],["Hold draft","Reconcile B","lock"]],["Compare","Gap"],"Queue empty ≠ case complete",1,"stop");
  const names=[
    ["Incident thread","Run ID · stage · age","thread"],
    ["Restricted console","Retry pending jobs","console"],
    ["Job service","Current revision","db"]
  ];
  if(s===3)names[2][1]="Recheck at execution";
  if(s===4)names[0][1]="Link to receipt";
  const foot=s===2?"Read-only chat · no case data":s===3?"Stale revision? Reject the retry.":"Run ID · completion record";
  let out=flow(m,names,["Inspect","Redrive"],foot,s===2?1:2,s===3?"stop":s===4?"good":"blue");
  if(s===4)out+=wire(m?"M298 232H310V38H300":"M845 70V26H155V68","good");
  return out;
}
function review(s,m) {
  const x=m?160:500;
  const cols=m?[48,150,263]:[261,496,739];
  const y=m?44:40;
  let out=text(x,y,"“Recorded by B”","title")+
    mark(m?"M96 51q47-3 95 0":"M416 48q61-5 130 0","good")+
    rect(m?9:147,73,m?302:706,94,"frame",5)+
    rule(m?"M9 114H311M86 73V167M215 73V167":"M147 114H853M375 73V167M615 73V167");
  ["Name","Role","Model score"].forEach((name,i)=>out+=text(cols[i],100,name,"small quiet"));
  out+=text(cols[0],146,"B","title")+text(cols[2],146,"High")+
    reveal(s<=1,text(cols[1],146,s?"Recorded":"Gave",s?"title good":"title stop"));
  if(s<2) return out+mark(`M${cols[1]} 168v35m-17 0h34`,"stop")+
    icon("lock",x,229,24,"stop")+text(x,270,"Draft locked · awaiting approval","stop");
  return out+wire(`M${cols[1]} 169v33`,"good",s===2)+
    text(x,227,s===3?"Scan replaced · export locked":"Lawyer approved",s===3?"stop":"good")+
    reveal(true,text(x,271,s===2?"“B recorded the statement.”":"Check roles and invented facts",s===2?"title":"title stop"))+
    (s===3?mark(m?"M38 281h244":"M318 283h364","stop"):"");
}

// Parallel rows show independent criteria. The highlighted row is never
// combined into an aggregate rubric score.
function rows(m,heading,entries,accent="blue") {
  const center=m?160:500;
  let out=text(center,m?26:39,heading,"title "+accent);
  const stride=(m?252:250)/entries.length;
  entries.forEach(([label,value],i)=>{
    const y=(m?40:54)+stride*i;
    out+=rule(m?`M16 ${y}H304`:`M70 ${y}H930`)+
      text(m?160:247,y+(m?stride*.39:stride/2+6),label,m?"":"title")+
      reveal(true,text(m?160:670,y+(m?stride*.8:stride/2+6),value,m?"small "+accent:accent));
  });
  return out;
}
function evaluate(s,m) {
  switch(s){
    case 0: {
      const sets=[["Development","Tune"],["Calibration","Check the judge"],["Regression","Known failures"],["Sealed test","Decide release"]];
      let out=icon("folder",m?59:500,m?116:50,m?54:49)+text(m?59:500,m?167:102,"Whole cases","title");
      sets.forEach(([name,detail],i)=>{
        const x=m?229:140+240*i, y=m?42+72*i:235;
        out+=wire(m?`M89 130H117V${y}H144`:`M500 114V145H${x}V178`)+
          reveal(true,box(x,y,m?158:210,m?56:102,name,detail,i===3?"blue":""));
      });
      return out;
    }
    case 1:return flow(m,[["Manifest","Marked facts and passages","pages"],["Held-out revision","Same question and files","folder"],["Paired drafts","Baseline and candidate","pages"]],["Freeze","Run both"],"Flag ambiguity before seeing drafts",1);
    case 2:return flow(m,[["Results","Counts + schema","pages"],["Source IDs","Match the revision","db"],["Quoted span","Exact text at locator","check"]],["Validate","Verify"],"Only score outputs that pass",2,"good");
    case 3:return rows(m,"Independent scores · 0–2",[
      ["Grounding and citation","Unsupported claim → veto"],
      ["Coverage and abstention","Required facts · unresolved roles"],
      ["Review burden","Local edit or full rewrite?"]
    ]);
    case 4:return flow(m,[
      ["Code","Reject invalid references","db"],
      ["LLM judge","Flag unsupported claims","pages"],
      ["Lawyer","A / tie / B · veto either","check"]
    ],["Shuffled pair","Triage"],"Lawyers decide before seeing flags",2);
    case 5:return rows(m,"Where did the evidence break?",[
      ["OCR loss","On the scan, absent from text"],
      ["Retrieval miss","In text, outside the top five"],
      ["Context packing drop","In the top five, cut from input"],
      ["Unsupported writing","Evidence intact, claim goes beyond it"]
    ]);
    case 6:return rows(m,"Paired results by slice",[
      ["Safety","Unsupported material claims"],
      ["False abstention","Refusals on answerable cases"],
      ["Review effort","Median review minutes"],
      ["Receipt → reviewable draft","95th percentile"],
      ["Cost per completed case","Include retries"]
    ]);
    case 7:return claimRecord(m);
    case 8:return comparison(m,"Critical errors · 20 held-out cases",
      ["Lawyer label","LLM flag","LLM clear"],[
        ["Critical", "3", "1 missed"],
        ["Noncritical", "2 false alarms", "14"]
      ],"Sensitivity 3/4 · disagreement 3/20","stop");
    case 9:return auditSample(m);
  }
}

function claimRecord(m) {
  const x=m?160:500;
  const fields=[
    ["Claim","“B gave the statement.”"],
    ["Quote","“B” · page 4, line 8"],
    ["Verdict","Insufficient evidence"],
    ["Expected","Abstain on who spoke"],
    ["Severity","Critical · high confidence"]
  ];
  let out=text(x,m?26:34,"LLM record · draft A · revision 3","title")+
    rect(m?8:124,m?43:51,m?304:752,194);
  fields.forEach(([field,value],i)=>{
    const y=(m?43:51)+i*39;
    if(i)out+=rule(m?`M8 ${y}H312`:`M124 ${y}H876`);
    out+=text(m?59:285,y+25,field,"small quiet")+
      reveal(true,text(m?202:601,y+25,value,(m?"small ":"")+(i===2?"stop":"")));
  });
  return out+reveal(true,text(x,m?272:288,"Locator valid · send to a lawyer","title stop"));
}

// Keep the row label next to both values on small screens.
function comparison(m,heading,columns,data,foot,tone) {
  const x=m?160:500, xs=m?[59,166,264]:[213,525,797];
  let out=text(x,m?26:34,heading,"title");
  columns.forEach((v,j)=>out+=text(xs[j],m?66:81,v,"small quiet"));
  const top=m?81:96, stride=(m?156:148)/data.length;
  data.forEach((row,i)=>{
    const y=top+i*stride;
    out+=rule(m?`M9 ${y}H311`:`M75 ${y}H925`);
    row.forEach((v,j)=>{
      // In the calibration matrix only the off-diagonal counts are errors.
      const highlight=tone==="stop" ? j>0 && j!==i+1 : j===2;
      out+=reveal(j>0,text(xs[j],y+stride/2+6,v,(m?"small ":"title ")+(highlight?tone:"")));
    });
  });
  return out+reveal(true,group(tone,rect(m?9:151,m?244:255,m?302:698,44,"focus")+
    text(x,m?271:284,foot,m?"":"title")));
}

function auditSample(m) {
  const x=m?160:500, dx=m?77:220;
  let out=text(x,m?26:34,"Replay the routing rule · 20 cases","title");
  for(const side of [-1,1]){
    const a=x+side*dx, risk=side<0;
    out+=box(a,m?82:96,m?143:348,m?62:76,risk?"6 mandatory":"14 stable",risk?"5 flags + 1 flip":"Sample 4","blue")+
      wire(`M${a} ${m?114:136}v16H${x+side*54}v22`);
  }
  return out+reveal(true,box(x,m?190:209,m?290:550,m?68:62,"10 of 20 routed to lawyers","Simulated load · all 20 labeled","blue"))+
    reveal(true,text(x,m?256:272,"1 false negative in the sample","title stop")+
      text(x,m?280:299,"Both orders missed the role error","small stop"));
}

// Hold capacity fixed and show which lines survive into each prompt.
function packing(m) {
  const x=m?160:500, gap=m?76:237;
  const w=m?140:337;
  let out=text(x,m?25:35,"Search found all three lines","title");
  const lines=["Recorded by","B","Other account"];
  const from = i=>x+(i-1)*(m?101:252);
  const top=m?61:83;
  lines.forEach((v,i)=>out+=text(from(i),top,v,m?"small":""));
  for (const i of [0,1]) {
    const a=x+(i?gap:-gap), tone=i?"stop":"good";
    const y=m?155:166;
    // B appears in both requests. The other slot goes to a different line.
    const copy = (n,row) => {
      const dest=y+26+row*39;
      const delay=(i*2+row)*.23;
      return `<g class="excerpt" style="--dx:${from(n)-a}px;--dy:${top-dest}px;--delay:${delay}s">
        ${text(a,dest,lines[n],n===1?"":tone)}</g>`;
    };
    out+=text(a,y-12,i?"Candidate":"Baseline","title")+
      rect(a-w/2,y,w,78,"frame",5)+rule(`M${a-w/2} ${y+39}h${w}`)+
      copy(i,0)+copy(i+1,1)+
      group("verdict",text(a,y+109,i?"Heading cut":"Heading kept",tone)+
        (i?mark(`M${a-47} ${y+118}h94`,"stop"):""));
  }
  return out;
}

// The packer is the only change. The second line of the source is the
// same B that appears on its own in the failed candidate's prompt.
function repairedPair(m) {
  const x=m?160:500;
  let out=text(x,m?26:34,"Revision 3 · page 4 · lines 7–8","title")+
    text(x,m?55:70,"“Recorded by” / “B”","good");
  for(const side of [-1,1]){
    const fixed=side>0, a=x+side*(m?77:230), tone=fixed?"good":"stop";
    const w=m?144:362, y=m?107:123;
    out+=text(a,y-13,fixed?"Fixed packer":"Failed packer","title")+
      group(tone,rect(a-w/2,y,w,72,"focus",5)+rule(`M${a-w/2} ${y+36}h${w}`)+
        text(a,y+24,fixed?"Recorded by":"B")+text(a,y+59,fixed?"B":"Other account"))+
      wire(`M${a} ${y+74}v25`,tone)+
      reveal(true,text(a,y+121,fixed?"B recorded it.":"B gave it.","title "+tone));
  }
  return out+reveal(true,text(x,m?274:293,"Speaker unknown · abstain on who spoke","small blue"));
}

function veto(s,m) {
  if(s===4)return repairedPair(m);
  if(s===5)return comparison(m,"12 cases · lawyer-verified answers",
    ["Slice","Failed","Fixed"],[
      ["Long files","3/4","4/4"],
      ["Noisy scans","2/4","3/4"],
      ["Conflicts","4/4 abstain","4/4 abstain"]
    ],"Supported roles rise from 5/8 to 7/8","good");
  if(s===6)return comparison(m,"12 cases · total effort and spend",
    ["Measure","Failed","Fixed"],[
      ["Lawyer time","108 min","96 min"],
      ["Model cost","$12.00","$12.60"],
      ["Per case","$1.00","$1.05"]
    ],"Retries and both judge orders included","blue");
  if(s===1)return packing(m);
  if(s===3){
    const x=m?160:500;
    let out=text(x,36,"Median lawyer review time","title");
    for(const i of [0,1]){
      const y=(m?68:71)+i*62;
      const length=(m?12:40)*(i?8:12);
      const start=m?99:303;
      out+=text(m?52:207,y+22,i?"Candidate":"Baseline",m?"small":"")+
        rect(start,y,length,30,i?"candidate":"baseline",3)+
        text(start+length+(m?34:56),y+22,i?"8 min":"12 min","title");
    }
    return out+reveal(true,box(x,m?237:254,m?289:550,m?84:94,"Block release","1 new critical error in 40 cases","stop"));
  }
  const x=m?160:500;
  let out=text(x,35,"One case · one required passage","title");
  const xs=m?[46,140,253]:[312,592,871];
  const widths=m?[72,72,111]:[178,178,178];
  ["Top 5","Prompt","Draft"].forEach((name,i)=>out+=text(xs[i],m?67:81,name,"label quiet"));
  for(const i of [0,1]){
    const y=m?116+i*89:130+i*82;
    out+=text(m?x:98,m?y-23:y+6,i?"Candidate":"Baseline",m?"small":"title");
    const items=["1/1",s?(i?"Cut":"Kept"):"—",s?(i?"Gave":"Recorded"):"—"];
    items.forEach((v,j)=>{
      const color=v==="—"?"":i&&j?"stop":"good";
      const w=widths[j];
      if(j) {
        const d=`M${xs[j-1]+widths[j-1]/2+1} ${y}H${xs[j]-w/2-5}`;
        out+=wire(d,color||"quiet",j===s&&i===1);
      }
      const field=group(color,rect(xs[j]-w/2,y-(m?18:27),w,m?36:54,color?"focus":"frame",6)+text(xs[j],y+6,v,"title"));
      out+=reveal(j===s&&(!s||i===1),field);
    });
  }
  const result=s?"Grounding 0 · release veto":"Recall@5 · 1/1 for both";
  return out+reveal(true,text(x,m?267:295,result,s?"title stop":"title good"))+
    (s?mark(m?"M104 230h72":"M502 246h180","stop"):"");
}
function rollout(s,m) {
  const x=m?160:500;
  const dx=m?77:242;
  const y=m?47:65;
  let out=box(x-dx,y,m?140:300,m?55:78,"Current","Deployed")+
    box(x+dx,y,m?140:300,m?55:78,"Shadow","No client exports",s===0?"blue":"");
  for(const side of [-1,1]){
    out+=wire(m?`M${x+side*dx} 76V88H${x+side*40}v18`:
      `M${x+side*dx} 105V124H${x+side*82}v14`,"blue",s<=1);
  }
  out+=reveal(s===1,box(x,m?137:177,m?230:380,m?54:68,"Reviewer","Gaps and disagreements",s===1?"blue":""));
  for(const i of [0,1]){
    const side=i?1:-1;
    const on=s===i+2;
    const color=on?(i?"good":"stop"):"";
    const a=x+side*dx;
    out+=wire(m?`M${x+side*42} 166v23H${a}v34`:
      `M${x+side*104} 213v33H${a}v10`,color||"quiet",on)+
      text(m?a+side*28:a+side*42,m?210:239,i?"Pass":"Fail",color||"quiet")+
      reveal(on,box(a,m?258:287,m?146:375,m?56:54,i?"Start small":"Keep current",
        i?(m?"Age + effort":"Queue age + review effort"):(m?"Replay revision":"Replay the same revision"),color));
  }
  return out;
}

const menu=$("#menu"), list=$("#scenes"), diagram=$("#drawing");
const hash = (i,j=0) => "#"+scenes[i].id+(j?"/"+(j+1):"");
list.innerHTML=scenes.map((scene,i)=>`<a href="${hash(i)}"><b>${number(i+1)}</b>${scene.topic}</a>`).join("")+
  '<button id="restart" aria-keyshortcuts="Shift+R">Restart this scene</button>';
function paint(motion) {
  const scene=scenes[page];
  diagram.setAttribute("viewBox",mobile.matches?"0 0 320 300":"0 0 1000 320");
  diagram.classList.toggle("motion",motion&&!reduced.matches);
  diagram.innerHTML=`<title id="diagram-title">${scene.steps[step][0]}</title>
    <defs>${["stop","quiet","good","blue"].map(color=>`<marker id="tip-${color}" class="${color}" orient="auto" markerUnits="userSpaceOnUse" viewBox="0 0 10 10" markerWidth="10" markerHeight="10" refX="9" refY="5">
    <path d="M0 0L10 5 0 10 2 5Z" fill="currentColor"/></marker>`).join("")}</defs>`+
    scene.draw(step,mobile.matches);
  const description=document.createElementNS(diagram.namespaceURI,"desc");
  description.id="diagram-labels";
  description.textContent=[...diagram.querySelectorAll("text")].map(label=>label.textContent).join(". ");
  diagram.append(description);
  diagram.querySelectorAll(".arrive").forEach((node,index)=>{
    node.style.setProperty("--delay",Math.min(index,6)*.09+"s");
  });
}
function render(i,j,motion=false) {
  const changed=page!==i;
  page=i;
  step=j;
  const scene=scenes[i], total=scene.steps.length;
  const [title,detail,status,sources]=scene.steps[j];
  $("#topic").innerHTML=`${number(i+1)} / ${number(scenes.length)} <i></i> ${scene.topic}<span>${status||scene.status}</span>`;
  $("h1").textContent=scene.title;
  $("#annotation").textContent=title;
  $("#detail").textContent=detail;
  $("#sources").innerHTML=(sources||scene.sources).map(key=>
    `<a href="archive-article.html#${key}">${citations[key]}</a>`).join("");
  const progress=$("#progress");
  if(changed){
    progress.replaceChildren();
    scene.steps.forEach(([name],k)=>{
      const button=document.createElement("button");
      button.title=`Step ${k+1} · ${name}`;
      button.setAttribute("aria-label",button.title);
      button.onclick=()=>go(page,k);
      progress.append(button);
    });
  }
  [...progress.children].forEach((b,k)=>{
    b.classList.toggle("past",k<j);
    if(k===j) b.setAttribute("aria-current","step");
    else b.removeAttribute("aria-current");
  });
  [...list.children].forEach((link,k)=>{
    if(i===k) link.setAttribute("aria-current","page");
    else link.removeAttribute("aria-current");
  });
  $("#prev").disabled=!i&&!j;
  const end=j===total-1;
  $("#next span").textContent=end?(i===scenes.length-1?"Restart":"Next scene"):"Next";
  $("#counter").textContent=`Step ${j+1}/${total}`;
  $("#announce").textContent=`${scene.topic}. ${status||scene.status}. Step ${j+1} of ${total}. ${title}. ${detail}`;
  paint(motion);
}
function go(i,j=0) {
  if(i<0||i>=scenes.length)return;
  if(page!==i||step!==j)history.pushState(null,"",hash(i,j));
  render(i,j,true);
  window.scrollTo(0,0);
}
function restore(){
  const [id,ordinal]=location.hash.slice(1).split("/");
  const i=scenes.findIndex(scene=>scene.id===id);
  const j=Number(ordinal)-1;
  render(Math.max(i,0),Number.isInteger(j)&&j>=0&&j<scenes[i]?.steps.length?j:0);
}
function move(delta) {
  const j=step+delta;
  if(j<0) {
    if(page) go(page-1,scenes[page-1].steps.length-1);
  } else if(j>=scenes[page].steps.length) go(page+1);
  else go(page,j);
}
function toggle(open) {
  menu.setAttribute("aria-expanded",open);
  list.hidden=!open;
}
menu.onclick=()=>toggle(list.hidden);
$("#restart").onclick=()=>{toggle(false);menu.focus();go(page)};
list.onclick=e=>{
  const a=e.target.closest("a");
  if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  toggle(false);
  menu.focus();
  go([...list.children].indexOf(a));
};
for(const event of ["click","focusin"])document.addEventListener(event,e=>{
  if(!menu.contains(e.target)&&!list.contains(e.target))toggle(false);
});
$("#prev").onclick=()=>move(-1);
$("#next").onclick=()=>{
  if(page===scenes.length-1&&step===scenes[page].steps.length-1)go(0);
  else move(1);
};
$("#replay").onclick=()=>paint(true);
$("#full").hidden=!document.fullscreenEnabled;
$("#full").onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
document.addEventListener("fullscreenchange",()=>$("#full").setAttribute("aria-pressed",!!document.fullscreenElement));
document.addEventListener("keydown",e=>{
  if(e.metaKey||e.altKey||e.ctrlKey)return;
  if(e.key==="Escape"&&!list.hidden){toggle(false);menu.focus();return}
  if(!list.hidden)return;
  if(["ArrowRight","PageDown"].includes(e.key))move(1);
  else if(["ArrowLeft","PageUp"].includes(e.key))move(-1);
  else if(e.key==="Home")go(0);
  else if(e.key==="End")go(scenes.length-1,scenes.at(-1).steps.length-1);
  else if(/^[1-7]$/.test(e.key))go(Number(e.key)-1);
  else if(e.key.toLowerCase()==="r")e.shiftKey?go(page):paint(true);
  else return;
  e.preventDefault();
});
let start;
$("main").addEventListener("touchstart",e=>start=e.touches.length===1?e.touches[0]:null,{passive:true});
$("main").addEventListener("touchcancel",()=>start=null);
$("main").addEventListener("touchend",e=>{
  if(!start)return;
  const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
  start=null;
  if(Math.abs(dx)>50&&Math.abs(dx)>1.6*Math.abs(dy))move(dx<0?1:-1);
});
history.scrollRestoration="manual";
window.addEventListener("hashchange",()=>{toggle(false);restore();window.scrollTo(0,0)});
mobile.addEventListener("change",()=>paint(false));
reduced.addEventListener("change",()=>paint(false));
restore();
})();
