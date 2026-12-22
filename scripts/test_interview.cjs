// Offline Pages simulation. Intercept the actual project path before any network I/O.
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const fs = require("node:fs");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {createHash} = require("node:crypto");
const root = path.resolve(__dirname, "..");
const site = "https://newdarwindev.github.io/stc-legal-ai-systems/";
const file = name => path.join(root,name);
const read = name => fs.readFileSync(file(name),"utf8");
const acts = {
  scope:["Timer starts","Which documents","Insufficient evidence"],
  budget:["20 M indexed","p95 ≤ 4 s","20 active calls"],
  contract:["202","GET /jobs","POST /questions"],
  paths:["Workers","Retriever","Shared model pool"],
  replace:["edit waits","Reserve edits","Retry","First click"],
  decide:["Blind review","Expect abstention","Trace slow requests","24 of 32"]
};
// Root without a hash now opens the retrieval edition (test_screening).
// Existing process hashes still select the original board on either entry.
for (const [name,digest] of Object.entries({
  "anchors.json":"9719c6570c2adefe65f12e0b10b56ed90219468cd3a2cb89654c998f2b83b0a2",
  "archive/owner-comments.json":"009d3d425c110ce57043730b4fdc45e9f87f50cc9c2c9f98502753f906a93387",
  "archive/timeline.json":"ec27f85d106b0173d0b5a5bb268d62e8ee730f94754f81518206825d6a6af594"
})) assert.equal(createHash("sha256").update(read(name)).digest("hex"),digest);
const script = "voice-over-first-principles.md";
const voice = fs.existsSync(file(script)) && read(script).split(/^### /m).slice(1);
if (voice) assert.equal(voice.length,6);
function inspect() {
  const svg = document.querySelector("#drawing");
  const {width,height} = svg.viewBox.baseVal;
  const issues=[],seen=[];
  if (document.documentElement.scrollWidth>innerWidth || document.documentElement.scrollHeight>innerHeight+1)
    issues.push("overflow "+document.documentElement.scrollHeight);
  // The cumulative board has many more strokes. Sample each once per state,
  // then check the same points against every label at the original spacing.
  const strokes=Array.from(svg.querySelectorAll("path[stroke]:not([stroke=none])"),line=>{
    const points=[], length=line.getTotalLength();
    for(let i=0;i<=length;i+=3)points.push(line.getPointAtLength(i));
    return points;
  });
  for (const t of svg.querySelectorAll("text")) {
    const b=t.getBBox(), text=t.textContent;
    if (b.x<0 || b.y<0 || b.x+b.width>width || b.y+b.height>height || t.getBoundingClientRect().height<11)
      issues.push("size "+text);
    for(const a of seen) if(Math.min(a.x+a.width,b.x+b.width)>Math.max(a.x,b.x) &&
        Math.min(a.y+a.height,b.y+b.height)>Math.max(a.y,b.y)) issues.push("overlap "+text);
    seen.push(b);
    for (const n of svg.querySelectorAll("rect")) {
      const a=n.getBBox();
      if (b.x+b.width<a.x || b.x>a.x+a.width || b.y+b.height<a.y || b.y>a.y+a.height) continue;
      if (b.x<a.x || b.x+b.width>a.x+a.width || b.y<a.y || b.y+b.height>a.y+a.height)
        issues.push("edge "+text);
    }
    for(const points of strokes){
      for(const p of points){
        if(p.x>b.x && p.x<b.x+b.width && p.y>b.y && p.y<b.y+b.height) {
          issues.push("line through "+text);break;
        }
      }
    }
  }
  return {issues,labels:svg.textContent,description:svg.getAttribute("aria-label"),
    title:document.querySelector("main h1").innerText,steps:document.querySelectorAll("#progress button").length,
    current:document.querySelector("#progress [aria-current]").title,
    source:document.querySelector("#sources a").href, motion:document.getAnimations().length};
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,
    args:process.env.CHROME_SINGLE_PROCESS?["--single-process","--in-process-gpu"]:[]});
  try {
    const page=await browser.newPage({hasTouch:true,reducedMotion:"reduce",offline:true});
    const errors=[],issues=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.route("**/*",route=>{
      const url=route.request().url();
      if (url.startsWith("file:")) return route.continue();
      const local=url.slice(site.length)||"index.html";
      if(!url.startsWith(site)||!fs.existsSync(file(local))) {
        errors.push(url);
        return route.abort();
      }
      return route.fulfill({path:file(local)});
    });
    const cdp=await page.context().newCDPSession(page);
    const key = k=>page.keyboard.press(k);
    const still = async()=>assert.equal(await page.evaluate(()=>document.getAnimations().length),0);
    for (const [width,height] of [[320,700],[390,844],[1366,768]]) {
      await page.setViewportSize({width,height});
      for(const entry of ["","presentation.html"]){
        const base=site+entry;
        await page.goto(base+"#scope");
        await page.waitForTimeout(450);
        assert.equal(page.url(),base+"#scope");
        await still();
        for(const [i,[id,labels]] of Object.entries(acts).entries()){
          await key(String(i+1));
          for(const [j,label] of labels.entries()) {
            const url=base+"#"+id+(j?"/"+(j+1):"");
            if(j)await key("ArrowRight");
            assert.equal(page.url(),url);
            const state=await page.evaluate(inspect);
            if(state.issues.length)issues.push([width,url,state.issues]);
            assert.ok(state.labels.includes(label)&&state.description.includes(label),url);
            assert.equal(state.steps,labels.length);
            assert.ok(state.current.startsWith("Step "+(j+1)+" · "));
            assert.equal(state.source,site+"retrospective.html#"+id);
            assert.equal(state.motion,0);
            if (voice) {
              const spoken = voice[i].split("\n").filter(line=>line.startsWith("["));
              const caption = await page.locator("#annotation").innerText();
              assert.equal(state.current, "Step "+(j+1)+" · "+caption);
              assert.equal(spoken.length,labels.length);
              assert.ok(spoken[j].startsWith("["+(j+1)+" · "+caption+"] “"),url);
            }
            if(voice && !j) {
              assert.equal(voice[i].split("\n")[0],`${i+1}. [${state.title}](${site}presentation.html#${id})`);
              assert.ok(voice[i].split("\n")[1].endsWith("]("+state.source+")"));
              assert.deepEqual([...voice[i].matchAll(/^\[(\d+) · .+?\] “.+”$/gm)].map(m=>+m[1]),labels.map((_,n)=>n+1));
            }
            await key("r"); await still();
            await page.reload();
            assert.equal((await page.evaluate(inspect)).labels,state.labels);
          }
          await key("Shift+r");assert.equal(page.url(),base+"#"+id);
          await page.locator("#progress button").last().tap();
          assert.equal(page.url(),base+"#"+id+"/"+labels.length);
        }
        await key("ArrowLeft");assert.equal(page.url(),base+"#decide/3");
        await page.goBack();assert.equal(page.url(),base+"#decide/4");
        await page.goForward();assert.equal(page.url(),base+"#decide/3");
        await key("Home");await page.locator("#scenes a").nth(3).tap();
        const swipe=async dx=>{
          const touch=(type,x)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:x?[{x,y:280}]:[]});
          await touch("touchStart",160);
          for(const n of [.3,.6,1]) await touch("touchMove",160+n*dx);
          await touch("touchEnd");
        };
        await swipe(-110);await page.waitForURL(base+"#paths/2",{timeout:1800});
        await swipe(110);await page.waitForURL(base+"#paths",{timeout:1800});
        await page.locator("#next").tap();await page.locator("#prev").tap();
        assert.equal(page.url(),base+"#paths");
        await page.emulateMedia({reducedMotion:"no-preference"});
        await key("r");
        assert.ok(await page.evaluate(()=>document.getAnimations().length));
        await page.emulateMedia({reducedMotion:"reduce"});
        await page.waitForFunction(()=>!document.getAnimations().length);
        await page.locator("#sources a").click();
        assert.equal(page.url(),site+"retrospective.html#paths");
      }
      await cdp.send("Emulation.setScriptExecutionDisabled",{value:true});
      await page.goto(site);
      await page.locator("noscript a").click();
      assert.equal(page.url(),site+"final-retrospective.html");
      assert.equal(await page.locator("article section").count(),8);
      assert.equal(await page.locator("article figure:visible").count(),6);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await cdp.send("Emulation.setScriptExecutionDisabled",{value:false});
      console.log(width,"· both entries, 20 states each, history, keyboard, touch, static fallback");
    }
    for (const [i,id] of Object.keys(acts).entries()){
      await page.goto(site+"retrospective.html#"+id);
      assert.equal(await page.locator(":target").count(),1);
      const h=await page.locator(":target h2").innerText();
      if(voice)assert.ok(voice[i].includes("Prose: ["+h+"]"));
      await page.locator(":target .act-link").click();
      assert.equal(page.url(),site+"presentation.html#"+id);
    }
    for(const [before,after] of [
      ["#s05-3","legacy.html#s05-3"],["#doc-gate-4","archive-board.html#doc-gate-4"],
      ["presentation.html#veto/2","archive-talk.html#veto/2"],
      ...[...read("archive-article.html").matchAll(/ id="([^"]+)"/g)].map(([,id])=>
        ["retrospective.html#"+id,"archive-article.html#"+id])]){
      await page.goto(site+before,{waitUntil:"commit"});
      await page.waitForURL(site+after,{timeout:3000});
    }
    await page.goto(pathToFileURL(file("index.html")).href+"#replace/4");
    assert.match(await page.locator("#drawing").textContent(),/First click/);
    await page.locator('footer a[href="history.html"]').click();
    for(const href of await page.locator("a").evaluateAll(links=>links.map(l=>l.href)))assert.ok(fs.existsSync(new URL(href)),href);
    assert.deepEqual(errors,[]);
    assert.deepEqual(issues,[]);
    console.log("PASS SVG geometry, article links, old routes and catalogs"+(voice?", narration":""));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
