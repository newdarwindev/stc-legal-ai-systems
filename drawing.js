// All coordinates are in the SVG's own space. Redraw the same argument in a
// narrower composition on phones. Only the ink introduced by this step moves.
function drawInterview(scene, step, mobile) {
  const w = mobile ? 400 : 1000, height = mobile ? 350 : 300, mid = w/2;
  const ink = "#1b3241", green = "#00745e", wash = "#e2f7ef", muted = "#526979";
  const rust = "#a64221", peach = "#fff0e5";
  const notes = [];
  let marks = "";
  function text(x,y,label,size=22,color=ink,weight=550,anchor="middle",font="system-ui, sans-serif") {
    notes.push(label);
    return `<text x="${x}" y="${y}" fill="${color}" text-anchor="${anchor}" font-family="${font}" font-weight="${weight}" font-size="${size}">${label}</text>`;
  }
  function path(d,color=ink,width=2,fill="none") {
    return `<path class="trace" pathLength="1" d="${d}" fill="${fill}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  const arrow = (x,y,end,color=green) => path(`M${x} ${y}H${end}m-9 -6 9 6-9 6`,color,2.5);
  const down = (x,y,end) => path(`M${x} ${y}V${end}m-6 -8 6 8 6-8`,green,2.5);
  function rect(x,y,width,h,stroke=ink,fill="white",r=9) {
    return `<rect x="${x}" y="${y}" width="${width}" height="${h}" rx="${r}" stroke="${stroke}" stroke-width="2" fill="${fill}"/>`;
  }
  function layer(at,fn) {
    if (step >= at) marks += `<g class="${at===step?"new":"prior"}">${fn()}</g>`;
  }
  function box(cx,y,width,name,type="",size=mobile?17:22) {
    const stroke = type==="focus"?green:type==="warn"?rust:ink;
    return rect(cx-width/2,y-26,width,52,stroke,type==="focus"?wash:type==="warn"?peach:"white")
      +text(cx,y+7,name,size,stroke,610);
  }
  // Left to right decisions. In portrait the explanation sits below its premise.
  function pair(row,left,right,warning=false) {
    const y = mobile ? 41+row*111 : 58+row*92;
    const accent = warning?rust:green;
    if (mobile) return text(200,y-4,left,20,ink,600)
      +path(`M22 ${y+9}v24h26m-7-6 7 6-7 6`,accent)
      +text(211,y+40,right,19,accent,620);
    return text(385,y+7,left,23,ink,560,"end")+arrow(422,y,536,accent)
      +text(570,y+7,right,23,accent,620,"start");
  }
  if (scene==="scope" && !step) {
    const x=mobile?40:565, y=mobile?142:54, qx=mobile?24:63, qy=mobile?9:89;
    layer(0,()=>path(`M${qx+20} ${qy}h310q20 0 20 20v42q0 20-20 20H${qx+61}l-28 21 3-21h-16q-20 0-20-20v-42q0-20 20-20Z`,ink,2.5,"white")
      + text(qx+175,qy+49,"When does coverage start?",mobile?21:23,ink,580)
      + (mobile?path("M325 100Q349 105 331 126m-1-13 1 13 13-2",green,3):
          path("M440 139Q491 97 545 133m-17 1 17-1-8-15",green,3))
      + rect(x+22,y-19,313,190,muted,"#edf3f4")
      + rect(x+11,y-10,313,190,muted,"white")
      + rect(x,y,313,190,ink)
      + text(x+23,y+36,"POLICY",16,muted,650,"start","monospace")
      + text(x+289,y+36,"p. 8",17,muted,600,"end","monospace")
      + path(`M${x+24} ${y+58}h246m-246 18h190m-190 68h264m-264 18h160`,"#cddadd",5)
      + path(`M${x+18} ${y+96}l278-3-2 33-276 2Z`,"none",0,"#bff2dd")
      + text(x+156,y+117,"Coverage starts on delivery.",19,green,650));
  } else if (scene==="scope" && step===1) {
    layer(1,()=>pair(0,"Which documents?","One authorized collection")
      +pair(1,"How fresh?","Last published revision")
      +pair(2,"How precise?","Open the exact passage"));
  } else if (scene==="scope") {
    layer(2,()=>pair(0,"When does coverage start?","On delivery · policy, p. 8")
      +pair(1,"What day was delivery?","Insufficient evidence",true)
      +pair(2,"Scope","Upload → ask → verify"));
  } else if (scene==="budget") {
    layer(0,()=>pair(0,"1 M docs × 10 pages/doc","10 M pages")
      +pair(1,"10 M pages × 2 passages/page","20 M indexed passages"));
    if (step===1) layer(1,()=>pair(2,"Complete response","p95 ≤ 4 s"));
    if (step===2) layer(2,()=>pair(2,"10 calls/s × 2 s mean","20 active calls on average"));
  } else if (scene==="contract") {
    layer(0,()=>pair(0,"POST /documents","202 · job ID + revision"));
    layer(1,()=>pair(1,"GET /jobs/{id}","queued → ready or failed"));
    layer(2,()=>pair(2,"POST /questions","claims + cites or abstain"));
  } else if (scene==="paths") {
    const cols=mobile?[61,200,339]:[160,500,840], width=mobile?110:214;
    const y=mobile?58:55, z=mobile?215:194;
    const [a,b,c]=cols;
    const join=(i,v)=>arrow(cols[i]+width/2+4,v,cols[i+1]-width/2-4);
    const tag=(x,v,t)=>text(x,v,t,mobile?16:18,muted,570);
    layer(0,()=>tag(a,y-36,"Ingest")+tag(c,y-36,"Publish")
      +box(a,y,width,"API")+join(0,y)+box(b,y,width,"Queue")+down(b,y+29,y+49)
      +box(b,y+79,width,"Workers")+path(`M${b+width/2+3} ${y+79}H${(b+c)/2}V${y}H${c-width/2-3}m-8-6 8 6-8 6`,green,2.5)+box(c,y,width,"Index","focus")
      +down(a,y+30,y+51)+box(a,y+81,width,"Store")+join(0,y+80));
    layer(1,()=>tag(a,z+7,"Serve →")+down(c,y+30,z-31)
      +box(c,z,width,"Retriever","focus")+box(b,z,width,"Ask API")
      +join(1,z));
    layer(2,()=>down(c,z+30,z+43)+box(c,z+72,width,"Model","focus")
      +path(`M${c-width/2-5} ${z+72}H${b}V${z+31}m-6 9 6-9 6 9`,green,2.5)
      +text(mobile?96:228,z+79,"Check cited IDs",mobile?17:21,green,630));
  } else if (scene==="replace") {
    const col=mobile?[64,200,336]:[165,500,835], width=mobile?110:215;
    const y=mobile?60:50, pitch=mobile?111:99;
    function lane(i,names,types) {
      const v=y+pitch*i;
      return col.map((x,j)=>(j?arrow(col[j-1]+width/2+3,v,x-width/2-3):"")
        +box(x,v,width,names[j],types[j])).join("");
    }
    if (!step) layer(0,()=>lane(0,["Bulk","Bulk","Edit v2"],["","","warn"])
      +text(mid,y+72,"One queue · edit waits",mobile?20:24,rust,600)
      +lane(2,["Ask","Read v1","Delivery"],["","focus","focus"]));
    if (step===1) layer(1,()=>lane(0,["Bulk","Pool","Index"],[])
      +lane(1,["Edit v2","Reserved","Stage v2"],["focus","focus","focus"])
      +lane(2,["Ask","Read v1","Delivery"],[]));
    if (step===2) layer(2,()=>lane(0,["Write v2","Crash","Retry"],["","warn","warn"])
      +text(mid,y+pitch-9,"Same document + revision + span",mobile?19:26,ink,600)
      +text(mid,y+pitch+26,"One passage in the index",mobile?19:23,green,600)
      +lane(2,["Ask","Read v1","Delivery"],[]));
    if (step===3) layer(3,()=>lane(0,["Old read","Pin v1","Delivery"],[])
      +lane(1,["v2 ready","Publish","Live v2"],["focus","focus","focus"])
      +lane(2,["New read","Pin v2","Payment"],["","focus","focus"]));
  } else {
    if (step<2) {
      layer(0,()=>pair(0,"“Coverage starts on delivery.”","Claim · on delivery")
        +pair(1,"Independent review","Does the source support it?"));
      layer(1,()=>pair(2,"Remove that line","Expect abstention",true));
    }
    if (step===2) layer(2,()=>pair(0,"End to end · p95 ≤ 4 s","Measure under load")
      +pair(1,"Search slow?","Trace index reads")
      +pair(2,"Generation slow?","Separate wait from service"));
    if (step===3) layer(3,()=>pair(0,"12 calls/s × 2 s mean","24 of 32 slots · 75%")
      +pair(1,"Model queue growing?","Add inference slots")
      +pair(2,"Read contention instead?","Replicate the index"));
  }
  return {height,marks,description:notes.join(" · ")};
}
