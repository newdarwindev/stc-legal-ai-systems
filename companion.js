"use strict";
function add(parent, tag, text, href) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (href) node.href = href;
  parent.append(node);
  return node;
}

function annotate(parent, id, label, body) {
  const item = document.querySelector("#annotation").content.firstElementChild.cloneNode(true);
  item.id = id;
  const find = selector => item.querySelector(selector);
  find("p").textContent = body;
  find("footer a").href = "#" + id;
  find("footer a").textContent = label + " · #" + id;
  find("strong").textContent = id;
  const form = find("form");
  const note = find("textarea");
  const status = find('[role="status"]');
  const panel = find("pre").parentElement;
  const save = find(".save");
  const editor = find(".editor");
  function reset() {
    panel.hidden = true;
    status.textContent = find("pre").textContent = "";
    save.removeAttribute("href");
    editor.removeAttribute("href");
  }
  form.oninput = reset;
  form.onsubmit = event => {
    event.preventDefault();
    reset();
    const text = note.value.trim();
    if (!find("input").checked || !text || text.length > 1000 ||
        /[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff]/u.test(text)) {
      status.textContent = "Enter 1–1,000 valid characters and confirm consent.";
      return;
    }
    const entry = {schema:"stc-feedback/v1", presentation:"stc-system-design",
      anchor:{type:"paragraph", id}, text, consent:true};
    const json = JSON.stringify(entry, null, 2) + "\n";
    const name = Array.from(crypto.getRandomValues(new Uint8Array(12)),
      n => n.toString(16).padStart(2,"0")).join("") + ".json";
    const filename = "feedback/submissions/" + name;
    find("pre").textContent = json;
    find("code").textContent = filename;
    save.download = name;
    save.href = "data:application/json;charset=utf-8," + encodeURIComponent(json);
    editor.href = "https://github.com/newdarwindev/stc-legal-ai-systems/new/main?" +
      new URLSearchParams({filename});
    status.textContent = "Nothing has been sent. Review the public record below.";
    panel.hidden = false;
  };
  parent.append(item);
}

const overview=add(document.querySelector("main"),"div","");
add(overview,"h2","A year of development · 2022–23");
add(overview,"div","Reconstructed sequence · Synthetic case");
for(const decision of decisions){
  add(overview,"h3",decision.title);
  add(overview,"p",decision.body);
  add(overview,"p",decision.test);
}

for (const [i, act] of acts.entries()) {
  const section = add(document.querySelector("main"), "section", "");
  section.id = act.id;
  const heading = (i+1) + " / " + act.name;
  add(document.querySelector("nav"), "a", heading, "#" + act.id);
  add(section, "h2", heading);
  annotate(section, "p-"+act.id+"-account", "Owner account", act.reported);
  const sources = add(section, "div", "Public sources ");
  sources.className = "sources";
  for (const ref of act.refs) {
    const [label, url] = typeof ref === "string" ? releases[ref] :
      ["V"+ref[0]+" p."+ref[1], "archive/v"+ref[0]+"-public.pdf#page="+ref[1]];
    add(sources, "a", label, url);
  }
  for (const [j, beat] of act.beats.entries()) {
    const route = act.id+"-"+(j+1);
    const article = add(section, "article", "");
    add(article, "a", "Board "+(i+1)+"."+(j+1)+" ↗", "archive-board.html#"+route);
    add(article, "h3", beat.title);
    for (const paragraph of notes[route].slice(1)) annotate(article, ...paragraph);
    const detail = production[route];
    if (detail) {
      add(article, "h4", "Production · "+detail.title);
      for (const [key, body] of Object.entries(detail.paragraphs)) {
        annotate(article, "p-ops-"+route+"-"+key, "Proposed · production", body);
      }
      if (detail.refs.length) {
        const refs = add(article, "div", "Tool references ");
        refs.className = "sources";
        for (const ref of detail.refs) add(refs, "a", ...releases[ref]);
      }
    }
  }
}
