// Run against the actual offline entry. Never follow the GitHub editor link.
const {chromium}=require("playwright-core");
const {pathToFileURL}=require("node:url");
const assert=require("node:assert/strict");
const anchors=require("../anchors.json");
const base=pathToFileURL(__dirname+"/../archive-board.html").href;
const legacy=new URL("legacy.html",base).href;
const routes=anchors.document.slides.flatMap((id,i)=>
  Array.from({length:[6,6,9,6][i]},(_,j)=>"#"+id+"-"+(j+1)));

(async()=>{
  const browser=await chromium.launch({
    executablePath:process.env.CHROME||undefined,
    args:process.env.CHROME_SINGLE_PROCESS?["--single-process","--in-process-gpu"]:[]
  });
  try{
    const page=await browser.newPage({offline:true,hasTouch:true,reducedMotion:"reduce"});
    const errors=[],external=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.route(/^https?:/,r=>{external.push(r.request().url());return r.abort()});
    const key=k=>page.keyboard.press(k);
    const text=id=>page.locator("#"+id).innerText();
    const attr=(id,k)=>page.getAttribute("#"+id,k);
    const at=async i=>{
      await page.waitForFunction(n=>document.querySelector("#scrub")?.ariaValueNow===String(n+1),i,{timeout:2000});
      assert.equal(page.url(),base+routes[i]);
    };
    await page.goto(base);
    assert.equal(page.url(),base);
    assert.match(await text("title"),/delivery section/);
    const issues=[];
    for(const [width,height] of [[320,700],[390,844],[1366,768]]){
      await page.setViewportSize({width,height});
      await page.goto(base);
      await page.reload();
      assert.ok(await page.isVisible("#story"));
      for(const [pivot,beat] of [[1,11],[2,12],[0,0]]){
        const button=page.locator("#pivots button").nth(pivot);
        if(pivot===1)await button.click();
        else if(pivot===2){await button.focus();await key("Enter")}
        else await key("6");
        await at(beat);
        assert.equal(await button.getAttribute("aria-current"),"step");
        assert.match(await text("alternative"),/^If /);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      }
      await page.click("#drill");
      assert.ok(await page.isHidden("#story"));
      assert.ok(await page.isVisible("#graph"));
      await key("7");
      await at(11);
      assert.match(await text("claim"),/cites the receipt/);
      await key("8");
      await at(12);
      assert.match(await text("reason"),/before generation/);
      for(const [i,hash] of routes.entries()){
        await page.goto(base+hash);
        await page.reload();
        await at(i);
        const checks=await page.evaluate(()=>{
          const errors=[];
          const el=id=>document.getElementById(id);
          const rect=n=>n.getBoundingClientRect();
          const press=key=>document.dispatchEvent(new KeyboardEvent("keydown",{key,bubbles:true,cancelable:true}));
          const original=location.href;
          for(const k of ["2","3","4","x","5","x"]){
            press(k);
            const fail=reason=>errors.push([innerWidth,location.hash,k,reason]);
            if(document.documentElement.scrollWidth>innerWidth)fail("overflow");
            if(document.getAnimations().length)fail("animation with reduced motion");
            if(location.href!==original)fail("depth wrote history");
            const board=rect(el("graph")),nav=rect(el("transport"));
            if(nav.bottom>innerHeight+1||rect(el("next")).height<44)fail("nav");
            if(k==="2"&&board.bottom>nav.top+1)fail("graph covered");
            if(["4","5"].includes(k)&&rect(el("experiment")).bottom>nav.top+1)fail("side control covered");
            if(!el("cargo").textContent||el("cargo").textContent==="undefined")fail("payload tag");
            if(k==="3"&&!el("detail").textContent.includes("→"))fail("contract");
            if(!rect(el("depth")).width||rect(el("depth").lastElementChild).right>board.right+1)fail("depth clipped");
            const nodes=[...document.querySelectorAll(".node")];
            if(nodes.length<4||document.querySelectorAll(".node.hot").length!==2)fail("incomplete graph");
            if(nodes.length!==new Set(nodes.map(n=>n.dataset.key)).size)fail("duplicate key");
            if(el("wires").querySelectorAll("[data-edge]").length!==nodes.length-1)fail("missing wire");
            for(const node of nodes){
              const a=rect(node);
              if(a.x<board.x||a.right>board.right||a.top<board.top||a.bottom>board.bottom)fail("node clipped");
              for(const part of node.querySelectorAll("code,b")){
                const r=document.createRange();
                r.selectNodeContents(part);
                const b=rect(r);
                if(!b.width||b.x<a.x-.5||b.right>a.right+.5||b.top<a.top||b.bottom>a.bottom)
                  fail("label "+part.textContent+" width "+b.width+" in "+a.width);
              }
            }
            if(!el("transcript").textContent.includes(el("result").textContent))fail("transcript");
          }
          press("Escape");
          press("e");
          if(!el("reported").innerText||!el("limits").innerText||!el("source").href.includes("public.pdf#page="))errors.push("attribution");
          if(!el("citations").querySelector("a[href*='archive/']"))errors.push("PDF");
          for(let mask=0;mask<16;mask++){
            for(const [n,id] of ["story","visual","qa","evidence"].entries()){
              const show=!!(mask&(1<<n));
              if(el(id).hidden===show)press("sdqe"[n]);
              if(!!rect(el(id)).width!==show)errors.push(id+" hidden");
            }
            if(document.documentElement.scrollWidth>innerWidth)errors.push([innerWidth,location.hash,mask,"layer overflow"]);
          }
          return errors;
        });
        issues.push(...checks);
      }
    }
    if(issues.length){console.log(issues.length,issues.slice(0,40));throw Error("layout")}
    console.log("PASS 27 direct URLs × 3 widths · labels, layers, motion, depth, transcript and PDFs");
    const layers=()=>page.evaluate(()=>[...document.querySelectorAll("#layers [aria-pressed=true]")].map(n=>n.id.slice(-1)).join(""));
    await page.goto(base+routes[0]);
    await page.reload();
    await key("1");
    assert.equal(await layers(),"s");
    await key("ArrowRight");
    await at(1);
    await key("PageDown");
    await at(2);
    await page.goBack();
    await at(1);
    assert.equal(await layers(),"s");
    await page.goForward();
    await at(2);
    await key("0");
    assert.equal(await layers(),"dq");
    await key("t");
    await key("PageDown");
    await at(6);
    await key("Escape");
    await key("?");
    assert.ok(await page.isVisible("#guide"));
    await key("s");
    assert.equal(await layers(),"dq");
    await key("Escape");
    await key("f");
    assert.match(await text("detail"),/authorize/);
    await key("f");
    assert.match(await text("result"),/abstain/);
    await key("x");
    assert.match(await text("result"),/Recovered/);
    await key("f");
    assert.match(await text("payload"),/640/);
    await key("x");
    assert.match(await text("payload"),/896/);
    await key("Escape");
    await at(6);
    await key("e");
    assert.equal(await page.locator("#citations a[href*='new-and-improved-embedding-model']").count(),1);
    await key("End");
    await at(26);
    for(const slug of ["introducing-chatgpt-and-whisper-apis","gpt-4-research"])
      assert.equal(await page.locator("#citations a[href*='"+slug+"']").count(),1);
    await key("r");
    await at(21);
    await key("Home");
    await at(0);
    await key("0");

    // Scrubbing mutates neither the selected feedback target nor history until release.
    const count=()=>page.evaluate(()=>history.length);
    const before=await count();
    const seek=async n=>{
      const {x,y,width,height}=await page.locator("#scrub").boundingBox();
      await page.mouse.move(x+2,y+height/2);
      await page.mouse.down();
      await page.mouse.move(x+width*(n+.5)/routes.length,y+height/2);
    };
    await page.hover("#scrub");
    assert.match(await text("preview"),/record/);
    assert.equal(page.url(),base+routes[0]);
    await seek(14);
    assert.equal(await attr("scrub","aria-valuenow"),"15");
    assert.equal(await page.inputValue("#anchor"),"slide:doc-intake");
    assert.equal(page.url(),base+routes[0]);
    await key("Escape");
    await page.mouse.up();
    await at(0);
    assert.equal(await count(),before);
    await seek(14);
    await page.mouse.up();
    await at(14);
    // Chromium limits history length, so verify the actual preceding entry.
    await page.goBack();
    await at(0);
    await page.goForward();
    await at(14);
    await page.setViewportSize({width:390,height:844});
    await page.tap("#next");
    await at(15);
    const cdp=await page.context().newCDPSession(page);
    for(const [type,x] of [["touchStart",300],["touchMove",210],["touchMove",80],["touchEnd",0]]){
      await cdp.send("Input.dispatchTouchEvent",{type,touchPoints:x?[{x,y:420}]:[]});
    }
    await at(16);
    for(const [i,initial,recovered] of [[0,/Pending/,/1 fact/],[1,/abstain/,/recall/],[2,/blocked/,/release E8/],[3,/veto/,/baseline passes/]]){
      await page.tap("#acts button:nth-child("+(i+1)+")");
      const url=page.url();
      await page.tap("#depth button:nth-child(4)");
      assert.match(await text("result"),initial);
      await page.tap("#experiment");
      assert.match(await text("result"),recovered);
      await page.tap("#experiment");
      assert.match(await text("result"),initial);
      await page.tap("#depth button:nth-child(5)");
      const old=await text("result");
      await page.tap("#experiment");
      assert.notEqual(await text("result"),old);
      assert.equal(page.url(),url);
      await key("Escape");
    }
    console.log("PASS history, slider preview / commit, keyboard, touch swipe, recovery and tuning");
    const feedback=async(type,id)=>{
      await page.click("#jump");
      await page.selectOption("#anchor",type+":"+id);
      const note="synthetic <example> · sdqe";
      await page.fill("#note",note);
      await page.uncheck("#consent");
      await page.click("#submit");
      assert.ok(await page.isHidden("#feedback-preview"));
      await page.check("#consent");
      await page.click("#submit");
      const value=await page.textContent("#feedback-preview");
      assert.deepEqual(JSON.parse(value),{schema:"stc-feedback/v1",presentation:anchors.presentation,anchor:{type,id},text:note,consent:true});
      const link=new URL(await attr("github-submit","href"));
      assert.equal(link.origin+link.pathname,"https://github.com/newdarwindev/stc-legal-ai-systems/new/main");
      assert.deepEqual([...link.searchParams.keys()],["filename"]);
      assert.match(link.searchParams.get("filename"),/^feedback\/submissions\/[a-f0-9]{24}\.json$/);
      const [download]=await Promise.all([page.waitForEvent("download"),page.click("#download")]);
      assert.equal(require("node:fs").readFileSync(await download.path(),"utf8"),value);
      await page.focus("#note");
      await key("s");
      assert.ok(await page.isHidden("#github-submit"));
      assert.equal(await attr("github-submit","href"),null);
      assert.ok(await page.isHidden("#download"));
    };
    await feedback("transition","doc-draft--doc-gate");
    await key("Escape");
    await feedback("slide","doc-gate");
    await key("Escape");

    await page.setViewportSize({width:1366,height:768});
    await page.goto(base+routes[0]);
    await page.reload();
    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.waitForSelector("#replay:enabled");
    // Check node identity on every transition, including reverse traversal.
    const dynamic=await page.evaluate(()=>{
      const errors=[];
      const nodes=()=>new Map([...document.querySelectorAll(".node:not(.leaving)")].map(n=>[n.dataset.key,n]));
      for(const key of ["ArrowRight","ArrowLeft"]){
        for(let i=0;i<26;i++){
          const before=nodes();
          document.dispatchEvent(new KeyboardEvent("keydown",{key,bubbles:true}));
          const after=nodes();
          const animations=document.getAnimations();
          if(!animations.some(a=>a.effect.target.id==="packet"))errors.push("packet "+location.hash);
          for(const [id,node] of before)if(after.has(id)&&after.get(id)!==node)errors.push("identity "+id);
          if(!animations.some(a=>a.effect.target.closest(".node")))errors.push("no box transition "+location.hash);
        }
      }
      return errors;
    });
    assert.deepEqual(dynamic,[]);
    await at(0);
    await key("ArrowRight");
    await page.waitForTimeout(820);
    const dot=await page.locator("#packet").evaluate(el=>[parseFloat(getComputedStyle(el).opacity),parseFloat(getComputedStyle(el).offsetDistance)]);
    assert.ok(dot[0]>0&&dot[1]>0&&dot[1]<100,"moving packet "+dot);
    await page.waitForTimeout(1000);
    const animations=()=>page.evaluate(()=>document.getAnimations().length);
    assert.equal(await animations(),0);
    await key("p");
    assert.ok(await animations()>0);
    await page.click("#motion");
    assert.equal(await animations(),0);
    await at(1);
    await page.click("#motion");
    await key("ArrowLeft");
    assert.ok(await animations()>0);
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.waitForSelector("#replay:disabled");
    assert.equal(await animations(),0);
    console.log("PASS keyed animated traversal, replay, moving packet, reduced-motion cancellation");

    for(const [i,id] of anchors.slides.entries())for(let j=1;j<=4;j++){
      const hash="#"+id+(j===1?"":"-"+j);
      await page.goto(base+hash,{waitUntil:"commit"});
      await page.waitForURL(legacy+hash);
      assert.equal(await text("count"),"Slide "+(i+1)+"/8 · Step "+j+"/4");
      assert.equal(await page.inputValue("#anchor"),"slide:"+id);
    }
    await page.goto(base+"#s05-4",{waitUntil:"commit"});
    await page.waitForURL(legacy+"#s05-4");
    await page.tap("#next");
    assert.equal(page.url(),legacy+"#s06");
    await feedback("transition","s05--s06");
    await page.goto(base+"#comments",{waitUntil:"commit"});
    await page.waitForURL(legacy+"#comments");
    assert.equal(await page.inputValue("#anchor"),"slide:s01");
    console.log("PASS all legacy redirects and v1 feedback consent, routing, JSON downloads, filename-only links");
    await page.addInitScript(()=>{history.pushState=()=>{throw Error("simulated file restriction")}});
    await page.goto(base+routes[10]);
    await key("ArrowRight");
    await at(11);
    await page.goBack();
    await at(10);
    assert.deepEqual(errors,[]);
    assert.deepEqual(external,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
