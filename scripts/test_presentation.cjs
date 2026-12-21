// Run offline with the same Chromium and playwright-core as test_board.cjs.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const {createHash} = require("node:crypto");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright-core");
const base = pathToFileURL(__dirname + "/../presentation.html").href;
const article = new URL("retrospective.html",base);
const hash = data => createHash("sha256").update(data).digest("hex");

// Frozen main dbe4c5e. Include all seven figures in this comparison.
const body = fs.readFileSync(article,"utf8")
  .replace(' · <a href="presentation.html">Open the presentation</a>',"")
  .replace('<h1 id="workload">',"<h1>")
  .replace(/<h2 id="(?:cloud|chatops|evaluation|rollout)">/g,"<h2>");
assert.equal(hash(body),"8f7b4d618d0f069ed8d0b43a2117791ffdd651380860ac43efa1343fb5a2002c");
assert.equal(hash(fs.readFileSync(__dirname + "/../anchors.json")),
  "9719c6570c2adefe65f12e0b10b56ed90219468cd3a2cb89654c998f2b83b0a2");

const scenes = {
  cloud:["API","S3","Celery","Results|Structured results"],
  recovery:["Pending","one saved result","Scan D","429","GPT-3.5"],
  chatops:["stage","Inspect progress","Retry pending","Recheck","receipt"],
  review:["Gave","Recorded","B recorded","invented facts"],
  evaluation:["Sealed test","Held-out revision","Source IDs","Grounding","Shuffled pair","Context packing","95th percentile"],
  veto:["1/1","Heading cut","Grounding 0","1 new critical error"],
  rollout:["No client exports","disagreements","Keep current","Start small"]
};
const routes = Object.entries(scenes).flatMap(([id,checks])=>checks.map((label,index)=>({
  url:base+"#"+id+(index?"/"+(index+1):""),label,index,id
})));
const sources = new Set();
function inspect() {
  const svg=document.getElementById("drawing");
  const {width,height}=svg.viewBox.baseVal;
  const seen=[], issues=[];
  for(const el of svg.querySelectorAll("text")) {
    const {x,y,width:w,height:h}=el.getBBox();
    if(x<0||x+w>width||y<0||y+h>height||el.getBoundingClientRect().height<11)
      issues.push("clipped or small "+el.textContent);
    for(const other of seen){
      if(Math.min(x+w,other.x+other.w)-Math.max(x,other.x)>1 &&
         Math.min(y+h,other.y+other.h)-Math.max(y,other.y)>1)
        issues.push(other.label+" overlaps "+el.textContent);
    }
    seen.push({x,y,w,h,label:el.textContent});
  }
  if(document.documentElement.scrollWidth>innerWidth||
      document.documentElement.scrollHeight>innerHeight+1)issues.push("viewport");
  if(document.querySelector("#next").getBoundingClientRect().height<44)issues.push("next size");
  return {issues,source:[...document.querySelectorAll("#sources a")].map(n=>n.href),
    status:document.querySelector("#topic span").textContent,
    labels:seen.map(n=>n.label).join(" "),step:document.querySelector("#counter").textContent};
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,
    args:process.env.CHROME_SINGLE_PROCESS?["--single-process","--in-process-gpu"]:[]});
  try {
    const page=await browser.newPage({hasTouch:true,offline:true});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("requestfailed",r=>errors.push(r.url()));
    page.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
    const cdp=await page.context().newCDPSession(page);
    const key=k=>page.keyboard.press(k);
    const still=async()=>assert.equal(await page.evaluate(()=>document.getAnimations().length),0);
    async function swipe(dx){
      const touch=(type,x)=>cdp.send("Input.dispatchTouchEvent",{type,
        touchPoints:x?[{x,y:270}]:[]});
      await touch("touchStart",160);
      for(const fraction of [0.25,0.5,0.75,1])await touch("touchMove",160+dx*fraction);
      await touch("touchEnd");
    }
    for(const [width,height] of [[320,700],[390,844],[1366,768]]){
      await page.setViewportSize({width,height});
      await page.emulateMedia({reducedMotion:"no-preference"});
      const drawing=page.locator("#drawing");
      let previous;
      for(const [i,r] of routes.entries()){
        // Direct entry is still. Trigger an actual transition, sample its
        // pixels during motion and compare the finished drawing as well.
        await page.goto(r.url);
        if(!r.index)await page.reload();
        await still();
        const state=await page.evaluate(inspect);
        assert.deepEqual(state.issues,[],width+" "+r.url+" "+state.issues);
        assert.match(state.labels,new RegExp(r.label,"i"));
        assert.match(state.status,/Proposed|Reported|Reconstructed|Synthetic/);
        assert.equal(state.step,"Step "+(r.index+1)+"/"+scenes[r.id].length);
        assert.ok(state.source.length);
        state.source.forEach(href=>sources.add(href));
        if(i)await key("ArrowLeft");
        await key(i?"ArrowRight":"r");
        assert.equal(page.url(),r.url);
        const count=await page.evaluate(()=>{
          const effects=document.querySelector("#drawing").getAnimations({subtree:true});
          for(const effect of effects){effect.pause();effect.currentTime=150}
          return effects.length;
        });
        assert.ok(count>0,"missing motion "+r.url);
        const early=hash(await drawing.screenshot());
        await page.evaluate(()=>document.getAnimations().forEach(effect=>effect.finish()));
        const final=hash(await drawing.screenshot());
        assert.notEqual(early,final,"no visible transition "+r.url);
        assert.notEqual(previous,final,"unchanged step "+r.url);
        previous=final;
      }
      await page.locator("#replay").tap();
      assert.ok(await page.evaluate(()=>document.getAnimations().length));
      await page.emulateMedia({reducedMotion:"reduce"});
      await still();
      await key("Home");
      for(const [i,r] of routes.entries()){
        if(i)await key("PageDown");
        assert.equal(page.url(),r.url);
        await key("r");
        await still();
      }
      await key("PageUp");
      assert.equal(page.url(),routes.at(-2).url);
      await key("End");
      await page.locator("#next").tap();
      assert.equal(page.url(),routes[0].url);
      for(const [ordinal,id] of Object.keys(scenes).entries()){
        await key(String(ordinal+1));
        assert.equal(page.url(),base+"#"+id);
        await swipe(-115);
        await page.waitForURL(base+"#"+id+"/2",{timeout:2000});
        await swipe(115);
        await page.waitForURL(base+"#"+id,{timeout:2000});
        await page.locator("#next").tap();
        assert.equal(page.url(),base+"#"+id+"/2");
        await page.locator("#menu").tap();
        await page.locator("#restart").tap();
        assert.equal(page.url(),base+"#"+id);
        await page.locator("#progress button").last().tap();
        assert.equal(page.url(),base+"#"+id+"/"+scenes[id].length);
        await still();
      }
      await page.locator("#menu").tap();
      await page.locator('#scenes a[href="#veto"]').tap();
      await key("ArrowRight");
      await page.goBack();
      assert.equal(page.url(),base+"#veto");
      assert.match(await drawing.textContent(),/Recall@5/);
      await page.goForward();
      assert.match(await drawing.textContent(),/Heading cut/);
      await page.reload();
      assert.match(await drawing.textContent(),/Heading cut/);
      await page.locator("#prev").tap();
      assert.equal(page.url(),base+"#veto");
      console.log("PASS",width,"×",height,"·",routes.length,"direct states, pixel transitions, reduced motion, keyboard, taps, swipes, replay, history");
    }
    assert.equal(sources.size,13);
    for(const href of sources){
      assert.equal(href.split("#")[0],article.href);
      await page.goto(href);
      assert.equal(await page.locator(":target").count(),1,href);
    }
    await page.goto(base);
    await page.waitForTimeout(5000);
    await still();
    assert.equal(page.url(),base);
    assert.equal(await page.locator("#counter").innerText(),"Step 1/4");
    for(const link of ["retrospective.html","index.html"]){
      await page.locator('footer a[href="'+link+'"]').click();
      await page.locator('a[href="presentation.html"]').click();
      assert.equal(page.url(),base);
    }
    assert.deepEqual(errors,[]);
    console.log("PASS frozen article and feedback catalog, 13 source anchors, entry links, offline, no autoplay");
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
