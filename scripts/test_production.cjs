// Same offline Chromium setup as test_board.cjs.
const {chromium}=require("playwright-core");
const {pathToFileURL}=require("node:url");
const assert=require("node:assert/strict");
const routes=require("../anchors.json").document.slides.flatMap((id,i)=>
  Array.from({length:[6,6,9,6][i]},(_,j)=>id+"-"+(j+1)));

(async()=>{
  const browser=await chromium.launch({
    executablePath:process.env.CHROME||undefined,
    args:process.env.CHROME_SINGLE_PROCESS?["--single-process","--in-process-gpu"]:[]
  });
  try{
    const page=await browser.newPage({offline:true,reducedMotion:"reduce"});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
    await page.goto(pathToFileURL(__dirname+"/../archive-board.html").href);
    const notes=await page.evaluate(()=>production);
    assert.deepEqual(Object.keys(notes),routes);
    const summary=page.locator("#production summary");
    const key=k=>page.keyboard.press(k);
    const expanded=()=>page.locator("#production").evaluate(el=>el.open);
    assert.equal(await expanded(),false);
    await summary.focus();
    await key("Enter");
    assert.ok(await expanded());
    await key("o");
    assert.equal(await expanded(),false);
    await summary.click();
    const ids=new Set();
    for(const width of [320,390,1366]){
      await page.setViewportSize({width,height:768});
      await page.locator("#deck").focus();
      await key("Home");
      for(const [i,id] of routes.entries()){
        if(i)await key("ArrowRight");
        const state=await page.evaluate(()=>({
          id:location.hash.slice(1)||"doc-intake-1",
          paragraphs:[...document.querySelectorAll("#production p")].map(p=>
            [p.dataset.paragraph,p.textContent,p.getBoundingClientRect().height>0]),
          links:[...document.querySelectorAll("#tool-refs a")].map(a=>a.href),
          overflow:document.documentElement.scrollWidth>innerWidth,
          motion:document.getAnimations().length
        }));
        assert.equal(state.id,id);
        assert.equal(state.overflow,false,id);
        assert.equal(state.motion,0);
        assert.deepEqual(state.paragraphs,Object.entries(notes[id].paragraphs).map(([part,text])=>
          [id+"-"+part,text,true]));
        state.paragraphs.forEach(([key])=>ids.add(key));
        assert.equal(state.links.length,notes[id].refs.length);
        for(const url of state.links)assert.match(url,/^https:\/\//);
      }
    }
    assert.equal(ids.size,54);
    const companion = await page.locator("#production-comment").getAttribute("href");
    assert.equal(companion,"companion.html#p-ops-doc-gate-6-mechanism");
    await key("4");
    await key("x");
    await key("o");
    assert.equal(await expanded(),false);
    assert.ok(await page.isVisible("#experiment"));
    await key("q");
    assert.equal(await summary.isVisible(),false);
    await key("0");
    await page.goBack();
    assert.match(await summary.textContent(),/Shadow/);
    assert.deepEqual(errors,[]);
    console.log("PASS 54 production paragraphs across 27 routes × 3 widths, keyboard, history, sources and offline rendering");
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
