// LEAK/LOCK ゲーム本体（プロトタイプ）
// 中身のデータは js/data.js にあります。
{
const D = window.LL_DATA;
const R = D.rules;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ACT = Object.fromEntries(D.actions.map(a => [a.id, a]));
// 必殺技とその元になる守り（確かめるはポップアップで選ぶ特別な守り）
const ULT_OF = Object.fromEntries(D.actions.filter(a => a.ult).map(a => [a.id, a.ult]));
ULT_OF.verify = "deepfake";

let S = null;          // 現在のステージの状態
let uid = 0;
const book = new Set(); // 図鑑（覚醒した必殺技）
let carryLeak = 0;     // 前のステージで漏れた量

function newStage(idx) {
  const st = D.stages[idx];
  S = {
    idx, st, turn: 1, info: R.info, work: R.work, budget: R.budgetStart,
    placed: {}, globals: new Set(), timers: { patch: {}, train: {}, test: 0 },
    cracks: new Set(), enemies: [], frozen: new Set(), active: {},
    skill: {}, log: [], leaked: 0, pending: [], sel: null, over: false,
    bossHp: st.boss ? D.enemies[st.boss].hp : 0, tut: st.tutorial ? 0 : -1, mapNote: ""
  };
  st.nodes.forEach(n => (S.placed[n.id] = []));
  if (st.crackEvery) addCracks();
  if (carryLeak > 0 && idx > 1) addLog("info", `前のステージで漏れた情報（${carryLeak}）が、この町のどこかで悪用されようとしている。漏洩は一度で終わらない。`);
  addLog("info", st.intro);
  render();
  if (S.tut >= 0) showTut();
}

const node = id => S.st.nodes.find(n => n.id === id);
const has = (nid, a) => (S.placed[nid] || []).includes(a);
const anyPlaced = a => Object.values(S.placed).some(l => l.includes(a));
function addLog(type, text, term) { S.log.push({ type, text, term, turn: S.turn }); }

function addCracks() {
  if (S.active.zeroday || S.active.blackbox) return;
  S.st.nodes.filter(n => n.kind === "entrance" && n.id === "web").forEach(n => {
    if (!(S.timers.patch[n.id] > 0)) S.cracks.add(n.id);
  });
}

// 守りで止めたときの記録と理解ゲージ
function blocked(enemyKey, how, viaAction) {
  const e = D.enemies[enemyKey];
  const GEN = { watch: `見張りが、潜んでいた${e.name}を見つけて追い出した。`, soc: "監視センターが、マップ中の敵を見つけて追い出した。" };
  const text = (e.block && e.block[how]) || GEN[how] || "守りが敵を止めた。";
  const term = (ACT[how] && ACT[how].term) || (D.ultimates[how] && D.ultimates[how].name) || (how === "verify" ? "本人確認" : "");
  addLog("block", `${e.name}を止めた。${text}`, term);
  const a = viaAction || how;
  if (ULT_OF[a]) {
    S.skill[a] = (S.skill[a] || 0) + 1;
    if (S.skill[a] === R.skillToAwaken) addLog("info", `理解ゲージがたまった！「${ACT[a] ? ACT[a].name : "確かめる"}」が必殺技「${D.ultimates[ULT_OF[a]].name}」に覚醒した。`);
  }
}
function leak(amount, enemyKey, extra) {
  const e = D.enemies[enemyKey];
  const n = Math.round(amount);
  S.info = Math.max(0, S.info - n);
  S.leaked += n;
  addLog("leak", `${e.name}：${extra || e.win}（情報 -${n}）`, e.term);
}
const vaultRate = () => (S.active.encrypt ? 0 : (S.st.nodes.some(n => n.kind === "vault" && has(n.id, "encrypt")) ? D.damage.encryptRate : 1));

// 入口から入れるかどうか（合鍵、ひび、身代金の敵）
function entryCheck(sp, kind) {
  const at = sp.at;
  if (S.active.firewall) return ["firewall"];
  if (kind === "key" && S.active.mfa) return ["mfa"];
  if (has(at, "door")) return ["door", "door"];
  if (kind === "key" && has(at, "mfa")) return ["mfa", "mfa"];
  if (kind === "crack" || kind === "ransom") {
    if (!S.cracks.has(at)) return ["patch", "patch"];
  }
  return null;
}

function spawn(sp) {
  const key = sp.enemy, e = D.enemies[key], first = S.st.path[0];
  const mk = (hidden) => S.enemies.push({ uid: ++uid, key, node: first, hidden, wait: 0, fresh: true });
  switch (e.kind) {
    case "bait":
      if (S.active.firewall) return blocked(key, "firewall");
      if (S.timers.train[first] > 0) return blocked(key, "train");
      addLog("enter", `${e.name}：${e.win}`, e.term); mk(true); return;
    case "key": case "crack": {
      const b = entryCheck(sp, e.kind);
      if (b) return blocked(key, b[0], b[1]);
      addLog("enter", `${e.name}：${e.win}`, e.term); mk(e.kind === "key"); return;
    }
    case "ransom": {
      const b = entryCheck(sp, e.kind);
      if (b) return blocked(key, b[0], b[1]);
      if (S.globals.has("backup")) return blocked(key, "backup");
      S.frozen.add(first);
      S.enemies.push({ uid: ++uid, key, node: first, hidden: false, ransom: true });
      addLog("leak", `${e.name}：${e.win}`, e.term); return;
    }
    case "insider": mk(true); if (!has(S.st.path[0], "watch")) addLog("enter", `${e.name}：誰かが中で怪しい動きをしている気配がする。`, e.term); return;
    case "open":
      if (has("shared", "patrol")) return blocked(key, "patrol");
      return leak(D.damage.open, key);
    case "lost":
      if (S.globals.has("carry")) return blocked(key, "carry");
      if (vaultRate() < 1) { blocked(key, "encrypt"); if (vaultRate() > 0) leak(D.damage.lost * vaultRate(), key, "読めない部分が多かったが、少しだけ情報が読まれた。"); return; }
      return leak(D.damage.lost, key);
    case "spoof":
      if (S.active.deepfake) { blocked(key, "verify"); if (S.st.boss) S.bossHp = Math.max(0, S.bossHp - 1); return; }
      S.pending.push(sp); return;
  }
}

function endTurn() {
  if (S.over) return;
  const tw = curTut();
  if (tw && tw.wait !== "end") return;
  S.sel = null;
  addLog("turnh", `${S.turn}ターン目`);
  // 1. 敵が来る
  S.st.spawns.filter(s => s.turn === S.turn).forEach(spawn);
  // 2. 中にいる敵が奥へ進む
  S.enemies.forEach(en => {
    if (en.fresh || en.ransom) return;
    const p = S.st.path, i = p.indexOf(en.node);
    if (i < 0 || i >= p.length - 1) return;
    const slow = has(en.node, "split") || S.active.zerotrust;
    if (slow && en.wait === 0) { en.wait = 1; return; }
    en.wait = 0; en.node = p[i + 1];
  });
  // 3. 見張りが潜む敵を追い出す
  S.enemies = S.enemies.filter(en => {
    if (has(en.node, "watch")) { blocked(en.key, "watch"); if (en.ransom) S.frozen.delete(en.node); return false; }
    return true;
  });
  // 4. 金庫に着いた敵が情報を持ち出す
  S.enemies = S.enemies.filter(en => {
    const n = node(en.node);
    if (n.kind === "vault" && !en.fresh) {
      const r = vaultRate();
      if (r === 0) blocked(en.key, "encrypt", "encrypt");
      else { if (r < 1) blocked(en.key, "encrypt", "encrypt"); leak(D.damage.vault * r, en.key, `金庫の「${n.name}」を持ち出した。` + (r < 1 ? "中身は隠されていたので被害は小さかった。" : "")); }
      return false;
    }
    return true;
  });
  S.enemies.forEach(en => (en.fresh = false));
  // 5. 人質：控えがあれば元に戻す、なければ業務が止まる
  if (S.frozen.size) {
    if (S.globals.has("backup")) {
      S.enemies.filter(en => en.ransom).forEach(en => blocked(en.key, "backup"));
      S.enemies = S.enemies.filter(en => !en.ransom); S.frozen.clear();
    } else {
      S.work -= D.damage.freeze * S.frozen.size;
      addLog("leak", `凍った部屋で仕事が止まっている。（業務 -${D.damage.freeze * S.frozen.size}）`);
    }
  }
  // 6. ボス：許可のないAIからの漏洩
  if (S.st.boss) {
    if (S.globals.has("airule")) { if (!S.aiBlocked) { blocked(S.st.boss, "airule"); S.aiBlocked = true; } }
    else leak(D.damage.aiDrip, S.st.boss, "社員が便利な社外のAIに会議資料を貼り付け、町の情報が流れ出した。");
  }
  // 7. 守りの負担
  let up = 0;
  Object.values(S.placed).forEach(l => l.forEach(a => (up += ACT[a].upkeep || 0)));
  S.globals.forEach(a => (up += ACT[a].upkeep || 0));
  if (S.active.firewall) Object.values(S.placed).forEach(l => l.forEach(a => { if (a === "door") up -= ACT.door.upkeep; }));
  S.work = Math.min(R.work, S.work - up + R.workRegen);
  // 8. タイマー
  for (const k in S.timers.patch) S.timers.patch[k]--;
  for (const k in S.timers.train) S.timers.train[k]--;
  if (S.timers.test > 0) S.timers.test--;
  for (const k in S.active) { S.active[k]--; if (S.active[k] <= 0) delete S.active[k]; }
  S.budget = Math.min(R.budgetMax, S.budget + R.budgetGain);
  S.turn++;
  if (S.st.crackEvery && (S.turn - 1) % S.st.crackEvery === 0) addCracks();
  if (tw) S.tut++;
  render();
  nextPending();
}

// なりすましの依頼（プレイヤーが選ぶ）
function nextPending() {
  if (checkOver()) return;
  const sp = S.pending.shift();
  if (!sp) { if (S.turn > S.st.turns) return finish(); if (S.tut >= 0) showTut(); return; }
  const e = D.enemies[sp.enemy], boss = S.st.boss ? D.enemies[S.st.boss] : null;
  modal(`<h3>${esc(boss ? "動画通話が来た" : "急ぎの依頼が来た")}</h3>
    <p>${esc(sp.hint)}</p>
    <p><b>「至急、情報を送ってほしい。今すぐ頼む。」</b></p>
    <div class="row"><button class="warn" id="mA">すぐに対応する</button><button class="ok" id="mB">別の方法で確かめる（業務 -2）</button></div>`);
  $("mA").onclick = () => { closeModal(); leak(D.damage.spoof, sp.enemy, boss ? "町長そっくりの偽動画を信じて、住民リストを送ってしまった。" : null); render(); nextPending(); };
  $("mB").onclick = () => {
    closeModal(); S.work -= 2; blocked(sp.enemy, "verify");
    if (boss) { S.bossHp = Math.max(0, S.bossHp - 1); addLog("info", `ミラージュの幻が弱まった（残り ${S.bossHp}）。`); }
    render(); nextPending();
  };
}

function checkOver() {
  if (S.info > 0 && S.work > 0) return false;
  S.over = true; render();
  const why = S.info <= 0 ? "情報が守り切れず、すべて漏れてしまった。" : "守りを固めすぎて、仕事が回らなくなってしまった。安全と便利さのバランスが大事。";
  modal(`<h3>ゲームオーバー</h3><p>${esc(why)}</p><div class="town"><b>その後の町</b><br>${esc(S.st.town.big)}</div>
    <div class="row"><button id="mR">このステージをやり直す</button></div>`);
  $("mR").onclick = () => { closeModal(); newStage(S.idx); };
  return true;
}

function finish() {
  S.over = true;
  const st = S.st, tier = S.leaked === 0 ? "safe" : S.leaked <= 25 ? "small" : "big";
  carryLeak = S.leaked;
  const items = S.log.filter(l => ["block", "leak", "enter"].includes(l.type))
    .map(l => `<li>${({ block: "守れた：", leak: "漏れた：", enter: "入り込まれた：" })[l.type]}${esc(l.text)}${l.term ? `<span class="term">現実では：${esc(l.term)}</span>` : ""}</li>`).join("");
  const next = D.stages[S.idx + 1];
  modal(`<h3>${esc(st.name)} 終了</h3>
    <p>漏れた情報：<b>${S.leaked}</b>　残りの業務ゲージ：<b>${Math.max(0, S.work)}</b></p>
    <div class="town"><b>その後の町（${esc(st.place)}）</b><br>${esc(st.town[tier])}</div>
    <h4>振り返り</h4><ul>${items || "<li>敵は現れなかった。</li>"}</ul>
    ${book.size ? `<p>図鑑に登録した必殺技：${[...book].map(u => esc(D.ultimates[u].name)).join("、")}</p>` : ""}
    <div class="row">${next ? `<button class="ok" id="mN">次へ：${esc(next.name)}</button>` : `<button class="ok" id="mN">最初から遊ぶ</button>`}<button id="mR">もう一度</button></div>`);
  $("mN").onclick = () => { closeModal(); newStage(next ? S.idx + 1 : 0); };
  $("mR").onclick = () => { closeModal(); newStage(S.idx); };
  $("tut").hidden = true;
}

// 守りを置く・外す
function clickNode(id) {
  if (S.over) return;
  const n = node(id), a = S.sel && ACT[S.sel];
  if (!a) {
    const l = S.placed[id];
    if (l.length && !(curTut() && curTut().only)) { const r = l.pop(); S.mapNote = `「${ACT[r].name}」を外した。`; render(); }
    return;
  }
  if (!a.target.includes(n.kind)) { S.mapNote = `「${a.name}」は${n.name}には置けない。`; return render(); }
  if (S.budget < a.cost) { S.mapNote = "予算が足りない。"; return render(); }
  if (a.once !== undefined) {
    S.budget -= a.cost; S.work -= a.once;
    if (a.id === "patch") { S.cracks.delete(id); S.timers.patch[id] = a.duration; S.mapNote = `${n.name}のひびをふさいだ。`; }
    if (a.id === "train") { S.timers.train[id] = a.duration; S.mapNote = `${n.name}で練習をした。${a.duration}ターンの間だまされにくい。`; }
  } else {
    if (has(id, a.id)) { S.mapNote = "もう置いてある。"; return render(); }
    S.budget -= a.cost; S.placed[id].push(a.id); S.mapNote = `${n.name}に「${a.name}」を置いた。`;
  }
  const tw = curTut();
  if (tw && tw.wait === "place:" + a.id) S.tut++;
  S.sel = null; render(); if (S.tut >= 0) showTut();
}
function clickAction(id) {
  if (S.over) return;
  const a = ACT[id];
  if (a.target[0] === "global") {
    if (a.once !== undefined) {
      if (S.budget < a.cost) { S.mapNote = "予算が足りない。"; return render(); }
      S.budget -= a.cost; S.work -= a.once; S.timers.test = a.duration; S.mapNote = "外から試して、この先の敵の動きがわかった。";
    } else if (S.globals.has(id)) { S.globals.delete(id); S.mapNote = `「${a.name}」をやめた。`; }
    else { if (S.budget < a.cost) { S.mapNote = "予算が足りない。"; return render(); } S.budget -= a.cost; S.globals.add(id); S.mapNote = `「${a.name}」を始めた。`; }
    S.sel = null; return render();
  }
  S.sel = S.sel === id ? null : id;
  S.mapNote = S.sel ? `「${a.name}」：${a.desc} 置く場所をタップ。` : "";
  render();
}
function useUlt(src) {
  const u = ULT_OF[src], U = D.ultimates[u];
  S.skill[src] = 0; book.add(u);
  if (U.turns) S.active[u] = U.turns;
  if (u === "zeroday" || u === "blackbox") S.cracks.clear();
  if (u === "soc") { S.enemies.forEach(en => blocked(en.key, "soc", "watch-ult")); S.enemies = []; S.frozen.clear(); }
  if (u === "restore") { S.enemies.filter(en => en.ransom).forEach(en => blocked(en.key, "backup", "backup-ult")); S.enemies = S.enemies.filter(en => !en.ransom); S.frozen.clear(); }
  addLog("info", `必殺技「${U.name}」！${U.desc} ${U.real}`, U.name);
  modal(`<h3>必殺技「${esc(U.name)}」</h3><p>${esc(U.desc)}</p><div class="town"><b>現実では</b><br>${esc(U.real)}</div><p>図鑑に登録した。</p><div class="row"><button class="ok" id="mC">続ける</button></div>`);
  $("mC").onclick = () => { closeModal(); render(); };
  render();
}

// チュートリアル
function curTut() { return S && S.tut >= 0 && S.tut < D.tutorial.length ? D.tutorial[S.tut] : null; }
function showTut() {
  const t = curTut(), box = $("tut");
  document.querySelectorAll(".focus").forEach(el => el.classList.remove("focus"));
  if (!t) { box.hidden = true; return; }
  box.hidden = false; $("tutText").textContent = t.text;
  $("tutNext").hidden = t.wait !== "next";
  if (t.focus) $(t.focus).classList.add("focus");
  render(true);
}
$("tutNext").onclick = () => { S.tut++; showTut(); };

function modal(html) { $("mbox").innerHTML = html; $("modal").hidden = false; const b = $("mbox").querySelector("button"); if (b) b.focus(); }
function closeModal() { $("modal").hidden = true; }

// 描画
function render(fromTut) {
  const st = S.st, tw = curTut();
  $("stageName").textContent = st.name;
  const set = (id, v) => { const g = $(id); g.querySelector("i").style.width = Math.max(0, v) + "%"; g.querySelector("em").textContent = Math.max(0, v); };
  set("gInfo", S.info); set("gWork", S.work);
  $("budget").textContent = `${S.budget} / ${R.budgetMax}`;
  $("turn").textContent = `${Math.min(S.turn, st.turns)} / ${st.turns}`;
  // 予兆
  const reveal = S.timers.test > 0 || S.active.blackbox;
  const hs = st.spawns.filter(s => s.turn === S.turn || (reveal && s.turn > S.turn && s.turn <= S.turn + 2));
  $("hints").innerHTML = hs.length ? hs.map(s => `<li><small>${s.turn === S.turn ? "このターンの終わり" : s.turn + "ターン目"}・${esc(node(s.at).name)}${reveal ? "・" + esc(D.enemies[s.enemy].name) : ""}</small>${esc(s.hint)}</li>`).join("")
    : `<li>${S.turn > st.turns ? "ステージ終了" : "今のところ目立った動きはない。守りを見直すチャンス。"}</li>`;
  if (st.boss) $("hints").innerHTML += `<li><small>ボス・${esc(D.enemies[st.boss].name)}（残り ${S.bossHp}）</small>${S.globals.has("airule") ? "AIへの出口は決まりで閉じている。" : "社員が便利な社外のAIに資料を貼り付けている。毎ターン情報が流れ出す。"}</li>`;
  // アクション
  const only = tw && tw.only;
  $("actions").innerHTML = D.actions.map(a => {
    const on = a.target[0] === "global" ? S.globals.has(a.id) : anyPlaced(a.id);
    const dis = S.over || (tw && (tw.wait === "next" || (only && !only.includes(a.id))));
    const cost = `予算${a.cost}` + (a.upkeep ? `・業務-${a.upkeep}/ターン` : a.once ? `・業務-${a.once}` : "");
    return `<button id="act-${a.id}" class="${S.sel === a.id ? "sel" : ""} ${on ? "on" : ""}" ${dis ? "disabled" : ""} title="${esc(a.desc)}">${esc(a.name)}<small>${cost}</small></button>`;
  }).join("");
  D.actions.forEach(a => ($("act-" + a.id).onclick = () => clickAction(a.id)));
  // 必殺技
  const srcs = Object.keys(ULT_OF);
  const ready = srcs.filter(s => (S.skill[s] || 0) >= R.skillToAwaken);
  const prog = srcs.filter(s => (S.skill[s] || 0) > 0 && (S.skill[s] || 0) < R.skillToAwaken);
  $("ults").innerHTML = (ready.map(s => `<button id="ult-${s}">${esc(D.ultimates[ULT_OF[s]].name)}<br><small>${esc(D.ultimates[ULT_OF[s]].desc)}</small></button>`).join("")
    + prog.map(s => `<p class="meter">${esc(ACT[s] ? ACT[s].name : "確かめる")}：理解ゲージ ${S.skill[s]} / ${R.skillToAwaken}</p>`).join(""))
    || `<p>同じ守りで敵を${R.skillToAwaken}回止めると、用語の名前を持つ必殺技に覚醒する。</p>`;
  ready.forEach(s => ($("ult-" + s).onclick = () => { if (!S.over && !tw) useUlt(s); }));
  const act = Object.keys(S.active).map(k => `${D.ultimates[k].name}（あと${S.active[k] > 50 ? "ステージ中" : S.active[k] + "ターン"}）`);
  if (act.length) $("ults").innerHTML += `<p>発動中：${esc(act.join("、"))}</p>`;
  $("endTurn").disabled = S.over || (tw && tw.wait !== "end");
  $("mapnote").textContent = S.mapNote;
  drawMap();
  // 記録
  $("log").innerHTML = S.log.map(l => `<li class="${l.type}">${esc(l.text)}${l.term ? `<span class="term">現実では：${esc(l.term)}</span>` : ""}</li>`).join("");
}

function drawMap() {
  const st = S.st, P = n => [n.x * 10, n.y * 5.6];
  const pathNodes = st.path.map(node);
  const edges = [];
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
      .concat(S.timers.patch[n.id] > 0 ? ["更新ずみ"] : [], S.timers.train[n.id] > 0 ? ["練習中"] : []);
    const br = (cx, cy, dx, dy) => `<path d="M${cx} ${cy + dy * 14}V${cy}H${cx + dx * 14}" stroke="${c}" stroke-width="3" fill="none"/>`;
    return `<g class="node" data-id="${esc(n.id)}" style="cursor:pointer" tabindex="0" role="button" aria-label="${esc(n.name)}">
      <rect x="${L}" y="${T}" width="${w}" height="${h}" fill="${frozen ? "#0b2a3a" : "#07131a"}" stroke="${c}" stroke-opacity="${ok ? 1 : .45}" stroke-width="${ok ? 2.5 : 1.2}"/>
      ${br(L - 4, T - 4, 1, 1)}${br(L + w + 4, T - 4, -1, 1)}${br(L - 4, T + h + 4, 1, -1)}${br(L + w + 4, T + h + 4, -1, -1)}
      <text x="${L + 10}" y="${T + 18}" font-family="JetBrains Mono,monospace" font-size="11" fill="${k.color}" letter-spacing="1.5">${k.label}</text>
      <text x="${x}" y="${y + 16}" text-anchor="middle" font-size="18" font-weight="700" fill="#e6fff8">${esc(n.name)}</text>
      ${frozen ? `<text x="${L + w - 10}" y="${T + 18}" text-anchor="end" font-family="JetBrains Mono,monospace" font-size="11" fill="#39c6ff">LOCKED</text>` : ""}
      ${S.cracks.has(n.id) ? `<path d="M${L + w - 22} ${T + 6} l-10 14 l9 5 l-12 18" stroke="#ff3b5c" stroke-width="3" fill="none"/><text x="${L + w + 10}" y="${T + 14}" font-family="JetBrains Mono,monospace" font-size="12" fill="#ff3b5c">VULN</text>` : ""}
      ${chips.map((t, i) => `<g><rect x="${x - 72}" y="${T + h + 10 + i * 24}" width="144" height="20" fill="#062a22" stroke="#2ef2c0" stroke-width="1"/><text x="${x}" y="${T + h + 25 + i * 24}" text-anchor="middle" font-size="13" fill="#2ef2c0">${esc(t)}</text></g>`).join("")}
    </g>`;
  }).join("");
  const per = {};
  S.enemies.forEach(en => {
    const n = node(en.node), [x, y] = P(n), i = (per[n.id] = (per[n.id] || 0) + 1) - 1, e = D.enemies[en.key];
    const ex = x - 50 + i * 36, ey = y - 58;
    if (en.hidden) svg += `<g><polygon points="${ex},${ey - 17} ${ex + 17},${ey} ${ex},${ey + 17} ${ex - 17},${ey}" fill="none" stroke="#ff3b5c" stroke-opacity=".6" stroke-dasharray="3 3"/><text x="${ex}" y="${ey + 6}" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="16" font-weight="700" fill="#ff3b5c" fill-opacity=".7">?</text></g>`;
    else svg += `<g><polygon points="${ex},${ey - 18} ${ex + 18},${ey} ${ex},${ey + 18} ${ex - 18},${ey}" fill="#1a0509" stroke="${e.color}" stroke-width="2.5"/><rect x="${ex - 8}" y="${ey - 5}" width="5" height="3" fill="#ff3b5c"/><rect x="${ex + 3}" y="${ey - 5}" width="5" height="3" fill="#ff3b5c"/><text x="${ex}" y="${ey + 11}" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">${esc(e.mark)}</text><text x="${ex}" y="${ey - 24}" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="11" fill="${e.color}">${esc(e.name)}</text></g>`;
  });
  const map = $("map");
  map.innerHTML = svg;
  map.querySelectorAll(".node").forEach(g => {
    g.onclick = () => clickNode(g.dataset.id);
    g.onkeydown = ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); clickNode(g.dataset.id); } };
  });
}

$("endTurn").onclick = endTurn;
newStage(0);
}
