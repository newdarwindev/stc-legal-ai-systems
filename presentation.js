(() => {
"use strict";

const citations = {
  workload: "Case workload", cloud: "Cloud architecture", "cloud-title": "Fig. 01 · State",
  "retry-title": "Fig. 02 · Retry", "quota-title": "Fig. 03 · Quota",
  chatops: "ChatOps", "ops-title": "Fig. 04 · Incident",
  evaluation: "Evaluation", "review-title": "Fig. 05 · Approval",
  "context-title": "Fig. 06 · Context", "audit-title": "Fig. 07 · Audit",
  "eval-rubric": "Evaluation rubric", rollout: "Release plan"
};

// The step controls change the state of one drawing at a time. Each state
// carries its own provenance, including the switches within recovery.
const scenes = [
  {
    id:"cloud", topic:"Cloud architecture", title:"Two clocks for one case",
    status:"Reported components · Reconstructed flow", sources:["cloud","cloud-title"],
    draw:cloud, steps:[
      ["Confirm receipt", "By the end of 2023, 6–15 lawyers used STC daily. A case could exceed 10,000 pages. Lawyers needed to know their files had arrived while the pages were still processing.", null, ["workload","cloud-title"]],
      ["Keep the originals", "S3 held the files. The API and Celery workers ran on EC2 with Docker Compose. Replacing an application process and recovering the original files were separate problems."],
      ["Process pages independently", "Redis carried work to Celery. One submission could create hundreds of page jobs. Several hours per 100 pages was tolerable, not a measured latency or service guarantee."],
      ["Read the results", "PostgreSQL held structured results. Lawyers could use finished work while other pages were pending. An empty queue alone couldn’t say which pages were ready."]
    ]
  },
  {
    id:"recovery", topic:"Recovery and capacity", title:"What should a retry repeat?",
    status:"Reconstructed recovery", sources:["cloud","retry-title"],
    draw:recovery, steps:[
      ["Stop before commit", "I’d save the job identity before replying. If the worker stopped before saving page B, B would still be pending. A new worker could resume B without repeating A or C."],
      ["Stop after commit", "I’d save B’s result and completion together. If the worker stopped before acknowledging delivery, a retry would find the committed result and skip a second write."],
      ["Check the source", "The same job on the same input revision can reuse its result. A second scan with an extra mark has its own source. Keep both scans for the reviewer.", "Reconstructed retry · Illustrative scans"],
      ["Identify the limit", "If the oldest eligible job gets older, completions fall and the provider returns 429, more workers just add requests. Wait before retrying. The provider still sets the limit.", "Reported limits · Proposed response", ["cloud","quota-title"]],
      ["Count both routes", "In 2023, routine tasks went to GPT-3.5 and harder ones to GPT-4. Tracking tokens by case made spend visible. It couldn’t show whether a cheaper draft took longer to fix.", "Reported 2023 routing", ["cloud","quota-title"]]
    ]
  },
  {
    id:"chatops", topic:"ChatOps", title:"Who can retry a job?",
    status:"Proposed ChatOps", sources:["chatops","ops-title"], draw:incident, steps:[
      ["Open one incident thread", "On a sustained stall, post the opaque run ID, stalled stage, oldest job age and console link. Keep chat read-only. Exclude names, documents, prompts and drafts."],
      ["Diagnose the slowdown", "After a worker rollout, jobs might be waiting, running under a rate limit, or finishing without a usable result. An operator needs to tell those states apart before acting."],
      ["Limit the action", "Rehearse a stopped worker and a failed deployment. Limit retries to authorized operators and pending jobs on the same revision. Allow disabling this action separately."],
      ["Read the job again", "The job service rechecks permission and current state at execution. Reject the request if the job finished or the input revision changed."],
      ["Return a receipt", "Link the outcome to the thread. “Requested” doesn’t prove completion. Follow the same run ID through the alert, job record and release evidence."]
    ]
  },
  {
    id:"review", topic:"Lawyer review", title:"Who approves a fact?",
    status:"Reported workflow · Illustrative field", sources:["evaluation","review-title"],
    draw:review, steps:[
      ["Check the verb", "The model gives the field a high score. The source says B recorded the statement. The extracted role says B gave it."],
      ["Correct the role", "The lawyer changes the role from “Gave” to “Recorded” against the source. The corrected fact still needs approval."],
      ["Approve the fact", "The lawyer approves the corrected field. Generation can now use it. In this example the draft preserves the approved verb."],
      ["Verify the output", "STC still assigned people the wrong roles and invented facts. An approved input couldn’t guarantee faithful writing. How much work did the lawyer have left to do?"]
    ]
  },
  {
    id:"evaluation", topic:"Evaluation design", title:"How should we score a draft?",
    status:"Proposed evaluation", sources:["eval-rubric","audit-title"], draw:evaluate, steps:[
      ["Split by whole case", "Produce a reviewable draft from one case revision. Keep all its pages together. Include clean and noisy scans, long cases, conflicting sources and cases that require abstention."],
      ["Define the evidence first", "Before seeing either answer, a reviewer marks required facts, supporting passages and ambiguities, and defines a material error. Give both versions the same inputs."],
      ["Run deterministic checks", "Check each output before scoring it. In the short regression suite, also fail known examples of duplicate output, stale exports or unsupported claims."],
      ["Score each dimension from 0 to 2", "A material claim that lacks support or contradicts its source scores zero for grounding and vetoes release. Log review minutes separately."],
      ["Calibrate the reviewers", "Hide version labels. A lawyer chooses the more usable draft or a tie. Resolve material disagreements in double scoring. A model grader can’t override a human veto."],
      ["Trace the evidence", "Recall@k is the share of required passages in the top k. Measure the fraction of hits kept in the prompt, then check each claim against what the writer received.", null, ["eval-rubric","context-title"]],
      ["Compare outcomes by case", "Report the share of cases with unsupported material claims and the false abstention rate. Show paired counts by slice, including slow and difficult cases."]
    ]
  },
  {
    id:"veto", topic:"Paired comparison", title:"Is faster review enough?",
    status:"Synthetic example · 40 paired cases", sources:["eval-rubric","context-title"],
    draw:veto, steps:[
      ["Trace one case", "Both versions find the one required passage in the top five. Recall@5 is 1/1 for this case in both versions. That tells us nothing yet about the other cases."],
      ["Find the first loss", "Both prompts have room for two lines here. The baseline keeps “Recorded by” with B. The candidate keeps the conflicting note instead and loses the heading."],
      ["Score the claim", "The candidate makes the material claim anyway. Without the required support it earns zero for grounding. Fix context packing first, then replay the same input."],
      ["Block the candidate", "Across 40 hypothetical cases, median review falls from 12 to 8 minutes. One new critical error vetoes release. Even a clean rerun would leave production risk.",null,["eval-rubric"]]
    ]
  },
  {
    id:"rollout", topic:"Release decision", title:"What would earn a rollout?",
    status:"Proposed rollout", sources:["rollout","eval-rubric"], draw:rollout, steps:[
      ["Run in shadow after a fix", "After fixing packing and rerunning the comparison, pair shadow results with current outputs. Keep candidate exports away from clients. Inspect the same difficult slices."],
      ["Review the disagreements", "A reviewer sees both outputs and their evidence. Record which cases were compared and who approved the decision. Apply the same gate to a model, prompt or worker image."],
      ["If it fails, keep the current version", "Hold back the candidate and replay the failing inputs from the same source revision. The reviewer can then check where the evidence disappeared."],
      ["If it passes, start small", "Watch queue behavior and review effort together. Can the operator tell what happened without reading a pile of logs? Can the lawyer tell what changed without rereading the case?"]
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

function recovery(s,m) {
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
      reveal(true,text(m?160:500,m?268:298,s?"Retry skips B · one saved result":"Resume B · no saved result",s?"title good":"title stop"));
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
  const names=[
    ["Incident thread","Opaque run ID","thread"],["Restricted console","Operator","console"],["Job service","Current job state","db"]
  ];
  if(!s) names[0][1]="Run ID · stage · job age";
  if(s===1) names[1][1]="Inspect progress";
  if(s===2) names[1][1]="Retry pending jobs";
  if(s>=3) names[2][1]=s===3?"Recheck at execution":"Record outcome";
  if(s===4) names[0][1]="Link to receipt";
  const foot=["Read only · one thread per incident","Waiting, throttled or missing a result?","Pending jobs · same revision only","Stale request? Reject the retry.","Run ID · completion record"][s];
  let out=flow(m,names,["Open link",s>=2?"Request":"Check"],foot,[0,1,1,2,2][s],s===3?"stop":s===4?"good":"blue");
  if (s===4) out+=wire(m?"M298 232H310V38H300":"M845 70V26H155V68","good");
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
    text(x,227,"Lawyer approved","good")+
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
      const sets=[["Development","Tune"],["Sealed test","Decide release"],["Regression","Known failures"]];
      let out=icon("folder",m?65:500,m?116:50,m?54:49)+text(m?65:500,m?167:102,"Whole cases","title");
      sets.forEach(([name,detail],i)=>{
        const x=m?229:185+315*i, y=m?54+94*i:235;
        out+=wire(m?`M95 130H117V${y}H144`:`M500 114V145H${x}V178`)+
          reveal(true,box(x,y,m?158:255,m?65:102,name,detail,i===1?"blue":""));
      });
      return out;
    }
    case 1:return flow(m,[["Reviewer","Mark facts and passages","pages"],["Held-out revision","Same inputs","folder"],["Paired drafts","Current and candidate","pages"]],["Define task","Run both"],"Flag ambiguity before seeing drafts",1);
    case 2:return flow(m,[["Output","Schema and required fields","pages"],["Source IDs","Valid references","db"],["Case revision","All sources belong","check"]],["Validate","Verify"],"Only score outputs that pass",2,"good");
    case 3: {
      // Stack dimensions on phones to keep every score readable.
      const rubric=[
        ["Grounding and citation","Citations support all material claims","Supported, locator needs repair","Material claim lacks support"],
        ["Coverage and abstention","Required facts in, unresolved flagged","Nonmaterial omission","Material miss or unjustified answer"],
        ["Review burden","Normal review","Local edit or citation repair","Substantial reread or rewrite"]
      ];
      let out="";
      if(!m) ["Score 2","Score 1","Score 0"].forEach((label,i)=>out+=text(326+268*i,40,label,"title "+["good","blue","stop"][i]));
      rubric.forEach(([name,...scores],i)=>{
        if(m){
          const y=i*99;
          out+=text(160,y+19,name,"title")+rule(`M12 ${y+97}H308`);
          scores.forEach((v,j)=>out+=reveal(true,text(160,y+42+j*21,(2-j)+" · "+v,"small "+["good","blue","stop"][j])));
        } else {
          const y=53+85*i;
          out+=rule(`M10 ${y}H990`);
          const [first,second]=name.split(" and ");
          out+=text(97,y+(second?37:49),first)+ (second?text(97,y+60,"and "+second):"");
          scores.forEach((v,j)=>{
            const x=326+268*j;
            const split=v.length>26?v.lastIndexOf(" ",23):-1;
            const color=["good","blue","stop"][j];
            const phrase=split<0?text(x,y+49,v,color):
              text(x,y+37,v.slice(0,split),color)+text(x,y+60,v.slice(split+1),color);
            out+=reveal(true,phrase);
          });
        }
      });
      return out+mark(m?"M36 90h248":"M750 124H968","stop");
    }
    case 4:return rows(m,"Blind legal review",[
      ["Shuffled pair","Draft A  /  Tie  /  Draft B"],
      ["Two reviewers score a sample","Adjudicate material disagreements"],
      ["Test model grader on held-out labels","Check human agreement before triage"]
    ]);
    case 5:return flow(m,[["Retrieval","Required passages in top k","pages"],["Context packing","Found evidence kept","folder"],["Grounding","Claims follow from sources","check"]],["Pack","Write"],"Missing, cut or contradicted?",1);
    case 6:return rows(m,"Paired results by slice",[
      ["Safety","Cases with unsupported material claims"],
      ["False abstention","Refusals on answerable cases"],
      ["Review effort","Median review minutes"],
      ["Time to reviewable draft","95th percentile"],
      ["Cost per completed case","Include retries"]
    ]);
  }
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

function veto(s,m) {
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
  const xs=m?[60,160,260]:[312,592,871];
  ["Top 5","Prompt","Draft"].forEach((name,i)=>out+=text(xs[i],m?67:81,name,"label quiet"));
  for(const i of [0,1]){
    const y=m?116+i*89:130+i*82;
    out+=text(m?x:98,m?y-23:y+6,i?"Candidate":"Baseline",m?"small":"title");
    const items=["1/1",s?(i?"Cut":"Kept"):"—",s&&i?"Claim":"—"];
    items.forEach((v,j)=>{
      const color=v==="—"?"":i&&j?"stop":"good";
      const w=m?78:178;
      if(j) {
        const d=`M${xs[j-1]+w/2+1} ${y}H${xs[j]-w/2-5}`;
        out+=wire(d,color||"quiet",j===s&&i===1);
      }
      const field=group(color,rect(xs[j]-w/2,y-(m?18:27),w,m?36:54,color?"focus":"frame",6)+text(xs[j],y+6,v,"title"));
      out+=reveal(j===s&&(!s||i===1),field);
    });
  }
  const result=s?"Grounding 0 · release veto":"Recall@5 · 1/1 for both";
  return out+reveal(true,text(x,m?267:295,result,s?"title stop":"title good"))+
    (s?mark(m?"M122 230h76":"M502 246h180","stop"):"");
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
  out+=reveal(s===1,box(x,m?137:177,m?230:380,m?54:68,"Reviewer","Evidence and disagreements",s===1?"blue":""));
  for(const i of [0,1]){
    const side=i?1:-1;
    const on=s===i+2;
    const color=on?(i?"good":"stop"):"";
    const a=x+side*dx;
    out+=wire(m?`M${x+side*42} 166v23H${a}v34`:
      `M${x+side*104} 213v33H${a}v10`,color||"quiet",on)+
      text(m?a+side*28:a+side*42,m?210:239,i?"Pass":"Fail",color||"quiet")+
      reveal(on,box(a,m?258:287,m?146:375,m?56:54,i?"Start small":"Keep current",
        i?(m?"Queue + review":"Watch queue and review effort"):(m?"Replay revision":"Replay the same revision"),color));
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
    `<a href="retrospective.html#${key}">${citations[key]}</a>`).join("");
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
