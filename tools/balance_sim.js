// バランス確認用のシミュレーター（ゲーム本体には含まれない開発用の道具）
// 本物の js/*.js をブラウザで動かし、時間を早送りしながら「プレイヤー役のボット」に守らせて、結果を集計する。
//   node tools/balance_sim.js [ステージ番号,...] [回数]
//   例：node tools/balance_sim.js 5,6,7 20
// 必要なもの：playwright（chromium）。data.js の rules.v2.wallHold を on/off にした両方で比べる。
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const stages = (process.argv[2] || "5,6,7").split(",").map(Number);
const RUNS = Number(process.argv[3] || 12);
const MODES = (process.env.MODES || "hold,slow").split(",");
const POLICIES = (process.env.POLICIES || "watch,wall,wallOnly").split(",");
const PLAYERS = { // react：予兆が見えてから動くまでの秒数 / miss：見落とす割合 / gap：操作の間隔（秒）
  good: { react: 1.2, miss: 0.1, gap: 0.8 },
  busy: { react: 2.0, miss: 0.3, gap: 1.5 }
};

function serve(mode) {
  return http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]).replace(/^\/$/, "/index.html"));
    if (!p.startsWith(ROOT) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
    let body = fs.readFileSync(p);
    if (p.endsWith(path.join("js", "data.js")) && mode === "slow") body = Buffer.from(body.toString().replace("wallHold: true", "wallHold: false"));
    const type = p.endsWith(".js") ? "text/javascript" : p.endsWith(".html") ? "text/html" : p.endsWith(".css") ? "text/css" : "application/octet-stream";
    res.writeHead(200, { "content-type": type + "; charset=utf-8" }); res.end(body);
  }).listen(0);
}

// ページの中で動くボット
function runInPage({ idx, policy, player, seed }) {
  let x = seed >>> 0; Math.random = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
  const G = window.LL_DEBUG, D = window.LL_DATA, R = D.rules;
  G.newStage(idx, { noBrief: true });
  const close = () => { const b = document.querySelector("#modal:not([hidden]) button.ok"); if (b) b.click(); };
  close();
  const S = () => G.S, st = S().st, path = st.path, first = path[0];
  const has = (n, a) => (S().placed[n] || []).includes(a);
  const av = a => S().avail.has(a);
  const cool = a => ((S().cool || {})[a] || 0) > S().t;
  const timerOn = (k, n) => ((S().timers[k] || {})[n] || 0) > S().t;
  let nextAct = 0;
  const seen = {}, decided = {}, enemySeen = {};
  const stat = { budget: 0, n: 0, wallSec: 0, minBudget: 99, splitCost: 0, watchUsed: 0 };
  const put = (a, n) => {
    const s = S(), A = D.actions.find(v => v.id === a);
    if (s.t < nextAct || cool(a) || s.budget < A.cost) return false;
    if (n && has(n, a)) return true;
    const b0 = s.budget;
    G.clickAction(a); if (n) G.clickNode(n);
    if (s.budget < b0) { nextAct = s.t + player.gap; if (a === "split") stat.splitCost += A.cost; if (a === "watch") stat.watchUsed++; return true; }
    s.sel = null; return false;
  };
  const remove = (n, a) => { const s = S(); if (!has(n, a)) return; s.placed[n] = s.placed[n].filter(v => v !== a); };
  const warnSec = () => st.warn + 0;
  const willEnter = sp => { // 何もしなければ中に入り込む予兆か
    const k = D.enemies[sp.enemy].kind;
    if (k === "insider") return true;
    if (k === "bait") return !(av("train") && timerOn("train", first));
    if (k === "key") return !(has(sp.at, "door") || has(sp.at, "mfa"));
    if (k === "crack") return S().cracks.has(sp.at) && !has(sp.at, "door") && !timerOn("patch", sp.at);
    return false;
  };
  const useWall = () => policy !== "watch" && av("split");
  let guard = 0;
  while (!S().over && guard++ < 20000) {
    const s = S(); if (s.st !== st) break;
    close();
    // 予兆への対応
    s.spawns.forEach((sp, k) => {
      if (s.done.has(k) || sp.time - s.t > warnSec()) return;
      seen[k] = seen[k] ?? s.t;
      if (s.t - seen[k] < player.react) return;
      if (decided[k] === undefined) decided[k] = Math.random() < player.miss ? "miss" : "act";
      if (decided[k] === "miss") return;
      const kind = D.enemies[sp.enemy].kind;
      if (kind === "key") { if (!has(sp.at, "door") && !has(sp.at, "mfa")) put(av("mfa") && !cool("mfa") ? "mfa" : "door", sp.at); }
      else if (kind === "bait") { if (av("train") && !timerOn("train", first)) put("train", first); }
      else if (kind === "crack" || kind === "ransom") { if (s.cracks.has(sp.at) && !timerOn("patch", sp.at)) { if (!(av("patch") && put("patch", sp.at))) put("door", sp.at); } }
      else if (kind === "open") { if (av("patrol")) put("patrol", "shared"); }
      else if (kind === "lost") { if (av("carry") && !s.globals.has("carry")) put("carry"); else if (av("encrypt") && !s.globals.has("carry")) put("encrypt", path.at(-1)); }
      if (kind === "insider" || (useWall() && willEnter(sp))) {
        const walled = useWall() && (has(first, "split") || put("split", first));
        if (!walled && kind === "insider") put("watch", first); // 壁を置けないときは見張り
      }
    });
    // なりすましの電話
    s.reqs.forEach(q => {
      const k = "q" + q.id; seen[k] = seen[k] ?? s.t;
      if (s.t - seen[k] < player.react) return;
      if (decided[k] === undefined) decided[k] = Math.random() < player.miss ? "miss" : "act";
      if (decided[k] === "act" && s.t >= nextAct) { G.answer(q.id, true); nextAct = s.t + player.gap; }
    });
    if (s.aiLive && av("airule") && !s.globals.has("airule")) put("airule");
    // 入り込んだ敵：見張りで追い出す（wallOnly は壁に止まった敵は放っておく）
    s.enemies.filter(en => !en.ransom).forEach(en => {
      enemySeen[en.uid] = enemySeen[en.uid] ?? s.t;
      if (s.t - enemySeen[en.uid] < player.react) return;
      const held = en.p <= 0.45 && has(path[en.i], "split") && R.v2.wallHold;
      if (held && policy === "wallOnly") return;
      if (held) { // 壁で止まっている敵：もう少し集まりそうなら待ってから、見張りでまとめて追い出す
        const nHeld = s.enemies.filter(e => !e.ransom && e.i === en.i && e.p <= 0.45).length;
        const soon = s.spawns.some((sp, k) => !s.done.has(k) && sp.time - s.t < 4 && willEnter(sp));
        if (nHeld < 2 && soon) return;
      }
      const ahead = held ? path[en.i] : path[Math.min(en.i + (en.p > 0.2 ? 1 : 0), path.length - 1)];
      put("watch", ahead);
    });
    // 敵がいなくなった場所の守りは外して、維持費を節約する（door/mfa は止めると外れる）
    const pend = s.spawns.filter((sp, k) => !s.done.has(k) && sp.time - s.t < warnSec() + 2);
    if (policy !== "wallOnly" && has(first, "split") && !s.enemies.some(en => !en.ransom) && !pend.some(willEnter)) remove(first, "split");
    ["watch"].forEach(a => path.forEach(n => { if (has(n, a) && !s.enemies.some(en => !en.ransom) && !pend.some(sp => D.enemies[sp.enemy].kind === "insider")) remove(n, a); }));
    // 必殺技：覚醒したらすぐ使う
    Object.keys(s.skill).forEach(src => {
      const need = s.ultUsed[src] ? (R.ultRecharge || R.skillToAwaken) : R.skillToAwaken;
      if (s.skill[src] >= need && !((s.ultLock[src] || 0) > s.t)) G.useUlt(src);
    });
    const walled = s.enemies.filter(en => !en.ransom && en.p < 0.5 && has(path[en.i], "split")).map(en => [en.uid, en.key]);
    const nLog = s.log.length;
    if (window.SIM_TRACE) s.enemies.forEach(en => { const k = en.uid + ":" + en.i + ":" + (en.p >= 0.45 ? "h" : "a"); if (!stat.tr) stat.tr = new Set(); if (!stat.tr.has(k)) { stat.tr.add(k); console.log(`t=${s.t.toFixed(1)} ${en.key}#${en.uid} room=${path[en.i]} p=${en.p.toFixed(2)} budget=${s.budget} placed=${JSON.stringify(s.placed)} held=${!!en.held}`); } });
    G.tick(0.1);
    walled.forEach(([uid, key]) => { if (!s.enemies.some(en => en.uid === uid) && s.log.slice(nLog).some(l => l.type === "leak" && l.key === key && l.text.includes("金庫"))) stat.passWall = (stat.passWall || 0) + 1; });
    walled.forEach(([uid]) => (stat.walled = stat.walled || new Set()).add(uid));
    stat.budget += s.budget; stat.n++; stat.minBudget = Math.min(stat.minBudget, s.budget);
    if (has(first, "split") || has("shared", "split")) stat.wallSec += 0.1;
  }
  const s = S();
  const blocks = s.log.filter(l => l.type === "block");
  const how = {}; blocks.forEach(l => { const h = (l.text || "").includes("壁にはばまれて") ? "split" : (l.text || "").includes("見張り") ? "watch" : "other"; how[h] = (how[h] || 0) + 1; });
  return { win: !!(s.over && s.info > 0 && s.work > 0) || s.t >= st.time - 0.2, info: Math.round(s.info), work: Math.round(s.work), t: Math.round(s.t),
    avgBudget: +(stat.budget / stat.n).toFixed(2), minBudget: stat.minBudget, fees: s.feePaid, dropped: s.dropped, leaks: s.log.filter(l => l.type === "leak").length,
    wallSec: Math.round(stat.wallSec), splitCost: stat.splitCost, watchUsed: stat.watchUsed, holdBlocks: how.split || 0, zt: !!s.ultUsed.split,
    walled: stat.walled ? stat.walled.size : 0, wallDrop: stat.wallDrop || 0, released: stat.releasedByDrop || 0, passWall: stat.passWall || 0,
    leakBy: s.log.filter(l => l.type === "leak").map(l => l.key + (l.text.includes("金庫") ? "@vault" : "")).join(" ") };
}

(async () => {
  const browser = await chromium.launch();
  const out = [];
  for (const mode of MODES) {
    const srv = serve(mode); const port = srv.address().port;
    for (const idx of stages) for (const policy of POLICIES) for (const [pname, player] of Object.entries(PLAYERS)) {
      if (mode === "slow" && policy === "wallOnly") continue;
      const rows = [];
      for (let r = 0; r < RUNS; r++) {
        const ctx = await browser.newContext(); const page = await ctx.newPage();
        await page.addInitScript(t => { window.requestAnimationFrame = () => 0; window.SIM_TRACE = t; }, !!process.env.TRACE);
        if (process.env.TRACE) page.on("console", m => console.log("   ", m.text()));
        await page.goto(`http://localhost:${port}/index.html`);
        await page.waitForFunction(() => window.LL_DEBUG);
        rows.push(await page.evaluate(runInPage, { idx, policy, player, seed: 1000 + r * 7919 }));
        await ctx.close();
      }
      const avg = k => +(rows.reduce((n, x) => n + Number(x[k]), 0) / rows.length).toFixed(1);
      const line = { mode, stage: idx, policy, player: pname, win: rows.filter(x => x.win).length + "/" + rows.length,
        info: avg("info"), work: avg("work"), avgBudget: avg("avgBudget"), minBudget: avg("minBudget"), fees: avg("fees"), dropped: avg("dropped"),
        leaks: avg("leaks"), wallSec: avg("wallSec"), splitCost: avg("splitCost"), watch: avg("watchUsed"), hold: avg("holdBlocks"), zt: rows.filter(x => x.zt).length,
        walled: avg("walled"), wallDrop: avg("wallDrop"), released: avg("released"), passWall: avg("passWall"), leakBy: Object.entries(rows.flatMap(x => x.leakBy.split(" ").filter(Boolean)).reduce((m, k) => (m[k] = (m[k] || 0) + 1, m), {})).map(([k, v]) => k + ":" + (v / rows.length).toFixed(1)).join(",") };
      out.push(line); console.log(JSON.stringify(line));
    }
    srv.close();
  }
  await browser.close();
})();
