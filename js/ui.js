// LEAK/LOCK 画面の補助（タイトル・マップ表示・案内・図鑑・効果音など）。
// game.js の状態（window.LL_DEBUG.S）を読んで表示を足すだけで、ゲームの進行は書き換えない。
(() => {
  const byId = id => document.getElementById(id);
  const guide = byId('guide');
  const data = window.LL_DATA;
  const byAction = new Map(data.actions.map(a => [a.id,a]));
  // 練習で守りを置く場所（台本に at がないときの決まった場所）
  const lessonAt = step => step.at || ({'place:door':'web','place:watch':'desk'})[step.wait];
  // 守りのボタンの列で、el が見えていなければ真ん中まで横にスクロールする。位置はスクロール前のもの
  function centerInStrip(strip, el) {
    const bounds = strip.getBoundingClientRect(), box = el.getBoundingClientRect();
    if (box.left < bounds.left || box.right > bounds.right)
      strip.scrollLeft += box.left - bounds.left - (bounds.width - box.width) / 2;
    return box;
  }
  // タイトルで開始地点を明示し、既存のクリア記録は変更しない。
  const stages = data.stages;
  // rules.v2.tutorialInShop のときは、パン屋の練習ステージをマップや進み具合に出さない
  const hideTut = !!(data.rules.v2 && data.rules.v2.tutorialInShop);
  const finalIndex = stages.length - 1;
  const stageLabel = i => i === 0 ? 'チュートリアル' : 'ステージ ' + i + ' / ' + finalIndex;
  const shortNames = ['パン屋','ネットショップ','小学校','配送センター','中ボス','病院','町役場','最終決戦'];
  const buildings = [
    'M4 16a6 6 0 0 1 4-10h16a6 6 0 0 1 4 10v11H4ZM11 6l-3 6m11-6-3 6m11-5-3 6',
    'M4 14v13h24V14M3 13l3-8h20l3 8Q26 19 22 13Q19 19 16 13Q13 19 10 13Q6 19 3 13ZM13 27v-8h6v8',
    'M2 27h28M4 26V12h6v14m12 0V12h6v14M10 12V8l6-5 6 5v4M14 27v-6h4v6M16 10v3h2',
    'M3 27V11l13-7 13 7v16ZM9 27V14h14v13M9 18h14M9 22h14',
    'M4 9l6 4 6-8 6 8 6-4-2 15H6ZM7 28h18M12 18h1m6 0h1',
    'M5 28V5h22v23ZM16 9v9m-4.5-4.5h9M13 28v-6h6v6',
    'M2 11L16 3l14 8ZM4 25h24M2 29h28M7 14v8m6-8v8m6-8v8m6-8v8',
    'M16 3l12 5v8q0 8-12 13Q4 24 4 16V8ZM11 16l4 4 7-9'
  ];
  function progress() {
    try { return new Set(JSON.parse(localStorage.getItem('leaklock.cleared')) || []); }
    catch { return new Set(); }
  }
  function nextIndex() {
    const done = progress();
    return stages.findIndex(st => !done.has(st.id) && !(hideTut && st.tutorial));
  }
  function updateTitle() {
    const i = nextIndex();
    const resume = byId('tResume');
    resume.hidden = i < (hideTut ? 2 : 1);
    if (hideTut) { const t = byId('tStart'); if (!t.dataset.shop) { t.dataset.shop = '1'; t.replaceChildren('はじめから　町のネットショップ', Object.assign(document.createElement('small'), { textContent: 'チュートリアルから開始・記録は残ります' })); } }
    if (i > 0) {
      resume.dataset.stage = i;
      const place = document.createElement('small');
      place.textContent = stages[i].place;
      resume.replaceChildren('続きから　' + stageLabel(i), place);
    }
  }
  const normalStart = byId('tStart').onclick;
  byId('tStart').onclick = () => {
    // 設定画面で指定された再練習フラグは本体側で消費する。
    let replay = false;
    try { replay = localStorage.getItem('leaklock.replayTutorial') === 'true'; } catch {}
    if (replay) normalStart();
    else window.LL_DEBUG.newStage(hideTut ? 1 : 0); // rules.v2.tutorialInShop：チュートリアルはステージ1の最初
  };
  byId('tResume').onclick = () => {
    const i = nextIndex();
    if (i > 0 && String(i) === byId('tResume').dataset.stage) window.LL_DEBUG.newStage(i);
    else updateTitle();
  };
  updateTitle();
  new MutationObserver(updateTitle).observe(byId('title'), {attributes:true,attributeFilter:['hidden']});
  window.addEventListener('storage',updateTitle);

  function routeStrip(index) {
    const strip = document.createElement('div');
    strip.className = 'journey';
    strip.setAttribute('aria-label',stageLabel(index) + '　' + stages[index].place);
    stages.forEach((st,i) => {
      if (hideTut && st.tutorial) return;
      const dot = document.createElement('span');
      dot.textContent = i || '練';
      dot.title = st.place;
      if (i === index) dot.setAttribute('aria-current','step');
      if (i < index) dot.className = 'passed';
      strip.append(dot);
    });
    return strip;
  }

  function townMap(road,index,interactive) {
    const cleared = progress();
    road.classList.add('town-map');
    road.setAttribute('aria-label','ミナトハラのステージマップ');
    stages.forEach((st,i) => {
      if (hideTut && st.tutorial) return;
      const pin = interactive ? road.querySelector('[data-s="'+i+'"]') : document.createElement('div');
      const done = cleared.has(st.id);
      const status = interactive ? pin.querySelector('strong').textContent : done ? 'クリア' : '';
      const here = i === index;
      pin.className = 'town-pin' + (done ? ' complete':'') + (st.mid||st.boss?' rival':'');
      pin.dataset.point = i;
      if (here) pin.setAttribute('aria-current','step');
      const note = here ? (interactive ? '次の地点' : '現在地') : status;
      pin.title = stageLabel(i) + '　' + st.place + '　' + (st.goal || '操作を覚えよう');
      pin.setAttribute('aria-label',pin.title + '　' + note);
      pin.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+buildings[i]+'"/></svg>'+
        '<span><b>' + (i ? i + '　' : '練習　') + shortNames[i] + '</b><small></small></span>';
      pin.querySelector('small').textContent = note || '・';
      if (!interactive) road.append(pin);
    });
  }
  const box = byId('mbox');
  new MutationObserver(() => {
    const s = window.LL_DEBUG.S;
    if (!s || s.st.tutorial || byId('game').hidden) return;
    // 開始前、ポーズ、結果の案内を連続進行に合わせる。
    const nodes = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    while (nodes.nextNode()) {
      const node = nodes.currentNode;
      if (!node.data.includes('WAVE')) continue;
      node.data = node.data.replace('WAVE 1 を始める','防衛を始める')
        .replace('全WAVEを突破しよう','最後まで守り切ろう')
        .replace(/　全\d+ WAVE( 突破)?/g,'')
        .replace(/　WAVE \d+ \/ \d+/g,'');
    }
  }).observe(box,{childList:true,subtree:true});
  // ボスの形態名と出現予告は残す。
  const waveLabel = byId('waveIndex');
  new MutationObserver(() => {
    waveLabel.hidden = waveLabel.textContent.startsWith('WAVE ');
  }).observe(waveLabel,{childList:true});

  function decorateScreen() {
    const road = box.querySelector('.road');
    const s = window.LL_DEBUG.S;
    if (road) {
      const next = nextIndex();
      townMap(road,next,true);
      box.querySelector('h3').textContent = 'ミナトハラ防衛マップ';
      const intro = box.querySelector('p');
      intro.textContent = next < 0 ? '全ステージクリア！' : '次の地点　' + stageLabel(next);
      const count = stages.slice(1).filter(st=>progress().has(st.id)).length;
      intro.append('　｜　クリア ' + count + ' / ' + finalIndex);
      return;
    }
    if (!s || s.over || byId('game').hidden) return;
    const pause = byId('pR');
    if (pause) {
      const atlas = document.createElement('div');
      townMap(atlas,s.idx,false);
      pause.closest('.list').before(atlas);
    } else if (byId('bPage') && (s.st.drill ? s.tut === 0 : s.t === 0)) {
      const head = document.createElement('div');
      head.className = 'stage-arrival';
      head.textContent = '現在地　' + stageLabel(s.idx) + (s.st.drill ? ' ｜ 練習' : '');
      byId('bPage').prepend(head,routeStrip(s.idx));
    }
    box.scrollTop = 0;
  }
  new MutationObserver(() => {
    if (!box.querySelector('.town-map,.stage-arrival')) decorateScreen();
  }).observe(box,{childList:true});
  let atStage;
  function showLocation() {
    const s = window.LL_DEBUG.S;
    if (!s || s.over || byId('game').hidden || atStage === s) return;
    atStage = s;
    const where = byId('locationStrip');
    where.replaceChildren(routeStrip(s.idx));
    const label = document.createElement('span');
    label.textContent = (s.st.tutorial ? stageLabel(s.idx) + '\n' : '') + 'マップを見る';
    where.append(label);
    where.firstElementChild.title = stageLabel(s.idx) + '　' + stages[s.idx].place;
    where.dataset.stage = s.idx;
    where.setAttribute('aria-label','現在地　'+stageLabel(s.idx)+'　'+stages[s.idx].place+'。一時停止してマップを表示');
  }
  byId('locationStrip').onclick = () => byId('pause').click();
  new MutationObserver(showLocation).observe(byId('stageName'),{childList:true});

  const targets = {
    door: 'カギヌスミ・スキマ・ヒトジチの侵入を防ぐ。設置中は業務ゲージを消費する。',
    mfa: 'カギヌスミの合鍵を無効にする。',
    patch: 'スキマ・ヒトジチが使うひびを30秒間ふさぐ（一度止めると切れる）。',
    watch: '侵入した敵やウチガワを追い出す。凍結した部屋は復旧できない。',
    split: data.rules.v2 && data.rules.v2.wallHold ? '侵入した敵を、その部屋から奥へ進ませない。追い出すのは見張り。' : '侵入後の移動速度を半分にする。見張りと組み合わせよう。',
    encrypt: '金庫からの持ち出しとオキワスレの被害を軽減する。',
    backup: 'ヒトジチによる凍結を防ぐ。凍結後に部屋を復旧できる守りはバックアップだけ。',
    patrol: 'アケッパによる共有リンクからの流出を防ぐ。',
    train: 'ツリバリのだましメールを30秒間防ぐ（一度止めると切れる）。',
    test: '20秒間、今後20秒以内に現れる敵の名前と狙われる場所を予兆に表示する。',
    carry: 'オキワスレによる端末紛失時の流出を防ぐ。',
    airule: 'ミラージュ戦で社外AIへの定期的な流出を止める。'
  };
  byId('openGuide').onclick = () => {
    const state = window.LL_DEBUG.S;
    if (!state || state.over || !byId('modal').hidden) return;
    const list = guide.querySelector('dl');
    list.replaceChildren();
    function row(action, place, effect) {
      const term = document.createElement('dt');
      const detail = document.createElement('dd');
      term.append(action.skill ? action.skill + '（' + action.name + '）' : action.name, placeTags(action));
      const location = document.createElement('strong');
      location.textContent = place;
      detail.append(location, effect);
      list.append(term, detail);
    }
    for (const a of data.actions) {
      if (!state.avail.has(a.id)) continue;
      const places = state.st.nodes.filter(n => a.target.includes(n.kind));
      const fee = (data.rules.fees || {})[a.id], held = a.id === 'split' && data.rules.v2 && data.rules.v2.wallHold;
      const price = '（予算' + a.cost + (held ? '・維持費なし・閉じこめた敵1体ごとに業務-' + (data.rules.heldUpkeep ?? 1) : fee && !state.st.tutorial ? '・維持費' + fee + '/' + data.rules.feeEvery + '秒' : '') + ((data.rules.singleUse || []).includes(a.id) ? '・一度止めると外れる' : '') + '）';
      row(a, a.target.includes('global') ? '全体' : places.map(n => n.name).join(' ／ '), (targets[a.id] || a.desc) + price);
    }
    const phone = data.rules.v2?.verifyButton && state.st.nodes.find(n => n.id === 'phone');
    if (phone) row({ skill: data.verify.skill, name: data.verify.name, target: ['entrance'] }, phone.name, 'ナリスマのなりすましの電話を見破る。電話が来たら、カードかこのボタンで押す。（予算なし・業務-2）');
    // 既存の一時停止判定を利用。ゲームの状態は書き換えない。
    byId('modal').hidden = false;
    guide.showModal();
    guide.scrollTop = 0;
  };
  guide.onclose = () => {
    byId('modal').hidden = true;
    byId('openGuide').focus();
  };

  const routes = {
    open: ['shared', 'link'], lost: ['desk', 'device'],
    spoof: ['desk', 'phone'], boss: ['shared', 'ai']
  };
  const map = byId('map');
  const notice = byId('routeNotice');
  // ログは新しい順に確認。凍結だけの通知には情報の減少がない。
  function showRoute() {
    const state = window.LL_DEBUG.S;
    if (!state) return;
    const event = state.log.findLast(l => l.type === 'leak' && l.text.includes('（情報 -'));
    const ai = (state.aiLive || state.st.drill && state.st.boss) && !state.globals.has('airule');
    const recent = event && state.t - event.t < 6;
    const enemy = recent && Object.values(data.enemies).find(e => event.text.startsWith(e.name + '：'));
    const kind = enemy ? enemy.kind : ai ? 'boss' : '';
    const ids = kind ? routes[kind] || state.st.path : [];
    const nodes = ids.map(id => state.st.nodes.find(n => n.id === id)).filter(Boolean);
    const names = nodes.map(n => n.name);
    if (kind === 'spoof') names.push('なりすまし相手');
    if (kind && !routes[kind]) names.push('持ち出し');
    const label = enemy ? '流出発生 ｜ ' + enemy.name : '流出中 ｜ 10秒ごと';
    const message = kind ? label + '　' + names.join(' → ') : '';
    if (notice.textContent !== message) notice.textContent = message;
    if (map.dataset.route === kind && !!map.querySelector('.trace') === !!kind) return;
    map.dataset.route = kind;
    map.querySelectorAll('.trace').forEach(el => el.remove());
    map.querySelectorAll('.affected').forEach(el => el.classList.remove('affected'));
    nodes.forEach((n, i) => {
      const card = map.querySelector('[data-id="' + n.id + '"]');
      if (card) card.classList.add('affected');
      if (!i) return;
      const prev = nodes[i - 1];
      const x = prev.x * 10, y = prev.y * 5.6;
      const dx = n.x * 10 - x, dy = n.y * 5.6 - y;
      const len = Math.hypot(dx, dy);
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('class', 'trace');
      path.setAttribute('transform', 'translate(' + x + ' ' + y + ') rotate(' + Math.atan2(dy, dx) * 180 / Math.PI + ')');
      path.setAttribute('d', 'M0 0H' + len + ' M' + (len / 2 - 9) + ' -13l14 13 -14 13');
      map.insertBefore(path, map.querySelector('.node'));
    });
  }
  // 図鑑の記録は本編の出現と完全防御だけ。紹介ページや練習は数えない。
  const foes = data.enemies;
  const keys = Object.keys(foes);
  const tips = {
    bait: '机で「フィッシング・ドリル」（練習する）。侵入されたら進路に見張りを置く。',
    key: '狙われた入口で「ダブルロック（MFA）」（鍵を二重にする）か「ポートクローズ」（扉を閉める）。',
    crack: 'ひびのある入口で「パッチ・シール」（隙間をふさぐ）。扉でも防げる。',
    ransom: '入口のひびをふさぐ。凍結したら「バックアップ・リザーブ」（控えをとる）で復旧。',
    insider: '入口を通らない。机やその先に見張りを置く。',
    lost: '「デバイス・ルール」（持ち出しを決める）で予防。金庫の暗号化で被害を軽減。',
    open: '共有場所で「コンフィグ・パトロール」（見回る）を使い、公開リンクを閉じる。',
    spoof: '依頼には「' + data.verify.skill + '」（' + data.verify.name + '）で答える。',
    boss: '「AIガバナンス」（AIの使い方を決める）で流出を止め、偽の依頼は「' + data.verify.skill + '」で見破る。'
  };
  const storageKey = 'leaklock.threats.v1';
  let saved = {}, persistent = true;
  try { saved = JSON.parse(localStorage.getItem(storageKey)) || {}; }
  catch { persistent = false; }
  let metBefore = [];
  try { metBefore = JSON.parse(localStorage.getItem('leaklock.foes')) || []; } catch {}
  const stats = {};
  for (const k of keys) {
    const count = field => Math.max(0, Number(saved[k]?.[field]) || 0);
    stats[k] = { seen: count('seen'), wins: count('wins') };
    if (!stats[k].seen && metBefore.includes(k)) stats[k].met = true;
  }
  function portrait(key, small = false) {
    const img = new Image();
    img.alt = '';
    img.src = small ? foes[key].token || foes[key].img : foes[key].img;
    return img;
  }
  for (const k of ['turibari','kaginusumi','mirage','hitojichi','akeppa']) {
    byId('cast').append(portrait(k));
  }
  const gallery = byId('gallery');
  function inspect(key) {
    const e = foes[key], record = stats[key], known = record.seen > 0 || record.met;
    for (const b of byId('collection').children) {
      b.setAttribute('aria-pressed', String(b.dataset.foe === key));
    }
    const detail = byId('profile');
    detail.replaceChildren(portrait(key));
    detail.classList.toggle('unknown', !known);
    function line(tag, text) {
      const part = document.createElement(tag);
      part.textContent = text;
      detail.append(part);
    }
    line('h3', known ? e.name : '未遭遇');
    if (!known) return line('p', '本編で遭遇すると、特徴と対策が表示されます。');
    line('strong', e.method);
    line('p', e.trait);
    if (e.quote) line('p', e.quote);
    line('p', '現実では：' + e.term);
    line('b', '対策');
    line('p', tips[e.kind]);
    line('strong', '遭遇 ' + record.seen + ' 回　防御成功 ' + record.wins + ' 回');
  }
  byId('toUlts').onclick = () => { gallery.close(); byId('tBook').click(); };
  byId('tGallery').onclick = () => {
    const list = byId('collection');
    const seen = keys.filter(k => stats[k].seen || stats[k].met);
    byId('discovered').textContent = seen.length + ' / ' + keys.length;
    byId('saveNote').textContent = '導入後の本編を集計（練習を除く）' +
      (persistent ? '' : ' ・ 保存できないため今回のみ');
    list.replaceChildren();
    keys.forEach((key,i) => {
      const b = document.createElement('button');
      b.dataset.foe = key;
      const known = stats[key].seen > 0 || stats[key].met;
      b.classList.toggle('unknown', !known);
      b.append(portrait(key), known ? foes[key].name : '？？？');
      if (!known) b.setAttribute('aria-label', '未遭遇 ' + (i+1));
      b.onclick = () => inspect(key);
      list.append(b);
    });
    inspect(seen[0] || keys[0]);
    gallery.showModal();
    gallery.scrollTop = 0;
  };

  // 描画し直されるマップとは別のSVGに、同じ座標で短い演出を重ねる。
  let audio, lastClear = -Infinity, effectsVolume = 25;
  const effectsKey = 'leaklock.effectsVolume';
  try {
    const saved = Number(localStorage.getItem(effectsKey) ?? 25);
    if (Number.isInteger(saved) && saved >= 0 && saved <= 100) effectsVolume = saved;
  } catch {}
  function enableSound() {
    if (!window.AudioContext || !effectsVolume) return;
    try {
      audio ??= new AudioContext();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
    } catch {}
  }
  const styleKey = 'leaklock.effectsStyle';
  let retro = true;
  try { retro = localStorage.getItem(styleKey) !== 'digital'; } catch {}
  const guardSoundKey = 'leaklock.guardSounds';
  let guardSounds = true;
  try { guardSounds = localStorage.getItem(guardSoundKey) !== 'off'; } catch {}
  const scoreKey = 'leaklock.scoreSounds';
  let scoreSounds = true;
  try { scoreSounds = localStorage.getItem(scoreKey) !== 'off'; } catch {}
  let scoreObserver;
  new MutationObserver(() => {
    scoreObserver?.disconnect();
    const score = byId('mbox').querySelector('[data-score]');
    if (!score || !scoreSounds) return;
    const target = Number(score.dataset.score).toLocaleString();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      effect(false, null, 1);
      return;
    }
    let last = -Infinity;
    scoreObserver = new MutationObserver(() => {
      if (!score.isConnected || byId('modal').hidden) return;
      if (score.textContent === target) {
        scoreObserver.disconnect();
        effect(false, null, 1);
      } else if (performance.now() - last >= 78) {
        last = performance.now();
        const value = Number(score.textContent.replace(/[^0-9]/g, ''));
        effect(false, null, Math.min(0.99, value / Number(score.dataset.score)));
      }
    });
    scoreObserver.observe(score, {childList:true});
  }).observe(byId('mbox'), {childList:true});
  function effect(clear, defense, progress) {
    if (defense && !guardSounds) return;
    if (!audio || !effectsVolume || document.hidden) return;
    const now = audio.currentTime;
    if (clear && now - lastClear < 0.09) return;
    if (clear) lastClear = now;
    function tone(delay, from, to, duration, level, wave) {
      const start = now + delay;
      const osc = audio.createOscillator(), gain = audio.createGain();
      osc.type = wave || (clear ? 'triangle' : 'sine');
      osc.frequency.setValueAtTime(from, start);
      osc.frequency.exponentialRampToValueAtTime(to, start + duration);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(level * effectsVolume / 100, start + (retro ? 0.004 : 0.005));
      gain.gain.exponentialRampToValueAtTime(0.00001, start + duration);
      osc.connect(gain).connect(audio.destination);
      osc.start(start);
      osc.stop(start + duration);
    }
    if (progress === 1) {
      // 表示中のランクを使い、判定基準は本体に任せる。
      const rank = byId('mbox').querySelector('.rankbox .rank')?.textContent.trim();
      const tunes = {
        S: [392, 523.25, 659.25, 784, 1046.5, 987.77, 1046.5],
        A: [392, 493.88, 587.33, 784, 987.77],
        B: [329.63, 392, 523.25, 659.25],
        C: [392, 329.63, 392]
      };
      const melody = tunes[rank] || tunes.B;
      const beat = rank === 'S' ? 0.078 : rank === 'C' ? 0.13 : 0.1;
      melody.forEach((hz, i) => {
        const last = i === melody.length - 1;
        tone(i * beat, hz, hz, last ? 0.42 : 0.2, retro ? 0.05 : 0.115, retro ? 'square' : 'sine');
        if (last) tone(i * beat, hz / 2, hz / 2, 0.46, 0.13, 'triangle');
      });
      if (rank === 'S') tone(6 * beat, 659.25, 659.25, 0.5, 0.075, 'sine');
    } else if (progress !== undefined) {
      const hz = [294, 330, 392, 440, 494, 587, 659][Math.floor(progress * 7)];
      tone(0, hz, hz, 0.067, retro ? 0.043 : 0.105, retro ? 'square' : 'sine');
    } else if (defense === 'place') {
      // 試聴版「滑らか・低め」：設置音だけ3半音下げる
      const ratio = 2 ** (-3 / 12);
      tone(0, 211 * ratio, 73.42 * ratio, 0.26, 0.26, 'triangle');
      tone(0.004, 416 * ratio, 293.66 * ratio, 0.12, 0.096, 'sine');
      tone(0.008, 112 * ratio, 73.42 * ratio, 0.31, 0.135, 'sine');
      function layer(wave, offset, from, to, rise, peak, end) {
        const t = now + offset;
        const osc = audio.createOscillator(), gain = audio.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(from * ratio, t);
        osc.frequency.exponentialRampToValueAtTime(to * ratio, t + rise);
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(peak * effectsVolume / 100, t + rise);
        gain.gain.exponentialRampToValueAtTime(0.00001, now + end);
        osc.connect(gain).connect(audio.destination);
        osc.start(t);
        osc.stop(now + end);
      }
      layer('triangle', 0.013, 98, 293.66, 0.087, 0.13, 0.42);
      [293.66, 392, 587.33].forEach((f, i) => {
        const t = 0.069 + i * 0.036;
        layer(retro ? 'square' : 'triangle', t, f * 0.99, f, 0.015, 0.043 - i * 0.006, 0.395);
        layer('sine', t, f * 0.97, f, 0.025, 0.056 - i * 0.009, 0.43);
      });
      layer('sine', 0.139, 587.33, 784, 0.045, 0.029, 0.39);
    } else if (defense === 'break') {
      const offset = Math.max(0, lastClear + 0.24 - now);
      // 設置時の和音を逆順に崩し、低い衝撃の余韻に重ねる。
      const ratio = 2 ** (-3 / 12);
      tone(offset, 175 * ratio, 48, 0.45, 0.23, 'triangle');
      tone(offset, 392 * ratio, 84, 0.21, 0.09, 'triangle');
      tone(offset + 0.06, 115 * ratio, 44, 0.38, 0.14, 'sine');
      [988, 587.33, 742, 392, 293.66, 196].forEach((hz, i) => {
        const start = offset + [0, 0.015, 0.043, 0.071, 0.108, 0.16][i];
        const f = hz * ratio;
        tone(start, f, f * 0.57, 0.19, 0.041 - i * 0.004, retro ? 'square' : 'triangle');
        tone(start, f * 0.5, f * 0.28, 0.26, 0.055 - i * 0.006, 'sine');
      });
    } else if (retro && clear) {
      [987.77,740,587.33,493.88,370,293.66,246.94,185].forEach((hz,i) =>
        tone(0.035*i, hz, hz, 0.107, 0.057, 'square'));
      tone(0, 220, 40, 0.35, 0.2, 'triangle');
    } else if (retro) {
      tone(0, 587.33, 587.33, 0.06, 0.05, 'square');
      tone(0.036, 880, 880, 0.075, 0.046, 'square');
    } else if (clear) {
      tone(0, 1240, 510, 0.12, 0.20);
      tone(0.045, 830, 165, 0.22, 0.22);
    } else tone(0, 620, 795, 0.085, 0.13);
  }
  // 文字の早送りや戻る操作では鳴らさない
  let pendingAdvance;
  function watchAdvance(event) {
    pendingAdvance?.();
    if (event.type === 'keydown' && !['Enter',' ','ArrowRight'].includes(event.key)) return;
    enableSound();
    const page = byId('modal').hidden ? null : byId('bPage');
    const state = window.LL_DEBUG.S;
    const step = state?.tut;
    if (event.type === 'click' && event.target.closest('#bBack')) return;
    if (!page && (step == null || step < 0 || byId('tutNext').hidden)) return;
    const check = () => {
      if (pendingAdvance !== check) return;
      pendingAdvance = null;
      if (page ? page !== byId('bPage') || byId('modal').hidden :
          state === window.LL_DEBUG.S && state.tut > step) effect(false);
    };
    pendingAdvance = check;
    setTimeout(check, 0);
  }
  document.addEventListener('click', watchAdvance, true);
  document.addEventListener('keydown', watchAdvance, true);
  new MutationObserver(() => {
    const form = byId('setForm');
    if (!form || byId('effectsVolume')) return;
    const field = document.createElement('fieldset');
    field.innerHTML = '<legend>効果音量</legend><input id="effectsVolume" aria-label="効果音量" type="range" min="0" max="100"> <output for="effectsVolume"></output>';
    const slider = field.querySelector('input'), output = field.querySelector('output');
    slider.value = effectsVolume;
    output.value = effectsVolume + '%';
    slider.oninput = () => {
      effectsVolume = slider.valueAsNumber;
      output.value = effectsVolume + '%';
      try { localStorage.setItem(effectsKey, String(effectsVolume)); } catch {}
    };
    slider.onchange = e => { e.stopPropagation(); enableSound(); effect(false); };
    const style = document.createElement('div');
    style.innerHTML = '<label>効果音の種類 <select id="effectsStyle"><option value="retro">レトロ冒険風</option><option value="digital">元の電子音</option></select></label>';
    const choice = style.querySelector('select');
    choice.value = retro ? 'retro' : 'digital';
    choice.onchange = e => {
      e.stopPropagation();
      retro = choice.value === 'retro';
      try { localStorage.setItem(styleKey, choice.value); } catch {}
      enableSound();
      effect(false);
    };
    const guardLabel = document.createElement('label');
    guardLabel.style.display = 'block';
    const toggle = document.createElement('input');
    toggle.type = 'checkbox';
    toggle.id = 'guardSounds';
    toggle.checked = guardSounds;
    toggle.onchange = e => {
      e.stopPropagation();
      guardSounds = toggle.checked;
      try { localStorage.setItem(guardSoundKey, guardSounds ? 'on' : 'off'); } catch {}
    };
    guardLabel.append(toggle, ' 守りの設置音・破壊音');
    const scoreLabel = document.createElement('label');
    scoreLabel.style.display = 'block';
    const scoreToggle = document.createElement('input');
    scoreToggle.type = 'checkbox';
    scoreToggle.id = 'scoreSounds';
    scoreToggle.checked = scoreSounds;
    scoreToggle.onchange = e => {
      e.stopPropagation();
      scoreSounds = scoreToggle.checked;
      try { localStorage.setItem(scoreKey, scoreSounds ? 'on' : 'off'); } catch {}
    };
    scoreLabel.append(scoreToggle, ' スコア集計・確定音');
    field.append(style, guardLabel, scoreLabel);
    form.append(field);
  }).observe(byId('mbox'), {childList:true});

  function impact(key, node, win) {
    if (win) effect(true);
    if (!node) return;
    const svg = (name, attributes) => {
      const el = document.createElementNS('http://www.w3.org/2000/svg', name);
      for (const [a,v] of Object.entries(attributes)) el.setAttribute(a,v);
      return el;
    };
    const group = svg('g', {transform:'translate('+node.x*10+' '+node.y*5.6+')',
      class:win ? 'repel' : 'escape'});
    group.style.setProperty('--dx', node.x > 50 ? '-98px' : '98px');
    const sprite = svg('g', {class:'sprite'});
    sprite.append(svg('image',{href:foes[key].token || foes[key].img, x:-38,y:-85,width:76,height:76}));
    if (win) {
      group.append(svg('circle',{r:56,fill:'none',stroke:'#53ffda','stroke-width':5}),
        svg('path',{d:'M0 -38L31 -26V-4Q30 20 0 37Q-30 20 -31 -4V-26Z',fill:'#063b37',stroke:'#59ffdb','stroke-width':4}),
        svg('path',{d:'M-15 -4L-3 9L16 -12',stroke:'white','stroke-width':6,fill:'none'}));
    } else {
      sprite.append(svg('path',{d:'M15 -39H40L50 -29V-3H15Z',fill:'#ff4969',stroke:'white','stroke-width':2}),
        svg('path',{d:'M22 -22H43M22 -14H39',stroke:'white','stroke-width':3}));
    }
    group.append(sprite);
    byId('impacts').append(group);
    setTimeout(() => group.remove(), 950);
  }

  let current, cursor, wins, bossSeen, processed;
  function observeResults(s) {
    if (current !== s) {
      current = s;
      cursor = wins = 0;
      bossSeen = false;
      processed = new WeakSet();
      byId('impacts').replaceChildren();
    }
    let changed = false;
    function count(key, field) {
      if (s.st.drill) return;
      stats[key][field]++;
      changed = true;
    }
    if (!bossSeen && s.aiLive && s.t > 0) {
      count(s.st.boss, 'seen');
      bossSeen = true;
    }
    for (const i of s.done) {
      const sp = s.spawns[i];
      if (!sp || processed.has(sp)) continue;
      processed.add(sp);
      count(sp.enemy,'seen');
    }
    const used = new Set();
    while (cursor < s.log.length) {
      const entry = s.log[cursor++];
      const win = entry.type === 'block';
      if (!entry.key || (!win && !(entry.type === 'leak' && entry.n > 0))) continue;
      if (win) { wins++; count(entry.key,'wins'); }
      const fx = s.fx.find(f => !used.has(f) && f.t === entry.t &&
        f.type === (win ? 'guard' : 'leak'));
      if (fx) used.add(fx);
      const id = fx?.n || (entry.how === 'airule' ? 'ai' : s.st.path[0]);
      impact(entry.key, s.st.nodes.find(n => n.id === id), win);
    }
    byId('total').textContent = '防御成功 ' + wins + ' 回';
    if (changed) {
      try { localStorage.setItem(storageKey, JSON.stringify(stats)); }
      catch { persistent = false; }
    }
  }
  // 予兆欄に出たものだけを案内。訓練中は個別の指示を優先する。
  // クールタイムののこり秒数（game.js の S.cool）
  const cooling = (s, id) => Math.max(0, ((s.cool || {})[id] || 0) - s.t);
  // 勧めたい守りがクールタイム中なら、同じ敵に効く別の守りを探す
  const alternatives = { mfa: ['door'], door: ['mfa'], patch: ['door'], backup: ['patch', 'door'], carry: ['encrypt'], watch: ['split'] };
  function guidance(s) {
    const path = s.st.path;
    const wait = byId('hints').querySelector('[data-state="wait"]');
    const sp = wait && s.spawns[wait.dataset.k];
    const en = s.enemies.find(e => !e.ransom);
    let phase = '警戒中', text = '予兆なし。情報と業務の残量を確認しよう。';
    let action, place, key, urgent = false;
    if (s.reqs.length) {
      key = s.reqs[0].sp.enemy;
      phase = '着信中';
      text = '送信前に「' + data.verify.skill + '」を選ぼう。';
      urgent = true;
    } else if (s.st.drill) {
      phase = '練習中';
      text = '先輩の案内に沿って守りを試そう。';
    } else if (s.frozen.size) {
      phase = '凍結中';
      key = 'hitojichi';
      action = 'backup';
      place = [...s.frozen][0];
      urgent = true;
    } else if (en) {
      key = en.key;
      phase = '侵入中';
      urgent = true;
      const i = Math.min(en.i + (en.p >= .5 ? 1 : 0),path.length-1);
      place = path[i];
      if (path.slice(i).some(id => s.placed[id].includes('watch'))) {
        text = '進路に見張りを配置済み。';
      } else action = 'watch';
    } else if (sp) {
      const kind = foes[sp.enemy].kind;
      if (s.timers.test > s.t || s.active.blackbox > s.t) key = sp.enemy;
      phase = '予兆 ' + s.tags[wait.dataset.k] + ' ・ あと' + Math.ceil(sp.time-s.t) + '秒';
      [action,place] = ({
        key:[s.avail.has('mfa') ? 'mfa' : 'door',sp.at],
        crack:['patch',sp.at], ransom:['backup',sp.at], open:['patrol','shared'],
        lost:['carry','device'], bait:['train',path[0]], insider:['watch',path[0]],
        spoof:[null,'phone']
      })[kind] || [];
      if (kind === 'spoof') text = '依頼が来たら「' + data.verify.skill + '」。';
    } else if (s.aiLive && !s.globals.has('airule')) {
      key = s.st.boss;
      phase = '社外AIへ流出中';
      action = 'airule';
      place = 'ai';
      urgent = true;
    } else if (byId('hints').querySelector('[data-state="ready"]')) {
      phase = '対応済み';
      text = '予兆への対策は完了。次の動きに備えよう。';
    }
    const subject = s.reqs[0]?.sp.enemy || (s.frozen.size ? 'hitojichi' : en?.key || sp?.enemy || key);
    const help = s.st.tutorial || s.frozen.size ? 2 : subject ? (sp?.enemy === subject ? sp.help : window.LL_DEBUG.helpFor(subject)) : 0;
    const guided = help > 0;
    let waitSec = 0;
    if (action && cooling(s, action) > 0) {
      const alt = (alternatives[action] || []).find(id => s.avail.has(id) && !cooling(s, id) &&
        !(byAction.get(id).target.includes('global') && s.globals.has(id)));
      if (alt) {
        action = alt;
        const at = byAction.get(alt).target;
        if (!at.includes('global') && !s.st.nodes.some(n => n.id === place && at.includes(n.kind))) place = (s.st.nodes.find(n => at.includes(n.kind)) || {}).id;
      } else { waitSec = Math.ceil(cooling(s, action)); }
    }
    if (!guided) { action = null; waitSec = 0; }
    const a = waitSec ? null : s.avail.has(action) ? byAction.get(action) : undefined;
    if (waitSec) {
      const w = byAction.get(action);
      text = '「' + (w.skill || w.name) + '」はクールタイム中（あと' + waitSec + '秒）。使えるようになるまで待とう。';
    }
    if (!guided && subject) text = '予兆を読んで対処しよう。迷ったら「守りの対応表」へ。';
    const name = s.st.nodes.find(n => n.id === place)?.name;
    if (a) {
      const global = a.target.includes('global');
      const cost = a.cost - s.budget;
      text = (name ? name + ' ｜ ' : '') + '「' + (a.skill || a.name) + '」' +
        (cost > 0 ? 'まで予算があと' + cost + '必要' : global ? 'を押す' :
        s.sel === action ? 'を＋の場所に設置' : 'を選び、点線の場所に設置');
      if (s.sel && s.sel !== action && !s.st.tutorial) {
        text = '予兆へのおすすめ　「' + (a.skill || a.name) + '」' + (global || !name ? '' : ' → ' + name);
      }
    }
    if (help === 1 && a) text = 'ヒント　「' + (a.skill || a.name) + '」（' + a.name + '）を使おう。';
    const panel = byId('signal');
    panel.classList.toggle('danger',urgent);
    const face = byId('portrait');
    if (face.dataset.key !== (key || '')) {
      face.dataset.key = key || '';
      face.replaceChildren(key ? portrait(key,true) : document.createTextNode(sp ? '?' : '◇'));
    } else if (!key) face.textContent = sp ? '?' : '◇';
    const headline = phase + (key ? '　' + foes[key].name : '');
    if (byId('phase').textContent !== headline) byId('phase').textContent = headline;
    if (byId('advice').textContent !== text) byId('advice').textContent = text;
    for (const button of byId('actions').children) {
      button.classList.toggle('suggested',!!a && !s.sel && button.dataset.a === action);
    }
    // 新しい推奨が出たときだけ横スクロール。手動で選んでいる間は位置を保つ。
    const strip = byId('actions');
    const next = a?.id || '';
    if (strip.dataset.suggestion !== next) {
      strip.dataset.suggestion = next;
      const choice = strip.querySelector('.suggested');
      if (choice && !s.sel && strip.scrollWidth > strip.clientWidth) centerInStrip(strip, choice);
    }
    for (const node of map.querySelectorAll('.node')) {
      node.classList.toggle('destination',help === 2 && !!a && !s.sel && !a.target.includes('global') && node.dataset.id === place);
    }
  }
  // 説明中の注目先。元の台本・選択状態・配置先を読むだけで進行には介入しない。
  const tut = byId('tut');
  const cue = byId('lessonCue');
  const board = byId('board');
  const strip = byId('actions');
  const nodeFor = id => map.querySelector('.node[data-id="' + id + '"]');
  let previousStep, previousTarget;
  function focusLesson() {
    const s = window.LL_DEBUG.S;
    const script = s?.script || data.tutorial;
    const step = s && !s.over && !tut.hidden && !byId('game').hidden ? script[s.tut] : null;
    const game = byId('game');
    if (!step && !previousStep) return;
    const before = previousStep;
    previousStep = step;
    let target, places = [], label = '', mode = '注目', hint = false;
    const prev = step && script[s.tut - 1];
    const name = id => s.st.nodes.find(n => n.id === id)?.name;
    if (step?.focus === 'hints') { // 新しいチュートリアル：右の予兆欄を見てもらう
      target = byId('hints');
      label = '右の「予兆」を見よう';
    } else if (step?.focus === 'hud') {
      const info = step.text.includes('情報ゲージ');
      const work = step.text.includes('業務ゲージ');
      target = info ? byId('gInfo') : work ? byId('gWork') : byId('budget').parentElement;
      label = info ? '情報ゲージ' : work ? '業務ゲージ' : '予算';
    } else if (step?.focus === 'board') {
      const entry = step.text.includes('入口');
      places = entry ? s.st.nodes.filter(n => n.kind === 'entrance').map(n => n.id) : s.st.path;
      label = entry ? '左側の入口　' + places.map(name).join('・') : places.map(name).join(' → ');
    } else if (step?.wait.startsWith('place:')) {
      const id = step.wait.slice(6);
      const action = byAction.get(id);
      const at = lessonAt(step);
      if (at && s.sel === id) {
        places = [at];
        mode = '② 配置';
        label = 'マップの「' + name(at) + '」を押す';
      } else {
        target = strip.querySelector('[data-a="' + id + '"]');
        mode = at ? '① 選択' : '操作';
        label = '「' + (action.skill || action.name) + '」を押す';
        hint = !!byId('hints').querySelector('[data-k]');
      }
    } else if (step?.wait === 'block' && step.free) {
      // ためしステージの2回目は自分で守るので、注目の案内は出さない
    } else if (step?.wait === 'block') {
      mode = '観察';
      if (step.setup === 'verify') {
        target = byId('reqs').querySelector('[data-v="1"]');
        if (target) { mode = '操作'; label = '「' + data.verify.skill + '」を押す'; }
        else { label = '着信を待つ'; places = ['phone']; }
      } else {
        const drill = data.drills[prev?.setup];
        const at = prev?.setup === 'split' ? (data.rules.v2?.wallHold ? 'desk' : 'shared') : prev && lessonAt(prev) || drill?.at || (drill?.boss && 'ai');
        if (at && name(at)) places = [at];
        label = (places.length ? name(at) + 'で' : '') + '防御の結果を見よう';
      }
    } else if (step?.wait === 'next' && prev?.setup === 'test') {
      target = byId('hints');
      label = '予兆に出た敵の名前と場所';
    } else if (step?.wait === 'next' && prev?.wait === 'block') {
      target = byId('feed').querySelector('.block');
      if (target) label = '防御成功の記録';
    }

    const active = !!label;
    game.classList.toggle('explaining',active);
    game.classList.toggle('aiming',!!places.length);
    game.classList.toggle('reading-hud',step?.focus === 'hud');
    game.classList.toggle('answering',!!target?.matches('[data-v]'));
    byId('hints').classList.toggle('lesson-hint',hint);
    cue.hidden = !active;
    if (active) {
      if (cue.firstElementChild.textContent !== mode) cue.firstElementChild.textContent = mode;
      if (cue.lastElementChild.textContent !== label) cue.lastElementChild.textContent = label;
    }
    const chosen = places.map(nodeFor).filter(Boolean);
    if (target) chosen.push(target);
    for (const el of game.querySelectorAll('.lesson-target')) {
      if (!chosen.includes(el)) el.classList.remove('lesson-target');
    }
    chosen.forEach(el => el.classList.add('lesson-target'));
    // マップ再描画時にも経路の順番を示す。
    const sequence = places === s?.st.path;
    for (const node of map.querySelectorAll('.node')) {
      const old = node.querySelector('.lesson-number');
      if (!sequence || !chosen.includes(node)) { old?.remove(); continue; }
      if (old) continue;
      const rect = node.querySelector('rect');
      const x = rect.x.baseVal.value + rect.width.baseVal.value / 2;
      const y = rect.y.baseVal.value - 32;
      const badge = document.createElementNS(map.namespaceURI, 'g');
      badge.setAttribute('class','lesson-number');
      badge.setAttribute('aria-hidden','true');
      badge.setAttribute('transform','translate('+x+' '+y+')');
      badge.innerHTML = '<circle r="23" fill="#ffd23f"/><text y="9" text-anchor="middle" fill="#071116" font-size="27" font-weight="800">' + (chosen.indexOf(node)+1) + '</text>';
      node.append(badge);
    }
    const key = target?.dataset.a || places.join(',') || mode;
    if (before !== step || previousTarget !== key) {
      if (target?.matches('[data-v]')) byId('reqs').closest('.alerts').scrollTop = 0;
      previousTarget = key;
      if (before !== step) tut.querySelector('.tutbox').scrollTop = 0;
      if (target?.parentElement === strip) {
        const box = centerInStrip(strip, target);
        const side = strip.closest('.side');
        if (side.scrollHeight > side.clientHeight && getComputedStyle(side).overflowY === 'auto') {
          side.scrollTop += box.top - side.getBoundingClientRect().top - side.clientHeight/2;
        }
      }
      if (places.length && matchMedia('(max-width:900px)').matches) {
        const top = board.getBoundingClientRect().top - byId('hud').getBoundingClientRect().bottom;
        if (Math.abs(top) > 8) window.scrollBy(0,top);
      }
    }
  }
  // ボタン、地図、対応表で同じ種類名と色を使う。
  const placeNames = { entrance:'入口', desk:'机', shared:'共有', vault:'金庫', exit:'出口', global:'全体・配置不要' };
  const placeColor = kind => data.nodeKinds[kind]?.color || '#c4d5e2';
  function placeTags(action) {
    const tags = document.createElement('span');
    tags.className = 'place-tags';
    for (const kind of action.target) {
      const tag = document.createElement('span');
      tag.textContent = placeNames[kind];
      tag.style.setProperty('--place-color', placeColor(kind));
      tags.append(tag);
    }
    return tags;
  }

  function markPlaces() {
    const s = window.LL_DEBUG.S;
    if (!s || byId('game').hidden) return;
    const selected = byAction.get(s.sel);
    const step = (s.script || data.tutorial)[s.tut];
    const teaching = !tut.hidden && step?.wait.startsWith('place:');
    const required = teaching && lessonAt(step);
    const budgetOK = selected && s.budget >= selected.cost;
    const waiting = selected && cooling(s,selected.id) > 0;
    const options = [];
    for (const button of strip.querySelectorAll('button[data-a]')) {
      if (button.querySelector('.place-tags')) continue;
      const a = byAction.get(button.dataset.a);
      button.append(placeTags(a));
      const global = a.target.includes('global');
      const names = s.st.nodes.filter(n => a.target.includes(n.kind)).map(n => n.name);
      button.title += global ? ' ／ 場所を選ばず全体に適用' : ' ／ 配置先：' + names.join('・');
      if (!global) button.setAttribute('aria-pressed',String(s.sel === a.id));
    }
    for (const n of s.st.nodes) {
      const el = nodeFor(n.id);
      if (!el) continue;
      const kind = placeNames[n.kind];
      const match = selected?.target.includes(n.kind) && (!required || required === n.id);
      const placed = match && s.placed[n.id]?.includes(selected.id);
      const allowed = match && !placed && budgetOK && !waiting;
      if (allowed) options.push(n);
      el.style.setProperty('--place-color',placeColor(n.kind));
      const caption = el.querySelector('text');
      const state = allowed ? ' ＋' : placed ? ' 設置済' : '';
      if (caption) {
        const text = kind + state;
        if (caption.textContent !== text) caption.textContent = text;
        caption.classList.add('place-name');
      }
      el.classList.toggle('place-ok',!!allowed);
      el.setAttribute('aria-label',kind + '・' + n.name + (allowed ? '、配置可能' : placed ? '、設置済み' : ''));
    }
    map.classList.toggle('choosing',!!selected && !teaching && options.length > 0);
    const panel = byId('placeHint');
    panel.hidden = !selected || teaching;
    if (panel.hidden) return;
    const note = !budgetOK ? '予算があと' + (selected.cost - s.budget) + '必要' :
      waiting ? 'クールタイム中' : options.length ? '' : '対象の場所はすべて設置済み';
    const signature = [selected.id,note,...options.map(n => n.name)].join('|');
    if (panel.dataset.signature === signature) return;
    panel.dataset.signature = signature;
    panel.replaceChildren((selected.skill || selected.name) + '　' + note);
    for (const n of options) {
      const item = document.createElement('span');
      item.style.color = placeColor(n.kind);
      item.textContent = '＋' + n.name;
      panel.append(item);
    }
  }
  // 本体がボタンやSVGを作り直したときも、表示だけを更新する。
  // 守りの実際の増減で判断。練習の初期配置や画面の再描画では鳴らさない。
  let previousTimers, previousGuards = new Map(), guardLog = 0, lastGuardHit = 0;
  function checkDefenses() {
    const s = window.LL_DEBUG.S;
    if (!s || byId('game').hidden) return;
    const guards = new Map();
    for (const [node, list] of Object.entries(s.placed)) {
      for (const id of list) guards.set(node + ':' + id, Infinity);
    }
    for (const id of s.globals) guards.set('*:' + id, Infinity);
    for (const id of ['patch', 'train']) {
      for (const [node, end] of Object.entries(s.timers[id])) {
        if (end > s.t) guards.set(node + ':' + id, end);
      }
    }
    const hit = s.fx.reduce((n,f) => f.type === 'guard' ? Math.max(n, f.id) : n, 0);
    if (previousTimers === s.timers) {
      const added = [...guards].some(([key,end]) => !previousGuards.has(key) || previousGuards.get(key) < end);
      const lost = [...previousGuards].some(([key,end]) => end > s.t && !guards.has(key));
      if (added) effect(false, 'place');
      if (lost && (hit > lastGuardHit || s.log.slice(guardLog).some(e => e.type === 'block'))) {
        queueMicrotask(() => effect(false, 'break'));
      }
    }
    previousTimers = s.timers;
    previousGuards = guards;
    guardLog = s.log.length;
    lastGuardHit = hit;
  }
  const placementObserver = new MutationObserver(() => {
    markPlaces();
    checkDefenses();
  });
  placementObserver.observe(strip,{childList:true});
  placementObserver.observe(map,{childList:true});

  const lessonObserver = new MutationObserver(focusLesson);
  lessonObserver.observe(tut,{attributes:true,attributeFilter:['hidden']});
  lessonObserver.observe(byId('game'),{attributes:true,attributeFilter:['hidden']});
  lessonObserver.observe(strip,{childList:true});
  lessonObserver.observe(map,{childList:true});

  new MutationObserver(() => {
    const s = window.LL_DEBUG.S;
    if (!s || byId('game').hidden) return;
    observeResults(s);
    guidance(s);
    showRoute();
  }).observe(byId('feed'), {childList:true});
  setInterval(() => {
    const s = window.LL_DEBUG.S;
    if (s && !byId('game').hidden && !s.over) guidance(s);
  }, 500);
})();
