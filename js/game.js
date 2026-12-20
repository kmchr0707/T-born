// LEAK/LOCK ゲーム本体（リアルタイム版プロトタイプ）
// 中身のデータは js/data.js にあります。画面の補助（案内・図鑑・効果音など）は js/ui.js、BGMは js/music.js。
//
// このファイルの並び（上から）
//   設定と保存 … rules.v2 の切り替え、store、CFG、危険度
//   文字の演出とAOIの顔 … typeText、AOI_FACES
//   本番の進み方 … startWave / fillWave / waveProgress、入口の選び方、AI の文（aiHint / aiAdvice）
//   ステージの開始と練習 … newStage、buildTry / buildDrill、drillSetup、endDrill
//   敵の絵 … foeArt、foePortrait、foeIntro
//   説明 … say（ひとこと）、tip、teach、stageBriefing、introCheck、showBrief
//   判定 … blocked、consume、leak、spawnAt、payFees、tick、answer、gameOver、finish
//   操作 … clickNode、clickAction、useUlt、showTut
//   表示 … upcoming、renderSide（予算・電話・予兆・守り・必殺技）、drawMap、drawFoes、雲
//   入力と画面 … 引っぱって置く、キー操作、一時停止、タイトル、ステージマップ、設定、loop
// Adaption の文（町の声・アオイ先輩のひとこと）は、ステージID・技の名前・扉/見張り・ゲージの名前・敵の名前を
// そのまま引用しているので、data.js のそれらの名前やIDは変えないこと。
{
const D = window.LL_DATA;
const R = D.rules;
// チュートリアル改善（data.js の rules.v2）。項目ごとに false / 0 にすると、その部分だけ前の形に戻る
const V2 = R.v2 || {};
const TERMS = window.LL_TERMS || { fix: t => t, ai: t => t }; // 呼び名の置きかえ（js/terms.js）
if (V2.extraSec) D.stages.forEach(s => { if (!s.tutorial) s.time += V2.extraSec; }); // 本番を長くする
if (V2.tutorial) D.stages.forEach(s => { if (s.tutorial && s.v2) Object.assign(s, s.v2); }); // 自由に守る時間を長くしたチュートリアル
// rules.v2.tutorialOnce：チュートリアルは制限時間なし。台本の2体だけが来て、守りを1回ずつ体験したら終わる
const TUT_ONCE = !!(V2.tutorial && V2.tutorialOnce);
// rules.v2.tutorialInShop：パン屋のステージは使わず、ステージ1の最初（練習の場所）でチュートリアルをする
const TUT_SHOP = !!V2.tutorialInShop;
const FIRST = D.stages.findIndex(s => !s.tutorial); // ステージ1
const isTutShop = idx => TUT_SHOP && idx === FIRST;
if (TUT_ONCE) D.stages.forEach(s => { if (s.tutorial) { s.time = 9999; s.spawns = s.spawns.slice(0, 2); } });
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ACT = Object.fromEntries(D.actions.map(a => [a.id, a]));
// rules.v2.wallHold：セグメント・ウォールは敵を閉じこめる（false：前の、速さが半分になるだけ）
if (ACT.split) {
  if (!V2.wallHold) ACT.split.desc = ACT.split.descSlow || ACT.split.desc;
  else if (D.drills && D.drills.split && D.drills.split.hold) Object.assign(D.drills.split, D.drills.split.hold);
}
const ULT_OF = Object.fromEntries(D.actions.filter(a => a.ult).map(a => [a.id, a.ult]));
ULT_OF.verify = "deepfake"; // 「コールバック・チェック」は依頼に答えるときの特別な守り
const VF = D.verify; // コールバック・チェック（かけ直して確かめる）の名前
const MONO = "JetBrains Mono,monospace";
const isGlobal = a => a.target[0] === "global"; // 場所を選ばず全体にかかる守り
// 守りの維持費の注記（チュートリアルと練習ではかからない）
const feeNote = id => V2.wallHold && id === "split" ? (S.st.tutorial ? "" : "（維持費なし。閉じこめた敵がいると業務ゲージが減る）")
  : ((R.fees || {})[id] && !S.st.tutorial ? `（維持費 ${R.fees[id]} / ${R.feeEvery}秒）` : "");
// 時間で効く守り（patch・train）が、その場所で time の時点まで効いているか
const timerOn = (kind, nid, time = S.t) => (S.timers[kind][nid] || 0) > time;

let S = null;
let uid = 0;
let carryLeak = 0;
let carrySave = null; // クリアしたときに残った予算（次のステージへ持ち越す）
let last = 0;

// 設定と進み具合（このブラウザに保存）
const store = {
  get(k, d) { try { const v = localStorage.getItem("leaklock." + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("leaklock." + k, JSON.stringify(v)); } catch (e) {} }
};
// ステージ構成が変わったら、古い進み具合（クリア記録など）を消す。設定・図鑑は残す
const SAVE_VER = "7stage-1";
if (store.get("saveVer", "") !== SAVE_VER) {
  ["cleared", "best", "missionStars", "waveDrills", "encounterPractice", "replayTutorial", "drilled"].forEach(k => { try { localStorage.removeItem("leaklock." + k); } catch (e) {} });
  store.set("saveVer", SAVE_VER);
}
const CFG = Object.assign({ speed: 1, diff: "normal", tutorial: "auto", scan: true }, store.get("settings", {}));
const DIFF = { easy: { warn: 12, edge: 1.4, name: "やさしい" }, normal: { warn: R.warnSec, edge: 1, name: "ふつう" }, hard: { warn: 5, edge: 0.75, name: "むずかしい" } };
const book = new Set(store.get("book", []));
const best = store.get("best", {}); // ステージごとの自己ベスト { id: { score, rank } }
// 旧版の町役場クリアはそのまま保存し、新しい最終決戦は別のIDで記録する。
const cleared = new Set(store.get("cleared", []));
// ステージの危険度（rules.levels）。ステージが進むほど敵が速く、予兆が遅く、トラブルの間隔が短くなる
const levelOf = st => (R.levels && R.levels[(st.level || 1) - 1]) || { edge: 1, warn: 0 };
const LV = () => levelOf(S.st);
const warnSec = () => S.st.tutorial ? Math.max(3, DIFF[CFG.diff].warn + LV().warn) : S.st.warn + (CFG.diff === "easy" ? 3 : CFG.diff === "hard" ? -1 : 0);
const edgeSec = () => R.edgeSec * DIFF[CFG.diff].edge * LV().edge;
const reduceMotion = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
// 文字を少しずつ出す（もう一度押すと全部表示）
// rules.v2.bigGuide のときは、出し終わったら「」の言葉（技名や場所）に色をつける
const typeDone = (el, text) => { if (V2.bigGuide) el.innerHTML = esc(text).replace(/「([^」]+)」/g, '<em class="kw">「$1」</em>'); else el.textContent = text; };
function typeText(el, text) {
  text = TERMS.fix(text); // 呼び名（rules.v2.leakLockNames）。文字送りの途中で「守」だけが見えないよう、先に置きかえる
  clearInterval(typeText.tm); typeText.tm = 0; typeText.el = el; typeText.full = text;
  if (reduceMotion()) { typeDone(el, text); return; }
  let i = 0; el.textContent = "";
  typeText.tm = setInterval(() => { i += 2; el.textContent = text.slice(0, i); if (i >= text.length) { clearInterval(typeText.tm); typeText.tm = 0; typeDone(el, text); } }, 22);
}
function typeSkip() { if (!typeText.tm) return false; clearInterval(typeText.tm); typeText.tm = 0; typeDone(typeText.el, typeText.full); return true; }
// 下からふわっと出す
function pop(el, delay) {
  if (!el || !el.animate || reduceMotion()) return;
  el.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 320, delay: delay || 0, easing: "ease-out", fill: "backwards" });
}
document.body.classList.toggle("scan", CFG.scan);
document.body.classList.toggle("guide2", !!V2.bigGuide);
document.body.classList.toggle("aoi2", !!V2.aoiStyle);
document.body.classList.toggle("bigsay", !!V2.bigSay);
document.body.classList.toggle("aoilog", !!V2.aoiLog);
if (V2.aoiLog && $("feed") && $("tut")) { // 左下のログ欄の場所に、先輩AOI（チュートリアルの吹き出しとひとこと）を置く
  $("feed").before($("tut"));
  if (!$("says")) { const b = document.createElement("div"); b.id = "says"; b.setAttribute("aria-live", "polite"); $("feed").before(b); }
}
// rules.v2.aoiStyle：セリフに合わせて先輩AOIの表情を変える（ふつう・うれしい・注意）
// 先輩AOIの顔（index.html の #tut にも同じ絵がある）。AOI_HEAD は頭の形、AOI_EYES はふつうの目
const AOI_HEAD = `<rect width="60" height="60" fill="#04090c" stroke="#2ef2c0"/><path d="M10 58 Q10 30 30 12 Q50 30 50 58 Z" fill="#0d1f26" stroke="#2ef2c0" stroke-width="1.5"/><ellipse cx="30" cy="38" rx="11" ry="13" fill="#04090c"/>`;
const AOI_EYES = `<rect x="22" y="34" width="6" height="3" fill="#2ef2c0"/><rect x="32" y="34" width="6" height="3" fill="#2ef2c0"/>`;
const AOI_FACES = (() => {
  const head = AOI_HEAD;
  return {
    normal: head + AOI_EYES + `<path d="M27 44h6" stroke="#2ef2c0" stroke-width="1.5"/>`,
    happy: head + `<path d="M21 37l3.5-4 3.5 4M31 37l3.5-4 3.5 4" stroke="#ffd23f" stroke-width="2" fill="none"/><path d="M25 42q5 5 10 0" stroke="#2ef2c0" stroke-width="1.8" fill="none"/><circle cx="21" cy="41" r="2" fill="#ff7087" opacity=".7"/><circle cx="39" cy="41" r="2" fill="#ff7087" opacity=".7"/>`,
    alert: head + `<rect x="22" y="32" width="6" height="6" fill="#ff3b5c"/><rect x="32" y="32" width="6" height="6" fill="#ff3b5c"/><ellipse cx="30" cy="45" rx="2.5" ry="2" fill="#2ef2c0"/><path d="M50 6v10M50 20v2" stroke="#ffd23f" stroke-width="3"/>`,
    watch: head + `<g class="eyes"><rect x="21" y="34" width="6" height="4" fill="#2ef2c0"/><rect x="31" y="34" width="6" height="4" fill="#2ef2c0"/></g><path d="M27 44h6" stroke="#2ef2c0" stroke-width="1.5"/>`,
    wow: head + `<path d="M24 31l1.5 3.5 3.5.5-2.6 2.4.7 3.6-3.1-1.8-3.1 1.8.7-3.6-2.6-2.4 3.5-.5zM36 31l1.5 3.5 3.5.5-2.6 2.4.7 3.6-3.1-1.8-3.1 1.8.7-3.6-2.6-2.4 3.5-.5z" fill="#ffd23f"/><ellipse cx="30" cy="45" rx="3.5" ry="2.5" fill="#2ef2c0"/>`
  };
})();
const aoiMood = t => V2.aoiAnim && /発動|必殺技/.test(t) ? "wow" : V2.aoiAnim && /見てて/.test(t) ? "watch" : /止めた|ナイス|追い出|発動|覚えた|おしまい|できた|完了/.test(t) ? "happy" : /来る|来た|ねらわれ|入られ|もれ|漏れ|うまく止められ/.test(t) ? "alert" : "normal";
function aoiFace(text) {
  if (!V2.aoiStyle) return;
  const m = aoiMood(text), f = document.querySelector("#tut .face svg");
  if (V2.aoiAnim) aoiFx(m);
  if (!f || f.dataset.mood === m) return;
  f.dataset.mood = m; f.innerHTML = AOI_FACES[m];
  if (!V2.aoiAnim && f.animate && !reduceMotion()) f.animate([{ transform: "translateY(0)" }, { transform: "translateY(-6px)" }, { transform: "translateY(0)" }], { duration: 300 });
}
// セリフごとの動きとエフェクト（rules.v2.aoiAnim）：吹き出しに気分を付けて、CSSのアニメーションを最初から流し直す
const FX_BITS = { happy: ["✦", "✧", "♪", "✦", "✧"], alert: ["!"], wow: ["★", "✦", "★", "✦", "★", "✦"], watch: [], normal: [] };
function aoiFx(m) {
  const box = document.querySelector("#tut .tutbox"); if (!box) return;
  box.dataset.mood = m;
  box.classList.remove("fx"); void box.offsetWidth; box.classList.add("fx");
  const face = box.querySelector(".face");
  if (!face || reduceMotion()) return;
  face.querySelectorAll(".bit").forEach(b => b.remove());
  FX_BITS[m].forEach((c, k, a) => {
    const b = document.createElement("span"); b.className = "bit"; b.textContent = c;
    const ang = (k / a.length) * Math.PI * 2 - Math.PI / 2, r = m === "alert" ? 0 : 46;
    b.style.setProperty("--dx", Math.round(Math.cos(ang) * r) + "px"); b.style.setProperty("--dy", Math.round(Math.sin(ang) * r - (m === "alert" ? 40 : 0)) + "px");
    b.style.animationDelay = k * 40 + "ms";
    face.append(b); setTimeout(() => b.remove(), 1100);
  });
}

// 本編は各WAVEの待ち行列から、受け持てる分だけ予兆に移す。
// 既存のスケジュールを追記式にして敵の番号・図鑑・ログの対応を保つ。
const stars = store.get("missionStars", {});
const practice = store.get("encounterPractice", {});
function learn(key, result) {
  if (S.st.tutorial) return;
  const rec = practice[key] ||= { seen:0, misses:0 };
  if (result === "seen") rec.seen++;
  else rec.misses = result === "guard" ? 0 : rec.misses + 1;
  store.set("encounterPractice", practice);
}
function helpFor(key) {
  const rec = practice[key];
  if (!rec || rec.misses >= 2 || rec.seen < 2) return 2;
  return rec.seen === 2 ? 1 : 0;
}
function buildSchedule(st) {
  return st.tutorial ? st.spawns.map(sp => ({...sp})) : [];
}
function enemyLine(keys) {
  return keys.map(k => '<span class="wave-foe">' + foeHead(k,36) + esc(D.enemies[k].name) + '</span>').join(' ');
}
const waveName = (st,i) => st.boss ? ["第1形態・侵入","第2形態・偽の電話","第3形態・AI流出"][i] : "のこり " + clock(Math.max(0, st.time - (S.t || 0)));
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}
// 本番の進み方：制限時間を守り切ればクリア。
// 時間をWAVEの数で区切り、区切りごとに新しい敵が加わる（予算＋2）。それまでに出た敵も、時間内は何度でもランダムにやって来る
function startWave(index) {
  const st = S.st;
  S.wave = index;
  // 新しく加わる敵は先に来る（順番はランダム）。そのあとは、出てきた敵の中からランダム
  S.waiting = shuffle(st.waves[index].slice());
  S.pool = st.waves.slice(0, index + 1).flat();
  S.sel = null;
  S.mapNote = "";
  S.waveBlocks = 0;
  S.aiLive = !!st.boss && index === 2;
  if (S.aiLive) { meet(st.boss); learn(st.boss,"seen"); }
  if (index) S.budget = Math.min(R.budgetMax,S.budget + 2);
  S.dirty = S.mapDirty = true;
  fillWave();
}
// 予兆の間隔：始めはゆっくり、時間がたつほど短くなる（data.js の rules.spawnGap ＝ [始め, 終わり] 秒、＋0〜2秒のゆらぎ）
// rules.v2.rush：真ん中あたりの10秒は「ラッシュ」。予兆がつづけて来る
const rushAt = () => S.st.time * 0.55;
const inRush = () => V2.rush && !S.st.tutorial && S.t >= rushAt() && S.t < rushAt() + 10;
function spawnGap() {
  if (inRush()) return 1 + Math.random();
  const [a, b] = R.spawnGap || [5, 2.5], p = Math.min(1, S.t / S.st.time);
  return a + (b - a) * p + Math.random() * 2;
}
// 敵が来る入口を決める。同じ場所にばかり来ると、守りを1か所に置き直すだけで済んでしまうので、
// 入口を選べる敵（合鍵・ひび・人質）は、予兆が少ない入口と、直前とは別の入口を優先してランダムに選ぶ
const CRACKABLE = ["web", "mail"];
function entryFor(enemy) {
  const st = S.st, attack = D.attacks[enemy], kind = D.enemies[enemy].kind;
  const fixed = node(attack.at) ? attack.at : st.nodes.find(n => n.kind === "entrance").id;
  let cand = [];
  if (kind === "key") cand = CRACKABLE.filter(id => node(id)); // 合鍵はログインできる入口（サイトとメール）
  if (kind === "crack" || kind === "ransom") {
    const cracked = CRACKABLE.filter(id => S.cracks.has(id) && node(id));
    cand = cracked.length ? cracked : CRACKABLE.filter(id => node(id));
  }
  if (cand.length < 2) return cand[0] || fixed;
  const pending = S.spawns.filter((sp, i) => !S.done.has(i));
  const load = id => pending.filter(sp => sp.at === id).length;
  const last = S.spawns.at(-1)?.at;
  const min = Math.min(...cand.map(load));
  let best = cand.filter(id => load(id) === min);
  if (best.length > 1) best = best.filter(id => id !== last);
  return best[Math.floor(Math.random() * best.length)];
}
// Adaption で学習したモデルが書いた文（js/ai_text.js）。ないときは何も出さない
const AI = window.LL_AI || { hints: [], advice: [] };
const pickOne = l => l.length ? l[Math.floor(Math.random() * l.length)] : null;
// 予兆に添える「町の声」：同じ敵・同じステージ・同じ入口の文を優先する
function aiHint(enemy, at) {
  // rules.v2.aiNoRepeat：同じ文は1ステージに1回まで（本番が長くなって、同じ文がくり返し出ないように）
  const same = AI.hints.filter(h => h.enemy === enemy && h.stage === S.st.id && (!h.places || !h.places.length || h.places.includes(S.st.id)) && !(V2.aiNoRepeat && S.aiUsed && S.aiUsed.has(h.text)));
  const h = pickOne(same.filter(h => h.at === at)) || pickOne(same.filter(h => !h.at));
  if (h && S.aiUsed) S.aiUsed.add(h.text);
  return h ? TERMS.ai(h.text) : ""; // モデルの文はそのまま。表示のときだけ呼び名を合わせる
}
// ゲームオーバーのときのアオイ先輩のひとこと：負けた理由と最後に漏らした敵が同じ文を優先する
function aiAdvice(reason, enemy) {
  // ほかのステージの場所が出てくる文は使わない
  const r = AI.advice.filter(a => a.reason === reason && (!a.places || !a.places.length || a.places.includes(S.st.id)));
  const e = r.filter(a => a.enemy === enemy);
  const a = pickOne(e.filter(a => a.stage === S.st.id)) || pickOne(e) || pickOne(r);
  return a ? TERMS.ai(a.text) : ""; // モデルの文はそのまま。表示のときだけ呼び名を合わせる
}
function fillWave() {
  const st = S.st;
  // 壁で閉じこめている敵は数えない（閉じこめたままにして、次の敵が来なくなるのを防ぐ）
  const occupied = S.spawns.length - S.done.size + S.reqs.length + S.enemies.filter(en => !walledIn(en)).length +
    Number(S.aiLive && !S.globals.has("airule"));
  const limit = st.cap - occupied;
  for (let i=0; i<limit; i++) {
    if (!S.waiting.length) {
      const pool = S.pool.slice();
      if (st.boss && S.wave > 0 && S.bossHp > 0) pool.push("narisuma", "narisuma"); // ボスが残っている間は、偽の電話が来やすい
      S.waiting.push(pool[Math.floor(Math.random() * pool.length)]);
    }
    const enemy = S.waiting[0], attack = D.attacks[enemy];
    const at = entryFor(enemy);
    const prev = S.spawns.at(-1);
    const time = Math.max(S.t + warnSec() + Math.random() * 2, (prev?.time ?? -10) + spawnGap());
    if (time > st.time - 1) break; // 時間切れまでに着かない敵は出さない
    S.waiting.shift();
    S.spawns.push({enemy, at, time, hint:attack.hint, ai:aiHint(enemy, at), help:helpFor(enemy)});
    S.dirty = true;
  }
}
function waveProgress() {
  const st = S.st;
  if (S.t >= st.time) return finish(); // 制限時間を守り切った
  if (V2.rush && !S.rushShown && S.t >= rushAt()) { S.rushShown = true; waveToast("ラッシュ！", "10秒間、予兆がつづけて来るよ"); }
  const phase = Math.min(st.waves.length - 1, Math.floor(S.t / (st.time / st.waves.length)));
  if (phase > S.wave) {
    // 止めずに次の区切りへ。説明は練習とステージ前の説明で済ませる
    if (st.boss) waveToast(waveName(st,phase), phase === 2 ? "偽の依頼を見破り、社外AIへの流出も止めよう。" : "");
    else waveToast("新しい敵が加わった", "予算＋2");
    startWave(phase);
    return;
  }
  fillWave();
}
function waveToast(title, sub) {
  let el = $("waveToast");
  if (!el) { el = document.createElement("div"); el.id = "waveToast"; el.setAttribute("aria-live","polite"); document.body.append(el); }
  el.innerHTML = `<b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}`;
  el.classList.remove("show"); void el.offsetWidth; el.classList.add("show");
}
function renderMission() {
  const st = S.st, el = $("mission");
  el.hidden = !!st.tutorial;
  if (el.hidden) return;
  const pending = S.spawns.filter((sp,i) => !S.done.has(i));
  // 本番はランダムなので、まだ予兆が出ていない敵は見せない（右の予兆欄と同じものだけ出す）
  const queue = upcoming().pending.map(x => x.s.enemy).slice(0,3);
  const boss = st.mid || st.boss;
  const hp = st.mid ? 3-S.midHits : S.bossHp;
  const target = st.mid ? "ヒトジチ　あと" + hp + "回" :
    st.boss ? ["侵入をしのぐ","偽の電話を見破る","本人確認 ＋ AI流出阻止"][S.wave] : st.goal;
  el.classList.toggle("boss-wave",!!boss);
  $("missionGoal").textContent = "★ " + target;
  $("waveIndex").textContent = waveName(st,S.wave);
  $("waveNext").textContent = (queue.length ? "予兆あり　" + queue.map(k=>D.enemies[k].name).join("・") : "予兆なし　次の予兆を待とう");
  const badge = $("bossStatus");
  badge.hidden = !boss;
  if (boss) {
    const max = st.mid ? 3 : D.enemies[boss].hp;
    const next = pending.find(sp=>sp.enemy === boss);
    const countdown = next ? "・あと" + Math.ceil(next.time - S.t) + "秒" : "";
    badge.innerHTML = foeHead(boss,36) + (st.mid ? "中ボス" + countdown : "ミラージュ") +
      ' <span aria-label="残り'+hp+'">' + "◆".repeat(hp) + "◇".repeat(max-hp) + '</span>';
  }
}

// opts: 練習のあとに本番を始めるとき（練習で会った敵と試した守りを渡す。飛ばしたときは {}）
function newStage(idx, opts) {
  brief = null;
  if ($("says")) $("says").replaceChildren(); // 前のステージの「ひとこと」を残さない
  const real = D.stages[idx], keys = drillKeys(idx);
  const drill = !opts && !real.tutorial && (keys.length > 0 || drillUlts(idx).length > 0) && (CFG.tutorial === "always" || !drilled.has(real.id));
  const st = drill ? { ...real, name: (isTutShop(idx) ? "チュートリアル：" : "練習：") + real.place, tutorial: true, drill: true, time: 9999, spawns: [], crackEvery: 0, boss: null } : real;
  S = {
    idx, st, wave:0, midHits:0, aiLive:false, t: 0, info: R.info, work: R.work, budget: R.budgetStart, bAcc: 0,
    spawns: buildSchedule(st),
    placed: {}, globals: new Set(), timers: { patch: {}, train: {}, test: 0 },
    cracks: new Set(), enemies: [], frozen: new Set(), active: {}, skill: {}, ultUsed: {}, ultLock: {},
    log: [], leaked: 0, done: new Set(), reqs: [], over: false, sel: null,
    bossHp: st.boss ? D.enemies[st.boss].hp : 0, aiAcc: 0, aiBlocked: false,
    avail: unlockedUpTo(idx), ults: ultsUpTo(idx), fx: [], fxNode: null, results: {}, readyAt: {}, introduced: new Set(), explained: new Set(), queue: [], tut: st.tutorial ? 0 : -1, userPause: false, mapNote: "", nextCrack: st.crackEvery || 0, dirty: true
  };
  st.nodes.forEach(n => (S.placed[n.id] = []));
  S.aiUsed = new Set();
  if (drill) { S.script = buildDrill(idx, keys); S.budget = R.budgetMax; }
  else if (st.tutorial && V2.tutorial && D.tutorialV2) S.script = TUT_ONCE && D.tutorialOnceEnd ? D.tutorialV2.slice(0, -1).concat([D.tutorialOnceEnd]) : D.tutorialV2; // 新しいチュートリアルの台本
  S.feeAcc = 0; S.feePaid = 0; S.dropped = 0;
  if (!st.tutorial && carrySave && carrySave.idx === idx && carrySave.n > 0) {
    S.budget = Math.min(R.budgetMax, S.budget + carrySave.n);
    addLog("info", `前のステージで残した予算から ${carrySave.n} を持ち越した。`);
  }
  if (!st.tutorial && carrySave && carrySave.idx !== idx) carrySave = null; // やり直しでは同じ分を持ち越す
  if (opts && opts.met) { opts.met.forEach(k => S.introduced.add(k)); opts.acts.forEach(a => { S.explained.add(a); taught.add(a); }); }
  if (!st.tutorial) startWave(0);
  if (!st.tutorial && cleared.has("hostage") && S.ults.has("restore")) S.skill.backup = R.skillToAwaken;
  if (st.crackEvery) addCracks();
  if (drill) addLog("info", "練習中：新しい守りを一つずつ試してみよう。ここでは情報が漏れても負けにならず、維持費やクールタイムもかからない。");
  else if (carryLeak > 0 && idx > 1) addLog("info", `前のステージで漏れた情報（${carryLeak}）が、この町のどこかで悪用されようとしている。漏洩は一度で終わらない。`);
  if (!drill) addLog("info", st.intro + (st.tutorial ? (TUT_ONCE ? "　守りのコマンドを1つずつ試そう。" : `　${st.time}秒間守ろう。`) : "　" + st.goal));
  closeModal();
  $("title").hidden = true; $("game").hidden = false;
  showTut();
  drawMap(); renderSide();
  if (V2.startCard && !st.tutorial) startCard(idx, !!(opts && opts.noBrief)); // 体験と本番の区切り。ボタンを押すまで時間は止まる
  else if (V2.oneThing && V2.softTips && !st.tutorial) aoiBrief(idx); // 説明画面は出さず、遊びながら先輩AOIが短くしゃべる
  else if (!st.tutorial && !(opts && opts.noBrief)) stageBriefing(idx); // チュートリアルのすぐあとは、説明を出さずにそのまま本番スタート
}

// ステージ前の練習：そのステージで新しく使える守りを、ゲームの中で一回ずつ試す（D.drills）
// rules.v2.tutorialFirst：新しい形の記録は別のキー（waveTry）に残す。前の形で遊んだ記録は引き継がず、全員がステージ1から一度チュートリアルを体験する
const DRILL_KEY = V2.tutorialFirst ? "waveTry" : "waveDrills";
const drilled = new Set(store.get(DRILL_KEY, []));
// そのステージで新しく覚醒できるようになる必殺技（練習で一度押してみる）
// data.js の rules.drillUlts を false にすると、必殺技の練習をやめて前の形（守りの練習だけ）に戻る
const drillUlts = idx => R.drillUlts === false ? [] : (D.stages[idx].ults || []).filter(u => D.ultimates[u] && ultSrc(u));
const drillKeys = idx => {
  const st = D.stages[idx], DR = D.drills || {};
  const pre = isTutShop(idx) ? (D.stages.find(s => s.tutorial)?.unlock || []).filter(id => DR[id]) : []; // チュートリアルで最初の守りも体験する
  return [...pre, ...(st.unlock || []).filter(id => DR[id] && !pre.includes(id)), ...Object.keys(DR).filter(k => DR[k].stage === st.id)];
};
// 技名（大きく出す）と、何をするかの言葉（小さく出す）
const sk = a => a.skill || a.name;
const nm = a => a.skill ? `「${a.skill}」（${a.name}）` : `「${a.name}」`;
const drillName = k => k === "verify" ? VF.skill : sk(ACT[k]);
function drillPage(k, i, n) {
  const d = D.drills[k], foe = d.enemy || d.boss, e = D.enemies[foe], a = ACT[k];
  const how = k === "verify" ? `電話のカードで「${VF.skill}」を押す` : isGlobal(a) ? `${nm(a)}のボタンを押す（場所は選ばない）` : `${nm(a)}を選んで、マップの「${node(d.place).name}」をタップして置く`;
  return `<h4>練習 ${i} / ${n}</h4>${foeIntro(foe, 110)}
    <p><b>このパターン：</b>${esc(d.sign)}</p>
    <p><b>使う守り：</b><span class="term">${esc(drillName(k))}</span><small>（${esc(k === "verify" ? VF.name : a.name)}）</small><br>${esc(k === "verify" ? VF.desc : a.desc)}</p>
    <p><small>${esc(how)}</small></p>`;
}
// 本番の流れ（以前はWAVEの合間に止めて説明していた内容）。練習の最後に見せる
function flowPage(idx) {
  const st = D.stages[idx], all = [...new Set(st.waves.flat().concat(st.boss ? [st.boss] : []))];
  const fresh = all.filter(k => !seenBefore(idx).has(k));
  return `<h4>本番の流れ</h4><h3>${esc(st.name)}</h3>
    <p class="wave-line">${enemyLine(all)}</p>
    ${fresh.length ? '<p class="term">初登場　' + fresh.map(k => esc(D.enemies[k].name)).join('・') + '</p>' : ''}
    <ul class="notes"><li>制限時間 ${clock(st.time)} のあいだ、情報と業務を残して守り切ればクリア。</li>
    <li>本番では途中で止まらない。同じ敵も何度でもやって来て、どの敵がいつ来るかは毎回ランダム。時間がたつほど間隔が短くなる。</li>
    <li>予兆が出たら、パターンを見分けて必要な守りを選ぼう。</li>
    <li>時間がたつと新しい敵が加わり、そのたびに予算が＋2（上限あり）。</li>
    ${st.boss ? "<li>ボスの最後の形態では、偽の依頼を見破り、社外AIへの流出も止めよう。</li>" : ""}</ul>`;
}
// rules.v2.drill：ためしステージ。読むページを減らし、1回目は案内つきで置き、2回目は自分で予兆を見て守る
const firstLine = t => (t.match(/^[^。！]*[。！]/) || [t])[0];
// 「この予兆なら、この守り」の一覧。ults を渡すと必殺技の行も足す（ultLabel：左に出す言葉）
const pairsList = (keys, ults, ultLabel) => `<ul class="pairs">${keys.map(k => `<li><span>${esc(D.drills[k].sign)}</span><b>${esc(drillName(k))}</b></li>`).join("")}${ults.map(u => `<li><span>${esc(ultLabel(D.ultimates[u]))}</span><b>${esc(sk(D.ultimates[u]))}</b></li>`).join("")}</ul>`;
const pinchLabel = U => `ピンチのとき（${firstLine(U.desc)}）`;
function buildTry(idx, keys) {
  const st = D.stages[idx], ults = drillUlts(idx), steps = [];
  const names = keys.map(k => k === "verify" ? `「${VF.skill}」` : `「${drillName(k)}」`).concat(ults.map(u => `必殺技「${sk(D.ultimates[u])}」`));
  const tut = isTutShop(idx);
  // rules.v2.oneThing：最初の説明画面は出さず、先輩AOIのひとことで始めて、すぐさわる
  if (V2.oneThing) steps.push({ wait: "auto", sec: 3, text: tut ? "ようこそ！先輩のアオイだよ。守りのコマンドを1つずつ、さわって覚えよう！" : "新しい守りが使えるようになったよ。本番の前に、さわってみよう！" });
  else steps.push({ wait: "pages", pages: [`<h4>${tut ? "チュートリアル" : "ためしステージ"}</h4><h3>${esc(st.place)}</h3><p>${tut ? "ようこそ、見習いホワイトハッカーさん。先輩のアオイだよ。守りのコマンドを1つずつ体験しよう。終わったら、そのまま本番だ！" : "新しい守りを、本番の前にさわってみよう。"}</p>
    <p class="term">${names.map(esc).join("　")}</p><p><small>ここでは負けない。維持費もクールタイムもない。</small></p>`],
    lastRow: `<button class="ok" id="dGo">ためしてみる</button><button id="dSkip" ${drilled.has(st.id) ? "" : "hidden"}>飛ばして本番へ</button>` });
  let leakTold = false;
  keys.forEach(k => {
    const d = D.drills[k], e = D.enemies[d.enemy || d.boss], name = drillName(k);
    if (k === "verify") {
      steps.push(V2.aoiDo ? { setup: k, wait: "block", text: `「${e.name}」の電話が来る！`, do: `カードの「${VF.skill}」を押す` }
        : { setup: k, wait: "block", text: `「${e.name}」の電話が来る！カードの「${VF.skill}」を押そう。` });
    } else {
      const where = d.place ? `「${st.nodes.find(x => x.id === d.place).name}」へ！` : "ボタンを押すだけ！";
      const pl = d.place && st.nodes.find(x => x.id === d.place).name;
      // 呼び名を LEAK にしたとき（rules.v2.leakLockNames）は、チュートリアルで最初の敵が出た瞬間に、LEAK が何かをひとことだけ言う
      const leakWord = TERMS.on && tut && !leakTold ? (leakTold = true, " LEAKは、敵が来るサインだよ。") : "";
      steps.push(V2.aoiDo ? { setup: k, wait: "place:" + k, only: [k], at: d.place, text: `「${e.name}」が来る！${leakWord}`, do: pl ? `「${name}」を「${pl}」に置く` : `「${name}」を押す` }
        : { setup: k, wait: "place:" + k, only: [k], at: d.place, text: `「${e.name}」が来る！「${name}」を${d.place ? where : "使おう。" + where}` });
      if (!d.noBlock) steps.push({ wait: "block", text: V2.aoiDo ? "見てて！" : "時間が動くよ。見てて！" });
    }
    steps.push({ wait: "auto", sec: 3, text: (d.noBlock ? "" : "止めた！") + firstLine(d.after) });
    // 2回目：案内なしで、自分で予兆を見て守る（止められなかったら、もう一度）
    if (!tut && !V2.tryOnce && !d.noBlock && k !== "verify" && !d.boss) steps.push({ setup: k, wait: "block", free: true, text: `今度は自分で！予兆を見て「${name}」で守ろう。` });
  });
  ults.forEach(u => {
    const U = D.ultimates[u], src = ultSrc(u);
    steps.push(V2.aoiDo ? { ult: src, wait: "ult:" + src, text: `新しい必殺技「${sk(U)}」！`, do: "右の必殺技ボタンを押す" }
      : { ult: src, wait: "ult:" + src, text: `新しい必殺技「${sk(U)}」！右の必殺技ボタンを押してみて。` });
    steps.push({ wait: "auto", sec: 3.5, text: `発動！${firstLine(U.desc)}` });
  });
  const all = [...new Set(st.waves.flat().concat(st.boss ? [st.boss] : []))];
  if (V2.oneThing) { // まとめの画面は出さず、ひとことのあと、そのまま本番スタート（対応表は「守りの対応表」でいつでも見られる）
    steps.push({ wait: "auto", sec: 3, end: true, text: tut ? "チュートリアル完了！ ここから本番。予兆が出たら、今の守りで止めよう！" : "ばっちり！ ここから本番だよ。" });
    return steps;
  }
  if (tut || V2.tryOnce) { // 体験の完了：覚えた守りと本番の目標を1枚で見せて、そのまま本番スタート
    steps.push({ wait: "pages", pages: [`<h4>${tut ? "チュートリアル完了" : "体験おわり"}</h4><h3>${tut ? "守りのコマンドを覚えた！" : "この予兆なら、この守り"}</h3>
      ${pairsList(keys, tut ? [] : ults, pinchLabel)}
      ${V2.oneThing ? `<p class="realhead">次は本番　<small>制限時間 ${clock(st.time)}</small></p>${more((tut ? "" : `<p class="wave-line">${enemyLine(all)}</p>`) + `<p>${esc(st.goal || "")}。本番は止まらずに敵が来て、負けるとやり直し。この表は「守りの対応表」でいつでも見られる。</p>`)}`
      : `${tut ? "" : `<p class="wave-line">${enemyLine(all)}</p>`}
      <p class="realhead">次は本番　<small>${esc(st.goal || "")}。制限時間 ${clock(st.time)}。止まらずに敵が来て、負けるとやり直し。</small></p>`}`],
      lastRow: `<button class="ok" id="dGo">本番スタート</button>`, end: true });
    return steps;
  }
  steps.push({ wait: "pages", pages: [`<h4>早見カード</h4><h3>この予兆なら、この守り</h3>
    ${pairsList(keys, ults, pinchLabel)}
    <p class="wave-line">${enemyLine(all)}</p>
    <p><small>本番は ${clock(st.time)}。止まらずに敵が来るよ。早見カードは「守りの対応表」でいつでも見られる。</small></p>`],
    lastRow: `<button class="ok" id="dGo">本番を始める</button>`, end: true });
  return steps;
}
function buildDrill(idx, keys) {
  if (V2.drill) return buildTry(idx, keys);
  const st = D.stages[idx], ults = drillUlts(idx), n = keys.length + ults.length, steps = [];
  steps.push({ wait: "pages", pages: [`<h4>本番の前に：守りの練習</h4><h3>${esc(st.name)}</h3>
    <p>このステージから、新しい守りが使えるようになる。本番の前に、ゲームの中で一回ずつ試してみよう。</p>
    <ul>${keys.map(k => `<li>${esc(k === "verify" ? `「${VF.skill}」` : nm(ACT[k]))}</li>`).join("")}${ults.map(u => `<li>必殺技${esc(nm(D.ultimates[u]))}</li>`).join("")}</ul><p><small>練習では情報が漏れても負けにならず、維持費やクールタイムもかからない。</small></p>`],
    lastRow: `<button class="ok" id="dGo">練習を始める</button><button id="dSkip" ${drilled.has(st.id) ? "" : "hidden"}>練習を飛ばして本番へ</button>` });
  keys.forEach((k, i) => {
    const d = D.drills[k], a = ACT[k], name = drillName(k);
    steps.push({ wait: "pages", pages: [drillPage(k, i + 1, n)] });
    if (k === "verify") steps.push({ setup: k, wait: "block", text: `時間を動かすよ。電話がかかってきたら、右に出るカードで「${VF.skill}」を押してみて。` });
    else {
      const where = d.place ? `マップの「${st.nodes.find(x => x.id === d.place).name}」をタップしてみて。` : "押してみて。";
      steps.push({ setup: k, wait: "place:" + k, only: [k], at: d.place, text: `右の予兆を見て。${d.sign.replace(/は$/, "")}、${k === "verify" ? `「${name}」` : nm(a)}の出番だ。「${name}」を${d.place ? "選んで、" + where : where}` });
      if (!d.noBlock) steps.push({ wait: "block", text: "時間を動かすよ。敵がどうなるか見ていて。" });
    }
    steps.push({ wait: "next", text: (d.noBlock ? "" : "止めた！") + d.after });
  });
  // 新しい必殺技：理解ゲージを満タンにしておき、ボタンを一度押してみる
  ults.forEach((u, i) => {
    const U = D.ultimates[u], src = ultSrc(u), from = src === "verify" ? `「${VF.skill}」` : nm(ACT[src]);
    steps.push({ wait: "pages", pages: [`<h4>練習 ${keys.length + i + 1} / ${n}　新しい必殺技</h4><h3>${esc(sk(U))}</h3>
      <p><small>${esc(U.name)}（現実では：${esc(U.real || "")}）</small></p>
      <p><b>効果：</b>${esc(U.desc)}</p>
      <p><b>覚醒のしかた：</b>本番で${esc(from)}を使って敵を${R.skillToAwaken}回止めると、理解ゲージがたまって押せるようになる。</p>
      ${R.ultCooldown ? `<p><b>使ったあと：</b>${R.ultCooldown}秒のクールタイムのあと、もう一度敵を${R.ultRecharge || R.skillToAwaken}回止めるとまた使える。何度も撃てないので、ピンチまで取っておこう。</p>` : ""}
      <p><small>練習では、最初から押せるようにしておくよ。</small></p>`] });
    steps.push({ ult: src, wait: "ult:" + src, text: `右下の必殺技ボタン「${sk(U)}」を押してみて。` });
    steps.push({ wait: "next", text: `発動！${U.desc}本番では、ここぞという場面で使おう。` });
  });
  steps.push({ wait: "pages", pages: [`<h4>練習のまとめ</h4><h3>このパターンなら、この守り</h3>
    ${pairsList(keys, ults, U => "必殺技：" + U.desc)}
    <p><b>本番で覚えておくこと</b></p>
    <ul class="notes"><li>敵はいくつも重なって来る。予兆から、どのパターンかを見分けよう。</li>
    <li>守りは一度敵を止めると外れる。また来たら置き直そう。</li>
    <li>置いている守りには、10秒ごとに維持費がかかる。敵が過ぎたら外して、予算を残そう。</li></ul>`, flowPage(idx)],
    lastRow: `<button class="ok" id="dGo">本番を始める</button>`, end: true });
  return steps;
}
// 練習の一場面を用意する（前の練習の守りや敵は片づける）
function drillSetup(k) {
  const d = D.drills[k], first = S.st.path[0];
  Object.keys(S.placed).forEach(id => (S.placed[id] = []));
  S.globals.clear(); S.enemies = []; S.frozen.clear(); S.cracks.clear(); S.reqs = [];
  S.timers = { patch: {}, train: {}, test: 0 }; S.active = {};
  S.spawns = []; S.done = new Set(); S.results = {}; S.readyAt = {}; S.tags = {}; S.tagN = 0;
  S.st.boss = d.boss || null; S.bossHp = d.boss ? D.enemies[d.boss].hp : 0; S.aiAcc = 0; S.aiBlocked = false;
  S.budget = R.budgetMax; S.sel = null; S.info = Math.max(S.info, 60); S.work = Math.max(S.work, 60);
  (d.cracks || []).forEach(id => S.cracks.add(id));
  Object.entries(d.pre || {}).forEach(([id, l]) => (S.placed[id] = [...l]));
  if (d.enemy) {
    const sp = D.attacks[d.enemy] || {};
    // ためしステージの2回目（自分で守る）は時間が止まらないので、予兆を読んで置けるだけの間をあける
    const lead = d.noBlock ? warnSec() + 6 : curTut() && curTut().free ? 8 : k === "verify" ? 2 : 3;
    S.spawns.push({ time: S.t + lead, enemy: d.enemy, at: d.at || first, hint: sp.hint || D.enemies[d.enemy].method });
  }
  S.mapDirty = S.dirty = true;
}
function endDrill(skip) {
  const idx = S.idx, keys = drillKeys(idx);
  drilled.add(D.stages[idx].id); store.set(DRILL_KEY, [...drilled]);
  $("tut").hidden = true;
  // チュートリアルと、tryOnce の体験のあとは説明を出さずにそのまま本番スタート（ボスの紹介があるステージは説明を出す）
  const noBrief = !skip && (isTutShop(idx) || (V2.drill && V2.tryOnce && !D.stages[idx].boss));
  newStage(idx, skip ? {} : { met: keys.map(k => D.drills[k].enemy || D.drills[k].boss), acts: keys, noBrief });
}

// そのステージまでに解放された守り（ステージの unlock を前から順に足していく）
function unlockedUpTo(idx) {
  const set = new Set();
  D.stages.slice(0, idx + 1).forEach(st => (st.unlock || []).forEach(a => set.add(a)));
  return set;
}
const avail = () => D.actions.filter(a => S.avail.has(a.id));
// そのステージまでに覚醒できるようになった必殺技（ステージの ults を前から順に足していく）
function ultsUpTo(idx) {
  const set = new Set();
  D.stages.slice(0, idx + 1).forEach(st => (st.ults || []).forEach(u => set.add(u)));
  return set;
}
const ultSrc = u => Object.keys(ULT_OF).find(s => ULT_OF[s] === u);

// ステージの前の説明：1枚ずつ、クリック・Enter・タップで進む
let brief = null;
// 敵キャラクターの絵（SVG）。体は共通で、顔と小物で見分ける
function foeArt(key, size, x, y) {
  const e = D.enemies[key], c = e.color;
  const pos = x === undefined ? "" : ` x="${x}" y="${y}"`;
  // 絵があればそれを使う（小さいときは文字なしのトークン）。敵の色で光らせて、暗い画面になじませる
  if (e.img) {
    const src = size <= 64 && e.token ? e.token : e.img;
    return `<svg${pos} width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true" style="flex:none;overflow:visible;filter:drop-shadow(0 0 ${size > 64 ? 8 : 3}px ${c})"><image href="${src}" width="100" height="100"/></svg>`;
  }
  const body = (fill, op) => `<path d="M18 94 Q14 46 50 16 Q86 46 82 94 Z" fill="${fill}" stroke="${c}" stroke-width="3" ${op ? `opacity="${op}"` : ""}/>`;
  const face = `<ellipse cx="50" cy="58" rx="22" ry="20" fill="#05080b"/>`;
  const eyes = (style) => ({
    round: `<circle cx="41" cy="56" r="4.5" fill="${c}"/><circle cx="59" cy="56" r="4.5" fill="${c}"/>`,
    sharp: `<path d="M34 52 L46 57 L34 59 Z M66 52 L54 57 L66 59 Z" fill="#ff3b5c"/>`,
    sleepy: `<path d="M35 57 h11 M54 57 h11" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`,
    smile: `<path d="M35 58 q5 -6 10 0 M55 58 q5 -6 10 0" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    slit: `<path d="M36 55 l10 3 M64 55 l-10 3" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`
  }[style]);
  const mouth = m => ({
    grin: `<path d="M42 67 q8 6 16 0" stroke="${c}" stroke-width="2.5" fill="none"/>`,
    open: `<ellipse cx="50" cy="69" rx="6" ry="5" fill="${c}" opacity=".8"/>`,
    flat: `<path d="M43 69 h14" stroke="${c}" stroke-width="2.5"/>`,
    fang: `<path d="M41 66 h18 l-3 5 -3 -4 -3 4 -3 -4 -3 4 z" fill="#e6fff8"/>`
  }[m]);
  let art = "";
  switch (key) {
    case "turibari": // 頭の釣り針と、ひらひらのエサ
      art = body("#0b1a26") + `<path d="M50 16 V6 q0 -4 6 -4 q8 0 8 9 q0 8 -7 8 q-5 0 -6 -5" stroke="${c}" stroke-width="3" fill="none"/><path d="M57 21 l6 8 l-8 -1 z" fill="#ffd23f"/>` + face + eyes("round") + mouth("grin"); break;
    case "kaginusumi": // 頭の鍵と、目元のマスク
      art = body("#1c1408") + `<circle cx="50" cy="9" r="6" fill="none" stroke="#ffd23f" stroke-width="3"/><path d="M50 15 V24 M50 20 h4" stroke="#ffd23f" stroke-width="3"/>` + face + `<rect x="28" y="50" width="44" height="12" rx="5" fill="${c}"/>` + `<circle cx="41" cy="56" r="3.5" fill="#05080b"/><circle cx="59" cy="56" r="3.5" fill="#05080b"/>` + mouth("grin"); break;
    case "akeppa": // 開いた扉の体
      art = `<path d="M22 94 V40 Q22 18 50 18 Q78 18 78 40 V94 Z" fill="#240a0e" stroke="${c}" stroke-width="3"/><path d="M50 18 Q78 18 78 40 V94 H62 V36 Q62 26 50 22 Z" fill="${c}" opacity=".35"/>` + face + eyes("sleepy") + mouth("open"); break;
    case "sukima": // 体を走るひび
      art = body("#0f1a07") + face + eyes("slit") + mouth("grin") + `<path d="M30 30 l8 10 l-6 6 l10 12 l-4 8 l8 14" stroke="#ff3b5c" stroke-width="2.5" fill="none"/>`; break;
    case "hitojichi": // 南京錠と鎖
      art = body("#170a24") + face + eyes("sharp") + mouth("fang") + `<path d="M34 82 q16 -10 32 0" stroke="#9aa" stroke-width="3" stroke-dasharray="4 3" fill="none"/><rect x="40" y="78" width="20" height="16" rx="2" fill="${c}"/><path d="M44 78 v-5 a6 6 0 0 1 12 0 v5" stroke="${c}" stroke-width="3" fill="none"/>`; break;
    case "uchigawa": // 半分すけた体と、社員証
      art = body("#1a1a1a", ".6") + face + eyes("smile") + mouth("flat") + `<rect x="56" y="76" width="16" height="12" rx="2" fill="#e6fff8"/><rect x="58" y="78" width="5" height="5" fill="${c}"/><path d="M64 79 h6 M58 85 h12" stroke="#4a4a4a" stroke-width="1.5"/>`; break;
    case "narisuma": // 顔の半分が仮面
      art = body("#22060f") + face + `<path d="M50 38 Q28 40 28 58 Q30 76 50 78 Z" fill="#f4e9ee"/><path d="M36 56 q5 -5 10 0" stroke="#22060f" stroke-width="3" fill="none"/><path d="M38 68 q6 4 12 0" stroke="#22060f" stroke-width="2" fill="none"/><circle cx="59" cy="56" r="4.5" fill="${c}"/>`; break;
    case "okiwasure": // ねむそうな目と、置き忘れたかばん
      art = body("#121820") + face + eyes("sleepy") + mouth("open") + `<text x="70" y="26" font-size="14" font-weight="700" fill="${c}">z</text><text x="80" y="14" font-size="10" font-weight="700" fill="${c}">z</text><rect x="64" y="80" width="20" height="14" rx="2" fill="#39c6ff" opacity=".7"/><path d="M69 80 v-4 h10 v4" stroke="#39c6ff" stroke-width="2" fill="none"/>`; break;
    case "mirage": // ずれて重なる体（偽物）と王冠
      art = `<g opacity=".45" transform="translate(-6 0)">${body("none")}</g><g opacity=".45" transform="translate(6 0)">${body("none").replace(c, "#39c6ff")}</g>` + body("#200614") + `<path d="M36 20 l5 -10 l9 8 l9 -8 l5 10 z" fill="#ffd23f"/>` + face + eyes("sharp") + mouth("grin") + `<rect x="26" y="44" width="48" height="3" fill="#39c6ff" opacity=".6"/>`; break;
    default:
      art = body("#111") + face + eyes("round") + mouth("flat");
  }
  return `<svg${pos} width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true" style="flex:none;overflow:visible">${art}</svg>`;
}
const foePortrait = (key, size) => { const c = D.enemies[key].color; return `<div style="flex:none;width:${size}px;height:${size}px;display:grid;place-items:center;border:1px solid ${c};background:radial-gradient(circle at 50% 55%, ${c}40, #05080b 70%), repeating-linear-gradient(0deg, #ffffff08 0 1px, transparent 1px 4px);box-shadow:0 0 18px ${c}55, inset 0 0 18px #000">${foeArt(key, Math.round(size * 0.9))}</div>`; };
// 敵の紹介の頭：絵と名前、ひとこと（練習・ボス登場・新しい敵のページで使う）
const foeIntro = (key, size) => { const e = D.enemies[key]; return `<div style="display:flex;gap:16px;align-items:center">${foePortrait(key, size)}<div><h3>${esc(e.name)}</h3><p>${esc(e.quote || "")}</p></div></div>`; };
const foeHead = (key, size) => `<span style="display:inline-block;vertical-align:middle;margin-right:6px">${foeArt(key, size)}</span>`;

// 出会った敵（図鑑に記録）
const metFoes = new Set(store.get("foes", []));
function meet(key) { if (!metFoes.has(key)) { metFoes.add(key); store.set("foes", [...metFoes]); } }

// 必要になった瞬間に出す説明（ゲーム中に一度だけ）
const shownTips = new Set();
const taught = new Set(); // きっかけで説明した守り（ゲーム中に一度だけ）
// ===== 止めない「ひとこと」と先輩のメモ（rules.v2.softTips） =====
// ゲームを止めずに、画面のはしに数秒だけ出す。押すと、くわしい説明（ここだけゲームが止まる）
const AOI_FACE = `<svg viewBox="0 0 60 60" aria-hidden="true">${AOI_HEAD}${AOI_EYES}</svg>`; // rules.v2.aoiStyle がないときの顔
// 先輩アオイの説明（tips）のうち、同じ内容を短い「ひとこと」（data.js の says）で出すもの
const SAY_OF = { leak: "info", lowWork: "work", spent: "spent" };
const MEMO_ON = !!(V2.softTips || V2.tutorial);
const saidOnce = new Set(); // ページを開いている間、同じひとことは1回だけ
function say(text, head, more, foe) {
  if (!V2.softTips) return;
  let box = $("says");
  if (!box) { box = document.createElement("div"); box.id = "says"; box.setAttribute("aria-live", "polite"); if (V2.aoiLog && $("feed")) $("feed").before(box); else document.body.append(box); }
  // ひとこと自体は押せない（下のマップを押すじゃまをしない）。「くわしく」だけ押せる
  const el = document.createElement("div");
  el.className = "say";
  if (V2.aoiAnim && !foe) el.dataset.mood = aoiMood(text);
  el.innerHTML = `<span class="sface">${foe ? foeArt(foe, 44) : V2.aoiStyle ? `<svg viewBox="0 0 60 60" aria-hidden="true">${AOI_FACES[aoiMood(text)]}</svg>` : AOI_FACE}</span><span><b>先輩アオイ</b>${V2.bigSay ? esc(text).replace(/「([^」]+)」/g, "<em>$1</em>") : esc(text)}${more ? '<button type="button">くわしく ▶</button>' : ""}</span>`;
  if (more) el.querySelector("button").onclick = () => { el.remove(); memoPage(head || text, more); };
  box.prepend(el);
  while (box.children.length > (V2.bigSay ? 1 : 2)) box.lastChild.remove();
  pop(el, 0);
  setTimeout(() => el.remove(), more ? 7000 : V2.bigSay ? 6000 : 5000);
}
function sayOnce(key, more) {
  if (!V2.softTips || !S || S.over || saidOnce.has(key) || !(D.says && D.says[key])) return;
  saidOnce.add(key); say(D.says[key], D.says[key], more);
}
// くわしい説明を1枚だけ見せる（閉じるとゲームにもどる）
function memoPage(head, text) {
  if (brief) return;
  brief = { pages: [`<h4>先輩アオイのメモ</h4><h3>${esc(head)}</h3><p>${esc(text)}</p>`], i: 0, goLabel: "続ける" };
  showBrief();
}
// 先輩のメモ：チュートリアルで省いた説明と、本番の説明をまとめて読める（タイトルと一時停止から）
function showMemo(ret) {
  const items = (D.memo || []).concat(Object.values(D.tips || {}), D.budgetTip ? [D.budgetTip] : [], V2.tutorialFirst ? D.stages.filter(x => x.briefing && !x.tutorial).map(x => ({ head: x.place + "のコツ", text: x.briefing })) : []);
  modal(`<h3>先輩のメモ</h3><p><small>遊びながら覚えたことを、ここでいつでも読み返せるよ。</small></p>
    <dl class="memo">${items.map(m => `<dt>${esc(m.head)}</dt><dd>${esc(m.text)}</dd>`).join("")}</dl>
    <div class="row"><button class="ok" id="mBack">もどる</button></div>`);
  $("mBack").onclick = () => (ret ? ret() : closeModal());
}
function tip(id, extra) {
  const T = D.tips && D.tips[id];
  if (!T || !S || S.st.tutorial || shownTips.has(id)) return;
  if (T.need && !S.avail.has(T.need)) return;
  shownTips.add(id);
  if (V2.softTips) { if (!SAY_OF[id]) say(T.head, T.head, T.text); return; } // 止めずに「ひとこと」で出す（同じ内容のひとことがあるものは sayOnce が出す）
  S.queue.push([`<h4>先輩アオイより</h4><h3>${esc(T.head)}</h3><p>${esc(T.text)}</p>`, ...(extra || [])]);
}
// 説明と、それに関係する守りのページ（守りはまだ説明していないときだけ）
function teach(id, act, head) {
  if (S.st.tutorial) return;
  if (V2.softTips) return tip(id);
  const before = S.queue.length; tip(id);
  const pg = S.st.tutorial || taught.has(act) ? [] : explainAct(act, head);
  if (pg.length) taught.add(act);
  if (!pg.length) return;
  if (S.queue.length > before) S.queue[S.queue.length - 1].push(...pg); else S.queue.push(pg);
}
// まだ説明していない守りのページ
function explainAct(id, head) {
  if (!ACT[id] || !S.avail.has(id) || S.explained.has(id)) return [];
  S.explained.add(id);
  return [actPage(ACT[id], head)];
}

// 前のステージまでに出てきた敵
function seenBefore(idx) {
  const set = new Set();
  D.stages.slice(0, idx).forEach(s => { (s.waves ? s.waves.flat() : s.spawns.map(sp=>sp.enemy)).forEach(key=>set.add(key)); if (s.boss) set.add(s.boss); });
  return set;
}
const KIND_JA = { entrance: "入口", desk: "机", shared: "共有の場所", vault: "金庫", exit: "出口", global: "全体（場所を選ばない）" };
const actPage = (a, head) => `<h4>${esc(head)}</h4><h3>${esc(sk(a))}${a.skill ? `<small style="display:block;font-size:14px;opacity:.75;margin-top:4px">${esc(a.name)}</small>` : ""}</h3><p>${esc(a.desc)}</p>
  <p class="term">置く場所：${esc(a.target.map(t => KIND_JA[t] || t).join("・"))}</p>`;
// その敵に効く守りのうち、このステージで新しく使えるもの
const newCounters = (st, key) => (st.unlock || []).filter(id => ACT[id] && D.enemies[key].block && D.enemies[key].block[id]);

// ステージの前：ステージの紹介と危険度。敵や守りの説明は、必要になった瞬間に出す
// ===== 練習と本番の区別（rules.v2.modeLabel）=====
// 今のモード：ためしステージ／チュートリアルの案内中／チュートリアルで自分で守る／本番
const MODES = {
  drill: { tag: "練習", sub: "ためしステージ・負けない" },
  guide: { tag: "練習", sub: "チュートリアル・案内中" },
  free: { tag: "練習", sub: "チュートリアル・自分で守る" },
  real: { tag: "本番", sub: "止まらない・負けるとやり直し" }
};
const modeOf = () => S.st.drill ? (isTutShop(S.idx) ? "guide" : "drill") : S.st.tutorial ? (curTut() || TUT_ONCE ? "guide" : "free") : "real";
function showMode() {
  const m = modeOf(), M = MODES[m];
  $("game").dataset.mode = m;
  let el = $("modeTag");
  if (!el) { el = document.createElement("span"); el.id = "modeTag"; $("stageName").before(el); }
  const html = `<b>${M.tag}</b>${esc(M.sub)}`;
  if (el.innerHTML !== html) el.innerHTML = html;
}
// 本番（または自分で守る時間）が始まる瞬間に、マップいっぱいに大きく知らせる
function modeBanner(title, sub, real) {
  if (!V2.modeLabel) return;
  const b = $("board"); if (!b) return;
  const el = document.createElement("div");
  el.className = "modebanner" + (real ? " real" : ""); el.setAttribute("role", "status");
  el.innerHTML = `<small>${real ? "START" : "YOUR TURN"}</small><b>${esc(title)}</b><span>${esc(sub)}</span>`;
  b.appendChild(el);
  setTimeout(() => el.remove(), reduceMotion() ? 1500 : 2600);
}
// 1画面1〜2点（rules.v2.oneThing）：残りの情報は「くわしく」に畳む
const more = (html, label) => html ? `<details class="more"><summary>${esc(label || "くわしく")}</summary>${html}</details>` : "";
function stageBriefing(idx) {
  if (V2.oneThing) return stageBriefing1(idx);
  const st = D.stages[idx];
  const lvN = st.level || 1, lvMax = (R.levels || []).length || 5;
  const pages = [
    `<h3>${esc(st.name)}</h3><p>${esc(st.intro)}</p><p class="term">目標　${esc(st.goal)}　制限時間 ${clock(st.time)}</p>
    <p>制限時間 ${clock(st.time)} のあいだ、情報と業務を残して守り切ればクリア。予兆と侵入は同時に最大${st.cap}件。<br>本番は途中で止まらない。同じ敵も何度でもやって来て、順番と予兆のタイミングは毎回ランダム。</p>
    <div class="wave-line">${enemyLine([...new Set(st.waves.flat().concat(st.boss || []))])}</div>
    <p>★ クリア　★ 情報70以上　★ 流出ゼロ</p>
     <p>危険度 <b class="term">${"★".repeat(lvN)}${"☆".repeat(Math.max(0, lvMax - lvN))}</b><br><small>${esc(levelOf(st).note || "")}</small></p>`
  ];
  // 最初から効いてくるボスと、特定の敵に結びつかない守りだけは、始める前に説明する
  if (st.boss && !seenBefore(idx).has(st.boss) && !S.introduced.has(st.boss)) {
    const e = D.enemies[st.boss];
    meet(st.boss);
    pages.push(`<h4>ボス登場</h4>${foeIntro(st.boss, 140)}<p><b>手口：</b>${esc(e.method)}<br>${esc(e.trait || "")}</p>`);
    newCounters(st, st.boss).filter(id => !S.explained.has(id)).forEach(id => { pages.push(actPage(ACT[id], "ボスに効く守り")); S.explained.add(id); });
  }
  if (st.briefing) pages[0] += `<p class="term">${esc(st.briefing)}</p>`;
  if (V2.modeLabel) pages[0] = `<p class="realhead">ここから本番　<small>練習はおしまい。止まらずに敵が来て、負けるとやり直し。</small></p>` + pages[0];
  const nu = (st.ults || []).filter(u => D.ultimates[u]);
  if (nu.length) pages[0] += `<p style="margin-top:14px"><b style="color:var(--gold)">新しく覚醒できる必殺技</b></p><ul class="pairs">${nu.map(u => { const s = ultSrc(u); return `<li><span>「${esc(s === "verify" ? VF.name : ACT[s].name)}」で敵を${R.skillToAwaken}回止める</span><b>${esc(sk(D.ultimates[u]))}</b></li>`; }).join("")}</ul>`;
  brief = { pages, i: 0, goLabel:"防衛を始める" };
  showBrief();
}

// ステージの始まり（rules.v2.oneThing）：説明画面を出さずに、すぐ遊べる。先輩AOIが「ひとこと」を1つずつ、間をあけて言う
// ルール（止まらない）は「本番スタート！」の大きな表示が伝える。★の条件はクリア画面、敵は予兆が出たときに紹介する
// 体験フェーズと本番の区切り（rules.v2.startCard）：文字は最小限。押した瞬間に本番の時間が動き出す
function startCard(idx, afterTry) {
  const st = D.stages[idx];
  brief = { pages: [`<p class="startcard"><small>${afterTry ? "体験おわり！" : esc(st.place)}</small><b>ここから本番</b><span>${esc(st.goal)}　制限時間 ${clock(st.time)}</span></p>`], i: 0,
    lastRow: `<button class="ok" id="sGo">本番スタート</button>`,
    bind() { $("sGo").onclick = () => { brief = null; closeModal(); if (V2.oneThing && V2.softTips) aoiBrief(idx, true); }; } };
  showBrief();
}
function aoiBrief(idx, noGoal) {
  const st = D.stages[idx], lines = [];
  const later = (sec, fn) => setTimeout(() => { if (S && S.st === st && !S.over) fn(); }, sec * 1000);
  if (!noGoal) lines.push(() => say(`${st.goal}！ ${clock(st.time)} 守りきれば勝ちだよ。`));
  if (st.boss && !seenBefore(idx).has(st.boss) && !S.introduced.has(st.boss)) {
    const e = D.enemies[st.boss];
    meet(st.boss);
    newCounters(st, st.boss).forEach(id => S.explained.add(id));
    lines.push(() => say(`ボスの「${e.name}」が来る！`, e.name, `${e.method}${e.trait ? "　" + e.trait : ""}`, st.boss));
  }
  if (st.briefing && !V2.tutorialFirst) { const f = firstLine(st.briefing); lines.push(() => say(f, f, f !== st.briefing ? st.briefing : "")); }
  lines.forEach((fn, k) => later(2 + k * 6, fn));
}

// ステージ前（1画面1〜2点）：ステージ名と「目標・制限時間」だけ。ルール・敵・★の条件・危険度・必殺技は「くわしく」へ
// ステージのコツ（st.briefing）は、始まってすぐ止めない「ひとこと」で出す
function stageBriefing1(idx) {
  const st = D.stages[idx];
  const lvN = st.level || 1, lvMax = (R.levels || []).length || 5;
  const nu = (st.ults || []).filter(u => D.ultimates[u]);
  const detail = `<p>情報と業務を残して守り切ればクリア。本番は途中で止まらず、同じ敵も何度でも来る。予兆と侵入は同時に最大${st.cap}件。</p>
    <div class="wave-line">${enemyLine([...new Set(st.waves.flat().concat(st.boss || []))])}</div>
    ${st.briefing ? `<p class="term">${esc(st.briefing)}</p>` : ""}
    <p>★ クリア　★ 情報70以上　★ 流出ゼロ</p>
    <p>危険度 <b class="term">${"★".repeat(lvN)}${"☆".repeat(Math.max(0, lvMax - lvN))}</b>　<small>${esc(levelOf(st).note || "")}</small></p>
    ${nu.length ? `<ul class="pairs">${nu.map(u => { const s = ultSrc(u); return `<li><span>「${esc(s === "verify" ? VF.name : ACT[s].name)}」で敵を${R.skillToAwaken}回止める</span><b>${esc(sk(D.ultimates[u]))}</b></li>`; }).join("")}</ul>` : ""}`;
  const pages = [`${V2.modeLabel ? '<p class="realhead">ここから本番</p>' : ""}<h3>${esc(st.name)}</h3>
    <p class="term">${esc(st.goal)}　制限時間 ${clock(st.time)}</p>${more(detail, "くわしく（ルール・敵・★の条件）")}`];
  // ボスは最初から効いてくるので、始める前に1枚だけ紹介する（顔と手口のひとことだけ）
  if (st.boss && !seenBefore(idx).has(st.boss) && !S.introduced.has(st.boss)) {
    const e = D.enemies[st.boss];
    meet(st.boss);
    const acts = newCounters(st, st.boss).filter(id => !S.explained.has(id));
    pages.push(`<h4>ボス登場</h4>${foeIntro(st.boss, 140)}
      ${more(`<p><b>手口：</b>${esc(e.method)}<br>${esc(e.trait || "")}</p>${acts.map(id => `<p><b>${esc(sk(ACT[id]))}</b>　${esc(ACT[id].desc)}</p>`).join("")}`, "くわしく（手口と効く守り）")}`);
    acts.forEach(id => S.explained.add(id));
  }
  brief = { pages, i: 0, goLabel: "防衛を始める", done: () => { if (st.briefing) setTimeout(() => say(st.briefing), 1500); } };
  showBrief();
}

// 予兆が初めて出た瞬間：ゲームを止めて、その敵と、効く新しい守りを説明する
function introCheck() {
  if (S.st.tutorial || brief || !$("modal").hidden) return;
  if (upcoming().pending.length >= 3) teach("crowd", "test", "予兆が重なったときの守り");
  if (S.work < 40) tip("lowWork");
  if (S.queue.length && (!document.querySelector("[data-banner]") || (S.spawns.length === S.done.size && !S.enemies.length && !S.reqs.length))) { brief = { pages: S.queue.shift(), i: 0, goLabel: "続ける" }; showBrief(); return; }
  const seen = seenBefore(S.idx);
  for (const x of upcoming().pending) {
    const key = x.s.enemy;
    if (S.introduced.has(key)) continue;
    S.introduced.add(key);
    const pages = [];
    if (!seen.has(key)) {
      const e = D.enemies[key];
      meet(key);
      pages.push(`<h4>新しい敵が近づいている！</h4>${foeIntro(key, 130)}
        <p><b>手口：</b>${esc(e.method)}<br>${esc(e.trait || "")}</p>
        <p class="term">やって来る場所：${esc(node(x.s.at).name)}（予兆 ${x.tag}）</p>`);
      if (e.kind === "spoof") pages.push(`<h4>この敵への守り方</h4><h3>${esc(VF.skill)}</h3><p>依頼が来たら「すぐ対応する」ではなく「${esc(VF.skill)}」を選ぼう。いつもの連絡先にかけ直せば、偽物だと見抜ける。</p>`);
    }
    newCounters(S.st, key).filter(id => !S.explained.has(id)).forEach(id => {
      pages.push(actPage(ACT[id], `${D.enemies[key].name}に効く、新しい守り`)); S.explained.add(id);
    });
    if (pages.length && V2.softTips) { // 止めずに、名前と効く守りだけを「ひとこと」で出す。押すとくわしい説明
      const e = D.enemies[key], fix = fixFor(key);
      say(`${D.says.newFoe}「${e.name}」には ${fix.split("、")[0]}`, e.name, `${e.method} ${e.trait || ""}　効く守り：${fix}`, key);
      continue;
    }
    if (pages.length) { brief = { pages, i: 0, goLabel: "続ける" }; showBrief(); return; }
  }
}

function showBrief() {
  const n = brief.pages.length, last = brief.i === n - 1;
  const back = brief.i > 0 ? `<button id="bBack">もどる</button>` : "";
  const row = last && brief.lastRow ? `<div class="row">${back}${brief.lastRow}</div>`
    : `<div class="row">${back}<button class="ok" id="bGo">${last ? brief.goLabel || "はじめる" : "次へ"}</button>
    <small style="align-self:center;opacity:.7">${brief.i + 1} / ${n}　クリック・Enter・タップで進む</small></div>`;
  modal(`<div id="bPage">${brief.pages[brief.i]}</div>${row}`);
  $("bPage").querySelectorAll("h3,h4,p,li,.town").forEach((el, k) => pop(el, Math.min(k, 8) * 90));
  // スコアの数字を 0 から数え上げる
  $("bPage").querySelectorAll("[data-score]").forEach(el => {
    const to = +el.dataset.score, t0 = performance.now();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const step = now => { const p = Math.min(1, (now - t0) / 900); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString(); if (p < 1 && el.isConnected) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  const ok = $("mbox").querySelector(".row button.ok"); if (ok) ok.focus();
  if (last && brief.bind) { brief.bind(); return; }
  $("bGo").onclick = ev => { ev.stopPropagation(); briefNext(); };
  if ($("bBack")) $("bBack").onclick = ev => { ev.stopPropagation(); brief.i--; showBrief(); };
}
function briefNext() {
  if (!brief) return;
  if (brief.i < brief.pages.length - 1) { brief.i++; showBrief(); }
  else if (brief.lastRow) { const b = $("mbox").querySelector(".row button.ok"); if (b) b.click(); }
  else { const d = brief.done; brief = null; closeModal(); if (d) d(); }
}
$("mbox").addEventListener("click", ev => { if (brief && !ev.target.closest("button, details, a")) briefNext(); });

const node = id => S.st.nodes.find(n => n.id === id);
const has = (nid, a) => (S.placed[nid] || []).includes(a);
const anyPlaced = a => Object.values(S.placed).some(l => l.includes(a));
const on = k => (S.active[k] || 0) > S.t;
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
// en: どの敵（uid）の出来事か。入り込んだ敵をあとで追い出したとき、振り返りで1行にまとめるのに使う
function addLog(type, text, term, en, extra) { S.log.push({ type, text, term, en, t: S.t, ...extra }); S.dirty = true; }

function addCracks() {
  if (on("zeroday")) return;
  // ひびは、ひびが入りうる入口（サイトとメール）のうち、パッチで守られていない所のどれか1つにできる。本番では場所がランダム
  const open = S.st.nodes.filter(n => CRACKABLE.includes(n.id) && !timerOn("patch", n.id) && !S.cracks.has(n.id));
  const pick = S.st.tutorial ? open.filter(n => n.id === "web") : open.length ? [open[Math.floor(Math.random() * open.length)]] : [];
  pick.forEach(n => S.cracks.add(n.id));
  if (S.cracks.size) teach("crack", "patch", "ひびに効く守り");
  S.mapDirty = true;
}

// ダメージエフェクト：攻撃された場所（S.fxNode）にポリゴンの破片を飛ばす
function hit(nodeId, type) {
  if (!S || !nodeId || !node(nodeId)) return;
  S.fx.push({ id: ++uid, n: nodeId, type, t: S.t, real: performance.now() });
}
const atNode = (nodeId, fn) => { const prev = S.fxNode; S.fxNode = nodeId; try { return fn(); } finally { S.fxNode = prev; } };

function ultBanner(u) {
  const b = $("board"); if (!b) return;
  const el = document.createElement("div");
  el.setAttribute("role", "status"); el.dataset.banner = "1";
  el.style.cssText = "position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);z-index:3;pointer-events:none;text-align:center;padding:14px 34px;background:linear-gradient(90deg,#ffd23f00,#ffd23fee 20%,#ff9f1cee 80%,#ff9f1c00);color:#1a1000;font-weight:800;white-space:nowrap";
  el.innerHTML = `<div style="font:700 13px var(--mono);letter-spacing:3px">ULTIMATE READY</div><div style="font-size:26px">必殺技「${esc(sk(D.ultimates[u]))}」解放！</div><div style="font-size:13px;opacity:.8">${esc(D.ultimates[u].name)}</div><div style="font-size:13px">右の［必殺技］から使える</div>`;
  b.appendChild(el);
  const kf = reduceMotion() ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0, transform: "translate(-50%,-50%) scaleX(.2)" }, { opacity: 1, transform: "translate(-50%,-50%) scaleX(1)", offset: .15 }, { opacity: 1, transform: "translate(-50%,-50%) scale(1.04)", offset: .8 }, { opacity: 0, transform: "translate(-50%,-50%) scale(1.1)" }];
  const anim = el.animate ? el.animate(kf, { duration: 2200, easing: "ease-out" }) : null;
  if (anim) anim.onfinish = () => el.remove(); else setTimeout(() => el.remove(), 2200);
}

function blocked(enemyKey, how, viaAction, quiet, en) {
  if (S.fxNode) hit(S.fxNode, "guard");
  const e = D.enemies[enemyKey];
  const GEN = { watch: `見張りが、潜んでいた${e.name}を見つけて追い出した。`, soc: "監視センターが、ネットワーク中の敵を見つけて追い出した。",
    encrypt: "金庫の中身が隠されていて、持ち出された情報は読めなかった。", split: `壁にはばまれて、${e.name}は奥へ進めない。まだ部屋の中にいる。`, sweep: "一斉パトロールが、設定ミスをまとめて見つけて直した。", zeroday: "緊急の更新でひびが全部ふさがれていて、入り込めなかった。", deepfake: "ディープフェイク検知が、偽の声と映像を見破った。" };
  const text = (e.block && e.block[how]) || GEN[how] || "守りが敵を止めた。";
  const term = (ACT[how] && ACT[how].term) || (D.ultimates[how] && D.ultimates[how].name) || (how === "verify" ? VF.term : "");
  const head = how === "airule" ? `${e.name}の「社外のAIへの流出」を止めた。` : `${e.name}を止めた。`;
  if (!quiet) addLog("block", head + text, term, en, { key: enemyKey, how });
  if (!quiet && !S.st.tutorial) {
    S.waveBlocks++;
    learn(enemyKey,"guard");
    if (S.st.mid === enemyKey) S.midHits = Math.min(3,S.midHits + 1);
  }
  const a = viaAction || how;
  if (ULT_OF[a] && S.ults.has(ULT_OF[a]) && !ultLockLeft(a) && (S.skill[a] || 0) < ultNeed(a)) {
    S.skill[a] = (S.skill[a] || 0) + 1;
    if (S.skill[a] === ultNeed(a)) { tip("awaken"); ultBanner(ULT_OF[a]); }
    if (S.skill[a] === ultNeed(a)) addLog("info", `理解ゲージがたまった！「${ACT[a] ? sk(ACT[a]) : VF.skill}」が必殺技「${sk(D.ultimates[ULT_OF[a]])}」に覚醒した。`);
  }
  consume(how);
  const tw = curTut();
  if (tw && tw.wait === "block") { S.tut++; showTut(); }
}
// 一度止めると外れる守り（rules.singleUse）。必殺技が止めたときは外れない
function consume(how) {
  // 時間で効く守り（フィッシング・ドリル、パッチ・シール）も、一度止めたら効果が切れる（rules.singleUseTimed）
  if ((R.singleUseTimed || []).includes(how) && S.timers[how]) {
    const T = S.timers[how], nid = how === "train" ? S.st.path[0] : S.fxNode; // ドリルは机、パッチは敵が来た入口
    if (!nid || !((T[nid] || 0) > S.t)) return;
    delete T[nid];
    S.mapNote = `${nm(ACT[how])}は敵を止めて効果が切れた。また来たら使い直そう。`;
    S.mapDirty = S.dirty = true;
    tip("spent");
    return;
  }
  if (!(R.singleUse || []).includes(how) || on(how) || S.noConsume) return;
  if (isGlobal(ACT[how])) { if (!S.globals.delete(how)) return; }
  else {
    const nid = S.fxNode && has(S.fxNode, how) ? S.fxNode : Object.keys(S.placed).find(id => has(id, how));
    if (!nid) return;
    S.placed[nid] = S.placed[nid].filter(a => a !== how);
  }
  S.mapNote = `${nm(ACT[how])}は敵を止めて外れた。また来たら置き直そう。`;
  S.mapDirty = S.dirty = true;
  sayOnce("spent", D.tips.spent.text);
  tip("spent");
}
function leak(amount, enemyKey, extra) {
  hit(S.fxNode || S.st.path[S.st.path.length - 1], "leak");
  const e = D.enemies[enemyKey];
  const n = Math.round(amount);
  if (S.st.drill) {
    if (curTut()?.wait === "block") S.drillRetry = true;
    return;
  }
  learn(enemyKey,"miss");
  S.info = Math.max(0, S.info - n);
  S.leaked += n;
  addLog("leak", `${e.name}：${extra || e.win}（情報 -${n}）`, e.term, undefined, { key: enemyKey, n });
  sayOnce("info", D.tips.leak.text);
  tip("leak");
  flash();
}
function flash() { const b = $("board"); b.classList.remove("hit"); void b.offsetWidth; b.classList.add("hit"); }
const vaultRate = () => (on("encrypt") ? 0 : (S.st.nodes.some(n => n.kind === "vault" && has(n.id, "encrypt")) ? D.damage.encryptRate : 1));

function entryCheck(sp, kind) {
  const at = sp.at;
  if (on("firewall") && kind !== "key") return ["firewall"]; // ファイアウォールは怪しい通信を止める。正しい合鍵でのログインは通る
  if (kind === "key" && on("mfa")) return ["mfa"];
  if (has(at, "door")) return ["door", "door"];
  if (kind === "key" && has(at, "mfa")) return ["mfa", "mfa"];
  if ((kind === "crack" || kind === "ransom") && !S.cracks.has(at)) return on("zeroday") ? ["zeroday", "zeroday"] : ["patch", "patch"]; // 必殺技でふさいだときは必殺技の手柄にする
  return null;
}

function spawn(sp) { atNode(sp.at, () => { hit(sp.at, "atk"); spawnAt(sp); }); }
function spawnAt(sp) {
  const key = sp.enemy, e = D.enemies[key], first = S.st.path[0];
  meet(key);
  learn(key,"seen");
  const mk = hidden => { S.enemies.push({ uid: ++uid, key, i: 0, p: 0, hidden }); S.mapDirty = true; return uid; };
  const enter = (hidden, text) => { const u = mk(hidden); addLog("enter", `${e.name}：${text || e.win}`, e.term, u, { key }); teach("enter", "split", V2.wallHold ? "入り込んだ敵を閉じこめる守り" : "入り込んだ敵を遅らせる守り"); };
  switch (e.kind) {
    case "bait":
      if (on("firewall")) return blocked(key, "firewall");
      if (timerOn("train", first)) return blocked(key, "train");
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
      S.frozen.add(first); tip("freeze");
      S.enemies.push({ uid: ++uid, key, i: 0, p: 0, hidden: false, ransom: true });
      S.mapDirty = true; addLog("enter", `${e.name}：${e.win}`, e.term, undefined, { key, frozen: true }); flash(); return;
    }
    case "insider":
      if (has(first, "watch")) { mk(true); return; }
      return enter(true, "誰かが中で怪しい動きをしている気配がする。");
    case "open":
      if (on("sweep")) return blocked(key, "sweep", "sweep");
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

// 予算のたまる速さ：業務ゲージが高いほど早い（100で1倍、0で0.4倍）
const regenSec = () => LV().regen || R.budgetEvery;
// クールタイム：のこり秒数（チュートリアルと練習では 0）
// 必殺技のゲージ：ステージで最初は skillToAwaken 回、一度使ったら ultRecharge 回（練習ではいつも最初の回数）
const ultNeed = s => (S.ultUsed[s] && !S.st.tutorial ? (R.ultRecharge || R.skillToAwaken) : R.skillToAwaken);
const ultLockLeft = s => (S.st.tutorial ? 0 : Math.max(0, (S.ultLock[s] || 0) - S.t));
const coolLeft = id => (S.st.tutorial ? 0 : Math.max(0, ((S.cool || {})[id] || 0) - S.t));
const startCool = id => { const c = R.cooldown; if (c && !S.st.tutorial) { S.cool = S.cool || {}; S.cool[id] = S.t + c; } };
const incomeRate = () => 0.4 + 0.6 * Math.max(0, Math.min(100, S.work)) / 100;
// 今置いている守りの維持費（feeEvery 秒ごと）。置いた順に並べる
function feeList() {
  const F = R.fees || {}, list = [];
  Object.entries(S.placed).forEach(([nid, l]) => l.forEach(a => {
    if (a === "split" && V2.wallHold) return; // 壁は予算の維持費なし（払えずに外れて、閉じこめた敵が逃げることがない）
    if (F[a] && !(a === "door" && on("firewall"))) list.push({ a, nid, fee: F[a], at: (S.placedAt || {})[nid + ":" + a] || 0 });
  }));
  S.globals.forEach(a => { if (F[a]) list.push({ a, fee: F[a], at: (S.placedAt || {})["*:" + a] || 0 }); });
  return list.sort((x, y) => x.at - y.at);
}
const feeTotal = () => feeList().reduce((n, x) => n + x.fee, 0);
function payFees() {
  const list = feeList();
  let due = list.reduce((n, x) => n + x.fee, 0);
  if (!due) return;
  const gone = [];
  while (due > S.budget && list.length) {
    const x = list.shift(); due -= x.fee;
    if (x.nid) S.placed[x.nid] = S.placed[x.nid].filter(a => a !== x.a); else S.globals.delete(x.a);
    gone.push(`${nm(ACT[x.a])}${x.nid ? `（${node(x.nid).name}）` : ""}`);
  }
  S.budget -= due; S.feePaid += due;
  sayOnce("fee", D.budgetTip.text);
  if (gone.length) {
    S.dropped += gone.length;
    addLog("info", `維持費が払えず、${gone.join("、")}が外れた。守りを置きすぎると、予算が続かない。`);
    S.mapNote = `維持費が払えず、${gone.join("、")}が外れた。`; flash();
  }
  if (gone.length || S.budget < feeTotal()) budgetTip();
  S.mapDirty = S.dirty = true;
}
function budgetTip() {
  const T = D.budgetTip;
  if (!T || shownTips.has("budget") || S.st.tutorial) return;
  shownTips.add("budget");
  if (V2.softTips) return sayOnce("fee", T.text);
  S.queue.push([`<h4>先輩アオイより</h4><h3>${esc(T.head)}</h3><p>${esc(T.text)}</p>`]);
}
const mark = (nid, a) => { S.placedAt = S.placedAt || {}; S.placedAt[nid + ":" + a] = S.t; };

function tick(dt) {
  const st = S.st;
  if (!st.tutorial && !S.startShown) { S.startShown = true; modeBanner("本番スタート！", `のこり ${clock(st.time)}　ここからは止まらない`, true); }
  S.t += dt;
  S.spawns.forEach((sp, k) => {
    if (S.done.has(k) || S.t < sp.time) return;
    S.done.add(k);
    const n0 = S.log.length, q0 = S.reqs.length;
    spawn(sp);
    const types = S.log.slice(n0).map(l => l.type);
    const res = S.reqs.length > q0 ? "call" : types.includes("leak") ? "leak" : types.includes("enter") ? "enter" : types.includes("block") ? "block" : "enter";
    S.results[k] = { res, t: S.t };
  });
  const end = st.path.length - 1;
  S.enemies.forEach(en => {
    if (en.ransom || en.i >= end) return;
    const wall = has(st.path[en.i], "split"), slow = wall && !V2.wallHold, p0 = en.p;
    en.p += dt / edgeSec() * (slow ? 0.5 : 1);
    if (on("zerotrust") && p0 < 0.5) en.p = Math.min(en.p, 0.45); // ゼロトラスト：部屋を移るたびに確認が入り、今の部屋から先へ進めない
    // rules.v2.wallHold：壁（部屋を分ける）のある部屋から奥へは進めない。追い出すのは見張り。壁が外れるとまた進む
    if (wall && V2.wallHold && p0 < 0.5) { en.p = Math.min(en.p, 0.45); if (en.p >= 0.45 && !en.held) wallHeld(en); }
    if (en.p >= 1) { en.i++; en.p = 0; if (slow && S.avail.has("watch")) sayOnce("wall"); } // 壁の部屋を通り抜けた：壁は遅らせるだけだと伝える
  });
  // rules.v2.wallHold：壁で分けた部屋は見張りやすいので、そこに置いた見張りは部屋の中の敵をまとめて追い出す（見張りは1つだけ外れる）
  const sweep = new Set(V2.wallHold ? st.path.filter(id => has(id, "watch") && has(id, "split")) : []), swept = new Set();
  S.enemies = S.enemies.filter(en => {
    const n = where(en);
    if (!en.ransom && (has(n, "watch") || (sweep.has(n) && swept.has(n)))) {
      const again = swept.has(n); swept.add(n);
      S.noConsume = again; // 同じ見張りで2体目からは、見張りをもう一度外さない
      try { atNode(n, () => blocked(en.key, "watch", undefined, false, en.uid)); } finally { S.noConsume = false; }
      S.mapDirty = true; return false;
    }
    return true;
  });
  S.enemies = S.enemies.filter(en => {
    if (en.i < end) return true;
    const n = node(st.path[end]), r = vaultRate(); S.fxNode = n.id;
    if (r === 0) blocked(en.key, "encrypt", "encrypt");
    else { if (r < 1) blocked(en.key, "encrypt", "encrypt", true); leak(D.damage.vault * r, en.key, `金庫の「${n.name}」を持ち出した。` + (r < 1 ? "中身は隠されていたので被害は小さかった。" : "")); }
    S.fxNode = null; S.mapDirty = true; return false;
  });
  if (S.frozen.size) {
    if (S.globals.has("backup")) {
      S.enemies.filter(en => en.ransom).forEach(en => blocked(en.key, "backup"));
      S.enemies = S.enemies.filter(en => !en.ransom); S.frozen.clear(); S.mapDirty = true;
    } else S.work -= D.damage.freeze / 10 * dt * S.frozen.size;
  }
  if (S.aiLive || (st.drill && st.boss)) {
    if (S.globals.has("airule")) { if (!S.aiBlocked) { S.aiBlocked = true; blocked(st.boss, "airule"); } }
    else { S.aiAcc += dt; if (S.aiAcc >= 10) { S.aiAcc -= 10; S.fxNode = (st.nodes.find(n => n.id === "ai") || {}).id; leak(D.damage.aiDrip, st.boss, "社員が便利な社外のAIに会議資料を貼り付け、町の情報が流れ出した。"); S.fxNode = null; } }
  }
  let up = 0;
  Object.values(S.placed).forEach(l => l.forEach(a => { if (!(a === "door" && on("firewall"))) up += ACT[a].upkeep || 0; }));
  S.globals.forEach(a => (up += ACT[a].upkeep || 0));
  if (V2.wallHold) up += S.enemies.filter(walledIn).length * (R.heldUpkeep ?? 1); // 閉じこめている敵の分だけ、業務の負担が増える
  S.work = Math.min(R.work, S.work + (R.workRegen - up) / 10 * dt);
  if (S.work < R.work - 3) sayOnce("work", D.tips.lowWork.text);
  S.bAcc += dt * incomeRate();
  if (S.bAcc >= regenSec()) { S.bAcc -= regenSec(); if (S.budget < R.budgetMax) { S.budget++; S.dirty = true; } }
  if (!st.tutorial && R.feeEvery) { S.feeAcc += dt; if (S.feeAcc >= R.feeEvery) { S.feeAcc -= R.feeEvery; payFees(); } }
  if (st.crackEvery && S.t >= S.nextCrack) { S.nextCrack += st.crackEvery; addCracks(); }
  S.reqs.filter(q => S.t >= q.until).forEach(q => answer(q.id, false, true));
  for (const k in S.active) if (S.active[k] <= S.t) { delete S.active[k]; S.dirty = true; }
  if (S.st.drill) {
    S.info = Math.max(S.info, 30); S.work = Math.max(S.work, 30);
    if (S.drillRetry) {
      S.drillRetry = false;
      while (S.tut > 0 && !script()[S.tut].setup) S.tut--;
      S.setupAt = -1; S.retried = S.tut; showTut(); S.mapNote = "うまく止められなかった。もう一度やってみよう。";
      return;
    }
  }
  if (S.info <= 0 || S.work <= 0) return gameOver();
  introCheck();
  if (!st.tutorial) {
    if ($("modal").hidden && !brief && !S.queue.length) waveProgress();
  } else if ((TUT_ONCE || S.t >= st.time) && !S.reqs.length && !curTut() && !st.drill) return finish();
}

const walledIn = en => V2.wallHold && en.held && en.p <= 0.45 && has(S.st.path[en.i], "split");
// 壁に着いた敵：一度だけ「止めた」に数える（理解ゲージ → 必殺技ゼロトラスト）。敵は部屋に残るので、見張りで追い出す
function wallHeld(en) {
  en.held = true;
  atNode(S.st.path[en.i], () => blocked(en.key, "split", undefined, false, en.uid));
  if (!S.st.tutorial && S.avail.has("watch")) sayOnce("wallHold");
}

function answer(id, verify, timeout) {
  const q = S.reqs.find(r => r.id === id);
  if (!q) return;
  return atNode(q.sp.at, () => answerAt(q, verify, timeout));
}
function answerAt(q, verify, timeout) {
  const id = q.id;
  S.reqs = S.reqs.filter(r => r.id !== id);
  const boss = !!S.st.boss;
  if (S.st.drill && !verify) {
    S.reqs.push(q);
    S.mapNote = "練習中です。いつもの連絡先で確かめよう。";
    S.dirty = true;
    return;
  }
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
  if (S.bossHp > 0) tip("boss");
  const b = D.enemies[S.st.boss].name;
  addLog("info", S.bossHp > 0 ? `${b}の幻が弱まった（残り ${S.bossHp}）。` : `${b}の幻が消えた！町の人が「確かめる」習慣を覚え、もう偽の依頼にはだまされない。`);
}

function gameOver() {
  S.over = true;
  const why = S.info <= 0 ? "情報が守り切れず、すべて漏れてしまった。" : "守りを固めすぎて、仕事が回らなくなってしまった。安全と便利さのバランスが大事。";
  const lastLeak = S.log.filter(l => l.type === "leak" && l.key).at(-1);
  const aiTip = aiAdvice(S.info <= 0 ? "info" : "work", lastLeak && lastLeak.key);
  modal(`<h3>GAME OVER</h3><p>${esc(why)}　（${clock(S.t)} まで耐えた）</p>
    ${aiTip ? `<div class="ai-advice" title="Adaption（AutoScientist）で学習したAIが書いた文"><b>アオイ先輩のひとこと<span>AI</span></b>${aiShort(aiTip)}</div>` : ""}
    ${V2.oneThing ? more(`<div class="town">${esc(S.st.town.big)}</div>`, "その後の町") : `<div class="town"><b>その後の町</b><br>${esc(S.st.town.big)}</div>`}
    <div class="row"><button class="ok" id="mR">やり直す</button><button id="mT">タイトルへ</button></div>`);
  $("mR").onclick = () => newStage(S.idx);
  $("mT").onclick = showTitle;
}

// AIのひとことを rules.v2.aiShort 文字くらいまで出し、残りは「続きを読む」にする（文の切れ目で切る。0 なら全文）
function aiShort(text) {
  const n = V2.aiShort;
  if (!n || text.length <= n + 15) return `<p>${esc(text)}</p>`;
  const ends = [...text.matchAll(/[。！？!?]/g)].map(m => m.index + 1).filter(i => i < text.length);
  const cut = ends.filter(i => i <= n + 15).pop() || ends[0];
  if (!cut) return `<p>${esc(text)}</p>`;
  return `<p>${esc(text.slice(0, cut))}</p><details><summary>続きを読む</summary><p>${esc(text.slice(cut))}</p></details>`;
}

// 守りや必殺技の名前（振り返り用）
function howName(how) {
  if (ACT[how]) return nm(ACT[how]);
  if (D.ultimates[how]) return `必殺技${nm(D.ultimates[how])}`;
  return { verify: `「${VF.skill}」（${VF.name}）`, deepfake: "必殺技「ディープフェイク・スキャナー」（ディープフェイク検知）" }[how] || "守り";
}
// その敵に効く守り（今のステージで使えるもの）
function fixFor(key) {
  const e = D.enemies[key];
  const acts = Object.keys(e.block || {}).filter(k => ACT[k] && S.avail.has(k)).map(k => {
    const a = ACT[k], where = isGlobal(a) ? "" : "（" + a.target.map(t => KIND_JA[t] || t).join("・") + "）";
    return `${nm(a)}${where}`;
  });
  if (e.kind === "spoof" || e.kind === "boss") acts.unshift(`依頼に「${VF.skill}」（${VF.name}）`);
  if (["bait", "key", "crack", "insider"].includes(e.kind) && S.avail.has("watch") && !acts.some(t => t.includes("見張り"))) acts.push("入り込まれたら「見張りを置く」");
  return acts.join("、") || "守りを重ねる";
}

// クリア時のスコアとランク（配点は data.js の score / ranks）
function scoreOf(nBlock, nBad) {
  const W = D.score, clamp = v => Math.max(0, Math.min(1, v));
  const parts = [
    { label: "止めた割合", v: Math.round(W.block * (nBlock + nBad ? nBlock / (nBlock + nBad) : 1)), max: W.block },
    { label: "守れた情報", v: Math.round(W.info * clamp(1 - S.leaked / R.info)), max: W.info },
    { label: "残った業務ゲージ", v: Math.round(W.work * clamp(S.work / R.work)), max: W.work },
    { label: "予算のやりくり", v: Math.max(0, W.budget - W.dropCut * S.dropped), max: W.budget }
  ];
  const total = parts.reduce((a, p) => a + p.v, 0);
  return { parts, total, rank: D.ranks.find(r => total >= r.min) || D.ranks[D.ranks.length - 1] };
}

function finish() {
  S.over = true;
  const st = S.st, tier = S.leaked === 0 ? "safe" : S.leaked <= 25 ? "small" : "big";
  carryLeak = S.leaked;
  carrySave = { idx: S.idx + 1, n: Math.floor(S.budget * (R.budgetCarry || 0)) };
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
  const line = (name, body, tag, key) => `<li style="list-style:none;margin-left:-1.2em">${key ? foeHead(key, 30) : ""}<b>${esc(name)}</b>　${body}${tag ? `<br><span class="term" style="margin-left:${key ? 36 : 0}px">${esc(tag)}</span>` : ""}</li>`;
  const good = [], bad = [];
  keys.forEach(k => {
    const e = D.enemies[k], g = by[k];
    Object.entries(g.block).forEach(([how, n]) => good.push(line(e.name, (how === "airule" ? "社外のAIへの流出を" : "") + `${esc(howName(how))}で止めた ×${n}`, "", k)));
    Object.entries(g.caught).forEach(([how, n]) => good.push(line(e.name, `入り込まれたが、${esc(howName(how === "soc" ? "soc" : "watch"))}で追い出した ×${n}`, "", k)));
    if (g.leakN) bad.push(line(e.name, `${g.leakN}回漏れた（情報 -${g.leak}）`, "次は：" + fixFor(k), k));
    if (g.frozen) bad.push(line(e.name, `部屋を凍らされ、仕事が止まった ×${g.frozen}`, "次は：" + fixFor(k), k));
    if (g.enter && !g.leakN) bad.push(line(e.name, `入り込まれたまま ×${g.enter}`, "次は：" + fixFor(k), k));
  });
  // 今回出てきた現実の言葉
  const terms = new Map();
  keys.forEach(k => { const e = D.enemies[k]; terms.set(e.term, `${e.name}の手口。${e.method}`); });
  S.log.filter(l => l.type === "block" && ACT[l.how] && ACT[l.how].term).forEach(l => terms.set(ACT[l.how].term, `守り${nm(ACT[l.how])}のこと`));
  const next = D.stages[S.idx + 1];
  const nBad = nLeak + keys.reduce((a, k) => a + by[k].frozen, 0);
  const earned = 1 + Number(S.info >= 70) + Number(S.leaked === 0);
  if (!st.tutorial) {
    stars[st.id] = Math.max(earned,stars[st.id] || 0);
    store.set("missionStars",stars);
  }
  if (st.mid) { book.add("restore"); store.set("book",[...book]); }
  if (TUT_ONCE && st.tutorial && !st.drill) { // チュートリアル完了：点数は出さず、覚えた守りと「次は本番」だけ
    const learned = (st.unlock || []).filter(id => ACT[id]).map(id => `<li><b>${esc(sk(ACT[id]))}</b>　${esc(ACT[id].desc)}</li>`).join("");
    brief = { pages: [`<h4>チュートリアル完了</h4><h3>守りのコマンドを覚えた！</h3><ul>${learned}</ul>
      <p class="realhead">次は本番　<small>${esc(next.name)}。新しい守りを試す「ためしステージ」のあと、制限時間のある本番が始まる。</small></p>`], i: 0,
      lastRow: `<button class="ok" id="mN">本番へ進む：${esc(next.name)}</button><button id="mR">もう一度</button><button id="mT">タイトルへ</button>`,
      bind() { $("mN").onclick = () => newStage(S.idx + 1); $("mR").onclick = () => newStage(S.idx); $("mT").onclick = showTitle; } };
    showBrief(); $("tut").hidden = true; return;
  }
  const sc = scoreOf(nBlock, nBad), prev = best[st.id];
  const isBest = !prev || sc.total > prev.score;
  if (isBest) { best[st.id] = { score: sc.total, rank: sc.rank.id }; store.set("best", best); }
  const pages = [
    `<h3>${esc(st.name)} CLEAR</h3><p>${st.tutorial ? "パン屋を守り切った！" : "★".repeat(earned)+"☆".repeat(3-earned)+"　"+clock(st.time)+" 守り切った"}</p>
     ${!st.tutorial && !V2.oneThing ? '<p class="term">クリア ✓　情報70以上 '+(S.info>=70?'✓':'―')+'　流出ゼロ '+(S.leaked?'―':'✓')+'</p>' : ''}
     ${st.mid ? '<p>' + (S.midHits >= 3 ? 'ヒトジチ撃破！' : 'ヒトジチから守り切った！') + '　必殺技「バックアップ・リザレクション」（バックアップ復旧）を解放。</p>' : ''}
     ${st.boss ? '<div class="town"><b>' + (S.bossHp === 0 ? 'ミラージュ撃破' : 'ミラージュから町を守り切った') + '　全7ステージクリア！</b><p>町の明かりが戻った。声を確かめ、情報を守る習慣が、ミナトハラに根づいた。</p></div>' : ''}
     <div class="rankbox rank-${sc.rank.id}"><b class="rank">${sc.rank.id}</b><div><span class="rname">${esc(sc.rank.name)}</span>
       <span class="rscore">SCORE <b data-score="${sc.total}">${sc.total.toLocaleString()}</b> / 10,000</span>
       ${isBest && prev ? `<span class="rbest">自己ベスト更新！（前回 ${prev.score.toLocaleString()}・${prev.rank}）</span>` : prev ? `<span class="rprev">自己ベスト ${prev.score.toLocaleString()}・${prev.rank}</span>` : ""}</div></div>
     ${(() => { const parts = `<ul class="rparts">${sc.parts.map(p => `<li><b>${esc(p.label)}</b><span>${p.v.toLocaleString()} / ${p.max.toLocaleString()}</span></li>`).join("")}</ul>`;
       return V2.oneThing ? more((!st.tutorial ? '<p class="term">クリア ✓　情報70以上 '+(S.info>=70?'✓':'―')+'　流出ゼロ '+(S.leaked?'―':'✓')+'</p>' : '') + `<p class="rtext">${esc(sc.rank.text)}</p>` + parts, "くわしく（★の条件・スコアの内訳）")
         : `<p class="rtext">${esc(sc.rank.text)}</p>
     ${parts}`; })()}`,
    `<h4>このステージの記録</h4>
     <ul><li>止めた・追い出した：<b>${nBlock}</b>回</li><li>漏れた：<b>${nLeak}</b>回（情報 -${S.leaked}）</li><li>残りの業務ゲージ：<b>${Math.max(0, Math.round(S.work))}</b></li>
     <li>維持費に使った予算：<b>${S.feePaid}</b>${S.dropped ? `（払えずに外れた守り ${S.dropped}）` : ""}</li>
     <li>残った予算：<b>${S.budget}</b>${next && carrySave.n ? `（次のステージへ ${carrySave.n} 持ち越し）` : ""}</li></ul>`,
    `<h4>その後の町</h4><div class="town"><b>${esc(st.place)}</b><br>${esc(st.town[tier])}</div>`,
    `<h4>うまく守れたこと</h4><ul>${good.join("") || "<li>今回は止められた敵がいなかった。</li>"}</ul>`,
    `<h4>漏れたこと・次に試すこと</h4><ul>${bad.join("") || "<li>漏れはなし。完ぺきな守りだった！</li>"}</ul>`,
    `<h4>現実ではこう呼ばれている</h4><ul>${[...terms].map(([t, d]) => line(t, esc(d), "")).join("")}</ul>
     ${book.size ? `<p>図鑑に登録した必殺技：${[...book].map(u => esc(sk(D.ultimates[u]))).join("、")}</p>` : ""}`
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

// マップの下の一行（mapnote）に出して、表示を描き直す
const mapSay = text => { S.mapNote = text; S.dirty = true; };
function clickNode(id) {
  if (S.over) return;
  const n = node(id), a = S.sel && ACT[S.sel], tw = curTut();
  if (!a) {
    const l = S.placed[id];
    if (l.length && !(tw && tw.only)) { const r = l.pop(); S.mapNote = `${nm(ACT[r])}を外した。`; S.mapDirty = S.dirty = true; }
    return;
  }
  if (!a.target.includes(n.kind)) return mapSay(`${nm(a)}は${n.name}には置けない。`);
  if (tw && tw.at && tw.wait === "place:" + a.id && id !== tw.at) return mapSay(`練習では「${node(tw.at).name}」に置いてみよう。`);
  if (coolLeft(a.id) > 0) return mapSay(`${nm(a)}はクールタイム中。あと${Math.ceil(coolLeft(a.id))}秒で使える。`);
  if (S.budget < a.cost) { S.mapNote = `予算が足りない。予算は${regenSec()}秒ごとに1回復する。`; S.dirty = true; sayOnce("budget", D.memo[4].text); return; }
  if (a.once !== undefined) {
    S.budget -= a.cost; S.work -= a.once; startCool(a.id);
    if (a.id === "patch") { S.cracks.delete(id); S.timers.patch[id] = S.t + a.duration; S.mapNote = `${n.name}のひびをふさいだ。`; }
    if (a.id === "train") { S.timers.train[id] = S.t + a.duration; S.mapNote = `${n.name}で練習をした。${a.duration}秒の間だまされにくい。`; }
  } else {
    if (has(id, a.id)) { S.sel = null; S.mapDirty = true; return mapSay("もう置いてある。"); }
    S.budget -= a.cost; S.placed[id].push(a.id); mark(id, a.id); startCool(a.id); S.mapNote = `${n.name}に${nm(a)}を置いた。` + feeNote(a.id);
  }
  if (tw && tw.wait === "place:" + a.id) S.tut++;
  S.sel = null; S.mapDirty = S.dirty = true; showTut();
}
function clickAction(id) {
  if (S.over || !S.avail.has(id)) return;
  const a = ACT[id];
  if (coolLeft(id) > 0 && !(isGlobal(a) && S.globals.has(id))) return mapSay(`${nm(a)}はクールタイム中。あと${Math.ceil(coolLeft(id))}秒で使える。`);
  if (isGlobal(a)) {
    if (a.once !== undefined) {
      if (S.budget < a.cost) return mapSay("予算が足りない。");
      S.budget -= a.cost; S.work -= a.once; startCool(id); S.timers.test = S.t + a.duration; S.mapNote = "外から試して、この先の敵の動きがわかった。";
    } else if (S.globals.has(id)) { S.globals.delete(id); S.mapNote = `${nm(a)}をやめた。`; }
    else { if (S.budget < a.cost) return mapSay("予算が足りない。"); S.budget -= a.cost; S.globals.add(id); mark("*", id); startCool(id); S.mapNote = `${nm(a)}を始めた。` + feeNote(id); }
    const tw = curTut();
    if (tw && tw.wait === "place:" + id && (a.once !== undefined || S.globals.has(id))) { S.tut++; showTut(); }
    S.sel = null; S.dirty = true; return;
  }
  S.sel = S.sel === id ? null : id;
  S.mapNote = S.sel ? `${nm(a)}：${a.desc} 置く場所をタップ。` : "";
  S.mapDirty = S.dirty = true;
}
// ===== 必殺技ごとの演出（rules.v2.ultFx）=====
// マップの上に、必殺技のもとになった用語に合わせた絵を2秒ほど重ねる（素材は使わず、HTMLとCSSのアニメーションだけ）
function ultFx(u, hits) {
  const map = $("map"), board = $("board");
  if (!map || !board) return;
  const mr = map.getBoundingClientRect(), br = board.getBoundingClientRect();
  const layer = document.createElement("div");
  layer.className = "ultfx fx-" + u; layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = `left:${mr.left - br.left}px;top:${mr.top - br.top}px;width:${mr.width}px;height:${mr.height}px`;
  const at = (n, cls, html) => `<i class="${cls}" style="left:${n.x}%;top:${n.y}%">${html || ""}</i>`;
  const nodes = kind => S.st.nodes.filter(n => !kind || [].concat(kind).includes(n.kind));
  const foes = () => S.enemies.map(en => node(where(en))).filter(Boolean);
  const rain = n => at(n, "rain", Array.from({ length: 6 }, (_, i) => `<b style="animation-delay:${i * .12}s;left:${i * 16 + 4}%">${"#%&$@*01".split("").sort(() => Math.random() - .5).join("")}</b>`).join(""));
  const parts = {
    firewall: nodes("entrance").map(n => at(n, "flame", "<b></b><b></b><b></b>")).join(""),
    mfa: nodes("entrance").map(n => at(n, "lock2", "<b>🔒</b><b>🔒</b><em>認証コード ✓</em>")).join(""),
    sweep: `<i class="scan"></i>` + nodes(["shared", "exit"]).filter(n => n.id !== "device").map(n => at(n, "check", "✓")).join(""),
    zeroday: nodes("entrance").map(n => at(n, "patch", "PATCH")).join(""),
    soc: `<i class="grid4"></i>` + (foes().length ? foes() : nodes(["desk", "shared"])).map(n => at(n, "aim", "")).join(""),
    zerotrust: S.st.path.map(id => at(node(id), "gate", "VERIFY")).join(""),
    encrypt: nodes("vault").map(rain).join(""),
    restore: `<i class="rewind">⟲</i>` + nodes(["desk", "shared", "vault"]).map(n => at(n, "ice", "")).join(""),
    blackbox: `<i class="box"></i><i class="ring"></i><i class="ring r2"></i><i class="ring r3"></i>`,
    deepfake: `<i class="fake"><b>?</b><em>FAKE DETECTED</em></i>`
  };
  layer.innerHTML = (parts[u] || "") + (hits ? `<i class="hits">×${hits} 撃退！</i>` : "");
  board.appendChild(layer);
  setTimeout(() => layer.remove(), reduceMotion() ? 800 : 2400);
}
function useUlt(src) {
  const u = ULT_OF[src], U = D.ultimates[u];
  const nBlocks0 = S.log.filter(l => l.type === "block").length;
  S.skill[src] = 0; S.ultUsed[src] = true; if (R.ultCooldown && !S.st.tutorial) S.ultLock[src] = S.t + R.ultCooldown; book.add(u); store.set("book", [...book]);
  if (U.sec) S.active[u] = S.t + U.sec;
  if (u === "zeroday") S.cracks.clear();
  if (u === "soc") { S.enemies.filter(en => !en.ransom).forEach(en => atNode(where(en), () => blocked(en.key, "soc", "soc", false, en.uid))); S.enemies = S.enemies.filter(en => en.ransom); }
  if (u === "restore") { S.enemies.filter(en => en.ransom).forEach(en => blocked(en.key, "backup", "restore")); S.enemies = S.enemies.filter(en => !en.ransom); S.frozen.clear(); }
  if (u === "deepfake") S.reqs.slice().forEach(q => answer(q.id, true));
  addLog("info", `必殺技「${sk(U)}」発動！${U.desc}`, U.name);
  S.mapDirty = S.dirty = true;
  const c = $("cutin"); c.querySelector("b").textContent = sk(U); c.querySelector("p").textContent = U.name + "：" + U.real;
  if (V2.ultFx) { // 用語ごとの演出。カットインは短くして、マップの演出を見せる
    ultFx(u, S.log.filter(l => l.type === "block").length - nBlocks0);
    if (window.LL_ULT) LL_ULT.play(u, { name: sk(U), term: U.name, hits: S.log.filter(l => l.type === "block").length - nBlocks0 }); // 派手な演出と専用の効果音（ult_show.js）
    c.dataset.u = u; c.classList.add("short");
  } else c.classList.remove("short");
  c.hidden = false; c.classList.remove("go"); void c.offsetWidth; c.classList.add("go");
  clearTimeout(useUlt.tm); useUlt.tm = setTimeout(() => (c.hidden = true), V2.ultFx ? 1300 : 2600);
}

const script = () => (S && S.script) || D.tutorial;
function curTut() { return S && S.tut >= 0 && S.tut < script().length ? script()[S.tut] : null; }
function showTut() {
  const t = curTut(), box = $("tut");
  document.querySelectorAll(".focus").forEach(el => el.classList.remove("focus"));
  S.dirty = true;
  if (!t) {
    box.hidden = true;
    if (S.st.tutorial && !S.st.drill && !TUT_ONCE && S.tut > 0 && !S.freeShown) { S.freeShown = true; modeBanner("ここから自分で守ろう", `案内はおしまい。のこり ${Math.max(0, Math.round(S.st.time - S.t))} 秒、予兆を見て守り切ろう`); }
    return;
  }
  if (t.setup && S.setupAt !== S.tut) { S.setupAt = S.tut; drillSetup(t.setup); }
  if (t.ult) { S.skill[t.ult] = R.skillToAwaken; S.dirty = true; }
  if (t.wait === "pages") {
    box.hidden = true;
    if (brief) return;
    const go = () => { brief = null; closeModal(); if (t.end) return endDrill(false); S.tut++; showTut(); };
    brief = { pages: t.pages, i: 0, done: go, goLabel: "やってみる" };
    if (t.lastRow) {
      brief.lastRow = t.lastRow;
      brief.bind = () => { $("dGo").onclick = go; if ($("dSkip")) $("dSkip").onclick = () => { brief = null; closeModal(); endDrill(true); }; };
    }
    showBrief(); return;
  }
  box.hidden = false; typeText($("tutText"), (S.retried === S.tut ? "うまく止められなかった。もう一度！ " : "") + t.text);
  { const d = $("tutDo"); if (d) { d.hidden = !(V2.aoiDo && t.do); if (!d.hidden) { d.innerHTML = `<i>やること</i>${esc(t.do).replace(/「([^」]+)」/g, '<em>$1</em>')}`; d.classList.remove("go"); void d.offsetWidth; d.classList.add("go"); } } }
  aoiFace((S.retried === S.tut ? "うまく止められなかった。" : "") + t.text);
  pop(box.querySelector(".tutbox"), 0);
  $("tutNext").hidden = t.wait !== "next";
  clearTimeout(showTut.auto);
  if (t.wait === "auto") { // 数秒たつか、タップで次へ（ゲームは止まったまま）
    const s0 = S, at = S.tut;
    showTut.auto = setTimeout(() => { if (S === s0 && S.tut === at && !S.over && $("modal").hidden) { typeSkip(); if (t.end) return endDrill(false); S.tut++; showTut(); } }, (t.sec || 3) * 1000);
  }
  $("tutNext").textContent = S.tut === script().length - 1 ? "はじめる" : "次へ";
  if (t.focus && $(t.focus)) $(t.focus).classList.add("focus");
}
function tutAdvance() {
  if (typeSkip()) return;
  const t = curTut();
  if (t && t.end && t.wait === "auto") { clearTimeout(showTut.auto); return endDrill(false); }
  if (t && (t.wait === "next" || t.wait === "auto")) { S.tut++; showTut(); }
}
$("tutNext").onclick = ev => { ev.stopPropagation(); tutAdvance(); };
$("tut").addEventListener("click", ev => { if (!ev.target.closest("button")) tutAdvance(); });
const paused = () => { const t = curTut(); return (S.st.drill && S.reqs.length > 0) || S.over || S.userPause || !$("modal").hidden || (t && t.wait !== "block"); };

function modal(html) { $("mbox").innerHTML = html; $("modal").hidden = false; const b = $("mbox").querySelector("button"); if (b) b.focus(); }
function closeModal() { $("modal").hidden = true; }

// 今のままで、その敵を止められるか（敵が来る前に「対応済み」と表示するため）
function ready(sp) {
  const e = D.enemies[sp.enemy], at = sp.at, first = S.st.path[0];
  const gate = on("firewall") || has(at, "door");
  switch (e.kind) {
    case "bait": return on("firewall") || timerOn("train", first, sp.time);
    case "key": return has(at, "door") || on("mfa") || has(at, "mfa");
    case "crack": return gate || (!S.cracks.has(at) && (timerOn("patch", at, sp.time) || on("zeroday") || !S.st.crackEvery));
    case "ransom": return gate || S.globals.has("backup") || (!S.cracks.has(at) && (timerOn("patch", at, sp.time) || on("zeroday") || !S.st.crackEvery));
    case "insider": return has(first, "watch");
    case "open": return has("shared", "patrol") || on("sweep");
    case "lost": return S.globals.has("carry") || on("encrypt");
    case "spoof": return on("deepfake") || (S.st.boss && S.bossHp === 0);
  }
  return false;
}
// 今その敵を止める予定の「一度で外れる守り」（同じ守りが二体目までは止められないことを予兆に出すため）
function blockerOf(sp) {
  const e = D.enemies[sp.enemy], at = sp.at, first = S.st.path[0], one = a => (R.singleUse || []).includes(a);
  if (on("firewall") && e.kind !== "key") return null;
  const pick = (nid, a) => (one(a) && (nid === "*" ? S.globals.has(a) : has(nid, a)) ? nid + ":" + a : null);
  switch (e.kind) {
    case "key": return on("mfa") ? null : pick(at, "door") || pick(at, "mfa");
    case "crack": return pick(at, "door");
    case "ransom": return pick(at, "door") || (S.cracks.has(at) ? pick("*", "backup") : null);
    case "insider": return pick(first, "watch");
    case "open": return on("sweep") ? null : pick("shared", "patrol");
    case "lost": return on("encrypt") ? null : pick("*", "carry");
  }
  return null;
}
const SHOW = 3; // 対応済み・結果を残す秒数
function upcoming(keep) { // keep: マップ用。対応済みでも、敵が入口に着くまで道筋を残す
  const reveal = (S.timers.test || 0) > S.t || on("blackbox");
  const win = on("blackbox") ? 30 : reveal ? 20 : warnSec(); // ブラックボックステストは「外から試す」より先まで見える
  S.tags = S.tags || {}; S.tagN = S.tagN || 0;
  const list = [];
  const used = new Set();
  S.spawns.forEach((s, k) => {
    if (S.st.id === "tutorial" && k > S.done.size) return;
    let state;
    if (S.done.has(k)) {
      const r = S.results[k];
      if (!r || S.t - r.t > SHOW || !S.tags[k]) return;
      if (S.readyAt[k] !== undefined && r.t - S.readyAt[k] > SHOW) return; // 対応済みで消したものは、もう出さない
      state = r.res;
    } else {
      if (s.time - S.t > win) return;
      const b = ready(s) ? blockerOf(s) : null;
      if (ready(s) && !(b && used.has(b))) {
        if (b) used.add(b);
        if (S.readyAt[k] === undefined) S.readyAt[k] = S.t;
        if (!keep && S.t - S.readyAt[k] > SHOW) return; // 対応済みのまま数秒たったら、予兆の一覧からは消す（マップの道筋は残す）
        state = "ready";
      } else { delete S.readyAt[k]; state = "wait"; }
    }
    if (!S.tags[k]) S.tags[k] = String.fromCharCode(65 + (S.tagN++ % 26));
    list.push({ s, k, tag: S.tags[k], state });
  });
  const rank = { wait: 0, call: 0, ready: 1, leak: 2, enter: 2, block: 2 };
  list.sort((a, b) => rank[a.state] - rank[b.state] || a.s.time - b.s.time);
  return { list, pending: list.filter(x => x.state === "wait" || x.state === "ready"), reveal, win };
}

// 右側と上の表示をまとめて描き直す（S.dirty のとき）
function renderSide() {
  renderMission();
  $("stageName").textContent = S.st.name;
  if (V2.modeLabel) showMode();
  renderBudget();
  renderReqs();
  renderHints();
  renderActions();
  renderUlts();
  $("mapnote").textContent = S.mapNote;
  $("feed").innerHTML = S.log.filter(l => l.type !== "turnh").slice(-3).reverse().map(l => `<li class="${l.type}">${esc(l.text)}</li>`).join("");
}
// 予算：回復までの秒数と、次の維持費
function renderBudget() {
  const fee = S.st.tutorial ? 0 : feeTotal(), short = fee > 0 && S.budget < fee;
  const nextIn = S.budget >= R.budgetMax ? 0 : Math.max(0, Math.ceil((regenSec() - S.bAcc) / incomeRate()));
  $("budget").textContent = `${S.budget} / ${R.budgetMax}` + (nextIn ? `・+1は${nextIn}秒後` : "") + (fee ? `・維持費-${fee}（${Math.max(0, Math.ceil(R.feeEvery - S.feeAcc))}秒後）` : "");
  $("budget").style.color = short ? "var(--leak)" : "";
  $("budget").title = short ? "次の支払いで、古い守りから外れてしまう" : "";
}
// なりすましの電話のカード
function renderReqs() {
  $("reqs").innerHTML = S.reqs.map(q => `<div class="req"><small>INCOMING CALL・のこり ${Math.max(0, Math.ceil(q.until - S.t))}秒</small>
    <p>${esc(q.sp.hint)}<br><b>「至急、情報を送ってほしい。今すぐ頼む。」</b></p>
    <div class="row"><button class="warn" data-q="${q.id}" data-v="0">すぐ対応する</button><button class="ok" data-q="${q.id}" data-v="1" title="${esc(VF.desc)}">${esc(VF.skill)}</button></div></div>`).join("");
}
// 予兆の一覧（A, B, C… の札と、のこり秒数・結果）
function renderHints() {
  const st = S.st;
  const { list: hs, reveal, win } = upcoming();
  const MAXH = 4;
  const LOOK = {
    wait: { c: "var(--leak)", bg: "" },
    ready: { c: "var(--lock)", bg: "#062a22", label: "対応済み" },
    block: { c: "var(--lock)", bg: "#062a22", label: "止めた！" },
    leak: { c: "var(--leak)", bg: "#3a0a12", label: "漏れた…" },
    enter: { c: "var(--gold)", bg: "#2a2105", label: "入り込まれた" },
    call: { c: "var(--gold)", bg: "#2a2105", label: "電話に答えて！" }
  };
  let h = hs.slice(0, MAXH).map(x => {
    const L = LOOK[x.state], left = Math.max(0, x.s.time - S.t), urgent = x.state === "wait" && left <= 3;
    const done = x.state !== "wait";
    const info = done ? `${esc(node(x.s.at).name)}・${esc(D.enemies[x.s.enemy].name)}・<b>${L.label}</b>` : `${esc(node(x.s.at).name)}・のこり ${Math.ceil(left)}秒${reveal ? "・" + esc(D.enemies[x.s.enemy].name) : ""}`;
    return `<li data-k="${x.k}" data-state="${x.state}" style="position:relative;border-left-color:${L.c}${L.bg ? ";background:" + L.bg : ""}${urgent ? ";border-left-width:6px" : ""}${done && x.state !== "ready" ? ";opacity:.85" : ""}">
      <small style="color:${L.c}"><b style="display:inline-block;min-width:1.6em;text-align:center;background:${L.c};color:#05080b;margin-right:6px">${x.tag}</b>${info}</small>${esc(x.s.hint)}${x.s.ai ? `<span class="ai-voice" title="Adaption（AutoScientist）で学習したAIが書いた文">町の声<b>AI</b>${esc(x.s.ai)}</span>` : ""}
      ${x.state === "wait" ? `<i style="position:absolute;left:0;bottom:0;height:2px;background:var(--leak);width:${Math.max(0, Math.min(100, left / win * 100))}%"></i>` : ""}</li>`;
  }).join("");
  if (hs.length > MAXH) h += `<li class="calm">ほかに ${hs.length - MAXH} 件の予兆</li>`;
  if (S.aiLive || (st.drill && st.boss)) h += `<li><small>BOSS・${esc(D.enemies[st.boss].name)}（残り ${S.bossHp}）</small>${S.globals.has("airule") ? "AIへの出口は決まりで閉じている。" : "社員が便利な社外のAIに資料を貼り付けている。10秒ごとに情報が流れ出す。"}</li>`;
  const prev = new Set([...$("hints").querySelectorAll("li[data-k]")].map(li => li.dataset.k + li.dataset.state));
  $("hints").innerHTML = h || `<li class="calm">今のところ目立った動きはない。守りを見直すチャンス。</li>`;
  $("hints").querySelectorAll("li[data-k]").forEach(li => { if (!prev.has(li.dataset.k + li.dataset.state)) pop(li, 0); });
}
// 守りのボタン（引っぱっている間は描き直さない）
function renderActions() {
  const st = S.st, tw = curTut();
  const only = tw && tw.only;
  if (!drag) $("actions").innerHTML = avail().map(a => {
    const act = isGlobal(a) ? S.globals.has(a.id) : anyPlaced(a.id);
    const cl = Math.ceil(coolLeft(a.id)), act0 = isGlobal(a) && S.globals.has(a.id);
    const dis = (cl > 0 && !act0) || S.over || (tw && (tw.wait === "next" || tw.wait === "auto" || tw.wait === "pages" || (only && !only.includes(a.id)))) || (S.budget < a.cost && !act);
    const fe = (R.fees || {})[a.id] && !st.tutorial && !(V2.wallHold && a.id === "split") ? `・維持${R.fees[a.id]}` : "";
    const cost = `予算${a.cost}${fe}` + (a.upkeep ? `・業務-${a.upkeep}` : a.once ? `・業務-${a.once}` : "");
    return `<button data-a="${a.id}" class="${S.sel === a.id ? "sel" : ""} ${act ? "on" : ""}" ${dis ? "disabled" : ""} title="${esc(a.desc + (a.upkeep ? `（置いている間、10秒ごとに業務ゲージ-${a.upkeep}）` : ""))}"><span class="sk">${esc(sk(a)).replace(/・/g, "・<wbr>").replace(/（/g, "<wbr>（")}${(S.skill[a.id] || 0) >= ultNeed(a.id) ? ` <b style="color:var(--gold)">★</b>` : ""}</span>${a.skill ? `<span class="pl">${esc(a.name)}</span>` : ""}<small>${cl > 0 && !act0 ? `あと${cl}秒` : cost}</small></button>`;
  }).join("") + verifyButton();
}
// ナリスマ（なりすまし）への守り。電話のカードと同じ「コールバック・チェック」を、守りの一覧からも押せるようにする
// 効果・コストは電話のカードの「コールバック・チェック」とまったく同じ（業務-2・予算なし）。電話が来ていないときは押せない
function verifyButton() {
  if (!V2.verifyButton || !S.st.nodes.some(n => n.id === "phone")) return "";
  const tw = curTut(), call = S.reqs[0];
  const dis = !call || S.over || (tw && (tw.wait === "next" || tw.wait === "auto" || tw.wait === "pages" || (tw.only && !tw.only.includes("verify"))));
  return `<button data-verify="1" class="${call ? "call" : ""}" ${dis ? "disabled" : ""} title="なりすましの電話が来たら、いつもの連絡先にかけ直して本物か確かめる"><span class="sk">${esc(VF.skill).replace(/・/g, "・<wbr>")}</span><span class="pl">${esc(VF.name)}</span><small>${call ? "業務-2" : "電話が来たら押す"}</small></button>`;
}
// 必殺技のボタンと理解ゲージ
function renderUlts() {
  const srcs = Object.keys(ULT_OF);
  const ready = srcs.filter(s => (S.skill[s] || 0) >= ultNeed(s));
  const prog = srcs.filter(s => ((S.skill[s] || 0) > 0 || ultLockLeft(s) > 0 || S.ultUsed[s]) && (S.skill[s] || 0) < ultNeed(s) && S.ults.has(ULT_OF[s]));
  let u = ready.map(s => `<button data-u="${s}"><span style="font-size:11px;letter-spacing:1px">▶ READY・タップで発動</span><br>${esc(sk(D.ultimates[ULT_OF[s]]))}<br><small>${esc(D.ultimates[ULT_OF[s]].name)}：${esc(D.ultimates[ULT_OF[s]].desc)}</small></button>`).join("")
    + prog.map(s => `<p class="meter">${esc(ACT[s] ? sk(ACT[s]) : VF.skill)} → ${esc(sk(D.ultimates[ULT_OF[s]]))}：${ultLockLeft(s) > 0 ? `<span style="color:var(--gold)">クールタイム中・あと約${Math.ceil(ultLockLeft(s) / 10) * 10}秒</span>` : `${S.ultUsed[s] ? "再充電" : "理解ゲージ"} <span style="display:inline-block;width:60px;height:6px;border:1px solid var(--gold);vertical-align:middle"><span style="display:block;height:100%;width:${(S.skill[s] || 0) / ultNeed(s) * 100}%;background:var(--gold)"></span></span> ${S.skill[s] || 0} / ${ultNeed(s)}`}</p>`).join("");
  const act = Object.keys(S.active).filter(on).map(k => `${sk(D.ultimates[k])}（${S.active[k] - S.t > 500 ? "ステージ中" : "のこり" + Math.ceil(S.active[k] - S.t) + "秒"}）`);
  if (act.length) u += `<p>発動中：${esc(act.join("、"))}</p>`;
  if (V2.ultFx) { const on1 = Object.keys(S.active).filter(on)[0] || ""; if ($("board").dataset.ult !== on1) $("board").dataset.ult = on1; } // 効いている間はマップのふちが光る
  // 同じ内容なら書き換えない（光るアニメーションを止めないため）
  if (renderUlts.html !== u) {
    renderUlts.html = u; $("ults").innerHTML = u;
    $("ults").querySelectorAll("button[data-u]").forEach(b => {
      if (reduceMotion() || !b.animate) return;
      b.animate([{ boxShadow: "0 0 0 0 #ffd23f00", transform: "scale(1)" }, { boxShadow: "0 0 22px 4px #ffd23fcc", transform: "scale(1.03)" }, { boxShadow: "0 0 0 0 #ffd23f00", transform: "scale(1)" }], { duration: 1100, iterations: Infinity });
    });
  }
  const ultOn = !!u;
  if (ultOn && $("ultCard").hidden) pop($("ultCard"), 0);
  $("ultCard").hidden = !ultOn;
  $("ultCard").style.borderColor = ready.length ? "var(--gold)" : "";
  $("ultCard").style.boxShadow = ready.length ? "0 0 18px #ffd23f55" : "";
}

function renderLive() {
  const g = (id, v) => { const el = $(id); el.querySelector("i").style.width = Math.max(0, v) + "%"; el.querySelector("em").textContent = Math.max(0, Math.round(v)); };
  g("gInfo", S.info); g("gWork", S.work);
  $("time").textContent = S.st.drill || (TUT_ONCE && S.st.tutorial) ? "練習中" : clock(Math.max(0, S.st.time - S.t)); // 本番も残り時間を出す
  $("bfill").style.width = (S.budget >= R.budgetMax ? 100 : S.bAcc / regenSec() * 100) + "%";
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
  svg += `<g id="clouds" pointer-events="none">${CLOUDS.map((c, i) => `<g data-c="${i}" opacity="${c.op}">${c.art}</g>`).join("")}</g>`;
  svg += edges.map(([a, b, ex]) => {
    const [x1, y1] = P(a), [x2, y2] = P(b), c = ex ? "#ff3b5c" : "#39c6ff";
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-opacity=".18" stroke-width="10"/>
      <line class="flow" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="2" stroke-dasharray="${ex ? "4 8" : "14 10"}"/>`;
  }).join("");
  // rules.v2.wallHold：壁のある部屋の出口（次の部屋への道の途中）に、通せんぼの壁を描く
  if (V2.wallHold) for (let i = 0; i < pathNodes.length - 1; i++) {
    if (!has(st.path[i], "split")) continue;
    const [x1, y1] = P(pathNodes[i]), [x2, y2] = P(pathNodes[i + 1]), len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const mx = x1 + (x2 - x1) * 0.5, my = y1 + (y2 - y1) * 0.5, nx = -(y2 - y1) / len * 26, ny = (x2 - x1) / len * 26;
    svg += `<line x1="${mx - nx}" y1="${my - ny}" x2="${mx + nx}" y2="${my + ny}" stroke="#2ef2c0" stroke-width="7" stroke-linecap="round" pointer-events="none"/>`;
  }
  svg += st.nodes.map(n => {
    const [x, y] = P(n), k = D.nodeKinds[n.kind], w = 156, h = 70, L = x - w / 2, T = y - h / 2;
    const ok = sel && sel.target.includes(n.kind), frozen = S.frozen.has(n.id), c = ok ? "#ffd23f" : k.color;
    const chips = (S.placed[n.id] || []).map(a => ACT[a].name)
      .concat(timerOn("patch", n.id) ? ["更新ずみ"] : [], timerOn("train", n.id) ? ["練習中"] : []);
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
// 予兆の敵が、狙う場所へ直線で近づく（予兆の残り時間に合わせて進み、0秒で着く）
// 出発点は場所ごとに、ほかの場所の箱に重ならない向きを選んで、予兆ごとに覚えておく
function approachStart(k, n) {
  S.appr = S.appr || {};
  if (S.appr[k]) return S.appr[k];
  const [cx, cy] = P(n);
  const others = S.st.nodes.filter(m => m.id !== n.id).map(P);
  const hits = (x, y) => others.some(([ox, oy]) => Math.abs(x - ox) < 96 && Math.abs(y - oy) < 50);
  const cand = [];
  for (let d = -165; d <= 180; d += 15) {
    const a = d * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a);
    let len = 0;
    while (len < 340) { const x = cx + dx * (len + 10), y = cy + dy * (len + 10); if (x < 40 || x > 960 || y < 40 || y > 520 || hits(x, y)) break; len += 10; }
    cand.push({ len, dx, dy, d });
  }
  // 長く引ける向きから順に。同じ場所に何体も来るときは、向きを変えて重ならないようにする
  cand.sort((a, b) => b.len - a.len);
  const used = Object.values(S.appr).filter(v => v.n === n.id).map(v => v.d);
  const pick = cand.find(c => c.len >= 150 && used.every(u => Math.abs(u - c.d) >= 40)) || cand[used.length % cand.length];
  return (S.appr[k] = { x: cx + pick.dx * pick.len, y: cy + pick.dy * pick.len, dx: pick.dx, dy: pick.dy, d: pick.d, n: n.id });
}
function drawApproach(list, reveal, win) {
  return list.map(x => {
    const n = node(x.s.at); if (!n) return "";
    const A = approachStart(x.k, n), [cx, cy] = P(n);
    const ex = cx + A.dx * 82, ey = cy + A.dy * 42; // 箱のふち
    const left = Math.max(0, x.s.time - S.t), p = Math.max(0, Math.min(1, 1 - left / win));
    const tx = A.x + (ex - A.x) * p, ty = A.y + (ey - A.y) * p;
    const e = D.enemies[x.s.enemy], ok = x.state === "ready", c = ok ? "#2ef2c0" : reveal ? e.color : "#ff3b5c";
    const sil = reveal ? "" : `style="filter:brightness(0) drop-shadow(0 0 3px ${c}) drop-shadow(0 0 1px ${c})"`;
    return `<g pointer-events="none" opacity="${ok ? 0.55 : 0.95}">
      <line x1="${A.x}" y1="${A.y}" x2="${tx}" y2="${ty}" stroke="${c}" stroke-width="2" stroke-opacity=".35"/>
      <line x1="${tx}" y1="${ty}" x2="${ex}" y2="${ey}" stroke="${c}" stroke-width="2" stroke-dasharray="6 6" stroke-opacity=".8"/>
      <circle cx="${ex}" cy="${ey}" r="5" fill="${c}"/>
      <g ${sil}>${foeArt(x.s.enemy, 48, tx - 24, ty - 30)}</g>
      <text x="${tx}" y="${ty + 34}" text-anchor="middle" font-family="${MONO}" font-size="13" font-weight="700" fill="${c}" stroke="#05080b" stroke-width="3" paint-order="stroke">${x.tag} ${ok ? "OK" : Math.ceil(left) + "s"}</text>${reveal ? `<text x="${tx}" y="${ty + 49}" text-anchor="middle" font-size="12" font-weight="700" fill="${c}" stroke="#05080b" stroke-width="3" paint-order="stroke">${esc(e.name)}</text>` : ""}</g>`;
  }).join("");
}
// 背景の雲：記号を雲の形に並べたもの。ゆっくり右から左へ流れる
const CLOUDS = (() => {
  // 雲の形：平らな底の上に、丸いふくらみ（中心 cx, cy・半径 r。単位は文字の高さ）をいくつか重ねる
  const T = [
    [[2.6, -1.1, 1.9], [5.8, -2.4, 2.9], [9.6, -2.1, 2.6], [12.8, -1.1, 1.8]],
    [[2.2, -0.9, 1.6], [5, -2, 2.4], [8, -1.2, 1.8]],
    [[2.4, -1, 1.7], [5.4, -2.2, 2.4], [8.6, -2.8, 2.6], [11.8, -1.6, 2], [14.4, -0.8, 1.3]]
  ];
  const CW = 0.6, CH = 1.08; // 1文字の幅と行の高さ（文字の大きさ比）
  const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // ふくらみの大きさがそれぞれ別のリズムで変わり、輪郭がもこもこ動く
  const render = (c, t) => {
    const Z = 2.2; // 細かい文字で描くため、形を拡大する
    const bumps = T[c.k].map(([cx, cy, r], i) => [cx * Z, (cy - Math.sin(t * c.breath * 0.7 + i * 2.1 + c.ph) * 0.25) * Z, r * Z * (1 + 0.1 * Math.sin(t * c.breath + i * 1.7 + c.ph))]);
    const W = Math.ceil(Math.max(...bumps.map(b => b[0] + b[2])) / CW) + 2, H = Math.ceil(Math.max(...bumps.map(b => b[2] - b[1])) / CH) + 1;
    const inC = (x, y) => { const px = x * CW, py = y * CH; return bumps.some(([cx, cy, r]) => (px - cx) ** 2 + (py - cy) ** 2 <= r * r); };
    // 底の行は、すぐ上の行の左端から右端までをつなげて平らにする
    let lo = W, hi = -1; for (let x = 0; x < W; x++) if (inC(x, -1)) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
    const at = (x, y) => y > 0 ? false : y === 0 ? x >= lo && x <= hi : inC(x, y);
    // 濃さの層は使わない。同じ明るさの記号を、風の向き（右から左）に流れる波と、ゆっくり湧く渦に合わせて次々に入れ替える
    const SEQ = "~-=+*x#%@&%#x*+=-";
    let out = "";
    for (let y = -H; y <= 0; y++) {
      let line = "";
      for (let x = 0; x < W; x++) {
        if (!at(x, y)) { line += " "; continue; }
        const flow = x * 0.35 + t * c.breath * 2.2;                       // 流れる波
        const boil = Math.sin(x * 0.5 - y * 0.9 + t * c.breath * 1.3 + c.ph) * 2.5; // 湧き上がる渦
        const k = Math.floor(flow + boil + y * 0.6 + hash(x, y, 0) * 0.7);
        line += SEQ[((k % SEQ.length) + SEQ.length) % SEQ.length];
      }
      out += `<tspan x="0" dy="${7.6 * c.sc}">${line}</tspan>`;
    }
    return `<text font-family="${MONO}" font-size="${7 * c.sc}" fill="#9fe6ff" xml:space="preserve">${out}</text>`;
  };
  const list = [
    { k: 0, sc: 1.1, y: 26, v: 9, x0: 120, op: .42, bob: 7, bs: .5, breath: 1.3, ph: 0 },
    { k: 1, sc: 1.4, y: 150, v: 5, x0: 640, op: .3, bob: 10, bs: .3, breath: .9, ph: 2 },
    { k: 2, sc: 1, y: 300, v: 7, x0: 380, op: .34, bob: 6, bs: .7, breath: 1.6, ph: 4 },
    { k: 1, sc: 1.1, y: 380, v: 11, x0: 900, op: .38, bob: 8, bs: .45, breath: 1.1, ph: 1 },
    { k: 0, sc: .9, y: 470, v: 4, x0: 60, op: .28, bob: 5, bs: .6, breath: 1.4, ph: 3 }
  ];
  list.forEach(c => (c.art = render(c, 0)));
  list.render = render;
  return list;
})();
// 雲の動き：横に流れながら、ゆっくり上下にゆれ、速さも少しずつ変わる。形と記号は0.125秒ごとに描き直す
function moveClouds(now) {
  const g = $("clouds"); if (!g) return;
  const still = reduceMotion(), t = still ? 0 : now / 1000, redraw = !still && Math.floor(t * 8) !== moveClouds.step;
  if (redraw) moveClouds.step = Math.floor(t * 8);
  g.querySelectorAll("[data-c]").forEach(el => {
    const c = CLOUDS[el.dataset.c];
    const drift = c.x0 - t * c.v - Math.sin(t * c.bs * 0.6 + c.ph) * 40; // 風が強まったり弱まったり
    const x = ((drift % 1400) + 1400) % 1400 - 300;
    const y = c.y + Math.sin(t * c.bs + c.ph) * c.bob;
    const sy = 1 + Math.sin(t * c.breath * 0.5 + c.ph) * 0.05;
    el.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(2 - sy).toFixed(3)} ${sy.toFixed(3)})`);
    if (redraw) el.innerHTML = CLOUDS.render(c, t);
  });
}
function drawFoes() {
  const st = S.st, per = {}, at = {};
  moveClouds(performance.now());
  const up = upcoming(true);
  const appr = drawApproach(up.pending, up.reveal, up.win);
  const badges = up.pending.map(x => {
    const n = node(x.s.at), [nx, ny] = P(n), j = (at[n.id] = (at[n.id] || 0) + 1) - 1;
    const left = Math.max(0, Math.ceil(x.s.time - S.t)), bx = nx + 64 - j * 46, by = ny - 50;
    const c = x.state === "ready" ? "#2ef2c0" : "#ff3b5c";
    return `<g><rect x="${bx - 20}" y="${by - 13}" width="42" height="24" fill="${x.state === "ready" ? "#062a22" : "#1a0509"}" stroke="${c}" stroke-width="${left <= 3 && x.state === "wait" ? 2.5 : 1.2}"/><text x="${bx + 1}" y="${by + 5}" text-anchor="middle" font-family="${MONO}" font-size="14" font-weight="700" fill="${c}">${x.state === "ready" ? x.tag + " OK" : x.tag + " " + left}</text></g>`;
  }).join("");
  // ポリゴンの破片（攻撃＝赤、止めた＝青緑、漏れた＝大きな赤）。時間は実時間で進める
  const now = performance.now(), FXSEC = 0.9;
  S.fx = S.fx.filter(f => (now - f.real) / 1000 < FXSEC * (f.type === "leak" ? 1.4 : 1));
  const COL = { atk: "#ff3b5c", guard: "#2ef2c0", leak: "#ff3b5c" };
  const fx = S.fx.map(f => {
    const n = node(f.n), [cx, cy] = P(n), big = f.type === "leak", dur = FXSEC * (big ? 1.4 : 1);
    const a = Math.min(1, (now - f.real) / 1000 / dur), ease = 1 - (1 - a) * (1 - a), c = COL[f.type];
    let rnd = f.id * 9301 + 49297; const R = () => ((rnd = (rnd * 9301 + 49297) % 233280) / 233280);
    let g = `<rect x="${cx - 82 - ease * 10}" y="${cy - 39 - ease * 8}" width="${164 + ease * 20}" height="${78 + ease * 16}" fill="none" stroke="${c}" stroke-width="${big ? 4 : 2.5}" opacity="${(1 - a) * 0.9}"/>`;
    const N = big ? 14 : 9;
    for (let i = 0; i < N; i++) {
      const ang = (i / N) * Math.PI * 2 + R() * 0.6, dist = (60 + R() * 40) + ease * (big ? 120 : 70), sz = (big ? 12 : 8) + R() * 10;
      const x = cx + Math.cos(ang) * dist * 1.3, y = cy + Math.sin(ang) * dist * 0.7, rot = R() * 360 + a * 240;
      g += `<polygon points="0,${-sz} ${sz * 0.9},${sz * 0.7} ${-sz * 0.8},${sz * 0.5}" transform="translate(${x} ${y}) rotate(${rot})" fill="${c}" fill-opacity="${(1 - a) * 0.75}" stroke="#fff" stroke-opacity="${(1 - a) * 0.5}" stroke-width="1"/>`;
    }
    return `<g pointer-events="none">${g}</g>`;
  }).join("");
  // 敵がいる場所：ギザギザの赤い枠が点滅する
  const hot = new Set(S.enemies.map(en => where(en)));
  const blink = 0.45 + 0.35 * Math.sin(now / 120);
  const jag = [...hot].map(id => {
    const [cx, cy] = P(node(id)), w = 86, h = 44, pts = [];
    for (let i = 0; i <= 12; i++) pts.push(`${cx - w + i * w / 6},${cy - h - (i % 2 ? 7 : 0)}`);
    for (let i = 0; i <= 6; i++) pts.push(`${cx + w + (i % 2 ? 7 : 0)},${cy - h + i * h / 3}`);
    for (let i = 0; i <= 12; i++) pts.push(`${cx + w - i * w / 6},${cy + h + (i % 2 ? 7 : 0)}`);
    for (let i = 0; i <= 6; i++) pts.push(`${cx - w - (i % 2 ? 7 : 0)},${cy + h - i * h / 3}`);
    return `<polygon points="${pts.join(" ")}" fill="none" stroke="#ff3b5c" stroke-width="2" opacity="${blink}" pointer-events="none"/>`;
  }).join("");
  // rules.v2.wallHold：壁で閉じこめている敵は、部屋ごとに1体だけ描き、STOP に人数を添える（何体いても表示が増えない）
  const heldN = {}, heldShown = new Set();
  S.enemies.forEach(en => { if (walledIn(en)) heldN[en.i] = (heldN[en.i] || 0) + 1; });
  $("foes").innerHTML = appr + jag + fx + badges + S.enemies.map(en => {
    const held = walledIn(en);
    if (held && heldShown.has(en.i)) return "";
    if (held) heldShown.add(en.i);
    const a = node(st.path[en.i]), b = node(st.path[Math.min(en.i + 1, st.path.length - 1)]);
    const [x1, y1] = P(a), [x2, y2] = P(b), e = D.enemies[en.key];
    const k = held ? "held:" + en.i : where(en), i = (per[k] = (per[k] || 0) + 1) - 1;
    const ex = x1 + (x2 - x1) * en.p - 30 + i * 30, ey = y1 + (y2 - y1) * en.p - 60;
    // 壁（部屋を分ける）で遅くなっている敵には SLOW を出す（rules.v2.wallHold：壁で止まっている敵には STOP）
    const walled = !en.ransom && en.i < st.path.length - 1 && has(st.path[en.i], "split") && (!V2.wallHold || held);
    const slow = walled ? `<text x="${ex}" y="${ey - (en.hidden ? 22 : 52)}" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" fill="#2ef2c0" stroke="#05080b" stroke-width="3" paint-order="stroke">${V2.wallHold ? (held && heldN[en.i] > 1 ? `STOP ×${heldN[en.i]}` : "STOP") : "SLOW"}</text>` : "";
    if (en.hidden) return `<g><polygon points="${ex},${ey - 17} ${ex + 17},${ey} ${ex},${ey + 17} ${ex - 17},${ey}" fill="none" stroke="#ff3b5c" stroke-opacity=".6" stroke-dasharray="3 3"/><text x="${ex}" y="${ey + 6}" text-anchor="middle" font-family="${MONO}" font-size="16" font-weight="700" fill="#ff3b5c" fill-opacity=".7">?</text>${slow}</g>`;
    return `<g>${foeArt(en.key, 60, ex - 30, ey - 34)}<text x="${ex}" y="${ey - 38}" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="${e.color}" stroke="#05080b" stroke-width="3" paint-order="stroke">${esc(e.name)}</text>${slow}</g>`;
  }).join("");
}

$("map").addEventListener("click", ev => { const g = ev.target.closest(".node"); if (g) clickNode(g.dataset.id); });
$("map").addEventListener("keydown", ev => { const g = ev.target.closest(".node"); if (g && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); clickNode(g.dataset.id); } });
$("actions").addEventListener("click", ev => { if (dragDone) { dragDone = false; return; } const b = ev.target.closest("button[data-a]"); if (b && !b.disabled) clickAction(b.dataset.a); });
$("actions").addEventListener("click", ev => { const b = ev.target.closest("button[data-verify]"); if (b && !b.disabled && S.reqs[0]) answer(S.reqs[0].id, true); });

// 守りのボタンを押したまま、マップの場所まで引っぱって置く（マウスはそのまま、タッチは少し長押ししてから）
let drag = null, dragDone = false;
const HOLD_MS = 220, MOVE_PX = 8;
function dropNodeAt(x, y) { const el = document.elementFromPoint(x, y); const g = el && el.closest("#map .node"); return g ? g.dataset.id : null; }
function dragHover(id) {
  document.querySelectorAll("#map .node.drop").forEach(g => g.classList.remove("drop"));
  if (id) { const g = document.querySelector(`#map .node[data-id="${CSS.escape(id)}"]`); if (g) g.classList.add("drop"); }
}
function dragStart() {
  const a = ACT[drag.id];
  drag.on = true;
  if (S.sel !== drag.id) { S.sel = drag.id; S.mapNote = `${nm(a)}を置く場所まで引っぱって、指をはなそう。`; S.mapDirty = S.dirty = true; drawMap(); }
  const g = document.createElement("div");
  g.className = "dragghost"; g.textContent = sk(a);
  g.style.cssText = "position:fixed;z-index:50;pointer-events:none;padding:6px 12px;background:#ffd23f;color:#1a1000;font-weight:700;border-radius:4px;box-shadow:0 4px 18px #0008;transform:translate(-50%,-140%);white-space:nowrap";
  document.body.appendChild(g); drag.ghost = g; dragMove(drag.x, drag.y);
}
function dragMove(x, y) {
  drag.x = x; drag.y = y;
  if (!drag.on) return;
  drag.ghost.style.left = x + "px"; drag.ghost.style.top = y + "px";
  dragHover(dropNodeAt(x, y));
}
function dragEnd(x, y, cancel) {
  const d = drag; drag = null; clearTimeout(d.tm);
  if (!d.on) return;
  dragDone = true; setTimeout(() => (dragDone = false), 400);
  d.ghost.remove(); dragHover(null);
  const id = !cancel && S && !S.over ? dropNodeAt(x, y) : null;
  if (id) clickNode(id); else if (S) { S.mapNote = "置く場所の上で指をはなすと置ける。もう一度ボタンを押すとやめられる。"; S.dirty = true; }
  S && (S.dirty = true);
}
$("actions").addEventListener("pointerdown", ev => {
  dragDone = false;
  const b = ev.target.closest("button[data-a]");
  if (!b || b.disabled || !S || S.over || ev.button > 0) return;
  const a = ACT[b.dataset.a];
  if (!a || isGlobal(a)) return; // 全体の守りは押すだけ
  drag = { id: a.id, x: ev.clientX, y: ev.clientY, sx: ev.clientX, sy: ev.clientY, touch: ev.pointerType !== "mouse", on: false, held: ev.pointerType === "mouse" };
  if (drag.touch) drag.tm = setTimeout(() => { if (drag) { drag.held = true; dragStart(); if (navigator.vibrate) navigator.vibrate(15); } }, HOLD_MS);
});
window.addEventListener("pointermove", ev => {
  if (!drag) return;
  const far = Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) > MOVE_PX;
  if (!drag.on && far) {
    if (!drag.held) { clearTimeout(drag.tm); drag = null; S && (S.dirty = true); return; } // 長押しの前に動いた：ボタンの列のスクロール
    dragStart();
  }
  dragMove(ev.clientX, ev.clientY);
});
window.addEventListener("pointerup", ev => { if (drag) dragEnd(ev.clientX, ev.clientY, false); });
window.addEventListener("pointercancel", ev => { if (drag) dragEnd(ev.clientX, ev.clientY, true); });
// 長押しで引っぱっている間は、画面のスクロールを止める
$("actions").addEventListener("touchmove", ev => { if (drag && (drag.on || drag.held)) ev.preventDefault(); }, { passive: false });
$("actions").addEventListener("contextmenu", ev => { if (drag) ev.preventDefault(); });
$("ults").addEventListener("click", ev => {
  const b = ev.target.closest("button[data-u]"), tw = curTut();
  if (!b || S.over) return;
  if (!tw) return useUlt(b.dataset.u);
  if (tw.wait === "ult:" + b.dataset.u) { useUlt(b.dataset.u); S.tut++; showTut(); } // 練習で必殺技を押す場面
});
$("reqs").addEventListener("click", ev => { const b = ev.target.closest("button[data-q]"); if (b) answer(+b.dataset.q, b.dataset.v === "1"); });
$("pause").onclick = pauseMenu;
document.addEventListener("keydown", ev => {
  const next = ev.key === "Enter" || ev.key === " " || ev.key === "ArrowRight";
  if (brief && !$("modal").hidden && !(document.activeElement && document.activeElement.tagName === "SUMMARY") && (next || ev.key === "ArrowLeft")) {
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
  modal(`<h3>PAUSE</h3><p>${esc(S.st.name)}　${S.st.tutorial ? "練習中" : waveName(S.st,S.wave)}</p>
    <div class="list"><button id="pR">再開する</button><button id="pA">最初からやり直す</button>${MEMO_ON ? '<button id="pM">先輩のメモ</button>' : ""}<button id="pS">設定</button><button id="pT">タイトルへ</button></div>`);
  if (MEMO_ON) $("pM").onclick = () => showMemo(pauseMenu);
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
function back() { return `<div class="row"><button id="mBack">もどる</button></div>`; }
function selectStage() {
  const count = D.stages.filter(st=>!st.tutorial && cleared.has(st.id)).length;
  modal(`<h3>ミナトハラ防衛作戦</h3><p>町の情報を守り、ミラージュを倒そう。　${count} / 7</p>
    <div class="road">${D.stages.map((st,i)=>{
      if (TUT_SHOP && st.tutorial) return ""; // パン屋のステージはマップに出さない
      // 開発者モード（rules.v2.devMode、URL に ?dev=1）のときは、全ステージを最初から選べる。ふつうに開いたときは今までどおり
      const open = !!window.LL_DEV || i === 0 || (TUT_SHOP && i === FIRST) || cleared.has(D.stages[i-1].id) || cleared.has(st.id);
      const rank = best[st.id]?.rank || "";
      const score = stars[st.id] || 0;
      const status = !open ? "未解放" : cleared.has(st.id) ? ("★".repeat(score) || "CLEAR")+" "+rank : "挑戦する";
      return `<button data-s="${i}" class="${st.mid||st.boss?'rival':''}" ${open?'':'disabled'}>
        <b>${i||'練習'}</b><span>${esc(st.place)}<small>${esc(st.goal||'操作を覚えよう')}</small></span>
        <strong>${st.mid||st.boss ? foeHead(st.mid||st.boss,40):''}${esc(status)}</strong></button>`;
    }).join("")}</div>${back()}`);
  $("mbox").querySelectorAll("[data-s]").forEach(b => b.onclick = () => newStage(+b.dataset.s));
  $("mBack").onclick = closeModal;
}
function showBook() {
  // 敵の図鑑はタイトルの「図鑑」（index.html の #gallery）にまとめた。ここは必殺技だけ
  modal(`<h3>図鑑：必殺技</h3><p>守りで敵を止めて覚醒させた必殺技が、ここに記録されます。</p><div class="book">${Object.entries(D.ultimates).map(([k, u]) =>
    book.has(k) ? `<div><b>${esc(sk(u))}</b><br><small>${esc(u.name)}</small><br>${esc(u.real)}</div>` : `<div class="no"><b>？？？</b><br>まだ覚醒していない</div>`).join("")}</div>
    <div class="row"><button id="toFoes">敵の図鑑へ</button><button id="mBack">もどる</button></div>`);
  $("mBack").onclick = closeModal;
  $("toFoes").onclick = () => { closeModal(); if ($("tGallery")) $("tGallery").click(); };
}
function settings(ret) {
  const radio = (name, opts) => opts.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}" ${String(CFG[name]) === String(v) ? "checked" : ""}>${l}</label>`).join("");
  modal(`<h3>設定</h3><form class="set" id="setForm">
    <fieldset><legend>むずかしさ</legend>${radio("diff", Object.entries(DIFF).map(([k, d]) => [k, d.name]))}</fieldset>
    <fieldset><legend>ゲームの速さ</legend>${radio("speed", [[0.75, "ゆっくり"], [1, "ふつう"], [1.25, "はやい"]])}</fieldset>
    <fieldset><legend>チュートリアルと守りの練習</legend>${radio("tutorial", [["auto", "はじめての時だけ"], ["always", "毎回見る"]])}</fieldset>
    <fieldset><legend>画面の走査線</legend>${radio("scan", [[true, "あり"], [false, "なし"]])}</fieldset>
  </form>
  <p style="margin-top:12px"><button id="mReplay">チュートリアルと練習をもう一度見る</button><br><small id="mReplayNote">練習は、はじめてのステージでだけ出ます（このブラウザに記録）。押すと記録を消し、次の「はじめる」からチュートリアル、各ステージの前に練習がまた出ます。</small></p>
  <div class="row"><button class="ok" id="mBack">決定</button></div>`);
  $("mReplay").onclick = () => {
    drilled.clear(); store.set("drilled", []); store.set("waveDrills", []); store.set("waveTry", []); store.set("replayTutorial", true);
    $("mReplayNote").textContent = "記録を消しました。次の「はじめる」はチュートリアルから始まり、各ステージの前に練習が出ます。";
  };
  $("setForm").onchange = ev => {
    const t = ev.target; CFG[t.name] = t.name === "speed" ? +t.value : t.name === "scan" ? t.value === "true" : t.value;
    store.set("settings", CFG); document.body.classList.toggle("scan", CFG.scan);
  };
  $("mBack").onclick = () => (ret ? ret() : closeModal());
}
$("tStart").onclick = () => {
  const replay = store.get("replayTutorial", false);
  if (replay) store.set("replayTutorial", false);
  // 「はじめる」はいつも最初から：チュートリアルをまだクリアしていなければチュートリアル、していればステージ1。
  // 続きのステージは「ステージ選択」から選ぶ
  if (TUT_SHOP) return newStage(FIRST); // チュートリアルはステージ1の最初に入っている（はじめての時・「毎回見る」のとき）
  newStage(replay || CFG.tutorial === "always" || !cleared.has(D.stages[0].id) ? 0 : 1);
};
$("tSelect").onclick = selectStage;
$("tBook").onclick = showBook;
$("tSettings").onclick = () => settings();
if ($("tMemo")) { $("tMemo").hidden = !MEMO_ON; $("tMemo").onclick = () => showMemo(); }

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
window.LL_DEBUG = { get S() { return S; }, tick, newStage, helpFor, clickNode, clickAction, answer, useUlt }; // clickNode などはバランス確認用（tools/balance_sim.js）
// 開発者モード（rules.v2.devMode）のコマンド。js/dev.js から呼ぶ。ふつうに開いたときは作らない
if (window.LL_DEV) window.LL_DEBUG.dev = {
  stages: () => D.stages.map((st, i) => ({ i, place: st.place, hidden: TUT_SHOP && !!st.tutorial })),
  play: (i, skipTry) => newStage(i, skipTry ? {} : undefined), // skipTry：体験フェーズを飛ばして本番から
  map: selectStage,
  budget: () => { if (S && !S.over) { S.budget = R.budgetMax; S.dirty = true; } },
  ult: () => { if (S && !S.over) { Object.keys(ULT_OF).forEach(a => { if (S.ults.has(ULT_OF[a])) S.skill[a] = ultNeed(a); }); S.dirty = true; } },
  clear: () => { if (S && !S.over && !S.st.tutorial) { finish(); return true; } return false; }
};
showTitle();
requestAnimationFrame(loop);
}
