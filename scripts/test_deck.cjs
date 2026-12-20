// Exercise the actual app event handlers without a DOM package.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const read = path => fs.readFileSync(__dirname+"/../"+path,"utf8");
const anchors = JSON.parse(read("anchors.json"));
const timeline = JSON.parse(read("archive/timeline.json"));
class Element {
  children=[];
  classes=new Set();
  events={};
  classList={toggle:(name,on)=>on?this.classes.add(name):this.classes.delete(name)};
  getBoundingClientRect(){return {top:0}}
  focus(){this.focused=true}
  scrollIntoView(){this.scrolled=true}
  append(child){this.children.push(child);if(this.id==="anchor"&&this.children.length===1)this.value=child.value}
  replaceChildren(){this.children=[]}
  setAttribute(key,v){this[key]=v}
  removeAttribute(key){delete this[key]}
  addEventListener(name,fn){this.events[name]=fn}
  fire(name,extra={}){this.events[name]({preventDefault(){},target:this,...extra})}
}
function exercise(fallback){
let tick, onMotion, download;
const elements=new Map([...read("index.html").matchAll(/id="([^"]+)"/g)].map(([,id])=>[id,Object.assign(new Element(),{id})]));
const get=id=>elements.get(id);
const rail=()=>get("rail").children.map(li=>li.children[0]);
const document={getElementById:get,createElement:()=>new Element(),createElementNS:()=>new Element(),
  querySelector:()=>({content:"newdarwindev/stc-legal-ai-systems"}),querySelectorAll:rail};
const win=new Element(), stack=["#s05"];
const location={get hash(){return stack[cursor]},set hash(hash){stack.splice(++cursor,Infinity,hash)}};
let cursor=0;
const history={pushState(_,__,hash){if(fallback)throw Error("history denied");location.hash=hash}};
function traverse(delta){cursor+=delta;win.fire("popstate");win.fire("hashchange")}
class TestURL extends URL {
  static createObjectURL(blob){download=blob.value;return "blob:local"}
  static revokeObjectURL(){}
}
Element.prototype.click=function(){this.clicked=true};
const context={
  Blob:class {constructor(parts){this.value=parts.join("")}},
  setTimeout:fn=>fn(),setInterval:fn=>{tick=fn;return 1},clearInterval:()=>tick=null,
  matchMedia:()=>({addEventListener:(_,fn)=>onMotion=fn}),
  document,location,history,addEventListener:win.addEventListener.bind(win),crypto:require("node:crypto").webcrypto,URL:TestURL,URLSearchParams};
vm.runInNewContext(read("app.js"),context);
const key=key=>win.fire("keydown",{key});
assert.match(get("chapter").textContent,/RAG/);
assert.equal(get("anchor").children.length,1);
key("ArrowRight");
assert.equal(location.hash,"#s05-2");
traverse(-1);
assert.match(get("count").textContent,/Step 1/);
traverse(1);
assert.match(get("count").textContent,/Step 2/);
rail()[0].fire("click");
for(const id of anchors.slides){
  const diagrams=new Set();
  for(let j=1;j<=4;j++){
    assert.equal(location.hash,"#"+id+(j===1?"":"-"+j));
    assert.equal(get("anchor").value,"slide:"+id);
    assert.match(get("count").textContent,new RegExp("Step "+j+"/4"));
    const summary=get("diagram-summary").textContent;
    assert.equal(summary,get("diagram-text-body").textContent);
    assert.doesNotMatch(summary,/undefined/);
    const nodes=get("graph").children.filter(el=>el.class.startsWith("node")&&el.classes.has("shown"));
    const compact=get("compact").children;
    assert.equal(nodes.length,compact.length);
    assert.deepEqual(nodes.map(n=>n.children[1].textContent+" · "+n.children[2].textContent),compact.map(n=>n.textContent));
    assert.ok(compact.some(n=>n.classes.has("hot")));
    assert.equal(rail().filter(b=>b["aria-current"]==="true").length,1);
    assert.ok(rail()[+id.slice(1)-1]["aria-label"]);
    assert.ok(get("sources").children.length);
    diagrams.add(compact.map(el=>el.textContent).join("|"));
    if(id==="s04")assert.equal(summary.includes("(ACK after commit)"),j>=3);
    if(id==="s05")assert.match(summary,[null,/plan only/,/include receipt/,/receipt . span ID/,/539 ms/][j]);
    assert.ok(get("graph").children.some(el=>el.classes.has("hot")&&el.classes.has("shown")));
    if(id==="s05"||id==="s07"){
      assert.match(get("year").textContent,/Fictional year/);
      const page=2*j+(id==="s05"?1:2);
      assert.ok(get("sources").children.some(a=>a.href==="archive/v8-public.pdf#page="+page));
    }else assert.equal(get("year").hidden,true);
    for(const link of get("sources").children){
      const [pdf,page]=link.href.split("#page=");
      assert.ok(fs.existsSync(__dirname+"/../"+pdf));
      assert.ok(+page>=1 && +page<=timeline.versions.find(v=>v.pdf===pdf).source_page_numbers.length);
    }
    if(id==="s02"&&j===3)for(const word of ["EC2","S3","PostgreSQL","Redis","Celery"])assert.ok(summary.includes(word));
    if(id==="s05"&&j===4)assert.match(summary,/Generate \+ cite/);
    get("next").fire("click");
  }
  assert.equal(diagrams.size,4);
}
assert.ok(get("next").disabled);
key("Home");
assert.ok(get("prev").disabled);
rail()[4].fire("click");
get("anchor").value=get("anchor").children[1].value;
get("next").fire("click");
assert.equal(get("anchor").value,"transition:s01--s05");
get("note").value="Synthetic note % &";
get("feedback").fire("submit");
assert.ok(!get("github-submit").href);
get("consent").checked=true;
get("feedback").fire("submit");
const body=JSON.parse(get("feedback-preview").textContent);
assert.deepEqual(body.anchor,{type:"transition",id:"s01--s05"});
assert.equal(body.text,get("note").value);
assert.equal(body.consent,true);
assert.equal(body.schema,"stc-feedback/v1");
assert.equal(get("download").hidden,false);
const url=new URL(get("github-submit").href);
assert.deepEqual([...url.searchParams.keys()],["filename"]);
assert.match(url.searchParams.get("filename"),/^feedback\/submissions\/[a-f0-9]{24}\.json$/);
get("feedback").fire("input");
assert.ok(get("feedback-preview").hidden && !get("github-submit").href);
location.hash="#s07-3";
win.fire("hashchange");
assert.match(get("count").textContent,/Slide 7.*Step 3/);
assert.match(read("style.css"),/prefers-reduced-motion:reduce\)\{\s*#graph[^}]+transition:none/);
for(const id of anchors.slides)for(let j=1;j<=4;j++){
  location.hash="#"+id+(j===1?"":"-"+j);
  win.fire("hashchange");
  assert.equal(get("count").textContent,`Slide ${+id.slice(1)}/8 · Step ${j}/4`);
}
key("Home");
get("play").fire("click");
tick();
assert.equal(location.hash,"#s01-2");
onMotion();
assert.equal(tick,null);
get("play").fire("click");
get("jump").fire("click");
assert.ok(get("anchor").focused && get("comments").scrolled && !tick);
assert.equal(location.hash,"#s01-2");
for(const extra of [{altKey:true},{ctrlKey:true},{target:{closest:()=>true}}]){
  win.fire("keydown",{key:"End",...extra});
  assert.equal(location.hash,"#s01-2");
}
key("End");
assert.equal(location.hash,"#s08-4");
location.hash="#s05-99";
win.fire("hashchange");
assert.ok(get("prev").disabled);
function checkDraft(type,id){
  get("anchor").value=type+":"+id;
  get("note").value='PRIVATE + ? # & % "測試"';
  get("consent").checked=true;
  get("feedback").fire("submit");
  const preview=get("feedback-preview").textContent;
  assert.deepEqual(JSON.parse(preview),{schema:"stc-feedback/v1",presentation:anchors.presentation,anchor:{type,id},text:get("note").value,consent:true});
  get("download").fire("click");
  assert.equal(download,preview);
  assert.match(get("github-submit").href,/^https:\/\/github\.com\/newdarwindev\/stc-legal-ai-systems\/new\/main\?filename=feedback%2Fsubmissions%2F[a-f0-9]{24}\.json$/);
}
for(const id of anchors.slides){
  rail()[+id.slice(1)-1].fire("click");
  checkDraft("slide",id);
}
for(const id of anchors.transitions){
  for(const slide of id.split("--"))rail()[+slide.slice(1)-1].fire("click");
  assert.equal(get("anchor").children[1].value,"transition:"+id);
  checkDraft("transition",id);
}
console.log(fallback?"Hash fallback":"History API","· 32 frames, 32 hash targets, 64 feedback anchors");
}
exercise(false);
exercise(true);
const html=read("index.html");
assert.match(html,/aria-live="polite" aria-atomic="true"/);
assert.match(html,/aria-describedby="diagram-summary"/);
assert.match(html,/rel="noopener noreferrer"/);
assert.match(html,/<noscript>.*href="archive\//);
assert.match(read("style.css"),/@media\(max-width:1000px\)\{\s*#diagram \{display:none\}\s*#compact \{display:grid/);
