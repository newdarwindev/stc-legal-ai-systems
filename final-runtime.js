(() => {
  // These IDs also anchor the companion article. Each step owns one SVG group.
  const acts = [
    ["topology","Topology","Where would you run document Q&A with citations?",[
      [1,"Start with the reported components","The owner reported API and Celery on EC2 with Docker Compose, S3, PostgreSQL, Redis, a model API and semantic search. Placement is unknown. The manual is an example."],
      [2,"Span two zones with one public ALB","For a 2022–23 design, pay for a public ALB and spare private EC2 capacity in two zones. Accept only ALB traffic at the API listener. Scope roles by workload. Test requests during a zone loss."],
      [3,"Keep scans off the question path","Separate query and Celery pools cost idle EC2 hours. Watch shared DB waits and provider throttles. Use an S3 gateway endpoint for files and a public NAT per zone for model traffic."]
    ]],
    ["failure","Failure","What survives if the writer’s zone goes dark?",[
      [4,"Recover from the receipt","S3 holds versions. Postgres owns jobs, leases, results and publication. Redis carries disposable hints. Drop a hint and time how long a scan of unfinished jobs takes to recover it."],
      [5,"Take the writer’s zone out of service","Pause writes during RDS promotion. Reconnect and check uncertain commits by key. Route to healthy targets, shed bulk work and test surviving slots, egress and quota. Time the first write."],
      [6,"Decide how long the edit can wait","Two zones share a region. Accept a regional pause only if restore drills meet downtime and data loss limits. Otherwise test a second region. Now trace the editor’s page 8 through recovery."]
    ]],
    ["intake","Intake","When can we promise to process the correction?",[
      [7,"Pin the bytes behind page 8","Sign a short-lived PUT for one authorized key. The client uploads directly. Verify S3 version s2 by HEAD. Workers read s2 even after another PUT."],
      [8,"Reserve work before returning 202","Reserve space or defer. Commit all four rows in Postgres. A retry with key k7 and the same input recovers j17, even if the reply was lost."],
      [9,"Crash on either side of commit","Celery claims page 8 at epoch 3. Verify the lease before writing. A crash before commit can cost a second call. After commit, redelivery skips extraction."],
      [10,"Find the limit in pages per minute","1M manuals × 10 pages × 2 passages gives 20M passages. At 1k tokens/page, 40k tokens/min limits extraction to 40 pages/min. Reserve quota for edits. More OCR leaves that limit intact."]
    ]],
    ["evidence","Evidence","When does the timer start in live mode?",[
      [11,"Publish one complete revision","Once all of v2 is searchable, switch the pointer atomically if it’s still the newest edit. Measure receipt to publication. Authorize the reader and pin the published IDs before retrieval."],
      [12,"Trace the live and demo lines","Both say “timer.” If the live span drops from rank 6 at a top-five cutoff, fix ranking. If packing strips its heading, restore context. If both survive, inspect the generated claim."],
      [13,"Test the simplest search first","Start with exact text search on allowed revisions. Measure recall at ten for paraphrases. Try hybrid search for misses, reranking for low placement or a wider window for missing headings."],
      [14,"Open the cited sentence","Resolve the supplied span ID and exact quote. Recheck access. Yesterday’s v1 link still says “at launch.” A new v2 answer needs the live heading and “first click.” Abstain if unsupported."]
    ]],
    ["budgets","Budgets","Can we afford a second look at conflicting evidence?",[
      [15,"Leave 400 ms for variation","Plan 3,600 ms across five stages. Measure p95 end to end and by slice. Stage percentiles don’t add. If conflicts miss 4 s, trace slot wait and generation separately."],
      [16,"Charge every attempt to the question","Reserve input and maximum output for every attempt. Compare once if time and a slot remain. Allow time to verify. Abstain on unresolved conflicts."],
      [17,"Size for the mean, then test bursts","At 10 questions/s and 1.2 calls each, a 2 s mean gives 24 busy slots out of 32. Replay bursts and zone loss. Divide all query spend, including retries and refusals, by supported answers."]
    ]],
    ["eval","Evaluation","Would you enable the conflict check?",[
      [18,"Pair the same held-out cases","A drafts once. B can compare conflicts. Hold out whole manual families. Replay identical questions, access, revisions, passages and arrivals. Include noisy scans and a missing clock time."],
      [19,"Check the quote, then the claim","A real demo quote can give the wrong live answer. Match IDs and quotes. Use blind human review for support, omissions and refusals. Calibrate any model grader and have people settle disputes."],
      [20,"Hold B despite four more supported answers","B fixes four refusals but misses conflict p95 by 300 ms. Retest before shadow or canary. An unsafe answer or lost job vetoes release. Roll back the configuration and keep accepted work."]
    ]]
  ];
  const el = id => document.getElementById(id);
  // Projections of one synthetic edit, keyed by the global reveal number.
  // The strip belongs to the camera frame, so panning never moves the sample.
  const examples = {
    4: ["Row write", "RDS PostgreSQL · recovery",
`receipt(tenant_id,retry_key,job_id)
       (t1,       k7,       j17)
UNIQUE (tenant_id,retry_key)
outbox(event_id,job_id,sent_at)
      (e1,      j17,   NULL)`,
      "IDs only. Stamp sent_at after dispatch. Recover a lost hint by scanning jobs."],
    7: ["Wire payload", "Client → API → S3",
`POST /finalize   ·   retry_key=k7
{"upload_id":"u8", "object_version":"s2"}
u8 → object_key=m4
HEAD m4 @ s2 · size + checksum OK`,
      "No bytes or signed URL in the POST. Verification costs a HEAD request."],
    8: ["Row write", "API → RDS → client",
`BEGIN · reserve 10 pages
revision PK rev_id=v2 object_version=s2
job job_id=j17 rev_id=v2 status=queued
receipt(t1,k7,j17) outbox(e1,j17,NULL)
COMMIT → 202
{"job_id":"j17","status":"queued"}`,
      "Store s2 once. No content in the reply. Poll for progress."],
    9: ["Wire payload", "Redis → Celery → RDS",
`{"job_id":"j17","stage":"extract"}
claim page=8 · lease_epoch=3
lease_until=10:05Z
BEGIN · require live epoch 3
UPSERT result(v2,8,extract) → COMMIT
replay → skip call · 1 row → ACK`,
      "No file, prompt, ACL or credentials. Celery must fetch the job."],
    10: ["Row write", "Celery → RDS · page 8",
`result UNIQUE (rev_id,page,stage)
               (v2,    8,   extract)
pre-commit  · 0 rows → retry on expiry
post-commit · 1 row  → replay adds 0
paid retry · 2 × 1,000 = 2,000 tokens`,
      "One result can cost two calls. Count pages and tokens separately."],
    11: ["Row write", "RDS → Query · snapshot",
`BEGIN · lock document d4
latest_rev_id=v2 AND searchable=true
active_rev_id: v1 → v2 · COMMIT
read d4 · allowed=true
pin rev_id=v2 · access_version=7`,
      "No ACL copy. Verify current access again before returning the answer."],
    12: ["Wire payload", "Query → Model API",
`[{"span_id":"L8","mode":"Live",
  "text":"The timer starts on the first click."},
 {"span_id":"D8","mode":"Demo",
  "text":"The timer starts at launch."}]`,
      "No S3 key or ACL. Spend tokens on the headings to preserve context."],
    13: ["Row read", "Query · ranking test",
`filter doc_id=d4 · rev_id=v2 · allowed
span_id=L8  retrieved=true  rank=6
keep=5      packed=false
model sees D8 without L8`,
      "IDs and ranks omit text. Test reranking before paying for another draft."],
    14: ["Wire payload", "Query → API · citation",
`{"rev_id":"v2","page":8,"span_id":"L8"}
v2 / 8 / L8 → Live
“The timer starts on the first click.”
access_version=7 · allowed → return
changed → recheck · denied → block`,
      "Omit the scan. Opening the link costs a fresh permission check."],
    15: ["Trace", "Synthetic · q8",
`variant=B
lat_ms=3900
citation_ok=true
slice=conflict`,
      "One request, no prompt. Compute p95 across requests."],
    16: ["Tokens", "Synthetic · q8",
`attempt   input   output
1         1000    200
2          500    100
total = 1800 / 2000`,
      "Keep both charges. The comparison leaves 200 tokens."],
    17: ["Rollup", "Synthetic · B",
`100 drafts × 1200
 20 checks ×  600
132,000 tokens / 100
= 1,320 per question`,
      "Count refusals too. Pricing still needs separate input and output totals."]
  };
  function showExample(n) {
    const strip = el("wire-detail");
    const example = examples[n];
    strip.hidden = !example;
    const [kind,route,sample,note] = example ?? ["","","",""];
    strip.querySelector("code").textContent = sample;
    strip.dataset.panel = n>=15 ? "budget" : n>=11 ? "evidence" : "intake";
    strip.querySelector("strong").textContent = kind;
    strip.querySelector("span").textContent = route;
    strip.querySelector("p").textContent = note;
  }
  const pad = n => String(n).padStart(2,"0");
  const hash = (a,s) => "#" + acts[a][0] + "/" + (s+1);
  const narrow = matchMedia("(max-width: 1000px)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const svg = el("drawing"), canvas = el("canvas"), groups = createFinalInk();
  const scenes = el("scenes");
  let act = 0, step = 0, current = 0, view = 0, mode = "focus";
  const views = groups.map(group=>JSON.parse(group.dataset.views));
  // Opt-in pacing in seconds. Each pair of acts takes 3, 4 and 3 minutes respectively.
  const seconds = [34,32,26, 28,32,28, 28,26,28,40, 32,30,26,30, 34,32,24, 22,22,46];
  const play = el("play");
  let timer, deadline, remaining;
  function pause() {
    if (timer) remaining = Math.max(0,deadline-performance.now());
    clearTimeout(timer);
    timer = null;
    play.setAttribute("aria-label","Play");
    play.title = "Play timed walkthrough (10 minutes)";
    play.querySelector("span").textContent = "Play";
    play.querySelector("path").setAttribute("d","M6 4v16l13-8Z");
  }
  function schedule() {
    const delay = remaining ?? seconds[current-1]*1000;
    deadline = performance.now()+delay;
    timer = setTimeout(()=>{
      if (current===groups.length) {
        pause();
        remaining = null;
        return;
      }
      timer = null;
      forward();
      schedule();
    },delay);
  }
  play.hidden = false;
  play.onclick = () => {
    if (timer) return pause();
    if (current===groups.length && remaining==null) go(0);
    play.setAttribute("aria-label","Pause");
    play.title = "Pause timed walkthrough";
    play.querySelector("span").textContent = "Pause";
    play.querySelector("path").setAttribute("d","M8 5v14M16 5v14");
    schedule();
  };
  document.addEventListener("visibilitychange",()=>{ if (document.hidden) pause() });
  window.addEventListener("pagehide",pause);

  scenes.innerHTML = acts.map(([id,name],i) =>
    `<a href="#${id}/1" aria-label="Act ${i+1} · ${name}"><b>${pad(i+1)}</b><span>${name}</span></a>`).join("");

  // Only the viewport scrolls. Even in Focus the SVG retains its viewBox.
  function camera() {
    const small = narrow.matches;
    const stops = views[current-1];
    el("focus").textContent = stops.length>1 ? `Focus ${view+1}/${stops.length}` : "Focus";
    el("focus").title = stops.length>1 ? "Cycle through this step’s details" : "Center on this step";
    const fit = !small || mode === "fit";
    el("camera").hidden = !small;
    canvas.classList.toggle("pan",small && mode === "pan");
    for (const id of ["focus","fit","pan"]) el(id).setAttribute("aria-pressed",id===mode);
    el("gesture").textContent = mode==="pan" ? "Drag to explore" : mode==="fit" ? "Tap to zoom" : "Swipe to step";
    if (fit) {
      svg.style.width = svg.style.height = "100%";
      canvas.scrollTo(0,0);
      return;
    }
    const {width,height} = svg.viewBox.baseVal;
    const scale = Math.min(1.15, canvas.clientWidth/430);
    svg.style.width = width*scale+"px";
    svg.style.height = height*scale+"px";
    const [x,y] = stops[view];
    canvas.scrollTo(x*scale-canvas.clientWidth/2, y*scale-canvas.clientHeight/2);
  }
  for (const id of ["focus","fit","pan"]) el(id).onclick = () => {
    if (id==="focus") view=mode==="focus" ? (view+1)%views[current-1].length : 0;
    mode=id;
    camera();
  };
  canvas.onclick = e => {
    if (!narrow.matches || mode!=="fit") return;
    const p = new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    mode="pan";
    camera();
    const scale=svg.getBoundingClientRect().width/svg.viewBox.baseVal.width;
    canvas.scrollTo(p.x*scale-canvas.clientWidth/2,p.y*scale-canvas.clientHeight/2);
  };
  let drag;
  canvas.onpointerdown = e => {
    if (!canvas.classList.contains("pan") || e.pointerType==="touch") return;
    canvas.setPointerCapture(e.pointerId);
    drag=[canvas.scrollLeft+e.clientX,canvas.scrollTop+e.clientY];
  };
  canvas.onpointermove = e => { if (drag) canvas.scrollTo(drag[0]-e.clientX,drag[1]-e.clientY) };
  canvas.onlostpointercapture = () => { drag=null };
  new ResizeObserver(camera).observe(canvas);
  narrow.onchange = camera;

  function stopInk() {
    svg.getAnimations({subtree:true}).forEach(animation=>animation.cancel());
  }
  function pulse(replay) {
    if (replay) {
      pause();
      remaining = null;
    }
    stopInk();
    if (reduced.matches) return;
    const latest=groups[current-1];
    latest.animate(replay ? [{opacity:1},{opacity:.25},{opacity:1}] : [{opacity:.1},{opacity:1}],
      {duration:replay?540:330,easing:"ease-out"});
    for (const stroke of latest.querySelectorAll("[data-route]")) {
      const length=stroke.getTotalLength();
      stroke.animate([{strokeDasharray:length,strokeDashoffset:length},{strokeDasharray:length,strokeDashoffset:0}],
        {duration:850,delay:Number(stroke.dataset.delay||0),fill:"backwards",easing:"ease-in-out"});
    }
  }
  reduced.onchange = () => { if (reduced.matches) stopInk() };

  function reveal(n,move) {
    stopInk();
    const prior=current;
    if (prior) groups[prior-1].removeAttribute("data-current");
    // Keep the exact same elements in the prefix. Cache detached suffixes for redo.
    while (current>n) groups[--current].remove();
    while (current<n) svg.append(groups[current++]);
    groups[n-1].setAttribute("data-current","");
    svg.setAttribute("aria-label",Array.from(svg.querySelectorAll("text"),t=>t.textContent).join(" · "));
    view=0;
    if (mode==="pan") mode="focus";
    camera();
    if (move && n>prior) pulse(false);
  }
  function render(move) {
    if (timer) pause();
    remaining = null;
    const [id,label,title,steps] = acts[act];
    const [n,note,detail] = steps[step];
    document.querySelector("h1").textContent = title;
    el("topic").textContent = "Act " + pad(act+1) + " · " + label;
    [...scenes.children].forEach((a,i) => {
      if (i===act) a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
    });
    el("status").textContent = n===1 ? "Reported components" : "Reference design · Illustrative";
    el("opening").hidden = n!==1;
    el("annotation").textContent = note;
    el("detail").textContent = detail;
    showExample(n);
    const source = el("sources").firstElementChild;
    source.href = "final-retrospective.html#" + id;
    source.title = title;
    source.setAttribute("aria-label","Read section · "+title);
    el("counter").textContent = `Step ${step+1}/${steps.length}`;
    const progress = el("progress");
    if (progress.dataset.scene !== id) {
      progress.dataset.scene = id;
      progress.replaceChildren(...steps.map(([,name],i) => {
        const b = document.createElement("button");
        b.title = `Step ${i+1} · ${name}`;
        b.setAttribute("aria-label", b.title);
        b.onclick = () => go(act,i);
        return b;
      }));
    }
    [...progress.children].forEach((b,i) => {
      if (i===step) b.setAttribute("aria-current","step");
      else b.removeAttribute("aria-current");
      b.classList.toggle("past",i<step);
    });
    el("controls").hidden = false;
    el("prev").disabled = n===1;
    el("next").firstElementChild.textContent = n===groups.length ? "Restart" : "Next";
    reveal(n,move);
  }
  function go(a,s=0) {
    act = a;
    step = s;
    if (location.hash !== hash(a,s)) history.pushState(null,"",hash(a,s));
    render(true);
  }
  function restore() {
    const [id,n] = location.hash.slice(1).split("/");
    act = Math.max(0,acts.findIndex(a=>a[0]===id));
    step = +n>0 && Number.isInteger(+n) && +n<=acts[act][3].length ? +n-1 : 0;
    render(false);
  }
  function forward() {
    if (current===groups.length) go(0);
    else if (step+1 < acts[act][3].length) go(act,step+1);
    else go(act+1);
  }
  function back() {
    if (step) go(act,step-1);
    else if (act) go(act-1,acts[act-1][3].length-1);
  }
  el("prev").onclick = back;
  el("next").onclick = forward;
  el("replay").onclick = () => pulse(true);
  scenes.onclick = e => {
    const link = e.target.closest("a");
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go([...scenes.children].indexOf(link));
  };
  const full = el("full");
  full.hidden = !document.fullscreenEnabled;
  full.onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  document.onfullscreenchange = () => full.setAttribute("aria-pressed", !!document.fullscreenElement);
  addEventListener("keydown", e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (["ArrowRight","PageDown"].includes(e.key)) forward();
    else if (["ArrowLeft","PageUp"].includes(e.key)) back();
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(acts.length-1,acts.at(-1)[3].length-1);
    else if (/^[1-6]$/.test(e.key)) go(+e.key-1);
    else if (e.key.toLowerCase()==="r") e.shiftKey ? go(act) : pulse(true);
    else return;
    e.preventDefault();
  });
  let start;
  canvas.addEventListener("touchstart",e=>{
    start = mode!=="pan" && e.touches.length===1 && e.touches[0];
  },{passive:true});
  canvas.addEventListener("touchend",e=>{
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.5) dx<0 ? forward() : back();
  });
  addEventListener("hashchange",restore);
  restore();
})();
