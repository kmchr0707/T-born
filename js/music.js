// LEAK/LOCK のBGM（通常ステージ・中ボス・ラスボスで曲を切り替える）と、BGM音量の設定。
(() => {
  const normal = document.getElementById('stageMusic');
  const mid = document.getElementById('midMusic');
  const final = document.getElementById('finalMusic');
  let music = normal;
  const game = document.getElementById('game');
  const box = document.getElementById('mbox');
  const key = 'leaklock.musicVolume';
  let volume = 20;
  try {
    const saved = Number(localStorage.getItem(key) ?? 20);
    if (Number.isInteger(saved) && saved >= 0 && saved <= 100) volume = saved;
  } catch {}
  music.volume = volume / 100;

  function syncMusic() {
    const s = window.LL_DEBUG?.S;
    // 練習中にはボス属性が変わるため、元のステージ定義で判定する。
    const stage = s && window.LL_DATA.stages[s.idx];
    if (!stage || game.hidden || s.over) {
      music.pause();
      if (music.currentTime) music.currentTime = 0;
      return;
    }
    const next = stage.boss ? final : stage.mid ? mid : normal;
    if (music !== next) {
      music.pause();
      if (music.currentTime) music.currentTime = 0;
      music = next;
      music.volume = volume / 100;
    }
    if (!volume || document.hidden || box.querySelector('#pR, #setForm') && !document.getElementById('modal').hidden) {
      music.pause();
    } else if (music.paused) {
      music.play().catch(() => {});
    }
  }
  const observer = new MutationObserver(() => {
    const form = box.querySelector('#setForm');
    if (form && !box.querySelector('#musicVolume')) {
      const field = document.createElement('fieldset');
      field.innerHTML = '<legend>BGM音量</legend><input id="musicVolume" aria-label="BGM音量" type="range" min="0" max="100" step="1"> <output for="musicVolume"></output>';
      const slider = field.querySelector('input');
      const output = field.querySelector('output');
      slider.value = volume;
      output.value = volume + '%';
      slider.oninput = () => {
        volume = slider.valueAsNumber;
        music.volume = volume / 100;
        output.value = volume + '%';
        try { localStorage.setItem(key, String(volume)); } catch {}
      };
      slider.onchange = e => e.stopPropagation();
      form.append(field);
    }
    syncMusic();
  });
  observer.observe(game, {attributes:true, attributeFilter:['hidden']});
  observer.observe(document.getElementById('modal'), {attributes:true, attributeFilter:['hidden']});
  observer.observe(box, {childList:true});
  observer.observe(document.getElementById('stageName'), {childList:true});
  document.addEventListener('visibilitychange', syncMusic);
  document.addEventListener('click', syncMusic);
})();
