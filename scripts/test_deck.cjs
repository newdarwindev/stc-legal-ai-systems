// Exercise the actual app event handlers without a DOM package.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const read = path => fs.readFileSync(__dirname+"/../"+path,"utf8");
const anchors = JSON.parse(read("anchors.json"));
const timeline = JSON.parse(read("archive/timeline.json"));
class Element {
  children=[];
  effects=[];
  animate(frames,options){this.effects.push({frames,options})}
  getAnimations(){return []}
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
vm.runInNewContext(read("scenes.js")+"\n"+read("app.js"),context);
const walk=el=>[el,...el.children.flatMap(walk)];
const drawing=()=>walk(get("graph"));
const marks=name=>drawing().filter(el=>el["data-action"]===name);
const label=()=>get("diagram-summary").textContent;
// One domain action and one outcome per beat, in presentation order.
const specs=[
  ["scan-page","PaddleOCR"],["wait-for-last","review on hold"],["carry-locator","Extracted fact"],["range","6–15 lawyers"],
  ["status","Docker Compose"],["locator","PostgreSQL"],["queue-page","J-07"],["route-complex","GPT-4"],
  ["upload-burst","CPU ↑"],["single-target","One target"],["balance-1","EC2 · API B"],["drain","450"],
  ["interrupt","42 saved"],["early-ack","41 saved"],["ack-after-commit","1 row · 1 call"],["quarantine","Manual review"],
  ["dense-top-one","plan only"],["rerank-Receipt","0.88 → 0.97"],["drop-720","1,160 / 1,168"],["attach-citation","539 ms"],
  ["supersede","active r2"],["replace-chunks","Rebuild r2"],["invalidate-2","Current only"],["archive-approval","History only"],
  ["control-split","Fee"],["supported","1/3"],["timeout","599 ms"],["veto","Reject challenger"],
  ["scan-scope","5 / 5 scored"],["probe-a","1 / 2 overlap"],["recheck-access","wait for r2"],["decision","manual review"]
];
const titles=new Set();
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
    const n=(+id.slice(1)-1)*4+j-1;
    const [action,outcome]=specs[n];
    assert.ok(summary.includes(outcome),location.hash+" expected "+outcome);
    const effect=marks(action)[0]?.effects[0];
    assert.ok(effect,location.hash+" missing "+action);
    assert.ok(effect.options.duration>0 && effect.options.duration<=2000);
    assert.ok(effect.frames.some(f=>f.translate || f.transform || f.strokeDashoffset),
      action+" needs a geometric animation");
    assert.ok(drawing().every(el=>!Object.values(el).some(v=>typeof v==="number" && !Number.isFinite(v))));
    const title=get("title").textContent;
    titles.add(title);
    assert.equal(title,get("diagram-title").textContent);
    assert.ok(title.length<=52 && get("check").textContent);
    assert.match(get("proof").textContent,/reported|synthetic|proposed/i);
    assert.ok(get("fields").children.length>=8 && get("scope").textContent);
    assert.ok(rail()[n>>2]["aria-current"]);
    if(n===0)for(const role of ["EC2","Redis","Celery","S3","PostgreSQL","PaddleOCR"])assert.ok(summary.includes(role));
    const notes=get("fields").children.map(el=>el.textContent).join(" ");
    const order=(...actions)=>{
      const times=actions.map(name=>marks(name)[0].effects[0].options.delay);
      assert.ok(times.every((t,i)=>!i || t>times[i-1]),actions.join(" → "));
    };
    if(n===5){
      order("store-original","locator","record-job","return-job");
      assert.match(notes,/C7\/D2\/r1.pdf/);
    }
    if(n===6)order("record-job","enqueue","dispatch","read-scan","commit-result");
    if(n===10)for(const term of ["AZ A","AZ B","POST PDF","GET J-07","S3","PostgreSQL"])assert.ok(summary.includes(term));
    if(n===12)order("deliver","commit","saved","interrupt");
    if(n===13)order("deliver","early-ack","before-write");
    if(n===14)order("redeliver","reuse","found","ack-after-commit");
    if(n===16){
      assert.match(notes,/T1 → case C7.*403.*active r1.*5 \/ 7/);
      assert.match(summary,/A · plan.*0.94.*B · receipt.*0.88/);
    }
    if(n===21)order("read-revision","map-dependents","index-chunk");
    if(n===26){
      assert.equal(Array.from({length:6},(_,i)=>marks("stage-"+i)[0].width+1).reduce((a,b)=>a+b),464);
      assert.match(notes,/76 of 80/);
    }
    if(n===29){
      assert.equal(marks("score-42").length,0);
      assert.ok(marks("score-41").length);
    }
    if(n===6)assert.equal(marks("queue-page").length,4);
    if(n===11)assert.equal(marks("drain")[0].effects[0].frames.at(-1).transform,"scaleX(0)");
    if(n===14)assert.ok(marks("found")[0].effects[0].options.delay<effect.options.delay);
    if(n===17)assert.equal(effect.frames[0].translate,"0 74px");
    if(n===18){
      assert.match(summary,/1,880 \/ 5,264/);
      assert.equal(marks("pack-720").length,1);
      assert.equal(marks("pack-640").length,2);
      assert.equal(marks("drop-720")[0].opacity,0);
    }
    if(n===19)for(const ms of [539,654,768])assert.equal(marks("latency-"+ms)[0].width,ms*.34);
    if(n===25)assert.deepEqual(["recalled","supported"].map(k=>marks(k).length),[8,6]);
    if(n===26)assert.equal(marks("timeout").length,80);
    if(n===27)assert.deepEqual(["correct-0","correct-1"].map(k=>marks(k).length),[2,3]);
    assert.equal(rail().filter(b=>b["aria-current"]==="true").length,1);
    assert.ok(rail()[+id.slice(1)-1]["aria-label"]);
    assert.ok(get("sources").children.length);
    diagrams.add(summary);
    if(id==="s04")assert.equal(summary.includes("ACK after commit"),j===3);
    if(id==="s05")assert.match(summary,[null,/plan only/,/include the receipt/,/Dedup span IDs/,/539 ms/][j]);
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
assert.equal(titles.size,32);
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
get("motion").fire("click");
assert.equal(get("motion")["aria-pressed"],"false");
assert.ok(get("replay").disabled);
for(const id of anchors.slides)for(let j=1;j<=4;j++){
  location.hash="#"+id+(j===1?"":"-"+j);
  win.fire("hashchange");
  assert.ok(drawing().every(el=>!el.effects.length));
  assert.ok(label().includes(specs[(+id.slice(1)-1)*4+j-1][1]));
  assert.equal(get("count").textContent,`Slide ${+id.slice(1)}/8 · Step ${j}/4`);
}
get("motion").fire("click");
get("replay").fire("click");
assert.ok(marks("decision")[0].effects.length);
for(let i=30;i>=0;i--){
  key("ArrowLeft");
  assert.ok(label().includes(specs[i][1]));
}
key("ArrowLeft");
assert.equal(location.hash,"#s01");
key("PageDown");assert.equal(location.hash,"#s01-2");
key("PageUp");assert.equal(location.hash,"#s01");
function swipe(dx,dy){
  get("scene").fire("pointerdown",{pointerType:"touch",pointerId:1,isPrimary:true,target:{closest:()=>false},clientX:150,clientY:70});
  get("scene").fire("pointerup",{pointerId:1,clientX:150+dx,clientY:70+dy});
}
swipe(-100,100);assert.equal(location.hash,"#s01");
swipe(-100,0);assert.equal(location.hash,"#s01-2");
swipe(100,0);assert.equal(location.hash,"#s01");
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
for(const extra of [{altKey:true},{ctrlKey:true},{shiftKey:true},{metaKey:true},{isComposing:true},{defaultPrevented:true},...["input","button","textarea","a","[contenteditable]","select","summary"].map(tag=>({target:{closest:selector=>selector.split(",").includes(tag)}}))]){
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
assert.deepEqual([...html.matchAll(/<script defer src="([^"]+)"/g)].map(m=>m[1]),["scenes.js","app.js"]);
