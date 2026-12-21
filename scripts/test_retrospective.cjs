// Run from disk with the same Playwright/Chromium setup as test_board.cjs.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright-core");

const article = pathToFileURL(__dirname + "/../archive-article.html").href;
const widths = [320, 390, 768, 1366];
const talkLinks = new Set();

// Pin the revised prose separately from the figure markup.
const prose = fs.readFileSync(new URL(article), "utf8")
  .replaceAll("archive-talk.html","presentation.html").replaceAll("archive-board.html","index.html")
  .replace(/    <figure class="example"[^]*?    <\/figure>\n\n/g, "");
assert.equal(require("node:crypto").createHash("sha256").update(prose).digest("hex"),
  "a27bc42d440b85a4c70dc2f8f60d79f2e887c5dddfb0d68f9693eb333dd6bc85", "approved article with interview rubric HTML");

// Look for evidence in the drawing itself at each step, independently of its caption.
const sequences = {
  cloud: ["Original", "Work", "Record"],
  receipt: ["No receipt", "Empty", "Job ID"],
  dispatch: ["All slots busy", "admit B", "pause refill"],
  pools: ["4 slots", "40,000 tokens/min", "Token ceiling"],
  capacity: ["+20 pages/min", "200 pages", "−20/min"],
  retry: ["Resume B", "after commit", "Retry skips B", "Compare marks"],
  context: ["Missing", "Cut for space", "Displaced"],
  review: ["Gave", "Recorded", "Ready to draft", "B recorded the statement."],
  quota: ["429", "Retry", "GPT-3.5", "Both paths"],
  ops: ["Alert", "Authorize", "Receipt"],
  audit: ["Case Y", "Where did A lose the heading?", "Cut from input"]
};

// Runs in the browser. Hidden SVG groups still have bounding boxes.
function inspectFigure(figure, still) {
  const svg = figure.querySelector("svg");
  const box = svg.getBoundingClientRect();
  const column = figure.parentElement.getBoundingClientRect();
  const shown = node => {
    for (; node && node !== figure; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === "none" || style.visibility === "hidden" || !+style.opacity) return false;
    }
    return true;
  };
  const labels = [...svg.querySelectorAll("text")].filter(shown);
  const problems = [];
  if (!svg.getAttribute("aria-label") || !figure.getAttribute("aria-labelledby")) problems.push("labels");
  if (!box.height || box.left < column.left - 1 || box.right > column.right + 1 ||
      document.documentElement.scrollWidth > innerWidth) problems.push("column");
  if (shown(figure.querySelector(".summary")) !== still) problems.push("static caption");
  if (still && matchMedia("print").matches) {
    for (const layer of svg.querySelectorAll('[data-at]:not([data-at~="s"])')) {
      if (getComputedStyle(layer).display !== "none") problems.push("inactive print layer");
    }
  }
  const rects = labels.map(t => t.getBoundingClientRect());
  rects.forEach((r, i) => {
    if (r.left < box.left - 1 || r.top < box.top - 1 || r.right > box.right + 1 ||
        r.bottom > box.bottom + 1 || r.height < 10) problems.push(labels[i].textContent);
    for (const [j, other] of rects.slice(0, i).entries()) {
      if (Math.min(other.right, r.right) - Math.max(other.left, r.left) > 1 &&
          Math.min(other.bottom, r.bottom) - Math.max(other.top, r.top) > 1)
        problems.push(labels[j].textContent + " overlaps " + labels[i].textContent);
    }
  });
  for (const b of [...figure.querySelectorAll("button")].filter(shown)) {
    const r = b.getBoundingClientRect();
    if (still || r.left < column.left - 1 || r.right > column.right + 1 || r.height < 36)
      problems.push(b.textContent);
  }
  const row = selector => svg.querySelector(selector)?.getBoundingClientRect().top - box.top;
  return {
    key: figure.dataset.example, problems, text: labels.map(t => t.textContent),
    order: row(".original") < row(".mention"), window: row(".window") / box.height,
    arrows: [...svg.querySelectorAll(".trace")].filter(shown).length
  };
}

async function checkStills(page, width) {
  const figures = page.locator("article figure");
  assert.equal(await figures.count(), Object.keys(sequences).length);
  for (const figure of await figures.all()) {
    const view = await figure.evaluate(inspectFigure, true);
    assert.deepEqual(view.problems, [], view.key + " still at " + width + " " + view.problems);
    assert.ok(view.text.join(" ").includes(sequences[view.key].at(-1)), view.key);
  }
}

async function checkMotion(page) {
  await page.clock.install({time: new Date("2026-01-01T00:00:00Z")});
  await page.clock.pauseAt(new Date("2026-01-01T00:00:10Z"));
  for (const reducedMotion of ["no-preference", "reduce"]) {
    for (const width of widths) {
      await page.emulateMedia({media: "screen", reducedMotion});
      await page.setViewportSize({width, height: 800});
      await page.goto(article);
      await page.clock.fastForward(15000);
      assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
      for (const [key, frames] of Object.entries(sequences)) {
        const figure = page.locator('figure[data-example="' + key + '"]');
        const [play, previous, next] = await figure.locator(".controls button").all();
        const check = async (index, moving = false) => {
          const message = [key, index + 1, width, reducedMotion].join(" ");
          const effects = await figure.evaluate(f => {
            const animations = f.querySelector("svg").getAnimations({subtree: true});
            for (const a of animations) a.finish();
            return animations.length;
          });
          if (reducedMotion === "reduce" || moving)
            assert.equal(effects > 0, moving && reducedMotion !== "reduce", message + " motion");
          const view = await figure.evaluate(inspectFigure, false);
          assert.deepEqual(view.problems, [], message + " " + view.problems);
          assert.ok(view.text.join(" ").includes(frames[index]), message + " " + view.text);
          assert.equal(await figure.getAttribute("data-step"), String(index + 1), message);
          const href = await figure.locator("a.talk-frame").getAttribute("href");
          assert.match(href,/^archive-talk\.html#[a-z]+(\/\d+)?$/);
          talkLinks.add(href);
          assert.ok((await figure.getByRole("status").textContent()).startsWith("Step " + (index + 1)));
          assert.equal(await previous.isDisabled(), index === 0);
          assert.equal(await next.isDisabled(), index === frames.length - 1);
          if (key === "review") assert.equal(view.text.some(t => t.includes("locked")), index < 2);
          if (key === "context") assert.equal(view.window < .3, index === 2);
        };
        await check(0);
        await figure.scrollIntoViewIfNeeded();
        await play.focus();
        await page.keyboard.press("Enter");
        assert.equal(await play.textContent(), "Pause");
        assert.ok(await play.evaluate(b => b.matches(":focus-visible") && getComputedStyle(b).outlineStyle !== "none"));
        await page.keyboard.press("Space");
        await page.clock.fastForward(10000);
        await check(0);
        await play.click();
        for (let i = 1; i < frames.length; ++i) {
          await page.clock.fastForward(5000);
          await check(i, true);
        }
        await page.clock.fastForward(15000);
        assert.equal(await play.textContent(), "Replay");
        await check(frames.length - 1);
        await play.click();
        await check(0);
        for (let i = 1; i < frames.length; ++i) {
          await next.press("Enter");
          await check(i);
          assert.equal(await play.textContent(), i === frames.length - 1 ? "Replay" : "Play");
        }
        for (let i = frames.length - 2; i >= 0; --i) {
          await previous.press("Space");
          await check(i);
        }
        if (key === "context") {
          for (const i of [1, 2, 1]) {
            const b = figure.locator(".lever button").nth(i - 1);
            await b.focus();
            await page.keyboard.press("Enter");
            assert.equal(await b.getAttribute("aria-pressed"), "true");
            await check(i);
          }
        }
      }
      const last = page.locator(".controls").last().locator("button").first();
      await last.click();
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.getByRole("button", {name: "Pause", exact: true}).waitFor({state: "hidden", timeout: 2000});
      await page.emulateMedia({media: "print"});
      await checkStills(page, width);
      assert.equal(page.url(), article);
    }
  }
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: process.env.CHROME_SINGLE_PROCESS ? ["--single-process", "--in-process-gpu"] : []
  });
  try {
    const errors = [];
    const page = await browser.newPage({offline: true});
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", req => { if (/^https?:/.test(req.url())) errors.push(req.url()); });
    page.on("requestfailed", req => errors.push(req.url()));
    for (const entry of ["archive-board.html#doc-intake-1", "companion.html"]) {
      const url = new URL(entry, article).href;
      await page.goto(url);
      const link = page.getByRole("link", {name: "Read the retrospective", exact: true});
      for (const width of widths) {
        await page.setViewportSize({width, height: 800});
        const box = await link.boundingBox();
        assert.ok(box && box.x >= 0 && box.x + box.width <= width && box.y + box.height < 800,
          entry + " link at " + width);
      }
      await link.focus();
      await Promise.all([page.waitForURL(article), page.keyboard.press("Enter")]);
      await page.goBack();
      assert.equal(page.url(), url);
    }

    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setScriptExecutionDisabled", {value: true});
    await page.goto(article);
    assert.equal(await page.locator("main article h1").count(), 1);
    const chapters = await page.locator("article h2").count();
    assert.equal(chapters,6);
    assert.equal(Object.values(sequences).flat().length,36);
    for(const [id,pattern] of Object.entries({
      receipt:/checksums/, dispatch:/unit of recovery/, recovery:/commit.*ACK.*unique constraint/i,
      capacity:/80 pages.min.*90 result writes.min.*60 RPM.*40,000 TPM.*40 pages.min/,
      workload:/Ingestion under load/, sources:/Source notes/
    }))assert.match(await page.locator("#"+id).innerText(),pattern);
    for(const key of Object.keys(sequences)){
      const link=page.locator('figure[data-example="'+key+'"] strong a');
      assert.equal(await link.getAttribute("href"),"#"+key+"-title");
    }
    const rubric = page.locator("#eval-rubric");
    assert.equal(await rubric.locator("dt").count(), 3);
    assert.match(await rubric.innerText(), /release veto/);
    assert.match(await rubric.innerText(), /40-case comparison/);
    assert.match(await rubric.innerText(), /pairwise human review/);
    const paragraphs = page.locator("article > p");
    const words = (await paragraphs.allTextContents()).join(" ").trim().split(/\s+/).length;
    assert.ok(words >= 1050 && words <= 1700, words + " body words");
    for (const width of widths) {
      await page.setViewportSize({width, height: 800});
      await checkStills(page, width);
      await page.emulateMedia({media: "print"});
      await checkStills(page, width);
      await page.emulateMedia({media: "screen"});
      const layout = await page.evaluate(() => {
        const p = document.querySelector("article > p");
        const style = getComputedStyle(p);
        const blocks = [...document.querySelectorAll("p,h1,h2,footer a")];
        return {
          measure: p.getBoundingClientRect().width,
          size: parseFloat(style.fontSize),
          leading: parseFloat(style.lineHeight),
          fits: document.documentElement.scrollWidth <= innerWidth && blocks.every(node => {
            const r = node.getBoundingClientRect();
            return r.left >= 0 && r.right <= innerWidth && r.height > 0;
          })
        };
      });
      assert.ok(layout.fits && layout.size >= 18 && layout.leading >= layout.size * 1.5,
        "reading layout at " + width);
      if (width >= 1024) assert.ok(layout.measure >= 680 && layout.measure <= 740);
    }
    await page.keyboard.press("Tab");
    assert.ok(await page.locator("a:focus-visible").count());
    await page.emulateMedia({media: "print"});
    assert.equal(await page.locator("nav").count(),2);
    for(const nav of await page.locator("nav").all())assert.ok(await nav.isHidden());
    assert.ok(await paragraphs.last().isVisible() && await page.locator("footer p").first().isVisible());
    for (const format of ["A4", "Letter"]) {
      const pdf = await page.pdf({format});
      assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
    }
    await session.send("Emulation.setScriptExecutionDisabled", {value: false});
    for (const href of await page.locator("a").evaluateAll(links => links.map(a => a.href))) {
      const local = new URL(href);
      if (local.protocol !== "file:") continue;
      assert.ok(fs.existsSync(local), href);
      if (local.hash && local.pathname.endsWith(".html")) {
        await page.goto(href);
        assert.equal(await page.locator(":target").count(), 1, href);
      }
    }
    await checkMotion(page);
    await page.emulateMedia({media:"screen", reducedMotion:"reduce"});
    for(const href of talkLinks){
      await page.goto(new URL(href,article).href);
      const [scene,step="1"]=href.split("#")[1].split("/");
      assert.equal(await page.locator('#scenes [aria-current="page"]').getAttribute("href"),"#"+scene);
      assert.ok((await page.locator("#counter").innerText()).startsWith("Step "+step+"/"));
    }
    await page.goto(article+"#capacity-title");
    const burst = page.locator('[data-example="capacity"]');
    await burst.getByRole("button",{name:"Next"}).click();
    await burst.getByRole("button",{name:"Next"}).click();
    await burst.locator("svg").click();
    await page.waitForURL(new URL("archive-talk.html#chatops",article).href);
    assert.match(await page.locator("#detail").innerText(),/Clearing 200 takes 10 minutes/);
    assert.deepEqual(errors, []);
    console.log("PASS retrospective ·", words, "body words · keyboard entry and return, offline without JS,",
      widths.join("/"), "px, local links, A4 and Letter, 11 figures, 36 frames, playback, packing lever and reduced motion");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
