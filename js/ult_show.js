// 必殺技の派手な演出と、必殺技ごとの専用効果音（rules.v2.ultShow / ultMotif / ultSfx）
// 見た目（HTML+CSS）と音（Web Audio でコードから合成）だけで、外部の素材は使わない。
// ゲームの仕組み・数値・敵の動きには一切さわらず、game.js の useUlt から1回だけ呼ばれる。ゲームは止めない。
(function () {
  "use strict";
  const V2 = () => (window.LL_DATA && window.LL_DATA.rules && window.LL_DATA.rules.v2) || {};
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 必殺技ごとの色（主役の色・副の色）と、ひと言のかけ声
  const THEME = {
    firewall: ["#ff7a1a", "#ffd23f", "BURN!"],
    mfa: ["#2ef2c0", "#8fe9ff", "LOCK!"],
    sweep: ["#3fd0ff", "#c8f3ff", "SCAN!"],
    zeroday: ["#7dff6a", "#2ef2c0", "PATCH!"],
    soc: ["#ff3b5c", "#ffd7a8", "LOCK ON!"],
    zerotrust: ["#b18cff", "#8fe9ff", "VERIFY!"],
    encrypt: ["#ffd23f", "#ffffff", "ENCRYPT!"],
    restore: ["#6cc4ff", "#b8ffe9", "REWIND!"],
    blackbox: ["#ffffff", "#b18cff", "BOOM!"],
    deepfake: ["#ff4fd8", "#2ef2c0", "REAL!"]
  };

  // ====== 見た目 ======
  function show(u, info) {
    const board = document.getElementById("board");
    if (!board) return;
    const th = THEME[u] || ["#2ef2c0", "#ffffff", "GO!"], calm = reduce();
    const map = document.getElementById("map"), mr = map.getBoundingClientRect(), br = board.getBoundingClientRect();
    const cx = mr.left - br.left + mr.width / 2, cy = mr.top - br.top + mr.height / 2;
    const el = document.createElement("div");
    el.className = "ushow u-" + u + (calm ? " calm" : "");
    el.setAttribute("aria-hidden", "true");
    el.style.cssText = `--uc:${th[0]};--uc2:${th[1]};--cx:${cx}px;--cy:${cy}px`;
    let h = `<i class="u-flash"></i><i class="u-vig"></i><i class="u-speed"></i>`;
    h += `<i class="u-ring"></i><i class="u-ring r2"></i><i class="u-ring r3"></i>`;
    for (let k = 0; k < 30; k++) {
      const a = (k / 30) * 360 + Math.random() * 12, d = 140 + Math.random() * 260, s = 5 + Math.random() * 9;
      h += `<i class="u-p" style="--a:${a}deg;--d:${d}px;--s:${s}px;animation-delay:${(Math.random() * .18).toFixed(2)}s"></i>`;
    }
    h += `<div class="u-title"><small>${th[2]}</small><b>${esc(info.name)}</b><span>${esc(info.term || "")}</span></div>`;
    if (info.hits) h += `<div class="u-hits">×${info.hits}</div>`;
    el.innerHTML = h;
    board.appendChild(el);
    if (V2().ultMotif) motif(u, el, mr, br, calm); // 用語ごとのモチーフ（炎・南京錠・レーダーなど）を重ねる
    if (!calm) { // 画面をゆらす（マップだけ。ゲームの操作はそのまま）
      const m = board.querySelector(".map-area");
      if (m) { m.classList.remove("ushake"); void m.offsetWidth; m.classList.add("ushake"); setTimeout(() => m.classList.remove("ushake"), 650); }
    }
    setTimeout(() => el.remove(), calm ? 1100 : 2300);
  }
  // ====== 用語に合わせたモチーフ演出（rules.v2.ultMotif）======
  // 必殺技のもとになった用語を、大きな絵で見せる。ファイアウォール＝炎の壁、多要素認証＝南京錠、など。
  // 見た目だけ（SVG と CSS のアニメーション）。上の共通の派手な演出（フラッシュ・輪・技名）に重ねて出る。
  const R = (a, b) => a + Math.random() * (b - a);
  const lockSvg = (cls, color) => `<svg class="mo-lock ${cls}" viewBox="0 0 100 124" aria-hidden="true"><path class="sh" d="M28 58V40a22 22 0 0 1 44 0v18" fill="none" stroke="#e8f4ff" stroke-width="10" stroke-linecap="round"/><rect x="12" y="54" width="76" height="64" rx="11" fill="${color}" stroke="#fff" stroke-width="3"/><circle cx="50" cy="82" r="9" fill="#05121a"/><rect x="46" y="84" width="8" height="20" rx="3" fill="#05121a"/></svg>`;
  const MOTIF = {
    firewall: () => {
      let h = `<div class="mo-wall"></div><div class="mo-fl">`;
      for (let k = 0; k < 13; k++) h += `<b style="--x:${k * 8 - 2}%;--h:${R(62, 105).toFixed(0)}%;--d:${(0.18 + Math.abs(6 - k) * 0.03 + R(0, 0.06)).toFixed(2)}s"></b>`;
      h += `</div><div class="mo-emb">`;
      for (let k = 0; k < 26; k++) h += `<i style="--x:${R(0, 100).toFixed(0)}%;--s:${R(3, 8).toFixed(1)}px;--dy:${R(40, 95).toFixed(0)}%;--dl:${R(0.2, 0.9).toFixed(2)}s"></i>`;
      return h + `</div>`;
    },
    mfa: () => lockSvg("a", "#ffb81f") + lockSvg("b", "#18d6c8") + `<div class="mo-snap"></div><div class="mo-ok">✓</div>`,
    sweep: () => {
      let h = `<div class="mo-radar"><i class="sw"></i></div><div class="mo-beam"></div>`;
      [[18, 30], [78, 24], [30, 72], [72, 70], [50, 50], [88, 52]].forEach(([x, y], k) => h += `<div class="mo-chk" style="left:${x}%;top:${y}%;animation-delay:${(0.35 + k * 0.17).toFixed(2)}s">✓</div>`);
      return h;
    },
    zeroday: () => {
      let h = `<div class="mo-code">`;
      for (let k = 0; k < 18; k++) h += `<span style="left:${k * 5.6}%;animation-delay:${R(0, 0.5).toFixed(2)}s">${"01<>{}/;#".split("").sort(() => Math.random() - .5).join("")}</span>`;
      h += `</div><div class="mo-term"><div class="bar">PATCH.EXE<i></i></div><p>$ scan --vuln … <em>BUG ×3</em></p><p>$ apply_patch --all</p><div class="pg"><i></i></div><div class="done">PATCH APPLIED ✓</div></div>`;
      ["BUG", "BUG", "BUG"].forEach((t, k) => h += `<div class="mo-bug" style="left:${22 + k * 28}%;top:${18 + (k % 2) * 56}%;animation-delay:${(0.5 + k * 0.2).toFixed(2)}s">${t}</div>`);
      return h;
    },
    soc: () => {
      let h = `<svg class="mo-laser" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${[[0, 0], [100, 0], [0, 100], [100, 100]].map(([x, y], k) => `<line x1="${x}" y1="${y}" x2="50" y2="50" style="animation-delay:${(0.55 + k * 0.07).toFixed(2)}s"/>`).join("")}</svg>`;
      [[3, 4], [71, 4], [3, 70], [71, 70]].forEach(([x, y], k) => h += `<div class="mo-mon" style="left:${x}%;top:${y}%;animation-delay:${(k * 0.08).toFixed(2)}s"><svg viewBox="0 0 40 28"><rect x="1" y="1" width="38" height="26" fill="#2a0008" stroke="currentColor" stroke-width="2"/><circle cx="20" cy="14" r="7" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="20" cy="14" r="3" fill="currentColor"/></svg><b>CAM-0${k + 1}</b></div>`);
      return h + `<svg class="mo-ret" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="34" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="50" cy="50" r="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 4"/><path d="M50 4v24M50 72v24M4 50h24M72 50h24" stroke="currentColor" stroke-width="3"/><circle cx="50" cy="50" r="3" fill="currentColor"/></svg><div class="mo-lockon">TARGET LOCKED</div>`;
    },
    zerotrust: () => {
      let h = "";
      [14, 38, 62, 86].forEach((x, k) => h += `<div class="mo-gate" style="left:${x}%;animation-delay:${(0.1 + k * 0.22).toFixed(2)}s"><i class="lamp"></i><b>VERIFY</b><u></u><u></u></div>`);
      return h + `<div class="mo-id"><div class="pic"></div><p></p><p class="s"></p><p class="s"></p><i class="scan"></i><em>VERIFIED</em></div>`;
    },
    encrypt: () => {
      let h = `<div class="mo-cipher">`;
      for (let k = 0; k < 26; k++) h += `<span style="left:${k * 3.9}%;animation-delay:${R(0, 0.5).toFixed(2)}s">${Array.from({ length: 14 }, () => "0123456789ABCDEF"[Math.floor(Math.random() * 16)]).join("")}</span>`;
      return h + `</div><svg class="mo-disk" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#0b1a24" stroke="currentColor" stroke-width="4"/><circle cx="50" cy="50" r="33" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="6 5"/><circle cx="50" cy="50" r="20" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="50" cy="50" r="7" fill="currentColor"/></svg><svg class="mo-key" viewBox="0 0 120 50" aria-hidden="true"><circle cx="26" cy="25" r="18" fill="none" stroke="currentColor" stroke-width="8"/><path d="M44 25h66M96 25v14M82 25v10" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/></svg><div class="mo-hex">AES-256 ✓</div>`;
    },
    restore: () => {
      let h = `<svg class="mo-clock" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#04121c" stroke="currentColor" stroke-width="4"/>${Array.from({ length: 12 }, (_, k) => `<path d="M50 8v7" stroke="currentColor" stroke-width="3" transform="rotate(${k * 30} 50 50)"/>`).join("")}<g class="hm"><path d="M50 50V22" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g><g class="hh"><path d="M50 50V32" stroke="currentColor" stroke-width="6" stroke-linecap="round"/></g><circle cx="50" cy="50" r="4" fill="#fff"/></svg><svg class="mo-rew" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 6a44 44 0 1 1-31 12" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><path d="M8 14l14 2-4 14z" fill="currentColor"/></svg><div class="mo-pillar"></div>`;
      for (let k = 0; k < 22; k++) h += `<b class="mo-plus" style="left:${R(8, 92).toFixed(0)}%;--s:${R(14, 30).toFixed(0)}px;animation-delay:${(0.9 + R(0, 0.7)).toFixed(2)}s">+</b>`;
      return h;
    },
    blackbox: () => {
      let h = `<svg class="mo-probe" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${Array.from({ length: 9 }, (_, k) => { const a = k / 9 * Math.PI * 2 + 0.3, x = 50 + Math.cos(a) * 70, y = 50 + Math.sin(a) * 70; return `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="50" y2="50" style="animation-delay:${(0.1 + k * 0.07).toFixed(2)}s"/>`; }).join("")}</svg>`;
      h += `<div class="mo-scene"><div class="cube">${["front", "back", "right", "left", "top", "bottom"].map(f => `<div class="face ${f}"><b>?</b></div>`).join("")}</div></div>`;
      for (let k = 0; k < 8; k++) h += `<b class="mo-q" style="--a:${k * 45}deg;animation-delay:${(0.2 + k * 0.05).toFixed(2)}s">?</b>`;
      return h + `<div class="mo-bang">!</div>`;
    },
    deepfake: () => {
      const face = `<ellipse cx="50" cy="52" rx="28" ry="36" fill="#1b2330" stroke="currentColor" stroke-width="2.5"/><ellipse cx="39" cy="46" rx="5" ry="3.5" fill="currentColor"/><ellipse cx="61" cy="46" rx="5" ry="3.5" fill="currentColor"/><path d="M38 66q12 9 24 0" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`;
      let mesh = ""; for (let k = 1; k < 8; k++) mesh += `<path d="M${22 + k * 0} ${16 + k * 10}H78" stroke="#2ef2c0" stroke-opacity=".7" stroke-width=".7"/><path d="M${20 + k * 8} 14V92" stroke="#2ef2c0" stroke-opacity=".7" stroke-width=".7"/>`;
      return `<svg class="mo-face" viewBox="0 0 100 100" aria-hidden="true"><g class="rg" style="color:#ff2a55" opacity=".7">${face}</g><g class="cy" style="color:#22e5ff" opacity=".7">${face}</g><g class="main" style="color:#ff4fd8">${face}</g><g class="mesh">${mesh}</g><path class="crack" d="M50 16l-6 22 10 10-8 18 6 14" fill="none" stroke="#fff" stroke-width="2"/></svg><i class="mo-scanl"></i>` +
        Array.from({ length: 8 }, (_, k) => `<i class="mo-shard" style="--a:${k * 45 + 20}deg;--d:${R(120, 240).toFixed(0)}px"></i>`).join("") + `<div class="mo-fake">FAKE DETECTED</div><div class="mo-real">REAL ✓</div>`;
    }
  };

  const CSS = `
.u-mo{position:absolute;pointer-events:none;overflow:hidden;color:var(--uc);--m:min(var(--mw),var(--mh))}
.u-mo>*,.mo-fl b,.mo-emb i,.mo-code span,.mo-cipher span{position:absolute;pointer-events:none}
.u-mo.out{animation:moOut .35s ease-in 1.85s forwards}
@keyframes moOut{to{opacity:0}}
/* 炎の壁 */
.mo-wall{inset:0;background:linear-gradient(var(--uc2) 3px,transparent 3px) 0 0/100% 15%,linear-gradient(90deg,var(--uc2) 3px,transparent 3px) 0 0/9% 15%;opacity:.0;animation:moWall 1.9s ease-out forwards;filter:drop-shadow(0 0 8px var(--uc))}
@keyframes moWall{0%{opacity:0;transform:translateY(-100%)}14%{opacity:.7;transform:none}60%{opacity:.5}100%{opacity:0;filter:blur(6px) brightness(2)}}
.mo-fl{left:0;right:0;bottom:0;height:100%}
.mo-fl b{left:var(--x);bottom:-6%;width:16%;height:var(--h);border-radius:50% 50% 24% 24%/85% 85% 20% 20%;background:radial-gradient(ellipse at 50% 92%,#fffbd0 0,#ffc61a 28%,#ff5a0a 58%,rgba(255,40,0,0) 74%);filter:blur(2px) drop-shadow(0 0 18px #ff6a00);transform-origin:50% 100%;transform:scaleY(0);animation:moFlame 1.75s ease-out var(--d) forwards,moFlick .16s steps(2) var(--d) 10}
@keyframes moFlame{0%{transform:scaleY(0)}22%{transform:scaleY(1)}70%{transform:scaleY(.9);opacity:1}100%{transform:scaleY(.5);opacity:0}}
@keyframes moFlick{50%{margin-left:-1.2%;margin-right:1.2%}}
.mo-emb i{left:var(--x);bottom:0;width:var(--s);height:var(--s);border-radius:50%;background:#ffd23f;box-shadow:0 0 10px 3px #ff7a1a;opacity:0;animation:moEmb 1.2s ease-out var(--dl) forwards}
@keyframes moEmb{0%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(calc(var(--dy) * -4.5)) translateX(30px)}}
/* 南京錠 */
.mo-lock{top:50%;left:50%;width:calc(var(--m) * .56);height:calc(var(--m) * .69);margin:calc(var(--m) * -.345) 0 0 calc(var(--m) * -.28);filter:drop-shadow(0 0 22px var(--uc));opacity:0}
.mo-lock.a{animation:moLockA 1.9s cubic-bezier(.2,1.2,.3,1) forwards}
.mo-lock.b{animation:moLockB 1.9s cubic-bezier(.2,1.2,.3,1) forwards}
@keyframes moLockA{0%{opacity:0;transform:translateX(-90%) rotate(-40deg) scale(1.4)}22%{opacity:1;transform:translateX(-62%) rotate(0) scale(1)}34%{transform:translateX(-58%) scale(1.12)}44%{transform:translateX(-62%) scale(1)}85%{opacity:1}100%{opacity:0;transform:translateX(-62%) scale(.9)}}
@keyframes moLockB{0%{opacity:0;transform:translateX(90%) rotate(40deg) scale(1.4)}22%{opacity:1;transform:translateX(62%) rotate(0) scale(1)}34%{transform:translateX(58%) scale(1.12)}44%{transform:translateX(62%) scale(1)}85%{opacity:1}100%{opacity:0;transform:translateX(62%) scale(.9)}}
.mo-lock .sh{transform-box:fill-box;animation:moShackle 1.9s ease-out forwards}
.mo-lock.b .sh{animation-delay:.07s}
@keyframes moShackle{0%,16%{transform:translateY(-26px)}30%,100%{transform:translateY(0)}}
.mo-snap{left:50%;top:50%;width:20px;height:20px;margin:-10px;border-radius:50%;border:8px solid #fff;box-shadow:0 0 30px var(--uc);opacity:0;animation:moSnap .8s ease-out .52s forwards}
@keyframes moSnap{0%{opacity:1;transform:scale(.3)}100%{opacity:0;transform:scale(26)}}
.mo-ok{left:50%;top:50%;font:900 calc(var(--m) * .72)/1 sans-serif;color:#fff;text-shadow:0 0 30px var(--uc),0 0 70px var(--uc);transform:translate(-50%,-50%) scale(0);opacity:0;animation:moOk 1.4s cubic-bezier(.2,1.6,.3,1) .62s forwards}
@keyframes moOk{0%{opacity:0;transform:translate(-50%,-50%) scale(3)}25%{opacity:.95;transform:translate(-50%,-50%) scale(1)}80%{opacity:.9}100%{opacity:0;transform:translate(-50%,-50%) scale(1.1)}}
/* 一斉スキャン */
.mo-radar{left:50%;top:50%;width:calc(var(--m) * .98);height:calc(var(--m) * .98);margin:calc(var(--m) * -.49);border-radius:50%;background:repeating-radial-gradient(circle,transparent 0 12%,var(--uc) 12.6% 13.4%);box-shadow:0 0 40px var(--uc),inset 0 0 40px #0006;opacity:0;animation:moFade 1.9s ease-out forwards}
.mo-radar::before{content:"";position:absolute;inset:0;background:linear-gradient(var(--uc) 1.5px,transparent 1.5px) 50% 0/100% 50% no-repeat,linear-gradient(90deg,var(--uc) 1.5px,transparent 1.5px) 0 50%/50% 100% no-repeat;opacity:.5}
.mo-radar .sw{position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 0deg,transparent 0 70%,var(--uc) 99%,#fff 100%);animation:moSpin .62s linear 3}
@keyframes moSpin{to{transform:rotate(360deg)}}
@keyframes moFade{0%{opacity:0;transform:scale(.4)}14%{opacity:.95;transform:scale(1)}80%{opacity:.9}100%{opacity:0}}
.mo-beam{left:0;right:0;top:-12%;height:12%;background:linear-gradient(transparent,var(--uc2) 85%,#fff);box-shadow:0 8px 26px var(--uc);opacity:.85;animation:moBeam 1.2s ease-in-out .1s forwards}
@keyframes moBeam{to{top:100%;opacity:.2}}
.mo-chk{font:900 calc(var(--m) * .16)/1 sans-serif;color:#fff;text-shadow:0 0 16px var(--uc),0 0 34px var(--uc);transform:translate(-50%,-50%) scale(0);opacity:0;animation:moChk 1s cubic-bezier(.2,1.8,.3,1) forwards}
@keyframes moChk{0%{opacity:0;transform:translate(-50%,-50%) scale(0)}20%{opacity:1;transform:translate(-50%,-50%) scale(1.3)}35%{transform:translate(-50%,-50%) scale(1)}85%{opacity:1}100%{opacity:0}}
/* パッチ画面 */
.mo-code{inset:0;opacity:.55}
.mo-code span{top:-30%;writing-mode:vertical-rl;font:700 16px var(--mono);color:var(--uc);text-shadow:0 0 10px var(--uc);animation:moRain 1.5s linear forwards;opacity:0}
@keyframes moRain{0%{opacity:0;transform:translateY(0)}10%{opacity:1}100%{opacity:0;transform:translateY(160%)}}
.mo-term{left:50%;top:50%;width:min(62%,calc(var(--m) * 1.4));transform:translate(-50%,-50%);background:#02100aee;border:3px solid var(--uc);box-shadow:0 0 36px var(--uc);padding:0 0 14px;font:700 clamp(13px,1.7vw,20px)/1.6 var(--mono);color:var(--uc);opacity:0;animation:moTerm 1.9s ease-out .1s forwards}
.mo-term .bar{background:var(--uc);color:#021;padding:3px 10px;font-weight:900;letter-spacing:.1em}
.mo-term p{margin:6px 14px 0}.mo-term p em{color:#ff5a6e;font-style:normal}
.mo-term .pg{margin:12px 14px 0;height:16px;border:2px solid var(--uc);background:#000}
.mo-term .pg i{display:block;height:100%;width:0;background:repeating-linear-gradient(90deg,var(--uc) 0 10px,#fff 10px 12px);animation:moPg .85s steps(14) .4s forwards}
@keyframes moPg{to{width:100%}}
.mo-term .done{margin:10px 14px 0;font-size:1.5em;font-weight:900;color:#fff;text-shadow:0 0 16px var(--uc);opacity:0;animation:moDone .2s steps(2) 1.25s forwards}
@keyframes moDone{to{opacity:1}}
@keyframes moTerm{0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}12%{opacity:1;transform:translate(-50%,-50%) scale(1)}86%{opacity:1}100%{opacity:0}}
.mo-bug{padding:2px 10px;background:#ff2a4a;color:#fff;font:900 clamp(14px,2vw,24px) var(--mono);border-radius:4px;box-shadow:0 0 16px #f24;transform:scale(0);opacity:0;animation:moBug 1s ease-out forwards}
@keyframes moBug{0%{opacity:1;transform:scale(1.6) rotate(-8deg)}30%{transform:scale(1) rotate(4deg)}60%{opacity:1;background:#ff2a4a}100%{opacity:0;transform:scale(0) rotate(90deg);background:var(--uc)}}
/* 監視センター */
.mo-laser{inset:0;width:100%;height:100%}
.mo-laser line{stroke:var(--uc);stroke-width:5;stroke-linecap:round;vector-effect:non-scaling-stroke;filter:drop-shadow(0 0 8px var(--uc));stroke-dasharray:140;stroke-dashoffset:140;opacity:0;animation:moLaser .6s ease-out forwards}
@keyframes moLaser{0%{opacity:1;stroke-dashoffset:140}50%{opacity:1;stroke-dashoffset:0}100%{opacity:0;stroke-dashoffset:0}}
.mo-mon{width:25%;color:var(--uc);opacity:0;animation:moMon 1.9s steps(1) forwards;filter:drop-shadow(0 0 10px var(--uc))}
.mo-mon svg{width:100%;display:block}.mo-mon b{position:absolute;left:6%;top:6%;font:900 12px var(--mono);color:#fff}
@keyframes moMon{0%,6%,12%,18%{opacity:0}3%,9%,15%{opacity:1}24%,84%{opacity:1}90%{opacity:.4}100%{opacity:0}}
.mo-ret{left:50%;top:50%;width:calc(var(--m) * .9);height:calc(var(--m) * .9);margin:calc(var(--m) * -.45);color:var(--uc);filter:drop-shadow(0 0 14px var(--uc));opacity:0;animation:moRet 1.9s cubic-bezier(.2,1,.3,1) forwards}
@keyframes moRet{0%{opacity:0;transform:scale(3.2) rotate(-90deg)}22%{opacity:1;transform:scale(1) rotate(0)}30%{transform:scale(.88)}38%{transform:scale(1)}85%{opacity:1}100%{opacity:0;transform:scale(1.15)}}
.mo-lockon{left:50%;top:78%;transform:translateX(-50%);font:900 clamp(16px,2.6vw,30px) var(--mono);letter-spacing:.2em;color:#fff;background:var(--uc);padding:2px 16px;opacity:0;animation:moBlink .9s steps(2) .55s 2 forwards}
@keyframes moBlink{0%{opacity:1}50%{opacity:.15}100%{opacity:1}}
/* 検問ゲート */
.mo-gate{top:8%;bottom:8%;width:12%;margin-left:-6%;opacity:0;animation:moGate 1.6s ease-out forwards}
.mo-gate u{position:absolute;top:18%;bottom:0;width:10px;background:linear-gradient(var(--uc),#0000);box-shadow:0 0 14px var(--uc)}
.mo-gate u:first-of-type{left:0}.mo-gate u:last-of-type{right:0}
.mo-gate b{position:absolute;left:-10%;right:-10%;top:0;height:18%;background:var(--uc);color:#04130e;font:900 clamp(11px,1.5vw,18px) var(--mono);display:flex;align-items:center;justify-content:center;box-shadow:0 0 22px var(--uc)}
.mo-gate .lamp{position:absolute;left:50%;top:32%;width:26%;aspect-ratio:1;margin-left:-13%;border-radius:50%;background:#ff3b5c;box-shadow:0 0 20px #f35;animation:moLamp .5s steps(1) forwards}
@keyframes moGate{0%{opacity:0;transform:translateY(-40%)}16%{opacity:1;transform:none}82%{opacity:1}100%{opacity:0}}
@keyframes moLamp{0%{background:#ff3b5c}50%,100%{background:#34ff8a;box-shadow:0 0 28px #34ff8a}}
.mo-gate:nth-child(1) .lamp{animation-delay:.25s}.mo-gate:nth-child(2) .lamp{animation-delay:.47s}.mo-gate:nth-child(3) .lamp{animation-delay:.69s}.mo-gate:nth-child(4) .lamp{animation-delay:.91s}
.mo-id{left:50%;top:50%;width:calc(var(--m) * .95);aspect-ratio:1.6;margin-top:calc(var(--m) * -.3);transform:translateX(-50%);background:#0d1830ee;border:4px solid var(--uc);border-radius:14px;box-shadow:0 0 40px var(--uc);padding:6%;opacity:0;animation:moId 1.9s cubic-bezier(.2,1.3,.3,1) .15s forwards;overflow:hidden}
.mo-id .pic{position:absolute;left:7%;top:14%;width:30%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 50% 38%,var(--uc2) 0 22%,transparent 23%),radial-gradient(ellipse at 50% 100%,var(--uc2) 0 40%,transparent 41%),#16284a;border:3px solid var(--uc)}
.mo-id p{position:absolute;left:44%;right:8%;top:20%;height:11%;background:var(--uc2);border-radius:4px;opacity:.9}
.mo-id p.s{top:40%;height:7%;opacity:.5}.mo-id p.s+p.s{top:54%}
.mo-id .scan{position:absolute;left:0;right:0;height:14%;top:-14%;background:linear-gradient(transparent,var(--uc2));box-shadow:0 0 18px var(--uc);animation:moScan .8s ease-in-out .45s forwards}
@keyframes moScan{to{top:100%}}
.mo-id em{position:absolute;right:6%;bottom:8%;font:900 clamp(18px,3vw,36px) var(--mono);font-style:normal;color:#34ff8a;border:4px solid #34ff8a;padding:0 12px;transform:rotate(-12deg) scale(3);opacity:0;animation:moStamp .4s cubic-bezier(.2,1.6,.3,1) 1.1s forwards}
@keyframes moStamp{to{opacity:1;transform:rotate(-12deg) scale(1)}}
@keyframes moId{0%{opacity:0;transform:translateX(-50%) translateY(120%) rotate(8deg)}18%{opacity:1;transform:translateX(-50%) rotate(0)}85%{opacity:1}100%{opacity:0}}
/* 暗号化 */
.mo-cipher{inset:0;opacity:.8}
.mo-cipher span{top:-40%;writing-mode:vertical-rl;font:700 clamp(12px,1.6vw,18px) var(--mono);color:var(--uc);text-shadow:0 0 8px var(--uc);opacity:0;animation:moRain 1.4s linear forwards}
.mo-disk{left:50%;top:50%;width:calc(var(--m) * .78);height:calc(var(--m) * .78);margin:calc(var(--m) * -.39);color:var(--uc);filter:drop-shadow(0 0 20px var(--uc));opacity:0;animation:moDisk 1.9s ease-out forwards}
@keyframes moDisk{0%{opacity:0;transform:scale(.3) rotate(0)}16%{opacity:1;transform:scale(1) rotate(180deg)}80%{opacity:1;transform:scale(1) rotate(900deg)}100%{opacity:0;transform:scale(1.2) rotate(1000deg)}}
.mo-key{left:50%;top:50%;width:calc(var(--m) * .95);margin-left:calc(var(--m) * -.475);margin-top:calc(var(--m) * -.2);color:#fff;filter:drop-shadow(0 0 16px var(--uc));opacity:0;animation:moKey 1.9s cubic-bezier(.2,1.2,.3,1) .1s forwards}
@keyframes moKey{0%{opacity:0;transform:translateX(120%) rotate(30deg)}25%{opacity:1;transform:translateX(0) rotate(0)}38%{transform:rotate(90deg)}50%{transform:rotate(90deg) scale(1.1)}60%{transform:rotate(90deg) scale(1)}85%{opacity:1}100%{opacity:0}}
.mo-hex{left:50%;bottom:10%;transform:translateX(-50%);font:900 clamp(18px,3vw,34px) var(--mono);color:#fff;background:var(--uc);color:#1a1200;padding:0 16px;opacity:0;animation:moDone .2s steps(2) 1.1s forwards}
/* 巻き戻し */
.mo-clock{left:50%;top:50%;width:calc(var(--m) * .72);height:calc(var(--m) * .72);margin:calc(var(--m) * -.36);color:var(--uc);filter:drop-shadow(0 0 20px var(--uc));opacity:0;animation:moFade 1.9s ease-out forwards}
.mo-clock .hm,.mo-clock .hh{transform-origin:50px 50px;transform-box:view-box}
.mo-clock .hm{animation:moRewM 1.1s cubic-bezier(.4,0,.2,1) .15s forwards}
.mo-clock .hh{animation:moRewH 1.1s cubic-bezier(.4,0,.2,1) .15s forwards}
@keyframes moRewM{to{transform:rotate(-1440deg)}}
@keyframes moRewH{to{transform:rotate(-120deg)}}
.mo-rew{left:50%;top:50%;width:calc(var(--m) * .98);height:calc(var(--m) * .98);margin:calc(var(--m) * -.49);color:var(--uc2);filter:drop-shadow(0 0 14px var(--uc));opacity:0;animation:moRew 1.4s ease-in-out forwards}
@keyframes moRew{0%{opacity:0;transform:rotate(0) scale(1.3)}15%{opacity:1}100%{opacity:0;transform:rotate(-540deg) scale(.9)}}
.mo-pillar{left:50%;bottom:0;width:36%;height:0;transform:translateX(-50%);background:linear-gradient(0deg,#fff,var(--uc2) 30%,transparent);-webkit-mask-image:linear-gradient(90deg,transparent,#000 35%,#000 65%,transparent);mask-image:linear-gradient(90deg,transparent,#000 35%,#000 65%,transparent);filter:blur(4px);opacity:0;animation:moPillar 1.1s ease-out 1s forwards}
@keyframes moPillar{0%{opacity:0;height:0}30%{opacity:.95;height:100%}100%{opacity:0;height:100%;width:60%}}
.mo-plus{bottom:-6%;font:900 var(--s)/1 sans-serif;color:#fff;text-shadow:0 0 12px var(--uc),0 0 24px var(--uc2);opacity:0;animation:moPlus 1.1s ease-out forwards}
@keyframes moPlus{0%{opacity:0;transform:translateY(0)}20%{opacity:1}100%{opacity:0;transform:translateY(-95vh) rotate(60deg)}}
/* ブラックボックス */
.mo-probe{inset:0;width:100%;height:100%}
.mo-probe line{stroke:var(--uc2);stroke-width:2.5;vector-effect:non-scaling-stroke;filter:drop-shadow(0 0 8px var(--uc2));stroke-dasharray:80;stroke-dashoffset:80;opacity:0;animation:moLaser .55s ease-out forwards}
.mo-scene{left:50%;top:50%;width:0;height:0;perspective:900px}
.mo-scene .cube{position:absolute;--s:calc(var(--m) * .5);width:var(--s);height:var(--s);left:calc(var(--s) / -2);top:calc(var(--s) / -2);transform-style:preserve-3d;animation:moCube 1.9s ease-in-out forwards}
.mo-scene .face{position:absolute;inset:0;background:#05050a;border:3px solid var(--uc2);box-shadow:0 0 30px var(--uc2),inset 0 0 40px #000;display:flex;align-items:center;justify-content:center;font:900 calc(var(--s) * .5) sans-serif;color:var(--uc);opacity:.95}
.face.front{transform:translateZ(calc(var(--s) / 2))}.face.back{transform:rotateY(180deg) translateZ(calc(var(--s) / 2))}.face.right{transform:rotateY(90deg) translateZ(calc(var(--s) / 2))}.face.left{transform:rotateY(-90deg) translateZ(calc(var(--s) / 2))}.face.top{transform:rotateX(90deg) translateZ(calc(var(--s) / 2))}.face.bottom{transform:rotateX(-90deg) translateZ(calc(var(--s) / 2))}
@keyframes moCube{0%{opacity:0;transform:scale(.2) rotateX(0) rotateY(0)}18%{opacity:1;transform:scale(1) rotateX(25deg) rotateY(120deg)}60%{transform:scale(1.05) rotateX(205deg) rotateY(420deg)}72%{transform:scale(1.25) rotateX(225deg) rotateY(460deg);filter:brightness(3)}100%{opacity:0;transform:scale(3.4) rotateX(250deg) rotateY(520deg);filter:brightness(6)}}
.mo-q{left:50%;top:50%;font:900 calc(var(--m) * .14) sans-serif;color:var(--uc2);text-shadow:0 0 14px var(--uc2);opacity:0;animation:moQ 1.4s ease-out forwards}
@keyframes moQ{0%{opacity:0;transform:translate(-50%,-50%) rotate(var(--a)) translateY(0)}25%{opacity:1;transform:translate(-50%,-50%) rotate(var(--a)) translateY(calc(var(--m) * -.45))}75%{opacity:1;transform:translate(-50%,-50%) rotate(calc(var(--a) + 180deg)) translateY(calc(var(--m) * -.5))}100%{opacity:0;transform:translate(-50%,-50%) rotate(calc(var(--a) + 200deg)) translateY(calc(var(--m) * -1))}}
.mo-bang{left:50%;top:50%;font:900 calc(var(--m) * .9)/1 sans-serif;color:#fff;text-shadow:0 0 40px var(--uc2),0 0 90px var(--uc);transform:translate(-50%,-50%) scale(0);opacity:0;animation:moOk 1s cubic-bezier(.2,1.6,.3,1) 1.15s forwards}
/* 偽の顔 */
.mo-face{left:50%;top:50%;width:calc(var(--m) * .95);height:calc(var(--m) * .95);margin:calc(var(--m) * -.475);filter:drop-shadow(0 0 20px var(--uc));opacity:0;animation:moFace 1.9s ease-out forwards}
.mo-face .rg{animation:moRgb .12s steps(2) 14}.mo-face .cy{animation:moRgb2 .12s steps(2) 14}
@keyframes moRgb{50%{transform:translate(-3px,1px)}}@keyframes moRgb2{50%{transform:translate(3px,-1px)}}
.mo-face .mesh{animation:moFade 1.2s ease-out forwards}
.mo-face .crack{stroke-dasharray:130;stroke-dashoffset:130;animation:moCrack .3s ease-out .95s forwards}
@keyframes moCrack{to{stroke-dashoffset:0}}
@keyframes moFace{0%{opacity:0;transform:scale(.5)}14%{opacity:1;transform:scale(1)}50%{transform:scale(1.04) skewX(-4deg)}56%{transform:scale(1)}60%{opacity:1;transform:scale(1.06)}68%{opacity:0;transform:scale(1.5);filter:brightness(4)}100%{opacity:0}}
.mo-scanl{left:0;right:0;top:-8%;height:8%;background:linear-gradient(transparent,#2ef2c0);box-shadow:0 0 22px #2ef2c0;animation:moBeam 1s ease-in-out .1s forwards}
.mo-shard{left:50%;top:50%;width:calc(var(--m) * .1);height:calc(var(--m) * .16);background:linear-gradient(135deg,var(--uc),#1b2330);clip-path:polygon(50% 0,100% 100%,0 80%);opacity:0;animation:moShard 1s ease-out 1.05s forwards}
@keyframes moShard{0%{opacity:1;transform:translate(-50%,-50%) rotate(var(--a)) translateY(0)}100%{opacity:0;transform:translate(-50%,-50%) rotate(calc(var(--a) + 300deg)) translateY(calc(var(--d) * -1))}}
.mo-fake{left:50%;top:42%;font:900 clamp(22px,4.4vw,52px) var(--mono);color:#ff3b5c;border:6px solid #ff3b5c;padding:0 18px;background:#000b;text-shadow:0 0 16px #f35;transform:translate(-50%,-50%) rotate(-10deg) scale(3);opacity:0;animation:moFake .9s cubic-bezier(.2,1.6,.3,1) .6s forwards}
@keyframes moFake{0%{opacity:0;transform:translate(-50%,-50%) rotate(-10deg) scale(3)}25%{opacity:1;transform:translate(-50%,-50%) rotate(-10deg) scale(1)}70%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) rotate(-10deg) scale(.9)}}
.mo-real{left:50%;top:60%;font:900 clamp(28px,5.5vw,64px) var(--mono);color:#34ff8a;text-shadow:0 0 24px #34ff8a,0 0 60px #34ff8a;transform:translate(-50%,-50%) scale(0);opacity:0;animation:moOk 1s cubic-bezier(.2,1.6,.3,1) 1.2s forwards}
.u-mo.calm>*{animation-duration:.01s!important;animation-delay:0s!important;opacity:.0}
`;
  let cssDone = false;
  function motif(u, el, mr, br, calm) {
    if (!MOTIF[u] || calm) return; // 「動きを減らす」のときは、モチーフはやめる（共通の技名だけ出す）
    if (!cssDone) { const st = document.createElement("style"); st.id = "ultMotifCss"; st.textContent = CSS; document.head.appendChild(st); cssDone = true; }
    const box = document.createElement("div");
    box.className = "u-mo out";
    box.setAttribute("aria-hidden", "true");
    box.style.cssText = `left:${mr.left - br.left}px;top:${mr.top - br.top}px;width:${mr.width}px;height:${mr.height}px;--mw:${mr.width}px;--mh:${mr.height}px`;
    box.innerHTML = MOTIF[u]();
    // 技名（.u-title）より後ろ、フラッシュ・輪より前に入れる
    const title = el.querySelector(".u-title");
    el.insertBefore(box, title);
  }

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ====== 音（Web Audio で合成） ======
  let A, noiseBuf;
  const volume = () => { try { const v = Number(localStorage.getItem("leaklock.effectsVolume") ?? 25); return Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 25; } catch (e) { return 25; } };
  function audio() {
    if (!window.AudioContext && !window.webkitAudioContext) return null;
    try {
      A = A || new (window.AudioContext || window.webkitAudioContext)();
      if (A.state === "suspended") A.resume().catch(() => {});
      if (!noiseBuf) { noiseBuf = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      return A;
    } catch (e) { return null; }
  }
  function sound(u) {
    const vol = volume();
    if (!vol || document.hidden) return;
    const a = audio(); if (!a) return;
    const t0 = a.currentTime + 0.02;
    const master = a.createGain(), comp = a.createDynamicsCompressor();
    master.gain.value = Math.min(1.6, 0.45 + vol / 100 * 2.2); // 必殺技は、ふつうの効果音より一段大きく
    master.connect(comp); comp.connect(a.destination);
    // 音の部品
    const tone = (t, f0, f1, dur, type, v, atk) => {
      const o = a.createOscillator(), g = a.createGain();
      o.type = type || "sine"; o.frequency.setValueAtTime(f0, t0 + t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + t + dur);
      g.gain.setValueAtTime(0.0001, t0 + t); g.gain.linearRampToValueAtTime(v, t0 + t + (atk || 0.006)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + t + dur);
      o.connect(g); g.connect(master); o.start(t0 + t); o.stop(t0 + t + dur + 0.02);
    };
    const noise = (t, dur, kind, f0, f1, v, q) => {
      const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      s.buffer = noiseBuf; s.loop = true; f.type = kind; f.Q.value = q || 1;
      f.frequency.setValueAtTime(f0, t0 + t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + t + dur);
      g.gain.setValueAtTime(0.0001, t0 + t); g.gain.linearRampToValueAtTime(v, t0 + t + Math.min(0.03, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + t + dur);
      s.connect(f); f.connect(g); g.connect(master); s.start(t0 + t); s.stop(t0 + t + dur + 0.02);
    };
    const boom = (t, v) => { tone(t, 120, 28, 0.9, "sine", v); noise(t, 0.5, "lowpass", 1800, 120, v * 0.8); };
    const R = (a1, b1) => a1 + Math.random() * (b1 - a1);
    switch (u) {
      case "firewall": // 炎：爆発 → うなる炎 → ぱちぱち
        boom(0, 0.9); noise(0.05, 1.1, "lowpass", 4200, 180, 0.7); tone(0.05, 90, 260, 0.9, "sawtooth", 0.22);
        tone(0.3, 180, 520, 0.6, "sawtooth", 0.12);
        for (let k = 0; k < 14; k++) noise(0.35 + k * 0.06 + R(0, 0.04), 0.04, "highpass", 3000, 6000, 0.35);
        break;
      case "mfa": // 二重の鍵：ガチャッ ×2 → 認証OKのチャイム
        [0, 0.17].forEach((t, k) => { tone(t, 260 - k * 40, 90, 0.09, "square", 0.45); noise(t, 0.05, "highpass", 2500, 5000, 0.5); });
        [880, 1175, 1760].forEach((f, k) => { tone(0.4 + k * 0.09, f, f, 0.5, "triangle", 0.3); tone(0.4 + k * 0.09, f * 2, f * 2, 0.4, "sine", 0.1); });
        noise(0.5, 0.7, "highpass", 6000, 9000, 0.08);
        break;
      case "sweep": // ソナー：ピン ×3 → 走査 → 完了
        [0, 0.34, 0.68].forEach((t, k) => tone(t, 1500, 1480, 0.5, "sine", 0.45 - k * 0.1));
        noise(0.05, 0.9, "bandpass", 400, 4200, 0.3, 6);
        tone(1.0, 988, 988, 0.18, "triangle", 0.3); tone(1.12, 1319, 1319, 0.45, "triangle", 0.34);
        break;
      case "zeroday": // グリッチ → パッチが当たる上昇音 → 決めの和音
        for (let k = 0; k < 9; k++) tone(k * 0.045, R(150, 1800), R(150, 1800), 0.04, "square", 0.22);
        noise(0, 0.4, "bandpass", 3000, 800, 0.2, 3);
        [330, 392, 494, 659, 880].forEach((f, k) => tone(0.42 + k * 0.07, f, f * 1.01, 0.2, "sawtooth", 0.2));
        [440, 554, 659].forEach(f => tone(0.82, f, f, 0.7, "square", 0.16)); boom(0.82, 0.5);
        break;
      case "soc": // レーダー → ロックオン → レーザー連射 → 爆発
        [0, 0.13, 0.26].forEach(t => tone(t, 1250, 1250, 0.09, "sine", 0.35));
        for (let k = 0; k < 7; k++) tone(0.4 + k * 0.05, 2000, 2000, 0.03, "square", 0.2);
        [0.8, 0.95, 1.1].forEach(t => { tone(t, 2600, 180, 0.2, "sawtooth", 0.3); noise(t, 0.12, "highpass", 5000, 8000, 0.2); });
        boom(1.1, 0.7);
        break;
      case "zerotrust": // 検問ゲート：ドン ×4（だんだん高く）→ 通過OK
        [0, 0.18, 0.36, 0.54].forEach((t, k) => { tone(t, 140 + k * 25, 50, 0.3, "sine", 0.7); noise(t, 0.07, "lowpass", 900, 200, 0.5); });
        tone(0.78, 1320, 1320, 0.14, "triangle", 0.3); tone(0.9, 1760, 1760, 0.5, "triangle", 0.34);
        break;
      case "encrypt": // 文字化けのピロピロ → ガチャン → 暗号化完了
        for (let k = 0; k < 22; k++) tone(k * 0.028, R(300, 2600), R(300, 2600), 0.03, "sine", 0.18);
        noise(0, 0.65, "highpass", 3000, 9000, 0.12);
        tone(0.68, 200, 70, 0.18, "square", 0.5); noise(0.68, 0.06, "highpass", 3000, 6000, 0.5);
        tone(0.85, 1568, 1568, 0.5, "triangle", 0.3); tone(0.98, 2093, 2093, 0.55, "triangle", 0.3);
        break;
      case "restore": { // 巻き戻し → 復活の和音
        const o = a.createOscillator(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
        o.type = "sawtooth"; o.frequency.setValueAtTime(2200, t0); o.frequency.exponentialRampToValueAtTime(160, t0 + 0.55);
        lfo.frequency.value = 38; lg.gain.value = 0.12; g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.18, t0 + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.6);
        lfo.connect(lg); lg.connect(g.gain); o.connect(g); g.connect(master); o.start(t0); lfo.start(t0); o.stop(t0 + 0.62); lfo.stop(t0 + 0.62);
        noise(0, 0.55, "bandpass", 3200, 400, 0.25, 4);
        [261.6, 329.6, 392, 523.3].forEach((f, k) => { tone(0.62 + k * 0.05, f, f, 1.1, "triangle", 0.3); tone(0.62 + k * 0.05, f * 2, f * 2, 0.9, "sine", 0.1); });
        [1046, 1318, 1568, 2093].forEach((f, k) => tone(0.95 + k * 0.07, f, f, 0.35, "sine", 0.16));
        break;
      }
      case "blackbox": // 重低音の大爆発 → 金属の余韻 → ブラックホールの吸い込み
        tone(0, 70, 22, 1.5, "sine", 1.0); boom(0, 1.0); noise(0, 0.9, "lowpass", 2500, 60, 0.6);
        [440, 557, 661, 880].forEach((f, k) => tone(0.05, f * (1 + k * 0.002), f, 1.4, "sine", 0.18));
        noise(0.4, 1.0, "bandpass", 120, 2400, 0.22, 2);
        break;
      case "deepfake": { // 偽の声（フォルマント）→ ガラスが割れる → 本物のファンファーレ
        const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
        o.type = "sawtooth"; o.frequency.setValueAtTime(130, t0); o.frequency.linearRampToValueAtTime(190, t0 + 0.5);
        f.type = "bandpass"; f.Q.value = 6; f.frequency.setValueAtTime(500, t0); f.frequency.exponentialRampToValueAtTime(2400, t0 + 0.5);
        g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.5, t0 + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.55);
        o.connect(f); f.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 0.6);
        noise(0.55, 0.35, "highpass", 5000, 9000, 0.7);
        for (let k = 0; k < 10; k++) tone(0.56 + k * 0.03, R(3000, 7000), R(2000, 5000), 0.12, "triangle", 0.12);
        [523, 659, 784, 1047].forEach((f2, k) => tone(0.95 + k * 0.08, f2, f2, 0.5, "square", 0.18));
        boom(0.95, 0.5);
        break;
      }
      default: tone(0, 400, 800, 0.4, "triangle", 0.4);
    }
  }

  window.LL_ULT = {
    // game.js の useUlt から呼ばれる。見た目と音は、それぞれのフラグで切り替えられる
    play(u, info) {
      const v = V2();
      try { if (v.ultShow) show(u, info || {}); } catch (e) { console.error(e); }
      try { if (v.ultSfx) sound(u); } catch (e) { console.error(e); }
    },
    sound // 試聴用（デバッグ）
  };
})();
