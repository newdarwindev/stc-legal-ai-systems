// Standalone offline check. Keep these expectations independent of the deck's scene data.
const assert = require("node:assert/strict");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright-core");
const deck = pathToFileURL(__dirname + "/../archive-talk.html").href;
const article = new URL("archive-article.html",deck).href;

// Prose target, figure, visible drawing and (where relevant) the decision in the caption.
const frames = {
  evaluation: [
    ["eval-rubric","audit",/Whole cases.*Calibration.*Regression.*Sealed test/],
    ["eval-rubric","audit",/Held-out revision.*Baseline and candidate/,/question, manifest and evidence revision/],
    ["eval-rubric","audit",/Source IDs.*Match the revision.*Exact text at locator/],
    ["eval-rubric","audit",/Grounding.*veto.*Coverage.*Review burden/],
    ["eval-judge","audit",/Code.*LLM judge.*Lawyer.*veto either/,/Hide version names.*reverse the order/],
    ["eval-trace","context",/OCR loss.*Retrieval miss.*Context packing drop.*Unsupported writing/],
    ["eval-rubric","audit",/False abstention.*Median review minutes.*95th percentile.*Include retries/],
    ["eval-judge","audit",/revision 3.*B gave the statement.*“B” · page 4, line 8.*Insufficient evidence.*Abstain.*Critical.*lawyer/],
    ["eval-calibration","audit",/Critical 3 1 missed Noncritical 2 false alarms 14 Sensitivity 3\/4 · disagreement 3\/20/],
    ["eval-audit","audit",/6 mandatory.*5 flags \+ 1 flip.*14 stable.*Sample 4.*10 of 20.*1 false negative.*Both orders missed/,/disagreements, high risk and low confidence.*agreements by slice/]
  ],
  veto: [
    ["eval-pair","context",/Recall@5 · 1\/1 for both/],
    ["eval-pair","context",/Baseline.*Heading kept.*Candidate.*Heading cut/],
    ["eval-pair","context",/Kept Recorded.*Cut Gave.*Grounding 0/,/lawyer.*vetoes A.*unblinds/],
    ["eval-pair","audit",/12 min.*8 min.*Block release.*1 new critical error in 40 cases/],
    ["eval-fix","context",/Revision 3 · page 4 · lines 7–8.*B Other account B gave it.*Recorded by B B recorded it.*Speaker unknown/,/same search hits, two lines and writer/],
    ["eval-slices","audit",/Long files 3\/4 4\/4 Noisy scans 2\/4 3\/4 Conflicts 4\/4 abstain 4\/4 abstain.*5\/8 to 7\/8/,/needless refusal/],
    ["eval-cost","audit",/108 min 96 min.*\$12\.00 \$12\.60.*\$1\.00 \$1\.05.*both judge orders/,/60¢ more.*12 lawyer minutes.*fresh sealed test/]
  ],
  rollout: [
    ["rollout","capacity",/No client exports/,/After lawyer sign-off, cap shadow and judge work separately.*20 pages\/min.*200-page backlog cannot drain/],
    ["rollout","audit",/Reviewer.*disagreements/,/sampled agreement/],
    ["rollout","capacity",/Keep current/,/critical claim stops the trial/],
    ["rollout","capacity",/Start small/,/cost per completed case/]
  ]
};

// Detect labels straddling a panel or printed over a connector, even when
// the text itself fits the SVG. Compare in local viewBox coordinates.
function inspectDrawing(svg) {
  const issues=[], labels=[];
  const bounds=svg.viewBox.baseVal;
  const panels=[...svg.querySelectorAll("rect")].map(n=>n.getBBox());
  const lines=[...svg.querySelectorAll(".wire,.rule,.mark")].flatMap(path=>{
    const points=[];
    const length=path.getTotalLength();
    for(let d=0;d<=length;d+=2)points.push(path.getPointAtLength(d));
    return points;
  });
  for(const node of svg.querySelectorAll("text")){
    const {x,y,width,height}=node.getBBox(), right=x+width, bottom=y+height;
    const name=node.textContent;
    if(x<0||y<0||right>bounds.width||bottom>bounds.height||node.getBoundingClientRect().height<11)
      issues.push("outside or too small "+name);
    for(const p of panels){
      if(right<=p.x||bottom<=p.y||x>=p.x+p.width||y>=p.y+p.height)continue;
      if(x<p.x+2||right>p.x+p.width-2||y<p.y||bottom>p.y+p.height)issues.push("panel edge "+name);
    }
    if(lines.some(p=>p.x>x&&p.x<right&&p.y>y&&p.y<bottom))issues.push("line through "+name);
    for(const l of labels){
      if(Math.min(right,l.right)-Math.max(x,l.x)>1&&Math.min(bottom,l.bottom)-Math.max(y,l.y)>1)
        issues.push(l.name+" overlaps "+name);
    }
    labels.push({x,y,right,bottom,name});
  }
  return {issues,text:labels.map(l=>l.name).join(" ")};
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,
    args:process.env.CHROME_SINGLE_PROCESS?["--single-process","--in-process-gpu"]:[]});
  try {
    const page=await browser.newPage({offline:true,hasTouch:true,reducedMotion:"reduce"});
    const errors=[];
    page.on("pageerror",err=>errors.push(err.message));
    page.on("requestfailed",r=>errors.push(r.url()));
    for(const [width,height] of [[1366,768],[390,844],[320,700]]){
      await page.setViewportSize({width,height});
      await page.goto(deck+"#evaluation");
      for(const [scene,steps] of Object.entries(frames)){
        for(const [i,[prose,figure,labels,caption]] of steps.entries()){
          const hash="#"+scene+(i?"/"+(i+1):"");
          const context=width+" "+hash;
          assert.equal(page.url(),deck+hash,context);
          assert.equal(await page.locator("#counter").innerText(),`Step ${i+1}/${steps.length}`,context);
          const state=await page.locator("#drawing").evaluate(inspectDrawing);
          assert.deepEqual(state.issues,[],context);
          assert.match(state.text,labels,context);
          if(caption)assert.match(await page.locator("#detail").innerText(),caption,context);
          const synthetic=(scene==="rollout"&&i===0)||scene==="veto"||(scene==="evaluation"&&i>=7);
          assert.match(await page.locator("#topic span").innerText(),synthetic?/Synthetic/:/Proposed/,context);
          const urls=await page.locator("#sources a").evaluateAll(nodes=>nodes.map(a=>a.href));
          assert.deepEqual(urls,[article+"#"+prose,article+"#"+figure+"-title"],context);
          assert.equal(await page.evaluate(()=>document.getAnimations().length),0,context);
          if(width===390)await page.locator("#next").tap();
          else await page.keyboard.press("ArrowRight");
        }
      }
      console.log("PASS",width,"· 21 evaluation, veto and rollout states with exact prose and figure links");
    }
    await page.goto(article);
    const prose={
      "eval-rubric":/2022–23.*propose today.*synthetic.*whole case.*Deterministic checks.*release veto/s,
      "eval-trace":/OCR loss.*retrieval miss.*packing drop.*unsupported writing/,
      "eval-judge":/verbatim quote.*insufficient evidence.*reverse order.*never decide release.*pairwise human review.*veto either/s,
      "eval-calibration":/separate held-out set.*synthetic calibration.*20 pairs.*3\/4 sensitivity.*3\/20 disagreements.*false negative/s,
      "eval-audit":/five flags plus one order flip.*14 agreements.*ten pairs.*all 20 labels/s,
      "eval-pair":/synthetic 40-case.*12 to 8 minutes.*1\/1.*vetoes A.*blocks release/s,
      "eval-fix":/same question.*two-line budget.*only the packer.*lines 7–8.*speaker unknown/s,
      "eval-slices":/3\/4 to 4\/4.*2\/4 to 3\/4.*needless abstention.*unresolved conflicts/,
      "eval-cost":/108 to 96 minutes.*\$12\.00 to \$12\.60.*fresh sealed comparison/,
      rollout:/suppress candidate exports.*replay the same burst/
    };
    for(const [id,pattern] of Object.entries(prose)){
      await page.goto(article+"#"+id);
      const target=page.locator(":target");
      assert.equal(await target.count(),1,id);
      const body=await target.evaluate(el=>{
        if(!el.matches("h2,h3"))return el.innerText;
        const paragraphs=[];
        for(let p=el.nextElementSibling;p?.matches("p");p=p.nextElementSibling)paragraphs.push(p.innerText);
        return paragraphs.join(" ");
      });
      assert.match(body,pattern,id);
    }
    assert.deepEqual(errors,[]);
    console.log("PASS exact article targets and synthetic examples");
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
