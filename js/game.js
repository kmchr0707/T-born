// LEAK/LOCK ゲーム本体（リアルタイム版プロトタイプ）
// 中身のデータは js/data.js にあります。
{
const D = window.LL_DATA;
const R = D.rules;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ACT = Object.fromEntries(D.actions.map(a => [a.id, a]));
const ULT_OF = Object.fromEntries(D.actions.filter(a => a.ult).map(a => [a.id, a.ult]));
ULT_OF.verify = "deepfake"; // 「確かめる」は依頼に答えるときの特別な守り
const MONO = "JetBrains Mono,monospace";

let S = null;
let uid = 0;
let carryLeak = 0;
let last = 0;

// 設定と進み具合（このブラウザに保存）
const store = {
  get(k, d) { try { const v = localStorage.getItem("leaklock." + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("leaklock." + k, JSON.stringify(v)); } catch (e) {} }
};
const CFG = Object.assign({ speed: 1, diff: "normal", tutorial: "auto", scan: true }, store.get("settings", {}));
const DIFF = { easy: { warn: 12, edge: 1.4, name: "やさしい" }, normal: { warn: R.warnSec, edge: 1, name: "ふつう" }, hard: { warn: 5, edge: 0.75, name: "むずかしい" } };
const book = new Set(store.get("book", []));
const cleared = new Set(store.get("cleared", []));
// ステージの危険度（rules.levels）。ステージが進むほど敵が速く、予兆が遅く、トラブルの間隔が短くなる
const levelOf = st => (R.levels && R.levels[(st.level || 1) - 1]) || { edge: 1, warn: 0, gap: R.escalate.gap, minGap: R.escalate.minGap };
const LV = () => levelOf(S.st);
const warnSec = () => Math.max(3, DIFF[CFG.diff].warn + LV().warn);
const edgeSec = () => R.edgeSec * DIFF[CFG.diff].edge * LV().edge;
const reduceMotion = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
// 文字を少しずつ出す（もう一度押すと全部表示）
function typeText(el, text) {
  clearInterval(typeText.tm); typeText.tm = 0; typeText.el = el; typeText.full = text;
  if (reduceMotion()) { el.textContent = text; return; }
  let i = 0; el.textContent = "";
  typeText.tm = setInterval(() => { i += 2; el.textContent = text.slice(0, i); if (i >= text.length) { clearInterval(typeText.tm); typeText.tm = 0; } }, 22);
}
function typeSkip() { if (!typeText.tm) return false; clearInterval(typeText.tm); typeText.tm = 0; typeText.el.textContent = typeText.full; return true; }
// 下からふわっと出す
function pop(el, delay) {
  if (!el || !el.animate || reduceMotion()) return;
  el.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 320, delay: delay || 0, easing: "ease-out", fill: "backwards" });
}
document.body.classList.toggle("scan", CFG.scan);

// 決まった敵に、時間とともに間隔が短くなるランダムなトラブルを足した予定表を作る
function buildSchedule(st) {
  const list = st.spawns.map(s => ({ ...s }));
  const E = R.escalate, L = levelOf(st);
  if (!st.tutorial && E && st.spawns.length) {
    let t = L.start || E.start, gap = L.gap;
    while (t < st.time - 6) {
      const pick = st.spawns[Math.floor(Math.random() * st.spawns.length)];
      list.push({ ...pick, time: Math.round(t), extra: true });
      gap = Math.max(L.minGap, gap * E.shrink);
      t += gap;
    }
  }
  return list.sort((a, b) => a.time - b.time);
}

function newStage(idx) {
  brief = null;
  const st = D.stages[idx];
  S = {
    idx, st, t: 0, info: R.info, work: R.work, budget: R.budgetStart, bAcc: 0,
    spawns: buildSchedule(st),
    placed: {}, globals: new Set(), timers: { patch: {}, train: {}, test: 0 },
    cracks: new Set(), enemies: [], frozen: new Set(), active: {}, skill: {},
    log: [], leaked: 0, done: new Set(), reqs: [], over: false, sel: null,
    bossHp: st.boss ? D.enemies[st.boss].hp : 0, aiAcc: 0, aiBlocked: false,
    avail: unlockedUpTo(idx), tut: st.tutorial ? 0 : -1, userPause: false, mapNote: "", nextCrack: st.crackEvery || 0, dirty: true
  };
  st.nodes.forEach(n => (S.placed[n.id] = []));
  if (st.crackEvery) addCracks();
  if (carryLeak > 0 && idx > 1) addLog("info", `前のステージで漏れた情報（${carryLeak}）が、この町のどこかで悪用されようとしている。漏洩は一度で終わらない。`);
  addLog("info", st.intro + `　${st.time}秒間、守り切れば勝利。`);
  closeModal();
  $("title").hidden = true; $("game").hidden = false;
  showTut();
  drawMap(); renderSide();
  if (!st.tutorial) stageBriefing(idx);
}

// そのステージまでに解放された守り（ステージの unlock を前から順に足していく）
function unlockedUpTo(idx) {
  const set = new Set();
  D.stages.slice(0, idx + 1).forEach(st => (st.unlock || []).forEach(a => set.add(a)));
  return set;
}
const avail = () => D.actions.filter(a => S.avail.has(a.id));

// ステージの前の説明：1枚ずつ、クリック・Enter・タップで進む
let brief = null;
function stageBriefing(idx) {
  const st = D.stages[idx];
  const prevEnemies = new Set();
  D.stages.slice(0, idx).forEach(s => { s.spawns.forEach(sp => prevEnemies.add(sp.enemy)); if (s.boss) prevEnemies.add(s.boss); });
  const foes = [...new Set(st.spawns.map(sp => sp.enemy).concat(st.boss ? [st.boss] : []))].filter(k => !prevEnemies.has(k));
  const acts = (st.unlock || []).map(id => ACT[id]).filter(Boolean);
  const counters = id => Object.entries(D.enemies).filter(([, e]) => e.block && e.block[id]).map(([, e]) => e.name);
  const lvN = st.level || 1, lvMax = (R.levels || []).length || 5;
  const pages = [
    `<h3>${esc(st.name)}</h3><p>${esc(st.intro)}</p><p>${st.time}秒間、守り切れば勝利。</p>
     <p>危険度 <b class="term">${"★".repeat(lvN)}${"☆".repeat(Math.max(0, lvMax - lvN))}</b><br><small>${esc(levelOf(st).note || "")}</small></p>`
  ];
  foes.forEach(k => { const e = D.enemies[k]; pages.push(`<h4>新しく現れる敵</h4><h3>${esc(e.name)}</h3><p>${esc(e.method)}</p>`); });
  acts.forEach(a => { const c = counters(a.id); pages.push(`<h4>新しく使える守り</h4><h3>${esc(a.name)}</h3><p>${esc(a.desc)}</p>${c.length ? `<p class="term">よく効く相手：${esc(c.join("、"))}</p>` : ""}`); });
  if (st.briefing) pages.push(`<h4>先輩アオイのヒント</h4><p>${esc(st.briefing)}</p>`);
  brief = { pages, i: 0 };
  showBrief();
}
function showBrief() {
  const n = brief.pages.length, last = brief.i === n - 1;
  const back = brief.i > 0 ? `<button id="bBack">もどる</button>` : "";
  const row = last && brief.lastRow ? `<div class="row">${back}${brief.lastRow}</div>`
    : `<div class="row">${back}<button class="ok" id="bGo">${last ? "はじめる" : "次へ"}</button>
    <small style="align-self:center;opacity:.7">${brief.i + 1} / ${n}　クリック・Enter・タップで進む</small></div>`;
  modal(`<div id="bPage">${brief.pages[brief.i]}</div>${row}`);
  $("bPage").querySelectorAll("h3,h4,p,li,.town").forEach((el, k) => pop(el, Math.min(k, 8) * 90));
  const ok = $("mbox").querySelector(".row button.ok"); if (ok) ok.focus();
  if (last && brief.bind) { brief.bind(); return; }
  $("bGo").onclick = ev => { ev.stopPropagation(); briefNext(); };
  if ($("bBack")) $("bBack").onclick = ev => { ev.stopPropagation(); brief.i--; showBrief(); };
}
function briefNext() {
  if (!brief) return;
  if (brief.i < brief.pages.length - 1) { brief.i++; showBrief(); }
  else if (brief.lastRow) { const b = $("mbox").querySelector(".row button.ok"); if (b) b.click(); }
  else { brief = null; closeModal(); }
}
$("mbox").addEventListener("click", ev => { if (brief && !ev.target.closest("button")) briefNext(); });

const node = id => S.st.nodes.find(n => n.id === id);
const has = (nid, a) => (S.placed[nid] || []).includes(a);
const anyPlaced = a => Object.values(S.placed).some(l => l.includes(a));
const on = k => (S.active[k] || 0) > S.t;
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
// en: どの敵（uid）の出来事か。入り込んだ敵をあとで追い出したとき、振り返りで1行にまとめるのに使う
function addLog(type, text, term, en, extra) { S.log.push({ type, text, term, en, t: S.t, ...extra }); S.dirty = true; }

function addCracks() {
  if (on("zeroday") || on("blackbox")) return;
  S.st.nodes.filter(n => n.id === "web").forEach(n => { if (!((S.timers.patch[n.id] || 0) > S.t)) S.cracks.add(n.id); });
  S.mapDirty = true;
}

function blocked(enemyKey, how, viaAction, quiet, en) {
  const e = D.enemies[enemyKey];
  const GEN = { watch: `見張りが、潜んでいた${e.name}を見つけて追い出した。`, soc: "監視センターが、ネットワーク中の敵を見つけて追い出した。",
    encrypt: "金庫の中身が隠されていて、持ち出された情報は読めなかった。", deepfake: "ディープフェイク検知が、偽の声と映像を見破った。" };
  const text = (e.block && e.block[how]) || GEN[how] || "守りが敵を止めた。";
  const term = (ACT[how] && ACT[how].term) || (D.ultimates[how] && D.ultimates[how].name) || (how === "verify" ? "本人確認" : "");
  const head = how === "airule" ? `${e.name}の「社外のAIへの流出」を止めた。` : `${e.name}を止めた。`;
  if (!quiet) addLog("block", head + text, term, en, { key: enemyKey, how });
  const a = viaAction || how;
  if (ULT_OF[a]) {
    S.skill[a] = (S.skill[a] || 0) + 1;
    if (S.skill[a] === R.skillToAwaken) addLog("info", `理解ゲージがたまった！「${ACT[a] ? ACT[a].name : "確かめる"}」が必殺技「${D.ultimates[ULT_OF[a]].name}」に覚醒した。`);
  }
  const tw = curTut();
  if (tw && tw.wait === "block") { S.tut++; showTut(); }
}
function leak(amount, enemyKey, extra) {
  const e = D.enemies[enemyKey];
  const n = Math.round(amount);
  S.info = Math.max(0, S.info - n);
  S.leaked += n;
  addLog("leak", `${e.name}：${extra || e.win}（情報 -${n}）`, e.term, undefined, { key: enemyKey, n });
  flash();
}
function flash() { const b = $("board"); b.classList.remove("hit"); void b.offsetWidth; b.classList.add("hit"); }
const vaultRate = () => (on("encrypt") ? 0 : (S.st.nodes.some(n => n.kind === "vault" && has(n.id, "encrypt")) ? D.damage.encryptRate : 1));

function entryCheck(sp, kind) {
  const at = sp.at;
  if (on("firewall")) return ["firewall"];
  if (kind === "key" && on("mfa")) return ["mfa"];
  if (has(at, "door")) return ["door", "door"];
  if (kind === "key" && has(at, "mfa")) return ["mfa", "mfa"];
  if ((kind === "crack" || kind === "ransom") && !S.cracks.has(at)) return ["patch", "patch"];
  return null;
}

function spawn(sp) {
  const key = sp.enemy, e = D.enemies[key], first = S.st.path[0];
  const mk = hidden => { S.enemies.push({ uid: ++uid, key, i: 0, p: 0, hidden }); S.mapDirty = true; return uid; };
  const enter = (hidden, text) => { const u = mk(hidden); addLog("enter", `${e.name}：${text || e.win}`, e.term, u, { key }); };
  switch (e.kind) {
    case "bait":
      if (on("firewall")) return blocked(key, "firewall");
      if ((S.timers.train[first] || 0) > S.t) return blocked(key, "train");
      return enter(true);
    case "key": case "crack": {
      const b = entryCheck(sp, e.kind);
      if (b) return blocked(key, b[0], b[1]);
      return enter(e.kind === "key");
    }
    case "ransom": {
      const b = entryCheck(sp, e.kind);
      if (b) return blocked(key, b[0], b[1]);
      if (S.globals.has("backup")) return blocked(key, "backup");
      S.frozen.add(first);
      S.enemies.push({ uid: ++uid, key, i: 0, p: 0, hidden: false, ransom: true });
      S.mapDirty = true; addLog("enter", `${e.name}：${e.win}`, e.term, undefined, { key, frozen: true }); flash(); return;
    }
    case "insider":
      if (has(first, "watch")) { mk(true); return; }
      return enter(true, "誰かが中で怪しい動きをしている気配がする。");
    case "open":
      if (has("shared", "patrol")) return blocked(key, "patrol");
      return leak(D.damage.open, key);
    case "lost":
      if (S.globals.has("carry")) return blocked(key, "carry");
      if (vaultRate() < 1) { const r = vaultRate(); blocked(key, "encrypt", "encrypt", r > 0); if (r > 0) leak(D.damage.lost * r, key, "端末の中身は隠されていたが、少しだけ情報が読まれた。"); return; }
      return leak(D.damage.lost, key);
    case "spoof":
      if (on("deepfake")) { blocked(key, "deepfake", "deepfake"); bossHit(); return; }
      if (S.st.boss && S.bossHp === 0) { blocked(key, "verify", "none"); return; }
      S.reqs.push({ id: ++uid, sp, until: S.t + R.replySec }); S.dirty = true; return;
  }
}

// 敵の今いる場所（半分以上進んだら次の場所）
const where = en => S.st.path[en.p < 0.5 ? en.i : Math.min(en.i + 1, S.st.path.length - 1)];

function tick(dt) {
  const st = S.st;
  S.t += dt;
  S.spawns.forEach((sp, k) => { if (!S.done.has(k) && S.t >= sp.time) { S.done.add(k); spawn(sp); } });
  const end = st.path.length - 1;
  S.enemies.forEach(en => {
    if (en.ransom || en.i >= end) return;
    const slow = has(st.path[en.i], "split") || on("zerotrust");
    en.p += dt / edgeSec() * (slow ? 0.5 : 1);
    if (en.p >= 1) { en.i++; en.p = 0; }
  });
  S.enemies = S.enemies.filter(en => {
    const n = where(en);
    if (!en.ransom && has(n, "watch")) { blocked(en.key, "watch", undefined, false, en.uid); S.mapDirty = true; return false; }
    return true;
  });
  S.enemies = S.enemies.filter(en => {
    if (en.i < end) return true;
    const n = node(st.path[end]), r = vaultRate();
    if (r === 0) blocked(en.key, "encrypt", "encrypt");
    else { if (r < 1) blocked(en.key, "encrypt", "encrypt", true); leak(D.damage.vault * r, en.key, `金庫の「${n.name}」を持ち出した。` + (r < 1 ? "中身は隠されていたので被害は小さかった。" : "")); }
    S.mapDirty = true; return false;
  });
  if (S.frozen.size) {
    if (S.globals.has("backup")) {
      S.enemies.filter(en => en.ransom).forEach(en => blocked(en.key, "backup"));
      S.enemies = S.enemies.filter(en => !en.ransom); S.frozen.clear(); S.mapDirty = true;
    } else S.work -= D.damage.freeze / 10 * dt * S.frozen.size;
  }
  if (st.boss) {
    if (S.globals.has("airule")) { if (!S.aiBlocked) { S.aiBlocked = true; blocked(st.boss, "airule"); } }
    else { S.aiAcc += dt; if (S.aiAcc >= 10) { S.aiAcc -= 10; leak(D.damage.aiDrip, st.boss, "社員が便利な社外のAIに会議資料を貼り付け、町の情報が流れ出した。"); } }
  }
  let up = 0;
  Object.values(S.placed).forEach(l => l.forEach(a => { if (!(a === "door" && on("firewall"))) up += ACT[a].upkeep || 0; }));
  S.globals.forEach(a => (up += ACT[a].upkeep || 0));
  S.work = Math.min(R.work, S.work + (R.workRegen - up) / 10 * dt);
  S.bAcc += dt;
  if (S.bAcc >= R.budgetEvery) { S.bAcc -= R.budgetEvery; if (S.budget < R.budgetMax) { S.budget++; S.dirty = true; } }
  if (st.crackEvery && S.t >= S.nextCrack) { S.nextCrack += st.crackEvery; addCracks(); }
  S.reqs.filter(q => S.t >= q.until).forEach(q => answer(q.id, false, true));
  for (const k in S.active) if (S.active[k] <= S.t) { delete S.active[k]; S.dirty = true; }
  if (S.info <= 0 || S.work <= 0) return gameOver();
  if (S.t >= st.time && !S.reqs.length && !curTut()) return finish();
}

function answer(id, verify, timeout) {
  const q = S.reqs.find(r => r.id === id);
  if (!q) return;
  S.reqs = S.reqs.filter(r => r.id !== id);
  const boss = !!S.st.boss;
  if (verify) {
    S.work -= 2; blocked(q.sp.enemy, "verify");
    if (boss) bossHit();
  } else {
    leak(D.damage.spoof, q.sp.enemy, timeout
      ? (boss ? "町長そっくりの偽動画に急かされ、確かめる前に住民リストを送ってしまった。" : "急かされて返事が遅れ、確かめないまま言われるとおりに情報を送ってしまった。信頼につけ込む手口は、技術だけでは止まらない。")
      : (boss ? "町長そっくりの偽動画を信じて、住民リストを送ってしまった。" : D.enemies[q.sp.enemy].win));
  }
  S.dirty = true;
}

function bossHit() {
  if (!S.st.boss || S.bossHp === 0) return;
  S.bossHp--;
  const b = D.enemies[S.st.boss].name;
  addLog("info", S.bossHp > 0 ? `${b}の幻が弱まった（残り ${S.bossHp}）。` : `${b}の幻が消えた！町の人が「確かめる」習慣を覚え、もう偽の依頼にはだまされない。`);
}

function gameOver() {
  S.over = true;
  const why = S.info <= 0 ? "情報が守り切れず、すべて漏れてしまった。" : "守りを固めすぎて、仕事が回らなくなってしまった。安全と便利さのバランスが大事。";
  modal(`<h3>GAME OVER</h3><p>${esc(why)}　（${clock(S.t)} まで耐えた）</p><div class="town"><b>その後の町</b><br>${esc(S.st.town.big)}</div>
    <div class="row"><button class="ok" id="mR">やり直す</button><button id="mT">タイトルへ</button></div>`);
  $("mR").onclick = () => newStage(S.idx);
  $("mT").onclick = showTitle;
}

// 守りや必殺技の名前（振り返り用）
function howName(how) {
  if (ACT[how]) return `「${ACT[how].name}」`;
  if (D.ultimates[how]) return `必殺技「${D.ultimates[how].name}」`;
  return { verify: "「別の方法で確かめる」", deepfake: "必殺技「ディープフェイク検知」" }[how] || "守り";
}
// その敵に効く守り（今のステージで使えるもの）
function fixFor(key) {
  const e = D.enemies[key];
  const acts = Object.keys(e.block || {}).filter(k => ACT[k] && S.avail.has(k)).map(k => {
    const a = ACT[k], where = a.target[0] === "global" ? "" : "（" + a.target.map(t => ({ entrance: "入口", desk: "机", shared: "共有の場所", vault: "金庫", exit: "出口" }[t] || t)).join("・") + "）";
    return `「${a.name}」${where}`;
  });
  if (e.kind === "spoof" || e.kind === "boss") acts.unshift("依頼に「別の方法で確かめる」");
  if (["bait", "key", "crack", "insider"].includes(e.kind) && S.avail.has("watch") && !acts.some(t => t.includes("見張り"))) acts.push("入り込まれたら「見張りを置く」");
  return acts.join("、") || "守りを重ねる";
}

function finish() {
  S.over = true;
  const st = S.st, tier = S.leaked === 0 ? "safe" : S.leaked <= 25 ? "small" : "big";
  carryLeak = S.leaked;
  cleared.add(st.id); store.set("cleared", [...cleared]);
  // 敵ごとにまとめる：止めた回数（どの守りで）、追い出した回数、漏れた量
  const caught = new Set(S.log.filter(l => l.type === "block" && l.en).map(l => l.en));
  const by = {};
  const get = k => (by[k] = by[k] || { block: {}, caught: {}, leak: 0, leakN: 0, enter: 0, frozen: 0 });
  S.log.forEach(l => {
    if (!l.key) return;
    const g = get(l.key);
    if (l.type === "block") { if (l.en) g.caught[l.how] = (g.caught[l.how] || 0) + 1; else g.block[l.how] = (g.block[l.how] || 0) + 1; }
    if (l.type === "leak") { g.leak += l.n; g.leakN++; }
    if (l.type === "enter" && !(l.en && caught.has(l.en))) l.frozen ? g.frozen++ : g.enter++;
  });
  const keys = Object.keys(by);
  const nBlock = keys.reduce((a, k) => a + Object.values(by[k].block).reduce((x, y) => x + y, 0) + Object.values(by[k].caught).reduce((x, y) => x + y, 0), 0);
  const nLeak = keys.reduce((a, k) => a + by[k].leakN, 0);
  const line = (name, body, tag) => `<li><b>${esc(name)}</b>　${body}${tag ? `<br><span class="term">${esc(tag)}</span>` : ""}</li>`;
  const good = [], bad = [];
  keys.forEach(k => {
    const e = D.enemies[k], g = by[k];
    Object.entries(g.block).forEach(([how, n]) => good.push(line(e.name, (how === "airule" ? "社外のAIへの流出を" : "") + `${esc(howName(how))}で止めた ×${n}`, "")));
    Object.entries(g.caught).forEach(([how, n]) => good.push(line(e.name, `入り込まれたが、${esc(howName(how === "soc" ? "soc" : "watch"))}で追い出した ×${n}`, "")));
    if (g.leakN) bad.push(line(e.name, `${g.leakN}回漏れた（情報 -${g.leak}）`, "次は：" + fixFor(k)));
    if (g.frozen) bad.push(line(e.name, `部屋を凍らされ、仕事が止まった ×${g.frozen}`, "次は：" + fixFor(k)));
    if (g.enter && !g.leakN) bad.push(line(e.name, `入り込まれたまま ×${g.enter}`, "次は：" + fixFor(k)));
  });
  // 今回出てきた現実の言葉
  const terms = new Map();
  keys.forEach(k => { const e = D.enemies[k]; terms.set(e.term, `${e.name}の手口。${e.method}`); });
  S.log.filter(l => l.type === "block" && ACT[l.how] && ACT[l.how].term).forEach(l => terms.set(ACT[l.how].term, `守り「${ACT[l.how].name}」のこと`));
  const next = D.stages[S.idx + 1];
  const stars = tier === "safe" ? "★★★" : tier === "small" ? "★★☆" : "★☆☆";
  const pages = [
    `<h3>${esc(st.name)} CLEAR</h3><p>${st.time}秒を守り切った！　評価 <b class="term">${stars}</b></p>
     <ul><li>止めた・追い出した：<b>${nBlock}</b>回</li><li>漏れた：<b>${nLeak}</b>回（情報 -${S.leaked}）</li><li>残りの業務ゲージ：<b>${Math.max(0, Math.round(S.work))}</b></li></ul>`,
    `<h4>その後の町</h4><div class="town"><b>${esc(st.place)}</b><br>${esc(st.town[tier])}</div>`,
    `<h4>うまく守れたこと</h4><ul>${good.join("") || "<li>今回は止められた敵がいなかった。</li>"}</ul>`,
    `<h4>漏れたこと・次に試すこと</h4><ul>${bad.join("") || "<li>漏れはなし。完ぺきな守りだった！</li>"}</ul>`,
    `<h4>現実ではこう呼ばれている</h4><ul>${[...terms].map(([t, d]) => line(t, esc(d), "")).join("")}</ul>
     ${book.size ? `<p>図鑑に登録した必殺技：${[...book].map(u => esc(D.ultimates[u].name)).join("、")}</p>` : ""}`
  ];
  brief = {
    pages, i: 0,
    lastRow: `${next ? `<button class="ok" id="mN">次へ：${esc(next.name)}</button>` : `<button class="ok" id="mN">最初から遊ぶ</button>`}<button id="mR">もう一度</button><button id="mT">タイトルへ</button>`,
    bind() {
      $("mN").onclick = () => newStage(next ? S.idx + 1 : 0);
      $("mR").onclick = () => newStage(S.idx);
      $("mT").onclick = showTitle;
    }
  };
  showBrief();
  $("tut").hidden = true;
}

function clickNode(id) {
  if (S.over) return;
  const n = node(id), a = S.sel && ACT[S.sel], tw = curTut();
  if (!a) {
    const l = S.placed[id];
    if (l.length && !(tw && tw.only)) { const r = l.pop(); S.mapNote = `「${ACT[r].name}」を外した。`; S.mapDirty = S.dirty = true; }
    return;
  }
  if (!a.target.includes(n.kind)) { S.mapNote = `「${a.name}」は${n.name}には置けない。`; S.dirty = true; return; }
  if (S.budget < a.cost) { S.mapNote = "予算が足りない。少し待つと予算がたまる。"; S.dirty = true; return; }
  if (a.once !== undefined) {
    S.budget -= a.cost; S.work -= a.once;
    if (a.id === "patch") { S.cracks.delete(id); S.timers.patch[id] = S.t + a.duration; S.mapNote = `${n.name}のひびをふさいだ。`; }
    if (a.id === "train") { S.timers.train[id] = S.t + a.duration; S.mapNote = `${n.name}で練習をした。${a.duration}秒の間だまされにくい。`; }
  } else {
    if (has(id, a.id)) { S.mapNote = "もう置いてある。"; S.dirty = true; return; }
    S.budget -= a.cost; S.placed[id].push(a.id); S.mapNote = `${n.name}に「${a.name}」を置いた。`;
  }
  if (tw && tw.wait === "place:" + a.id) S.tut++;
  S.sel = null; S.mapDirty = S.dirty = true; showTut();
}
function clickAction(id) {
  if (S.over || !S.avail.has(id)) return;
  const a = ACT[id];
  if (a.target[0] === "global") {
    if (a.once !== undefined) {
      if (S.budget < a.cost) { S.mapNote = "予算が足りない。"; S.dirty = true; return; }
      S.budget -= a.cost; S.work -= a.once; S.timers.test = S.t + a.duration; S.mapNote = "外から試して、この先の敵の動きがわかった。";
    } else if (S.globals.has(id)) { S.globals.delete(id); S.mapNote = `「${a.name}」をやめた。`; }
    else { if (S.budget < a.cost) { S.mapNote = "予算が足りない。"; S.dirty = true; return; } S.budget -= a.cost; S.globals.add(id); S.mapNote = `「${a.name}」を始めた。`; }
    S.sel = null; S.dirty = true; return;
  }
  S.sel = S.sel === id ? null : id;
  S.mapNote = S.sel ? `「${a.name}」：${a.desc} 置く場所をタップ。` : "";
  S.mapDirty = S.dirty = true;
}
function useUlt(src) {
  const u = ULT_OF[src], U = D.ultimates[u];
  S.skill[src] = 0; book.add(u); store.set("book", [...book]);
  if (U.sec) S.active[u] = S.t + U.sec;
  if (u === "zeroday" || u === "blackbox") S.cracks.clear();
  if (u === "soc") { S.enemies.filter(en => !en.ransom).forEach(en => blocked(en.key, "soc", "soc", false, en.uid)); S.enemies = S.enemies.filter(en => en.ransom); }
  if (u === "restore") { S.enemies.filter(en => en.ransom).forEach(en => blocked(en.key, "backup", "restore")); S.enemies = S.enemies.filter(en => !en.ransom); S.frozen.clear(); }
  if (u === "deepfake") S.reqs.slice().forEach(q => answer(q.id, true));
  addLog("info", `必殺技「${U.name}」発動！${U.desc}`, U.name);
  S.mapDirty = S.dirty = true;
  const c = $("cutin"); c.querySelector("b").textContent = U.name; c.querySelector("p").textContent = U.real;
  c.hidden = false; c.classList.remove("go"); void c.offsetWidth; c.classList.add("go");
  clearTimeout(useUlt.tm); useUlt.tm = setTimeout(() => (c.hidden = true), 2600);
}

function curTut() { return S && S.tut >= 0 && S.tut < D.tutorial.length ? D.tutorial[S.tut] : null; }
function showTut() {
  const t = curTut(), box = $("tut");
  document.querySelectorAll(".focus").forEach(el => el.classList.remove("focus"));
  S.dirty = true;
  if (!t) { box.hidden = true; return; }
  box.hidden = false; typeText($("tutText"), t.text);
  pop(box.querySelector(".tutbox"), 0);
  $("tutNext").hidden = t.wait !== "next";
  $("tutNext").textContent = S.tut === D.tutorial.length - 1 ? "はじめる" : "次へ";
  if (t.focus && $(t.focus)) $(t.focus).classList.add("focus");
}
function tutAdvance() {
  if (typeSkip()) return;
  const t = curTut();
  if (t && t.wait === "next") { S.tut++; showTut(); }
}
$("tutNext").onclick = ev => { ev.stopPropagation(); tutAdvance(); };
$("tut").addEventListener("click", ev => { if (!ev.target.closest("button")) tutAdvance(); });
const paused = () => { const t = curTut(); return S.over || S.userPause || !$("modal").hidden || (t && t.wait !== "block"); };

function modal(html) { $("mbox").innerHTML = html; $("modal").hidden = false; const b = $("mbox").querySelector("button"); if (b) b.focus(); }
function closeModal() { $("modal").hidden = true; }

function upcoming() {
  const reveal = (S.timers.test || 0) > S.t || on("blackbox");
  const win = reveal ? 20 : warnSec();
  S.tags = S.tags || {}; S.tagN = S.tagN || 0;
  const list = [];
  S.spawns.forEach((s, k) => {
    if (S.done.has(k) || s.time - S.t > win) return;
    if (!S.tags[k]) S.tags[k] = String.fromCharCode(65 + (S.tagN++ % 26));
    list.push({ s, k, tag: S.tags[k] });
  });
  list.sort((a, b) => a.s.time - b.s.time);
  return { list, reveal, win };
}

function renderSide() {
  const st = S.st, tw = curTut();
  $("stageName").textContent = st.name;
  $("budget").textContent = `${S.budget} / ${R.budgetMax}`;
  $("reqs").innerHTML = S.reqs.map(q => `<div class="req"><small>INCOMING CALL・のこり ${Math.max(0, Math.ceil(q.until - S.t))}秒</small>
    <p>${esc(q.sp.hint)}<br><b>「至急、情報を送ってほしい。今すぐ頼む。」</b></p>
    <div class="row"><button class="warn" data-q="${q.id}" data-v="0">すぐ対応する</button><button class="ok" data-q="${q.id}" data-v="1">別の方法で確かめる</button></div></div>`).join("");
  const { list: hs, reveal, win } = upcoming();
  const MAXH = 4;
  let h = hs.slice(0, MAXH).map(x => {
    const left = Math.max(0, x.s.time - S.t), urgent = left <= 3;
    return `<li data-k="${x.k}" style="position:relative${urgent ? ";border-left-width:6px" : ""}">
      <small><b style="display:inline-block;min-width:1.6em;text-align:center;background:var(--leak);color:#1a0509;margin-right:6px">${x.tag}</b>${esc(node(x.s.at).name)}・のこり ${Math.ceil(left)}秒${reveal ? "・" + esc(D.enemies[x.s.enemy].name) : ""}</small>${esc(x.s.hint)}
      <i style="position:absolute;left:0;bottom:0;height:2px;background:var(--leak);width:${Math.max(0, Math.min(100, left / win * 100))}%"></i></li>`;
  }).join("");
  if (hs.length > MAXH) h += `<li class="calm">ほかに ${hs.length - MAXH} 件の予兆</li>`;
  if (st.boss) h += `<li><small>BOSS・${esc(D.enemies[st.boss].name)}（残り ${S.bossHp}）</small>${S.globals.has("airule") ? "AIへの出口は決まりで閉じている。" : "社員が便利な社外のAIに資料を貼り付けている。10秒ごとに情報が流れ出す。"}</li>`;
  const prev = new Set([...$("hints").querySelectorAll("li[data-k]")].map(li => li.dataset.k));
  $("hints").innerHTML = h || `<li class="calm">今のところ目立った動きはない。守りを見直すチャンス。</li>`;
  $("hints").querySelectorAll("li[data-k]").forEach(li => { if (!prev.has(li.dataset.k)) pop(li, 0); });
  const only = tw && tw.only;
  $("actions").innerHTML = avail().map(a => {
    const act = a.target[0] === "global" ? S.globals.has(a.id) : anyPlaced(a.id);
    const dis = S.over || (tw && (tw.wait === "next" || (only && !only.includes(a.id)))) || (S.budget < a.cost && !act);
    const cost = `予算${a.cost}` + (a.upkeep ? `・業務-${a.upkeep}ずつ` : a.once ? `・業務-${a.once}` : "");
    return `<button data-a="${a.id}" class="${S.sel === a.id ? "sel" : ""} ${act ? "on" : ""}" ${dis ? "disabled" : ""} title="${esc(a.desc + (a.upkeep ? `（置いている間、10秒ごとに業務ゲージ-${a.upkeep}）` : ""))}">${esc(a.name)}<small>${cost}</small></button>`;
  }).join("");
  const srcs = Object.keys(ULT_OF);
  const ready = srcs.filter(s => (S.skill[s] || 0) >= R.skillToAwaken);
  const prog = srcs.filter(s => (S.skill[s] || 0) > 0 && (S.skill[s] || 0) < R.skillToAwaken);
  let u = ready.map(s => `<button data-u="${s}">${esc(D.ultimates[ULT_OF[s]].name)}<br><small>${esc(D.ultimates[ULT_OF[s]].desc)}</small></button>`).join("")
    + prog.map(s => `<p class="meter">${esc(ACT[s] ? ACT[s].name : "確かめる")}：理解ゲージ ${S.skill[s]} / ${R.skillToAwaken}</p>`).join("");
  const act = Object.keys(S.active).filter(on).map(k => `${D.ultimates[k].name}（${S.active[k] - S.t > 500 ? "ステージ中" : "のこり" + Math.ceil(S.active[k] - S.t) + "秒"}）`);
  if (act.length) u += `<p>発動中：${esc(act.join("、"))}</p>`;
  $("ults").innerHTML = u;
  $("ultCard").hidden = !u;
  $("mapnote").textContent = S.mapNote;
  $("feed").innerHTML = S.log.filter(l => l.type !== "turnh").slice(-3).reverse().map(l => `<li class="${l.type}">${esc(l.text)}</li>`).join("");
}

function renderLive() {
  const g = (id, v) => { const el = $(id); el.querySelector("i").style.width = Math.max(0, v) + "%"; el.querySelector("em").textContent = Math.max(0, Math.round(v)); };
  g("gInfo", S.info); g("gWork", S.work);
  $("time").textContent = clock(Math.max(0, S.st.time - S.t));
  $("bfill").style.width = (S.budget >= R.budgetMax ? 100 : S.bAcc / R.budgetEvery * 100) + "%";
  drawFoes();
}

const P = n => [n.x * 10, n.y * 5.6];
function drawMap() {
  const st = S.st, pathNodes = st.path.map(node), edges = [];
  st.nodes.filter(n => n.kind === "entrance").forEach(n => edges.push([n, pathNodes[0]]));
  for (let i = 0; i < pathNodes.length - 1; i++) edges.push([pathNodes[i], pathNodes[i + 1]]);
  st.nodes.filter(n => n.kind === "exit").forEach(n => {
    const near = pathNodes.reduce((b, p) => (Math.abs(p.x - n.x) < Math.abs(b.x - n.x) ? p : b));
    edges.push([near, n, true]);
  });
  const sel = S.sel && ACT[S.sel];
  let svg = `<defs><pattern id="grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="#0f2730" stroke-width="1"/></pattern>
    <radialGradient id="glow"><stop offset="0" stop-color="#2ef2c0" stop-opacity=".12"/><stop offset="1" stop-color="#2ef2c0" stop-opacity="0"/></radialGradient></defs>
    <rect width="1000" height="560" fill="#04090c"/><rect width="1000" height="560" fill="url(#grid)"/><ellipse cx="500" cy="280" rx="520" ry="300" fill="url(#glow)"/>`;
  svg += edges.map(([a, b, ex]) => {
    const [x1, y1] = P(a), [x2, y2] = P(b), c = ex ? "#ff3b5c" : "#39c6ff";
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-opacity=".18" stroke-width="10"/>
      <line class="flow" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="2" stroke-dasharray="${ex ? "4 8" : "14 10"}"/>`;
  }).join("");
  svg += st.nodes.map(n => {
    const [x, y] = P(n), k = D.nodeKinds[n.kind], w = 156, h = 70, L = x - w / 2, T = y - h / 2;
    const ok = sel && sel.target.includes(n.kind), frozen = S.frozen.has(n.id), c = ok ? "#ffd23f" : k.color;
    const chips = (S.placed[n.id] || []).map(a => ACT[a].name)
      .concat((S.timers.patch[n.id] || 0) > S.t ? ["更新ずみ"] : [], (S.timers.train[n.id] || 0) > S.t ? ["練習中"] : []);
    const br = (cx, cy, dx, dy) => `<path d="M${cx} ${cy + dy * 14}V${cy}H${cx + dx * 14}" stroke="${c}" stroke-width="3" fill="none"/>`;
    return `<g class="node${ok ? " ok" : ""}" data-id="${esc(n.id)}" style="cursor:pointer" tabindex="0" role="button" aria-label="${esc(n.name)}">
      <rect x="${L}" y="${T}" width="${w}" height="${h}" fill="${frozen ? "#0b2a3a" : "#07131a"}" stroke="${c}" stroke-opacity="${ok ? 1 : .45}" stroke-width="${ok ? 2.5 : 1.2}"/>
      ${br(L - 4, T - 4, 1, 1)}${br(L + w + 4, T - 4, -1, 1)}${br(L - 4, T + h + 4, 1, -1)}${br(L + w + 4, T + h + 4, -1, -1)}
      <text x="${L + 10}" y="${T + 18}" font-family="${MONO}" font-size="11" fill="${k.color}" letter-spacing="1.5">${k.label}</text>
      <text x="${x}" y="${y + 16}" text-anchor="middle" font-size="18" font-weight="700" fill="#e6fff8">${esc(n.name)}</text>
      ${frozen ? `<text x="${L + w - 10}" y="${T + 18}" text-anchor="end" font-family="${MONO}" font-size="11" fill="#39c6ff">LOCKED</text>` : ""}
      ${S.cracks.has(n.id) ? `<path d="M${L + w - 22} ${T + 6} l-10 14 l9 5 l-12 18" stroke="#ff3b5c" stroke-width="3" fill="none"/><text x="${L + w + 10}" y="${T + 14}" font-family="${MONO}" font-size="12" fill="#ff3b5c">VULN</text>` : ""}
      ${chips.map((t, i) => `<g><rect x="${x - 72}" y="${T + h + 10 + i * 24}" width="144" height="20" fill="#062a22" stroke="#2ef2c0" stroke-width="1"/><text x="${x}" y="${T + h + 25 + i * 24}" text-anchor="middle" font-size="13" fill="#2ef2c0">${esc(t)}</text></g>`).join("")}
    </g>`;
  }).join("");
  svg += `<g id="foes"></g>`;
  $("map").innerHTML = svg;
  S.mapDirty = false;
}
function drawFoes() {
  const st = S.st, per = {}, at = {};
  const badges = upcoming().list.map(x => {
    const n = node(x.s.at), [nx, ny] = P(n), j = (at[n.id] = (at[n.id] || 0) + 1) - 1;
    const left = Math.max(0, Math.ceil(x.s.time - S.t)), bx = nx + 64 - j * 46, by = ny - 50;
    return `<g><rect x="${bx - 20}" y="${by - 13}" width="42" height="24" fill="#1a0509" stroke="#ff3b5c" stroke-width="${left <= 3 ? 2.5 : 1.2}"/><text x="${bx + 1}" y="${by + 5}" text-anchor="middle" font-family="${MONO}" font-size="14" font-weight="700" fill="#ff3b5c">${x.tag} ${left}</text></g>`;
  }).join("");
  $("foes").innerHTML = badges + S.enemies.map(en => {
    const a = node(st.path[en.i]), b = node(st.path[Math.min(en.i + 1, st.path.length - 1)]);
    const [x1, y1] = P(a), [x2, y2] = P(b), e = D.enemies[en.key];
    const k = where(en), i = (per[k] = (per[k] || 0) + 1) - 1;
    const ex = x1 + (x2 - x1) * en.p - 30 + i * 30, ey = y1 + (y2 - y1) * en.p - 60;
    if (en.hidden) return `<g><polygon points="${ex},${ey - 17} ${ex + 17},${ey} ${ex},${ey + 17} ${ex - 17},${ey}" fill="none" stroke="#ff3b5c" stroke-opacity=".6" stroke-dasharray="3 3"/><text x="${ex}" y="${ey + 6}" text-anchor="middle" font-family="${MONO}" font-size="16" font-weight="700" fill="#ff3b5c" fill-opacity=".7">?</text></g>`;
    return `<g><polygon points="${ex},${ey - 18} ${ex + 18},${ey} ${ex},${ey + 18} ${ex - 18},${ey}" fill="#1a0509" stroke="${e.color}" stroke-width="2.5"/><rect x="${ex - 8}" y="${ey - 5}" width="5" height="3" fill="#ff3b5c"/><rect x="${ex + 3}" y="${ey - 5}" width="5" height="3" fill="#ff3b5c"/><text x="${ex}" y="${ey + 11}" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">${esc(e.mark)}</text><text x="${ex}" y="${ey - 24}" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${e.color}">${esc(e.name)}</text></g>`;
  }).join("");
}

$("map").addEventListener("click", ev => { const g = ev.target.closest(".node"); if (g) clickNode(g.dataset.id); });
$("map").addEventListener("keydown", ev => { const g = ev.target.closest(".node"); if (g && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); clickNode(g.dataset.id); } });
$("actions").addEventListener("click", ev => { const b = ev.target.closest("button[data-a]"); if (b && !b.disabled) clickAction(b.dataset.a); });
$("ults").addEventListener("click", ev => { const b = ev.target.closest("button[data-u]"); if (b && !S.over && !curTut()) useUlt(b.dataset.u); });
$("reqs").addEventListener("click", ev => { const b = ev.target.closest("button[data-q]"); if (b) answer(+b.dataset.q, b.dataset.v === "1"); });
$("pause").onclick = pauseMenu;
document.addEventListener("keydown", ev => {
  const next = ev.key === "Enter" || ev.key === " " || ev.key === "ArrowRight";
  if (brief && !$("modal").hidden && (next || ev.key === "ArrowLeft")) {
    ev.preventDefault();
    if (ev.key === "ArrowLeft") { if (brief.i > 0) { brief.i--; showBrief(); } } else briefNext();
    return;
  }
  if (next && S && !S.over && !$("game").hidden && $("modal").hidden && curTut() && !ev.target.closest(".node")) { ev.preventDefault(); tutAdvance(); return; }
  if (ev.key === "Escape" && S && !S.over && !$("game").hidden && $("modal").hidden) pauseMenu();
});

// 画面：一時停止、タイトル、ステージ選択、図鑑、設定
function pauseMenu() {
  if (!S || S.over) return;
  modal(`<h3>PAUSE</h3><p>${esc(S.st.name)}　のこり ${clock(Math.max(0, S.st.time - S.t))}</p>
    <div class="list"><button id="pR">再開する</button><button id="pA">最初からやり直す</button><button id="pS">設定</button><button id="pT">タイトルへ</button></div>`);
  $("pR").onclick = closeModal;
  $("pA").onclick = () => newStage(S.idx);
  $("pS").onclick = () => settings(pauseMenu);
  $("pT").onclick = showTitle;
}
function showTitle() {
  brief = null;
  closeModal(); $("tut").hidden = true;
  if (S) S.over = true;
  $("game").hidden = true; $("title").hidden = false;
  $("tStart").focus();
}
function back(fn) { return `<div class="row"><button id="mBack">もどる</button></div>`; }
function selectStage() {
  modal(`<h3>ステージをえらぶ</h3><div class="list">${D.stages.map((st, i) => {
    const open = i === 0 || cleared.has(D.stages[i - 1].id) || cleared.has(st.id);
    return `<button data-s="${i}" ${open ? "" : "disabled"}>${esc(st.name)}<span>${cleared.has(st.id) ? "CLEAR" : open ? st.time + "秒" : "LOCKED"}</span></button>`;
  }).join("")}</div>${back()}`);
  $("mbox").querySelectorAll("[data-s]").forEach(b => (b.onclick = () => newStage(+b.dataset.s)));
  $("mBack").onclick = closeModal;
}
function showBook() {
  modal(`<h3>必殺技の図鑑</h3><p>守りで敵を止めて覚醒させた必殺技が、ここに記録されます。</p><div class="book">${Object.entries(D.ultimates).map(([k, u]) =>
    book.has(k) ? `<div><b>${esc(u.name)}</b><br>${esc(u.real)}</div>` : `<div class="no"><b>？？？</b><br>まだ覚醒していない</div>`).join("")}</div>${back()}`);
  $("mBack").onclick = closeModal;
}
function settings(ret) {
  const radio = (name, opts) => opts.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}" ${String(CFG[name]) === String(v) ? "checked" : ""}>${l}</label>`).join("");
  modal(`<h3>設定</h3><form class="set" id="setForm">
    <fieldset><legend>むずかしさ</legend>${radio("diff", Object.entries(DIFF).map(([k, d]) => [k, d.name]))}</fieldset>
    <fieldset><legend>ゲームの速さ</legend>${radio("speed", [[0.75, "ゆっくり"], [1, "ふつう"], [1.25, "はやい"]])}</fieldset>
    <fieldset><legend>チュートリアル</legend>${radio("tutorial", [["auto", "はじめての時だけ"], ["always", "毎回見る"]])}</fieldset>
    <fieldset><legend>画面の走査線</legend>${radio("scan", [[true, "あり"], [false, "なし"]])}</fieldset>
  </form><div class="row"><button class="ok" id="mBack">決定</button></div>`);
  $("setForm").onchange = ev => {
    const t = ev.target; CFG[t.name] = t.name === "speed" ? +t.value : t.name === "scan" ? t.value === "true" : t.value;
    store.set("settings", CFG); document.body.classList.toggle("scan", CFG.scan);
  };
  $("mBack").onclick = () => (ret ? ret() : closeModal());
}
$("tStart").onclick = () => newStage(cleared.has("tutorial") && CFG.tutorial !== "always" ? 1 : 0);
$("tSelect").onclick = selectStage;
$("tBook").onclick = showBook;
$("tSettings").onclick = () => settings();

let sideAcc = 0;
function loop(now) {
  const dt = Math.min(0.1, (now - (last || now)) / 1000);
  last = now;
  if (S && !$("game").hidden && !paused()) { tick(dt * CFG.speed); sideAcc += dt; if (sideAcc > 0.25) { sideAcc = 0; S.dirty = true; } }
  if (S) {
    if (S.mapDirty) drawMap();
    if (S.dirty) { S.dirty = false; renderSide(); }
    renderLive();
  }
  requestAnimationFrame(loop);
}
window.LL_DEBUG = { get S() { return S; }, tick, newStage };
showTitle();
requestAnimationFrame(loop);
}
