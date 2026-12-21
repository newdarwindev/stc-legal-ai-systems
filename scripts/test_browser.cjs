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
    const base=pathToFileURL(__dirname+"/../index.html").href;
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
    await page.fill("#note","A private draft & ?");
    await page.keyboard.press("ArrowLeft");
    await check("#s06","Slide 6/8 · Step 1/4");
    await page.click("#submit");
    assert.ok(await page.isHidden("#feedback-preview"));
    await page.check("#consent");
    await page.click("#submit");
    const preview=await page.textContent("#feedback-preview");
    assert.equal(JSON.parse(preview).anchor.id,"s05--s06");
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
      // Inspect final geometry independently of transient packet / rank positions.
      await page.evaluate(()=>document.getAnimations().forEach(a=>a.finish()));
      await checkLayout();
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
      assert.equal(await animations(),0);
      if(i)await page.keyboard.press("ArrowLeft");
    }
    await check("#s01","Slide 1/8 · Step 1/4");
    await page.click("#motion");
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
    // A reload forces cold hash parsing instead of a fragment-only navigation.
    await page.setViewportSize({width:390,height:844});
    const titles=new Set();
    for(const [i,{hash}] of urls.entries()){
      await page.goto(base+hash);
      await page.reload();
      await at(i);
      await checkLayout();
      assert.equal(await animations(),0);
      titles.add(await page.textContent("h1"));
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
    console.log("PASS file:// · 32 reloads, keyboard + history both ways, motion, 320/390/1366 layouts, local feedback");
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
