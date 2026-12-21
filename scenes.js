"use strict";

// Three inspection windows per beat. Each names a region in the SVG and
// the corresponding field from the public evidence, in explanation order.
const windowsByStep=[
  [["Upload","reported",2,33,516,107],["Queue","design",178,42,134,311],["Save","output",170,256,344,97]],
  [["Batch","unit",5,4,507,209],["Late page","pending",5,211,507,72],["Barrier","latency",6,213,508,136]],
  [["Scan","object",5,17,510,104],["Span","span",199,25,317,238],["Reopen","gap",5,161,507,194]],
  [["Users","end 2023",5,3,510,113],["Edit","reported",5,121,510,94],["Roll up","rollup",5,209,510,131]],
  [["Submit","upload",6,4,508,107],["OCR","load",193,111,325,61],["Wait","wait",5,172,510,182]],
  [["PUT","key",5,3,510,151],["Commit","row",5,160,510,93],["Reply","reply",5,252,510,106]],
  [["Intent","outbox",4,6,512,84],["Rescan","task",4,92,512,139],["Worker","body",4,213,512,138]],
  [["429","limit",6,38,508,90],["Route","complex",6,132,508,115],["Meter","meter",6,251,508,101]],
  [["Status","GET p95",4,42,512,100],["Queue","job age",4,139,512,94],["Limit","provider",4,236,512,117]],
  [["Target","ingress",2,53,516,163],["Loss","failure",266,55,251,169],["Outage","vertical",6,227,508,128]],
  [["Upload","upload",4,5,512,120],["Retry","status",4,151,512,136],["DB loss","loss",6,187,508,168]],
  [["Arrivals","backlog",5,3,510,50],["Drain","drain",7,61,506,92],["Cap","capped",6,169,508,182]],
  [["Delivery","delivery",5,3,512,109],["Commit","database",5,114,512,89],["Loss","retry",5,210,510,145]],
  [["Child","default",4,48,512,83],["Reject","enabled",4,132,512,80],["Worker","assume",4,214,512,82]],
  [["Reuse","hit",4,47,512,84],["Retry","miss",4,132,512,80],["Race","race",4,214,512,82]],
  [["Retries","limit",4,7,512,168],["Persist","terminal",111,172,355,123],["Gap","status",6,293,508,63]],
  [["Scope","scope",4,3,512,92],["Cutoff","eligible",14,95,490,59],["Receipt","gold",14,155,490,57]],
  [["Widen","dense",4,5,219,270],["Rescore","pairs",212,5,303,207],["Keep","cutoff",299,6,214,127]],
  [["Order","fixed",6,6,508,80],["640","rank",6,90,508,101],["1,240","unit",6,199,508,99]],
  [["Cite","support",306,18,203,96],["Verify","answer",4,83,512,82],["Timing","target",4,174,512,180]],
  [["Edit","source",5,11,218,114],["Cache","cache",5,166,510,102],["Reject","miss",6,284,508,70]],
  [["Read","lookup",4,7,512,100],["Replace","replace",4,111,301,75],["Rebuild","audit",4,179,512,177]],
  [["Evict","evict",5,4,232,286],["Stage","publish",287,9,221,106],["Grant","verify",4,255,512,101]],
  [["Reopen","draft",4,4,512,108],["Check","stale",4,125,512,106],["Block","current",4,241,512,116]],
  [["Split","split",4,2,512,61],["Freeze","freeze",3,64,514,76],["Pair","review",4,147,512,208]],
  [["Top 1","recall",3,71,514,66],["Top 3","conflict",3,142,514,66],["Hybrid","support",3,212,514,66]],
  [["Clock","parallel",5,3,510,70],["Timeout","sample",3,73,514,171],["p95","p95",5,239,510,116]],
  [["Control","shadow",3,62,514,64],["Veto","veto",3,136,514,72],["Stop","rollback",5,232,510,121]],
  [["Scope","scope",5,5,510,79],["Score","work",5,60,510,181],["Rank","rank",6,247,508,107]],
  [["Probe A","one",4,55,304,194],["Miss","metric",308,55,208,194],["Both","both",5,246,510,108]],
  [["Edit","publish",3,5,514,153],["Check","check",4,81,510,182],["Lag","lag",5,212,510,142]],
  [["Exact","gate",4,47,512,84],["ANN","compare",4,132,512,80],["Isolate","cost",4,214,512,82]]
];

// All coordinates are in the diagram's 520 × 360 viewBox. Draw the final
// state first. Finite effects never own state, even during rapid navigation.
function illustrate(slide,step,animated) {
  const root=$("graph");
  const ink="#162342", blue="#264fdb", red="#b93825", green="#007462",
    muted="#4b5d78", line="#97a7c3", paper="#fff";
  const labels=[];
  function mark(tag,attrs,parent=root) {
    const el=document.createElementNS(NS,tag);
    for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
    parent.append(el);
    return el;
  }
  function group(x=0,y=0,parent=root,angle=0) {
    return mark("g",{transform:'translate('+x+' '+y+') rotate('+angle+')'},parent);
  }
  function rect(x,y,width,height,fill,rx=0,stroke="none",parent=root) {
    return mark("rect",{x,y,width,height,fill,rx,stroke,"stroke-width":1.4},parent);
  }
  function dot(x,y,r,fill,parent=root) {
    return mark("circle",{cx:x,cy:y,r,fill},parent);
  }
  function path(d,color=line,width=2,parent=root,dash="") {
    return mark("path",{d,stroke:color,"stroke-width":width,"stroke-linecap":"round",
      "stroke-linejoin":"round","stroke-dasharray":dash||"none",fill:"none"},parent);
  }
  function text(x,y,value,color=ink,size=20,parent=root,anchor="middle",weight=500) {
    const el=mark("text",{x,y,"text-anchor":anchor,fill:color,"font-size":size,"font-weight":weight},parent);
    el.textContent=value;
    labels.push(value);
    return el;
  }
  function effect(el,action,frames,delay=0,duration=620,easing="cubic-bezier(.2,.75,.22,1)",fill="backwards") {
    el.setAttribute("data-action",action);
    if(animated)el.animate?.(frames,{duration,delay,easing,fill});
    return el;
  }
  function shift(el,action,x,y,delay=0,duration=650) {
    // The individual translate property preserves a group's SVG transform.
    return effect(el,action,[{translate:x+"px "+y+"px",opacity:0},
      {opacity:1,offset:.28},{translate:"0px 0px",opacity:1}],delay,duration);
  }
  function grow(el,action,delay=0,start=0,axis="X",duration=740) {
    el.setAttribute("style","transform-box:fill-box;transform-origin:left top");
    return effect(el,action,[{transform:"scale"+axis+"("+start+")"},{transform:"none"}],delay,duration);
  }
  function trace(el,action,delay=0,duration=660) {
    el.setAttribute("pathLength","1");
    el.setAttribute("stroke-dasharray","1");
    return effect(el,action,[{strokeDashoffset:1},{strokeDashoffset:0}],delay,duration);
  }
  // Directed edge plus a packet that travels along the same polyline.
  function send(action,points,color=blue,delay=0,duration=440) {
    const g=group();
    points=points.filter(([x,y],i)=>!i || x!==points[i-1][0] || y!==points[i-1][1]);
    const d="M"+points.map(p=>p.join(" ")).join(" L");
    trace(path(d,color,1.7,g),action+"-link",delay,duration);
    const [x,y]=points.at(-1),[a,b]=points.at(-2);
    const head=group(x,y,g,Math.atan2(y-b,x-a)*180/Math.PI);
    const arrow=path("M-8 -5L0 0L-8 5",color,2,head);
    shift(arrow,action+"-head",-5,0,delay+duration*.8,160);
    const pulse=dot(0,0,5,color,g);
    pulse.setAttribute("opacity","0");
    // Space keyframes by segment length so turns do not change packet speed.
    let length=0;
    const distances=points.map(([px,py],i)=>{
      if(i)length+=Math.hypot(px-points[i-1][0],py-points[i-1][1]);
      return length;
    });
    effect(pulse,action,points.map(([px,py],i)=>({
      transform:"translate("+px+"px,"+py+"px)",offset:distances[i]/length,opacity:1
    })),delay,duration,"ease-in-out","none");
  }
  function box(x,y,title,sub="",w=148,color=ink) {
    const g=group(x,y);
    const h=sub?64:42;
    const fill=color===red?"#fff1ed":color===green?"#e4faf3":color===blue?"#eaf0ff":paper;
    rect(-w/2,-h/2,w,h,fill,7,color===ink?"#7686a3":color,g);
    text(0,sub?-4:7,title,color,20,g,"middle",650);
    if(sub)text(0,21,sub,muted,19,g);
    return g;
  }
  function store(x,y,title,state,w=155){
    const g=group(x,y),r=w/2;
    path("M-"+r+" -28v56a"+r+" 9 0 0 0 "+w+" 0v-56","#63789d",1.5,g).setAttribute("fill","#eef3ff");
    mark("ellipse",{cx:0,cy:-28,rx:r,ry:9,stroke:"#63789d",fill:"#dae6ff","stroke-width":1.5},g);
    text(0,3,title,ink,20,g,"middle",650);
    text(0,26,state,muted,19,g);
  }
  function boundary(x,y,w,h,label,color=muted){
    const b=rect(x,y,w,h,"none",10,color===muted?line:color);
    b.setAttribute("stroke-dasharray","6 5");
    text(x+10,y-8,label,color,19,root,"start");
  }
  function wireLabel(action,x,y,label,color,delay){
    const caption=text(x,y,label,color,19);
    caption.setAttribute("class","wire-label");
    shift(caption,action+"-caption",0,4,delay,230);
  }
  function wire(action,points,label,x,y,delay=0,color=blue){
    send(action,points,color,delay);
    wireLabel(action,x,y,label,color,delay);
  }
  function result(label,color=green,y=334){
    path("M12 "+(y-32)+"H508",line,1);
    return text(260,y,label,color,21,root,"middle",600);
  }
  // Horizontal position identifies caller and recipient.
  function sequence(roles,events,outcome,color=green){
    const lanes=roles.length===4?[88,207,326,445]:[95,277,451];
    roles.forEach((role,i)=>{
      const x=lanes[i];
      box(x,31,role,"",roles.length===4?108:132);
      path("M"+x+" 52V292",line,1.4,root,"5 5");
    });
    events.forEach(([action,from,to,label,tint=blue],i)=>{
      const y=97+i*(events.length===5?47:59), delay=i*430;
      text(20,y,"t"+i,muted);
      if(to===null){
        const x=lanes[from];
        trace(path("M"+(x-9)+" "+(y-10)+"l18 18m0 -18l-18 18",red,3),action,delay,270);
        text(x+17,y+5,label,red,19,root,"start");
      }else{
        const x=lanes[from],end=lanes[to];
        send(action,[[x,y],[end,y]],tint,delay,380);
        wireLabel(action,(x+end)/2,y-9,label,tint,delay);
      }
    });
    shift(result(outcome,color,events.length===5?325:334),"ledger",0,-14,events.length*420,330);
  }

  // Each lane is a separate experiment, with its input and outcome left visible.
  function compare(header,rows,conclusion,color=green){
    text(260,31,header,ink,21);
    rows.forEach(([action,input,condition,output,state,tint],i)=>{
      const y=90+i*82;
      box(117,y,input,condition,212);
      send(action,[[223,y],[297,y]],tint,i*480,370);
      shift(box(403,y,output,state,212,tint),action+"-state",-32,0,i*480+290,320);
    });
    shift(result(conclusion,color),"conclude",0,-14,rows.length*480);
  }

  function intake(j){
    if(j===0){
      // A stable map of the boundary while the request and page job travel.
      boundary(160,32,355,323,"AWS · placement unknown");
      const glyphs={
        browser:"M-12 -10h24v20h-24z M-12 -4h24 M-8 -7h1m4 0h1",
        host:"M-9 -9h18v18h-18z M-4 -4h8v8h-8z M-5 -13v4m10 -4v4M-5 9v4m10 -4v4M-13 -5h4m-4 10h4M9 -5h4m-4 10h4",
        files:"M-11 -7a11 4 0 1 1 22 0a11 4 0 1 1 -22 0l3 16q8 5 16 0l3 -16",
        queue:"M-12 -5l12 -6 12 6-12 6zM-12 0l12 6 12 -6M-12 5l12 6 12 -6",
        task:"M-7 -10h-4v6m0 8v6h4m14 0h4v-6m0 -8v-6H7M-6 0H6M-4 -5h8m-8 10h8",
        db:"M-11 -7a11 4 0 1 1 22 0a11 4 0 1 1 -22 0V7a11 4 0 0 0 22 0V-7M-11 0a11 4 0 0 0 22 0"
      };
      function service(x,y,w,icon,name,detail,tint=blue){
        const g=group(x,y),h=detail?88:64;
        rect(-w/2,-h/2,w,h,tint===green?"#e4faf3":tint===ink?paper:"#edf2ff",9,
          tint===green?"#49a899":tint===ink?"#8292ad":"#7595fa",g);
        path(glyphs[icon],tint,1.9,group(0,-h/2+20,g));
        text(0,-h/2+52,name,ink,19,g,"middle",650);
        if(detail)text(0,31,detail,muted,17,g);
      }
      service(60,93,113,"browser","Browser","reviewer",ink);
      service(242,93,121,"host","EC2 API","Compose");
      service(439,93,131,"files","S3","scans",green);
      service(242,201,121,"queue","Redis");
      service(242,302,121,"task","Celery","PaddleOCR");
      service(439,302,131,"db","PostgreSQL","page facts",green);
      wire("submit",[[117,76],[181,76]],"POST",149,63);
      wire("store-original",[[303,76],[373,76]],"PUT",338,63,300);
      wire("job-response",[[181,111],[117,111]],"ID",141,134,550);
      wire("enqueue",[[242,137],[242,169]],"job ID",284,159,670);
      wire("scan-page",[[242,233],[242,258]],"task",210,251,980);
      wire("ocr",[[439,137],[439,205],[328,205],[328,279],[303,279]],"PDF bytes",386,190,1210);
      wire("save",[[303,322],[373,322]],"SQL",338,311,1580,green);
      wire("poll",[[35,137],[35,182],[123,182],[123,94],[181,94]],"GET job",80,207,1830);
      rect(6,256,20,15,"#edf2ff",3,blue);
      text(36,270,"Reported",ink,18,root,"start");
      text(36,291,"stack",ink,18,root,"start");
      path("M5 317h20m-6 -5l6 5-6 5",blue);
      text(36,322,"Proposed",blue,18,root,"start");
      text(36,343,"flow",blue,18,root,"start");
      return "Browser posts to EC2. API stores bytes in S3 and queues an ID. Celery reads the scan, runs OCR and saves facts in PostgreSQL. Review uses the API.";
    }
    if(j===1){
      text(15,33,"C7",ink,20,root,"start");
      text(160,33,"upload",muted);
      text(328,33,"OCR",muted);
      text(464,33,"join",muted);
      path("M15 47H505",ink,1.3);
      for(let i=0;i<4;i++){
        const y=83+i*56,late=i===3;
        text(15,y+6,["p1…40","p41","p42","p43"][i],ink,20,root,"start");
        grow(rect(105,y-9,110,18,late?red:blue),"assemble-batch",120*i);
        if(!late)send("ready-"+i,[[215,y],[445,y]],green,380+i*120);
        text(325,y-10,late?"pending":"ready",late?red:green,19);
      }
      trace(path("M451 61V269",red,2.5),"wait-for-last",600);
      path("M441 241l20 20m0 -20l-20 20",red,2.5);
      shift(result("42 / 43  →  review on hold",red),"block-review",0,-20,1070);
      return "All pages wait at one barrier. Page 43 has no completed upload.";
    }
    if(j===2){
      store(105,72,"S3 · D2","r1.pdf");
      box(410,72,"PaddleOCR","page 42",178);
      wire("read",[[183,72],[321,72]],"GET r1",252,58);
      store(410,222,"PostgreSQL","F8 + B",178);
      wire("carry-locator",[[410,104],[410,185]],"span B",460,153,420);
      box(105,222,"Partial draft","9 boxes [B]",163);
      wire("cite",[[321,222],[187,222]],"F8 + locator",254,206,820);
      wire("reopen",[[105,190],[105,109]],"p42",137,154,1230,green);
      trace(path("M49 248H161",green),"select-span",1130);
      shift(text(260,281,"p42 open · p43 missing",red),"flag-missing",0,-15,1320);
      result("B = D2 / r1 / p42 / [80,96)");
      return "Extracted fact F8 retains locator B. Open the cited revision even while p43 is pending.";
    }
    text(260,30,"End 2023 · daily users",muted);
    path("M35 76H485",line,1.4);
    trace(path("M215 61V76H485V61",blue,3),"range");
    for(const n of [0,6,15])text(35+n*30,103,String(n),ink);
    box(102,176,"Lawyers","6–15 daily",174);
    box(412,176,"Page facts","9 → 8 (example)",170);
    wire("edit",[[189,176],[327,176]],"edit",258,160,400);
    box(412,292,"Document","rebuild",170);
    box(102,292,"Case","invalidate",174);
    wire("recompute",[[412,208],[412,260]],"Δ fact",457,240,820);
    wire("revise-summary",[[327,292],[189,292]],"roll up",258,276,1200);
    return "6–15 lawyers used the system daily. Proposed edits propagate from facts to document and case summaries.";
  }

  function baseline(j){
    if(j===0){
      sequence(["Browser","EC2 API","OCR"],[
        ["submit",0,1,"POST page"],["inline",1,2,"scan bytes"],["poll",0,1,"GET waits",red],
        ["status",2,1,"text ready"]
      ],"Docker Compose · API slots free = 0",red);
      return "OCR occupies the last synchronous API slot. A status request waits for completion.";
    }
    if(j===1){
      sequence(["Browser","EC2 API","S3","Postgres"],[
        ["submit",0,1,"POST PDF"],["store-original",1,2,"PUT key"],
        ["locator",2,1,"200 OK"],["record-job",1,3,"COMMIT (J-07, key)"],
        ["return-job",1,0,"202 J-07",green]
      ],"PostgreSQL durable · OCR still pending");
      // The failed insert branches off before a successful response.
      trace(path("M445 244H491V342H460",red,2),"failed-insert",1500,420);
      shift(text(260,349,"INSERT fails → orphan S3 key · no 202",red,19),"orphan",0,-13,1930);
      return "After the S3 write, persist the job and its object key in PostgreSQL before returning 202.";
    }
    if(j===2){
      box(92,56,"EC2 API","J-07",154);
      store(426,55,"PostgreSQL","jobs + facts",162);
      wire("record-job",[[169,56],[345,56]],"job + intent",257,42);
      box(92,187,"Redis","Celery broker",154);
      trace(path("M92 88V112",red,2),"publish-attempt",330,150);
      trace(path("M82 113l20 20m0 -20l-20 20",red,3),"publish-failed",480,260);
      text(217,112,"publish failed",red);
      wire("enqueue",[[345,70],[288,70],[288,132],[145,132],[145,155]],"rescan",222,153,820);
      box(426,187,"Celery","page worker",162);
      wire("dispatch",[[169,187],[345,187]],"J-07 / p42",257,185,1270);
      shift(rect(247,199,28,15,blue),"queue-page",-84,0,1090,410);
      store(92,302,"S3","r1.pdf",154);
      wire("read-scan",[[169,302],[426,302],[426,219]],"GET → PDF bytes",286,286,1710);
      wire("commit-result",[[426,155],[426,92]],"COMMIT",368,130,2150);
      return "Redis carries a task reference. Celery reads S3, then writes the result to PostgreSQL. The browser polls by job ID.";
    }
    text(260,25,"EC2 / Docker Compose · S3 → Celery");
    box(103,85,"Provider","429",176,red);
    wire("rate-limit",[[191,85],[323,85]],"back off",257,69,0,red);
    box(411,85,"Redis retry","slots 4 → 2",176,red);
    for(const [i,name] of ["GPT-3.5","GPT-4"].entries()){
      const y=163+i*63;
      text(16,y,name,ink,20,root,"start");
      const cents=[2,6][i];
      grow(rect(126,y-19,33*cents,23,i?blue:muted),i?"route-complex":"route-routine",520+440*i);
      text(505,y,cents+"¢ · "+(i?"1 fix":"4 fixes")+" / 10",ink,20,root,"end");
    }
    text(260,277,"Same 10 hard pages · compare total spend");
    shift(result("PostgreSQL · +4¢ buys 3 fewer fixes"),"meter",0,-18,1420);
    return "Synthetic alternatives. After a 429, back off and reduce concurrency. Compare case cost and reviewer fixes on matched pages.";
  }

  function capacity(j){
    if(j===0){
      const signals=[["GET p95",40,40,"ms"],["SQL wait",5,5,"ms"],["Oldest",20,90,"s"],["Workers",8,8,"/8"],["HTTP 429",0,12,"/min"]];
      text(260,29,"Same page mix · before → during upload");
      signals.forEach(([name,a,b,unit],i)=>{
        const y=72+48*i;
        text(12,y,name,ink,20,root,"start");
        const scale=186/Math.max(a,b);
        rect(138,y-17,a*scale,8,muted);
        grow(rect(138,y-4,b*scale,11,b>a?red:blue),"signal-"+i,200*i,a/b);
        text(505,y+5,a+" → "+b+" "+unit,ink,20,root,"end");
      });
      result("429s climb → back off before scaling",red);
      return "Status and database waits stay flat while queue age and throttling rise. Check task runtimes and provider quota.";
    }
    if(j===1){
      box(77,155,"ALB","HTTPS",126);
      boundary(273,107,235,97,"AZ A");
      box(390,155,"EC2 · API A","stateless",181);
      wire("single-target",[[140,155],[299,155]],"GET /health",210,141);
      trace(path("M298 194L483 116",red,2.8),"lose-target",700);
      text(260,266,"A fails  →  healthy = 0",red);
      result("One target · one failure domain",red);
      return "A health probe cannot create a spare target.";
    }
    if(j===2){
      box(60,151,"ALB","HTTPS",102);
      for(const [i,y] of [83,226].entries()){
        const tag=i?"B":"A";
        boundary(175,y-47,164,96,"AZ "+tag);
        box(257,y,"EC2 · API "+tag,"stateless",136);
        wire("balance-"+i,[[111,151],[133,151],[133,y],[189,y]],
          i?"GET J-07":"POST PDF",i?81:118,y-14,i*970);
        store(446,y,i?"PostgreSQL":"S3",i?"jobs":"scans",135);
        wire("shared-state-"+i,[[325,y],[378,y]],i?"SQL":"PUT",352,y-14,400+i*970);
      }
      trace(path("M190 117L323 50",red,3),"lose-a",690,280);
      trace(path("M382 257L506 195",red,3),"lose-db",1840);
      shift(result("A down → B serves · DB down → no status",red),"status-outage",0,-14,2190);
      return "ALB routes to healthy APIs in separate zones. Both share object and job state. A handles the upload and B reads status.";
    }
    const backlog=450,intake=25,capacity=40,minutes=backlog/(capacity-intake);
    text(260,35,"Q(t) = max(0, 450 + (25 − μ)t)",ink,23);
    for(const [i,rate] of [capacity,25].entries()){
      const y=89+i*112,left=backlog-(rate-intake)*minutes;
      text(24,y,"μ = "+rate+" pages/min",ink,20,root,"start");
      text(496,y,left+" left",i?red:green,20,root,"end");
      rect(24,y+16,472,31,paper,0,ink);
      const remaining=rect(24,y+16,472,31,i?red:green);
      remaining.setAttribute("style","transform-box:fill-box;transform-origin:left;transform:scaleX("+left/backlog+")");
      if(i){
        const unit=rect(24,y+16,50,31,paper);
        unit.setAttribute("opacity",0);
        effect(unit,"provider-cap",[{translate:"0 0",opacity:0},{opacity:1},{translate:"422px 0",opacity:0}],180,1700,"linear");
      }else effect(remaining,"drain",[{transform:"scaleX(1)"},{transform:"scaleX("+left/backlog+")"}],180,1700,"linear");
      for(let k=1;k<9;k++)path("M"+(24+k*472/9)+" "+(y+17)+"v29",line,1);
    }
    result("t = "+minutes+" min · equal rates ⇒ no drain",red);
    return "450 queued pages drain in 30 minutes at 40 completions per minute. A cap of 25 leaves the backlog flat.";
  }

  function retry(j){
    if(j===3){
      for(let i=0;i<3;i++){
        const x=85+175*i;
        if(i)send("retry",[[x-110,104],[x-65,104]],red,i*390-190,290);
        box(x,104,"try "+(i+1),"timeout",130,red);
        trace(path("M"+(x-10)+" 152l20 20m0 -20l-20 20",red,2.5),"attempt-failed",i*390,300);
      }
      text(260,31,"41 saved · page 42 · attempts ≤ 3");
      wire("mark-gap",[[435,179],[435,207],[328,207],[328,222]],"persist",379,198,890,red);
      shift(box(260,254,"Manual review","p42 failed → ACK",245,red),"quarantine",0,-12,1170);
      shift(result("J-07 partial · withhold p42 claims",red),"withhold-page",0,-16,1580);
      return "Persist a terminal gap before acknowledging the third failure. Keep other results.";
    }
    if(j===0){
      sequence(["Redis","Celery","PostgreSQL"],[
        ["deliver",0,1,"J-07 / p42"],["commit",1,2,"COMMIT K"],["saved",2,1,"durable",green],
        ["interrupt",1,null,"link lost · no ACK"],["redelivery",0,1,"lease expires",red]
      ],"42 saved · Redis may redeliver",red);
      return "With late ACK and Redis visibility recovery, a lost worker or connection can leave an unacknowledged delivery. A disconnected task may still run.";
    }
    if(j===1){
      compare("p42 committed · child dies before ACK",[
        ["child-lost","Child lost","parent alive","Default","parent sends ACK",blue],
        ["reject-child","Reject flag on","parent alive","Requeue","duplicate possible",red],
        ["lost-parent","Worker gone","no ACK delivered","Redis timeout","may redeliver",red]
      ],"All paths keep the committed row");
      return "With late ACK, task_reject_on_worker_lost changes the surviving parent’s response to child loss. Compare whole worker loss.";
    }
    compare("Same K · page 42 · UNIQUE(K)",[
      ["reuse","Replay after save","SELECT → hit","Skip call → ACK","1 row · 1 call",green],
      ["repeat-call","Lost first reply","retry → miss","Call again → save","1 row · 2 calls",red],
      ["race","Two misses","both call","Conflict → reuse","1 row · 2 calls",red]
    ],"ACK after commit · reuse the winning row");
    return "After redelivery, read K first. A lost response or concurrent misses can double provider cost despite a unique insert.";
  }

  // The first two beats share the V11 scores. IDs, grants and events
  // illustrate the V12 example. Filter before sorting or spending pair slots.
  function retrieval(j){
    const candidates=[
      {id:"A",source:"Plan",event:"expect 12",dense:.94,pair:.21},
      {id:"B",source:"Receipt",event:"receive 9",dense:.88,pair:.97},
      {id:"C",source:"Other",event:"—",dense:.75},
      {id:"D",dense:.41},{id:"E",dense:.37},
      {id:"F",caseId:"C8"},{id:"G",rev:"r0"}
    ].map(row=>({caseId:"C7",rev:"r1",...row}));
    const eligible=candidates.filter(row=>row.caseId==="C7" && row.rev==="r1");
    const top=eligible.sort((a,b)=>b.dense-a.dense).slice(0,3);
    if(j===0){
      boundary(10,36,500,245,"T1 / C7 · active r1 · E1");
      text(31,79,"rank",muted,19,root,"start");
      text(158,79,"source",muted);
      text(317,79,"event",muted);
      text(450,79,"dense",muted);
      top.forEach(({id,source,event,dense},i)=>{
        const y=124+i*62;
        text(52,y,i+1);
        text(158,y,id+" · "+source.toLowerCase());
        text(317,y,event);
        text(450,y,dense.toFixed(2),blue);
      });
      shift(path("M21 141H494",red,2.5),"dense-top-one",0,124,230);
      trace(path("M100 193H215",green),"exclude-receipt",820);
      shift(result("N = 1  →  plan only  →  abstain",red),"miss",0,-14,1080);
      return "Filter unauthorized and inactive rows first. The receipt is below the top-1 cutoff.";
    }
    if(j===1){
      text(112,30,"Dense · N = 3",blue);
      text(408,30,"Pair top 2",blue);
      const pairs=top.slice(0,2);
      const ranked=[...pairs].sort((a,b)=>b.pair-a.pair);
      for(const [i,{source,dense}] of top.entries()){
        const y=87+i*74;
        const hit=box(112,y,source+"  "+dense.toFixed(2),"",191,i===1?green:ink);
        if(i)shift(hit,"expand-k",-12,0,120*i);
      }
      trace(path("M15 119H208",red),"old-cut",0,340);
      shift(path("M15 270H208",green),"widen-cut",0,-151,280);
      for(const [i,item] of pairs.entries()){
        const {source:label,dense,pair}=item;
        const y=87+ranked.indexOf(item)*74;
        const hit=box(408,y,label,dense.toFixed(2)+" → "+pair.toFixed(2),189,i?green:ink);
        effect(hit,"rerank-"+label,[
          {translate:"0 "+(87+i*74-y)+"px"},
          {translate:(i?-28:12)+"px "+(124-y)+"px",opacity:i?1:0},
          {translate:"0 0"}
        ],740,720);
      }
      send("include-receipt",[[209,161],[310,87]],green,790,660);
      send("demote-plan",[[209,87],[310,161]],muted,790,660);
      text(408,237,"tail unchanged",muted);
      trace(path("M310 124H503",green,2),"final-cut",1470);
      text(260,295,"Depth 1 leaves B below k = 1",red,19);
      shift(result("final k = 1  →  "+ranked[0].id+" · "+ranked[0].source.toLowerCase()),"select-b",0,-14,1710);
      return "Three hits include the receipt. Score the first two pairs and promote B to rank one.";
    }
    if(j===2){
      const ranked=top.slice(0,2).sort((a,b)=>b.pair-a.pair);
      const sizes={B:720,A:520};
      text(260,30,"Dedup span IDs · keep citations intact");
      text(260,70,"B · received 9 (720) → A · plan 12 (520)",blue);
      for(const [i,budget] of [640,1240].entries()){
        const y=111+i*103;
        let used=0;
        const packed=[];
        for(const [k,{id}] of ranked.entries()){
          const size=sizes[id],x=20+used*.28;
          if(used+size>budget){
            trace(path("M369 100l20 20m0 -20l-20 20",red,3),"drop-"+id,220);
            text(450,117,id+" > "+budget,red);
            continue;
          }
          grow(rect(x,y,size*.28-2,32,id==="B"?green:blue),"pack-"+id,510+i*620+k*310);
          shift(text(x+size*.14,y+23,id+" · "+size,paper),"place-"+id,0,-10,620+i*620+k*310);
          packed.push(id);
          used+=size;
        }
        path("M"+(20+budget*.28)+" "+(y-6)+"v45",ink);
        text(20,y+65,used+" / "+budget+" tokens · prompt ["+packed.join(", ")+"]",ink,20,root,"start");
      }
      shift(result("B dropped → abstain · B packed → verify"),"verify-pack",0,-14,1880);
      return "Hold the top two fixed. Only A fits at 640. At 1240 the model sees both events.";
    }
    box(96,51,"B · receipt","9 received",165);
    wire("ground-answer",[[179,51],[311,51]],"span B",245,36);
    shift(box(408,51,"9 boxes","",185),"generate-nine",-65,0,370);
    shift(text(408,105,"[B] r1 / p42",green),"attach-citation",0,-22,520);
    text(118,117,"12 [B] · misread",red);
    trace(path("M25 111H210",red,3),"reject-value",820);
    shift(text(260,152,"9 [A] fails support · B missing → abstain",red),"withhold",30,0,1110);
    path("M13 166H506",line,1);
    text(16,201,"E2E p95",ink,20,root,"start");
    const x=167,scale=.34,target=x+600*scale;
    text(target,201,"600 ms limit",red,19);
    for(const [i,[setting,ms]] of [["Hybrid ∥",539],["Dense + 2",654],["Dense + 5",768]].entries()){
      const y=222+i*46;
      text(16,y+17,setting,ink,20,root,"start");
      grow(rect(x,y,ms*scale,21,ms<=600?green:blue),"latency-"+ms,1480+i*210);
      text(509,y+17,ms+" ms",ink,19,root,"end");
    }
    path("M"+target+" 210V345",red,2,root,"4 5");
    return "Generate + cite the active receipt or abstain. In V12 parallel hybrid alone meets the end-to-end target.";
  }

  function revision(j){
    if(j===0){
      store(112,67,"PostgreSQL","active r2",192);
      store(112,218,"Index E1","B @ r1",192);
      box(406,218,"Answer cache","9 boxes [B]",193,red);
      wire("stale-lookup",[[208,218],[309,218]],"ID",258,205,0,red);
      wire("recheck",[[406,186],[406,67],[208,67]],"check rev",304,52,420);
      wire("mismatch",[[112,104],[112,181]],"r2 ≠ r1",166,149,800,red);
      trace(path("M333 233H479",red,3),"supersede",1130);
      result("Stale hit · suppress 9 [B@r1]",red);
      return "The index and cached answer still point to revision r1 after PostgreSQL switches to r2.";
    }
    if(j===1){
      store(100,59,"S3","D2/r2.pdf",171);
      box(409,59,"Chunker","p42 → span B",183);
      wire("read-revision",[[186,59],[317,59]],"GET r2",251,45);
      store(409,232,"PostgreSQL","B@r2 + fact",185);
      wire("map-dependents",[[409,91],[409,195]],"UPSERT",457,148,430);
      store(100,232,"Index E1","vector + B@r2",171);
      wire("index-chunk",[[316,232],[186,232]],"embed(B)",251,218,920);
      for(const [i,id] of ["D1","D2","D3"].entries()){
        const changed=id==="D2";
        const cell=box(37+63*i,148,id,"",50,changed?blue:muted);
        if(changed)shift(cell,"replace-chunks",0,-34,390,520);
      }
      text(255,155,"Δ p42 only",blue);
      shift(result("Δ fact → summaries + cited drafts stale"),"dirty-drafts",0,-14,1400);
      return "Rebuild r2 for D2 and its dependents only. Preserve independent rows.";
    }
    if(j===2){
      boundary(12,37,217,243,"Quarantine r1",red);
      ["Index B@r1","Summary r1","Answer r1"].forEach((label,i)=>{
        const y=91+i*72;
        text(120,y,label);
        trace(path("M44 "+(y-6)+"h152",red,2.5),"invalidate-"+i,i*220);
      });
      store(396,61,"r2 / E1","staging",184);
      wire("admit-replacement",[[396,98],[396,156]],"IDs",426,135,680);
      box(396,188,"SQL join","grant + rev",184);
      wire("match-active",[[396,220],[396,262]],"valid",432,249,1110,green);
      text(396,284,"serve r2",green);
      trace(path("M329 276h135",red,3),"revoke",1660);
      shift(result("Grant revoked → 403 even for r2",red),"deny-current",0,-14,1810);
      return "Rebuild independently of user access. Check current PostgreSQL grants and source revisions again before serving even a fresh hit.";
    }
    sequence(["Reviewer","API","PostgreSQL"],[
      ["reopen-r2",0,1,"open B@r2"],["compare-revision",1,2,"read active"],
      ["archive-approval",2,1,"r1 approval",red],["approval-gate",1,0,"409 stale",red]
    ],"History only · require approval for r2",red);
    return "The previous approval cannot authorize an export of the edited draft.";
  }

  function evaluation(j){
    if(j===0){
      text(104,28,"Dev C6",ink);
      text(342,28,"Test C7 · all revisions",ink);
      trace(path("M180 6v28",red,3),"case-boundary");
      shift(text(260,54,"C7/r1 + C7/r2 stay together",blue,18),"hold-out",92,0,230);
      ["Quantity","Date","Place","Fee"].forEach((q,i)=>{
        const x=69+i*127;
        shift(box(x,99,q,i===3?"refuse":"cite",118,i===3?red:ink),"freeze-question",0,-25,i*110);
      });
      send("control-split",[[260,134],[260,161],[124,161],[124,211]],blue,470);
      send("test-split",[[260,134],[260,161],[397,161],[397,211]],green,470);
      text(260,192,"same query",muted);
      box(124,244,"Control","words + facts",213,blue);
      box(397,244,"Challenger","+ semantic",213,green);
      result("Same reader → blind paired review");
      return "Three answerable questions and one missing fee. Add semantic hits only on the challenger branch.";
    }
    if(j===1){
      text(12,42,"setting",muted,20,root,"start");
      text(230,42,"page recall",blue);
      text(420,42,"supported",green);
      path("M12 60H508",ink,1.5);
      const variants=[["Dense k=1",2,2],["Dense k=3",3,1],["Hybrid k=1",3,3]];
      variants.forEach(([name,recall,support],i)=>{
        const y=105+70*i;
        text(12,y+6,name,ink,20,root,"start");
        [recall,support].forEach((count,k)=>{
          const x=154+185*k;
          for(let n=0;n<3;n++){
            const cell=rect(x+35*n,y-14,29,28,n<count?(k?green:blue):paper,0,line);
            if(n<count)grow(cell,k?"supported":"recalled",i*410+k*180+n*100,0,"Y",410);
          }
          text(x+135,y+7,count+"/3",ink,20);
        });
      });
      result("k=3 · date + place withheld · fee refused");
      return "V10 counts. More retrieved gold pages can coincide with fewer supported answers.";
    }
    if(j===2){
      const dense=42+45,lexical=55;
      const stages=[16,Math.max(dense,lexical),60,16,130,155];
      const total=stages.reduce((sum,ms)=>sum+ms,0);
      text(260,24,"Wall "+total+" ms · dense 87 ∥ lexical 55",ink);
      let offset=28;
      for(const [i,ms] of stages.entries()){
        const bar=rect(offset,36,ms-1,15,i===2?red:i%2?blue:muted);
        const start=[0,100,530,740,830,1060][i];
        grow(bar,"stage-"+i,start,0,"X",i===1?430:210);
        if(i===1)grow(rect(offset,54,lexical,11,green),"lexical",start,0,"X",270);
        offset+=ms;
      }
      text(260,91,"V11 · 4 questions × 20 · 60 ms timeout");
      for(const [i,name] of ["Quantity","Date","Place","Fee"].entries()){
        const y=126+i*33;
        text(10,y+7,name,ink,20,root,"start");
        for(let k=0;k<20;k++){
          const cell=rect(115+19.7*k,y-10,14,20,red);
          shift(cell,"timeout",0,-12,1190+k*48+i*50,280);
        }
      }
      // Illustrate nearest rank without inventing individual V11 timings.
      const count=80,rank=Math.ceil(.95*count);
      text(12,267,"Sorted wall times",ink,19,root,"start");
      const x=195,spacing=3.8;
      for(let i=1;i<=count;i++){
        const selected=i===rank;
        const tick=rect(x+(i-1)*spacing,selected?243:253,3,selected?34:15,selected?red:i<rank?blue:muted);
        grow(tick,selected?"p95-rank":"wall-rank",2250+i*7,0,"Y",170);
      }
      shift(result("Sorted total #"+rank+" → p95 = 599 ms",red),"select-p95",0,-14,2880);
      return "Discard all pair scores at timeout. These are 80 repeated timings and 60 answerable events.";
    }
    text(260,32,"V8 · correct answers / 4",muted);
    for(const [i,label] of ["Control","Challenger"].entries()){
      const y=95+74*i;
      text(13,y+8,label,ink,20,root,"start");
      for(let k=0;k<4;k++){
        const correct=i ? k!==1 : k<2;
        const cell=rect(167+k*63,y-21,54,42,correct?green:paper,0,line);
        if(correct)grow(cell,"correct-"+i,i*430+k*85,0,"Y",390);
      }
      text(464,y+9,(2+i)+"/4",ink,24);
    }
    trace(path("M235 151l43 36m0 -36l-43 36",red,3),"veto",1020);
    send("rollback",[[257,145],[257,119]],red,1370);
    shift(text(260,260,"Shadow · +1 unsupported date",red,22),"flag-date",0,-25,1060);
    shift(result("Reject challenger · keep control",red),"reject",0,-18,1390);
    return "A higher aggregate score fails the unsupported-claim gate.";
  }

  function storage(j){
    if(j<=1){
      const buckets=[[41,43,45],[42,44]];
      const ids=buckets.flat(),gold=[41,42];
      // Synthetic order, descending similarity. Only scored IDs can enter top k.
      const order=[...gold,43,44,45];
      const scored=j?buckets[0]:ids;
      const neighbors=order.filter(id=>scored.includes(id)).slice(0,2);
      const overlap=gold.filter(id=>neighbors.includes(id)).length;
      text(260,31,j?"IVF · probe A only":"Exact · score all eligible E1 rows");
      boundary(12,89,293,137,"A");
      boundary(315,89,193,137,"B");
      ids.forEach((id,i)=>{
        const x=62+99*i,hit=scored.includes(id);
        const color=hit?blue:muted;
        box(x,144,""+id,neighbors.includes(id)?"top 2":hit?"score":"skip",82,color);
        if(hit)shift(dot(x,204,7,blue),"score-"+id,0,-58,160*i,400);
      });
      trace(path("M15 240H"+(j?304:505),blue,2.5),j?"probe-a":"scan-scope",0,800);
      shift(text(260,277,scored.length+" / 5 scored · "+overlap+" / 2 overlap",j?red:green),"compare-top-two",0,24,scored.length*155);
      if(j){
        shift(result("A + B → 5 scores · 2 / 2 overlap"),"expand-probe",0,-14,1220);
        trace(path("M315 240H505",green,2.5),"probe-b",800,420);
      }else{
        shift(result("Exact top 2 = {41, 42}"),"exact-result",0,-14,980);
      }
      return "V11 bucket membership. Synthetic neighbor IDs for the quantity query. "+(j?"A misses 42. Both probes restore the reference.":"Compare all five to establish the reference.");
    }
    if(j===2){
      boundary(303,43,208,219,"Service boundary");
      store(106,103,"PostgreSQL","receipt r2",183);
      box(407,103,"Vector index","still r1",171,red);
      wire("replay-edit",[[198,90],[321,90]],"edit r2",259,77);
      wire("recheck-access",[[321,123],[198,123]],"IDs r1",259,150,620,red);
      wire("grant-check",[[106,140],[106,207]],"grant + rev",171,186,1040);
      box(106,239,"reject r1","",181,red);
      trace(path("M406 142V214",red,2),"measure-lag",700);
      shift(text(406,246,"wait for r2",red),"reject-stale-index",0,-20,1150);
      send("rollback-build",[[106,260],[106,288],[250,288]],green,1480);
      shift(text(369,294,"pin exact · keep r2",green),"pin-exact",-30,0,1810);
      shift(result("Stale → exact r2 or manual review",red),"fallback",0,-16,2150);
      return "Recheck returned IDs in PostgreSQL. Wait for r2 or route to the source page.";
    }
    compare("At fixed load · example p95 limits (ms)",[
      ["keep-scan","Exact 65 ≤ 80","search budget","Keep SQL scan","check support",green],
      ["try-ann","Exact 110 > 80","local ANN 60","Test local ANN","require parity",blue],
      ["try-service","Writes 30 → 90","limit 50 · ANN on","Trial isolation","measure lag",blue]
    ],"No measured breach → keep exact");

    return "Test alternatives at the same load. Require support parity and safe fallback to manual review. Never roll back current facts to satisfy an old citation.";
  }

  root.replaceChildren();
  const explanation=[intake,baseline,capacity,retry,retrieval,revision,evaluation,storage][slide](step);
  return explanation+" "+labels.join(" · ");
}
