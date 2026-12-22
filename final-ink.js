// Coordinates never change. The inventory, network, and decision notes each
// have their own space so an exported prefix also works without the controls.
function createFinalInk() {
  const ink="#193541", slate="#405d6c", blue="#244baa", teal="#006e63",
    purple="#6b459e", orange="#a5421f", rule="#b7cbd6";
  const groups=[];
  let group;
  function add(type,attrs) {
    const n=document.createElementNS("http://www.w3.org/2000/svg",type);
    for(const [k,v] of Object.entries(attrs)) n.setAttribute(k,v);
    group?.append(n);
    return n;
  }
  function cue(n,key,...views) {
    if (groups.length+1!==n) throw Error(key);
    group=null;
    group=add("g",{"data-cue":n,"data-mark":key,"data-views":JSON.stringify(views),
      "stroke-linecap":"round","stroke-linejoin":"round","font-family":"-apple-system,BlinkMacSystemFont,Arial,sans-serif"});
    groups.push(group);
  }
  function label(x,y,text,size=16,color=ink,weight=550,anchor="middle") {
    add("text",{x,y,fill:color,"font-size":size,"font-weight":weight,"text-anchor":anchor}).textContent=text;
  }
  const left=(x,y,text,size,color,weight)=>label(x,y,text,size,color,weight,"start");
  const box=(x,y,w,h,stroke,fill="#fff",r=9,width=1.8)=>
    add("rect",{x,y,width:w,height:h,stroke,fill,rx:r,"stroke-width":width});
  function line(d,stroke,width=2,fill="none") {
    return add("path",{d,stroke,"stroke-width":width,fill});
  }
  function route(name,d,color=teal,delay=0) {
    const path=line(d,color,2.5);
    path.dataset.route=name;
    path.dataset.delay=delay;
    return path;
  }
  // A short underline identifies the current decision without covering a label.
  function mark(x,y,width) {
    const p=line(`M${x} ${y} h${width}`,"#e39c29",3.5);
    p.setAttribute("class","highlight");
    p.setAttribute("opacity",0);
  }
  function node(x,y,w,title,sub,color=blue,fill="#fff") {
    box(x,y,w,58,color,fill);
    label(x+w/2,y+24,title,18,color,700);
    label(x+w/2,y+45,sub,15,slate);
  }

  // The question stays above the write path. Shaded nodes hold durable data.
  cue(1,"question",[157,44],[493,44],[782,44],[1092,44]);
  node(12,14,171,"q8 · Live mode","When does it start?");
  node(214,14,178,"Authorize","t1 / d4 / v2 / g2",blue,"#eef3ff");
  box(428,8,185,32,blue,"#eef3ff");
  box(428,47,185,32,purple,"#f5effd");
  label(520,30,"RDS · lexical",17,blue,700);
  label(520,69,"Milvus · vector",17,purple,700);
  node(651,14,175,"Fuse top 10","Pack 5 + headings");
  node(858,14,169,"Draft + verify","Check access again");
  node(1059,14,189,"p8 · L8 · Live","On the first click",teal,"#e7f8f2");
  route("ask","M183 43H213l-7 -5m7 5-7 5",blue);
  route("lexical","M392 43H410V24H427l-7 -5m7 5-7 5 M613 24H632V43H650l-7 -5m7 5-7 5",blue,100);
  route("vector","M410 43V63H427l-7 -5m7 5-7 5 M613 63H632V43",purple,200);
  route("answer","M826 43H857l-7 -5m7 5-7 5 M1027 43H1058l-7 -5m7 5-7 5",teal,300);

  cue(2,"version",[163,143],[470,143]);
  box(12,93,1236,193,rule,"#f3f8fb",10,1.4);
  left(26,115,"Ingestion   /   AWS region · A + B   /   private EC2 pools · scoped IAM and security groups",16,teal,700);
  node(25,126,272,"Public ALB → private API","Auth · sign PUT · HEAD s2",teal);
  node(336,126,272,"Versioned S3 · m4 @ s2","Direct PUT · workers via endpoint",teal,"#e7f8f2");
  route("pin","M297 155H335l-7 -5m7 5-7 5");
  cue(3,"reservation",[783,155]);
  node(647,126,272,"RDS · reserve → commit","v2 · j17 · receipt · outbox → 202",teal,"#e7f8f2");
  route("commit","M608 155H646l-7 -5m7 5-7 5");
  cue(4,"lease",[1094,155]);
  node(958,126,276,"Relay → Redis → Celery","Lease · extract · commit · ACK",teal);
  route("dispatch","M919 155H957l-7 -5m7 5-7 5");
  cue(5,"promotion",[1090,108],[780,152]);
  left(949,115,"Lose A → promote B → reclaim j17",16,orange,700);
  mark(949,119,263);

  cue(6,"throughput",[1094,240]);
  node(958,213,276,"OCR 80 → model 40 → DB 90","60 in · +20 pages/min · 30 min full",orange,"#fff7ec");
  route("quota","M1096 184V212l-5 -7m5 7 5-7",orange);
  cue(7,"heading",[783,241]);
  node(647,213,272,"PaddleOCR → spaCy 3.4.4","Live · L8   /   Demo · D8",teal);
  route("split","M958 242H920l7 -5m-7 5 7 5");
  cue(8,"build",[472,242]);
  node(336,213,272,"Private Milvus 2.2.0 · index","g2 · MiniLM 384-D · segments → S3",purple,"#f5effd");
  route("build","M647 242H609l7 -5m-7 5 7 5",purple);
  cue(9,"publish",[161,242],[300,42]);
  node(25,213,272,"Probe both → switch in RDS","v1 / g1 → v2 / g2   ·   else hold",teal,"#e7f8f2");
  route("switch","M336 242H298l7 -5m-7 5 7 5");
  route("pin-read","M25 242H6V85H303V73l-5 6m5 -6 5 6");

  function panel(x,title,color) {
    box(x,301,300,227,rule,"#fff",9,1.4);
    left(x+14,325,title,18,color,720);
    line(`M${x+14} 335h272`,rule,1.3);
  }
  cue(10,"scope",[162,356],[300,42]);
  panel(12,"q8   /   EC2 orchestrator",blue);
  left(26,357,"ACL 7 → pin v2 / g2 → bucket 03",16,blue,680);
  mark(26,362,245);
  cue(11,"terms",[162,386],[520,24]);
  left(26,385,"FTS     timer ✓    countdown ×",16,ink,650);
  mark(26,390,229);
  cue(12,"neighbors",[162,413],[520,63]);
  left(26,413,"IVF      D8 .91    L8 .88  →  exact?",16,purple,680);
  mark(26,418,250);
  cue(13,"fuse",[162,453],[738,44]);
  left(26,442,"Fuse ranks → top 10 → pack 5",16,ink,660);
  left(26,463,"L8 at 6   ×    Boost heading → 1",16,orange,660);
  mark(26,468,240);
  cue(14,"citation",[162,500],[1140,43]);
  line("M26 476h272",rule,1.3);
  left(26,497,"Zonal NAT → external model API",16,ink,650);
  left(26,518,"Verify L8 + Live → cite v2 / p8",16,teal,700);
  mark(26,522,236);

  cue(15,"skew",[474,376],[474,427]);
  panel(324,"Milvus   /   query replicas",purple);
  left(338,356,"Bucket 03 · 190 ms > 150 ms",16,orange,680);
  for (const [y,name,pct] of [[379,"Bytes",12],[401,"QPS",55]]) {
    left(338,y,name,15,slate);
    line(`M398 ${y-5}h160`,rule,9);
    line(`M398 ${y-5}h${1.6*pct}`,purple,9);
    left(570,y,pct+"%",15,purple,700);
  }
  left(338,426,"Split for size · replicate for QPS",16,ink,660);
  mark(338,431,242);
  cue(16,"loss",[474,484]);
  line("M338 441h272",rule,1.3);
  left(338,461,"Partial top-k → retry or abstain",16,orange,670);
  left(338,482,"10 q/s × 1.2 calls × 2 s = 24 busy",16,ink,640);
  left(338,505,"Lose A → 16 of 32 slots left",16,orange,700);
  mark(338,510,215);

  cue(17,"tail",[786,371]);
  panel(636,"Tail   /   per question",blue);
  left(650,356,"ms   Auth 150 · Find 450 · Wait 250",15,ink,650);
  left(650,378,"Model 2,500 · Cite 250 · Slack 400",15,ink,650);
  left(650,402,"p95 ≤ 4 s in every slice",17,blue,700);
  mark(650,407,192);
  cue(18,"ledger",[786,464]);
  line("M650 420h272",rule,1.3);
  left(650,444,"Draft 1,200  +  compare 600",16,ink,680);
  box(650,456,270,12,"none","#dae2e6",0);
  box(650,456,162,12,"none",teal,0);
  box(812,456,81,12,"none",purple,0);
  left(650,490,"1,800 / 2,000 · retries count",16,purple,700);
  left(650,514,"All spend ÷ supported answers",16,slate);
  mark(650,495,224);
  cue(19,"judgments",[1098,377]);
  panel(948,"Release   /   synthetic pairs",orange);
  left(962,357,"EN + UK · each recall@10 ≥ 95%",16,blue,680);
  left(962,380,"Rank → pack → exact quote",16,ink,650);
  left(962,403,"Blind humans decide support",16,ink,650);
  mark(962,408,236);
  cue(20,"hold",[1098,460],[1098,506]);
  line("M962 420h272",rule,1.3);
  left(962,442,"Supported   74 → 78 of 80",16,teal,710);
  left(962,465,"Overall p95    3.2 → 3.8 s",16,ink,650);
  left(962,488,"Conflict p95   3.4 → 4.3 s",16,orange,720);
  left(962,515,"Hold B   /   keep A + v2",18,orange,720);
  mark(962,521,211);
  return groups;
}
