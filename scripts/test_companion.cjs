const assert = require("node:assert/strict");
const fs = require("node:fs");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright-core");
const catalog = require("../anchors.json");

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: process.env.CHROME_SINGLE_PROCESS ? ["--single-process","--in-process-gpu"] : []
  });
  try {
    const page = await browser.newPage({offline:true});
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("request", req => { if (/^https?:/.test(req.url())) errors.push(req.url()); });
    await page.goto(pathToFileURL(__dirname+"/../companion.html").href+"#p-veto-b");
    assert.equal(await page.locator(":target").getAttribute("id"), "p-veto-b");
    const data = await page.evaluate(() => ({
      beats: acts.flatMap(act => act.beats.map((b,j)=>[act.id+"-"+(j+1),b.title])),
      mapped: Object.entries(notes).map(([route,[title]])=>[route,title]),
      links: Array.from(document.querySelectorAll("article>a"), a=>a.hash.slice(1)),
      ids: Array.from(document.querySelectorAll("aside"), item=>{
        if (item.querySelector("a").hash !== "#"+item.id ||
            !item.querySelector("textarea").labels[0].textContent.includes(item.id) ||
            !item.querySelector("p").textContent.trim()) throw Error(item.id);
        return item.id;
      })
    }));
    assert.deepEqual(data.mapped, data.beats);
    assert.deepEqual(data.links, data.beats.map(([route])=>route));
    assert.deepEqual(data.ids, catalog.paragraphs);
    const productionIds = data.ids.filter(id => id.startsWith("p-ops-"));
    assert.equal(productionIds.length, 54);
    for (const [route] of data.beats) {
      assert.ok(productionIds.includes("p-ops-"+route+"-mechanism"));
      assert.ok(productionIds.includes("p-ops-"+route+"-failure"));
    }
    assert.equal(new Set(data.ids).size, data.ids.length);
    const item = page.locator("#p-veto-b");
    await item.locator("summary").click();
    const text = "Check <b>H06</b> & receipt";
    await item.locator("textarea").fill(text);
    await item.locator("button").click();
    assert.equal(await item.locator(".editor").getAttribute("href"), null);
    await item.locator("input").check();
    await item.locator("button").click();
    const json = await item.locator("pre").textContent();
    assert.deepEqual(JSON.parse(json), {schema:"stc-feedback/v1", presentation:catalog.presentation,
      anchor:{type:"paragraph",id:"p-veto-b"},text,consent:true});
    const editor = new URL(await item.locator(".editor").getAttribute("href"));
    assert.equal(editor.origin+editor.pathname,"https://github.com/newdarwindev/stc-legal-ai-systems/new/main");
    const [download] = await Promise.all([page.waitForEvent("download"),item.locator(".save").click()]);
    assert.match(download.suggestedFilename(),/^[a-f0-9]{24}\.json$/);
    assert.deepEqual([...editor.searchParams],[["filename","feedback/submissions/"+download.suggestedFilename()]]);
    assert.equal(fs.readFileSync(await download.path(),"utf8"),json);
    for (const width of [320,390,1366]) {
      await page.setViewportSize({width,height:800});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    const production = page.locator("#p-ops-doc-intake-5-failure");
    await production.locator("summary").click();
    await production.locator("textarea").fill("Verify the retry budget");
    await production.locator("input").check();
    await production.locator("button").click();
    assert.equal(JSON.parse(await production.locator("pre").textContent()).anchor.id,
      "p-ops-doc-intake-5-failure");
    await item.locator("input").uncheck();
    assert.equal(await item.locator(".save").getAttribute("href"),null);
    assert.equal(await item.locator(".editor").getAttribute("href"),null);
    assert.deepEqual(errors,[]);
    console.log("PASS companion",data.beats.length,"beats,",data.ids.length,"paragraphs and offline feedback");
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
