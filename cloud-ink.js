// Coordinates never change. The inventory, network, and decision notes each
// have their own space so an exported prefix also works without the controls.
function createCloudInk() {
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

  // Inventory only. No connecting lines, region, network or inferred products.
  cue(1,"reported",[215,42],[650,42],[1045,42]);
  box(12,7,1236,59,"#d7c4a0","#fffaee",10,1.4);
  left(26,32,"Reported",19,"#775119",720);
  left(26,52,"Layout unverified",15,slate);
  function icon(x,d) {
    line(d,"#8b662e",1.9).setAttribute("transform",`translate(${x} 23)`);
  }
  icon(178,"M1 2H28V12H1Z M1 16H28V26H1Z M6 7h3 M6 21h3 M16 7h7 M16 21h7");
  left(219,32,"EC2 + Docker Compose",17,ink,680);
  left(219,52,"API and Celery",15,slate);
  icon(446,"M2 6C2 -1 27 -1 27 6S2 13 2 6L5 24Q14 29 24 24L27 6");
  left(486,43,"S3",18,ink,680);
  icon(558,"M0 7L15 1 30 7 15 13Z M0 14L15 20 30 14 M0 21L15 27 30 21");
  left(600,43,"Redis",17,ink,680);
  icon(696,"M2 6C2 -1 27 -1 27 6S2 13 2 6V22C2 29 27 29 27 22V6M2 14C2 21 27 21 27 14");
  left(737,43,"PostgreSQL",17,ink,680);
  icon(886,"M8 6L0 14 8 22M21 6L29 14 21 22M18 2L11 26");
  left(927,43,"Model API",17,ink,680);
  icon(1040,"M23 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M20 20L28 28M8 10H18M8 14H14");
  left(1078,43,"Semantic retrieval",17,ink,680);

  // Teal routes move originals and job state. Blue is synchronous serving.
  // The stepped region boundary places S3 inside AWS and the provider outside.
  cue(2,"region-vpc",[203,219],[608,175],[1061,254]);
  line("M164 103H1236Q1248 103 1248 115V219Q1248 231 1236 231H1101Q1089 231 1089 243V376Q1089 388 1077 388H164Q152 388 152 376V115Q152 103 164 103Z",
    "#839cb0",1.6,"#f1f6fa");
  box(164,137,913,240,"#8096b0","#fbfdff",9,1.5).setAttribute("stroke-dasharray","6 5");
  left(167,126,"Reference design",17,blue,740);
  left(335,126,"AWS · 1 region",16,ink,675);
  left(494,126,"VPC · AZ A + AZ B",16,ink,675);
  left(690,126,"Public edge   /   Private compute and data",16,slate,600);
  mark(494,131,143);
  node(12,148,114,"Client","HTTPS",blue,"#eef3ff");
  route("https","M126 177H139V225H177m-8 -5 8 5-8 5",blue);
  box(178,185,121,81,blue,"#e6edff");
  label(238,209,"Public ALB",18,blue,730);
  label(238,232,"AZ A + B",16,ink,640);
  label(238,253,"Health checks",15,slate);
  box(990,262,75,72,purple,"#f5effd");
  label(1027,283,"Public",15,purple,620);
  label(1027,304,"NAT GW",16,purple,710);
  label(1027,324,"A + B",15,slate);
  route("egress","M1065 302H1106m-8 -5 8 5-8 5",purple);
  left(1108,262,"External · HTTPS",15,purple,670);
  box(1107,272,141,61,purple,"#f7f1ff");
  label(1177,297,"Model API",18,purple,710);
  label(1177,319,"Public endpoint",15,slate);

  cue(3,"api-replicas",[347,230],[648,143]);
  node(326,175,133,"EC2 · API A","Private · AZ A",blue);
  node(326,258,133,"EC2 · API B","Private · AZ B",blue);
  route("target-a","M299 225H312V204H325m-7 -5 7 5-7 5",blue);
  route("target-b","M312 225V287H325m-7 -5 7 5-7 5",blue,150);
  mark(337,226,110);
  mark(337,309,110);
  left(178,161,"VPC",16,slate,710);
  left(228,161,"Scoped IAM + SGs",15,slate,600);

  cue(4,"pinned-object",[1062,137],[627,117],[199,129]);
  // The upload uses the public S3 API. Private HEAD and GET use the endpoint.
  route("signed-put","M69 148V85H414 M848 85H1177V136m-5 -8 5 8 5-8");
  label(631,91,"Signed PUT · file bytes directly from client to S3",17,teal,680);
  box(1107,137,141,79,teal,"#e9f9f3");
  label(1177,160,"Regional S3",18,teal,730);
  label(1177,182,"Versioned files",15,slate);
  label(1177,203,"Key + version ID",15,ink,650);
  mark(1117,209,121);
  box(990,146,75,67,teal,"#eefaf6");
  label(1027,166,"S3",16,teal,700);
  label(1027,185,"Gateway",15,teal,670);
  label(1027,204,"endpoint",15,slate);
  route("verify","M392 175V155H542 M812 155H989m-8 -5 8 5-8 5",teal,330);
  label(677,161,"HEAD · verify that exact version",15,teal,660);
  route("bucket","M1065 176H1106m-8 -5 8 5-8 5",teal,550);

  cue(5,"postgres-outbox",[620,223],[355,259]);
  box(507,175,244,82,teal,"#e7f8f2");
  label(629,193,"RDS PostgreSQL",18,teal,720);
  label(629,211,"Version · job · stage · outbox",15,ink,620);
  mark(521,215,216);
  route("finalize","M459 204H506m-8 -5 8 5-8 5");
  route("finalize-b","M459 286H482V204");
  label(392,251,"202 · job ID",15,teal,680);

  cue(6,"celery-hints",[845,245],[622,271],[1061,234]);
  node(507,279,244,"Managed Redis","Celery transport · job IDs",teal,"#effaf7");
  route("dispatch","M629 257V278m-5 -7 5 7 5-7");
  label(567,273,"EC2 relay",15,teal,660);
  label(687,273,"Async",15,teal,660);
  route("job-id","M751 308H772V227H807m-8 -5 8 5-8 5",teal,200);
  box(808,175,159,78,teal,"#effaf7");
  label(887,197,"EC2 · Celery",18,teal,720);
  label(887,218,"A + B · bounded",15,slate);
  label(887,239,"GET → OCR → call",15,ink,640);
  mark(826,245,122);
  route("lease","M808 191H752m8 -5-8 5 8 5",teal,380);
  route("get-version","M967 192H989m-6 -4 6 4-6 4",teal,520);
  route("extract","M967 229H1027V261m-5 -7 5 7 5-7",purple,690);

  cue(7,"commit-before-ack",[858,275],[624,239]);
  route("stage-result","M808 209H752m8 -5-8 5 8 5",teal);
  label(887,272,"Commit → ACK",16,teal,700);
  mark(819,277,136);
  label(629,230,"Leases · results · spans",15,ink,620);

  cue(8,"multi-az",[279,284],[628,234]);
  label(239,294,"AZ loss",17,orange,720);
  label(239,316,"Client retries",15,slate);
  label(239,337,"Test remaining",15,slate);
  label(239,356,"capacity",15,slate);
  mark(196,300,86);
  // A single writer with a synchronous failover standby.
  label(629,250,"Multi-AZ · 1 writer + standby",15,teal,680);
  mark(518,254,222);

  cue(9,"recovery-signals",[196,292],[638,257]);
  left(14,243,"Watch",18,orange,720);
  mark(14,249,58);
  ["Outbox age","Lease expiry","DB waits","HTTP 429s"].forEach((s,i)=>left(14,271+24*i,s,16,slate));
  left(14,376,"Cap retries",16,orange,660);

  cue(10,"passage-budget",[210,459]);
  box(12,399,403,129,rule,"#fff",10,1.4);
  left(25,422,"Illustrative",17,teal,730);
  left(171,422,"1M × 10 × 2 = 20M passages",15,ink,680);
  mark(171,428,211);

  cue(11,"backlog-growth",[210,462]);
  left(25,448,"Pages/min",15,slate,620);
  left(133,448,"OCR 80",16,ink,650);
  left(221,448,"Provider 40",16,orange,720);
  left(339,448,"DB 90",16,ink,650);
  mark(219,454,99);
  left(25,476,"60 in − 40 out = +20/min",16,ink,670);
  left(244,476,"40k TPM ÷ 1k/page",15,orange,620);
  left(25,499,"600 free ÷ 20/min ≈ 30 min from empty",16,slate,590);

  cue(12,"quota-before-hosts",[212,461],[1070,264]);
  left(25,520,"Buy quota or trim tokens",16,teal,700);
  left(262,520,"Retest quality",16,teal,650);
  mark(25,525,215);

  cue(13,"private-query",[891,300],[627,317],[627,464],[333,309]);
  node(808,283,159,"EC2 · Query","A + B · bounded",blue,"#eaf0ff");
  route("question","M392 316V360H468 M751 360H887V342m-5 7 5-7 5 7",blue);
  label(609,366,"Sync · question ↔ cited answer",16,blue,680);
  label(1177,358,"Query + excerpts",15,purple,650);
  label(1177,379,"Draft + span IDs",15,slate);
  // Jump the dispatch line without joining it.
  route("published-spans","M808 306H791V245H780Q772 232 764 245H752m8 -5-8 5 8 5",blue,220);
  mark(824,334,125);
  route("prompt","M967 310H989m-6 -4 6 4-6 4",purple,470);
  box(428,399,404,129,rule,"#fff",10,1.4);
  left(441,422,"Private retrieval",17,blue,730);
  left(598,422,"Access + revision first",16,ink,660);
  left(441,445,"Rank filtered text → verify page and span",16,slate,590);
  mark(597,428,190);

  cue(14,"conditional-check",[628,463]);
  left(441,471,"Conflict only",16,blue,710);
  left(550,471,"1,200 + 600 = 1,800 / 2,000 tokens",15,slate,620);
  mark(440,477,99);

  cue(15,"query-pool",[627,465],[887,321]);
  left(441,497,"10 q/s × 1.2 = 12 calls/s  ·  2 s mean",16,ink,640);
  left(441,519,"Mean 24 in flight / 32 slots",16,blue,720);
  left(718,519,"p95 goal 4 s",15,blue,690);
  mark(442,524,245);

  cue(16,"guardrails",[1055,458]);
  box(845,399,403,129,rule,"#fff",10,1.4);
  left(858,422,"Release gates",17,purple,730);
  left(1004,422,"Lag · errors · cost · p95",16,ink,650);
  left(858,445,"Veto lost jobs or unsupported claims",16,orange,650);
  mark(858,451,305);

  cue(17,"paired-snapshots",[1051,462]);
  left(858,471,"Paired snapshots",16,purple,710);
  left(1018,471,"Quote check + rubric",16,slate,610);
  left(858,494,"By slice · support, refusals, latency, cost",16,slate,590);
  mark(858,477,145);

  cue(18,"controlled-release",[1051,464],[623,239]);
  left(858,519,"Shadow → expand",16,purple,710);
  left(1032,519,"Breach → roll back",16,orange,710);
  mark(1031,524,159);
  return groups;
}
