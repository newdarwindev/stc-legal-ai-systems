// Offline integration check for the retained interview board. No private input required.
const assert = require("node:assert/strict");
const {chromium} = require("playwright-core");
const {pathToFileURL} = require("node:url");
const path = require("node:path");

const additions = {
  scope: ["Coverage starts on delivery.", "One authorized collection", "Insufficient evidence"],
  budget: ["20 M indexed passages", "API p95 ≤ 4 s", "10 questions/s × 2 s mean"],
  contract: ["202 · job + rev IDs", "GET /jobs/{id}", "Doc · revision · page · span"],
  paths: ["Workers", "Retriever", "Quote from store"],
  replace: ["Bulk import → edit waits", "Reserved edit worker", "Retry · doc + rev + span", "v2 · Payment"],
  decide: ["Supported claims / all claims", "Count false refusals", "Separate wait, search, generation", "24 of 32 slots · 75%"]
};
const steps = Object.entries(additions).flatMap(([id,names])=>names.map((text,i)=>({
  fragment:"#"+id+(i?"/"+(i+1):""), text
})));
assert.equal(steps.length,20);

// Store browser references, not serialized stand-ins for DOM identity.
function remember() {
  const board = document.querySelector("#drawing");
  const groups = Array.from(board.children);
  const originals = groups.map(g=>({
    g, contents:g.innerHTML, children:Array.from(g.childNodes),
    bounds:Array.from(g.children,child=>JSON.stringify(child.getBBox()))
  }));
  const matrix = () => {
    const {a,b,c,d,e,f}=board.getScreenCTM();
    return [a,b,c,d,e,f].join();
  };
  const originalMatrix=matrix();
  const mutations=[];
  new MutationObserver(records=>mutations.push(...records)).observe(board,{
    childList:true,subtree:true,characterData:true
  });
  window.inspectPrefix = (count,previous) => {
    const requireState = (ok,problem)=>{if (!ok) throw Error(count+" · "+problem)};
    requireState(document.querySelector("#drawing")===board,"SVG replaced");
    requireState(board.children.length===count,"wrong prefix length");
    requireState(board.getAttribute("viewBox")==="0 0 1260 536","viewBox changed");
    if (innerWidth>=1001) requireState(matrix()===originalMatrix,"desktop camera moved");
    for(const record of mutations.splice(0)) {
      requireState(record.target===board,"changed ink");
      for(const g of [...record.removedNodes,...record.addedNodes])
        requireState(+g.dataset.cue>Math.min(count,previous),"relocated prefix");
    }
    const canvas=document.querySelector("#canvas").getBoundingClientRect();
    for(let i=0;i<count;i++) {
      const {g,contents,children,bounds}=originals[i];
      requireState(board.children[i]===g && +g.dataset.cue===i+1,"wrong group reference");
      requireState(g.hasAttribute("data-current")===(i===count-1),"wrong highlight");
      requireState(g.innerHTML===contents,"changed contents in "+g.dataset.mark);
      requireState(children.every((c,j)=>c===g.childNodes[j]),"recreated mark");
      requireState(bounds.every((b,j)=>b===JSON.stringify(g.children[j].getBBox())),"moved mark");
      const labels=Array.from(g.querySelectorAll("text"));
      requireState(labels.length>=2 && g.getBBox().width>100,"insubstantial addition");
      for(const text of labels) {
        const style=getComputedStyle(text);
        requireState(text.checkVisibility({opacityProperty:true,visibilityProperty:true}) &&
          style.fill!=="none" && text.getBoundingClientRect().height>=11,"invisible label");
      }
      if (innerWidth>=1001 || i===count-1) {
        const inside=labels.filter(t=>{
          const b=t.getBoundingClientRect();
          return b.left>=canvas.left && b.right<=canvas.right && b.top>=canvas.top && b.bottom<=canvas.bottom;
        });
        requireState(innerWidth>=1001 ? inside.length===labels.length : inside.length>0,"missing ink in viewport");
      }
    }
    return board.innerHTML;
  };
  return groups.map(g=>[g.dataset.mark,g.textContent]);
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,
    args:process.env.CHROME_SINGLE_PROCESS?["--single-process","--in-process-gpu"]:[]});
  try {
    const page=await browser.newPage({offline:true,reducedMotion:"reduce",hasTouch:true});
    const key=k=>page.keyboard.press(k);
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    let reference;
    for (const [width,height] of [[320,700],[390,844],[1366,768]]) {
      await page.setViewportSize({width,height});
      for (const entry of ["index.html","presentation.html"]) {
        const base=pathToFileURL(path.resolve(__dirname,"..",entry)).href;
        await page.goto(base+"#decide/4");
        const groups=await page.evaluate(remember);
        assert.equal(groups.length,20);
        assert.equal(new Set(groups.map(([key])=>key)).size,20);
        groups.forEach(([key,text],i)=>assert.ok(key && text.includes(steps[i].text),key));
        let previous=20;
        const inspect=async n=>{
          const value=await page.evaluate(([n,prev])=>window.inspectPrefix(n,prev),[n,previous]);
          previous=n;
          assert.equal(page.url(),base+steps[n-1].fragment);
          return value;
        };
        const states=[];
        await key("Home");
        for(let i=0;i<steps.length;i++){
          if(i) await key("ArrowRight");
          states.push(await inspect(i+1));
          await key("r");
          assert.equal(await inspect(i+1),states[i]);
          assert.equal(await page.evaluate(()=>document.getAnimations().length),0);
        }
        if (!reference) reference=states;
        else assert.deepEqual(states,reference);
        for(let i=19;i>=1;i--) {
          await key("ArrowLeft");
          assert.equal(await inspect(i),states[i-1]);
        }
        if(width<1001) {
          const offset=()=>page.locator("#canvas").evaluate(c=>c.scrollLeft);
          const start=await offset();
          await page.locator("#focus").tap();
          assert.ok(await offset()>start+100);
          await page.locator("#fit").tap();
          assert.ok(await page.evaluate(()=>drawing.getBoundingClientRect().width<=canvas.clientWidth+1));
          await page.locator("#canvas").tap();
          assert.equal(await page.locator("#pan").getAttribute("aria-pressed"),"true");
          await page.locator("#focus").tap();
          assert.equal(await inspect(1),states[0]);
        }
        await page.emulateMedia({reducedMotion:"no-preference"});
        const animated=()=>page.evaluate(()=>document.getAnimations().map(a=>a.effect.target.closest("[data-cue]")?.dataset.cue));
        for(let n=2;n<=20;n++) {
          await key("PageDown");
          const targets=await animated();
          assert.ok(targets.length && targets.every(id=>id===String(n)));
          await key("r");
          assert.deepEqual(await animated(),[String(n)]);
          assert.equal(await inspect(n),states[n-1]);
        }
        await key("PageUp");
        assert.deepEqual(await animated(),[]);
        await key("r");
        await page.emulateMedia({reducedMotion:"reduce"});
        await page.waitForFunction(()=>!document.getAnimations().length);
        for(let i=0;i<steps.length;i++) {
          await page.goto(base+steps[i].fragment);
          await page.reload();
          assert.equal(await page.locator("#drawing").innerHTML(),states[i]);
        }
        console.log("PASS",entry,width,"· all 20 prefixes, stable nodes, geometry, reversal, replay and cold links");
      }
    }
    await page.goto(pathToFileURL(path.resolve(__dirname,"../history.html")).href);
    await page.locator('a[href="standalone.html"]').click();
    await page.locator("#progress button").first().waitFor();
    await key("End");
    assert.match(await page.locator("#drawing").textContent(),/24 of 32/);
    assert.deepEqual(errors,[]);
  } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1});
