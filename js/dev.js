// 開発者モード（rules.v2.devMode）
// 入り方：URL の最後に ?dev=1 を付けて開く。またはタイトル画面で、キーボードから「leakdev」と打つ（スマホはロゴを7回すばやくタップ）。
// 入ると、ステージマップで全ステージを最初から選べる。右上の小さな「DEV」からコマンドを打てる。
// 保存データは開発者用に分かれる（js/storage_scope.js）ので、ふつうの進み具合・クリア記録・チュートリアルの記録は変わらない。
// ふつうに開いたときは、画面に何も出さない。
(() => {
  "use strict";
  const v2 = (window.LL_DATA && window.LL_DATA.rules && window.LL_DATA.rules.v2) || {};
  if (!v2.devMode) return;
  const $ = id => document.getElementById(id);
  const urlWith = on => {
    const u = new URL(location.href);
    if (on) u.searchParams.set("dev", "1"); else u.searchParams.delete("dev");
    return u.toString();
  };

  // ===== ふつうのとき：隠しコマンドだけを待つ（見た目は変えない） =====
  if (!window.LL_DEV) {
    const WORD = "leakdev";
    const onTitle = () => $("title") && !$("title").hidden;
    let typed = "";
    document.addEventListener("keydown", e => {
      if (!onTitle() || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      typed = (typed + e.key.toLowerCase()).slice(-WORD.length);
      if (typed === WORD) location.href = urlWith(true);
    });
    const logo = document.querySelector("#title h1");
    let taps = [];
    if (logo) logo.addEventListener("click", () => {
      const now = Date.now();
      taps = taps.filter(t => now - t < 3000).concat(now);
      if (taps.length >= 7) location.href = urlWith(true);
    });
    return;
  }

  // ===== 開発者モード =====
  const api = () => window.LL_DEBUG && window.LL_DEBUG.dev;
  const css = document.createElement("style");
  css.textContent = `
#devBtn{position:fixed;right:4px;top:4px;opacity:.7;z-index:9999;font:700 11px/1 "JetBrains Mono",monospace;padding:4px 6px;border:1px solid #ff3d7f;background:#1a0710cc;color:#ff7aa5;border-radius:4px;cursor:pointer;letter-spacing:.08em}
#devPanel{position:fixed;right:4px;top:30px;z-index:9999;width:min(360px,calc(100vw - 12px));max-height:calc(100vh - 44px);overflow:auto;background:#0b0f16f2;color:#d9f6ff;border:1px solid #ff3d7f;border-radius:8px;padding:10px;font:12px/1.5 "JetBrains Mono",monospace;box-shadow:0 6px 24px #000a}
#devPanel[hidden]{display:none}
#devPanel h4{margin:0 0 6px;font-size:12px;color:#ff7aa5}
#devPanel .grid{display:grid;grid-template-columns:1fr auto auto;gap:4px 6px;align-items:center;margin-bottom:8px}
#devPanel button{font:inherit;padding:3px 7px;background:#16202c;color:#d9f6ff;border:1px solid #33475c;border-radius:4px;cursor:pointer}
#devPanel button:hover{border-color:#2ef2c0}
#devPanel .row{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px}
#devPanel input{width:100%;box-sizing:border-box;font:inherit;padding:5px 7px;background:#000;color:#2ef2c0;border:1px solid #33475c;border-radius:4px}
#devPanel output{display:block;margin-top:6px;white-space:pre-wrap;color:#9fb3c8;min-height:1.5em}`;
  document.head.append(css);

  const btn = document.createElement("button");
  btn.id = "devBtn"; btn.type = "button"; btn.textContent = "DEV";
  btn.title = "開発者モード（全ステージ解放・コマンド）";
  const panel = document.createElement("div");
  panel.id = "devPanel"; panel.hidden = true;
  document.body.append(btn, panel);

  const HELP = [
    "help          このヘルプ",
    "map           ステージマップ（全部解放）",
    "stage N       ステージNへ（体験フェーズから）",
    "play N        ステージNへ（本番から）",
    "money         予算を上限まで",
    "ult           今使える必殺技をすぐ撃てる状態に",
    "clear         今の本番をクリア扱いにする",
    "reset         開発者用の保存データを消す",
    "exit          開発者モードをやめる"
  ].join("\n");

  function stagesList() {
    const d = api();
    return d ? d.stages().filter(s => !s.hidden) : [];
  }
  function say(text) { const o = panel.querySelector("output"); if (o) o.textContent = text; }

  function run(line) {
    const d = api();
    const [cmd, arg] = line.trim().toLowerCase().split(/\s+/);
    const n = Number(arg);
    const valid = Number.isInteger(n) && stagesList().some(s => s.i === n);
    switch (cmd) {
      case "": return;
      case "help": case "?": return say(HELP);
      case "map": close(); return d.map();
      case "stage": case "s":
        if (!valid) return say("ステージ番号がない： " + stagesList().map(s => s.i).join(", "));
        close(); return d.play(n, false);
      case "play": case "p":
        if (!valid) return say("ステージ番号がない： " + stagesList().map(s => s.i).join(", "));
        close(); return d.play(n, true);
      case "money": d.budget(); return say("予算を上限にした");
      case "ult": d.ult(); return say("必殺技を撃てる状態にした（そのステージで使えるものだけ）");
      case "clear": if (d.clear()) return close(); return say("本番中だけ使える");
      case "reset": {
        const pre = window.LL_SAVE_PREFIX;
        if (!pre) return say("消せない（保存データが分かれていない）");
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const k = localStorage.key(i);
          if (k && k.startsWith(pre)) localStorage.removeItem(k);
        }
        location.reload(); return;
      }
      case "exit": location.href = urlWith(false); return;
      default: return say("知らないコマンド： " + cmd + "\n" + HELP);
    }
  }

  function render() {
    const rows = stagesList().map(s =>
      `<span>${s.i}　${s.place.replace(/[&<>]/g, "")}</span><button data-try="${s.i}">体験から</button><button data-play="${s.i}">本番から</button>`).join("");
    panel.innerHTML = `<h4>開発者モード（保存データは別）</h4>
      <div class="grid">${rows}</div>
      <div class="row"><button data-cmd="map">マップ</button><button data-cmd="money">予算MAX</button><button data-cmd="ult">必殺技</button><button data-cmd="clear">クリア</button><button data-cmd="reset">記録リセット</button><button data-cmd="exit">終了</button></div>
      <input id="devCmd" placeholder="コマンド（help）" autocomplete="off" spellcheck="false">
      <output></output>`;
    panel.querySelectorAll("[data-try]").forEach(b => b.onclick = () => run("stage " + b.dataset.try));
    panel.querySelectorAll("[data-play]").forEach(b => b.onclick = () => run("play " + b.dataset.play));
    panel.querySelectorAll("[data-cmd]").forEach(b => b.onclick = () => run(b.dataset.cmd));
    const input = panel.querySelector("#devCmd");
    input.onkeydown = e => {
      e.stopPropagation(); // ゲームのショートカットキーに渡さない
      if (e.key === "Enter") { const t = input.value; input.value = ""; run(t); }
      if (e.key === "Escape") close();
    };
    input.onkeyup = input.onkeypress = e => e.stopPropagation();
  }
  function open() { render(); panel.hidden = false; panel.querySelector("#devCmd").focus(); }
  function close() { panel.hidden = true; }
  btn.onclick = () => (panel.hidden ? open() : close());
})();
