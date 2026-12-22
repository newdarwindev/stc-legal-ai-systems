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

  // The stepped regional boundary includes S3. The dashed boundary is the VPC.
  cue(2,"two-zones",[215,182],[482,172]);
  line("M150 98H1238Q1248 98 1248 108V194Q1248 204 1238 204H1098Q1088 204 1088 214V281Q1088 291 1078 291H150Q140 291 140 281V108Q140 98 150 98Z",
    "#839cb0",1.6,"#f1f6fa");
  box(150,126,927,155,"#8096b0","#fbfdff",9,1.5).setAttribute("stroke-dasharray","6 5");
  left(154,118,"Reference design",17,blue,740);
  left(323,118,"AWS · one region",16,ink,675);
  left(499,118,"VPC · AZ A + AZ B",16,ink,675);
  left(690,118,"Private EC2 and data · scoped IAM + SGs",16,slate,600);
  node(12,148,103,"Client","HTTPS",blue,"#eef3ff");
  route("https","M115 177H162m-7 -5 7 5-7 5",blue);
  node(163,148,123,"Public ALB","AZ A + B",blue,"#e6edff");
  node(319,148,129,"EC2 · API","Private · A + B");
  route("targets","M286 177H318m-7 -5 7 5-7 5",blue,150);
  mark(333,198,100);

  cue(3,"private-pools",[857,188],[1050,187],[586,190]);
  box(488,148,218,58,teal,"#e7f8f2");
  label(597,172,"RDS PostgreSQL",18,teal,700);
  label(543,193,"Multi-AZ",15,slate);
  box(488,217,218,24,teal,"#effaf7",6);
  left(498,234,"Redis · Celery hints",14,teal,690);
  box(488,247,218,27,purple,"#f7f1ff",6);
  left(498,265,"Milvus 2.2.0",14,purple,720);
  left(593,265,"Private vectors",13,slate,600);
  route("ann","M769 261H707m7 -5-7 5 7 5",purple,270);
  route("index","M842 206V213H741V252H707m7 -4-7 4 7 4",purple,160).setAttribute("stroke-dasharray","3 3");
  node(769,148,153,"EC2 · Celery","A + B · async",teal,"#effaf7");
  node(769,216,153,"EC2 · Query","A + B · sync",blue,"#eaf0ff");
  mark(785,198,121);
  mark(785,266,121);
  box(951,148,112,58,teal,"#eefaf6");
  label(1007,171,"S3 gateway",16,teal,700);
  label(1007,193,"endpoint",15,slate);
  box(1104,126,131,66,teal,"#e9f9f3");
  label(1169,153,"Regional S3",17,teal,720);
  route("bucket","M1063 166H1103m-7 -5 7 5-7 5");
  route("get","M922 165H950m-7 -5 7 5-7 5");
  box(951,216,112,58,purple,"#f5effd");
  label(1007,239,"Public NAT",17,purple,700);
  label(1007,261,"One per AZ",15,slate);
  node(1104,216,144,"Model API","External · TLS",purple,"#f7f1ff");
  route("egress","M1063 245H1103m-7 -5 7 5-7 5",purple);
  route("extract","M922 190H936V233H950m-7 -5 7 5-7 5",purple,170);
  route("draft","M922 256H950m-7 -5 7 5-7 5",purple,320);
  // The API and workers share one writer. Database access stays private.
  route("writer","M448 177H487m-7 -5 7 5-7 5");
  route("worker","M769 165H707m7 -5-7 5 7 5");
  route("sync","M383 206V271H472V211H754V245H768m-7 -5 7 5-7 5",blue);
  route("read","M769 226H762V193H707m7 -5-7 5 7 5",blue);

  cue(4,"ownership",[310,200],[1045,151]);
  label(1169,178,"File versions",15,slate,630);
  // Keep the ownership labels in a separate part of the drawing.
  left(163,229,"Postgres owns progress",16,teal,710);
  left(163,250,"Redis hints can vanish",15,slate);
  mark(163,234,183);
  route("hint","M706 228H728V218Q741 211 728 204V200Q741 193 728 186V179H768m-7 -5 7 5-7 5",teal);
  cue(5,"promotion",[251,213],[612,182]);
  left(163,272,"AZ loss → promote standby",15,orange,700);
  mark(163,276,199);
  label(640,193,"1 writer",15,teal,710);
  mark(605,198,70);

  cue(6,"regional-drill",[215,245]);
  label(65,229,"Region loss",16,orange,720);
  label(65,251,"Restore drill",15,slate);
  label(65,273,"Time + loss",15,slate);
  mark(22,234,87);

  // Four columns trace the same page. Leave a margin for the active underline.
  function panel(x,title,color) {
    box(x,301,300,227,rule,"#fff",9,1.4);
    left(x+14,325,title,18,color,720);
    line(`M${x+14} 335h272`,rule,1.3);
  }
  cue(7,"pin-version",[215,346],[1045,129],[622,95]);
  route("signed-put","M63 148V83H414 M846 83H1169V125m-5 -7 5 7 5-7");
  label(630,89,"Signed PUT · corrected manual directly to S3",17,teal,680);
  route("head","M383 148V136H1007V147m-5 -6 5 6 5-6",teal,300);
  panel(12,"03   Intake  /  Page 8",teal);
  left(26,356,"HEAD → pin key + S3 version",16,ink,670);
  mark(26,361,221);
  cue(8,"receipt",[215,376],[521,175]);
  left(26,380,"Reserve + job + outbox → 202",16,teal,670);
  mark(26,385,235);
  cue(9,"late-ack",[215,407],[770,177]);
  label(426,243,"Relay",15,teal,700);
  route("outbox","M488 194H460V231H466Q472 220 478 231H487m-7 -5 7 5-7 5");
  left(26,404,"Lease → extract → commit → ACK",16,ink,640);
  left(26,425,"Crash early? Replay may cost extra",15,orange,630);
  mark(26,409,253);
  cue(10,"backpressure",[215,481]);
  line("M26 436h272",rule,1.3);
  left(26,455,"1M × 10 × 2 = 20M passages",16,ink,670);
  left(26,475,"Pages/min",15,slate,610);
  left(110,475,"OCR 80",15,ink,660);
  left(177,475,"Model 40",15,orange,720);
  left(258,475,"DB 90",15,ink,660);
  left(26,496,"60 in − 40 out = +20 pages/min",16,ink,650);
  left(26,517,"600 free ÷ 20/min = 30 min",16,orange,700);
  mark(26,521,210);

  cue(11,"publish",[474,350],[777,183]);
  panel(324,"04   Evidence  /  Live mode",blue);
  left(338,356,"Searchable v2 → publish → pin",16,blue,680);
  mark(338,361,233);
  cue(12,"trace",[474,403]);
  left(338,381,"spaCy 3.4.4 · keep the heading",16,ink,660);
  left(338,403,"L8   Live",16,blue,710);
  left(444,403,"On the first click",16,ink,630);
  left(338,425,"D8   Demo",16,slate,670);
  left(444,425,"At launch",16,slate,580);
  mark(444,408,125);
  cue(13,"diagnose",[474,456],[595,262]);
  line("M338 436h272",rule,1.3);
  left(338,455,"RDS FTS + Milvus 2.2.0",16,blue,660);
  left(338,475,"Tenant filter → IVF → merge k",15,slate,610);
  mark(338,460,245);
  cue(14,"verify",[474,501]);
  left(338,496,"Recheck access + ID + quote",16,ink,650);
  left(338,517,"v1 · launch    /    v2 · first click",16,blue,700);
  mark(338,521,228);

  cue(15,"latency",[786,365]);
  panel(636,"05   Budgets  /  Per question",purple);
  left(650,356,"ms · Auth 150 · Search 450 · Wait 250",15,slate,620);
  left(650,377,"Model 2,500   Cite + return 250",16,ink,650);
  left(650,398,"3,600 + 400 slack   /   p95 ≤ 4 s",16,purple,720);
  mark(650,403,242);
  cue(16,"token-cap",[786,435]);
  left(650,425,"Conflict only · time + slot required",15,slate,650);
  left(650,446,"1,200 + 600 = 1,800 / 2,000 tokens",16,purple,710);
  mark(650,451,260);
  cue(17,"load",[786,491],[985,240]);
  left(650,475,"10 q/s × 1.2 = 12 calls/s",16,ink,660);
  left(650,496,"× 2 s mean → 24 busy / 32 slots",16,purple,710);
  left(650,517,"All spend ÷ supported answers",15,slate,650);
  mark(650,501,242);

  cue(18,"pairs",[1045,365]);
  panel(948,"06   Evaluation  /  Synthetic",orange);
  left(962,356,"100 pairs · A draft / B may check",16,ink,660);
  left(962,377,"Clean 40 · noisy 20 · conflicts 20",15,slate,620);
  left(962,398,"Unanswerable 20 · same snapshots",15,slate,620);
  mark(962,361,239);
  cue(19,"rubric",[1045,420]);
  left(962,422,"IDs + quotes → human review",16,ink,680);
  mark(962,427,226);
  cue(20,"hold",[1045,482]);
  line("M962 433h272",rule,1.3);
  left(962,453,"Supported    74/80 → 78/80",16,teal,710);
  left(962,474,"Tokens/q    1,200 → 1,320 mean",15,slate,620);
  left(962,495,"p95 overall   3.2 → 3.8 s",16,ink,650);
  left(962,517,"Conflict p95   3.4 → 4.3 s · Hold B",16,orange,720);
  mark(962,521,239);
  return groups;
}
