// Each figure has a complete still ("s") for paper and readers without scripts.
// Only the reader can start playback. Leaving the figure always pauses it.
(() => {
  // Article frames sometimes expand one step of the talk into several views.
  const talkFrames = {
    cloud: ["cloud/2", "cloud/3", "cloud/4"],
    receipt: ["cloud/5", "cloud/6", "cloud/7"],
    dispatch: ["cloud/8", "cloud/9", "cloud/9"],
    retry: ["recovery", "recovery/2", "recovery/2", "recovery/3"],
    quota: ["recovery/4", "recovery/4", "recovery/5", "recovery/5"],
    pools: ["recovery/6", "recovery/8", "recovery/9"],
    capacity: ["recovery/10", "recovery/10", "chatops"],
    ops: ["chatops/3", "chatops/4", "chatops/5"],
    review: ["review", "review/2", "review/3", "review/3"],
    context: ["evaluation/6", "veto/2", "veto/2"],
    audit: ["evaluation", "evaluation/7", "veto/3"]
  };
  let playing;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting && entry.target === playing?.figure) playing.pause();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) playing?.pause();
  });
  window.addEventListener("beforeprint", () => playing?.pause());

  for (const figure of document.querySelectorAll(".example")) {
    const drawing = figure.querySelector("svg");
    const link = document.createElement("a");
    link.className = "talk-frame";
    const label = document.createElement("span");
    label.textContent = "Open this step in the talk →";
    drawing.replaceWith(link);
    link.append(drawing, label);
    const caption = figure.querySelector("figcaption");
    const list = caption.querySelector("ol");
    const steps = [...list.children];
    const layers = figure.querySelectorAll("[data-at]");
    const controls = document.createElement("div");
    controls.className = "controls";
    const status = document.createElement("span");
    status.role = "status";
    status.className = "spoken";
    const count = document.createElement("span");
    count.setAttribute("aria-hidden", "true");
    let step = 1;
    let timer;
    const interval = 4200;

    function button(parent, label, handle) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.addEventListener("click", handle);
      parent.append(b);
      return b;
    }

    function pause() {
      clearTimeout(timer);
      if (playing?.figure === figure) playing = null;
      play.textContent = step === steps.length ? "Replay" : "Play";
    }

    function show(next, autoplay = false) {
      if (next !== step) figure.classList.add("moving");
      step = next;
      link.href = "presentation.html#" + talkFrames[figure.dataset.example][step - 1];
      figure.dataset.step = step;
      for (const layer of layers) {
        layer.classList.toggle("on", layer.dataset.at.split(" ").includes(String(step)));
      }
      steps.forEach((item, i) => item.classList.toggle("current", i + 1 === step));
      count.textContent = step + " / " + steps.length;
      status.textContent = "Step " + step + " of " + steps.length + ". " + steps[step - 1].textContent;
      previous.disabled = step === 1;
      nextButton.disabled = step === steps.length;
      choices.forEach((b, i) => b.setAttribute("aria-pressed", step === i + 2));
      if (!autoplay || step === steps.length) pause();
    }

    function advance() {
      show(step + 1, true);
      if (playing?.figure === figure) timer = setTimeout(advance, interval);
    }

    const choices = [];
    if (figure.dataset.example === "context") {
      const lever = document.createElement("div");
      lever.className = "lever";
      lever.role = "group";
      lever.setAttribute("aria-label", "When search finds the heading");
      const label = document.createElement("span");
      label.textContent = lever.getAttribute("aria-label");
      lever.append(label);
      choices.push(button(lever, "Trim excerpt", () => show(2)),
                   button(lever, "Keep heading", () => show(3)));
      caption.append(lever);
    }

    const play = button(controls, "Play", () => {
      if (playing?.figure === figure) return pause();
      playing?.pause();
      if (step === steps.length) show(1);
      playing = {figure, pause};
      play.textContent = "Pause";
      timer = setTimeout(advance, interval);
    });
    const previous = button(controls, "Previous", () => show(step - 1));
    controls.append(count);
    const nextButton = button(controls, "Next", () => show(step + 1));
    list.hidden = false;
    list.setAttribute("aria-hidden", "true");
    show(1);
    caption.append(controls, status);
    observer.observe(figure);
  }
})();
