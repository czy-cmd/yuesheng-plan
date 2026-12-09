/* 跃升计划 —— 交互逻辑 */
(function () {
  'use strict';
  var BANK = window.QUESTION_BANK;
  var $ = function (id) { return document.getElementById(id); };
  if (!BANK || !BANK.meta || !BANK.questions) {
    if (window.__YS && window.__YS.fatal) window.__YS.fatal('题库数据缺失或损坏。请重新加载页面。');
    return;
  }
  if (window.__YS) window.__YS.bankReady = true;
  var DIF = BANK.meta.difficulties;
  var KIND = BANK.meta.kinds;
  var KIND_COLOR = { calc: '#4a8fe7', apply: '#8a74d8', lang: '#e0a23c', eng: '#37b58a', common: '#e27292',
    gov: '#d69a3c', law: '#9b6fc4', py: '#3f7fbf', c: '#5b7fbf', cpp: '#6a62c2', java: '#d2694f',
    html: '#e07b3c', css: '#3f8fd2', js: '#d4b52c', bio: '#4ba55f', hist: '#a8794a', geo: '#3f9f9a',
    pol: '#c9605e', phys: '#4d78c2', chem: '#7a63b8', psych: '#c46f9a', rescue: '#d4574f',
    survive: '#63884c', oil: '#b66a3e', sketch: '#6f7b86', water: '#4c8fa8', music: '#8a6fc0', theory: '#a07c4c',
    cs: '#4f7fb8', love: '#d86f8a', sex: '#b46fb0', phil: '#8a7a4a' };
  var ALL_SUBJECTS = {};
  var OLD_SUBJECTS = ['数学', '语文', '英语', '常识'];
  BANK.meta.subjects.forEach(function (n) { ALL_SUBJECTS[n] = true; });
  var DEFAULT = {
    diff: 2,
    battleRounds: 5,
    botLevel: 5,
    calculus: false,
    calcMode: 'low',
    subjective: false,
    expItems: {},
    subjects: ALL_SUBJECTS,
    typeFx: true, anim: true, sound: false, speed: 26
  };

  /* 商店道具（提前定义，供设置页渲染实验道具开关） */
  var ITEMS = [
    { id: 'cuff', name: '手铐', cost: 4, color: '#6b7c8c', ico: '铐', desc: '选一名玩家跳过下一回合（护盾可挡）。' },
    { id: 'thief', name: '扒手', cost: 1, color: '#a07a4a', ico: '扒', desc: '选一名玩家，随机偷走 -6~6 分（负数会倒贴）。' },
    { id: 'lens', name: '透视眼镜', cost: 2, color: '#4a8fe7', ico: '眼', desc: '本题随机移除一个错误选项。' },
    { id: 'hourglass', name: '时间沙漏', cost: 2, color: '#d39a35', ico: '沙', desc: '本题剩余时间 +15 秒。' },
    { id: 'shield', name: '护盾', cost: 3, color: '#37b58a', ico: '盾', desc: '抵挡下一次手铐或炸弹。' },
    { id: 'bomb', name: '炸弹', cost: 5, color: '#d95757', ico: '炸', desc: '选一名玩家，其答对也不得分。' },
    { id: 'double', name: '双倍卡', cost: 4, color: '#8a74d8', ico: '×2', desc: '自己下一题答对得分翻倍。' },
    { id: 'coin', name: '幸运硬币', cost: 3, color: '#d4a72c', ico: '币', desc: '随机获得 1~6 分。' },
    { id: 'comfort', name: '安慰糖', cost: 2, color: '#e28f6d', ico: '糖', desc: '自己下一题答错也得半分。' },
    { id: 'slow', name: '干扰波', cost: 2, color: '#7a86a8', ico: '扰', desc: '选一名玩家，其答题时间减半。' },
    { id: 'revive', name: '复活币', cost: 5, color: '#c25b7e', ico: '复', desc: '自己下一题答错按半分计算。' },
    { id: 'adrenaline', name: '肾上腺素', cost: 7, color: '#d43f4f', ico: '肾', desc: '选一名玩家，从 L' + DIF.length + '「封神」题库抽一题，在其下一次回合使用。', forceTarget: true },
    { id: 'gamble', name: '豪赌卡', cost: 1, color: '#b8862c', ico: '赌',
      desc: '10% 扣 500 分，50% +40 分，39% +100 分，1% +1000 分。这真的是一件好事吗？', exp: true },
    { id: 'freeze', name: '冰冻弹', cost: 5, color: '#69a9e8', ico: '冻', desc: '选一名玩家，其下一题限时 -8 秒。', exp: true },
    { id: 'mirror', name: '镜像卡', cost: 6, color: '#9b74d8', ico: '镜', desc: '选一名玩家，其下一题难度随机变化。', exp: true },
    { id: 'vamp', name: '吸血鬼', cost: 6, color: '#b7567a', ico: '血', desc: '选一名玩家，其下次答对时分你一半得分。', exp: true }
  ];

  function loadSettings() {
    try {
      var s = JSON.parse(localStorage.getItem('ysjh_settings') || 'null');
      if (!s) return JSON.parse(JSON.stringify(DEFAULT));
      var out = JSON.parse(JSON.stringify(DEFAULT));
      for (var k in out) if (s[k] !== undefined) out[k] = s[k];
      var subj = {};
      BANK.meta.subjects.forEach(function (n) { subj[n] = true; });
      if (s.subjects && typeof s.subjects === 'object') {
        BANK.meta.subjects.forEach(function (n) {
          if (typeof s.subjects[n] === 'boolean') subj[n] = s.subjects[n];
        });
      }
      out.subjects = subj;
      return out;
    } catch (e) { return JSON.parse(JSON.stringify(DEFAULT)); }
  }
  var S = loadSettings();
  S.battleRounds = Math.max(1, Math.min(50, Math.floor(Number(S.battleRounds) || 5)));
  S.diff = Math.max(0, Math.min(DIF.length - 1, Math.floor(Number(S.diff) || 0)));
  S.botLevel = Math.max(1, Math.min(10, Math.floor(Number(S.botLevel) || 5)));
  if (['low', 'mid', 'high'].indexOf(S.calcMode) < 0) S.calcMode = 'low';
  S.calculus = !!S.calculus; S.subjective = !!S.subjective;
  if (!S.expItems || typeof S.expItems !== 'object') S.expItems = {};
  function saveSettings() { try { localStorage.setItem('ysjh_settings', JSON.stringify(S)); } catch (e) {} }

  var G = {
    mode: 'solo', players: [], turn: 0, round: 1, count: 0,
    score: 0, streak: 0, bestStreak: 0, correct: 0,
    current: null, used: {}, usedText: {}, locked: true, timeLimit: 30, timeLeft: 0, timer: null,
    hidden: {}, fx: {}, battle: false, calcOnly: false, botThinking: false
  };
  var forcedNextDiff = -1;   // 开发者模式：强制下一题难度

  /* ---------- 通用 ---------- */
  function show(id) {
    var all = document.querySelectorAll('.screen');
    for (var i = 0; i < all.length; i++) all[i].classList.toggle('active', all[i].id === id);
    var ts = document.getElementById('topStats');
    if (ts) ts.classList.toggle('hidden', id !== 'screen-game');
    if (id === 'screen-menu') {
      var hm = document.getElementById('hudMode'), hs = document.getElementById('hudScore'), hk = document.getElementById('hudStreak');
      if (hm) hm.textContent = '单人';
      if (hs) hs.textContent = '0';
      if (hk) hk.textContent = '0';
    }
  }
  function toast(msg) {
    var el = $('toast'); el.textContent = msg; el.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(function () { el.classList.remove('on'); }, 1900);
  }
  function beep(freq, dur) {
    if (!S.sound) return;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      beep.ctx = beep.ctx || new Ctx();
      var o = beep.ctx.createOscillator(), g = beep.ctx.createGain();
      o.type = 'sine'; o.frequency.value = freq || 880;
      g.gain.setValueAtTime(.035, beep.ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(.0001, beep.ctx.currentTime + (dur || .04));
      o.connect(g); g.connect(beep.ctx.destination); o.start(); o.stop(beep.ctx.currentTime + (dur || .04));
    } catch (e) {}
  }
  function popBadge(text, color) {
    if (!S.anim) return;
    var el = document.createElement('div');
    el.className = 'badge-pop'; el.textContent = text;
    el.style.color = color || '#2796bb';
    el.style.left = (window.innerWidth / 2 - 30 + Math.random() * 60 - 30) + 'px';
    el.style.top = (window.innerHeight * .42) + 'px';
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 1000);
  }
  function fmtAnswer(v) { return v === undefined || v === null ? '' : String(v); }
  function norm(s) {
    return fmtAnswer(s).trim().toLowerCase()
      .replace(/[\s，,、]/g, '').replace(/[。．]/g, '.').replace(/[－—–]/g, '-')
      .replace(/＋/g, '+').replace(/／/g, '/').replace(/（/g, '(').replace(/）/g, ')')
      .replace(/？?$/g, '').replace(/°/g, '度');
  }
  function subjectGrade(q, val) {
    var kws = q.kw || [];
    if (!kws.length) return { ratio: 0, factor: 0, hit: 0, total: 0 };
    var text = norm(val), hit = 0;
    kws.forEach(function (k) { if (text.indexOf(norm(k)) >= 0) hit++; });
    var ratio = hit / kws.length;
    var factor = ratio <= 0.2 ? 0 : (ratio <= 0.7 ? 0.5 : 1);
    return { ratio: ratio, factor: factor, hit: hit, total: kws.length };
  }
  function isCorrect(q, val) {
    if (q.t === 'choice') return Number(val) === q.a;
    if (q.t === 'subject') return subjectGrade(q, val).factor > 0;
    var a = norm(q.at), b = norm(val);
    if (a === b) return true;
    var na = parseFloat(a.replace(/^≈/, '')), nb = parseFloat(b.replace(/^≈/, ''));
    if (!isNaN(na) && !isNaN(nb) && /^[-+0-9.]+\.?[0-9]*$/.test(a) && /^[-+0-9.]+\.?[0-9]*$/.test(b))
      return Math.abs(na - nb) <= 0.011;
    return false;
  }

  /* ---------- 打字机（对错反馈） ---------- */
  var T = { el: null, text: '', i: 0, timer: null, done: null, active: false };
  function clearType() {
    if (T.timer) { clearInterval(T.timer); T.timer = null; }
    T.active = false; T.done = null;
  }
  function typeText(el, text, cls, done) {
    clearType();
    T.el = el; T.text = String(text); T.i = 0; T.done = done || null;
    el.className = 'feedback ' + (cls || '');
    el.classList.remove('hidden');
    if (!S.typeFx || S.speed <= 0) { finishType(); return; }
    T.active = true;
    T.timer = setInterval(function () {
      T.i++;
      if (T.i >= T.text.length) { finishType(); return; }
      T.el.textContent = T.text.slice(0, T.i);
      var c = document.createElement('span'); c.className = 'cursor'; T.el.appendChild(c);
      if (T.i % 3 === 0) beep(980 + Math.random() * 260, .018);
    }, S.speed);
    T.el.textContent = '';
  }
  function finishType() {
    if (T.timer) { clearInterval(T.timer); T.timer = null; }
    if (T.el) { T.el.innerHTML = mathHtml(T.text); T.el.classList.remove('hidden'); }
    var cb = T.done; T.active = false; T.done = null;
    if (cb) { var f = cb; setTimeout(f, 0); }
  }
  function skipType() { if (T.active) { finishType(); return true; } return false; }
  $('feedback').addEventListener('click', function () { skipType(); });

  /* ---------- 开场 ---------- */
  var introDone = false;
  function enterApp() {
    if (introDone) return;
    introDone = true;
    if (window.__YS) window.__YS.booted = true;
    $('app').classList.remove('hidden');
    $('intro').classList.add('off');
    setTimeout(function () { $('intro').classList.add('hidden'); show('screen-menu'); }, 620);
  }
  $('intro').addEventListener('click', enterApp);
  var bootElapsed = (window.__YS && window.__YS.t0) ? (Date.now() - window.__YS.t0) : 0;
  setTimeout(enterApp, Math.max(900, Math.min(3600, 4200 - bootElapsed)));
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && !introDone) enterApp();
  });
  window.addEventListener('pageshow', function () { if (!introDone) enterApp(); });

  /* ---------- 设置 ---------- */
  var poolCache = {};
  function renderSettings() {
    var seg = $('difficultySeg'); seg.innerHTML = '';
    DIF.forEach(function (name, i) {
      var b = document.createElement('button');
      b.textContent = name; b.className = S.diff === i ? 'on' : '';
      b.onclick = function () { S.diff = i; saveSettings(); renderSettings(); beep(760, .05); };
      seg.appendChild(b);
    });
    $('difficultyHint').textContent = '当前：L' + (S.diff + 1) + ' · ' + DIF[S.diff] + ' · ' +
      (BANK.meta.levels[S.diff] ? BANK.meta.levels[S.diff].desc : '') + ' · 基础分 ' +
      BANK.meta.basePoints[S.diff] + ' 分起。';

    renderSubjectToggles();

    var rounds = $('inpBattleRounds');
    rounds.value = S.battleRounds;
    rounds.oninput = function () {
      var v = Math.floor(Number(this.value));
      if (!isFinite(v) || v < 1) v = 1;
      if (v > 50) v = 50;
      S.battleRounds = v; saveSettings();
    };
    rounds.onblur = function () { this.value = S.battleRounds; };

    [['swType', 'typeFx'], ['swAnim', 'anim'], ['swSound', 'sound']].forEach(function (p) {
      var el = $(p[0]); el.classList.toggle('on', !!S[p[1]]);
      el.onclick = function () { S[p[1]] = !S[p[1]]; saveSettings(); renderSettings(); applyAnim(); };
    });
    $('rgSpeed').value = S.speed;
    $('lbSpeed').textContent = S.speed + 'ms';
    $('rgSpeed').oninput = function () {
      S.speed = Number(this.value); $('lbSpeed').textContent = S.speed + 'ms'; saveSettings();
    };

    $('rgBot').value = S.botLevel;
    $('lbBot').textContent = S.botLevel + ' 级';
    $('rgBot').oninput = function () {
      S.botLevel = Number(this.value); $('lbBot').textContent = S.botLevel + ' 级'; saveSettings();
    };
    var swCal = $('swCalculus'); swCal.classList.toggle('on', !!S.calculus);
    swCal.onclick = function () { S.calculus = !S.calculus; saveSettings(); renderSettings(); };
    var calcSeg = $('calcModeSeg'); calcSeg.innerHTML = '';
    calcSeg.classList.toggle('hidden', !S.calculus);
    var calcModes = [['low', '少 · 100'], ['mid', '中等 · 500'], ['high', '高 · 1000']];
    calcModes.forEach(function (m) {
      var b = document.createElement('button');
      b.textContent = m[1]; b.className = S.calcMode === m[0] ? 'on' : '';
      b.disabled = !S.calculus;
      b.title = S.calculus ? '' : '先开启微积分题目';
      b.onclick = function () {
        if (!S.calculus) { toast('先开启微积分题目'); return; }
        S.calcMode = m[0]; saveSettings(); renderSettings();
      };
      calcSeg.appendChild(b);
    });
    var swSub = $('swSubjective'); swSub.classList.toggle('on', !!S.subjective);
    swSub.onclick = function () { S.subjective = !S.subjective; saveSettings(); renderSettings(); };
    var expBox = $('expItemToggles'); expBox.innerHTML = '';
    ITEMS.filter(function (it) { return it.exp; }).forEach(function (it) {
      var b = document.createElement('button');
      b.textContent = it.name; b.className = S.expItems[it.id] ? 'on' : '';
      b.onclick = function () {
        S.expItems[it.id] = !S.expItems[it.id]; saveSettings(); renderSettings();
      };
      expBox.appendChild(b);
    });
  }
  function renderSubjectToggles() {
    var subj = $('subjectToggles'); subj.innerHTML = '';
    BANK.meta.subjects.forEach(function (name) {
      var b = document.createElement('button');
      b.textContent = name; b.className = S.subjects[name] ? 'on' : '';
      b.onclick = function () {
        var enabled = BANK.meta.subjects.filter(function (k) { return S.subjects[k]; });
        if (S.subjects[name] && enabled.length === 1) { toast('至少保留一个科目'); return; }
        S.subjects[name] = !S.subjects[name]; saveSettings(); renderSubjectToggles(); renderSettings();
        poolCache = {};
      };
      subj.appendChild(b);
    });
    var on = BANK.meta.subjects.filter(function (k) { return S.subjects[k]; }).length;
    $('subjectOnCount').textContent = on + ' / ' + BANK.meta.subjects.length + ' 开启';
  }
  function toggleSubjectMask(force) {
    var mask = $('subjectMask');
    var open = typeof force === 'boolean' ? force : mask.classList.contains('hidden');
    if (open) { renderSubjectToggles(); mask.classList.remove('hidden'); }
    else mask.classList.add('hidden');
  }
  $('btnSubjectMask').onclick = function () { toggleSubjectMask(true); };
  $('btnCloseSubjectMask').onclick = function () { toggleSubjectMask(false); };
  $('subjectMask').addEventListener('click', function (e) { if (e.target === this) toggleSubjectMask(false); });
  $('btnSubjectAll').onclick = function () {
    BANK.meta.subjects.forEach(function (n) { S.subjects[n] = true; });
    saveSettings(); poolCache = {}; renderSubjectToggles(); renderSettings(); toast('已开启全部科目');
  };
  $('btnSubjectOld').onclick = function () {
    BANK.meta.subjects.forEach(function (n) { S.subjects[n] = OLD_SUBJECTS.indexOf(n) >= 0; });
    saveSettings(); poolCache = {}; renderSubjectToggles(); renderSettings(); toast('已切换为旧 4 科');
  };
  $('btnSubjectNew').onclick = function () {
    BANK.meta.subjects.forEach(function (n) { S.subjects[n] = OLD_SUBJECTS.indexOf(n) < 0; });
    saveSettings(); poolCache = {}; renderSubjectToggles(); renderSettings(); toast('已切换为新增科目');
  };
  function applyAnim() { document.body.classList.toggle('no-anim', !S.anim); }
  $('btnSettings').onclick = function () { renderSettings(); show('screen-settings'); };
  document.querySelectorAll('[data-close]').forEach(function (b) {
    b.onclick = function () { clearType(); stopTimer(); show(b.getAttribute('data-close')); };
  });
  $('btnHome').onclick = function () {
    clearType(); stopTimer(); clearTimeout(G.botTimer); clearTaunt();
    $('shopMask').classList.add('hidden'); $('tauntMask').classList.add('hidden');
    $('adrenMask').classList.add('hidden'); $('paramMask').classList.add('hidden');
    pendingAdren = null;
    if (!$('devMask').classList.contains('hidden')) toggleDev(false, true);
    G.battle = false; G.calcOnly = false; show('screen-menu');
  };
  applyAnim(); renderSettings();

  /* ---------- 对战设置 ---------- */
  var setup = { count: 2, limit: 30, diffs: [], types: [], botMode: false };
  function renderBattleSetup() {
    $('setupTitle').textContent = setup.botMode ? '人机对战 · 房间设置' : '多方对战 · 房间设置';
    $('countLabel').textContent = setup.botMode ? '（1~6 人）' : '（2~4 人）';
    var seg = $('playerCountSeg'); seg.innerHTML = '';
    (setup.botMode ? [1, 2, 3, 4, 5, 6] : [2, 3, 4]).forEach(function (n) {
      var b = document.createElement('button'); b.textContent = n + ' 人';
      b.className = setup.count === n ? 'on' : '';
      b.onclick = function () { setup.count = n; renderBattleSetup(); };
      seg.appendChild(b);
    });
    var box = $('playerInputs'), old = [];
    for (var j = 0; j < box.children.length; j++) {
      var row0 = box.children[j], ss = row0.querySelectorAll('select');
      old.push({ name: row0.querySelector('input').value,
        diff: Number(ss[ss.length - 1].value), type: ss.length > 1 ? ss[0].value : 'human' });
    }
    box.classList.toggle('bot', setup.botMode);
    box.innerHTML = '';
    for (var i = 0; i < setup.count; i++) {
      var o = old[i] || { name: (setup.botMode && i > 0 ? '人机' : '玩家') + (i + 1),
        diff: S.diff, type: (setup.botMode && i > 0) ? 'bot' : 'human' };
      var row = document.createElement('div'); row.className = 'player-row';
      var inp = document.createElement('input');
      inp.value = o.name; inp.maxLength = 10; inp.placeholder = '第 ' + (i + 1) + ' 位代号';
      var ts = document.createElement('select'); ts.className = 'type-select';
      [['human', '玩家'], ['bot', '人机']].forEach(function (t) {
        var op = document.createElement('option'); op.value = t[0]; op.textContent = t[1]; ts.appendChild(op);
      });
      ts.value = o.type; setup.types[i] = o.type;
      ts.onchange = function () { setup.types[Number(this.getAttribute('data-i'))] = this.value; };
      ts.setAttribute('data-i', i);
      var sel = document.createElement('select'); sel.className = 'diff-select';
      DIF.forEach(function (name, idx) {
        var op = document.createElement('option'); op.value = idx; op.textContent = name;
        sel.appendChild(op);
      });
      sel.value = Math.min(o.diff, DIF.length - 1); setup.diffs[i] = Number(sel.value);
      sel.onchange = function () { setup.diffs[Number(this.getAttribute('data-i'))] = Number(this.value); };
      sel.setAttribute('data-i', i);
      row.appendChild(inp); row.appendChild(ts); row.appendChild(sel); box.appendChild(row);
    }
    var ts2 = $('timerSeg'); ts2.innerHTML = '';
    [[10, '10 秒 · 极限挑战'], [20, '20 秒 · 你挺nb啊'], [30, '30 秒 · 这个是正常人'],
      [40, '40 秒 · 也不是不行'], [50, '50 秒 · 最高级差不多'], [60, '60 秒 · 虚'],
      [100, '100 秒 · ？']].forEach(function (p) {
      var b = document.createElement('button'); b.textContent = p[1];
      b.className = setup.limit === p[0] ? 'on' : '';
      b.onclick = function () { setup.limit = p[0]; renderBattleSetup(); };
      ts2.appendChild(b);
    });
    $('battleRoundHint').textContent = '每人答题 ' + S.battleRounds + ' 题，本局共 ' +
      (setup.count * S.battleRounds) + ' 题。可在设置页修改。' +
      (setup.botMode ? ' 当前人机强度：' + S.botLevel + ' 级。' : '');
  }
  function openBattleSetup(botMode) {
    setup.botMode = !!botMode;
    setup.count = botMode ? Math.max(1, Math.min(6, setup.count)) : Math.max(2, Math.min(4, setup.count));
    setup.diffs = []; setup.types = [];
    $('playerInputs').innerHTML = '';
    renderBattleSetup(); show('screen-battle-setup');
  }
  $('modeBot').onclick = function () { openBattleSetup(true); };
  $('modeMulti').onclick = function () { openBattleSetup(false); };
  $('btnBattleStart').onclick = function () {
    var names = [], diffs = [], types = [];
    var rows = $('playerInputs').querySelectorAll('.player-row');
    for (var i = 0; i < rows.length; i++) {
      var n = rows[i].querySelector('input').value.trim();
      if (!n) { toast('请填写所有玩家代号'); return; }
      var ss = rows[i].querySelectorAll('select');
      names.push(n); diffs.push(Number(ss[ss.length - 1].value));
      types.push(ss.length > 1 ? ss[0].value : 'human');
    }
    if (new Set(names).size !== names.length) { toast('玩家代号不能重复'); return; }
    startBattle(names, diffs, types);
  };

  /* ---------- 题库抽取 ---------- */
  function pool(diff) {
    var calcOnly = !!G.calcOnly;
    var calcLimit = S.calculus ? (BANK.meta.calculusModes[S.calcMode] || 100) : 0;
    var key = diff + '|' + (calcOnly ? 'only' : (S.calculus ? S.calcMode : 'n')) + '|' +
      (S.subjective ? 's' : 'n') + '|' +
      Object.keys(S.subjects).filter(function (k) { return S.subjects[k]; }).join(',');
    if (!poolCache[key]) {
      poolCache[key] = BANK.questions.filter(function (q) {
        if (q.d !== diff) return false;
        if (!calcOnly && !S.subjects[q.s]) return false;
        if (calcOnly) return q.g === 'calculus' && q.t !== 'subject';
        if (q.g === 'calculus') return S.calculus && (q.crank || 99999) <= calcLimit;
        if (S.calculus) return false;
        if (q.t === 'subject') return !!S.subjective;
        return true;
      });
    }
    return poolCache[key];
  }
  function drawFrom(p) {
    if (!p || !p.length) return null;
    var avail = p.filter(function (q) {
      var tk = String(q.q).replace(/\s+/g, '');
      return !G.used[q.i] && !G.usedText[tk];
    });
    if (!avail.length) {
      // 当前题池全部用过：只重置该池，继续循环，避免立刻重复
      p.forEach(function (q) {
        delete G.used[q.i];
        delete G.usedText[String(q.q).replace(/\s+/g, '')];
      });
      avail = p;
    }
    var q = avail[Math.floor(Math.random() * avail.length)];
    G.used[q.i] = 1;
    G.usedText[String(q.q).replace(/\s+/g, '')] = 1;
    return q;
  }
  function pickQuestion() {
    var cur = (G.battle && G.players[G.turn]) ? G.players[G.turn] : null;
    var diff = cur ? cur.diff : S.diff;
    if (cur && cur.taunted) {
      diff = Math.max(0, diff - 2); cur.taunted = false;
      toast(cur.name + ' 被嘲讽，本题难度降低为「' + DIF[diff] + '」');
    }
    if (cur && cur.mirror) {
      diff = Math.floor(Math.random() * DIF.length); cur.mirror = false;
      toast(cur.name + ' 被镜像卡影响，题目难度变为「' + DIF[diff] + '」');
    }
    if (cur && cur.adrenaline) {
      var forced = cur.adrenaline; cur.adrenaline = null;
      toast(cur.name + ' 触发肾上腺素：L' + DIF.length + ' 封神难题！');
      return forced;
    }
    if (forcedNextDiff >= 0) {
      diff = forcedNextDiff; forcedNextDiff = -1;
      toast('开发者模式：本题难度强制为「' + DIF[diff] + '」');
    }
    var q = drawFrom(pool(diff));
    if (q) return q;
    if (diff !== 0) return drawFrom(pool(0));       // 极端筛选下兜底
    return null;
  }

  /* ---------- 游戏启动 ---------- */
  function resetCommon() {
    G.calcOnly = false; G.bigqAgain = null; G.botThinking = false;
    G.used = {}; G.usedText = {}; G.count = 0; G.score = 0; G.streak = 0; G.bestStreak = 0;
    G.correct = 0; G.hidden = {}; G.fx = {}; clearType(); stopTimer();
    clearTimeout(G.botTimer); clearTaunt();
    $('feedback').classList.add('hidden'); $('feedback').textContent = '';
  }
  function startSolo() {
    resetCommon(); G.mode = 'solo'; G.battle = false; G.players = [];
    $('hudMode').textContent = DIF[S.diff] + ' · 单人';
    $('sideTitle').textContent = '本局数据';
    $('soloStats').classList.remove('hidden'); $('rankList').classList.add('hidden');
    $('playerItems').classList.add('hidden');
    $('turnStrip').classList.add('hidden'); $('btnShop').classList.add('hidden');
    $('btnTaunt').classList.add('hidden');
    show('screen-game'); nextQuestion();
  }
  function startCalcOnly() {
    resetCommon(); G.mode = 'solo'; G.battle = false; G.players = []; G.calcOnly = true;
    $('hudMode').textContent = '仅微积分';
    $('sideTitle').textContent = '本局数据';
    $('soloStats').classList.remove('hidden'); $('rankList').classList.add('hidden');
    $('playerItems').classList.add('hidden');
    $('turnStrip').classList.add('hidden'); $('btnShop').classList.add('hidden');
    $('btnTaunt').classList.add('hidden');
    show('screen-game'); nextQuestion();
  }
  function startBattle(names, diffs, types) {
    resetCommon(); G.mode = 'battle'; G.battle = true; G.timeLimit = setup.limit;
    G.hasBot = !!(types && types.indexOf('bot') >= 0);
    G.players = names.map(function (n, i) {
      return { name: n, diff: (diffs && diffs[i] !== undefined) ? diffs[i] : S.diff,
        bot: !!(types && types[i] === 'bot'),
        score: 0, shield: false, handcuff: false, bomb: false, double: false, slow: false, comfort: false,
        freeze: false, mirror: false, taunted: false, adrenaline: null, vampFrom: null, out: false };
    });
    G.turn = 0; G.round = 1;
    $('hudMode').textContent = (G.hasBot ? '人机对战' : '多方对战') + ' · ' + names.length + '人';
    $('sideTitle').textContent = '实时排名';
    $('soloStats').classList.add('hidden'); $('rankList').classList.remove('hidden');
    $('turnStrip').classList.remove('hidden'); $('btnTaunt').classList.remove('hidden');
    show('screen-game'); nextQuestion();
  }
  $('btnSolo').onclick = function () { show('screen-mode'); };
  $('modeCalc').onclick = startCalcOnly;
  $('modeSolo').onclick = startSolo;
  $('btnBigQ').onclick = function () { renderBigQPick(); show('screen-bigq-pick'); };
  $('btnAgain').onclick = function () {
    if (G.bigqAgain) {
      var sub = findBigQ(G.bigqAgain); G.bigqAgain = null;
      if (sub) { startBigQ(sub); return; }
    }
    if (G.battle) startBattle(G.players.map(function (p) { return p.name; }),
      G.players.map(function (p) { return p.diff; }),
      G.players.map(function (p) { return p.bot ? 'bot' : 'human'; }));
    else if (G.calcOnly) startCalcOnly();
    else startSolo();
  };

  /* ---------- 出题与计时 ---------- */
  function nextQuestion() {
    if (G.mode === 'battle' && G.round > S.battleRounds) { finishGame(); return; }
    if (G.mode === 'battle') {
      var p = G.players[G.turn];
      if (p.out) {
        var alive = G.players.filter(function (x) { return !x.out; });
        if (!alive.length) { finishGame(); return; }
        setTimeout(advanceTurn, 800);
        return;
      }
      if (p.handcuff && !p.shield) {
        p.handcuff = false;
        var msg = p.name + ' 被手铐铐住，跳过本回合！';
        typeText($('feedback'), msg, 'bad', function () { setTimeout(advanceTurn, 1300); });
        return;
      }
      if (p.handcuff && p.shield) { p.handcuff = false; p.shield = false; toast(p.name + ' 的护盾挡住了手铐'); }
    }
    var q = pickQuestion();
    if (!q) return;
    G.current = q; G.locked = false; G.hidden = {};
    renderQuestion(q); renderHud();
    if (G.battle && G.timeLimit > 0) {
      var cur = G.players[G.turn], sec = G.timeLimit;
      if (cur.slow) {
        sec = Math.ceil(sec / 2);
        cur.slow = false;                       // 干扰波只影响这一次
        toast(cur.name + ' 被干扰波影响，本题时间减半');
      }
      if (cur.freeze) {
        sec = Math.max(5, sec - 8); cur.freeze = false;
        toast(cur.name + ' 被冰冻弹影响，本题限时 -8 秒');
      }
      startTimer(sec);
    }
    if (G.battle && G.players[G.turn].bot) scheduleBotAnswer();
  }
  function scheduleBotAnswer() {
    clearTimeout(G.botTimer);
    G.botThinking = true;
    var delay = 900 + Math.floor(Math.random() * 900);
    G.botTimer = setTimeout(function () {
      G.botThinking = false;
      if (!G.battle || G.locked || !G.current || !$('screen-game').classList.contains('active')) return;
      var cur = G.players[G.turn];
      if (!cur.bot) return;
      var prob = 0.05 + (S.botLevel - 1) * 0.1 - (cur.diff / (DIF.length - 1)) * 0.12;
      prob = Math.max(0.03, Math.min(0.98, prob));
      var right = devBotForce === 'right' ? true : (devBotForce === 'wrong' ? false : Math.random() < prob);
      var val;
      if (G.current.t === 'choice') {
        if (right) val = G.current.a;
        else {
          var wrong = [];
          for (var i = 0; i < G.current.o.length; i++) if (i !== G.current.a) wrong.push(i);
          val = wrong[Math.floor(Math.random() * wrong.length)];
        }
      } else {
        val = right ? G.current.at : ('错误答案' + Math.floor(Math.random() * 90 + 10));
      }
      submitAnswer(val, false);
    }, delay);
  }
  function renderQuestion(q) {
    var card = $('questionCard');
    card.setAttribute('data-diff', q.d);
    card.style.setProperty('--kind-color', KIND_COLOR[q.k]);
    $('tagKind').textContent = KIND[q.k];
    $('tagKind').style.background = KIND_COLOR[q.k];
    $('tagDiff').textContent = DIF[q.d];
    $('tagSubj').textContent = q.s;
    $('tagPts').textContent = G.battle ? '随机 1~10 分' : ('+' + q.p + ' 分');
    $('qText').innerHTML = mathHtml(q.q);
    $('qIndex').textContent = G.battle
      ? ('第 ' + G.round + ' / ' + S.battleRounds + ' 轮 · 第 ' + (G.turn + 1) + ' / ' + G.players.length + ' 位')
      : ('第 ' + (G.count + 1) + ' 题');

    var opts = $('options'), blank = $('blankWrap'), subjectWrap = $('subjectWrap');
    opts.innerHTML = '';
    blank.classList.toggle('hidden', q.t !== 'blank');
    subjectWrap.classList.toggle('hidden', q.t !== 'subject');
    if (q.t === 'choice') {
      var letters = ['A', 'B', 'C', 'D'];
      q.o.forEach(function (text, i) {
        var b = document.createElement('div');
        b.className = 'option'; b.setAttribute('data-i', i);
        b.innerHTML = '<span class="key">' + letters[i] + '</span><span>' + mathHtml(text) + '</span>';
        b.onclick = function () { if (G.locked) return; selectOption(i); };
        opts.appendChild(b);
      });
      if (G.fx.seeThrough) {
        var wrongs = q.o.map(function (_, i) { return i; }).filter(function (i) { return i !== q.a; });
        var hide = wrongs[Math.floor(Math.random() * wrongs.length)];
        G.hidden[hide] = 1;
        opts.children[hide].classList.add('hidden');
        G.fx.seeThrough = false;
        toast('透视眼镜：已移除一个错误选项');
      }
    } else if (q.t === 'subject') {
      var ta = $('subjectInput'); ta.value = '';
      $('subjectGoal').textContent = '请写出至少 2 个关键词；命中 20%~70% 得半分，70% 以上满分';
      $('subjectCount').textContent = '0 字';
      setTimeout(function () { if (!G.battle) ta.focus(); }, 60);
    } else {
      var inp = $('blankInput');
      inp.value = ''; inp.placeholder = q.k === 'eng' ? '输入英文答案，回车提交' : '输入答案，回车提交';
      setTimeout(function () { if (!G.battle) inp.focus(); }, 60);
    }
    $('feedback').className = 'feedback hidden'; $('feedback').textContent = '';
    if (G.battle) $('turnName').textContent = G.players[G.turn].name;
  }
  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  /* 数学排版：分数堆叠、幂次上标，尽量贴近原 docx 中的公式外观 */
  function mathHtml(s) {
    var t = escapeHtml(s);
    t = t.replace(/(\d+)\s*\/\s*(\d+)/g, '<span class="frac"><i>$1</i><i>$2</i></span>');
    t = t.replace(/\^(\d+)/g, '<sup>$1</sup>');
    t = t.replace(/([0-9a-zA-Z\)])²/g, '$1<sup>2</sup>');
    t = t.replace(/([0-9a-zA-Z\)])³/g, '$1<sup>3</sup>');
    t = t.replace(/\s*=\s*/g, ' = ');
    return t;
  }
  function selectOption(i) {
    if (G.botThinking) { toast('agent正在做答，请耐心等待'); return; }
    var all = $('options').children;
    for (var j = 0; j < all.length; j++) all[j].classList.toggle('selected', j === i);
    submitAnswer(i);
  }
  function startTimer(sec, keep) {
    stopTimer();
    if (!keep) G.timeLeft = sec;
    updateTimer();
    G.timer = setInterval(function () {
      if (devInfinite) { G.timeLeft = Math.max(G.timeLeft, 99); updateTimer(); return; }
      G.timeLeft--; updateTimer();
      if (G.timeLeft <= 0) { stopTimer(); if (!G.locked) submitAnswer(null, true); }
    }, 1000);
  }
  function updateTimer() {
    var el = $('timerText'); el.textContent = Math.max(0, G.timeLeft) + 's';
    el.classList.toggle('urgent', G.timeLeft <= 8);
  }
  function stopTimer() { if (G.timer) { clearInterval(G.timer); G.timer = null; } }

  /* ---------- 判题 ---------- */
  function submitAnswer(val, timeout) {
    if (G.locked || !G.current) return;
    var q = G.current;
    if (q.t === 'choice' && val === null && !timeout) { toast('先选择一个答案'); return; }
    if (q.t === 'blank' && !timeout && !String(val).trim()) { toast('先输入答案'); return; }
    if (q.t === 'subject' && !timeout && !String(val).trim()) { toast('先写一段文字再提交'); return; }
    G.locked = true; stopTimer(); clearTimeout(G.botTimer); G.count++;
    $('shopMask').classList.add('hidden');
    var grade = (q.t === 'subject' && !timeout) ? subjectGrade(q, val) : null;
    var ok = timeout ? false : (grade ? grade.factor > 0 : isCorrect(q, val));
    var factor = grade ? grade.factor : (ok ? 1 : 0);
    var p = G.players[G.turn], gained = 0;

    if (G.battle) {
      // 对战加分统一随机（1~10 分），与题目难度无关
      if (ok) {
        gained = 1 + Math.floor(Math.random() * 10);
        if (grade) gained = Math.max(1, Math.round(gained * grade.factor));
        if (p.double) { gained *= 2; p.double = false; toast(p.name + ' 的双倍卡生效'); }
        if (p.bomb) { gained = 0; p.bomb = false; toast(p.name + ' 被炸弹影响，答对不得分'); }
        p.score += gained;
        if (p.vampFrom !== null && p.vampFrom !== undefined && gained > 0) {
          var cut = Math.floor(gained / 2);
          G.players[p.vampFrom].score += cut;
          p.vampFrom = null;
          toast(p.name + ' 的得分被吸血鬼抽走 ' + cut + ' 分');
        }
      } else if (p.comfort) {
        gained = 1 + Math.floor(Math.random() * 5); p.score += gained; p.comfort = false;
      }
    } else {
      if (ok) {
        gained = grade ? Math.round(q.p * grade.factor * 10) / 10 : q.p;
        G.score += gained; G.correct++; G.streak++; G.bestStreak = Math.max(G.bestStreak, G.streak);
      } else G.streak = 0;
    }

    // 选项状态
    var all = $('options').children;
    for (var i = 0; i < all.length; i++) {
      if (i === q.a) all[i].classList.add('correct');
      else if (val !== null && i === Number(val)) all[i].classList.add('wrong');
    }

    var head = ok ? '回答正确！' : (timeout ? '时间到！' : '答错了。');
    var ans = '正确答案：' + q.at;
    if (grade) {
      head = grade.factor === 1 ? '回答正确！' : (grade.factor === 0.5 ? '部分正确（半分）' : '关键词命中不足。');
      ans = '命中 ' + grade.hit + ' / ' + grade.total + ' 个关键词（' + Math.round(grade.ratio * 100) + '%）\n参考答案：' + q.at;
    }
    var msg, cls;
    if (G.battle) {
      msg = p.name + ' + ' + gained + ' 分\n' + (ok ? '答对了，漂亮！' : ans);
      cls = ok ? 'good' : 'bad';
    } else {
      msg = head + (ok ? ' +' + gained + ' 分' : '\n' + ans);
      cls = ok ? 'good' : 'bad';
    }
    if (gained > 0) popBadge('+' + gained, ok ? '#2796bb' : '#37b58a');
    beep(ok ? 1180 : 260, ok ? .12 : .16);
    renderHud();
    // v3.1 人机作答填空题：展示人机填写的具体内容、对错与正确答案
    if (p && p.bot && (q.t === 'blank' || q.t === 'subject')) {
      var botAnswer = val === null || val === undefined ? '' : String(val);
      if (q.t === 'subject') $('subjectInput').value = botAnswer;
      else $('blankInput').value = botAnswer;
      var botHead = ok ? '回答正确！' : (timeout ? '时间到！' : '答错了。');
      var botMsg = '🤖 ' + p.name + ' 作答：' + botAnswer + '\n' + botHead +
        (ok ? ' +' + gained + ' 分' : '\n' + ans);
      typeText($('feedback'), botMsg, cls, afterFeedback);
    } else {
      typeText($('feedback'), msg, cls, afterFeedback);
    }
  }
  function skipQuestion() {
    if (G.botThinking) { toast('agent正在做答，请耐心等待'); return; }
    if (G.locked || !G.current) return;
    $('blankInput').value = ''; $('subjectInput').value = '';
    submitAnswer(null, true);
  }
  $('btnSubmit').onclick = function () { submitAnswer($('blankInput').value, false); };
  $('btnSubjectSubmit').onclick = function () { submitAnswer($('subjectInput').value, false); };
  $('subjectInput').addEventListener('input', function () {
    $('subjectCount').textContent = this.value.length + ' 字';
  });
  $('btnSkip').onclick = skipQuestion;
  $('questionCard').addEventListener('click', function (e) {
    if (G.botThinking) {
      e.preventDefault(); e.stopPropagation();
      toast('agent正在做答，请耐心等待');
    }
  }, true);

  /* ---------- HUD / 排名 / 结算 ---------- */
  var ITEM_FLAGS = [
    ['shield', '护盾', 'good'], ['handcuff', '手铐', 'hot'], ['bomb', '炸弹', 'hot'],
    ['double', '双倍卡', 'good'], ['slow', '干扰波', 'hot'], ['comfort', '安慰糖', 'good'],
    ['revive', '复活币', 'good'], ['freeze', '冰冻弹', 'hot'],
    ['mirror', '镜像卡', 'hot'], ['taunted', '被嘲讽', 'hot']
  ];
  function itemBadges(p) {
    var out = [];
    ITEM_FLAGS.forEach(function (f) {
      if (p[f[0]]) out.push('<span class="item-chip ' + f[2] + '">' + f[1] + '</span>');
    });
    return out.join('');
  }
  function renderHud() {
    $('hudScore').textContent = G.battle ? G.players[G.turn].score : G.score;
    $('hudStreak').textContent = G.battle ? (G.round + '/' + S.battleRounds) : G.streak;
    if (G.battle) {
      var cur = G.players[G.turn];
      $('hudMode').textContent = (G.hasBot ? '人机对战' : '多方对战') + ' · ' + G.players.length +
        '人 · 当前 ' + DIF[cur.diff];
      var sorted = G.players.slice().sort(function (a, b) {
        if (a.out !== b.out) return a.out ? 1 : -1;
        return b.score - a.score;
      });
      $('rankList').innerHTML = sorted.map(function (p, i) {
        return '<div class="rank-row ' + (cur === p ? 'me' : '') + (p.out ? ' out' : '') + '">' +
          '<span class="rank-no">' + (p.out ? '✕' : (i + 1)) + '</span>' +
          '<span class="rank-body"><span class="rank-name">' +
          (p.bot ? '🤖 ' : '') + escapeHtml(p.name) + (p.out ? ' · 已禁锢出局' : '') + '</span>' +
          '<span class="rank-items">' + itemBadges(p) + '</span></span>' +
          '<span class="rank-diff">' + DIF[p.diff] + '</span><span class="rank-score">' + p.score + '</span></div>';
      }).join('');
      $('playerItems').classList.remove('hidden');
      $('playerItems').innerHTML = '<b>' + escapeHtml(cur.name) + ' 的道具</b>' +
        '<div class="rank-items">' + (itemBadges(cur) || '<span class="empty">暂无道具</span>') + '</div>' +
        (cur.adrenaline ? '<div class="rank-items"><span class="item-chip hot">肾上腺素 · L' + DIF.length + ' 封神</span></div>' : '');
      $('btnShop').classList.toggle('hidden', !!cur.bot);
    } else {
      var rate = G.count ? Math.round(G.correct / G.count * 100) : 0;
      $('soloStats').innerHTML =
        row('已答题数', G.count) + row('答对', G.correct) +
        row('正确率', rate + '%') + row('当前连对', G.streak) + row('最高连对', G.bestStreak) +
        row('累计得分', G.score);
    }
    if (!$('devMask').classList.contains('hidden')) renderDev();
  }
  function row(k, v) { return '<div class="stat-row"><span>' + k + '</span><b>' + v + '</b></div>'; }
  function advanceTurn() {
    var guard = 0;
    do {
      G.turn++;
      if (G.turn >= G.players.length) { G.turn = 0; G.round++; }
      if (G.round > S.battleRounds) { finishGame(); return; }
      guard++;
    } while (G.players[G.turn].out && guard <= G.players.length * (S.battleRounds + 1));
    // 全部出局则提前结算
    var alive = G.players.filter(function (p) { return !p.out; });
    if (!alive.length) { finishGame(); return; }
    renderHud(); nextQuestion();
  }
  function afterFeedback() {
    clearTimeout(G.nextTimer);
    G.nextTimer = setTimeout(function () {
      if (G.battle) advanceTurn(); else nextQuestion();
    }, 1500);
  }
  function finishGame() {
    G.botThinking = false;
    clearType(); stopTimer(); clearTimeout(G.botTimer); clearTaunt();
    $('shopMask').classList.add('hidden'); $('tauntMask').classList.add('hidden');
    show('screen-result');
    if (G.battle) {
      var sorted = G.players.slice().sort(function (a, b) {
        if (a.out !== b.out) return a.out ? 1 : -1;
        return b.score - a.score;
      });
      var alive = sorted.filter(function (p) { return !p.out; });
      var champ = alive.length ? alive[0] : sorted[0];
      $('resultTitle').textContent = '对战结束';
      $('resultScore').textContent = champ.score;
      $('resultSub').textContent = alive.length ? ('冠军：' + champ.name) : '全员禁锢，无人幸免…';
      $('resultRank').innerHTML = sorted.map(function (p, i) {
        return '<div class="rank-row' + (p.out ? ' out' : '') + '"><span class="rank-no">' +
          (p.out ? '✕' : (i + 1)) + '</span>' +
          '<span class="rank-name">' + escapeHtml(p.name) + (p.out ? ' · 已禁锢' : '') + '</span>' +
          '<span class="rank-score">' + p.score + ' 分</span></div>';
      }).join('');
    } else {
      $('resultTitle').textContent = '挑战结束';
      $('resultScore').textContent = G.score;
      $('resultSub').textContent = '答对 ' + G.correct + ' / ' + G.count + ' 题 · 最高连对 ' + G.bestStreak;
      $('resultRank').innerHTML = '';
    }
  }

  /* ---------- 商店 ---------- */
  function openShop() {
    if (!G.battle || G.locked || !G.players.length) { toast('只能在自己的对战回合中打开商店'); return; }
    if (G.players[G.turn].out) { toast('你已被禁锢出局，无法使用商店'); return; }
    if (!$('devMask').classList.contains('hidden')) toggleDev(false, true);
    var mask = $('shopMask');
    if (!mask.classList.contains('hidden')) { closeShop(); return; }
    mask.classList.remove('hidden');
    $('shopTargets').classList.add('hidden');
    if (G.timer) { clearInterval(G.timer); G.timer = null; }   // 暂停倒计时
    renderShop();
  }
  function closeShop() {
    $('shopMask').classList.add('hidden');
    $('shopTargets').classList.add('hidden');
    if (G.battle && G.timeLimit > 0 && !G.locked && G.timeLeft > 0) startTimer(G.timeLeft, true);
  }
  $('btnShop').onclick = openShop;
  $('btnCloseShop').onclick = closeShop;
  $('shopMask').addEventListener('click', function (e) { if (e.target === this) closeShop(); });
  function renderShop() {
    var p = G.players[G.turn];
    $('shopMoney').textContent = p.score;
    $('shopGrid').innerHTML = ITEMS.filter(function (it) { return !it.exp || S.expItems[it.id]; })
      .map(function (it) {
      return '<div class="shop-item"><span class="shop-ico" style="background:' + it.color + '">' + it.ico + '</span>' +
        '<b>' + it.name + ' · ' + it.cost + ' 分</b><p>' + it.desc + '</p>' +
        '<button class="btn small" data-buy="' + it.id + '" ' + (p.score < it.cost ? 'disabled' : '') + '>购买</button></div>';
    }).join('');
    $('shopGrid').querySelectorAll('[data-buy]').forEach(function (b) {
      b.onclick = function () { buy(b.getAttribute('data-buy')); };
    });
  }
  var TARGET_ITEMS = { cuff: 1, thief: 1, bomb: 1, slow: 1, adrenaline: 1, freeze: 1, mirror: 1, vamp: 1 };
  function buy(id) {
    var it = ITEMS.filter(function (x) { return x.id === id; })[0];
    var p = G.players[G.turn];
    if (!it || p.score < it.cost) { toast('分数不够'); return; }
    if (TARGET_ITEMS[id] && (it.forceTarget || G.players.length >= 3)) { showTargets(it); return; }
    applyItem(it, null);
  }
  function showTargets(it) {
    var box = $('shopTargets');
    box.classList.remove('hidden');
    box.innerHTML = '<p>选择「' + it.name + '」的目标</p><div class="shop-target-list"></div>';
    var list = box.querySelector('.shop-target-list');
    G.players.forEach(function (t, i) {
      if (i === G.turn) return;
      var b = document.createElement('button');
      b.innerHTML = escapeHtml(t.name) + '<small>' + t.score + ' 分</small>';
      b.onclick = function () { applyItem(it, t); };
      list.appendChild(b);
    });
  }
  function applyItem(it, target) {
    var p = G.players[G.turn];
    if (p.score < it.cost) { toast('分数不够'); return; }
    p.score -= it.cost;
    var next = target || G.players[(G.turn + 1) % G.players.length];
    var msg = '购买成功：' + it.name;
    switch (it.id) {
      case 'cuff': if (next.shield) { next.shield = false; msg = next.name + ' 的护盾挡住了手铐'; } else next.handcuff = true; break;
      case 'thief':
        var victim = target || G.players.slice().sort(function (a, b) { return b.score - a.score; })[0];
        if (victim !== p) {
          var stolen = Math.floor(Math.random() * 13) - 6;   // -6 ~ 6
          if (stolen > victim.score) stolen = victim.score;   // 不能偷超过对方现有分数
          victim.score -= stolen; p.score += stolen;
          msg = stolen > 0 ? ('从 ' + victim.name + ' 偷走 ' + stolen + ' 分') :
                (stolen < 0 ? ('手滑！倒贴给 ' + victim.name + ' ' + (-stolen) + ' 分') : '什么都没偷到');
        } else msg = '没有可偷的目标';
        break;
      case 'lens': G.fx.seeThrough = true; if (G.current && G.current.t === 'choice') applyLens(); break;
      case 'hourglass': if (G.battle && G.timeLimit > 0) { G.timeLeft += 15; updateTimer(); } break;
      case 'shield': p.shield = true; break;
      case 'bomb': if (next.shield) { next.shield = false; msg = next.name + ' 的护盾挡住了炸弹'; } else next.bomb = true; break;
      case 'double': p.double = true; break;
      case 'coin': var r = 1 + Math.floor(Math.random() * 6); p.score += r; msg = '幸运硬币：+' + r + ' 分'; break;
      case 'comfort': p.comfort = true; break;
      case 'slow': next.slow = true; msg = '干扰波已作用于 ' + next.name; break;
      case 'revive': p.revive = true; p.comfort = true; break;
      case 'adrenaline':
        pendingAdren = { target: next, cost: it.cost };
        openAdrenPick(next, it.cost);
        return;   // 金额已在上方扣除，选题/取消流程内负责收尾
      case 'gamble':
        (function () {
          var r = Math.random(), d, gain, label;
          if (r < 0.10) { d = -500; gain = -500; label = '💥 豪赌惨败 -500 分！'; }
          else if (r < 0.60) { d = 40; gain = 40; label = '豪赌小赢 +40 分'; }
          else if (r < 0.99) { d = 100; gain = 100; label = '豪赌大赢 +100 分！'; }
          else { d = 1000; gain = 1000; label = '🎉 豪赌头奖 +1000 分！！！'; }
          p.score += gain;
          if (d < 0) { beep(160, .3); popBadge('-' + 500, '#c34b4b'); }
          else { beep(d === 1000 ? 1500 : 1100, .18); popBadge('+' + gain, d === 1000 ? '#d4a72c' : '#37b58a'); }
          msg = p.name + '：' + label;
        })();
        break;
      case 'freeze': next.freeze = true; msg = '冰冻弹已作用于 ' + next.name; break;
      case 'mirror': next.mirror = true; msg = '镜像卡已作用于 ' + next.name; break;
      case 'vamp': next.vampFrom = G.turn; msg = '吸血鬼已盯上 ' + next.name; break;
    }
    $('shopTargets').classList.add('hidden');
    // 负分 → 本局出局（永久禁锢于本局，无法再出战）
    var justOut = false;
    if (p.score < 0 && !p.out) {
      p.out = true; justOut = true;
      toast(p.name + ' 积分变为负数，已被禁锢出局！');
    }
    renderHud(); renderShop(); toast(msg); beep(1020, .06);
    if (justOut) {
      $('shopMask').classList.add('hidden');
      stopTimer(); clearTimeout(G.botTimer);
      setTimeout(function () {
        if (G.players.every(function (x) { return x.out; })) finishGame();
        else advanceTurn();
      }, 1400);
    }
  }
  function applyLens() {
    var q = G.current;
    if (!q || q.t !== 'choice' || G.locked) return;
    var wrongs = q.o.map(function (_, i) { return i; }).filter(function (i) { return i !== q.a && !G.hidden[i]; });
    if (!wrongs.length) return;
    var hide = wrongs[Math.floor(Math.random() * wrongs.length)];
    G.hidden[hide] = 1;
    $('options').children[hide].classList.add('hidden');
    G.fx.seeThrough = false;
  }

  /* ---------- 肾上腺素：最高难度题库选题 ---------- */
  var pendingAdren = null;
  function openAdrenPick(target, cost) {
    var p = pool(DIF.length - 1);
    if (!p.length) {
      G.players[G.turn].score += cost;
      pendingAdren = null;
      renderHud(); renderShop();
      toast('L' + DIF.length + ' 题库当前筛选下没有可用题，已退款');
      return;
    }
    // 随机取最多 6 道不重复题
    var picks = [], seen = {}, tries = 0;
    while (picks.length < 6 && tries < 200) {
      tries++;
      var q = p[Math.floor(Math.random() * p.length)];
      if (seen[q.i]) continue;
      seen[q.i] = 1; picks.push(q);
    }
    $('adrenTargetName').textContent = target.name;
    var box = $('adrenList'); box.innerHTML = '';
    picks.forEach(function (q) {
      var d = document.createElement('div'); d.className = 'adren-q';
      d.innerHTML = '<div class="aq-meta"><span>' + escapeHtml(q.s) + '</span>' +
        '<span>' + escapeHtml(KIND[q.k]) + '</span>' +
        '<span>' + (q.t === 'subject' ? '主观' : '选择') + '</span></div>' +
        '<div class="aq-text">' + mathHtml(q.q) + '</div>' +
        '<div class="aq-ans">正确答案：' + mathHtml(q.at) + '</div>';
      d.onclick = function () { pickAdren(q, target, cost); };
      box.appendChild(d);
    });
    $('shopTargets').classList.add('hidden');
    $('adrenMask').classList.remove('hidden');
    renderHud(); renderShop();
    if (G.timer) { clearInterval(G.timer); G.timer = null; }
  }
  function pickAdren(q, target, cost) {
    target.adrenaline = q;
    pendingAdren = null;
    $('adrenMask').classList.add('hidden');
    renderHud(); renderShop();
    toast('已锁定 L' + DIF.length + ' 题给 ' + target.name + '，下一回合使用');
    beep(1020, .06);
  }
  function closeAdren() {
    // 取消：退款
    if (pendingAdren) {
      G.players[G.turn].score += pendingAdren.cost;
      pendingAdren = null;
      renderHud(); renderShop();
      toast('已取消选题，费用已退还');
    }
    $('adrenMask').classList.add('hidden');
    // 保留在商店内，计时维持暂停；关闭商店时由 closeShop 续时
  }
  $('btnCloseAdren').onclick = closeAdren;

  /* ---------- 嘲讽系统（W 键） ---------- */
  var TAUNTS = [
    '这题你都不会？我替你着急。',
    '别慌，你还有下一次……大概吧。',
    '答案是不是已经写在脸上了？',
    '菜就多练，我先表演一个。',
    '你这波有点东西，但不多。',
    '我在小数点后都替你想好了。'
  ];
  var tauntTarget = -1;
  function renderTaunt() {
    var box = $('tauntTargets'); box.innerHTML = '';
    G.players.forEach(function (p, i) {
      if (i === G.turn) return;
      var b = document.createElement('button');
      b.textContent = (p.bot ? '🤖 ' : '') + p.name;
      b.className = tauntTarget === i ? 'on' : '';
      b.onclick = function () { tauntTarget = i; renderTaunt(); };
      box.appendChild(b);
    });
    var list = $('tauntPhrases'); list.innerHTML = '';
    TAUNTS.forEach(function (t) {
      var b = document.createElement('button'); b.textContent = t;
      b.onclick = function () { $('tauntInput').value = t; };
      list.appendChild(b);
    });
  }
  function openTaunt() {
    if (!G.battle || !G.players.length) { toast('只有在多人／人机对战中才能嘲讽'); return; }
    if (G.players.length < 2) { toast('至少需要两名玩家'); return; }
    if (!$('shopMask').classList.contains('hidden')) closeShop();
    if (!$('devMask').classList.contains('hidden')) toggleDev(false, true);
    tauntTarget = -1;
    renderTaunt(); $('tauntInput').value = '';
    $('tauntMask').classList.remove('hidden');
    if (G.timer) { clearInterval(G.timer); G.timer = null; }   // 暂停倒计时
  }
  function closeTaunt() {
    $('tauntMask').classList.add('hidden');
    if (G.battle && G.timeLimit > 0 && !G.locked && G.timeLeft > 0) startTimer(G.timeLeft, true);
  }
  function sendTaunt() {
    if (!G.battle || $('tauntMask').classList.contains('hidden')) return;
    if (tauntTarget < 0 || !G.players[tauntTarget]) { toast('先选择嘲讽对象'); return; }
    var text = $('tauntInput').value.trim() || TAUNTS[Math.floor(Math.random() * TAUNTS.length)];
    var from = G.players[G.turn], to = G.players[tauntTarget];
    to.taunted = true;
    closeTaunt();
    animateTaunt(from.name, to.name, text);
    toast('已嘲讽 ' + to.name + '，其下一题难度降低');
    beep(720, .09);
    renderHud();
  }
  var REPLIES = [
    '你礼貌吗？😡', '就这？我闭着眼都能答。😏', '急了急了，你急了。',
    '别挣扎了，认命吧。😈', '这题要是你答对了，我把题目吃了。',
    '给你三分钟，嗯……算了，一分钟。', '我替你的智商捏把汗。🥵',
    '你确定你不是来凑人数的？', '下一题别丢人了啊。🙃'
  ];
  function animateTaunt(from, to, text) {
    var stage = $('tauntStage');
    var reply = REPLIES[Math.floor(Math.random() * REPLIES.length)];
    stage.innerHTML =
      '<div class="wx-wrap wx-send"><span class="wx-avatar">' + escapeHtml(from.slice(0, 1)) + '</span>' +
      '<span class="wx-bubble">' + escapeHtml(text) + '</span></div>' +
      '<div class="wx-wrap wx-reply"><span class="wx-bubble angry">' + escapeHtml(reply) + '</span>' +
      '<span class="wx-avatar hot">' + escapeHtml(to.slice(0, 1)) + '</span></div>';
    stage.classList.remove('hidden');
    clearTimeout(animateTaunt._t);
    animateTaunt._t = setTimeout(clearTaunt, 3000);
  }
  function clearTaunt() {
    var stage = $('tauntStage');
    if (stage) { stage.innerHTML = ''; stage.classList.add('hidden'); }
  }
  $('btnCloseTaunt').onclick = closeTaunt;
  $('btnTaunt').onclick = openTaunt;
  $('tauntMask').addEventListener('click', function (e) { if (e.target === this) closeTaunt(); });
  $('btnSendTaunt').onclick = sendTaunt;

  /* ---------- 开发者模式（O 键，密码 devczy） ---------- */
  var DEV_PW = 'devczy';
  var devUnlocked = false;
  var devTab = 'score';
  var devBotForce = '';   // '' | 'right' | 'wrong'
  var devInfinite = false;

  function shortenedState() {
    var st = {
      mode: G.mode, battle: G.battle, players: G.players.length, turn: G.turn,
      round: G.round, count: G.count, score: G.score, streak: G.streak,
      correct: G.correct, locked: G.locked, timeLimit: G.timeLimit, timeLeft: G.timeLeft,
      usedCount: Object.keys(G.used).length, hasBot: !!G.hasBot,
      currentQuestion: G.current ? G.current.q : null,
      answer: G.current ? fmtAnswer(G.current.at) : null,
      settings: S
    };
    return JSON.stringify(st, null, 2);
  }
  function devTabsHtml() {
    var tabs = [['score', '分数'], ['question', '题目'], ['turn', '回合'], ['bot', '机器人'], ['system', '系统']];
    return '<div class="dev-tabs">' + tabs.map(function (t) {
      return '<button data-dev-tab="' + t[0] + '" class="' + (devTab === t[0] ? 'on' : '') + '">' + t[1] + '</button>';
    }).join('') + '</div>';
  }
  function renderDev() {
    var body = $('devBody');
    if (!devUnlocked) {
      body.innerHTML = '<div class="dev-unlock">' +
        '<div class="lock-ico">🔒</div><h3>开发者模式已锁定</h3>' +
        '<p>输入密码以解锁全部调试功能</p>' +
        '<div class="pw-row"><input id="devPwInput" type="password" placeholder="密码" autocomplete="off">' +
        '<button class="btn small" id="btnDevUnlock">解锁</button></div>' +
        '<div class="pw-err" id="devPwErr"></div></div>';
      var inp = $('devPwInput');
      inp.onkeydown = function (e) { if (e.key === 'Enter') tryUnlock(); };
      $('btnDevUnlock').onclick = tryUnlock;
      setTimeout(function () { try { inp.focus(); } catch (e) {} }, 40);
      return;
    }
    var panel = '';
    if (devTab === 'score') panel = devPanelScore();
    else if (devTab === 'question') panel = devPanelQuestion();
    else if (devTab === 'turn') panel = devPanelTurn();
    else if (devTab === 'bot') panel = devPanelBot();
    else panel = devPanelSystem();
    body.innerHTML = devTabsHtml() + '<div class="dev-panel on">' + panel + '</div>';
  }
  function tryUnlock() {
    var v = ($('devPwInput') ? $('devPwInput').value : '').trim();
    if (v === DEV_PW) {
      devUnlocked = true; renderDev(); toast('开发者模式已解锁'); beep(1040, .08);
    } else {
      var err = $('devPwErr'); if (err) err.textContent = '密码错误';
      var inp = $('devPwInput'); if (inp) { inp.value = ''; inp.focus(); }
      beep(200, .12);
    }
  }
  function amtRow(label, act, extra) {
    return '<div class="dev-sect"><h4>' + label + '</h4><div class="dev-btns">' +
      '<button class="btn small" data-dev="' + act + '" data-amt="1">+1</button>' +
      '<button class="btn small" data-dev="' + act + '" data-amt="5">+5</button>' +
      '<button class="btn small" data-dev="' + act + '" data-amt="10">+10</button>' +
      '<button class="btn small dev-danger" data-dev="' + act + '" data-amt="-10">-10</button>' +
      (extra || '') + '</div></div>';
  }
  function devPanelScore() {
    var html = '';
    if (G.battle && G.players.length) {
      html += '<div class="dev-sect"><h4>玩家分数</h4>' + G.players.map(function (p, i) {
        return '<div class="dev-row"><span class="dev-name">' + (p.bot ? '🤖 ' : '') + escapeHtml(p.name) + '</span>' +
          '<span class="dev-score">' + p.score + '</span>' +
          '<input class="dev-mini" type="number" value="10" data-dev-pamt="' + i + '">' +
          '<button class="dev-add" data-dev="padd" data-i="' + i + '">加</button>' +
          '<button class="dev-add" data-dev="pset0" data-i="' + i + '">归零</button></div>';
      }).join('') + '</div>';
      html += amtRow('当前行动玩家', 'curadd');
    } else {
      html += amtRow('单人得分', 'soloadd');
    }
    html += '<div class="dev-sect"><h4>全员</h4><div class="dev-btns">' +
      '<button class="btn small" data-dev="alladd" data-amt="10">全员 +10</button>' +
      '<button class="btn small" data-dev="alladd" data-amt="50">全员 +50</button>' +
      '<button class="btn small dev-danger" data-dev="allzero">全员归零</button></div></div>';
    return html;
  }
  function devPanelQuestion() {
    var ans = G.current ? fmtAnswer(G.current.at) : '（无当前题）';
    return '<div class="dev-sect"><h4>当前题答案</h4><pre class="dev-state">正确答案：<span class="v">' +
      escapeHtml(ans) + '</span>' + (G.current && G.current.t === 'choice' ? '\n（选项索引 ' + G.current.a + '）' : '') + '</pre></div>' +
      '<div class="dev-sect"><h4>作答控制</h4><div class="dev-btns">' +
      '<button class="btn small" data-dev="solve">立即答对</button>' +
      '<button class="btn small" data-dev="wrong">立即答错</button>' +
      '<button class="btn small" data-dev="reissue">重出一题</button>' +
      '<button class="btn small dev-danger" data-dev="clearused">清空已答记录</button></div></div>' +
      '<div class="dev-sect"><h4>指定下一题难度</h4><div class="dev-btns" id="devDiffBtns">' +
      DIF.map(function (name, i) { return '<button class="btn small" data-dev="nextdiff" data-d="' + i + '">' + name + '</button>'; }).join('') +
      '</div><p class="hint" id="devDiffHint">点选后，下一道题强制为该难度。</p></div>';
  }
  function devPanelTurn() {
    if (!G.battle || !G.players.length) return '<div class="dev-off">当前不在对战中，回合控制不可用。</div>';
    return '<div class="dev-sect"><h4>跳转回合</h4><div class="dev-btns">' +
      G.players.map(function (p, i) {
        return '<button class="btn small' + (i === G.turn ? ' dev-danger' : '') + '" data-dev="goto" data-i="' + i + '">' +
          (p.bot ? '🤖' : '') + escapeHtml(p.name) + '</button>';
      }).join('') + '</div></div>' +
      '<div class="dev-sect"><h4>流程</h4><div class="dev-btns">' +
      '<button class="btn small" data-dev="nextturn">下一回合</button>' +
      '<button class="btn small" data-dev="finish">立即结算</button></div></div>' +
      '<div class="dev-sect"><h4>清理状态</h4><div class="dev-btns">' +
      '<button class="btn small dev-danger" data-dev="clearflags">清除全员道具状态</button>' +
      '<button class="btn small" data-dev="reviveall">解除全员禁锢</button></div></div>';
  }
  function devPanelBot() {
    return '<div class="dev-sect"><h4>人机强度</h4><div class="dev-btns">' +
      [1, 3, 5, 7, 10].map(function (n) {
        return '<button class="btn small' + (S.botLevel === n ? ' dev-danger' : '') + '" data-dev="botlv" data-n="' + n + '">' + n + ' 级</button>';
      }).join('') + '</div></div>' +
      '<div class="dev-sect"><h4>强制作答</h4><div class="dev-btns">' +
      '<button class="btn small' + (devBotForce === '' ? ' dev-danger' : '') + '" data-dev="botforce" data-v="">随机</button>' +
      '<button class="btn small' + (devBotForce === 'right' ? ' dev-danger' : '') + '" data-dev="botforce" data-v="right">全对</button>' +
      '<button class="btn small' + (devBotForce === 'wrong' ? ' dev-danger' : '') + '" data-dev="botforce" data-v="wrong">全错</button>' +
      '<button class="btn small" data-dev="botanswer">让人机立刻作答</button></div>' +
      '<p class="hint">强制作答仅影响人机玩家的答题结果。</p></div>';
  }
  function devPanelSystem() {
    return '<div class="dev-sect"><h4>实时状态</h4><pre class="dev-state" id="devStateBox">' +
      escapeHtml(shortenedState()) + '</pre></div>' +
      '<div class="dev-sect"><h4>计时</h4><div class="dev-btns">' +
      '<button class="btn small" data-dev="timeadd" data-amt="10">+10 秒</button>' +
      '<button class="btn small dev-danger" data-dev="timeadd" data-amt="-10">-10 秒</button>' +
      '<button class="btn small' + (devInfinite ? ' dev-danger' : '') + '" data-dev="infinite">' +
      (devInfinite ? '无限时间：开' : '无限时间：关') + '</button></div></div>' +
      '<div class="dev-sect"><h4>危险操作</h4><div class="dev-btns">' +
      '<button class="btn small dev-danger" data-dev="resetgame">重置本局</button>' +
      '<button class="btn small dev-danger" data-dev="relock">重新上锁</button></div></div>';
  }
  function devAddScore(i, amt) {
    if (!G.players[i]) return;
    G.players[i].score += amt;
    renderHud(); renderDev();
    toast(G.players[i].name + ' ' + (amt >= 0 ? '+' : '') + amt + ' 分（开发者）'); beep(880, .05);
  }
  $('devBody').addEventListener('click', function (e) {
    var tab = e.target.closest('[data-dev-tab]');
    if (tab) { devTab = tab.getAttribute('data-dev-tab'); renderDev(); return; }
    var b = e.target.closest('button[data-dev]');
    if (!b) return;
    var act = b.getAttribute('data-dev');
    var amt = Number(b.getAttribute('data-amt'));
    var i = Number(b.getAttribute('data-i'));
    var cur = G.players[G.turn];
    switch (act) {
      case 'padd':
        var inp = $('devBody').querySelector('[data-dev-pamt="' + i + '"]');
        devAddScore(i, Number(inp ? inp.value : 0)); break;
      case 'pset0':
        if (G.players[i]) { G.players[i].score = 0; renderHud(); renderDev(); toast(G.players[i].name + ' 分数已归零'); }
        break;
      case 'curadd':
        if (G.battle && cur) devAddScore(G.turn, amt); else toast('仅对战中可用'); break;
      case 'soloadd':
        G.score += amt; renderHud(); renderDev(); toast('单人 ' + (amt >= 0 ? '+' : '') + amt + ' 分'); break;
      case 'alladd':
        G.players.forEach(function (p) { p.score += amt; }); renderHud(); renderDev(); toast('全员 ' + (amt >= 0 ? '+' : '') + amt + ' 分'); break;
      case 'allzero':
        G.players.forEach(function (p) { p.score = 0; }); G.score = 0; renderHud(); renderDev(); toast('全员分数已归零'); break;
      case 'solve':
      case 'wrong':
        if (G.locked || !G.current) { toast('当前无可作答题目'); break; }
        var val = (act === 'solve')
          ? (G.current.t === 'choice' ? G.current.a : G.current.at)
          : (G.current.t === 'choice' ? (G.current.a + 1) % G.current.o.length : '___dev_wrong___');
        submitAnswer(val, false); toast('开发者：' + (act === 'solve' ? '强制答对' : '强制答错')); break;
      case 'reissue':
        if (G.locked) { toast('先完成当前题'); break; }
        nextQuestion(); toast('已重新出题'); break;
      case 'clearused':
        G.used = {}; G.usedText = {}; toast('已答记录已清空'); break;
      case 'nextdiff':
        forcedNextDiff = Number(b.getAttribute('data-d'));
        $('devDiffHint').textContent = '已设置：下一题强制为「' + DIF[forcedNextDiff] + '」。';
        toast('下一题难度：' + DIF[forcedNextDiff]); break;
      case 'goto':
        if (!G.players[i]) break;
        clearTimeout(G.nextTimer); clearTimeout(G.botTimer); stopTimer(); clearType();
        G.turn = i; renderHud(); nextQuestion(); toast('已跳转到 ' + G.players[i].name); break;
      case 'nextturn':
        clearTimeout(G.nextTimer); clearType(); advanceTurnForce(); break;
      case 'finish':
        finishGame(); break;
      case 'clearflags':
        G.players.forEach(function (p) {
          for (var k in p) if (typeof p[k] === 'boolean') p[k] = false;
          p.adrenaline = null; p.vampFrom = null;
        });
        renderHud(); renderDev(); toast('道具状态已清除'); break;
      case 'reviveall':
        G.players.forEach(function (p) {
          p.out = false;
          if (p.score < 0) p.score = 0;
        });
        renderHud(); renderDev(); toast('已解除全员禁锢'); break;
      case 'botlv':
        S.botLevel = Number(b.getAttribute('data-n')); saveSettings(); renderDev(); toast('人机强度：' + S.botLevel + ' 级'); break;
      case 'botforce':
        devBotForce = b.getAttribute('data-v'); renderDev(); toast('人机作答：' + (devBotForce === 'right' ? '全对' : devBotForce === 'wrong' ? '全错' : '随机')); break;
      case 'botanswer':
        clearTimeout(G.botTimer); scheduleBotAnswer(); toast('已触发人机作答'); break;
      case 'timeadd':
        G.timeLeft = Math.max(0, G.timeLeft + amt); updateTimer(); toast('时间 ' + (amt >= 0 ? '+' : '') + amt + ' 秒'); break;
      case 'infinite':
        devInfinite = !devInfinite; renderDev(); toast('无限时间：' + (devInfinite ? '开' : '关')); break;
      case 'resetgame':
        if (G.battle) startBattle(G.players.map(function (p) { return p.name; }),
          G.players.map(function (p) { return p.diff; }),
          G.players.map(function (p) { return p.bot ? 'bot' : 'human'; }));
        else startSolo();
        toast('本局已重置'); break;
      case 'relock':
        devUnlocked = false; devBotForce = ''; devInfinite = false; renderDev(); toast('已重新上锁'); break;
    }
  });
  function toggleDev(force, noResume) {
    var mask = $('devMask');
    var wasOpen = !mask.classList.contains('hidden');
    var open = typeof force === 'boolean' ? force : !wasOpen;
    if (open === wasOpen) return;
    mask.classList.toggle('hidden', !open);
    $('devBadge').classList.toggle('hidden', !open);
    if (open) {
      if (!$('shopMask').classList.contains('hidden')) closeShop();
      if (!$('tauntMask').classList.contains('hidden')) closeTaunt();
      renderDev(); beep(660, .05);
      if (G.timer) { clearInterval(G.timer); G.timer = null; }   // 暂停倒计时
    } else if (!noResume) {
      if (G.timeLimit > 0 && !G.locked && G.timeLeft > 0) startTimer(G.timeLeft, true);
    }
  }
  $('btnCloseDev').onclick = function () { toggleDev(false); };
  $('devMask').addEventListener('click', function (e) { if (e.target === this) toggleDev(false); });

  /* ---------- 更新日志 ---------- */
  var CHANGELOG = [
    { v: '5.0', date: '2026-12-06', items: [
      '<b>题库修复</b>：修掉“吃了积木/铅笔”这类量词与动词错配、零数量、商店超卖、矛盾题干与负温度表述。',
      '<b>启动修复</b>：题库改为异步载入，加载失败会给出重试面板，不再永久卡在 logo。',
      '<b>状态栏</b>：只在答题页显示，退出即时隐藏；“仅微积分”不再带难度前缀。',
      '<b>开始游戏</b>：改为 2×2 四张大卡——单人 / 多人 / 人机 / 仅微积分。',
      '<b>大题</b>：数学压轴、英语阅读、语文阅读三选一，截图题面，无时间与难度限制。',
      '<b>新四块</b>：URL（POST 抓取并下载 TXT）、关于、政策、IQ测试（200 道分级题库、按作答自适应、20 题全英文全屏）。',
      '<b>科目扩充</b>：新增计算机素养、恋爱、性教育、哲理四类共 423 道题，题库总量 33,010 道、31 类科目。',
      '<b>题库分片</b>：首屏 10,000 题、后台每 1,000 题并行续载，全部载完停止；首屏更快，玩法不受影响。',
      '<b>单人不限量</b>：单人挑战与仅微积分取消 20 题上限，可一直作答，直到返回主页。'
    ] },
    { v: '4.0', date: '2026-11-29', items: [
      '<b>标题</b>：统一为「跃升计划」；开场 logo 沿用 3.2 的描边书写与渐变填充动画。',
      '<b>题库扩充</b>：总计 32,587 道；23 类新科目每类 650 道客观题 + 50 道主观题，网络事实取自 FactualBench，全部可在设置中开关。',
      '<b>难度重排</b>：压缩为 5 档——启蒙 / 进阶 / 大佬 / 神人 / 封神，基础分 1 / 3 / 8 / 16 / 32，档位间差距明显。',
      '<b>仅微积分</b>：改为首页实验性玩法，点击即玩；设置内微积分只保留少 / 中等 / 高三档。',
      '<b>人机对战</b>：从首页入口移到「开始游戏」的模式选择中。',
      '<b>主观题</b>：实验性玩法，按关键词命中比例给分——20% 以下不给，20%~70% 半分，70% 以上满分。',
      '<b>回合限时</b>：7 档选项——10 秒 · 极限挑战 / 20 秒 · 你挺nb啊 / 30 秒 · 这个是正常人 / 40 秒 · 也不是不行 / 50 秒 · 最高级差不多 / 60 秒 · 虚 / 100 秒 · ？。',
      '<b>科目开关</b>：改为独立弹窗，打开时补全 27 类，旧设置也能看到全部新科目。',
      '<b>选择题化</b>：全部客观题改为 4 选 1，文字输入只留给主观题。',
      '<b>冠军判定</b>：结算页按分数排序取冠军，不再取玩家原始顺序。'
    ] },
    { v: '3.2', date: '2026-11-18', items: [
      '<b>题库质量修复</b>：重建 260 余道新增题的干扰项——按答案同类配对，消除「问诗人给文章名」「问常识给动物名」「数字题配无关词」等跨类问题，并清除重复选项与自指项。',
      '<b>开发者模式暂停</b>：打开开发者面板时暂停倒计时，关闭后按剩余时间恢复；返回主页 / 开商店 / 嘲讽时不误恢复。'
    ] },
    { v: '3.1', date: '2026-11-18', items: [
      '<b>题库扩充</b>：新增 1,101 道语文 / 英语 / 常识题，总量 15,595 道，题干全部唯一。',
      '<b>人机作答</b>：人机答填空题时展示它填写的答案、对错与正确答案。'
    ] },
    { v: '3.0', date: '2026-11-17', items: [
      '<b>人机对战</b>：实验性玩法支持 1~6 人，逐人选择玩家/人机与难度，人机强度 1~10 级。',
      '<b>嘲讽系统</b>：实体按钮/W 键，9 句随机回应，被嘲讽者下一题难度降低。',
      '<b>肾上腺素</b>：定向购买后从 L20「封神」题库选一道题锁定给目标。',
      '<b>开发者模式</b>：密码解锁，分数/题目/回合/机器人/系统五大调试面板；M 键查看当前参数。',
      '<b>豪赌卡</b>：1 分博 1000 分，负分者本局禁锢出局。',
      '难度扩为 8 档（新增「幼儿」），题库 14,494 道；新增微积分开关与 4 个实验道具。'
    ] },
    { v: '2.1', date: '2026-11-16', items: [
      '多人对战答对加分改为 <b>1~10 随机</b>，与题目难度无关。',
      '新增 <b>O 键开发者模式</b>：对战中可为任意玩家加分。'
    ] },
    { v: '2.0', date: '2026-11-16', items: [
      '题数设置、商店改价、7 档难度、分级对战，题库扩至 14,386 道。',
      '主页新增 4 个可用工具：随机抽题 / 智商测试 / 千万别点 / 每日挑战。',
      '定向道具支持 2 人以上自选目标；排名与侧栏展示玩家道具。'
    ] },
    { v: '1.0', date: '2026-11-15', items: [
      '首发版本：11,757 道题、5 档难度、单人/多人对战与道具商店。',
      '跃升计划开场 Logo、PCL 风格动画与打字机反馈。'
    ] }
  ];
  function renderChangelog() {
    $('logBody').innerHTML = CHANGELOG.map(function (v, idx) {
      return '<div class="log-ver' + (idx ? ' old' : '') + '">' +
        '<div class="log-head"><h3>v' + v.v + '</h3><span class="log-date">' + v.date + '</span></div>' +
        '<ul class="log-items">' + v.items.map(function (it) { return '<li>' + it + '</li>'; }).join('') +
        '</ul></div>';
    }).join('');
  }
  function toggleLog(force) {
    var mask = $('logMask');
    var open = typeof force === 'boolean' ? force : mask.classList.contains('hidden');
    if (open) renderChangelog();
    mask.classList.toggle('hidden', !open);
  }
  $('btnChangelog').onclick = function () { toggleLog(); };
  $('btnCloseLog').onclick = function () { toggleLog(false); };
  $('logMask').addEventListener('click', function (e) { if (e.target === this) toggleLog(false); });

  /* ---------- M 键：当前参数 ---------- */
  function toggleParam(force) {
    var mask = $('paramMask');
    var open = typeof force === 'boolean' ? force : mask.classList.contains('hidden');
    if (open) {
      $('paramBody').textContent = shortenedState();
      mask.classList.remove('hidden');
      if (!$('shopMask').classList.contains('hidden')) { /* 保留商店，参数在其上层 */ }
      beep(700, .04);
    } else mask.classList.add('hidden');
  }
  $('btnCloseParam').onclick = function () { toggleParam(false); };
  $('paramMask').addEventListener('click', function (e) { if (e.target === this) toggleParam(false); });

  /* ---------- 键盘 ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    var iqEl = document.getElementById('iqStage');
    if (iqEl && !iqEl.classList.contains('hidden')) return;
    if (e.key === 'o' || e.key === 'O') { e.preventDefault(); toggleDev(); return; }
    if (e.key === 'm' || e.key === 'M') { e.preventDefault(); toggleParam(); return; }
    if (e.key === 'w' || e.key === 'W') {
      if (!$('tauntMask').classList.contains('hidden')) closeTaunt(); else openTaunt();
      return;
    }
    if (e.key === 'Escape') {
      if (!$('devMask').classList.contains('hidden')) toggleDev(false);
      if (!$('paramMask').classList.contains('hidden')) toggleParam(false);
      if (!$('logMask').classList.contains('hidden')) toggleLog(false);
      if (!$('subjectMask').classList.contains('hidden')) toggleSubjectMask(false);
      if (!$('adrenMask').classList.contains('hidden')) closeAdren();
      if (!$('tauntMask').classList.contains('hidden')) closeTaunt();
      return;
    }
    if (e.key === 'Enter' && !introDone) { enterApp(); return; }
    var gameOn = $('screen-game').classList.contains('active');
    if (e.key === 'q' || e.key === 'Q') { if (gameOn && G.battle) { e.preventDefault(); openShop(); } return; }
    if (!gameOn) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      if (skipType()) return;
      if (G.locked) { if (G.mode === 'battle') advanceTurnForce(); return; }
      if (G.current && G.current.t === 'blank') submitAnswer($('blankInput').value, false);
      if (G.current && G.current.t === 'subject') submitAnswer($('subjectInput').value, false);
      return;
    }
    if (!G.locked && G.current && G.current.t === 'choice' && /^[1-4]$/.test(e.key)) {
      var i = Number(e.key) - 1;
      if (!$('options').children[i].classList.contains('hidden')) selectOption(i);
    }
  });
  function advanceTurnForce() {
    if (!G.battle) return;
    clearTimeout(G.nextTimer);
    clearType();
    $('feedback').classList.add('hidden');
    if (G.round > S.battleRounds) finishGame(); else advanceTurn();
  }
  $('blankInput').addEventListener('keydown', function (e) { e.stopPropagation(); });
  $('blankInput').addEventListener('keyup', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); submitAnswer(this.value, false); }
  });
  $('subjectInput').addEventListener('keydown', function (e) {
    e.stopPropagation();
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submitAnswer(this.value, false); }
  });

  /* ---------- 5.0 主页与工具 ---------- */
  function comma(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  var QB_MANIFEST = window.QB_MANIFEST || null;
  BANK.loadedChunks = BANK.loadedChunks || {};
  function updateHeroMeta() {
    var total = BANK.meta.total;
    var loaded = BANK.questions.length;
    $('heroMeta').textContent = comma(total) + ' 道题目 · ' + BANK.meta.subjects.length +
      ' 类科目 · L1~L' + DIF.length + ' 难度 · 单人 / 多人 / 人机 / 仅微积分' +
      (loaded < total ? ' · 已载入 ' + comma(loaded) : '');
  }
  updateHeroMeta();

  function appendBankChunk(id) {
    var store = window.__QB_CHUNKS || {};
    var arr = store[id];
    if (!arr || !arr.length || BANK.loadedChunks[id]) return 0;
    Array.prototype.push.apply(BANK.questions, arr);
    BANK.loadedChunks[id] = 1;
    delete store[id];
    poolCache = {};
    updateHeroMeta();
    return arr.length;
  }
  function loadBankChunk(file, id, cb) {
    var tried = false;
    (function attempt() {
      var s = document.createElement('script');
      s.src = file + (tried ? ('?r=' + Date.now()) : '');
      s.charset = 'utf-8';
      s.onload = function () {
        try { appendBankChunk(id); cb(true); }
        catch (e) { cb(false); }
      };
      s.onerror = function () {
        if (!tried) { tried = true; attempt(); return; }
        cb(false);
      };
      document.head.appendChild(s);
    })();
  }
  function startBackgroundBankLoad() {
    if (!QB_MANIFEST || !QB_MANIFEST.files) return;
    var files = QB_MANIFEST.files, ids = QB_MANIFEST.ids;
    var first = QB_MANIFEST.firstChunks || 0;
    if (first >= files.length) return;
    var next = first, active = 0, limit = 3, done = 0;
    function pump() {
      while (active < limit && next < files.length) {
        var k = next++; active++;
        (function (file, id) {
          loadBankChunk(file, id, function (ok) {
            active--; done++;
            if (!ok) console.warn('题库分片加载失败：' + file);
            if (next >= files.length && active === 0) {
              BANK.meta.loaded = BANK.questions.length;
              updateHeroMeta();
              console.log('题库已全部载入：' + BANK.questions.length + ' 题');
              return;
            }
            pump();
          });
        })(files[k], ids[k]);
      }
    }
    setTimeout(pump, 1500);
  }
  startBackgroundBankLoad();

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  /* ---------- 大题 ---------- */
  var BIGQ = window.BIGQ || null;
  var bigq = { sub: null, idx: 0, score: 0, locked: true };

  function findBigQ(id) {
    if (!BIGQ || !BIGQ.subjects) return null;
    for (var i = 0; i < BIGQ.subjects.length; i++) if (BIGQ.subjects[i].id === id) return BIGQ.subjects[i];
    return null;
  }
  function renderBigQPick() {
    var box = $('bigqGrid'); if (!box) return;
    box.innerHTML = '';
    if (!BIGQ || !BIGQ.subjects || !BIGQ.subjects.length) {
      box.innerHTML = '<p class="empty">大题数据没有加载，请刷新页面重试。</p>';
      return;
    }
    BIGQ.subjects.forEach(function (sub) {
      var b = document.createElement('button');
      b.className = 'bigq-card';
      b.innerHTML = '<span class="bigq-badge">' + escapeHtml(sub.badge || '') + '</span>' +
        '<b>' + escapeHtml(sub.name) + '</b>' +
        '<small>' + escapeHtml(sub.desc || '') + '</small>' +
        '<em>' + sub.items.length + ' 题 · 无时间限制</em>';
      b.onclick = function () { startBigQ(sub.id); };
      box.appendChild(b);
    });
  }
  function startBigQ(id) {
    var sub = (typeof id === 'string') ? findBigQ(id) : id;
    if (!sub || !sub.items || !sub.items.length) { toast('大题数据缺失'); return; }
    bigq.sub = sub; bigq.idx = 0; bigq.score = 0; bigq.locked = true;
    $('bigqTitle').textContent = sub.name;
    show('screen-bigq-quiz');
    renderBigQ();
  }
  function renderBigQ() {
    var sub = bigq.sub; if (!sub) return;
    var item = sub.items[bigq.idx];
    if (!item) { finishBigQ(); return; }
    bigq.locked = false;
    $('bigqProgress').textContent = (bigq.idx + 1) + ' / ' + sub.items.length;
    $('bigqNext').disabled = true;
    $('bigqNext').textContent = (bigq.idx + 1 >= sub.items.length) ? '查看结果' : '下一题';
    var fb = $('bigqFeedback'); fb.className = 'feedback hidden'; fb.textContent = '';
    var img = $('bigqImg');
    img.onerror = function () { this.alt = '题图加载失败，请刷新页面重试'; };
    img.onclick = function () { if (this.src) openZoom(this.src); };
    img.src = item.image; img.alt = item.alt || '题目';
    $('bigqQuestion').textContent = item.question || '';
    var box = $('bigqOpts'); box.innerHTML = '';
    item.options.forEach(function (text, i) {
      var b = document.createElement('div');
      b.className = 'option';
      b.innerHTML = '<span class="key">' + String.fromCharCode(65 + i) + '</span><span>' + escapeHtml(text) + '</span>';
      b.onclick = function () { answerBigQ(i); };
      box.appendChild(b);
    });
  }
  function answerBigQ(i) {
    if (bigq.locked) return;
    bigq.locked = true;
    var item = bigq.sub.items[bigq.idx];
    var ok = i === item.answer;
    if (ok) bigq.score++;
    var opts = $('bigqOpts').children;
    for (var k = 0; k < opts.length; k++) {
      if (k === item.answer) opts[k].classList.add('correct');
      else if (k === i) opts[k].classList.add('wrong');
    }
    var fb = $('bigqFeedback');
    fb.className = 'feedback ' + (ok ? 'good' : 'bad');
    fb.innerHTML = (ok ? '回答正确。' : '回答错误。') +
      (item.analysis ? '<br><span class="bigq-analysis">解析：' + escapeHtml(item.analysis) + '</span>' : '');
    $('bigqNext').disabled = false;
    beep(ok ? 1180 : 260, ok ? .1 : .14);
  }
  $('bigqNext').onclick = function () {
    if (!bigq.sub) return;
    bigq.idx++;
    if (bigq.idx >= bigq.sub.items.length) finishBigQ();
    else renderBigQ();
  };
  function finishBigQ() {
    var sub = bigq.sub; if (!sub) return;
    var total = sub.items.length;
    G.bigqAgain = sub.id;
    show('screen-result');
    $('resultTitle').textContent = '大题结束 · ' + sub.name;
    $('resultScore').textContent = bigq.score;
    $('resultSub').textContent = '答对 ' + bigq.score + ' / ' + total + ' 题 · 无时间与难度限制';
    $('resultRank').innerHTML = '';
  }

  /* ---------- 题图放大 ---------- */
  var zoomScale = 1;
  function applyZoom() {
    var im = $('imgZoomImg');
    im.style.width = Math.round(zoomScale * 100) + '%';
    $('zoomFit').title = Math.round(zoomScale * 100) + '%';
  }
  function openZoom(src) {
    zoomScale = 1;
    $('imgZoomImg').src = src;
    $('imgZoom').classList.remove('hidden');
    document.body.classList.add('iq-lock');
    applyZoom();
  }
  function closeZoom() {
    $('imgZoom').classList.add('hidden');
    $('imgZoomImg').removeAttribute('src');
    document.body.classList.remove('iq-lock');
  }
  $('zoomIn').onclick = function () { zoomScale = Math.min(3, zoomScale + 0.25); applyZoom(); };
  $('zoomOut').onclick = function () { zoomScale = Math.max(0.5, zoomScale - 0.25); applyZoom(); };
  $('zoomFit').onclick = function () { zoomScale = zoomScale === 1 ? 2 : 1; applyZoom(); };
  $('zoomClose').onclick = closeZoom;
  $('imgZoom').addEventListener('click', function (e) { if (e.target === this || e.target.id === 'imgZoomBody') closeZoom(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !$('imgZoom').classList.contains('hidden')) closeZoom();
  });

  /* ---------- IQ 测试 ---------- */
  var IQ_QUESTIONS = window.IQ_QUESTIONS || [];
  var IQ_TOTAL = 20;
  var IQ_HTML = '<div class="iq-sheet">' +
    '<div class="iq-head"><span>IQ TEST</span><b id="iqProgress">1 / 20</b></div>' +
    '<div class="iq-q" id="iqQuestion"></div>' +
    '<div class="iq-opts" id="iqOptions"></div>' +
    '<div class="iq-foot" id="iqFoot">Select an answer to continue.</div></div>';
  var iq = { current: null, answered: 0, correct: 0, active: false, locked: false, used: {}, level: 3 };

  function iqPick() {
    var pool = IQ_QUESTIONS.filter(function (q) { return !iq.used[q.q]; });
    if (!pool.length) return null;
    var target = Math.max(1, Math.min(5, iq.level));
    var best = 99, cands = [];
    pool.forEach(function (q) {
      var dd = Math.abs(q.d - target);
      if (dd < best) { best = dd; cands = [q]; }
      else if (dd === best) cands.push(q);
    });
    return cands[Math.floor(Math.random() * cands.length)];
  }
  function iqStart() {
    if (!IQ_QUESTIONS.length) { toast('IQ 题库未加载，请刷新页面重试'); return; }
    iq.current = null; iq.answered = 0; iq.correct = 0; iq.active = true; iq.locked = false;
    iq.used = {}; iq.level = 3;
    $('iqStage').innerHTML = IQ_HTML;
    $('iqStage').classList.remove('hidden');
    document.body.classList.add('iq-lock');
    try {
      var el = document.documentElement;
      if (el.requestFullscreen) {
        var p = el.requestFullscreen();
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) {}
    try { history.pushState({ iq: 1 }, ''); } catch (e) {}
    iqNext();
  }
  function iqNext() {
    if (iq.answered >= IQ_TOTAL) { iqFinish(); return; }
    var q = iqPick();
    if (!q) { iqFinish(); return; }
    iq.current = q;
    iq.used[q.q] = 1;
    iqRender();
  }
  function iqRender() {
    var item = iq.current;
    if (!item) { iqFinish(); return; }
    $('iqProgress').textContent = 'Question ' + (iq.answered + 1) + ' / ' + IQ_TOTAL;
    $('iqQuestion').textContent = item.q;
    var box = $('iqOptions'); box.innerHTML = '';
    item.o.forEach(function (text, i) {
      var b = document.createElement('button');
      b.innerHTML = '<b>' + String.fromCharCode(65 + i) + '</b>　' + escapeHtml(text);
      b.onclick = function () { iqAnswer(i); };
      box.appendChild(b);
    });
    $('iqFoot').textContent = 'Select one answer. You cannot go back.';
  }
  function iqAnswer(i) {
    if (iq.locked || !iq.current) return;
    iq.locked = true;
    var item = iq.current;
    var ok = i === item.a;
    if (ok) iq.correct++;
    iq.level = ok ? Math.min(5, iq.level + 1) : Math.max(1, iq.level - 1);
    iq.answered++;
    var opts = $('iqOptions').children;
    for (var k = 0; k < opts.length; k++) {
      opts[k].disabled = true;
      if (k === item.a) opts[k].classList.add('correct');
      else if (k === i) opts[k].classList.add('wrong');
    }
    $('iqFoot').textContent = ok ? 'Correct.' : ('Incorrect. The correct answer is ' + String.fromCharCode(65 + item.a) + '.');
    setTimeout(function () {
      iq.locked = false;
      iqNext();
    }, 650);
  }
  function iqFinish() {
    iq.active = false;
    document.body.classList.remove('iq-lock');
    var n = iq.correct, total = IQ_TOTAL, band, bandIq;
    if (n >= 19) { band = 'GENIUS LEVEL'; bandIq = '145+'; }
    else if (n >= 17) { band = 'EXCEPTIONAL'; bandIq = '130-144'; }
    else if (n >= 14) { band = 'ABOVE AVERAGE'; bandIq = '115-129'; }
    else if (n >= 11) { band = 'HIGH AVERAGE'; bandIq = '100-114'; }
    else if (n >= 8) { band = 'AVERAGE'; bandIq = '85-99'; }
    else { band = 'KEEP PRACTICING'; bandIq = 'below 85'; }
    var best = Number(localStorage.getItem('ysjh_iq5_best') || 0);
    if (n > best) { best = n; try { localStorage.setItem('ysjh_iq5_best', String(n)); } catch (e) {} }
    $('iqStage').innerHTML = '<div class="iq-sheet iq-result">' +
      '<div class="iq-head"><span>IQ TEST - COMPLETE</span><b>' + n + ' / ' + total + '</b></div>' +
      '<h2>' + band + '</h2>' +
      '<p class="iq-band">Estimated IQ band: ' + bandIq + '</p>' +
      '<p>Correct answers: ' + n + ' / ' + total + ' &middot; Personal best: ' + best + ' / ' + total + '</p>' +
      '<p class="iq-note">This is an entertainment test. It is not a clinical, educational, or professional assessment.</p>' +
      '<button class="btn primary" id="iqClose">Close</button></div>';
    $('iqClose').onclick = function () {
      try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {}); } catch (e) {}
      $('iqStage').classList.add('hidden');
      show('screen-menu');
    };
  }
  document.addEventListener('fullscreenchange', function () {
    if (iq.active && !document.fullscreenElement) {
      var f = $('iqFoot');
      if (f) f.textContent = 'Fullscreen exited. The test continues. Press F11 to re-enter fullscreen.';
    }
  });
  window.addEventListener('popstate', function () {
    if (iq.active) { try { history.pushState({ iq: 1 }, ''); } catch (e) {} }
  });

  /* ---------- URL 工具 ---------- */
  var urlText = '', urlFileName = 'download.txt';
  function setUrlStatus(msg, cls) {
    var el = $('urlStatus');
    if (!el) return;
    el.textContent = msg || '';
    el.className = 'url-status' + (cls ? (' ' + cls) : '');
  }
  $('urlSend').onclick = function () {
    var url = ($('urlInput').value || '').trim();
    if (!url) { setUrlStatus('请先填写目标网址。', 'bad'); return; }
    if (!/^https?:\/\//i.test(url)) { setUrlStatus('网址需要以 http:// 或 https:// 开头。', 'bad'); return; }
    var body = $('urlBody').value || '';
    var btn = this; btn.disabled = true;
    setUrlStatus('正在发送 POST 请求…', '');
    $('urlPreview').textContent = '';
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 20000);
    fetch(url, {
      method: 'POST', body: body, mode: 'cors',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      signal: ctrl.signal
    }).then(function (res) {
      clearTimeout(timer);
      setUrlStatus('HTTP ' + res.status + ' ' + res.statusText + '，正在读取内容…', '');
      return res.text().then(function (text) {
        var type = (res.headers.get('content-type') || '').toLowerCase();
        var out = text;
        if (type.indexOf('html') >= 0) {
          try {
            var doc = new DOMParser().parseFromString(text, 'text/html');
            var bad = doc.querySelectorAll('script,style,noscript');
            for (var i = 0; i < bad.length; i++) bad[i].remove();
            out = (doc.body ? doc.body.textContent : text).replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
          } catch (e) {}
        }
        urlText = out;
        var host = 'site';
        try { host = new URL(url).hostname.replace(/[^a-zA-Z0-9.-]/g, '_'); } catch (e) {}
        urlFileName = host + '_' + Date.now() + '.txt';
        $('urlPreview').textContent = out.slice(0, 6000);
        $('urlSave').disabled = !out;
        setUrlStatus('已获取 ' + out.length + ' 个字符，可下载为 TXT。' +
          (out.length > 6000 ? '（预览仅显示前 6000 字）' : ''), 'good');
      });
    }).catch(function (err) {
      clearTimeout(timer);
      var m = String((err && err.message) || err);
      if (m.indexOf('abort') >= 0) setUrlStatus('请求超时（20 秒），目标站没有响应。', 'bad');
      else setUrlStatus('请求失败：' + m + '。常见原因是目标站未允许跨域（CORS），浏览器拒绝读取返回内容。这属于浏览器安全限制。', 'bad');
      $('urlSave').disabled = true;
    }).then(function () { btn.disabled = false; });
  };
  $('urlSave').onclick = function () {
    if (!urlText) return;
    var blob = new Blob([urlText], { type: 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = urlFileName;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  $('featUrl').onclick = function () { setUrlStatus('', ''); show('screen-url'); };

  /* ---------- 政策 ---------- */
  function renderPolicy() {
    var D = window.POLICY_DOCS;
    var meta = $('policyMeta'), list = $('policyList'), doc = $('policyDoc');
    if (!meta) return;
    doc.classList.add('hidden'); list.classList.remove('hidden');
    meta.classList.remove('hidden');
    if (!D || !D.docs) { meta.textContent = '政策内容未加载。'; list.innerHTML = ''; return; }
    meta.textContent = '版本 ' + D.version + ' · 最近更新 ' + D.updated + ' · 共 ' + D.docs.length + ' 份';
    list.innerHTML = '';
    D.docs.forEach(function (d) {
      var b = document.createElement('button');
      b.className = 'policy-card';
      b.innerHTML = '<b>' + escapeHtml(d.title) + '</b><small>' +
        escapeHtml((d.version || '') + (d.updated ? ' · ' + d.updated : '')) + '</small>';
      b.onclick = function () { openPolicy(d); };
      list.appendChild(b);
    });
  }
  function renderPolicyDoc(d, markdown) {
    var D = window.POLICY_DOCS || {};
    var html = '<div class="policy-doc-meta">版本 ' + escapeHtml(d.version || D.version || '') +
      ' · 最近更新 ' + escapeHtml(d.updated || D.updated || '') + '</div>';
    if (d.draft) html += '<div class="policy-draft">本文件为占位版本，正式条款将在后续更新中替换。</div>';
    html += '<div class="policy-markdown">' + window.renderMarkdown(markdown || '') + '</div>';
    $('policyDocBody').innerHTML = html;
  }
  function openPolicy(d) {
    var D = window.POLICY_DOCS || { version: '', updated: '' };
    $('policyList').classList.add('hidden');
    $('policyMeta').classList.add('hidden');
    $('policyDoc').classList.remove('hidden');
    $('policyDocTitle').textContent = d.title;
    renderPolicyDoc(d, d.md);
    beep(700, .04);
    if (d.file && window.fetch && location.protocol !== 'file:') {
      var want = d.title;
      fetch(d.file, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.text() : null; }).then(function (txt) {
        if (!txt || txt.length < 100) return;
        if ($('policyDocTitle').textContent !== want) return;
        renderPolicyDoc(d, txt);
      }).catch(function () {});
    }
  }
  $('featPolicy').onclick = function () { renderPolicy(); show('screen-policy'); };
  $('btnPolicyBack').onclick = function () {
    $('policyDoc').classList.add('hidden');
    $('policyList').classList.remove('hidden');
    $('policyMeta').classList.remove('hidden');
  };
  $('featAbout').onclick = function () { show('screen-about'); };
  $('featIQ2').onclick = function () { show('screen-iq'); };
  $('iqStartBtn').onclick = iqStart;
})();
