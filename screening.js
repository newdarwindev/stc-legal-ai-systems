// One clock drives the retained board, the focus shots, the insets and the VTT.
// Each shot is a rectangle in the original 1260 × 536 drawing.
function createScreening({acts, hash, el, reduced, camera, renderStep}) {
  const cues = [
    // Deployment and recovery · 90 s
    [15, "Yesterday, page eight said the timer started at launch. Today it says “on the first click.” Which sentence should yesterday’s citation open?",
      [171,10,252,53], [438,10,220,53], [688,10,157,53], [880,10,143,53], [1035,10,204,53]],
    [12, "We know the components. Here’s how I’d place them. Follow one request through the load balancer to a private API.",
      [9,144,281,66], [159,144,294,66]],
    [13, "Keep RDS for durable state. Put vectors in private Milvus 2.2.0, so an import doesn’t set the read capacity of the index.",
      [764,143,163,135], [945,211,307,68]],
    [16, "Let’s lose the Redis hint for page eight. We can still find the job in Postgres and reopen the exact scan in S3.",
      [484,212,227,66], [484,144,227,66], [1100,122,139,74]],
    [22, "Pull the writer’s zone. I’d start two stopwatches. When can we write again? When does a worker reclaim the job?",
      [159,144,294,66], [484,144,227,66], [945,211,307,68]],
    [12, "Both zones share a region. Before promising a recovery time, I’d restore a backup and check which edits made it back.",
      [9,214,118,68]],
    // Intake and evidence · 120 s
    [14, "Here comes the correction. The editor uploads straight to S3. Pin that version now, so a later upload can’t change what the worker reads.",
      [18,338,284,27], [1100,122,139,74], [18,338,284,27]],
    [15, "Imagine the reply gets lost. We’ve already reserved the pages and saved the receipt. Retry with the same key and you get the same job.",
      [18,363,284,26]],
    [16, "With Celery 5.2.7, a crash before commit can cost another call. After commit, the next worker finds the result waiting.",
      [18,387,284,43], [402,219,151,46], [18,387,284,43]],
    [18, "In the 2022 example PaddleOCR feeds text-davinci-002. Sixty pages come in, forty go out. There’s half an hour before the buffer fills.",
      [18,458,286,23], [18,480,286,44]],
    [14, "Milvus has page eight, but page nine isn’t searchable. Keep v1 live. Publish v2 and the new index generation together in RDS.",
      [330,338,288,27]],
    [14, "Split sentences with spaCy 3.4.4 and keep each heading. Without “Live” or “Demo,” both lines sound plausible.",
      [332,408,284,22], [332,386,284,23]],
    [14, "Search only the relevant Milvus buckets and merge their top hits. Split large buckets for memory; add read replicas when traffic, not data, grows.",
      [330,439,288,42]],
    [15, "Open yesterday’s link. It still says “at launch.” Ask again today, and the new citation should open “first click.” Check permission both times.",
      [330,480,288,22], [330,502,288,23]],
    // Budgets and evaluation · 90 s
    [18, "Let’s spend three point six seconds on paper. That leaves four hundred milliseconds to spare. To check the real tail, time whole requests in each slice.",
      [642,338,288,45], [642,383,288,24]],
    [17, "GPT-3.5 Turbo and GPT-4 belong to 2023. In this example, a twelve-hundred-token draft plus a six-hundred-token check leaves two hundred.",
      [642,409,288,22], [642,431,288,24]],
    [13, "Twenty-four slots are busy on average. Lose half of our thirty-two slots and even an ordinary minute gets uncomfortable.",
      [642,457,288,48], [642,502,288,23]],
    [13, "Replay both variants on the same cases. Use ir-measures 0.3.1 to score retrieval. Only B gets a second look at conflicts.",
      [954,338,288,27], [954,363,288,42]],
    [12, "Check IDs and quotes in pytest 7.2.0. Then hide the variant and ask a reviewer what the quote proves.",
      [954,405,288,26]],
    [17, "B gets four more answers right. But look at conflicts alone. We’re three hundred milliseconds over target. I’d keep A and replay the slow pairs.",
      [954,437,288,22], [954,478,288,22], [954,500,288,24]]
  ];
  const path = acts.flatMap(([,name,,steps], a) => steps.map(([,title],s) => ({name,title,a,s})));
  let total = 0;
  const timeline = cues.map(([duration, text, ...shots], i) => {
    const start = total;
    total += duration;
    return {...path[i], start, duration, text, shots};
  });

  // Each inset sits outside the drawing and the payload. data-beat marks
  // the fraction of this cue at which a callout takes the lead.
  const diagrams = {
    13: ["Scale search without touching RDS", "final-retrospective.html#vector-scale", `
      <div class="drill vector-drill">
        <div data-beat="0"><b>Scope first</b><span>Pinned scope → top-k IDs and scores</span></div>
        <div data-beat=".34"><b>Split oversized buckets</b><span>20M × 1,536 × 4 B ≈ 114 GiB raw</span></div>
        <div data-beat=".68"><b>Add a query replica for QPS</b><span>Check recall@10, p95 and index lag</span></div>
      </div>`],
    4: ["Where state lives", "archive-article.html#cloud-title", `
      <div class="stores">
        <div data-beat="0"><b>Redis</b>Ephemeral<br>hint <s>j17</s></div>
        <div data-beat=".33"><b>Postgres</b>Durable job<br>+ rows · j17</div>
        <div data-beat=".66"><b>S3</b>Versioned<br>original · s2</div>
      </div>
      <p>Page 8 correction · illustrative scale</p>
      <b>1M docs × 10 pages × 2 passages = 20M</b>`],
    5: ["What I’d record in the failure drill", "final-retrospective.html#failure", `
      <div class="drill">
        <div data-beat="0"><b>API removed</b><span>ALB reroutes. Client retries by key.</span><strong>Errors · p95 · duplicate receipts</strong></div>
        <div data-beat=".33"><b>Writer failover</b><span>Pause, reconnect and reconcile receipts.</span><strong>First write → first reclaimed job</strong></div>
        <div data-beat=".66"><b>One AZ left</b><span>Shed bulk. Test egress, slots and quota.</span><strong>Throttles · slot wait · backlog age</strong></div>
      </div>`],
    10: ["Which resource runs out first?", "archive-article.html#pools-title", `
      <div class="rates" aria-label="Capacity in pages per minute">
        <div data-beat="0">OCR <i style="--fill:80%"></i>80</div>
        <div data-beat=".22">Extraction model <i style="--fill:40%"></i>40</div>
        <div data-beat=".38">DB <i style="--fill:90%"></i>90</div>
      </div>
      <p data-beat=".5">60 in − 40 at the bottleneck = <b>+20 pages/min</b></p>
      <div class="buffer" data-beat=".7"><i></i>600-page buffer fills in 30 min</div>`],
    15: ["Leave 400 ms for variation", "final-retrospective.html#budgets", `
      <div class="ruler" aria-label="Stage allowances in milliseconds">
        <span data-beat="0">Auth<br>150</span><span data-beat=".12">Search<br>450</span>
        <span data-beat=".22">Wait<br>250</span><span data-beat=".32">Model<br>2,500</span>
        <span data-beat=".46">Cite<br>250</span><span data-beat=".6">Slack<br>400</span>
      </div>
      <div class="scale" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <b>3,600 + 400 ms = 4 s</b> · planned, not measured p95s
      <p>Measure end to end and per slice independently. Never add stage p95s.</p>`],
    16: ["A limit and a running total", "archive-article.html#quota-title", `
      <div class="paths">
        <div data-beat="0">Draft<br><b>1,200</b></div>
        <div data-beat=".45">Conflict check only<br><b>+600</b></div>
      </div>
      <div class="meter"><i></i><b id="charge"></b> / 2,000 tokens</div>
      <p data-beat=".76">Check skipped without headroom, time or a slot.</p>`]
  };

  const play = el("play"), toggle = el("toggle"), seek = el("seek");
  const caption = el("caption"), inset = el("inset"), spot = el("spot");
  const canvas = el("canvas"), svg = el("drawing");
  const format = t => Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0");
  const stamp = t => "00:"+format(t).padStart(5,"0")+".000";
  const vtt = timeline.map(({start,duration,text}) =>
    stamp(start)+" --> "+stamp(start+duration)+"\n"+text).join("\n\n");
  el("transcript").href = "data:text/vtt;charset=utf-8,"+encodeURIComponent("WEBVTT\n\n"+vtt+"\n");
  seek.max = total;
  el("ticks").innerHTML = timeline.slice(1).map(({start,s}) =>
    `<i class="${s ? "" : "chapter"}" style="left:${100*start/total}%"></i>`).join("");

  let active=false, playing=false, time=0, last, raf, cue, shot, manualCamera=false;
  let lastURL, dragging=false, pushed=false, moving=false;
  const enabled = () => new URL(location.href).searchParams.get("view")==="watch";
  function navigate(fragment, replace=false) {
    const url = new URL(location.href);
    if (active) url.searchParams.set("view","watch");
    else url.searchParams.delete("view");
    url.hash = fragment;
    if (url.href!==location.href) history[replace ? "replaceState" : "pushState"](null,"",url);
    lastURL = location.href;
  }

  function setCaptions(on) {
    caption.hidden=!on;
    el("cc").setAttribute("aria-pressed",on);
    // A single narration announcement leaves time to hear each cue. The
    // technical details remain accessible in the figure for manual reading.
    for (const region of document.querySelectorAll("main section, #wire-detail, figcaption")) {
      region.setAttribute("aria-live",on ? "off" : "polite");
    }
  }
  function setMode(on) {
    active=on;
    document.documentElement.classList.toggle("watch",on);
    play.hidden=false;
    play.title=on ? "Return to manual whiteboard" : "Watch the guided diagram with captions";
    play.setAttribute("aria-label",on ? "Manual" : "Watch");
    play.querySelector("span").textContent=on ? "Manual" : "Watch";
    play.querySelector("path").setAttribute("d",on ? "M4 6h16M4 12h16M4 18h16" : "M6 4v16l13-8Z");
    el("transport").hidden=!on;
    setCaptions(on);
    spot.hidden=inset.hidden=true;
  }
  play.onclick=()=>{
    pause();
    setMode(!active);
    navigate(hash(cue.a,cue.s));
    renderStep(cue.a,cue.s);
    if (active) {
      toggle.focus({preventScroll:true});
      start();
    }
  };
  function restore(event) {
    // Same-document traversal can fire both popstate and hashchange.
    if (event?.type==="hashchange" && lastURL===location.href) return false;
    pause();
    dragging=false;
    lastURL=location.href;
    if (!cue || enabled()!==active) setMode(enabled());
    return true;
  }
  let traces=[], beats=[], lit;
  function sync(n) {
    traces=[];
    lit=null;
    cue=timeline[n-1];
    if (!active) return;
    if (!location.hash) navigate(hash(cue.a,cue.s),true);
    if (!moving) time=cue.start;
    manualCamera=false;
    shot=-1;
    caption.textContent=cue.text;
    const diagram=diagrams[n];
    inset.hidden=!diagram;
    inset.innerHTML=diagram ? `<a href="${diagram[1]}">${diagram[0]} ↗</a>${diagram[2]}` : "";
    el("status").textContent=n===1 ? "Reported components" : "2022–23 reference · Illustrative";
    beats=inset.querySelectorAll("[data-beat]");
    paint(true);
    updateToggle();
  }

  // These paused effects sample the playhead, so a scrub in either direction
  // reconstructs the same route without starting an independent animation.
  function traceRoutes() {
    if (!active || reduced.matches) return;
    traces=Array.from(svg.lastElementChild.querySelectorAll("[data-route]"),path=>{
      const trace=path.animate([
        {strokeWidth:2.5}, {strokeWidth:5, stroke:"#c47806"}, {strokeWidth:2.5}
      ], {duration:1600,delay:Number(path.dataset.delay||0)*3,easing:"ease-in-out"});
      trace.pause();
      trace.currentTime=(time-cue.start)*1000;
      return trace;
    });
  }

  // Keep the board stationary while comparing adjacent lines. Follow a
  // different box only when there is a change of subject.
  function center([x,y,w,h],width,height,scale) {
    const cx=y>=300 && width/scale>=625 ? Math.max(318,x+w/2-156) : x+w/2;
    const cy=y>=300 && height/scale>=240 ? 414 : y+h/2;
    return [cx,cy];
  }
  function frame(mode, view) {
    const fit=mode==="fit", pan=mode==="pan";
    const width=canvas.clientWidth, height=canvas.clientHeight;
    const scale=fit ? Math.min(width/1260,height/536) : Math.min(width/328,width>700 ? width/636 : 1.12);
    svg.style.width=1260*scale+"px";
    svg.style.height=536*scale+"px";
    const rect=cue.shots[shot];
    const [x,y,w,h]=rect;
    const [cx,cy]=manualCamera ? JSON.parse(svg.lastElementChild.dataset.views)[view] : center(rect,width,height,scale);
    if (!pan || manualCamera) canvas.scrollTo(fit ? 0 : cx*scale-width/2,fit ? 0 : cy*scale-height/2);
    spot.hidden=pan || fit || manualCamera;
    Object.assign(spot.style,{left:x*scale+"px",top:y*scale+"px",width:w*scale+"px",height:h*scale+"px"});
  }
  function focusShot(progress,initial) {
    const phase=progress*cue.shots.length;
    const primary=cue.a>=3 ? cue.shots.length-1 : 0;
    const index=reduced.matches ? primary : Math.min(cue.shots.length-1,Math.floor(phase));
    if (shot!==index) {
      shot=index;
      if (!manualCamera && !initial) camera();
    }
    if (manualCamera || reduced.matches) {
      spot.style.opacity=1;
      return;
    }
    const age=(phase-shot)*cue.duration/cue.shots.length;
    // Ease into a second detail from the preceding crop. The first frame
    // of each native step is already legible, including on a cold deep link.
    if (playing && shot && age<.85 && !initial && !spot.hidden) {
      const t=age/.85, mix=t*t*(3-2*t);
      const width=canvas.clientWidth, height=canvas.clientHeight, scale=parseFloat(svg.style.width)/1260;
      const [ax,ay]=center(cue.shots[shot-1],width,height,scale);
      const [bx,by]=center(cue.shots[shot],width,height,scale);
      canvas.scrollTo((ax+(bx-ax)*mix)*scale-width/2,(ay+(by-ay)*mix)*scale-height/2);
      spot.style.opacity=.25+.75*mix;
    } else if (spot.style.opacity!=="1") {
      spot.style.opacity=1;
      if (!initial) camera();
    }
  }
  function paint(initial=false) {
    const progress=(time-cue.start)/cue.duration;
    focusShot(progress,initial);
    if (cue.start===0) el("opening").classList.toggle("corrected",progress>=.33);
    for (const trace of traces) trace.currentTime=(time-cue.start)*1000;
    if (beats.length) {
      let current=beats[0];
      for (const beat of beats) if (progress>=Number(beat.dataset.beat)) current=beat;
      if (current!==lit) {
        lit?.classList.remove("lit");
        lit=current;
        lit.classList.add("lit");
      }
      const charge=el("charge");
      if (charge) {
        const checked=progress>=.45;
        const amount=checked ? "1,800" : "1,200";
        if (charge.textContent!==amount) charge.textContent=amount;
        const fraction=reduced.matches ? Number(checked) : Math.min(1,Math.max(0,(progress-.40)*20));
        inset.style.setProperty("--spent",60+30*fraction+"%");
      }
      if (inset.querySelector(".buffer")) {
        const fill=reduced.matches ? 100 : Math.min(100,Math.max(0,(progress-.5)*240));
        inset.style.setProperty("--buffer",fill+"%");
      }
    }
    seek.value=time;
    el("track").style.setProperty("--elapsed",100*time/total+"%");
    const label=format(time)+" / "+format(total);
    if (initial || el("clock").textContent!==label) {
      el("clock").textContent=label;
      seek.setAttribute("aria-valuetext",label+" · "+cue.name+" · "+cue.title);
    }
  }
  function position(t, replace) {
    time=Math.max(0,Math.min(total,t));
    const next=timeline.findLast(c=>c.start<=time);
    if (next!==cue) {
      navigate(hash(next.a,next.s),replace);
      moving=true;
      renderStep(next.a,next.s);
      moving=false;
    } else paint();
  }
  function updateToggle() {
    const action=playing ? "Pause" : time===total ? "Play from beginning" : "Play";
    toggle.title=action+" (Space)";
    toggle.setAttribute("aria-label",action);
    toggle.querySelector("path").setAttribute("d",playing ? "M8 5v14M16 5v14" : "M6 4v16l13-8Z");
  }
  function pause() {
    cancelAnimationFrame(raf);
    playing=false;
    updateToggle();
  }
  function tick(now) {
    if (!playing) return;
    const delta=Math.max(0,now-last);
    last=now;
    position(time+delta*Number(el("speed").value)/1000,true);
    if (time===total) pause();
    else raf=requestAnimationFrame(tick);
  }
  function start() {
    if (!active || playing || document.hidden) return;
    if (time===total) position(0,false);
    playing=true;
    updateToggle();
    last=performance.now();
    raf=requestAnimationFrame(tick);
  }
  toggle.onclick=()=>playing ? pause() : start();
  seek.onpointerdown=()=>{ pause(); dragging=true; pushed=false };
  seek.oninput=()=>{
    pause();
    const prior=cue;
    let t=Number(seek.value);
    if (dragging) {
      // A tick can fall between two physical pointer positions on a phone.
      const tolerance=2*total/(seek.clientWidth-16);
      const near=timeline.find(c=>Math.abs(t-c.start)<=tolerance);
      if (near) t=near.start;
    }
    position(t,dragging && pushed);
    if (cue!==prior) pushed=true;
    updateToggle();
  };
  seek.onchange=seek.onpointerup=seek.onpointercancel=()=>{dragging=false};
  el("cc").onclick=()=>setCaptions(caption.hidden);
  function key(e) {
    if (!active) return false;
    if (e.key===" " && !e.target.closest("button:not(#toggle),a")) toggle.click();
    else if (e.key.toLowerCase()==="c") el("cc").click();
    else return false;
    e.preventDefault();
    return true;
  }
  reduced.addEventListener("change",()=>{
    if (!active) return;
    traces=[];
    paint();
  });
  document.addEventListener("visibilitychange",()=>{if (document.hidden) pause()});
  addEventListener("pagehide",pause);
  addEventListener("blur",pause);
  new IntersectionObserver(([entry])=>{if (active && !entry.isIntersecting) pause()}).observe(canvas);
  return {
    get active() { return active },
    navigate, restore, sync, pause, frame, key, traceRoutes,
    takeCamera() { manualCamera=true },
    replay() {
      renderStep(cue.a,cue.s);
      last=performance.now();
      if (!playing) start();
    }
  };
}
