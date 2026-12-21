(() => {
  // Each cue owns exactly one retained ink group. Links use local step numbers.
  const acts = [
    ["scope","Scope","Design a system that answers questions over large document collections, with citations.",
      "Start with the line a reader would open",[
        [1,"Point to the sentence","The answer links directly to “Coverage starts on delivery” on page 8."],
        [2,"Clarify the bounds","Readers with access can search the whole collection. Updates can wait. Citations open the exact passage."],
        [3,"Change the question","The page gives no delivery date. Without another source, decline to answer. Web search and chat history are out of scope."]
      ]],
    ["budget","Sizing","How much work fits in one question?",
      "Separate collection size from request rate",[
        [4,"Estimate the index","Assume ten pages per document and two passages per page. Read and split each document once on arrival."],
        [5,"Set the clock","Aim to finish 95% of questions within four seconds, including model wait. Process uploads separately."],
        [6,"Estimate concurrent calls","Assume one call per question. Twenty calls run at once on average. Leave room for bursts and test under load."]
      ]],
    ["contract","API","What can the API promise?",
      "Make “accepted” a promise we can keep",[
        [7,"Write the upload receipt","Store the bytes, then commit the revision and job together. Retrying the same upload returns both IDs again."],
        [8,"Poll the job","Ready means the entire revision is searchable. If the new file fails, readers keep the last good revision."],
        [9,"Specify the answer","Each claim identifies a document, revision, page and span. Missing evidence allows abstention. A timeout is an error."]
      ]],
    ["paths","Baseline","Where do the two paths meet?",
      "Draw one index between two paths",[
        [10,"Draw ingestion","Workers claim jobs from the durable table and index passages. Keep page coordinates to check scans against the original."],
        [11,"Draw retrieval","Check access first. Rank published passages by keyword. Test semantic search if paraphrases keep slipping through."],
        [12,"Close the loop","Reject IDs outside the supplied passages. Fetch quotes from the store and check whether the text supports the claim."]
      ]],
    ["replace","Failure","What if an update gets stuck?",
      "Replace the page while a question is running",[
        [13,"Queue a correction","Coverage now starts on payment. Bulk work delays the edit, so show readers that v1 is live and v2 is pending."],
        [14,"Split the queue","Reserve a worker for edits. It can borrow short bulk jobs when idle. Faster corrections cost some bulk throughput."],
        [15,"Crash after a write","After the lease expires, repeat extraction with the same settings and replace the same span. Acknowledge only durable writes."],
        [16,"Switch the pointer","Publish atomically once the newest revision is fully searchable. Earlier reads stay on v1. Both citations still open."]
      ]],
    ["decide","Decision","How would I know what to change next?",
      "Test the answer before buying capacity",[
        [17,"Check the claim","A reviewer checks claims against cited passages without seeing the design version. A serious new unsupported claim can block release."],
        [18,"Remove the evidence","Count answers without support when the line is missing. Restore it and count refusals on answerable questions."],
        [19,"Trace a slow response","Run the same question mix under load. Measure API p95 and errors, then trace search, slot wait and generation."],
        [20,"Choose the next investment","At 75% occupancy, check the four-second target. Add slots for model wait or try a replica for slow reads. Stop if there’s headroom."]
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
