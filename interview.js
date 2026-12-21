(() => {
  const acts = [
    ["scope", "Scope", "Design a system that answers questions over large document collections, with citations.", [
      ["What counts as a citation?", "I’d start with one question and the exact line I’d expect to open from the answer."],
      ["What can the reader see?", "Assume a single authorized collection, occasional replacements and a short wait before a new upload is searchable."],
      ["Answer only from the collection", "Upload, ask and open the supporting passage. If the date is missing, say so. Leave chat history and web search out."]
    ]],
    ["budget", "Sizing", "How much work fits in one question?", [
      ["Index passages ahead of time", "Assume a million documents. Even a short document can cover several topics, so I’d search by passage."],
      ["Give questions a deadline", "Suppose 95% of questions need a complete response within four seconds. Keep extraction off that path."],
      ["Count simultaneous calls", "At ten questions per second, one call each and two seconds on average, I’d plan for twenty busy slots plus headroom."]
    ]],
    ["contract", "API", "What can the API promise?", [
      ["Acknowledge durable work", "Store the bytes and commit a queued job before returning 202. A repeated upload key with the same content returns the same job."],
      ["Make readiness observable", "Poll the job. Ready means the revision is searchable. A failed replacement leaves the last published revision available."],
      ["Give every claim an address", "Return the document, revision, page and span for each claim. Insufficient evidence is a valid result. A timeout is an error."]
    ]],
    ["paths", "Baseline", "Where do the two paths meet?", [
      ["Start with one durable queue", "The API stores the file. Workers claim queued jobs, extract text and write passages with source coordinates into an index."],
      ["Search the published revision", "The API checks access. The retriever ranks matching passages in that collection and returns text with stable IDs."],
      ["Check the model’s references", "Send only the best passages. Accept only supplied IDs and resolve quotes from the store. A valid ID alone cannot prove a claim."]
    ]],
    ["replace", "Failure", "What if an update gets stuck?", [
      ["Put a small edit behind a bulk import", "All workers are busy. The corrected page waits, and the answer still cites the old wording. Show which revision is live."],
      ["Reserve capacity for updates", "Use two job lanes. Reserve a worker for small edits under load and let it borrow short bulk tasks when idle. Bulk work drains more slowly."],
      ["Assume a worker crashes after writing", "Retry the same revision. Upsert each passage by document, revision and span. Acknowledge only after the writes are durable."],
      ["Publish once, then pin the read", "Switch the active revision only when complete and still the newest requested. Finish in-flight answers on their original revision."]
    ]],
    ["decide", "Decision", "How would I know what to change next?", [
      ["Can the citation actually support the claim?", "Blind an independent reviewer to the design. Compare each claim with its original passage on held-out collections."],
      ["Test both directions of abstention", "Remove the only supporting line. Count answers on unsupported questions and refusals on answerable ones separately."],
      ["Find the delay before adding capacity", "Measure end-to-end p95 under load, then trace retrieval, model wait and generation. Count timeouts and errors separately."],
      ["Scale where the wait appears", "With 32 model slots, 12 calls/s at a two-second mean uses 75%. If model wait grows there, add slots. If search dominates, try a read replica."]
    ]]
  ];
  const el = id => document.getElementById(id);
  const pad = n => String(n).padStart(2,"0");
  const hash = (a,s) => "#" + acts[a][0] + (s ? "/" + (s+1) : "");
  const narrow = matchMedia("(max-width: 720px)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let act = 0, step = 0;
  const scenes = el("scenes");
  scenes.innerHTML = acts.map(([id,name],i) =>
    `<a href="#${id}" aria-label="Act ${i+1} · ${name}"><b>${pad(i+1)}</b><span>${name}</span></a>`).join("");
  function draw(move) {
    const svg = el("drawing");
    const {height,marks,description} = drawInterview(acts[act][0],step,narrow.matches);
    svg.setAttribute("viewBox", `0 0 ${narrow.matches ? 400 : 1000} ${height}`);
    svg.setAttribute("aria-label", description);
    svg.innerHTML = marks;
    if (move && !reduced.matches) {
      for (const item of svg.querySelectorAll(".new")) {
        item.animate([{opacity:0},{opacity:1}],{duration:360,easing:"ease-out"});
        for (const stroke of item.querySelectorAll(".trace")) {
          stroke.animate([{strokeDasharray:"1",strokeDashoffset:1},{strokeDasharray:"1",strokeDashoffset:0}],{duration:420});
        }
      }
    }
  }
  function render(move) {
    const [id,label,title,steps] = acts[act];
    const [note,detail] = steps[step];
    document.querySelector("h1").textContent = title;
    el("topic").textContent = "Act " + pad(act+1) + " · " + label;
    [...scenes.children].forEach((a,i) => {
      if (i===act) a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
    });
    el("annotation").textContent = note;
    el("detail").textContent = detail;
    el("sources").firstElementChild.href = "retrospective.html#" + id;
    el("counter").textContent = `Step ${step+1}/${steps.length}`;
    const progress = el("progress");
    if (progress.dataset.scene !== id) {
      progress.dataset.scene = id;
      progress.replaceChildren(...steps.map(([name],i) => {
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
    el("prev").disabled = !act && !step;
    el("next").firstElementChild.textContent = last() ? "Restart" : "Next";
    draw(move);
  }
  function last() { return act === acts.length-1 && step === acts[act][3].length-1 }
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
    if (last()) go(0);
    else if (step+1 < acts[act][3].length) go(act,step+1);
    else go(act+1);
  }
  function back() {
    if (step) go(act,step-1);
    else if (act) go(act-1,acts[act-1][3].length-1);
  }
  el("prev").onclick = back;
  el("next").onclick = forward;
  el("replay").onclick = () => draw(true);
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
    else if (e.key.toLowerCase()==="r") e.shiftKey ? go(act) : draw(true);
    else return;
    e.preventDefault();
  });
  let start;
  const figure = document.querySelector("figure");
  figure.addEventListener("touchstart",e=>{ start = e.touches.length===1 && e.touches[0] },{passive:true});
  figure.addEventListener("touchend",e=>{
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.5 && !getSelection().toString()) dx<0 ? forward() : back();
  });
  narrow.onchange = reduced.onchange = () => draw(false);
  addEventListener("hashchange",restore);
  restore();
})();
