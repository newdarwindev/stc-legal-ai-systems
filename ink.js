// A single coordinate system, in reading order. Each numbered group is built once.
// The center holds the example, the top is the write path and the bottom reads
// back from right to left. Arrows use board coordinates, including their tips.
function createInk() {
  const ink = "#172e38", blue = "#254baa", teal = "#006f61", red = "#af4121";
  const slate = "#455d69", paper = "#fff", ice = "#eef3ff", mint = "#e4f6ef";
  const groups = [];
  let group;
  const add = (type, attrs, parent = group) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", type);
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
    parent?.append(node);
    return node;
  };
  function cue(n, key, x, y, more = []) {
    if (n !== groups.length + 1) throw Error("Out of sequence: " + key);
    group = add("g", {"data-cue":n, "data-mark":key,
      "stroke-linecap":"round", "stroke-linejoin":"round"}, null);
    group.dataset.views = JSON.stringify([[x,y], ...more]);
    groups.push(group);
  }
  function label(x,y,s,size=16,color=ink,weight=550,anchor="middle",family="system-ui,sans-serif") {
    add("text",{x,y,fill:color,"text-anchor":anchor,"font-size":size,"font-family":family,
      "font-weight":weight}).textContent = s;
  }
  const left = (x,y,s,size,color,weight) => label(x,y,s,size,color,weight,"start");
  const code = (x,y,s,size=15,color=slate) => label(x,y,s,size,color,600,"middle","Menlo,monospace");
  const line = (d,stroke=ink,width=2,fill="none") =>
    add("path",{d,stroke,"stroke-width":width,fill});
  const wire = (d,color=teal) => line(d,color,2.3);
  const right = (x,y,end,color) => wire(`M${x} ${y}H${end}m-8 -5 8 5-8 5`,color);
  const back = (x,y,end) => wire(`M${x} ${y}H${end}m8 -5-8 5 8 5`,blue);
  function box(x,y,w,h,stroke=ink,fill=paper,r=10) {
    add("rect",{x,y,width:w,height:h,rx:r,stroke,fill,"stroke-width":2});
  }
  // This yellow swash identifies the latest decision in a still frame.
  function highlight(x,y,w) {
    const swash=line(`M${x} ${y} l${w} -2 -2 21 -${w} 2 Z`,"none",0,"#ffe689");
    swash.setAttribute("class","highlight");
    swash.setAttribute("opacity","0");
  }
  function node(x,y,w,name,note,color=ink,fill=paper) {
    box(x,y,w,56,color,fill);
    label(x+w/2,y+23,name,19,color,680);
    label(x+w/2,y+44,note,15,slate);
  }

  // 01–03 · A citation is a path back to a particular line.
  cue(1,"source-proof",401,258,[[713,258]]);
  line("M293 209 H504 Q525 209 525 230 V246 Q525 265 505 265 H335 L312 280 L316 265 H293 Q273 265 273 245 V230 Q273 209 293 209Z",ink,2.4,paper);
  label(399,231,"When does the timer",18,ink,670);
  label(399,255,"start in live mode?",18,ink,670);
  label(399,301,"At launch",24,blue,720);
  line("M342 311 Q402 308 455 311",blue,2.6);
  wire("M473 294 Q522 294 567 261 m-15 2 15-2-6 14",blue);
  box(589,202,264,96,slate,"#e0ece9",5);
  box(582,209,264,96,ink,paper,5);
  left(599,233,"Live mode",17,ink,680);
  code(764,233,"v1 · p. 8",15);
  line("M598 246 L829 243 L831 270 L599 273 Z","none",0,"#ffe68d");
  label(714,264,"Timer starts at launch.",18,ink,680);
  line("M601 283 H828 M601 294 H762","#cfdee1",3);

  cue(2,"bounds",148,246);
  highlight(16,197,176);
  left(21,213,"Which documents?",17,ink,680);
  left(21,237,"One authorized collection",16,slate);
  left(21,259,"Edits can wait",16,slate);
  left(21,281,"Open the exact span",16,slate);
  line("M233 207 q9 0 9 11 v14 q0 12 11 12 q-11 0-11 12 v11 q0 11-9 11",blue);
  right(253,244,266,blue);

  cue(3,"missing-date",155,320);
  left(21,310,"What time was launch?",16,ink,660);
  highlight(16,318,186);
  left(21,334,"Insufficient evidence",17,red,670);

  // 04–06 · Put each assumption on its own resource. No observed rates.
  cue(4,"passage-count",1110,74,[[145,72]]);
  node(19,43,178,"File store","Immutable originals",teal,mint);
  label(108,124,"Assume 1M docs",16,teal,640);
  label(108,145,"× 10 pages each",16,slate);
  label(1110,27,"Assume 2 passages / page",16,slate);
  box(986,43,250,56,teal,mint);
  label(1111,64,"Passage index",19,teal,680);
  highlight(1010,71,203);
  label(1111,88,"20 M indexed passages",16,ink,640);

  cue(5,"api-deadline",1143,446);
  line("M1056 432 V439 H1238 V432",blue);
  highlight(1055,448,184);
  label(1147,464,"Target · API p95 ≤ 4 s",16,blue,680);
  label(1147,485,"Includes slot wait",15,slate);

  cue(6,"mean-demand",485,403);
  label(487,354,"Assume 10 questions/s × 2 s mean",15,slate);
  box(366,364,242,62,blue,ice);
  label(487,387,"Shared model pool",19,blue,690);
  highlight(378,395,218);
  label(487,411,"20 active calls / 32 slots",17,ink,660);
  label(487,446,"Baseline · 1 call per question",15,slate);

  // 07–09 · One database transaction covers jobs and revision records.
  cue(7,"upload-receipt",399,79,[[151,73],[580,72]]);
  code(108,27,"POST /documents",16,teal);
  right(199,71,227);
  node(233,43,193,"Job queue","Cap · 600 open pages",teal,mint);
  node(460,43,201,"Revision records","Active ID + page spans",teal,mint);
  line("M427 71 H459",teal,2);
  add("circle",{cx:443,cy:71,r:5,fill:teal});
  highlight(229,10,201);
  label(330,26,"202 · job + rev IDs",17,teal,670);
  line("M233 108 V115 H661 V108",teal,1.7);
  label(447,136,"Durable · file + job + revision",16,teal,620);

  cue(8,"job-status",574,86,[[367,167]]);
  code(560,27,"GET /jobs/{id}",16,teal);
  highlight(224,154,241);
  label(345,170,"Queued → processing → ready",15,ink,620);
  label(574,170,"Failed? Keep last good",15,red,610);

  cue(9,"question-contract",1141,397,[[171,397]]);
  highlight(1061,339,174);
  code(1147,355,"POST /questions",16,blue);
  node(1056,365,182,"Question API","Collection + query",blue,ice);
  node(19,365,168,"Cited claim","Doc · rev · page · span",blue,ice);
  label(103,445,"Timeout = error",15,red,650);
  wire("M105 363 V349 H254 Q265 349 265 338 V310 Q265 295 280 295 H333 m-8-5 8 5-8 5",blue);

  // 10–12 · The queue contains references. Workers fetch the bytes separately.
  cue(10,"ingestion",796,89,[[358,150],[1107,70]]);
  line("M683 12 V142",red,1.6).setAttribute("stroke-dasharray","5 6");
  highlight(722,10,155);
  node(708,43,185,"Workers","OCR → extract → write");
  label(800,26,"Replaceable",16,slate,620);
  right(895,71,979);
  label(937,59,"Spans",15,teal,620);
  wire("M255 100 V109 C268 109 268 121 255 121 V147 H752 Q763 147 763 136 V105 m-5 8 5-8 5 8");
  wire("M108 152 V180 H811 Q824 180 824 167 V105 m-5 8 5-8 5 8");
  label(776,171,"Bytes",15,teal,640);
  label(720,140,"Lease",15,teal,640);

  cue(11,"retrieval",931,403,[[947,167]]);
  node(862,365,158,"Retriever","Keyword rank");
  back(1054,393,1026);
  label(941,444,"Check access first",15,blue,650);
  wire("M1011 101 V110 Q1011 118 998 118 H916 Q900 118 900 134 V359 m-5-8 5 8 5-8");
  wire("M661 83 H674 V137 Q690 147 674 157 V171 Q690 180 674 189 H865 Q881 189 881 205 V359 m-5-8 5 8 5-8");
  highlight(860,449,162);
  label(941,465,"Published IDs only",15,teal,640);

  cue(12,"checked-response",734,404,[[492,466],[266,393]]);
  // Two branches from the same passage set meet at a single admission point.
  line("M860 393 H852 Q842 393 842 383 V377 Q842 368 832 368 H640 Q630 368 630 378 V393",blue,2.2).dataset.route="direct";
  line("M852 393 Q842 393 842 403 V410 Q842 420 832 420 H640 Q630 420 630 410 V393",blue,2.2).dataset.route="compare";
  back(674,368,658);
  back(674,420,658);
  add("circle",{cx:630,cy:393,r:5,fill:blue,"data-join":"pool"});
  back(625,393,611);
  label(736,357,"Direct evidence",15,ink,660);
  label(736,388,"Draft once",15,blue,660);
  label(736,411,"Conflict · +1 check",15,blue,650);
  label(736,443,"No support → abstain",15,red,640);
  node(213,365,127,"Verify IDs","Quote source");
  back(364,393,345);
  back(211,393,192);
  highlight(370,454,235);
  label(487,470,"Tokens per question · 2,000 max",15,blue,650);
  label(487,491,"1,200 + 600 = 1,800 used",16,ink,650);
  for (const [x,w,fill] of [[377,132,blue],[509,66,teal],[575,22,"#c9d5df"]])
    add("rect",{x,y:497,width:w,height:5,fill,"data-meter":"tokens"});

  // 13–16 · All three service rates refer to the same scanned input pages.
  cue(13,"blocked-edit",1087,245,[[405,326],[555,326],[329,91]]);
  left(925,173,"Scan capacity · synthetic pages/min",16,ink,670);
  for (const [stage,rate,y] of [["OCR",80,200],["Model",40,227],["DB",90,254]]) {
    left(925,y+5,stage,15,slate,620);
    const w=rate*2.25;
    add("rect",{x:990,y:y-7,width:w,height:14,rx:3,fill:rate===40?"#d3562d":"#56a698","data-stage":stage});
    left(999+w,y+5,String(rate),16,ink,670);
  }
  line("M1080 183 V270",red,2.5).dataset.limit="40";
  label(1080,288,"Limit 40 · 40k tokens/min ÷ 1k/page",15,red,670);
  highlight(927,296,298);
  label(1080,312,"60 in − 40 out = +20 pages/min",16,red,670);
  label(1080,333,"600 pages in 30 min from empty",15,slate,590);
  left(280,331,"Bulk import → edit waits",16,red,660);
  left(493,331,"v1 live · v2 pending",16,red,620);

  cue(14,"reserved-worker",1084,178,[[775,99]]);
  highlight(924,132,312);
  left(929,148,"Reserve edits",15,teal,650);
  left(1050,148,"2× OCR → still 40/min",15,red,650);
  wire("M922 143 H911 Q900 128 889 143 H876 Q857 143 857 128 V105 m-5 8 5-8 5 8");

  cue(15,"durable-retry",1080,104,[[779,89]]);
  line("M930 65 l13 13 M943 65 l-13 13 M937 80 V98 H974 V109",red,2.6);
  highlight(1019,107,216);
  label(1126,123,"Retry · doc + rev + span",16,red,680);
  label(721,118,"Crash",15,red,650);

  cue(16,"atomic-publish",736,311,[[554,90]]);
  highlight(662,315,192);
  left(667,331,"v2 live · First click",16,teal,680);
  right(643,325,661);
  line("M582 310 V314 H846 V310",teal,1.6);
  label(551,198,"Latest + ready → switch",15,teal,650);

  // 17–20 · Evidence checks stay beside the output, load beside the pool.
  cue(17,"blind-review",162,477);
  line("M19 452 H156",teal,1.6);
  highlight(15,458,166);
  left(19,474,"Blind review · A/B",16,teal,680);
  left(19,496,"Supported claims",15,ink);
  left(19,517,"÷ all claims",15,slate);

  cue(18,"evidence-test",262,471);
  line("M178 452 V517",teal,1.6);
  left(192,457,"Remove the line",15,ink,660);
  left(192,477,"Expect abstention",15,teal,620);
  left(192,498,"Restore the line",15,ink,660);
  left(192,518,"Count false refusals",15,teal,620);

  cue(19,"latency-trace",947,489,[[1147,483]]);
  highlight(834,478,197);
  label(941,494,"Trace slow requests",16,blue,660);
  label(941,518,"Search → wait → model",15,slate);
  label(1147,514,"Tokens / answer",15,blue,630);

  cue(20,"capacity-check",514,484,[[743,475],[1114,475]]);
  highlight(357,504,325);
  left(362,520,"20% second calls → 24 of 32 slots · 75%",16,blue,680);
  left(630,470,"Wait ↑ & p95 > 4 s?",15,ink,630);
  left(630,491,"Test more slots",15,blue,640);
  return groups;
}
