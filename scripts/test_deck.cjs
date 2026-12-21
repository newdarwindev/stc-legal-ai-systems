// Exercise the actual app event handlers without a DOM package.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const read = path => fs.readFileSync(__dirname+"/../"+path,"utf8");
const anchors = JSON.parse(read("anchors.json"));
const timeline = JSON.parse(read("archive/timeline.json"));
class Element {
  children=[];
  style={};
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
let onMotion, download;
const elements=new Map([...read("legacy.html").matchAll(/id="([^"]+)"/g)].map(([,id])=>[id,Object.assign(new Element(),{id})]));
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
  setTimeout:fn=>fn(),setInterval:()=>assert.fail("manual steps only"),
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
  ["signal-4","0 → 12"],["single-target","One target"],["balance-1","EC2 · API B"],["drain","450"],
  ["interrupt","42 saved"],["reject-child","parent sends ACK"],["repeat-call","1 row · 2 calls"],["quarantine","Manual review"],
  ["dense-top-one","plan only"],["rerank-Receipt","0.88 → 0.97"],["drop-B","520 / 640"],["attach-citation","539 ms"],
  ["supersede","active r2"],["replace-chunks","Rebuild r2"],["deny-current","403 even for r2"],["archive-approval","History only"],
  ["control-split","Fee"],["supported","1/3"],["timeout","599 ms"],["veto","Reject challenger"],
  ["scan-scope","5 / 5 scored"],["probe-a","1 / 2 overlap"],["recheck-access","wait for r2"],["conclude","keep exact"]
];
const titles=new Set(), spoken=new Set(), questions=new Set();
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
    spoken.add(get("spoken").textContent);
    questions.add(get("question").textContent);
    assert.match(get("question").textContent,/\?$/);
    assert.match(get("origin").textContent,/owner|reported|reconstruction|synthetic|propos|scaling/i);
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
    if(n===0)assert.match(notes,/inferred.*sole engineer.*semantic search/);
    if(n===2){
      order("read","carry-locator","cite","reopen","flag-missing");
      assert.match(summary,/p42 open · p43 missing.*r1 .*p42 .*80,96/);
    }
    if(n===5){
      order("store-original","locator","record-job","return-job");
      order("locator","failed-insert","orphan");
      assert.match(summary,/orphan S3 key · no 202/);
      assert.match(notes,/C7\/D2\/r1.pdf/);
    }
    if(n===6)order("record-job","publish-failed","enqueue","dispatch","read-scan","commit-result");
    if(n===7){
      order("rate-limit","route-routine","route-complex","meter");
      assert.equal(marks("route-complex")[0].width,3*marks("route-routine")[0].width);
      assert.match(summary,/4 fixes.*1 fix.*3 fewer fixes/);
    }
    if(n===8)assert.match(summary,/40 → 40.*20 → 90.*0 → 12/);
    if(n===10)order("balance-0","lose-a","balance-1","lose-db","status-outage");
    if(n===10)for(const term of ["AZ A","AZ B","POST PDF","GET J-07","S3","PostgreSQL"])assert.ok(summary.includes(term));
    if(n===12)order("deliver","commit","saved","interrupt","redelivery");
    if(n===13){
      order("child-lost","reject-child","lost-parent");
      assert.match(notes,/late ACK.*task_reject_on_worker_lost.*off.*ACK.*on.*requeue/);
      assert.match(summary,/parent sends ACK.*Requeue.*Redis timeout/);
    }
    if(n===14){
      order("reuse","repeat-call","race","conclude");
      assert.match(summary,/1 row · 1 call.*1 row · 2 calls.*Conflict/);
      assert.match(notes,/T1,C7,D2,r1,p42,extract,v1.*UNIQUE/);
    }
    if(n===15)order("mark-gap","quarantine","withhold-page");
    if(n===16){
      assert.match(notes,/T1 → case C7.*403.*active r1.*5 \/ 7/);
      assert.match(summary,/A · plan.*0.94.*B · receipt.*0.88/);
    }
    if(n===21)order("read-revision","map-dependents","index-chunk","dirty-drafts");
    if(n===26){
      assert.equal(Array.from({length:6},(_,i)=>marks("stage-"+i)[0].width+1).reduce((a,b)=>a+b),464);
      assert.match(notes,/76 of 80/);
    }
    if(n===29){
      assert.equal(marks("score-42").length,0);
      assert.ok(marks("score-41").length);
    }
    if(n===6)assert.equal(marks("queue-page").length,1);
    if(n===11)assert.equal(marks("drain")[0].effects[0].frames.at(-1).transform,"scaleX(0)");
    if(n===17)assert.equal(effect.frames[0].translate,"0 74px");
    if(n===18){
      assert.match(summary,/520 \/ 640 tokens · prompt \[A\].*1240 \/ 1240 tokens · prompt \[B, A\]/);
      assert.equal(marks("pack-B").length,1);
      assert.equal(marks("pack-A").length,2);
      order("drop-B","pack-A","pack-B","verify-pack");
    }
    if(n===19){
      order("ground-answer","generate-nine","attach-citation","reject-value","withhold");
      assert.match(summary,/12 \[B\].*9 \[A\].*abstain/);
    }
    if(n===22)order("invalidate-2","admit-replacement","match-active","revoke","deny-current");
    if(n===23)assert.match(summary,/r1 approval.*409 stale.*approval for r2/);
    if(n===24)assert.match(summary,/Dev C6.*Test C7.*stay together/);
    if(n===26){
      assert.equal(marks("lexical")[0].effects[0].options.delay,marks("stage-1")[0].effects[0].options.delay);
      assert.equal(marks("lexical")[0].width,55);
      assert.match(summary,/4 questions × 20.*#76/);
      const sorted=[...marks("wall-rank"),...marks("p95-rank")].sort((a,b)=>a.x-b.x);
      assert.equal(sorted.length,80);
      assert.equal(sorted[Math.ceil(.95*sorted.length)-1]["data-action"],"p95-rank");
      order("p95-rank","select-p95");
    }
    if(n===27)order("veto","rollback","reject");
    if(n===30)order("recheck-access","grant-check","rollback-build","pin-exact","fallback");
    if(n===31)order("keep-scan","try-ann","try-service","conclude");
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
assert.equal(spoken.size,32);
assert.equal(questions.size,32);
const layers=["story","visual","qa","evidence"];
const keys="sdqe";
function expectLayers(mask){
  layers.forEach((id,i)=>{
    const on=!!(mask & (1<<i));
    assert.equal(get(id).hidden,!on);
    assert.equal(get("toggle-"+keys[i])["aria-pressed"],String(on));
  });
  assert.equal(get("pause").hidden,mask!==0);
  assert.equal(get("replay").disabled,!(mask&2));
}
expectLayers(6);
for(let mask=0;mask<16;mask++){
  key("0");
  for(let i=0;i<4;i++)if((mask^6)&(1<<i))key(keys[i]);
  expectLayers(mask);
  for(let i=0;i<4;i++){
    get("toggle-"+keys[i]).fire("click");
    expectLayers(mask^(1<<i));
    key(keys[i].toUpperCase());
    expectLayers(mask);
  }
  assert.equal(location.hash,"#s08-4");
}
key("0");
for(const extra of [{repeat:true},{ctrlKey:true},{altKey:true},{metaKey:true},{shiftKey:true},{isComposing:true},{defaultPrevented:true}]){
  for(const key of "sdqe0r")win.fire("keydown",{key,...extra});
  expectLayers(6);
  assert.equal(location.hash,"#s08-4");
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
assert.ok(marks("conclude")[0].effects.length);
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
key("ArrowRight");
get("reset").fire("click");
assert.equal(location.hash,"#s01");
key("ArrowRight");
onMotion();
get("jump").fire("click");
assert.ok(get("anchor").focused && get("comments").scrolled);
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
const html=read("legacy.html");
assert.match(html,/aria-live="polite" aria-atomic="true"/);
assert.match(html,/aria-describedby="diagram-summary"/);
assert.match(html,/rel="noopener noreferrer"/);
assert.match(html,/<noscript>.*href="archive\//);
assert.deepEqual([...html.matchAll(/<script defer src="([^"]+)"/g)].map(m=>m[1]),["scenes.js","app.js"]);
