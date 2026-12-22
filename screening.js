// One clock drives the retained board, the focus shots, the insets and the VTT.
// Each shot is a rectangle in the original 1260 × 536 drawing.
function createScreening({acts, hash, el, reduced, camera, renderStep}) {
  const cues = [
    ["When does the timer start in live mode? Search the authorized revision. Keep the heading. Page eight says it starts on the first click.",
      [9,10,177,66],[425,5,191,77],[648,10,181,66],[1056,10,195,66]],
    ["How did that sentence get there? The team reported S3. In this design a private API checks the scan version behind a public load balancer.",
      [22,123,278,65],[333,123,278,65]],
    ["The reply gets lost. Did we accept the edit twice? Look up the retry key. One transaction reserved ten pages and recorded one job.",
      [644,123,278,65]],
    ["Now lose the Redis message. Postgres still has the job. The next worker can reclaim it, but a crash before commit might cost another call.",
      [955,123,282,65],[644,123,278,65]],
    ["Take down the writer’s zone. Time the first successful write, then wait for a worker to reclaim our edit. Those clocks can disagree.",
      [945,96,291,25],[644,123,278,65]],
    ["Suppose text-davinci-002 can process forty pages a minute on our allowance. Sixty arrive. The buffer fills in half an hour, even if we double optical recognition.",
      [955,210,282,65]],
    ["Look at the two headings on page eight. After optical recognition, use spaCy 3.4.4 inside each section. Keep Live attached to its sentence.",
      [644,210,278,65]],
    ["Build a fresh index in private Milvus 2.2.0. Give indexing its own machines. A rebuild shouldn’t take a search replica away from readers.",
      [333,210,278,65]],
    ["Page eight is ready, but page nine is missing. Hold the old revision until both searches work. Then switch the revision and index together.",
      [22,210,278,65],[211,10,184,66]],
    ["Back to the reader. Which buckets may we search? The query service checks permissions and pins the revision before it sends either lookup.",
      [211,10,184,66],[19,339,286,28]],
    ["Search for timer and both modes match. Ask what triggers the countdown and neither may match. Check for a timeout before blaming the vocabulary.",
      [425,5,191,30],[19,367,286,28]],
    ["Vector search finds the paraphrase, but Demo wins. Replay with exact search in Faiss 1.7.3. If Live is missing there too, inspect the encoder.",
      [425,44,191,38],[19,395,286,28]],
    ["We found Live in sixth place and sent five passages. That’s a ranking miss. If it wins but loses its heading, fix the packing step.",
      [648,10,181,66],[19,425,286,46]],
    ["Open the citation. Does the quote come from Live? Can the reader still open that revision? A perfect quote from Demo still fails.",
      [19,479,286,46],[1056,10,195,66]],
    ["Bucket three holds twelve percent of the bytes and takes over half the traffic. Try another read replica. Check the tail again at the same recall.",
      [331,339,286,70],[331,409,286,26]],
    ["One replica drops out. Discard the partial list. And look at model capacity. Even without comparisons we need twenty slots. Only sixteen survived.",
      [331,444,286,27],[331,471,286,45]],
    ["Leave four hundred milliseconds for variation. Don’t add stage percentiles. Time whole questions, then pull the slow conflicts apart into search, waiting and generation.",
      [643,339,286,46],[643,385,286,26]],
    ["Charge the draft and the comparison to the same question. That leaves two hundred tokens. Skip the check if we’re running out of time.",
      [643,425,286,47],[643,473,286,49]],
    ["Use ir-measures 0.3.1 to score English and Ukrainian separately. Check quotes in pytest 7.2.0. Hide the variant and ask reviewers what each quote proves.",
      [955,339,286,25],[955,365,286,46]],
    ["Four more supported answers. Would you ship? Conflicts take four point three seconds at the ninety-fifth percentile. Hold B and keep the corrected page.",
      [955,425,286,47],[955,472,286,52]]
  ];
  const path = acts.flatMap(([,name,,steps], a) => steps.map(([,title],s) => ({name,title,a,s})));
  let total = 0;
  const timeline = cues.map(([text, ...shots], i) => {
    const duration = 15;
    const start = total;
    total += duration;
    return {...path[i], start, duration, text, shots};
  });

  // Each inset sits outside the drawing and the payload. data-beat marks
  // the fraction of this cue at which a callout takes the lead.
  const diagrams = {
    15: ["Scale search without touching RDS", "final-retrospective.html#vector-scale", `
      <div class="drill vector-drill">
        <div data-beat="0"><b>Scope first</b><span>Pinned scope → top-k IDs and scores</span></div>
        <div data-beat=".34"><b>Split oversized buckets</b><span>20M × 384 × 4 B ≈ 28.6 GiB raw</span></div>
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
    5: ["What I’d record in the failure drill", "final-retrospective.html#drill", `
      <div class="drill">
        <div data-beat="0"><b>API removed</b><span>ALB reroutes. Client retries by key.</span><strong>Errors · p95 · duplicate receipts</strong></div>
        <div data-beat=".33"><b>Writer failover</b><span>Pause, reconnect and reconcile receipts.</span><strong>First write → first reclaimed job</strong></div>
        <div data-beat=".66"><b>One AZ left</b><span>Shed bulk. Test egress, slots and quota.</span><strong>Throttles · slot wait · backlog age</strong></div>
      </div>`],
    6: ["Which resource runs out first?", "archive-article.html#pools-title", `
      <div class="rates" aria-label="Capacity in pages per minute">
        <div data-beat="0">OCR <i style="--fill:80%"></i>80</div>
        <div data-beat=".22">Extraction model <i style="--fill:40%"></i>40</div>
        <div data-beat=".38">DB <i style="--fill:90%"></i>90</div>
      </div>
      <p data-beat=".5">60 in − 40 at the bottleneck = <b>+20 pages/min</b></p>
      <div class="buffer" data-beat=".7"><i></i>600-page buffer fills in 30 min</div>`],
    17: ["Leave 400 ms for variation", "final-retrospective.html#tail", `
      <div class="ruler" aria-label="Stage allowances in milliseconds">
        <span data-beat="0">Auth<br>150</span><span data-beat=".12">Search<br>450</span>
        <span data-beat=".22">Wait<br>250</span><span data-beat=".32">Model<br>2,500</span>
        <span data-beat=".46">Cite<br>250</span><span data-beat=".6">Slack<br>400</span>
      </div>
      <div class="scale" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <b>3,600 + 400 ms = 4 s</b> · planned allowances
      <p>Measure end to end and per slice independently. Never add stage p95s.</p>`],
    18: ["A limit and a running total", "archive-article.html#quota-title", `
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
    const cx=x+w/2;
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
    const primary=cue.a===0 || cue.a>=3 ? cue.shots.length-1 : 0;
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
    if (cue.start===0) el("opening").classList.toggle("corrected",reduced.matches || progress>=.33);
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
