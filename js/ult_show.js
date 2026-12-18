// 必殺技の派手な演出と、必殺技ごとの専用効果音（rules.v2.ultShow / ultSfx）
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
    if (!calm) { // 画面をゆらす（マップだけ。ゲームの操作はそのまま）
      const m = board.querySelector(".map-area");
      if (m) { m.classList.remove("ushake"); void m.offsetWidth; m.classList.add("ushake"); setTimeout(() => m.classList.remove("ushake"), 650); }
    }
    setTimeout(() => el.remove(), calm ? 1100 : 2300);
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
