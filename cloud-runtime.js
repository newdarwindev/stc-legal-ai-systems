(() => {
  // These IDs also anchor the companion article. Each step owns one SVG group.
  const acts = [
    ["region","Region","Where would you run document Q&A with citations?",[
      [1,"Reported component set","The owner reported the API and Celery on EC2 with Docker Compose. Dependency placement, AZs, ALB, managed tiers, vectors, sizing, metrics and dates are unverified."],
      [2,"Draw one region and two availability zones","A public ALB spans both AZs. Clients use HTTPS. To keep provider access during zone loss, pay for a public NAT gateway per active AZ and route via the internet gateway."],
      [3,"Place private API replicas","Either private EC2 replica can serve uploads and questions. Allow inbound traffic only from the ALB security group. Scope service rules and IAM roles per workload."]
    ]],
    ["intake","Intake","When can the API accept an upload?",[
      [4,"Pin the exact S3 version","Authorize a key and sign a short-lived PUT. The client uploads directly and submits the version ID. Via the S3 gateway endpoint, verify key, version, size and checksum."],
      [5,"Commit the receipt and outbox together","Finalize synchronously. Reserve space and save the S3 version, revision, job and outbox row in one transaction. After commit return 202 with the same job ID on retry."],
      [6,"Use Redis for delivery hints","The relay sends job IDs via managed Redis. Private Celery workers lease stages in Postgres, fetch the pinned S3 version and cap OCR and model extraction separately."]
    ]],
    ["recovery","Recovery","Who owns a retry after a crash or an AZ failure?",[
      [7,"Commit the result before ACK","Require a live lease generation. Commit the result by revision, page and stage before ACK. Scan for expired leases or missed jobs. Replays skip saved results."],
      [8,"Reconnect after failover","The ALB routes new requests to healthy targets. Clients retry by key. Pause writes and reconnect after RDS promotion. The standby adds no read capacity. Load-test one AZ."],
      [9,"Bound replay and watch for stalls","Back off with jitter, cap attempts and quarantine poison jobs. External calls can repeat. Alert on old leases, outbox lag, 429s and DB waits. Keep sensitive payloads out of logs."]
    ]],
    ["capacity","Capacity","Which limit will a bulk import hit first?",[
      [10,"Size the searchable corpus","1M documents × 10 pages × 2 passages per page gives 20M passages. Budget indexes and old versions too. Include idle capacity and retries in cost per accepted page."],
      [11,"Find the slowest stage","Assume 40,000 provider tokens/min and 1,000 per page. At 60 pages/min in and 40 out, 600 pages of headroom lasts about 30 minutes from empty. Then defer work."],
      [12,"Scale the constrained tier","More OCR cannot raise this ceiling. Keep EC2 + Compose unless rollouts justify managed containers. Before SQS, test Celery visibility, redelivery, retries and late ACKs."]
    ]],
    ["query","Query","How does a question come back with trustworthy citations?",[
      [13,"Fence retrieval by revision","Pin access and published revisions. Rank filtered text privately. Verify spans against that snapshot and recheck access. Consider an approximate index only if slow and recall holds."],
      [14,"Allow a second call only for conflict","Count input and output toward 2,000 tokens per question. Compare only if time and a slot remain. Abstain without support. Separate ingestion tokens per minute."],
      [15,"Size for the mean and test the tail","12 calls/s × 2 s mean gives 24 in flight on average. Trace retrieval, slot wait, model and checks against a proposed 4 s p95. Skip optional calls first. Timeouts are errors."]
    ]],
    ["release","Release","What would make you stop a rollout?",[
      [16,"Set infrastructure and answer guardrails","Limit queue age, errors, p95 and spend per supported answer. Require valid citations, grounded claims and appropriate abstentions. Veto any access leak or lost job."],
      [17,"Compare paired answers on fixed snapshots","Pair drafts with and without comparison. Freeze questions, revisions and evidence. Check IDs and quotes automatically. Blind reviewers grade support and abstentions. Veto regressions."],
      [18,"Shadow, expand or roll back","Isolate shadow writes and cap load. Expand only if every gate passes. On breach, halt and restore the known config. Preserve authoritative jobs, versions and results."]
    ]]
  ];
  const el = id => document.getElementById(id);
  const pad = n => String(n).padStart(2,"0");
  const hash = (a,s) => "#" + acts[a][0] + "/" + (s+1);
  const narrow = matchMedia("(max-width: 1000px)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const svg = el("drawing"), canvas = el("canvas"), groups = createCloudInk();
  const scenes = el("scenes");
  let act = 0, step = 0, current = 0, view = 0, mode = "focus";
  const views = groups.map(group=>JSON.parse(group.dataset.views));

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
    const source = el("sources").firstElementChild;
    source.href = "cloud-retrospective.html#" + id;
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
