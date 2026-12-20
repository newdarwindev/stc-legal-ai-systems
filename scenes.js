"use strict";

// All coordinates are in the diagram's 520 × 360 viewBox. Draw the final
// state first. Finite effects never own state, even during rapid navigation.
function illustrate(slide,step,animated) {
  const root=$("graph");
  const ink="#132332", blue="#124fa0", red="#ae3219", green="#006851",
    muted="#435967", line="#889aa4", paper="#fff";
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
    rect(-w/2,-h/2,w,h,paper,1,color,g);
    text(0,sub?-4:7,title,color,20,g,"middle",650);
    if(sub)text(0,21,sub,muted,19,g);
    return g;
  }
  function store(x,y,title,state,w=155){
    const g=group(x,y),r=w/2;
    path("M-"+r+" -28v56a"+r+" 9 0 0 0 "+w+" 0v-56",ink,1.5,g);
    mark("ellipse",{cx:0,cy:-28,rx:r,ry:9,stroke:ink,fill:paper,"stroke-width":1.5},g);
    text(0,3,title,ink,20,g,"middle",650);
    text(0,26,state,muted,19,g);
  }
  function boundary(x,y,w,h,label,color=muted){
    const b=rect(x,y,w,h,"none",0,color);
    b.setAttribute("stroke-dasharray","6 5");
    text(x+10,y-8,label,color,19,root,"start");
  }
  function wire(action,points,label,x,y,delay=0,color=blue){
    send(action,points,color,delay);
    text(x,y,label,color,19).setAttribute("class","wire-label");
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
        text((x+end)/2,y-9,label,tint,19).setAttribute("class","wire-label");
      }
    });
    shift(result(outcome,color),"ledger",0,-14,events.length*420,330);
  }

  function intake(j){
    if(j===0){
      boundary(165,34,348,316,"AWS · placement unknown");
      box(62,89,"Browser","reviewer",112);
      box(248,89,"EC2 API","Compose",120);
      store(439,91,"S3","scans",128);
      wire("submit",[[118,80],[188,80]],"POST",152,66);
      wire("store-original",[[308,80],[375,80]],"PUT",342,66,300);
      wire("job-response",[[188,108],[118,108]],"202",149,136,550);
      box(248,195,"Redis","page queue",120);
      wire("enqueue",[[248,121],[248,163]],"job ID",289,149,670);
      box(248,301,"Celery","PaddleOCR",120);
      wire("scan-page",[[221,227],[221,269]],"task",194,255,980);
      wire("ocr",[[439,128],[439,242],[283,242],[283,269]],"PDF bytes",379,228,1210);
      store(439,300,"PostgreSQL","page facts",137);
      wire("save",[[308,301],[370,301]],"SQL",339,285,1580);
      wire("poll",[[36,121],[36,152],[202,152],[202,121]],"GET job",84,143,1830);
      text(79,248,"→ payload",blue);
      path("M15 276h23",muted,1.5,root,"6 4");
      text(85,282,"boundary",muted);
      text(79,316,"× failure",red);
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
      box(105,222,"Draft","9 boxes [B]",163);
      wire("cite",[[321,222],[187,222]],"F8 + locator",254,206,820);
      wire("reopen",[[105,190],[105,109]],"p42",137,154,1230,green);
      trace(path("M49 248H161",green),"select-span",1130);
      result("B = D2 / r1 / p42 / [80,96)");
      return "Extracted fact F8 retains locator B. Open the cited revision even while p43 is pending.";
    }
    text(260,30,"End 2023 · daily users",muted);
    path("M35 76H485",line,1.4);
    trace(path("M215 61V76H485V61",blue,3),"range");
    for(const n of [0,6,15])text(35+n*30,103,String(n),ink);
    box(102,176,"Lawyers","6–15 daily",174);
    box(412,176,"Page facts","corrected",170);
    wire("edit",[[189,176],[327,176]],"edit",258,160,400);
    box(412,292,"Document","summary",170);
    box(102,292,"Case","summary",174);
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
      ],"PostgreSQL durable before HTTP 202");
      return "After the S3 write, persist the job and its object key in PostgreSQL before returning 202.";
    }
    if(j===2){
      box(92,56,"EC2 API","J-07",154);
      store(426,55,"PostgreSQL","jobs + facts",162);
      wire("record-job",[[169,56],[345,56]],"INSERT job",257,42);
      box(92,187,"Redis","Celery broker",154);
      wire("enqueue",[[92,88],[92,155]],"task ref",142,121,420);
      box(426,187,"Celery","page worker",162);
      wire("dispatch",[[169,187],[345,187]],"J-07 / p42",257,170,860);
      for(let i=0;i<4;i++)shift(rect(194+i*34,199,28,15,blue),"queue-page",-84,0,610+i*100,410);
      store(92,302,"S3","r1.pdf",154);
      wire("read-scan",[[169,302],[426,302],[426,219]],"GET → PDF bytes",286,286,1290);
      wire("commit-result",[[426,155],[426,92]],"COMMIT",368,130,1700);
      return "Redis carries a task reference. Celery reads S3, then writes the result to PostgreSQL. The browser polls by job ID.";
    }
    boundary(320,35,192,245,"Model API");
    box(110,35,"Redis","",180);
    wire("read-task",[[110,56],[110,113]],"task ID",159,90);
    box(110,145,"Celery","route by task",180);
    for(const [i,name] of ["GPT-3.5","GPT-4"].entries()){
      const y=95+130*i;
      box(416,y,name,i?"complex":"routine",158);
      wire(i?"route-complex":"route-routine",[[200,145],[234,145],[234,y],[337,y]],"HTTPS",282,y-14,430+400*i);
    }
    store(110,272,"PostgreSQL","case tokens",184);
    wire("meter",[[110,177],[110,235]],"Σ tokens",168,213,1260,green);
    text(260,343,"EC2 / Docker Compose → S3 GET by key",muted);
    return "Proposed worker placement and token ledger. In 2023 routine tasks used GPT-3.5 and complex tasks used GPT-4.";
  }

  function capacity(j){
    if(j===0){
      boundary(171,35,339,250,"Shared EC2 · hypothesis");
      box(65,98,"Browser","poll",115);
      box(269,98,"API","slots busy",140,red);
      box(431,98,"Postgres","wait?",128);
      wire("read-state",[[123,98],[199,98]],"GET",151,79);
      wire("sql",[[339,98],[367,98]],"SQL",353,60,320);
      box(65,223,"Browser","upload",115);
      box(269,223,"Redis","page jobs",140);
      box(431,223,"Celery","CPU ↑",128,red);
      wire("upload-burst",[[123,223],[148,223],[148,153],[232,153],[232,130]],"POST",107,164,610,red);
      wire("job-ids",[[288,130],[288,191]],"IDs",314,167,880);
      wire("work",[[339,223],[367,223]],"tasks",367,179,1150);
      for(let i=0;i<6;i++)grow(rect(206+i*21,263,16,12,red),"saturate",880+i*120);
      result("Compare GET p95, SQL waits, queue age",red);
      return "Competing upload work can consume shared CPU. Measure request slots and database waits before adding capacity.";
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
          i?"GET J-07":"POST PDF",i?81:118,y-14,i*440);
        store(446,y,i?"PostgreSQL":"S3",i?"jobs":"scans",135);
        wire("shared-state-"+i,[[325,y],[378,y]],i?"SQL":"PUT",352,y-14,400+i*440);
      }
      result("A or B → Redis → Celery · IDs only");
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
      text(260,31,"J-07 / page 42 · attempts ≤ 3");
      wire("mark-gap",[[435,179],[435,199],[328,199],[328,222]],"persist",379,191,890,red);
      shift(box(260,254,"Manual review","p42 failed → ACK",245,red),"quarantine",0,-12,1170);
      result("p1…41 durable · J-07 partial");
      return "Persist a terminal gap before acknowledging the third failure. Keep other results.";
    }
    const delivery=["deliver",0,1,"J-07 / p42"];
    const events=[
      [delivery,["commit",1,2,"COMMIT K"],["saved",2,1,"durable",green],["interrupt",1,null,"crash · no ACK"]],
      [delivery,["early-ack",1,0,"ACK",red],["before-write",1,null,"crash · no write"]],
      [["redeliver",0,1,"retry p42"],["reuse",1,2,"SELECT K"],["found",2,1,"done · hit",green],["ack-after-commit",1,0,"ACK",green]]
    ];
    sequence(["Redis","Celery","PostgreSQL"],events[j],
      ["42 saved · redelivery possible","41 saved · p42 lost","1 row · 1 call in this replay"][j],j===2?green:red);
    return ["PostgreSQL commits before worker failure. No broker ACK.","Early ACK removes the task before any write.","ACK after commit. Redelivery finds the existing row and skips the provider."][j];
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
      trace(path("M21 141H494",red,2.5),"dense-top-one",430);
      trace(path("M100 193H215",green),"exclude-receipt",820);
      result("k = 1  →  plan only  →  abstain",red);
      return "Filter unauthorized and inactive rows first. The receipt is below the top-1 cutoff.";
    }
    if(j===1){
      text(112,30,"Dense top 3",blue);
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
      result("final k = 1  →  "+ranked[0].id+" · "+ranked[0].source.toLowerCase());
      return "Three hits include the receipt. Score the first two pairs and promote B to rank one.";
    }
    if(j===2){
      box(125,38,"Words + facts","",204);
      box(395,38,"Dense hits","",204);
      wire("fuse-span-a",[[125,59],[125,105],[159,105]],"IDs",100,94);
      wire("fuse-span-b",[[395,59],[395,105],[361,105]],"IDs",420,94);
      box(260,105,"Dedup span IDs","",200,blue);
      text(260,160,"Date · ranked sections + citations",ink);
      const spans=[520,720,640],scale=300/1880;
      for(const [i,budget] of [1168,5264].entries()){
        const y=183+i*90;
        text(10,y+22,i?"8K":"4K",ink,20,root,"start");
        let used=0;
        spans.forEach((size,k)=>{
          const fits=used+size<=budget;
          const x=62+scale*used,w=scale*size;
          const section=group(x,y);
          const bar=rect(0,0,w-2,32,k===1?red:blue,0,"none",section);
          if(fits){
            grow(bar,"pack-"+size,510+k*310);
            shift(text(w/2,23,String(size),paper,20,section),"place-token-count",0,-15,550+k*310);
            used+=size;
          }else{
            effect(bar,"drop-720",[{translate:"0 0",opacity:0},{opacity:1,offset:.2},
              {translate:"0 38px",opacity:0}],790,470);
            bar.setAttribute("opacity",0);
          }
        });
        if(!i)path("M"+(62+budget*scale)+" "+(y-5)+"v43",ink);
        text(504,y+23,i?"abstain":"drop 720",red,20,root,"end");
        text(62,y+60,used.toLocaleString("en-US")+" / "+budget.toLocaleString("en-US")+" tokens",muted,19,root,"start");
      }
      return "Merge by span ID. In the separate date replay 720 tokens exceed the remaining budget at 4K. The 8K prompt admits a conflict.";
    }
    box(96,51,"B · receipt","9 received",165);
    wire("ground-answer",[[179,51],[311,51]],"span B",245,36);
    box(408,51,"9 boxes","",185);
    shift(text(408,105,"[B] r1 / p42",green),"attach-citation",0,-22,520);
    shift(text(15,147,"B missing  →  abstain",red,20,root,"start"),"withhold",30,0,810);
    path("M13 166H506",line,1);
    text(16,201,"E2E p95",ink,20,root,"start");
    const x=167,scale=.34,target=x+600*scale;
    text(target,201,"600 ms limit",red,19);
    for(const [i,[setting,ms]] of [["Hybrid ∥",539],["Dense + 2",654],["Dense + 5",768]].entries()){
      const y=222+i*46;
      text(16,y+17,setting,ink,20,root,"start");
      grow(rect(x,y,ms*scale,21,ms<=600?green:blue),"latency-"+ms,580+i*210);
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
      text(255,155,"Δ D2 only",blue);
      result("D2/r1 → chunks → facts → cited drafts");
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
      text(396,284,"swap index",green);
      result("Current only · reject stale cache hits");
      return "Invalidate the old index, summary and answer. Admit only authorized IDs matching the current page.";
    }
    sequence(["Reviewer","API","PostgreSQL"],[
      ["reopen-r2",0,1,"open B@r2"],["compare-revision",1,2,"read active"],
      ["archive-approval",2,1,"r1 approval",red],["approval-gate",1,0,"409 stale",red]
    ],"History only · require approval for r2",red);
    return "The previous approval cannot authorize an export of the edited draft.";
  }

  function evaluation(j){
    if(j===0){
      text(260,28,"Hold out entire cases · freeze labels",ink);
      ["Quantity","Date","Place","Fee"].forEach((q,i)=>{
        const x=69+i*127;
        shift(box(x,92,q,i===3?"refuse":"cite",118,i===3?red:ink),"freeze-question",0,-25,i*110);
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
      result("Fee held 1/1 · all three settings");
      return "V10 counts. More retrieved gold pages can coincide with fewer supported answers.";
    }
    if(j===2){
      const stages=[16,Math.max(42+45,0),60,16,130,155];
      text(260,27,"Event 1 · "+stages.reduce((sum,ms)=>sum+ms,0)+" ms",muted);
      let offset=28;
      for(const [i,ms] of stages.entries()){
        const bar=rect(offset,42,ms-1,22,i===2?red:i%2?blue:muted);
        grow(bar,"stage-"+i,80*i,0,"X",240);
        offset+=ms;
      }
      text(260,94,"Pair deadline 60 ms · 20 rounds each");
      for(const [i,name] of ["Quantity","Date","Place","Fee"].entries()){
        const y=126+i*33;
        text(10,y+7,name,ink,20,root,"start");
        for(let k=0;k<20;k++){
          const cell=rect(115+19.7*k,y-10,14,20,red);
          shift(cell,"timeout",0,-12,500+k*48+i*50,280);
        }
      }
      shift(text(260,269,"80 / 80 timeouts → use scoped order",red),"restore-order",0,-15,1590);
      result("599 ms p95 · 67% supported",red);
      return "Discard all pair scores at timeout. These are 80 repeated timings and 60 answerable events.";
    }
    text(260,32,"V8 · correct answers / 4",muted);
    for(const [i,label] of ["Control","Challenger"].entries()){
      const y=95+74*i;
      text(13,y+8,label,ink,20,root,"start");
      for(let k=0;k<4;k++){
        const cell=rect(167+k*63,y-21,54,42,k<2+i?green:paper,0,line);
        if(k<2+i)grow(cell,"correct-"+i,i*430+k*85,0,"Y",390);
      }
      text(464,y+9,(2+i)+"/4",ink,24);
    }
    trace(path("M165 215H411",red,2.5),"veto",1020);
    shift(text(260,260,"+1 unsupported date",red,22),"flag-date",0,-25,1060);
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
      result(j?"A + B → 5 scores · 2 / 2 overlap":"Exact top 2 = {41, 42}");
      return "V11 bucket membership. Synthetic neighbor IDs for the quantity query. "+(j?"A misses 42. Both probes restore the reference.":"Compare all five to establish the reference.");
    }
    if(j===2){
      boundary(303,43,208,233,"Service boundary");
      store(106,103,"PostgreSQL","receipt r2",183);
      box(407,103,"Vector index","still r1",171,red);
      wire("replay-edit",[[198,90],[321,90]],"edit r2",259,77);
      wire("recheck-access",[[321,123],[198,123]],"IDs r1",259,150,620,red);
      wire("grant-check",[[106,140],[106,207]],"grant + rev",171,186,1040);
      box(106,239,"reject r1","",181,red);
      trace(path("M406 142V214",red,2),"measure-lag",700);
      shift(text(406,246,"wait for r2",red),"reject-stale-index",0,-20,1150);
      result("lag = searchable(r2) − commit(r2)");
      return "Recheck returned IDs in PostgreSQL. Wait for r2 or route to the source page.";
    }
    sequence(["Reviewer","API","Index"],[
      ["check-0",0,1,"edit → r2"],["check-1",1,2,"query C7"],
      ["check-2",2,1,"B@r1",red],["decision",1,0,"block stale",red]
    ],"Stop rollout → manual review",red);
    return "Replay during an update. Compare exact neighbors and latency. Never roll back current facts to satisfy an old citation.";
  }

  root.replaceChildren();
  const explanation=[intake,baseline,capacity,retry,retrieval,revision,evaluation,storage][slide](step);
  return explanation+" "+labels.join(" · ");
}
