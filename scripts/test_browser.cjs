// Uses an existing Playwright installation. No server or network required.
const {chromium}=require("playwright-core");
const {pathToFileURL}=require("node:url");
const assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({
    executablePath:process.env.CHROME || undefined,
    args:process.env.CHROME_SINGLE_PROCESS ? ["--single-process","--in-process-gpu"] : []
  });
  try {
    const page=await browser.newPage({viewport:{width:320,height:700},hasTouch:true,reducedMotion:"reduce",offline:true});
    const external=[],errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.route(/^https?:/,route=>{external.push(route.request().url());return route.abort()});
    const base=pathToFileURL(__dirname+"/../legacy.html").href;
    const urls=Array.from({length:32},(_,n)=>({
      hash:"#s0"+(1+(n>>2))+(n%4?"-"+(1+n%4):""),
      count:"Slide "+(1+(n>>2))+"/8 · Step "+(1+n%4)+"/4"
    }));
    const check=async(hash,step)=>{
      await page.waitForFunction(text=>document.querySelector("#count").textContent===text,step,{timeout:3000});
      assert.equal(page.url(),base+hash);
    };
    const at=async n=>check(urls[n].hash,urls[n].count);
    await page.goto(base);
    await check("",urls[0].count);
    assert.match(await page.innerText("h1"),/EC2/);
    await page.goto(base+"#s05");
    await at(16);
    assert.match(await page.innerText("#chapter"),/RAG/i);
    const animations=()=>page.locator("#graph").evaluate(g=>g.getAnimations({subtree:true}).length);
    const checkLayout=async()=>{
      const problems=await page.evaluate(()=>{
        const issues=[];
        const svg=document.querySelector("#diagram").getBoundingClientRect();
        if(document.documentElement.scrollWidth>innerWidth || !svg.width)issues.push("hidden or overflowing scene");
        const nav=document.querySelector("nav").getBoundingClientRect();
        for(const id of ["prev","next"]){
          const b=document.getElementById(id).getBoundingClientRect();
          if(b.top<0 || b.bottom>innerHeight || b.height<44)issues.push("unreachable "+id);
        }
        if(svg.bottom>nav.top+1)issues.push("nav covers diagram");
        if(document.querySelector(".notes").getBoundingClientRect().bottom>nav.top+1)issues.push("scroll needed for sources");
        const boxes=[...document.querySelectorAll("#graph text")].map(t=>[t.textContent,t.getBoundingClientRect()]);
        for(const [i,[name,b]] of boxes.entries()){
          if(b.left<svg.left-1 || b.right>svg.right+1 || b.top<svg.top-1 || b.bottom>svg.bottom+1)issues.push("clipped "+name);
          for(const [other,a] of boxes.slice(i+1)){
            if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 &&
               Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.12*a.height)issues.push(name+" overlaps "+other);
          }
        }
        return issues;
      });
      assert.deepEqual(problems,[],page.url()+" "+problems.join(", "));
    };
    // Exercise all combinations in the rendered document, including the empty stage.
    // Gray code changes one layer at a time. Expanded mobile notes scroll normally.
    const checkCombinations=async()=>{
      const issues=await page.evaluate(()=>{
        const failures=[];
        const press=key=>document.dispatchEvent(new KeyboardEvent("keydown",{key,bubbles:true,cancelable:true}));
        const rect=id=>document.getElementById(id).getBoundingClientRect();
        const original=location.hash;
        const masks=Array.from({length:16},(_,i)=>6^i^(i>>1));
        let previous=6;
        for(const mask of masks){
          if(mask!==previous)press("sdqe"[Math.log2(previous^mask)]);
          previous=mask;
          const fail=msg=>failures.push([innerWidth,original,mask,msg]);
          if(location.hash!==original)fail("URL changed");
          const nav=rect("next");
          if(document.documentElement.scrollWidth>innerWidth || nav.bottom>innerHeight+1)fail("overflow");
          if(rect("pause").width>0 !== (mask===0))fail("empty stage");
          const visible=["title","proof"];
          for(const [i,id] of ["story","visual","qa","evidence"].entries()){
            const button=document.getElementById("toggle-"+"sdqe"[i]);
            const on=!!(mask&(1<<i));
            if(button.getAttribute("aria-pressed")!==String(on) ||
               button.getAttribute("aria-controls")!==id || (rect(id).width>0)!==on)fail(id);
            if(on)visible.push(id);
          }
          const limit=document.querySelector("nav").getBoundingClientRect().top;
          for(const [i,id] of visible.entries()){
            const b=rect(id);
            if((innerWidth===1366 || mask===6 || mask===1 || id==="visual") && b.bottom>limit+1)fail("below nav "+id);
            for(const other of visible.slice(i+1)){
              const a=rect(other);
              if(Math.min(a.right,b.right)>Math.max(a.left,b.left)+1 &&
                 Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1)fail(id+" overlaps "+other);
            }
          }
        }
        press("0");
        return failures;
      });
      assert.deepEqual(issues,[]);
    };
    const state=()=>page.evaluate(()=>[...document.querySelectorAll("#layers [aria-pressed=true]")].map(b=>b.id.slice(-1)).join(""));
    assert.equal(await state(),"dq");
    await page.tap("#toggle-s");
    await page.tap("#toggle-e");
    await page.tap("#toggle-q");
    await page.tap("#toggle-d");
    assert.equal(await state(),"se");
    await page.keyboard.press("ArrowRight");
    await at(17);
    await page.goBack();
    await at(16);
    assert.equal(await state(),"se");
    await page.goForward();
    await at(17);
    await page.keyboard.press("r");
    await at(16);
    assert.equal(await state(),"se");
    await page.locator("#sources a").first().focus();
    await page.keyboard.press("e");
    assert.equal(await page.evaluate(()=>document.activeElement.id),"deck");
    assert.equal(await state(),"s");
    await page.keyboard.press("s");
    assert.ok(await page.isVisible("#resume"));
    await page.tap("#resume");
    assert.equal(await state(),"dq");
    await page.tap("#shortcuts");
    assert.ok(await page.isVisible("#guide"));
    await page.keyboard.press("s");
    await page.keyboard.press("ArrowRight");
    await at(16);
    await page.keyboard.press("Escape");
    await page.waitForSelector("#guide",{state:"hidden"});
    await page.keyboard.press("Shift+?");
    assert.ok(await page.isVisible("#guide"));
    await page.keyboard.press("?");
    await page.waitForSelector("#guide",{state:"hidden"});
    assert.equal(await state(),"dq");
    await page.focus("#deck");
    await page.keyboard.down("s");
    await page.keyboard.down("s");
    await page.keyboard.up("s");
    assert.equal(await state(),"sdq");
    await page.keyboard.press("0");
    assert.ok(await page.evaluate(()=>{
      for(const flags of [{altKey:true},{ctrlKey:true},{metaKey:true},{shiftKey:true},{repeat:true},{isComposing:true}]){
        for(const key of ["s","e","r","ArrowRight","?"]){
          if(key==="?" && flags.shiftKey)continue;
          if(!document.body.dispatchEvent(new KeyboardEvent("keydown",{key,...flags,bubbles:true,cancelable:true})))return false;
        }
      }
      return true;
    }));
    await at(16);
    assert.equal(await state(),"dq");
    assert.ok(await page.getByRole("button",{name:"Next step"}).isVisible());
    assert.ok(await page.isVisible("#diagram"));
    assert.equal(await animations(),0);
    assert.ok(await page.isDisabled("#replay"));
    assert.equal(await page.locator('[data-action="dense-top-one"]').count(),1);
    await page.tap("#next");
    await check("#s05-2","Slide 5/8 · Step 2/4");
    await page.goBack();
    await check("#s05","Slide 5/8 · Step 1/4");
    await page.goForward();
    await check("#s05-2","Slide 5/8 · Step 2/4");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await check("#s05-4","Slide 5/8 · Step 4/4");
    assert.equal(await page.locator('[data-action="attach-citation"]').count(),1);
    assert.equal(await animations(),0);
    await page.keyboard.press("ArrowLeft");
    await check("#s05-3","Slide 5/8 · Step 3/4");
    await page.keyboard.press("ArrowRight");
    await page.tap("#next");
    await check("#s06","Slide 6/8 · Step 1/4");
    await page.tap("#prev");
    await at(19);
    await page.tap("#reset");
    await at(16);
    await page.goBack();
    await at(19);
    await page.tap("#next");
    await page.selectOption("#anchor","transition:s05--s06");
    for(const id of ["anchor","note","consent","submit"]){
      await page.focus("#"+id);
      await page.keyboard.type("sdqe?0rp1ft");
      assert.equal(await state(),"dq");
      assert.ok(await page.isHidden("#guide"));
    }
    assert.equal(await page.inputValue("#note"),"sdqe?0rp1ft");
    await page.selectOption("#anchor","transition:s05--s06");
    await page.fill("#note","A private draft & ?");
    await page.keyboard.press("ArrowLeft");
    await check("#s06","Slide 6/8 · Step 1/4");
    await page.click("#submit");
    assert.ok(await page.isHidden("#feedback-preview"));
    await page.check("#consent");
    await page.click("#submit");
    const preview=await page.textContent("#feedback-preview");
    assert.equal(JSON.parse(preview).anchor.id,"s05--s06");
    await page.tap("#toggle-e");
    await page.tap("#toggle-e");
    assert.equal(await page.textContent("#feedback-preview"),preview);
    const url=new URL(await page.getAttribute("#github-submit","href"));
    assert.deepEqual([...url.searchParams.keys()],["filename"]);
    assert.match(url.searchParams.get("filename"),/^feedback\/submissions\/[a-f0-9]{24}\.json$/);
    const [download]=await Promise.all([page.waitForEvent("download"),page.click("#download")]);
    assert.equal(require("node:fs").readFileSync(await download.path(),"utf8"),preview);
    await page.fill("#note","Edited");
    assert.ok(await page.isHidden("#github-submit"));
    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.waitForSelector("#replay:enabled");
    await page.locator("#rail button").first().tap();
    for(let i=0;i<32;i++){
      await at(i);
      assert.ok(await animations()>0,"expected animated marks at "+page.url());
      assert.ok(await page.evaluate(()=>{
        const end=anim=>anim.effect.getComputedTiming().endTime;
        const events=document.querySelector("#graph").getAnimations({subtree:true});
        const [progress]=document.querySelector("#playhead").getAnimations();
        return progress && end(progress)===Math.max(...events.map(end));
      }),"playback progress must finish with the trace");
      // Inspect final geometry independently of transient packet / rank positions.
      await page.evaluate(()=>document.getAnimations().forEach(a=>a.finish()));
      await checkLayout();
      await checkCombinations();
      if(i<31)await page.tap("#next");
    }
    await check("#s08-4","Slide 8/8 · Step 4/4");
    await page.setViewportSize({width:1366,height:768});
    await page.click("#motion");
    assert.equal(await animations(),0);
    await page.focus("#motion");
    await page.keyboard.press("ArrowLeft");
    await check("#s08-4","Slide 8/8 · Step 4/4");
    await page.focus("#deck");
    for(let i=31;i>=0;i--){
      await at(i);
      await checkLayout();
      await checkCombinations();
      assert.equal(await animations(),0);
      if(i)await page.keyboard.press("ArrowLeft");
    }
    await check("#s01","Slide 1/8 · Step 1/4");
    await page.click("#motion");
    await page.keyboard.press("d");
    assert.equal(await animations(),0);
    assert.ok(await page.isDisabled("#replay"));
    await page.keyboard.press("d");
    await page.evaluate(()=>document.getAnimations().forEach(a=>a.finish()));
    await page.keyboard.press("p");
    assert.ok(await animations()>0);
    await page.click("#replay");
    assert.ok(await animations()>0);
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.waitForSelector("#replay:disabled");
    assert.equal(await animations(),0);
    // Real key events build a native session history with all 32 exact URLs.
    await page.focus("#deck");
    for(let i=1;i<urls.length;i++){
      await page.keyboard.press("ArrowRight");
      await at(i);
      assert.equal(await animations(),0);
    }
    for(let i=30;i>=0;i--){await page.goBack();await at(i)}
    for(let i=1;i<32;i++){await page.goForward();await at(i)}
    await page.keyboard.press("Home");
    await at(0);
    await page.keyboard.press("PageDown");
    await at(1);
    await page.keyboard.press("PageUp");
    await at(0);
    await page.keyboard.press("End");
    await at(31);
    await page.focus("#prev");
    await page.keyboard.press("Enter");
    await at(30);
    assert.equal(await page.evaluate(()=>document.activeElement.id),"prev");
    await page.keyboard.press("ArrowLeft");
    await at(30);
    await page.focus("#next");
    await page.keyboard.press("Enter");
    await at(31);
    assert.equal(await page.evaluate(()=>document.activeElement.id),"prev");
    await page.focus("#deck");
    await page.keyboard.press("Home");
    await page.keyboard.press("ArrowRight");
    await page.focus("#prev");
    await page.keyboard.press("Enter");
    await at(0);
    assert.equal(await page.evaluate(()=>document.activeElement.id),"next");
    // A scrub is a preview until release. Crossing chapters during a drag
    // must not reset the draft, move the URL or invent a transition anchor.
    await page.goto(base+"#s02-4");
    await page.reload();
    await at(7);
    await page.focus("#deck");
    await page.keyboard.press("f");
    assert.equal(await page.getAttribute("#point-0","aria-pressed"),"true");
    await page.click("#jump");
    assert.equal(await page.evaluate(()=>document.activeElement.id),"anchor");
    await page.fill("#note","Scrub cancellation");
    await page.check("#consent");
    await page.click("#submit");
    const draft=await page.textContent("#feedback-preview");
    await page.click("#return");
    const track=await page.locator("#scrub").boundingBox();
    const seekPoint=index=>[track.x+(index+.5)*track.width/32,track.y+track.height/2];
    const historyLength=()=>page.evaluate(()=>history.length);
    const before=await historyLength();
    await page.mouse.move(...seekPoint(7));
    await page.mouse.down();
    await page.mouse.move(...seekPoint(30),{steps:12});
    assert.equal(page.url(),base+urls[7].hash);
    assert.equal(await page.getAttribute("#scrub","aria-valuenow"),"31");
    assert.match(await page.innerText("#title"),/lags/);
    assert.equal(await page.textContent("#feedback-preview"),draft);
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await at(7);
    assert.equal(await historyLength(),before);
    assert.equal(await page.getAttribute("#point-0","aria-pressed"),"true");
    assert.equal(await page.textContent("#feedback-preview"),draft);
    await page.mouse.move(...seekPoint(7));
    await page.mouse.down();
    await page.mouse.move(...seekPoint(17),{steps:8});
    await page.mouse.up();
    await at(17);
    assert.equal(await page.locator("#anchor option").last().getAttribute("value"),"transition:s02--s05");
    assert.equal(await page.isVisible("#feedback-preview"),false);
    await page.goBack();await at(7);
    await page.goForward();await at(17);
    // Exercise touch pointer capture and native cancellation as well as taps.
    const session=await page.context().newCDPSession(page);
    const touch=(type,coords)=>session.send("Input.dispatchTouchEvent",{
      type,touchPoints:coords?[{x:coords[0],y:coords[1]}]:[]
    });
    await touch("touchStart",seekPoint(17));
    await touch("touchMove",seekPoint(24));
    assert.equal(await page.getAttribute("#scrub","aria-valuenow"),"25");
    await touch("touchCancel");
    await at(17);
    await touch("touchStart",seekPoint(17));
    await touch("touchMove",seekPoint(24));
    await touch("touchEnd");
    await at(24);
    const board=await page.locator("#diagram").boundingBox();
    const swipeY=board.y+board.height/2;
    await touch("touchStart",[board.x+board.width*.8,swipeY]);
    await touch("touchMove",[board.x+board.width*.2,swipeY]);
    await touch("touchEnd");
    await at(25);
    await session.detach();
    await page.touchscreen.tap(...seekPoint(26));
    await at(26);
    await page.keyboard.press("t");
    assert.equal(await page.evaluate(()=>document.activeElement.id),"scrub");
    for(const [key,where] of [["ArrowRight",27],["PageUp",23],["PageDown",27],["End",31],["Home",0]]){
      await page.keyboard.press(key);
      await at(where);
    }
    await page.keyboard.press("Escape");
    assert.equal(await page.evaluate(()=>document.activeElement.id),"deck");
    await page.keyboard.press("1");
    assert.equal(await state(),"s");
    await page.keyboard.press("ArrowRight");
    await at(1);
    await page.tap("#toggle-d");
    await page.tap("#solo");
    assert.equal(await state(),"s");
    await page.keyboard.press("0");
    await page.tap("#point-1");
    assert.equal(await page.getAttribute("#point-1","aria-pressed"),"true");
    await page.tap("#point-1");
    assert.equal(await page.locator("#points [aria-pressed=true]").count(),0);
    await page.tap("#focus");
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#points [aria-pressed=true]").count(),0);
    await page.focus("#point-2");
    await page.keyboard.press("d");
    assert.equal(await page.evaluate(()=>document.activeElement.id),"deck");
    await page.keyboard.press("0");
    // Capture the start direction before any clock ticks. Explicit replay
    // leaves the URL and layers alone, and focus interrupts it cleanly.
    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.waitForSelector("#replay:enabled");
    await page.reload();
    assert.equal(await animations(),0);
    const direction=key=>page.evaluate(key=>{
      document.dispatchEvent(new KeyboardEvent("keydown",{key,bubbles:true,cancelable:true}));
      return parseFloat(document.querySelector("h1").getAnimations()[0].effect.getKeyframes()[0].translate);
    },key);
    assert.ok(await direction("ArrowRight")>0);
    assert.ok(await direction("ArrowLeft")<0);
    await at(1);
    await page.keyboard.press("f");
    assert.equal(await animations(),0);
    await page.keyboard.press("p");
    assert.ok(await animations()>0);
    assert.equal(await page.locator("#points [aria-pressed=true]").count(),0);
    await at(1);
    await page.keyboard.press("f");
    await page.keyboard.press("f");
    await page.tap("#motion");
    assert.equal(await page.evaluate(()=>document.getAnimations().length),0);
    assert.equal(await page.getAttribute("#point-1","aria-pressed"),"true");
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.locator("#points [aria-pressed=true]").count(),0);
    await page.emulateMedia({forcedColors:"active",reducedMotion:"reduce"});
    await checkLayout();
    await page.tap("#point-1");
    assert.ok(await page.isVisible("#target"));
    assert.equal(await page.evaluate(()=>document.getAnimations().length),0);
    await page.emulateMedia({forcedColors:"none",reducedMotion:"reduce"});
    // Cold-load every URL at each width. Check each focus window against
    // rendered text and the live evidence table as well as all layer masks.
    const titles=new Set();
    for(const [width,height] of [[320,700],[390,844],[1366,768]]){
      await page.setViewportSize({width,height});
      for(const [i,{hash}] of urls.entries()){
        await page.goto(base+hash);
        await page.reload();
        assert.equal(await state(),"dq");
        await at(i);
        await checkLayout();
        await checkCombinations();
        assert.equal(await animations(),0);
        titles.add(await page.textContent("h1"));
        const issues=await page.evaluate(()=>{
          const press=key=>document.dispatchEvent(new KeyboardEvent("keydown",{key,bubbles:true,cancelable:true}));
          const errors=[];
          const get=id=>document.getElementById(id);
          const original=location.hash;
          press("e");
          for(let k=0;k<3;k++){
            press("f");
            const focus=get("point-"+k);
            const selected=[...get("fields").querySelectorAll(".selected")];
            if(focus.getAttribute("aria-pressed")!=="true" || selected.length!==2 ||
              get("trace-info").textContent!==selected.map(el=>el.textContent).join(" · "))errors.push("focus "+k);
            const target=get("target").getBoundingClientRect();
            const box=get("diagram").getBoundingClientRect();
            if(target.left<box.left-1 || target.right>box.right+1 || target.top<box.top-1 ||
              target.bottom>box.bottom+1 || !target.width)errors.push("frame "+k);
            let hits=0;
            for(const t of get("graph").querySelectorAll("text")){
              const r=t.getBoundingClientRect();
              if(r.right<=target.left+2 || r.left>=target.right-2 ||
                r.bottom<=target.top+2 || r.top>=target.bottom-2)continue;
              hits++;
              if(r.left<target.left-2 || r.right>target.right+2 ||
                r.top<target.top-2 || r.bottom>target.bottom+2)errors.push("cut "+t.textContent);
            }
            if(!hits || innerWidth<document.documentElement.scrollWidth ||
              get("next").getBoundingClientRect().bottom>innerHeight+1)errors.push("geometry "+k);
            if(location.hash!==original || document.getAnimations().length)errors.push("side effects");
          }
          press("f");
          if(get("visual").classList.contains("inspecting"))errors.push("cycle");
          press("0");
          return errors;
        });
        assert.deepEqual(issues,[],width+" "+hash+" "+issues.join(", "));
      }
    }
    assert.equal(titles.size,32);
    await page.goto(base+"#s02-4");
    await check("#s02-4","Slide 2/8 · Step 4/4");
    const diagram=page.getByRole("img",{name:"Model routing + per-case tokens"});
    assert.ok(await diagram.isVisible());
    for(const word of ["EC2","Docker Compose","S3","PostgreSQL","Redis","Celery","GPT-3.5","GPT-4"]){
      assert.ok(await diagram.locator("#graph text").filter({hasText:word}).first().isVisible());
    }
    await page.addInitScript(()=>{history.pushState=()=>{throw new Error("simulated denial")}});
    await page.reload();
    await page.click("#next");
    await check("#s03","Slide 3/8 · Step 1/4");
    await page.goBack();
    await check("#s02-4","Slide 2/8 · Step 4/4");
    await page.goForward();
    await check("#s03","Slide 3/8 · Step 1/4");
    assert.deepEqual(errors,[]);
    assert.deepEqual(external,[]);
    console.log("PASS file:// · 32 cold links × 16 layer combinations × 3 widths, 96 focus windows per width, scrub, keyboard, history, motion, forced colors, local feedback");
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
