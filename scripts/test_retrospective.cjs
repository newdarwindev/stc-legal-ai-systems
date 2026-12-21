// Run from disk with the same Playwright/Chromium setup as test_board.cjs.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright-core");

const article = pathToFileURL(__dirname + "/../retrospective.html").href;
const widths = [320, 390, 768, 1366];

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
    for (const entry of ["index.html#doc-intake-1", "companion.html"]) {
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
    assert.ok(chapters >= 4 && chapters <= 6);
    const paragraphs = page.locator("article > p");
    const words = (await paragraphs.allTextContents()).join(" ").trim().split(/\s+/).length;
    assert.ok(words >= 1300 && words <= 1700, words + " body words");
    for (const width of widths) {
      await page.setViewportSize({width, height: 800});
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
    assert.ok(await page.locator("nav").isHidden());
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
    assert.deepEqual(errors, []);
    console.log("PASS retrospective ·", words, "body words · keyboard entry and return, offline without JS,",
      widths.join("/"), "px, local links, A4 and Letter");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
