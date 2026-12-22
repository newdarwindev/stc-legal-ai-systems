// Exercise default playback, in addition to the retained-node checks in test_cumulative.
const assert = require("node:assert/strict");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright-core");
const root = pathToFileURL(__dirname + "/../");
const url = name => new URL(name,root).href;

// Run in Chromium so paths, glyphs and text bounds use the actual rendering engine.
function inspectDrawing(svg) {
  const issues = [], boxes = [];
  const {width,height} = svg.viewBox.baseVal;
  const all = selector => Array.from(svg.querySelectorAll(selector));
  for (const label of all("text")) {
    const b = label.getBBox(), name = label.textContent;
    if (!name || b.x<1 || b.y<1 || b.x+b.width>width-1 || b.y+b.height>height-1 ||
        label.getBoundingClientRect().height<10) issues.push("bounds "+name);
    for (const a of boxes) {
      if (Math.min(a.x+a.width,b.x+b.width)+1>Math.max(a.x,b.x) &&
          Math.min(a.y+a.height,b.y+b.height)+1>Math.max(a.y,b.y))
        issues.push("crowding "+a.name+" / "+name);
    }
    boxes.push({x:b.x,y:b.y,width:b.width,height:b.height,name});
  }
  for (const path of all("path")) {
    const style = getComputedStyle(path);
    if (style.stroke==="none") continue;
    const r = parseFloat(style.strokeWidth)/2;
    const length = path.getTotalLength();
    for(let i=0;i<=length;i+=1) {
      const p=path.getPointAtLength(i);
      const hit=boxes.find(b=>p.x>b.x-r && p.x<b.x+b.width+r && p.y>b.y-r && p.y<b.y+b.height+r);
      if (hit) { issues.push("stroke touches "+hit.name); break }
    }
  }
  const rates=all("[data-stage]").map(row=>{
    const {x,y,width,height}=row.getBBox();
    const rate=boxes.find(t=>t.x>x+width && t.y<y+height && t.y+t.height>y && /^\d+$/.test(t.name));
    return [row.dataset.stage,+rate?.name,x,width,y,y+height];
  });
  if (rates.length) {
    const [line]=all("[data-limit]");
    const mark=line.getBBox(), min=Math.min(...rates.map(r=>r[1]));
    for(const [,n,x,w,top,bottom] of rates) {
      if (x!==rates[0][2] || Math.abs(x+w*min/n-mark.x)>.01 ||
          mark.y>=top || mark.y+mark.height<=bottom || +line.dataset.limit!==min)
        issues.push("limit or scale at "+n);
    }
  }
  const meter=all("rect[data-meter], [data-meter] rect").map(r=>r.getBBox().width);
  const join=svg.querySelector("[data-join]");
  if(join) {
    const pool=boxes.find(t=>t.name==="Shared model pool");
    const {cx,cy}=join;
    const routes=all("[data-route]");
    if (routes.length!==2 || pool.x+pool.width>=cx.baseVal.value) issues.push("pool placement");
    for (const path of routes) {
      const p=path.getPointAtLength(path.getTotalLength());
      if (p.x!==cx.baseVal.value || p.y!==cy.baseVal.value) issues.push("routes do not meet");
    }
    if (routes[0].getBBox().y>=routes[1].getBBox().y) issues.push("collapsed fork");
    const nodes=["File store","Job queue","Revision records","Workers","Passage index"]
      .map(name=>boxes.find(t=>t.name===name));
    const boundary=svg.querySelector("[stroke-dasharray]").getBBox().x;
    if (nodes.some((b,i)=>i && b.x<=nodes[i-1].x+nodes[i-1].width) ||
        nodes[2].x+nodes[2].width>=boundary || boundary>=nodes[3].x) issues.push("state boundary");
  }
  return {issues,rates:rates.map(r=>r.slice(0,2)),meter,labels:boxes.map(t=>t.name).join(" ")};
}
function checkScale(drawings) {
  const [{rates}] = drawings.filter(d=>d.rates.length);
  assert.deepEqual(rates,[["OCR",80],["Model",40000/1000],["DB",90]]);
  const limit=Math.min(...rates.map(r=>r[1]));
  assert.equal(Math.min(rates[0][1]*2,rates[1][1],rates[2][1]),limit);
  const pressure=60-limit;
  const text=drawings.map(d=>d.labels).join(" ");
  for (const fact of ["1M docs","10 pages","600 open pages","1,200 + 600 = 1,800",
    "2,000","32 slots","60 in − "+limit+" out = +"+pressure+" pages/min",600/pressure+" min"])
    assert.ok(text.includes(fact),fact);
  assert.match(text,/synthetic.*pages\/min/i);
  const docs=+text.match(/(\d+)M docs/)[1];
  const pages=+text.match(/× (\d+) pages/)[1];
  const splits=+text.match(/(\d+) (?:passages \/|per) page/)[1];
  const indexed=+text.match(/(\d+) ?M(?: indexed passages| Retriever)/)[1];
  assert.equal(splits,2);
  assert.equal(indexed,docs*pages*splits);
  const [{meter}] = drawings.filter(d=>d.meter.length);
  assert.deepEqual(meter.map(n=>Math.round(2000*n/meter.reduce((a,b)=>a+b))),[1200,600,200]);
}
function inspectStep() {
  const current=document.querySelector("#drawing [data-current]");
  const rect=id=>document.querySelector(id).getBoundingClientRect();
  const canvas=rect("#canvas"),issues=[];
  if (rect("h1").bottom>canvas.top || rect("figcaption").top<canvas.bottom-1 ||
      rect("#controls").bottom>innerHeight || document.documentElement.scrollWidth>innerWidth)
    issues.push("page layout");
  if(innerWidth<=760 && (rect("figcaption").bottom>rect("#controls").top ||
      rect("h1").bottom>rect("#camera").top)) issues.push("phone controls");
  // Every new label must be reachable in full through the step's focus stops.
  const unseen=new Set(current.querySelectorAll("text"));
  const stops=innerWidth<=1000 ? JSON.parse(current.dataset.views).length : 1;
  for(let i=0;i<stops;i++) {
    for(const t of unseen) {
      const b=t.getBoundingClientRect();
      if(b.x>=canvas.x && b.right<=canvas.right && b.y>=canvas.y && b.bottom<=canvas.bottom)
        unseen.delete(t);
    }
    if(stops>1) document.querySelector("#focus").click();
  }
  return [current.dataset.cue,...issues,...Array.from(unseen,t=>t.textContent)];
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,
    args:process.env.CHROME_SINGLE_PROCESS?["--single-process","--in-process-gpu"]:[]});
  try {
    const page=await browser.newPage({offline:true,hasTouch:true});
    const problems=[];
    page.on("pageerror",e=>problems.push(e.message));
    for (const [width,height] of [[1280,720],[390,844],[360,740],[320,700]]) {
      await page.setViewportSize({width,height});
      for(const entry of ["index.html","presentation.html"]) {
        await page.goto(url(entry+"#scope"));
        for(let n=1;n<=20;n++) {
          const [cue,...issues]=await page.evaluate(inspectStep);
          assert.equal(+cue,n);
          if(issues.length) problems.push([entry,width,n,...issues]);
          if(n<20) await page.locator("#next").click();
        }
        assert.equal(page.url(),url(entry+"#decide/4"));
        const board=await page.locator("#drawing").evaluate(inspectDrawing);
        checkScale([board]);
        const q=10, mean=2, active=q*mean, busy=active*1.2;
        for(const fact of ["Blind review · A/B","Tokens / answer","Direct evidence","Conflict · +1 check","No support → abstain",
          "40k tokens/min ÷ 1k/page","2× OCR → still 40/min","Durable","Replaceable",
          "10 questions/s × 2 s mean",active+" active calls / 32 slots","Target · API p95 ≤ 4 s",
          "20% second calls → "+busy+" of 32 slots · "+busy/32*100+"%","Wait ↑ & p95 > 4 s?"])
          assert.ok(board.labels.includes(fact),fact);
        if(board.issues.length) problems.push([entry,width,...board.issues]);
        await page.locator("#next").click();
        assert.equal(page.url(),url(entry+"#scope"));
      }
      await page.goto(url("retrospective.html"));
      const figures=[];
      for (const svg of await page.locator("article figure svg").all()) {
        const figure=await svg.evaluate(inspectDrawing);
        if(figure.issues.length) problems.push(["article",width,...figure.issues]);
        figures.push(figure);
      }
      assert.equal(figures.length,3);
      checkScale(figures);
      assert.deepEqual(await page.locator("figcaption a").evaluateAll(links=>links.map(a=>a.hash)),
        ["#paths","#paths/3","#replace"]);
      const article=await page.locator("article").innerText();
      for(const fact of ["same revision and retrieved passages","clean text, noisy scans, conflicting passages and unanswerable questions",
        "exact quote match","unsupported-answer rate","false abstention rate","tokens per answered question",
        "2,000 tokens per question","4-second p95 target","without slot wait","Hold capacity when p95 meets target",
        "20M indexed passages","20 active calls","4 seconds at p95","12 calls/s",
        "24 of 32 slots","75%","60,000 tokens/min","40,000 tokens/min","1,000 tokens per page"])
        assert.ok(article.includes(fact),fact);
    }
    await page.goto(url("history.html"));
    const refs=await page.locator('a[href^="archive-article.html#"]').evaluateAll(links=>links.map(a=>a.hash));
    assert.deepEqual(refs,["#cloud-title","#quota-title","#pools-title"]);
    await page.goto(url("archive-article.html"));
    for(const ref of refs) assert.equal(await page.locator(ref).count(),1);
    await page.goto(url("archive/cumulative/presentation.html#decide/4"));
    assert.equal(await page.locator("#drawing [data-cue]").count(),20);
    await page.locator("#sources a").click();
    assert.equal(page.url(),url("archive/cumulative/retrospective.html#decide"));
    await page.goto(url("archive/cumulative/retrospective.html#cloud-title"),{waitUntil:"commit"});
    await page.waitForURL(url("archive-article.html#cloud-title"),{timeout:3000});
    assert.deepEqual(problems,[]);
    console.log("PASS default playback, focus coverage, state boundary, route join, meters, capacity, geometry and archive");
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
