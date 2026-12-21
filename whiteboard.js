(() => {
  // Each cue owns exactly one retained ink group. Links use local step numbers.
  const acts = [
    ["scope","Scope","Design a system that answers questions over large document collections, with citations.",
      "What should a citation open?",[
        [1,"Follow the answer","“At launch” cites the exact sentence on page 8 of revision 1."],
        [2,"Set the scope","Check collection access. Allow delayed updates so a scan never blocks a question."],
        [3,"Ask for the clock time","An event gives no time of day. With no other evidence, abstain. Keep this as a test case."]
      ]],
    ["budget","Sizing","How much can we do while the reader waits?",
      "Size the index and the answering pool",[
        [4,"Count passages","Assume 1M documents × 10 pages × 2 passages per page. Index those 20M passages once per revision."],
        [5,"Set a response target","Target 4 s end to end at p95. Search, slot wait, generation and citation checks all spend that time."],
        [6,"Size the first pool","10 questions/s × 1 call × 2 s mean gives 20 active calls. Try 32 slots. Measure p95 under load."]
      ]],
    ["contract","API","When can we say an upload is safe?",
      "Give the caller a receipt before a result",[
        [7,"Commit before replying","Cap unfinished work at 600 pages. Reserve room and commit the job and revision after storing the file."],
        [8,"Separate queued from ready","Publish only a complete, searchable revision. Keep the prior one live if the job fails."],
        [9,"Return evidence per claim","Cite document, revision, page and span. Track timeouts as errors so they never inflate abstention counts."]
      ]],
    ["paths","Paths","Which questions deserve a second call?",
      "Spend a second call only on evidence",[
        [10,"Lease the work","Workers fetch originals by reference, read scans, extract spans and write the index. Keep page coordinates with each span."],
        [11,"Pin the published revision","Check access, then rank only published passages by keyword. Carry their exact revision IDs through the answer."],
        [12,"Share one token budget","After 1,200 tokens, 800 remain. Compare conflicting headings once if time allows. Abstain if support is missing."]
      ]],
    ["replace","Failure","Why is a one-line correction still waiting?",
      "Find the limit before adding workers",[
        [13,"Fill the queue","Scans arrive at 60 pages/min. Extraction can clear 40. The queue grows by 20 pages/min and fills from empty in 30 minutes."],
        [14,"Reserve room for edits","Doubling OCR still yields 40 pages/min. Reserve edit capacity. At 60 pages/min, extraction needs 60k tokens/min to keep up."],
        [15,"Crash after the write","The file, job and revision survive. After lease expiry, retry with stable span IDs. Acknowledge only durable writes."],
        [16,"Switch once, atomically","Publish only the latest complete revision. Keep each answer pinned to the exact revision it used."]
      ]],
    ["decide","Decision","What would make us change the design?",
      "Test the extra call against its cost",[
        [17,"Compare the same cases","A drafts once. B may compare conflicting passages. Pair each question and revision. Check span IDs, quotes and support."],
        [18,"Measure both mistakes","Remove the evidence, then restore it. Compare unsupported answers per answer and false abstentions per answerable question."],
        [19,"Replay the same load","Compare p95, errors and total tokens per answered question. Keep B only if citation quality improves within budget."],
        [20,"Price the second call","Assume 20% take a second call. Mean occupancy is 75%. Test more slots if wait drives p95 above 4 s. Hold if on target."]
      ]]
  ];
  const el = id => document.getElementById(id);
  const pad = n => String(n).padStart(2,"0");
  const hash = (a,s) => "#" + acts[a][0] + (s ? "/" + (s+1) : "");
  const narrow = matchMedia("(max-width: 1000px)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const svg = el("drawing"), canvas = el("canvas"), groups = createInk();
  const scenes = el("scenes");
  let act = 0, step = 0, current = 0, view = 0, mode = "focus";
  const views = groups.map(group=>JSON.parse(group.dataset.views));

  scenes.innerHTML = acts.map(([id,name],i) =>
    `<a href="#${id}" aria-label="Act ${i+1} · ${name}"><b>${pad(i+1)}</b><span>${name}</span></a>`).join("");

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
    const scale = Math.min(1.2, Math.max(.88, canvas.clientWidth/374, canvas.clientHeight/height));
    svg.style.width = width*scale+"px";
    svg.style.height = height*scale+"px";
    const [x,y] = stops[view];
    canvas.scrollTo(x*scale-canvas.clientWidth/2, y*scale-canvas.clientHeight/2);
  }
  for (const id of ["focus","fit","pan"]) el(id).onclick = () => {
    if (id==="focus" && mode==="focus") view=(view+1)%views[current-1].length;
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
    if (!replay) for (const stroke of latest.querySelectorAll("path[fill=none]")) {
      const length=stroke.getTotalLength();
      stroke.animate([{strokeDasharray:length,strokeDashoffset:length},{strokeDasharray:length,strokeDashoffset:0}],
        {duration:400,easing:"ease-out"});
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
    const [id,label,title,article,steps] = acts[act];
    const [n,note,detail] = steps[step];
    document.querySelector("h1").textContent = title;
    el("topic").textContent = "Act " + pad(act+1) + " · " + label;
    [...scenes.children].forEach((a,i) => {
      if (i===act) a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
    });
    el("annotation").textContent = note;
    el("detail").textContent = detail;
    const source = el("sources").firstElementChild;
    source.href = "retrospective.html#" + id;
    source.title = article;
    source.setAttribute("aria-label","Read section · "+article);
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
    step = +n>0 && Number.isInteger(+n) && +n<=acts[act][4].length ? +n-1 : 0;
    render(false);
  }
  function forward() {
    if (current===groups.length) go(0);
    else if (step+1 < acts[act][4].length) go(act,step+1);
    else go(act+1);
  }
  function back() {
    if (step) go(act,step-1);
    else if (act) go(act-1,acts[act-1][4].length-1);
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
    else if (e.key === "End") go(acts.length-1,acts.at(-1)[4].length-1);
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
