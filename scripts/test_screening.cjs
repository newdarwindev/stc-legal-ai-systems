// Run with Node, playwright-core and installed Chromium. No server or network.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const {pathToFileURL} = require("node:url");
const root = path.resolve(__dirname,"..");
const site = "http://localhost/stc-legal-ai-systems/";
const board = site+"final.html";
const watch = board+"?view=watch";
const acts = ["question","receipt","publish","search","serve","release"];
const fragments = acts.flatMap((id,a)=>Array.from({length:[1,4,4,4,4,3][a]},(_,i)=>"#"+id+"/"+(i+1)));
const starts = Array.from({length:21},(_,i)=>15*i);
const insets = {
  4:["archive-article.html#cloud-title", /Redis.*Ephemeral.*Postgres.*Durable.*S3.*Versioned.*1M docs × 10 pages × 2 passages/s],
  5:["final-retrospective.html#drill", /API removed.*ALB.*key.*p95.*duplicate.*Writer failover.*reconcile.*First write.*first reclaimed job.*One AZ.*egress.*slots.*quota.*Throttles.*wait.*backlog age/s],
  6:["archive-article.html#pools-title",/OCR.*80.*Extraction model.*40.*DB.*90.*60 in.*40 at the bottleneck.*20 pages.*600-page.*30 min/s],
  15:["final-retrospective.html#vector-scale",/Milvus buckets|Scope first.*top-k IDs.*28.6 GiB.*query replica.*index lag/s],
  17:["final-retrospective.html#tail",/150.*450.*250.*2,500.*250.*400.*3,600.*4 s.*planned allowances.*per slice independently/s],
  18:["archive-article.html#quota-title",/Draft.*1,200.*Conflict check only.*600.*2,000.*skipped without headroom, time or a slot/s]
};

function inspect({n,watching}) {
  const get=id=>document.getElementById(id);
  const rect=id=>get(id).getBoundingClientRect();
  const check=(v,msg)=>{if(!v) throw Error(innerWidth+" "+location.href+" "+msg)};
  const svg=get("drawing");
  check(svg.getAttribute("viewBox")==="0 0 1260 536" && svg.childElementCount===n,"drawing");
  window.seen ||= [];
  Array.from(svg.children).forEach((g,i)=>{
    window.seen[i] ||= [g,g.innerHTML];
    check(window.seen[i][0]===g && window.seen[i][1]===g.innerHTML,"replaced ink");
    check(+g.dataset.cue===i+1 && g.hasAttribute("data-current")===(i===n-1),"prefix");
  });
  check(document.documentElement.scrollWidth<=innerWidth,"horizontal scroll");
  check(get("transport").hidden!==watching,"mode");
  check(rect("canvas").height>=92 && rect("annotation").width>0,"board size");
  check(get("wire-detail").hidden===!(n>=2 && n<=18),"strip");
  const lane = n>=2 && n<=9 ? "Ingestion" : "Retrieval";
  check(get("split").querySelector("[data-active]").dataset.lane===lane,"wrong lane");
  check(get("split").innerText.includes("40%") && get("split").innerText.includes("60%"),"split");
  check(rect("split").bottom<=innerHeight,"hidden timing");
  const wire=get("wire-detail");
  check(wire.hidden || (wire.clientHeight>=wire.scrollHeight-2 && wire.clientWidth>=wire.scrollWidth-2),"clipped payload");
  if (!watching) {
    check(rect("next").bottom<=innerHeight+1,"manual controls");
    if(n===1) check(rect("opening").bottom<=rect("canvas").bottom+1,"opening overflow");
    return;
  }
  const c=rect("canvas"), s=rect("spot");
  check(s.width>70 && s.left>=c.left-1 && s.right<=c.right+1 && s.top>=c.top-1 && s.bottom<=c.bottom+1,
    "missed target "+JSON.stringify([s,c]));
  check(rect("caption").height>15 && rect("caption").bottom<=innerHeight,"caption outside frame");
  check(rect("toggle").bottom<=innerHeight+1,"transport below fold "+rect("toggle").bottom);
  const regions=["canvas","inset","wire-detail","caption","annotation","detail","track","toggle","clock","speed","cc","transcript","prev","next","replay"];
  for (const [i,id] of regions.entries()) {
    const a=rect(id);
    if(!a.width) continue;
    if(innerWidth>=1366) check(a.bottom<=innerHeight+1,id+" overflow");
    for(const other of regions.slice(i+1)) {
      const b=rect(other);
      check(!b.width || a.right<=b.left+1 || a.left>=b.right-1 || a.bottom<=b.top+1 || a.top>=b.bottom-1,
        id+" overlaps "+other);
    }
  }
  const link=get("inset").querySelector("a");
  return {caption:get("caption").textContent, text:get("inset").innerText, link:link?.getAttribute("href")};
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || undefined,
    args:process.env.CHROME_SINGLE_PROCESS ? ["--single-process","--no-zygote","--disable-gpu"] : []});
  try {
    const p=await browser.newPage();
    p.setDefaultTimeout(3000);
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    await p.route("**/*",r=>{
      const url=r.request().url();
      if(url.startsWith("file:")) return r.continue();
      if(!url.startsWith(site)) {errors.push(url);return r.abort()}
      return r.fulfill({path:path.join(root,new URL(url).pathname.slice(new URL(site).pathname.length))});
    });
    const key=k=>p.keyboard.press(k);
    const click=id=>p.locator("#"+id).click();
    const seconds=async()=>Number(await p.locator("#seek").inputValue());
    const paused=async()=>assert.notEqual(await p.locator("#toggle").getAttribute("aria-label"),"Pause");
    const seek=async t=>p.locator("#seek").evaluate((input,value)=>{
      input.value=value;
      input.dispatchEvent(new Event("input",{bubbles:true}));
    },t);
    const at=async i=>{
      assert.equal(new URL(p.url()).hash,fragments[i]);
      assert.equal(await p.locator("#drawing > g").count(),i+1);
    };
    const captions=new Set();
    for (const [width,height] of [[320,568],[390,844],[768,1024],[1280,720],[1366,768]]) {
      await p.setViewportSize({width,height});
      await p.goto(site+"index.html");
      await p.waitForURL(board);
      await p.locator("#play").waitFor();
      for(let i=0;i<20;i++) {
        if(i) {await key("ArrowRight");await at(i)}
        await p.evaluate(inspect,{n:i+1,watching:false});
      }
      await key("Home");
      await click("play");
      assert.equal(p.url(),watch+fragments[0]);
      await click("toggle");
      await paused();
      for(let i=0;i<20;i++) {
        if(i) await key("ArrowRight");
        await at(i);
        const n=i+1;
        const view=await p.evaluate(inspect,{n,watching:true});
        captions.add(view.caption);
        // Inspect the later callouts as well as the cold entry frame.
        for (const f of [.42,.62,.92]) {
          await seek(starts[i]+f*(starts[n]-starts[i]));
          await p.evaluate(inspect,{n,watching:true});
        }
        assert.equal(view.link,insets[n]?.[0]);
        if(insets[n]) {
          assert.match(view.text,insets[n][1]);
          const [file,id]=view.link.split("#");
          assert.ok(fs.readFileSync(path.join(root,file),"utf8").includes('id="'+id+'"'));
        }
      }
      await key("ArrowLeft");
      await at(18);
      // Drag through multiple native steps. A single Back must undo the drag.
      await click("toggle");
      const slider=await p.locator("#seek").boundingBox();
      const x=t=>slider.x+8+(slider.width-16)*t/300, y=slider.y+slider.height/2;
      await p.mouse.move(x(270),y);
      await p.mouse.down();
      await p.mouse.move(x(90),y,{steps:10});
      await p.mouse.up();
      await paused();
      await at(6);
      assert.equal(await seconds(),90);
      await p.goBack();await at(18);await paused();
      await p.goForward();await at(6);await paused();
      await p.goBack();await at(18);
      await click("fit");
      assert.ok(await p.evaluate(()=>document.querySelector("#drawing").clientWidth<=document.querySelector("#canvas").clientWidth+1));
      await click("pan");
      assert.ok(await p.locator("#canvas.pan").count());
      await click("focus");
      await click("play");
      assert.equal(p.url(),board+fragments[18]);
      await paused();
      console.log(width+"×"+height+" retained manual + guided frames passed");
    }
    assert.equal(captions.size,20);
    await p.goto(watch);
    await paused();
    await at(0);
    await p.goto(watch+fragments[3]);
    await paused();
    assert.equal(await seconds(),45);
    const vtt=decodeURIComponent((await p.locator("#transcript").getAttribute("href")).split(",")[1]);
    const [download]=await Promise.all([p.waitForEvent("download"),click("transcript")]);
    assert.equal(download.suggestedFilename(),"page-8.vtt");
    assert.equal(fs.readFileSync(await download.path(),"utf8"),vtt);
    assert.ok(vtt.startsWith("WEBVTT\n\n"));
    assert.equal(vtt.match(/ --> /g).length,20);
    const totals = {Ingestion:0,Retrieval:0};
    const parseTime = stamp => stamp.split(":").reduce((t,n)=>t*60+Number(n),0);
    for (const [i,block] of vtt.trim().split("\n\n").slice(1).entries()) {
      const [timing,words] = block.split("\n");
      const [from,to] = timing.split(" --> ").map(parseTime);
      assert.equal(from,starts[i]);
      assert.equal(to,starts[i+1]);
      assert.equal(words,[...captions][i]);
      await seek((from+to)/2);
      totals[await p.locator("#split [data-active]").getAttribute("data-lane")]+=to-from;
    }
    assert.deepEqual(totals,{Ingestion:120,Retrieval:180});
    for (const pin of ["text-davinci-002","spaCy 3.4.4","Milvus 2.2.0","ir-measures 0.3.1","pytest 7.2.0"]) {
      assert.ok(vtt.includes(pin), "missing spoken pin " + pin);
    }

    assert.equal(await p.locator("#ticks .chapter").count(),5);
    await click("cc");
    assert.ok(await p.locator("#caption").isHidden());
    await click("cc");
    for (let i=0;i<20;i++) {
      await seek(starts[i]);
      await at(i);
      await paused();
    }
    await seek(210);
    await p.goBack(); await at(19); await paused();
    await p.goForward(); await at(14); await paused();
    for(const [i,start] of [0,1,5,9,13,17].entries()) {
      await key(String(i+1));await at(start);
    }
    await key("2");await at(1);
    await key("ArrowRight"); await at(2);
    await key("Shift+R"); await at(1);
    await key("r");
    await p.waitForTimeout(250);
    assert.ok(await seconds()>15);
    await p.locator("#cc").blur();
    await key("Space");
    await paused();
    if(await p.locator("#full").isVisible()) {
      await click("full");
      await p.waitForFunction(()=>!!document.fullscreenElement);
      await click("full");
      await p.waitForFunction(()=>!document.fullscreenElement);
      console.log("Fullscreen enter/exit passed");
    }

    // Source-backed historical pins are readable without changing the retained drawing.
    for (const [width,height] of [[320,568],[1366,768]]) {
      await p.setViewportSize({width,height});
      await p.goto(board+"#search/3");
      assert.match(await p.locator("#detail").innerText(),/Milvus 2\.2\.0.*Faiss 1\.7\.3/);
      await p.getByRole("link",{name:"2022–23 tool versions"}).click();
      assert.equal(new URL(p.url()).hash,"#tooling");
      const tooling=await p.locator("#tooling").innerText();
      assert.match(tooling,/exact installed versions.*not established/);
      assert.match(tooling,/384-D.*1,536-D/s);
      assert.match(tooling,/RDS pgvector starts in May 2023/);
      assert.match(await p.locator("#vector-scale").innerText(),/Scale storage, search and indexing separately/);
      assert.match(tooling,/March 2023 model and judge options/);
      assert.match(await p.locator("#evidence").innerText(),/exceeds the stock 1,024-dimension limit/);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    // Every published act/step goes to the frozen board with its original clock.
    const frozen=site+"archive/final-26e6852/";
    const oldStarts=[0,15,27,40,56,78,90,104,119,135,153,167,181,195,210,228,245,258,271,283];
    const oldActs=["topology","failure","intake","evidence","budgets","eval"];
    let index=0;
    for(const id of oldActs) {
      for(let n=1;n<=(["intake","evidence"].includes(id)?4:3);n++) {
        const suffix="?view=watch#"+id+"/"+n;
        await p.goto(board+suffix,{waitUntil:"commit"});
        await p.waitForURL(frozen+"final.html"+suffix);
        await paused();
        assert.equal(await seconds(),oldStarts[index++]);
        assert.equal(await p.locator("#drawing > g").count(),index);
      }
    }
    await p.goto(board+"#failure",{waitUntil:"commit"});
    await p.waitForURL(frozen+"final.html#failure");
    assert.equal(await p.locator("#drawing > g").count(),4);
    await click("play");
    await p.locator("#inset a").click();
    await p.waitForURL(site+"archive-article.html#cloud-title");
    await p.goto(site+"history.html");
    await p.locator('a[href="archive/final-26e6852/final-retrospective.html"]').click();
    await p.locator('a[href="final.html#evidence/4"]').click();
    assert.equal(p.url(),frozen+"final.html#evidence/4");
    assert.equal(await p.locator("#drawing > g").count(),14);

    await p.goto(site+"index.html?view=watch#search/1");
    await p.waitForURL(watch+"#search/1");
    await paused();
    await at(9);
    assert.equal(await seconds(),135);
    await click("sources");
    assert.equal(p.url(),site+"final-retrospective.html#search");
    for(const id of [...acts,...oldActs,"vector-scale","tooling"]) {
      assert.equal(await p.locator("#"+id).count(),1);
    }
    const backlinks=await p.locator('article a[href^="final.html#"]').evaluateAll(links=>links.map(a=>a.hash));
    assert.deepEqual(backlinks,fragments);
    const sources=await p.locator("article a").evaluateAll(links=>links.map(a=>a.getAttribute("href")));
    const oldArticle=fs.readFileSync(path.join(root,"archive/final-26e6852/final-retrospective.html"),"utf8");
    const oldLinks=[...oldArticle.matchAll(/href="(https:[^"]+)"/g)].map(m=>m[1]);
    for(const url of oldLinks) assert.ok(sources.includes(url),url);
    console.log("20 migrated Watch links, frozen manual, article, sources and current entry passed");

    // Exercise print layout without creating files in the checkout.
    await p.emulateMedia({media:"print"});
    for(const url of [site+"final-retrospective.html",watch+"#release/3",board+"#search/1"]) {
      await p.goto(url);
      const pdf=await p.pdf({preferCSSPageSize:true,printBackground:true});
      assert.ok(pdf.length>15000);
      assert.ok(await p.locator("header").isHidden());
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    await p.emulateMedia({media:"screen"});
    await p.emulateMedia({reducedMotion:"reduce"});
    await p.goto(watch+fragments[17]);
    await paused();
    const crop=()=>p.locator("#canvas").evaluate(c=>[c.scrollLeft,c.scrollTop]);
    const before=await crop();
    await p.locator("#speed").selectOption("2");
    await seek(261.35);
    assert.equal(await p.locator("#charge").innerText(),"1,200");
    await click("toggle");
    await p.waitForTimeout(430);
    await click("toggle");
    assert.equal(await p.locator("#charge").innerText(),"1,800");
    assert.deepEqual(await crop(),before);
    const t=await seconds();
    assert.ok(t>261.75 && t<264);
    await p.waitForTimeout(220);
    assert.equal(await seconds(),t);
    await click("toggle");
    await p.evaluate(()=>{
      Object.defineProperty(document,"hidden",{value:true,configurable:true});
      document.dispatchEvent(new Event("visibilitychange"));
      delete document.hidden;
    });
    await paused();
    await p.emulateMedia({reducedMotion:"no-preference"});
    await p.goto(watch+fragments[0]);
    await p.reload();
    await p.clock.install();
    await click("toggle");
    // Run the real animation-frame loop, advancing virtual browser time.
    for(let i=0;i<20;i++) {
      await at(i);
      const n=i+1;
      if(insets[n]) {
        const lit=()=>p.locator("#inset .lit").textContent();
        const initial=await lit();
        await p.clock.fastForward((starts[n]-starts[i])*800);
        assert.notEqual(await lit(),initial);
        await p.clock.fastForward((starts[n]-starts[i])*200+10);
      } else await p.clock.fastForward((starts[n]-starts[i])*1000+10);
    }
    await paused();
    assert.equal(await seconds(),300);
    await at(19);
    await click("toggle");await at(0);
    await click("play");await paused();
    await p.goto(pathToFileURL(path.join(root,"final.html")).href+"?view=watch#receipt/4");
    await paused();await at(4);
    assert.deepEqual(errors,[]);
    console.log("Playback, examples, VTT, seek, history, keyboard, reduced motion and file entry passed");
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
