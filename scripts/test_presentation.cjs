// Run offline with the same Chromium and playwright-core as test_board.cjs.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const {createHash} = require("node:crypto");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright-core");
const base = pathToFileURL(__dirname + "/../archive-talk.html").href;
const article = new URL("archive-article.html",base);
const hash = data => createHash("sha256").update(data).digest("hex");

// Pin the revised public source, including the interactive figures.
const body = fs.readFileSync(article,"utf8");
assert.equal(hash(body.replaceAll("archive-talk.html","presentation.html").replaceAll("archive-board.html","index.html")),"43906eea0297890be488bf33eff16c47824f0c8252c1f1915a9322e67c4780cc");
assert.equal(hash(fs.readFileSync(__dirname + "/../anchors.json")),
  "9719c6570c2adefe65f12e0b10b56ed90219468cd3a2cb89654c998f2b83b0a2");

const scenes = {
  cloud:["API","S3","Celery","Results|Structured results","No receipt","Manifest \\+ outbox","Retry publish","A · p2","B · p1"],
  recovery:["Pending","one saved result","Scan D","429","GPT-3.5","raster memory","Bound connections","40,000 TPM","Token ceiling","60 in − 40 out"],
  chatops:["stage · drain","Inspect progress","Retry pending","Recheck","receipt","B missing"],
  review:["Gave","Recorded","B recorded","invented facts"],
  evaluation:["Sealed test","Held-out revision","Source IDs","Grounding","Shuffled pair","Context packing","95th percentile",
    "Insufficient evidence","Sensitivity 3/4","1 false negative"],
  veto:["1/1","Heading cut","Grounding 0","1 new critical error","Fixed packer","7/8","96 min"],
  rollout:["No client exports","disagreements","Keep current","Start small"]
};
const routes = Object.entries(scenes).flatMap(([id,checks])=>checks.map((label,index)=>({
  url:base+"#"+id+(index?"/"+(index+1):""),label,index,id
})));
assert.equal(routes.length,50);
const voiceTitles = {"cloud": "When can I say “received”?", "recovery": "What does another worker buy?", "chatops": "How long until we catch up?", "review": "Which revision did we approve?", "evaluation": "Can we trust the draft?", "veto": "Is faster review enough?", "rollout": "Can the live queue afford a trial?"};
const proseLinks = new Set();
if(process.env.STC_VOICE_SCRIPT){
const voice = fs.readFileSync(process.env.STC_VOICE_SCRIPT,"utf8");
const publicRoot = "https://newdarwindev.github.io/stc-legal-ai-systems/";
const talks = voice.split(/^### /m);
assert.match(talks.shift(),/^# STC Legal AI · Ingestion under load\n/);
assert.equal(talks.length,7);
for(const [i,[id,steps]] of Object.entries(scenes).entries()){
  const [heading,prose] = talks[i].split("\n");
  const title = heading.match(/^\d+\. \[(.+?)\]/)[1];
  assert.equal(heading,`${i+1}. [${title}](${publicRoot}presentation.html#${id})`);
  assert.equal(voiceTitles[id],title);
  assert.ok(prose.startsWith("Prose: ["));
  const links = [...prose.matchAll(/\]\(([^)]+)\)/g)];
  assert.ok(links.length);
  for(const [,href] of links){
    assert.ok(href.startsWith(publicRoot+"retrospective.html#"),href);
    proseLinks.add(new URL(href).hash);
  }
  const cues = [...talks[i].matchAll(/^\[(\d+) · .+?\] “.+”$/gm)];
  assert.deepEqual(cues.map(c=>Number(c[1])),steps.map((_,j)=>j+1),id);
}
assert.match(voice,/Sixty pages a minute arrive for ten minutes.*two hundred pages/);
assert.match(voice,/catch up in ten minutes/);
assert.match(voice,/two hundred ahead divided by forty a minute gives about five/);
}
const sources = new Set();
const expectedFigures = {
  cloud: ["cloud","cloud","cloud","cloud","receipt","receipt","receipt","dispatch","dispatch"],
  recovery: ["retry","retry","retry","quota","quota","pools","pools","pools","pools","capacity"],
  chatops: ["capacity","ops","ops","ops","ops","ops"],
  review: Array(4).fill("review"),
  evaluation: ["audit","audit","audit","audit","audit","context","audit","audit","audit","audit"],
  veto: ["context","context","context","audit","context","audit","audit"],
  rollout: ["capacity","audit","capacity","capacity"]
};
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
    caption:document.querySelector("#detail").textContent,
    topic:document.querySelector("h1").textContent,
    active:document.querySelector("#progress [aria-current]").title,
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
        assert.equal(state.topic,voiceTitles[r.id]);
        assert.match(state.status,/Proposed|Reported|Reconstructed|Synthetic/);
        assert.equal(state.step,"Step "+(r.index+1)+"/"+scenes[r.id].length);
        assert.equal(state.source.length,2);
        assert.equal(state.source[1],article.href+"#"+expectedFigures[r.id][r.index]+"-title");
        assert.ok(state.active.startsWith("Step "+(r.index+1)+" · "));
        assert.ok(state.caption.length<=165, state.caption);
        if(["recovery/8","recovery/9","recovery/10","chatops"].includes(r.url.split("#")[1]))
          assert.equal(state.status,"Synthetic capacity plan");
        if(r.url.endsWith("#cloud/6"))assert.match(state.caption,/manifest.*publish.*same receipt/i);
        if(r.url.endsWith("#recovery/2"))assert.match(state.caption,/commit.*acknowledge/i);
        if(r.url.endsWith("#recovery/10"))assert.match(state.caption,/60 pages.min.*10 minutes.*40 completions.min.*200 pages/);
        if(r.url.endsWith("#chatops"))assert.match(state.caption,/20 pages.min.*40.*200.*10 minutes/);
        if(r.url.endsWith("#chatops/2"))assert.match(state.caption,/FIFO.*5 minutes/);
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
    assert.equal(sources.size,31);
    for(const anchor of proseLinks)assert.ok(sources.has(article.href+anchor),anchor);
    for(const href of sources){
      assert.equal(href.split("#")[0],article.href);
      await page.goto(href);
      assert.equal(await page.locator(":target").count(),1,href);
    }
    await page.goto(base);
    await page.waitForTimeout(5000);
    await still();
    assert.equal(page.url(),base);
    assert.equal(await page.locator("#counter").innerText(),"Step 1/9");
    await page.goto(new URL("archive-board.html",base).href);
    await page.getByRole("link",{name:"Ingestion talk",exact:true}).click();
    await page.waitForURL(base);
    await key("2");
    await page.locator("#progress button").last().click();
    await page.locator("#sources a").last().click();
    assert.equal(page.url(),article.href+"#capacity-title");
    await page.goBack();
    assert.equal(page.url(),base+"#recovery/10");
    assert.match(await page.locator("#detail").innerText(),/200 pages/);
    for(const link of ["archive-article.html","archive-board.html"]){
      await page.locator('footer a[href="'+link+'"]').click();
      await page.locator('a[href="archive-talk.html"]').click();
      assert.equal(page.url(),base);
    }
    assert.deepEqual(errors,[]);
    console.log("PASS pinned article and feedback catalog, 31 source anchors, entry links, offline, no autoplay");
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
