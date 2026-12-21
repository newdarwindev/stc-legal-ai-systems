// A single coordinate system, in reading order. Each numbered group is built once.
// The center holds the example, the top is the write path and the bottom reads
// back from right to left. Arrows use board coordinates, including their tips.
function createInk() {
  const ink = "#182e49", blue = "#1853c7", teal = "#007568", red = "#ae3d22";
  const slate = "#455e78", paper = "#fff", ice = "#edf4ff", mint = "#e5f8f2";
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

  // 01–03 · The question, its source and the unsupported follow-up.
  cue(1,"source-proof", 465,249, [[815,249]]);
  line("M342 184 Q462 182 588 184 Q610 184 610 205 L610 230 Q610 251 590 251 L399 251 L376 269 L379 251 H342 Q321 251 321 231 L321 204 Q321 184 342 184 Z",ink,2.6,paper);
  label(465,210,"When does ",21,ink,650);
  label(465,238,"coverage start?",21,ink,650);
  label(459,296,"On delivery",24,blue,700);
  line("M393 304 Q465 299 526 304",blue,2.5);
  // The citation arrow ends at the exact line, even after publication changes.
  line("M546 291 Q594 295 650 253 m-17 1 17-1-6 16",blue,3);
  box(684,175,282,124,slate,"#e3ecf6",6);
  box(676,182,282,124,slate,paper,6);
  box(668,189,282,124,ink,paper,6);
  left(686,217,"Policy",17,ink,650);
  code(907,217,"p. 8",15);
  line("M687 229 H926 M687 282 H925 M687 295 H850","#ccd8e5",4);
  line("M681 242 L934 238 L936 266 L683 269 Z","none",0,"#ffe487");
  label(808,260,"Coverage starts on delivery.",17,ink,680);

  cue(2,"bounds",159,222);
  highlight(20,176,184);
  left(25,192,"Which documents?",18,ink,680);
  left(25,215,"One authorized collection",16,slate);
  left(25,237,"Edits can take time",16,slate);
  left(25,259,"Open the exact passage",16,slate);
  line("M254 190 Q265 190 265 204 V215 Q265 225 278 225 Q265 225 265 236 V245 Q265 257 254 257",blue);
  right(279,225,311,blue);

  cue(3,"missing-date",155,296);
  left(25,293,"What day was delivery?",17,ink,650);
  highlight(20,301,190);
  left(25,317,"Insufficient evidence",17,red,650);
  line("M232 289 H243 V311 H232 m6-4-6 4 6 4",red);
  left(25,343,"Upload → ask → verify",15,slate,610);

  // 04–06 · Size the shared index, time the API and reserve space for inference.
  cue(4,"passage-count",1118,82);
  label(1123,29,"1 M docs × 10 pages × 2",16,slate);
  highlight(1009,38,229);
  label(1123,54,"20 M indexed passages",18,teal,680);
  box(1012,76,222,56,teal,mint);
  line("M1031 93 C1031 85 1057 85 1057 93 V115 C1057 123 1031 123 1031 115 Z M1031 93 C1031 101 1057 101 1057 93 M1031 104 C1031 112 1057 112 1057 104",teal,1.8);
  label(1141,99,"Passage index",19,teal,680);
  label(1141,120,"Split once on upload",15,slate);

  cue(5,"api-deadline",1124,438);
  line("M1028 427 v8 h205 v-8",blue);
  highlight(1053,445,155);
  label(1130,461,"API p95 ≤ 4 s",19,blue,680);
  label(1130,483,"Includes model wait",16,slate);

  cue(6,"mean-demand",606,469);
  label(620,449,"10 questions/s × 2 s mean",16,slate);
  highlight(534,456,174);
  label(620,472,"≈ 20 active calls",19,blue,680);
  line("M552 479 Q615 475 690 479",blue,2);

  // 07–09 · Write receipt and job status are attached to the actual job table.
  cue(7,"upload-receipt",158,86, [[468,86]]);
  code(121,29,"POST /documents",16,teal);
  label(121,53,"Document ID + retry key",15,slate);
  node(25,76,192,"Upload API","Receive file");
  right(219,104,259);
  node(265,76,144,"File store","Save bytes");
  right(411,104,465);
  node(472,76,178,"Job table","Commit job + rev");
  wire("M506 134 V144 Q506 159 491 159 H210 Q196 159 196 145 V136 m-5 8 5-8 5 8");
  highlight(20,149,163);
  left(25,164,"202 · job + rev IDs",16,teal,670);

  cue(8,"job-status",532,68);
  code(536,22,"GET /jobs/{id}",15,teal);
  highlight(415,28,244);
  label(536,43,"Queued → processing → ready",15,ink,610);
  label(536,63,"Failed? Keep last good",15,red);

  cue(9,"question-contract",1129,388, [[142,388]]);
  highlight(1048,336,165);
  code(1130,351,"POST /questions",16,blue);
  node(1028,362,206,"Question API","Collection ID + query",blue,ice);
  node(25,362,222,"Claim + citation","Doc · revision · page · span",blue,ice);
  label(136,440,"Timeout = service error",15,red,620);
  wire("M249 390 H272 Q286 390 286 376 V342 Q286 323 302 323 H446 Q459 323 459 310 m-5 7 5-7 5 7",blue);

  // 10–12 · A durable queue feeds the index. The same index feeds retrieval.
  cue(10,"ingestion",849,102, [[560,104]]);
  node(730,76,156,"Workers","Read + split");
  right(652,104,723);
  right(888,104,1005);
  highlight(920,73,57);
  label(947,88,"Spans",15,teal,600);
  // Stored files bypass the queue. Bridge over the receipt return.
  wire("M337 134 V151 C351 151 351 167 337 167 V171 H791 Q808 168 808 151 V136 m-5 8 5-8 5 8");
  label(660,155,"Bytes + page coordinates",15,teal,610);

  cue(11,"retrieval",866,371, [[1103,191]]);
  node(788,362,170,"Retriever","Keyword rank");
  back(1026,390,964);
  label(992,381,"Access",14,blue,630);
  wire("M1010 119 H991 Q979 119 979 132 V319 Q979 332 966 332 H887 Q873 332 873 346 V356 m-5-8 5 8 5-8");
  highlight(721,333,124);
  label(782,348,"Published only",15,teal,620);

  cue(12,"checked-response",413,392, [[623,393]]);
  node(536,362,168,"Model","Cite or abstain");
  back(786,390,710);
  label(748,381,"Top IDs",15,blue,610);
  node(320,362,148,"Verify IDs","Quote from store");
  back(534,390,474);
  back(318,390,254);
  highlight(328,333,134);
  label(394,348,"Valid ID ≠ proof",15,red,640);

  // 13–16 · Faults and recovery modify the same queue, worker and index.
  cue(13,"blocked-edit",802,69, [[1116,210]]);
  highlight(709,10,211);
  label(814,25,"Bulk import → edit waits",16,red,680);
  line("M705 19 H684 Q677 19 677 28 V94 m-5-8 5 8 5-8",red);
  left(1007,219,"Edit → payment",16,red,680);
  left(1007,241,"v1 live · v2 pending",16,red);
  line("M1224 134 V227 Q1224 237 1212 237 H1173",red);

  cue(14,"reserved-worker",788,73);
  box(710,36,204,30,teal,mint,7);
  highlight(719,42,187);
  label(812,57,"Reserved edit worker",16,teal,680);
  wire("M642 76 V61 Q642 51 654 51 H667 Q677 38 687 51 H705 m-7-5 7 5-7 5");
  wire("M916 51 H939 Q953 51 953 66 V73 H992 Q1002 73 1002 83 H1007 m-7-5 7 5-7 5");
  label(689,125,"Bulk",15,teal,620);

  cue(15,"durable-retry",1111,149);
  line("M924 97 L938 111 M938 97 L924 111 M931 113 V154 H966 Q979 134 992 154 H1001",red,2.6);
  left(1007,159,"Crash → lease expires",16,red,680);
  highlight(1003,166,197);
  left(1007,181,"Retry · doc + rev + span",16,ink,600);
  line("M1007 190 H1206",red,1.5);

  cue(16,"atomic-publish",1118,267);
  highlight(1003,255,203);
  left(1007,270,"Latest + ready → commit",16,teal,680);
  left(1007,293,"v1 · Delivery",16,slate,600);
  left(1121,293,"v2 · Payment",16,teal,660);
  line("M1005 277 H1211 M1110 282 V298",teal,1.6);
  wire("M1224 239 V255");
  line("M1224 254 l10 10 -10 10 -10-10 Z",teal,2,mint);
  wire("M1219 264 l4 4 6-8");
  left(1007,316,"Old read",15,slate);
  left(1121,316,"New read",15,teal);
  add("line",{x1:1005,y1:235,x2:1166,y2:235,stroke:red,"stroke-width":1.7,"data-supersedes":"blocked-edit"});

  // 17–20 · Check support at output, latency at the API and load at the model.
  cue(17,"blind-review",142,472);
  line("M25 425 H16 V462 H25",teal);
  highlight(27,451,179);
  left(32,467,"Independent review",17,teal,680);
  left(32,490,"Supported claims / all claims",15,ink);
  left(32,513,"Blind · held-out collections",15,slate);

  cue(18,"evidence-test",358,476);
  line("M246 418 V429 Q246 440 256 440 H265 V517",teal);
  highlight(275,439,111);
  left(279,454,"Remove line",16,ink,650);
  left(279,474,"Expect abstention",15,teal);
  left(279,499,"Restore line",16,ink,650);
  left(279,519,"Count false refusals",15,teal);

  cue(19,"latency-trace",878,461, [[1108,469]]);
  label(1130,508,"Log errors + timeouts",16,red,620);
  highlight(786,433,187);
  label(878,449,"Trace slow requests",17,blue,670);
  label(878,471,"Separate wait, search, generation",15,slate);
  line("M803 426 V432 H952 V426",blue);

  cue(20,"capacity-check",620,488, [[878,489]]);
  highlight(490,487,261);
  label(620,503,"12/s × 2 s = 24 of 32 slots · 75%",16,blue,680);
  label(620,524,"Model wait → add slots",15,ink,600);
  label(878,503,"Read lag → try a replica",16,teal,680);
  label(878,524,"Target met with room → stop",15,ink,600);
  return groups;
}
