(() => {
  // One step is one 15-second cue. The act owns the lane, including the opener.
  const acts = [
    ["question","Question","When does the timer start in live mode?",[
      [1,"Which sentence can q8 cite?","Pin the reader’s scope, search both indexes and keep the heading. Page 8 has two true sentences. Only Live supports “on the first click.” Trace how revision v2 earned its place in that search."]
    ],"Retrieval"],
    ["receipt","Receipt","What did we accept for page 8?",[
      [2,"Pin the scan before promising work","A public ALB spans two zones. Its private EC2 API authenticates the editor and signs one PUT. Verify S3 version s2, size and checksum. Every retry must read those bytes."],
      [3,"Reserve ten pages before the 202","Commit the reservation, revision, job, receipt and outbox together in RDS. A lost reply costs a lookup. Reusing k7 with different input must fail."],
      [4,"Delete the Redis hint","A private relay dispatches IDs. A sweeper finds unfinished jobs in Postgres. Celery 5.2.7 checks the lease epoch at commit and acknowledges afterward. A pre-commit crash can cost another call."],
      [5,"Pull the writer’s zone mid-edit","Pause admission and leases. Reconnect after promotion and reconcile k7. Time the first write and the first reclaimed job separately. Shed bulk work until both clocks recover."]
    ],"Ingestion"],
    ["publish","Publish","When is v2 safe to search?",[
      [6,"Throttle the import at extraction","At 1,000 tokens per page, 40,000 tokens/min buys 40 pages/min. Sixty arrive. Reserve space and tokens for edits before the 600 free bulk pages fill in 30 minutes."],
      [7,"Preserve the heading at the page break","PaddleOCR 2.6.0.1 yields blocks. Run spaCy 3.4.4 inside each section. Keep page, offsets and mode with L8. Quarantine an ambiguous boundary for review."],
      [8,"Build g2 off the serving hosts","Private Celery writers batch MiniLM vectors into Milvus 2.2.0. Scale index workers by build lag. Keep derived segments in a separate S3 bucket. A late-December Ada trial needs its own generation."],
      [9,"Make page nine fail the probe","Check the lexical rows and probe expected IDs through serving replicas. If any are missing, keep v1/g1. Lock d4 and publish v2/g2 in RDS only if v2 is still the latest edit."]
    ],"Ingestion"],
    ["search","Search","Where did the Live passage disappear?",[
      [10,"Bind q8 to an authorized snapshot","The API calls a private EC2 query orchestrator synchronously. Pin tenant, document, revision, index and ACL in RDS. Route only those buckets. If auth fails, stop."],
      [11,"Try the words first","PostgreSQL 14.6 full-text search finds “timer” in both modes. Weight the heading. “What triggers the countdown?” can miss both. A timed-out lookup is an error, even with zero hits."],
      [12,"Test meaning against an exact search","Milvus 2.2.0 can recover the paraphrase yet favor Demo. Compare filtered IVF with offline Faiss 1.7.3. If exact search also misses Live, inspect the encoder or the split."],
      [13,"Separate rank loss from packing loss","Take ten IDs per stream, deduplicate and fuse by rank. L8 at six misses a five-span cut. Replay with heading weight. If L8 wins but “Live” disappears, fix packing."]
    ],"Retrieval"],
    ["serve","Serve","Can we still cite Live under load?",[
      [14,"Check the claim against L8","Fetch authorized text in RDS. Send only labeled excerpts and the question via local NAT. Check ID, offsets, mode, quote and current access. Block a revocation. Abstain on unresolved conflict."],
      [15,"Bucket 03 runs hot","A large bucket needs a split. A busy one may need a query replica. Compare resident bytes, filtered recall and p95 against the 150 ms vector allowance during a rebuild."],
      [16,"Lose a read replica during the import","Drop partial results. Retry a complete replica within budget or offer verified lexical excerpts only. Sixteen model slots survive against 24 busy on average. Cut comparisons and limit admission."],
      [17,"Trace the slow conflicts","Budget 450 ms for retrieval including packing. Trace slot wait and generation separately. Measure whole-request p95 by slice. Stage tails don’t add."]
    ],"Retrieval"],
    ["release","Release","Does a second call earn a release?",[
      [18,"Charge every attempt to q8","A drafts once. B compares only packed conflicts with time, tokens and a slot left. Count retries and refusals. The reported GPT-3.5 Turbo and GPT-4 routing belongs to 2023."],
      [19,"Score the misses before judging prose","Freeze paired cases by manual family. Require recall@10 ≥95% in English and Ukrainian separately. Check quotes in pytest 7.2.0. Blind reviewers decide support. A calibrated GPT-4 judge is a 2023 option."],
      [20,"Hold B and keep the correction","Four fewer false refusals, but conflict p95 reaches 4.3 s against 4 s. Keep A. Any leak, unsupported answer or lost job vetoes release. Drain B and restore A’s pinned image. Keep v2."]
    ],"Retrieval"]
  ];
  const el = id => document.getElementById(id);
  const examples = {
    2: ["Wire","Editor → API",
`POST /finalize   retry_key=k7
{"upload_id":"u8","object_version":"s2"}
u8 → d4 / m4   HEAD m4 @ s2`,
      "API security group accepts only ALB traffic. IAM limits signing to the upload prefix."],
    3: ["Commit","API → RDS",
`reserve=10   revision(d4,v2,m4,s2)
receipt(t1,k7,j17)   job(j17,v2,queued)
outbox(e1,j17,NULL)
COMMIT → 202 {"job_id":"j17"}`,
      "One receipt per tenant and retry key. Defer if full."],
    4: ["Lease","Redis → Celery → RDS",
`{"job_id":"j17","stage":"extract"}
page=8   epoch=3   until=10:05Z
UNIQUE(rev_id,page,stage)
(v2,8,extract) → commit → ACK`,
      "Redelivery after commit finds one row and skips the call."],
    5: ["Drill","AZ A offline",
`writer A → promote B
(t1,k7) → j17   duplicates=0
epoch 3 expired → claim epoch 4`,
      "Reject a late epoch 3 write. Reconcile every accepted job."],
    6: ["Capacity","Synthetic · pages/min",
`OCR 80 → extraction 40 → DB 90
60 in − 40 out = +20/min
600 free ÷ 20/min = 30 min`,
      "Doubling OCR leaves the same queue growth."],
    7: ["Span","Worker → RDS",
`d4 / v2 / p8   span=L8   mode=Live
start=0   end=36   unit=codepoint
The timer starts on the first click.`,
      "Half-open offsets within the saved Live block."],
    8: ["Batch","Index writer → private Milvus",
`tenant=t1   doc=d4   rev=v2   gen=g2
span=L8   bucket=03   dims=384
encoder=MiniLM@b8ef008   metric=IP`,
      "Normalize before search. Give builders and readers separate private EC2 pools."],
    9: ["Fence","RDS · one transaction",
`probe(v2,g2) → all expected IDs
lock d4   require latest_rev=v2
active_rev=v2   index_gen=g2 → commit`,
      "Warm each replica. A vector insert alone cannot move the pointer."],
    10: ["Query","API → orchestrator",
`{"id":"q8","doc":"d4","lang":"en",
 "q":"When does the timer start in live mode?"}
server → t1 / d4 / v2 / g2 / acl=7`,
      "Derive scope from identity. Ignore client-supplied grants."],
    11: ["Lexical","RDS · authorized rows",
`WHERE tenant='t1' AND doc='d4'
  AND rev='v2' AND generation='g2'
  AND terms @@ query
ORDER BY rank DESC, span_id LIMIT 10`,
      "Log timeout, empty result and missing gold separately."],
    12: ["Vector","Query → Milvus",
`bucket=03  scope=t1/d4/v2/g2  k=10
unit_vector[384]   IVF_FLAT   IP
hits=[(D8,.91),(L8,.88),…]`,
      "IDs and scores only. Validate each hit in RDS."],
    13: ["Replay","q8 · rank → pack",
`run          rank   packed   mode
baseline        6      no      —
heading boost   1     yes     Live
broken packer   1     yes      —`,
      "Change one stage per replay. Never add unlike scores."],
    14: ["Citation","q8 → reader",
`{"doc":"d4","rev":"v2","page":8,
 "span_id":"L8","mode":"Live",
 "quote":"The timer starts on the first click."}`,
      "Reauthorize on open. Yesterday’s v1 link still says “at launch.”"],
    15: ["Hot key","Synthetic · 03",
`share    12% bytes   55% QPS
p95      190 ms → fail
target   ≤150 ms`,
      "Try a replica. Retest at fixed recall."],
    16: ["Loss","Synthetic · AZ B",
`10 q/s × 1.2 calls × 2 s
= 24 busy / 32 slots
one AZ → 16 slots`,
      "Even drafts need 20. Shed load."],
    17: ["Trace","Synthetic · q8",
`variant=B   slice=conflict
lat_ms=3900   cite_ok=true
deadline_ms=4000`,
      "One passing trace says little about p95."],
    18: ["Tokens","q8 · cap 2,000",
`attempt    input   output
draft      1,000     200
compare      500     100
total      1,800`,
      "Reserve first. Leave 200 unspent."]
  };
  function showExample(n) {
    const strip = el("wire-detail");
    const example = examples[n];
    strip.hidden = !example;
    const [kind,route,sample,note] = example ?? ["","","",""];
    strip.querySelector("code").textContent = sample;
    strip.dataset.panel = n>=15 ? "budget" : n>=10 ? "evidence" : "intake";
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
  const watch = createScreening({acts, hash, el, reduced, camera, renderStep(a,s) {
    act=a;
    step=s;
    render(false);
  }});

  scenes.innerHTML = acts.map(([id,name],i) =>
    `<a href="#${id}/1" aria-label="Act ${i+1} · ${name}"><b>${pad(i+1)}</b><span>${name}</span></a>`).join("");

  // Only the viewport scrolls. Even in Focus the SVG retains its viewBox.
  function camera() {
    const small = narrow.matches || watch.active;
    const stops = views[current-1];
    el("focus").textContent = stops.length>1 ? `Focus ${view+1}/${stops.length}` : "Focus";
    el("focus").title = stops.length>1 ? "Cycle through this step’s details" : "Center on this step";
    const fit = !small || mode === "fit";
    el("camera").hidden = !small;
    canvas.classList.toggle("pan",small && mode === "pan");
    for (const id of ["focus","fit","pan"]) el(id).setAttribute("aria-pressed",id===mode);
    el("gesture").textContent = mode==="pan" ? "Drag to explore" : mode==="fit" ? "Tap to zoom" : "Swipe to step";
    if (watch.active) {
      watch.frame(mode,view);
      return;
    }
    if (fit) {
      svg.style.width = svg.style.height = "100%";
      canvas.scrollTo(0,0);
      return;
    }
    const {width,height} = svg.viewBox.baseVal;
    const scale = Math.min(1.15, canvas.clientWidth/328);
    svg.style.width = width*scale+"px";
    svg.style.height = height*scale+"px";
    const [x,y] = stops[view];
    canvas.scrollTo(x*scale-canvas.clientWidth/2, y*scale-canvas.clientHeight/2);
  }
  for (const id of ["focus","fit","pan"]) el(id).onclick = () => {
    watch.takeCamera();
    if (id==="focus") view=mode==="focus" ? (view+1)%views[current-1].length : 0;
    mode=id;
    camera();
  };
  canvas.onclick = e => {
    if (mode!=="fit" || (!narrow.matches && !watch.active)) return;
    watch.takeCamera();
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
  new ResizeObserver(() => { if (current) camera() }).observe(canvas);
  narrow.onchange = camera;

  function stopInk() {
    svg.getAnimations({subtree:true}).forEach(animation=>animation.cancel());
  }
  function pulse(replay) {
    if (watch.active) return watch.replay();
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
    if (watch.active) watch.traceRoutes();
    else if (move && n>prior) pulse(false);
  }
  function render(move) {
    const [id,label,title,steps] = acts[act];
    const [n,note,detail] = steps[step];
    document.querySelector("h1").textContent = title;
    [...scenes.children].forEach((a,i) => {
      if (i===act) a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
    });
    el("topic").textContent = pad(n) + "/20 · " + label;
    el("status").textContent = "Synthetic · proposed design";
    document.querySelectorAll("#split span").forEach(item => {
      item.toggleAttribute("data-active",item.dataset.lane === acts[act][4]);
    });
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
    const nextLabel = n===groups.length ? "Restart" : "Next";
    el("next").firstElementChild.textContent = nextLabel;
    el("next").setAttribute("aria-label",nextLabel);
    watch.sync(n);
    reveal(n,move);
  }
  function go(a,s=0) {
    watch.pause();
    act = a;
    step = s;
    watch.navigate(hash(a,s));
    render(true);
  }
  function restore(event) {
    // Published act URLs retain the original drawing, timings and Watch state.
    if (/^#(topology|failure|intake|evidence|budgets|eval)(\/\d+)?$/.test(location.hash)) {
      location.replace("archive/final-26e6852/final.html" + location.search + location.hash);
      return;
    }
    if (!watch.restore(event)) return;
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
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.matches("select")) return;
    if (e.target.matches("input") && /^(Arrow|Page|Home|End)/.test(e.key)) return;
    if (watch.key(e)) return;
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
  addEventListener("popstate",restore);
  addEventListener("hashchange",restore);
  restore();
})();
