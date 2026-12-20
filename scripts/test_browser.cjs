// Uses an existing Playwright installation. No server or network required.
const {chromium}=require("playwright-core");
const {pathToFileURL}=require("node:url");
const assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || undefined});
  try {
    const page=await browser.newPage({viewport:{width:320,height:700},hasTouch:true,reducedMotion:"reduce",offline:true});
    const external=[],errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.route(/^https?:/,route=>{external.push(route.request().url());return route.abort()});
    const base=pathToFileURL(__dirname+"/../index.html").href;
    await page.goto(base+"#s05");
    const check=async(hash,step)=>{
      await page.waitForFunction(text=>document.querySelector("#count").textContent===text,step,{timeout:3000});
      assert.equal(page.url(),base+hash);
    };
    await check("#s05","Slide 5/8 · Step 1/4");
    assert.match(await page.innerText("#chapter"),/RAG/i);
    assert.equal(await page.locator(".node.shown").count(),2);
    assert.equal(await page.locator(".node.shown").first().evaluate(el=>getComputedStyle(el).transitionDuration),"0s");
    assert.ok(await page.getByRole("button",{name:"Next step"}).isVisible());
    assert.equal(await page.locator("#compact li:visible").count(),2);
    assert.equal(await page.locator("#compact li").first().evaluate(el=>getComputedStyle(el).animationName),"none");
    await page.tap("#next");
    await check("#s05-2","Slide 5/8 · Step 2/4");
    await page.goBack();
    await check("#s05","Slide 5/8 · Step 1/4");
    await page.goForward();
    await check("#s05-2","Slide 5/8 · Step 2/4");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await check("#s05-4","Slide 5/8 · Step 4/4");
    assert.equal(await page.locator(".node.shown").count(),5);
    await page.tap("#next");
    await check("#s06","Slide 6/8 · Step 1/4");
    await page.tap("#prev");
    await page.tap("#next");
    await page.selectOption("#anchor","transition:s05--s06");
    await page.fill("#note","A private draft & ?");
    await page.keyboard.press("ArrowLeft");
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
    assert.notEqual(await page.locator(".node.shown").first().evaluate(el=>getComputedStyle(el).transitionDuration),"0s");
    await page.locator("#rail button").first().tap();
    for(let i=0;i<32;i++){
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert.equal(await page.locator("#compact li:visible").count(),await page.locator(".node.shown").count());
      if(i<31)await page.tap("#next");
    }
    await check("#s08-4","Slide 8/8 · Step 4/4");
    await page.setViewportSize({width:1366,height:768});
    await page.goto(base+"#s02-4");
    await check("#s02-4","Slide 2/8 · Step 4/4");
    const diagram=page.getByRole("img",{name:"Start with the EC2 boxes."});
    assert.ok(await diagram.isVisible());
    for(const word of ["EC2","Docker Compose","S3","PostgreSQL","Redis","Celery","Model API"]){
      assert.ok(await diagram.locator(".shown text").filter({hasText:word}).first().isVisible());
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
    console.log("PASS offline browser navigation, motion, width and feedback");
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
