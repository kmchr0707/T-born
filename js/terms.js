// 呼び名の切り替え（rules.v2.leakLockNames）
// 画面に出す言葉だけを「予兆」→「LEAK」、「守り」→「LOCK」に合わせる。ゲーム名 LEAK/LOCK とそろえるため。
// data.js・game.js・ui.js の文やAIの文そのものは書き換えない。画面に出る直前に言葉を置きかえるだけなので、
// rules.v2.leakLockNames を false にすると、すべて前の呼び名（予兆・守り）に戻る。
// 「守る」「守りながら」「守り切った」「守り抜く」「守り手」など、動詞や人を表す言葉はそのまま残す。
(() => {
  const on = !!(window.LL_DATA && window.LL_DATA.rules && window.LL_DATA.rules.v2 && window.LL_DATA.rules.v2.leakLockNames);
  const HAS = /予兆|守り/;
  // 先に、決まった言い回しをまとめて置きかえる（「LOCKのコマンド」より「LOCKコマンド」の方が短く読みやすい）
  const PHRASES = [
    ["守りの対応表", "LOCK対応表"],
    ["守りのコマンド", "LOCKコマンド"],
    ["守り方", "LOCK"],
    ["守りすぎ", "LOCKしすぎ"]
  ];
  // 「守り」のあとに続くと動詞・別の言葉になるもの（守りながら、守り切る、守りきれ、守り抜く、守り手、「町を守り、」…）
  const KEEP_AFTER = /^(ながら|抜|切|きれ|きっ|きる|きろ|きり|たい|手|続|、)/;
  const KEEP_BEFORE = /[見お]$/; // 見守り、お守り
  function fix(text) {
    if (!on || typeof text !== "string" || !HAS.test(text)) return text;
    let s = text;
    PHRASES.forEach(([a, b]) => { s = s.split(a).join(b); });
    s = s.replace(/守り/g, (m, i, all) => (KEEP_AFTER.test(all.slice(i + 2)) || KEEP_BEFORE.test(all.slice(0, i))) ? m : "LOCK");
    return s.replace(/予兆/g, "LEAK");
  }
  // Adaption で学習したモデルの文（町の声・アオイ先輩のひとこと）。
  // モデルの出力（js/ai_text.js）は1文字も変えず、表示するときに同じ置きかえをかけるだけ。
  const ai = fix;

  // 画面の文字（index.html の固定の文と、あとから描き足される文）を、出た瞬間に置きかえる
  const ATTRS = ["title", "aria-label", "placeholder", "alt"];
  const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1 };
  function fixText(node) {
    if (node.parentNode && SKIP[node.parentNode.nodeName]) return;
    const v = node.data; if (!HAS.test(v)) return;
    const f = fix(v); if (f !== v) node.data = f;
  }
  function fixAttrs(el) {
    ATTRS.forEach(a => { const v = el.getAttribute(a); if (v && HAS.test(v)) el.setAttribute(a, fix(v)); });
  }
  function fixTree(root) {
    if (root.nodeType === 3) return fixText(root);
    if (root.nodeType !== 1 || SKIP[root.nodeName]) return;
    fixAttrs(root);
    root.querySelectorAll("[title],[aria-label],[placeholder],[alt]").forEach(fixAttrs);
    if (!HAS.test(root.textContent)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) fixText(n);
  }
  function watch() {
    fixTree(document.body);
    if (document.title && HAS.test(document.title)) document.title = fix(document.title);
    new MutationObserver(list => list.forEach(m => {
      if (m.type === "characterData") fixText(m.target);
      else if (m.type === "attributes") fixAttrs(m.target);
      else m.addedNodes.forEach(fixTree);
    })).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (on) {
    if (document.body) watch(); else document.addEventListener("DOMContentLoaded", watch);
  }
  window.LL_TERMS = { on, fix, ai, LEAK: on ? "LEAK" : "予兆", LOCK: on ? "LOCK" : "守り" };
})();
