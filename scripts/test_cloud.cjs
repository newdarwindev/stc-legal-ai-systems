// Use installed playwright-core and Chromium. Serve the real project files
// through Playwright's offline request handler, as in test_interview.cjs.
const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright-core");
const root = path.resolve(__dirname,"..");
const site = "http://localhost/stc-legal-ai-systems/";
const board = site + "cloud.html";
const article = site + "cloud-retrospective.html";
const acts = ["region","intake","recovery","capacity","query","release"];
const fragments = acts.flatMap(id=>[1,2,3].map(n=>"#"+id+"/"+n));
const cues = [
  "Semantic retrieval","Public ALB","EC2 · API B",
  "Regional S3","RDS PostgreSQL","Managed Redis",
  "Commit → ACK","1 writer + standby","Lease expiry",
  "20M passages","Provider 40","Buy quota",
  "EC2 · Query","1,200 + 600 = 1,800","Mean 24 in flight",
  "Release gates","Paired snapshots","Breach → roll back"
];

// Keep references in the browser, including detached groups during reversal.
function remember() {
  const svg=document.querySelector("#drawing");
  const matrix=()=>{
    const {a,b,c,d,e,f}=svg.getScreenCTM();
    return [a,b,c,d,e,f].join();
  };
  const original=matrix();
  const snapshot=g=>Array.from(g.children,c=>JSON.stringify(c.getBBox())).join();
  const groups=Array.from(svg.children,g=>({
    g,markup:g.innerHTML,bounds:snapshot(g),nodes:Array.from(g.children)
  }));
  const edits=[];
  new MutationObserver(changes=>edits.push(...changes)).observe(svg,{
    subtree:true,childList:true,characterData:true
  });
  let previous=groups.length;
  window.prefix=n=>{
    if(svg!==document.querySelector("#drawing") || svg.children.length!==n ||
      svg.getAttribute("viewBox")!=="0 0 1260 536") throw Error("Board replaced or resized");
    if(innerWidth>1000 && original!==matrix()) throw Error("Camera moved");
    for(const edit of edits.splice(0)) {
      if(edit.target!==svg || [...edit.addedNodes,...edit.removedNodes].some(g=>
          +g.dataset.cue<=Math.min(n,previous))) throw Error("Prefix detached or edited");
    }
    previous=n;
    for(let i=0;i<n;i++) {
      const {g,markup,bounds,nodes}=groups[i];
      if(g!==svg.children[i] || +g.dataset.cue!==i+1 || g.innerHTML!==markup ||
        g.hasAttribute("data-current")!==(i===n-1) || snapshot(g)!==bounds ||
        nodes.some((c,j)=>g.children[j]!==c)) throw Error("Changed group "+(i+1));
    }
    const rect=id=>document.querySelector(id).getBoundingClientRect();
    const canvas=rect("#canvas");
    const visible=t=>{
      const r=t.getBoundingClientRect();
      return r.left>=canvas.left && r.top>=canvas.top && r.right<=canvas.right &&
        r.bottom<=canvas.bottom && r.height>=11;
    };
    const labels=Array.from(svg.lastElementChild.querySelectorAll("text"));
    if(!labels.some(visible) || (innerWidth>1000 && !Array.from(svg.querySelectorAll("text")).every(visible)))
      throw Error("Missing or small label at "+n);
    if(document.documentElement.scrollWidth>innerWidth || document.documentElement.scrollHeight>innerHeight+1 ||
        rect("figcaption").top<canvas.bottom || rect("figcaption").bottom>rect("footer").top ||
        (innerWidth<=1000 && rect("figcaption").bottom>rect("#controls").top) ||
        rect("h1").bottom>rect(innerWidth<=1000?"#camera":"#canvas").top)
      throw Error("Layout overflow at "+n);
    return svg.innerHTML;
  };
  return groups.map(({g})=>g.textContent);
}

// Check the final drawing, which contains every label and route of each prefix.
function inspectBoard() {
  const board=document.getElementById("drawing");
  const labels=Array.from(board.querySelectorAll("text")), issues=[];
  for(const t of labels) {
    const b=t.getBBox(), end=b.x+b.width;
    if(b.x<0 || b.y<0 || end>1260 || b.y+b.height>536) issues.push("outside "+t.textContent);
    for(const n of board.querySelectorAll("rect,text")){
      if(n===t)continue;
      const a=n.getBBox();
      if(end<=a.x || b.x>=a.x+a.width || b.y+b.height<=a.y || b.y>=a.y+a.height)continue;
      if(n.tagName==="text" || b.x<a.x+1 || end>a.x+a.width-1 || b.y<a.y || b.y+b.height>a.y+a.height)
        issues.push(n.tagName+" "+t.textContent+" "+n.textContent);
    }
  }
  for(const path of board.querySelectorAll("path:not(.highlight)")){
    const pts=[],m=board.getScreenCTM().inverse().multiply(path.getScreenCTM());
    for(let i=0;i<path.getTotalLength();i++) pts.push(path.getPointAtLength(i).matrixTransform(m));
    for(const t of labels){
      const b=t.getBBox();
      if(pts.some(p=>p.x>b.x&&p.x<b.x+b.width&&p.y>b.y&&p.y<b.y+b.height))
        issues.push("path through "+t.textContent);
    }
  }
  return issues;
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,
    args:process.env.CHROME_SINGLE_PROCESS?["--single-process","--in-process-gpu"]:[]});
  try {
    const page=await browser.newPage({offline:true,reducedMotion:"reduce",hasTouch:true});
    const errors=[];
    page.on("pageerror",e=>errors.push(String(e)));
    page.on("requestfailed",r=>errors.push(r.url()));
    await page.route("**/*",route=>{
      const url=route.request().url();
      if(url.startsWith("file:"))return route.continue();
      const file=url.slice(site.length);
      if(!url.startsWith(site) || !/^[\w.-]+\.(html|js|css)$/.test(file))return route.abort();
      return route.fulfill({path:path.join(root,file)});
    });
    const key=k=>page.keyboard.press(k);
    const still=async()=>assert.equal(await page.evaluate(()=>document.getAnimations().length),0);
    const inspect=n=>page.evaluate(n=>window.prefix(n),n);
    const tap=selector=>page.locator(selector).tap();
    await page.goto(site+"presentation.html");
    await page.locator('a[href="cloud.html"]').click();
    assert.equal(page.url(),board);
    const first=await page.locator("#drawing").textContent();
    for(const label of ["Reported","EC2 + Docker Compose","API and Celery","S3","Redis","PostgreSQL","Model API","Semantic retrieval"])
      assert.ok(first.includes(label),label);
    assert.doesNotMatch(first,/ALB|Multi-AZ|NAT|RDS|VPC|Managed/);
    assert.equal(await page.locator("#drawing [data-route]").count(),0);
    assert.equal(await page.locator("#scenes a").count(),6);
    for(const [width,height] of [[1366,768],[390,844]]) {
      await page.setViewportSize({width,height});
      await page.emulateMedia({reducedMotion:"reduce"});
      await page.goto(board+"#release/3");
      await page.reload();
      const saved=await page.evaluate(remember);
      assert.equal(saved.length,18);
      cues.forEach((s,i)=>assert.ok(saved[i].includes(s),s));
      assert.deepEqual(await page.evaluate(inspectBoard),[]);
      const states=[];
      await key("Home");
      for(let i=0;i<18;i++){
        if(i)await key("ArrowRight");
        assert.equal(page.url(),board+fragments[i]);
        states.push(await inspect(i+1));
        const id=acts[Math.floor(i/3)];
        assert.equal(await page.locator("#sources a").getAttribute("href"),"cloud-retrospective.html#"+id);
        assert.equal(await page.locator("#progress button").count(),3);
        assert.equal(await page.locator("#counter").innerText(),"Step "+(i%3+1)+"/3");
        assert.equal(await page.locator("#progress [aria-current]").getAttribute("title"),
          "Step "+(i%3+1)+" · "+await page.locator("#annotation").innerText());
        assert.equal(await page.locator("#status").innerText(),i?"Reference design · Illustrative":"Reported components");
        await key("r");await still();
        assert.equal(await inspect(i+1),states[i]);
      }
      for(let i=16;i>=0;i--){
        await key("ArrowLeft");
        assert.equal(await inspect(i+1),states[i]);
      }
      if(width===390) {
        await tap("#focus");
        assert.ok(await page.locator("#canvas").evaluate(c=>c.scrollLeft>300));
        await tap("#fit");
        assert.ok(await page.evaluate(()=>drawing.clientWidth<=canvas.clientWidth && drawing.clientHeight<=canvas.clientHeight));
        await tap("#canvas");
        assert.equal(await page.locator("#pan").getAttribute("aria-pressed"),"true");
        const offset=()=>page.locator("#canvas").evaluate(c=>c.scrollLeft);
        const x=await offset();
        await page.mouse.move(245,380);
        await page.mouse.down();
        await page.mouse.move(120,380,{steps:5});
        await page.mouse.up();
        assert.ok(await offset()>x+80);
        await tap("#focus");
        assert.equal(await offset(),0);
        const cdp=await page.context().newCDPSession(page);
        const touch=(type,x)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:x?[{x,y:335}]:[]});
        await touch("touchStart",260);
        for(const x of [230,195,170,130])await touch("touchMove",x);
        await touch("touchEnd");
        await page.waitForURL(board+"#region/2",{timeout:2000});
      }
      for(const [i,id] of acts.entries()) {
        await key(String(i+1));
        assert.equal(page.url(),board+"#"+id+"/1");
        await page.locator("#progress button").last().tap();
        assert.equal(page.url(),board+"#"+id+"/3");
        await key("Shift+r");
        assert.equal(page.url(),board+"#"+id+"/1");
      }
      await page.locator("#scenes a").nth(1).tap();
      await tap("#next");
      await page.goBack();
      assert.equal(page.url(),board+"#intake/1");
      await page.goForward();
      assert.equal(page.url(),board+"#intake/2");
      await page.emulateMedia({reducedMotion:"no-preference"});
      await key("Home");
      for(let i=0;i<18;i++){
        await key(i?"PageDown":"r");
        const targets=await page.evaluate(()=>document.getAnimations().map(a=>a.effect.target.closest("[data-cue]").dataset.cue));
        assert.ok(targets.length && targets.every(t=>+t===i+1));
      }
      await key("End");
      await tap("#next");
      assert.equal(page.url(),board+"#region/1");
      await key("2");
      await tap("#replay");
      assert.ok(await page.evaluate(()=>document.getAnimations().some(a=>a.effect.target.dataset.route==="signed-put")));
      await page.emulateMedia({reducedMotion:"reduce"});
      await page.waitForFunction(()=>document.getAnimations().length===0);
      for(const [i,fragment] of fragments.entries()) {
        await page.goto(board+fragment);
        await page.reload();
        await still();
        assert.equal(await page.locator("#drawing").innerHTML(),states[i],fragment);
      }
      console.log("PASS",width,height,"· 18 prefixes, geometry, reversal, cold links, controls and motion");
    }
    for(const id of acts) {
      await page.goto(board+"#"+id+"/3");
      await page.locator("#sources a").click();
      assert.equal(page.url(),article+"#"+id);
      assert.equal(await page.locator("section:target").count(),1);
      for(let i=1;i<=3;i++) {
        const fragment="#"+id+"/"+i;
        await page.locator('section:target a[href="cloud.html'+fragment+'"]').click();
        assert.equal(page.url(),board+fragment);
        assert.equal(await page.locator("#drawing > g").count(),fragments.indexOf(fragment)+1);
        await page.goBack();
      }
    }
    await page.goto(pathToFileURL(path.join(root,"cloud.html")).href+"#release/3");
    assert.equal(await page.locator("#drawing > g").count(),18);
    assert.deepEqual(errors,[]);
    console.log("PASS process board entry, phone Fit, Focus, drag and swipe, 6 section links, 18 return links, file entry");
  } finally { await browser.close() }
})().catch(error=>{ console.error(error);process.exitCode=1 });
