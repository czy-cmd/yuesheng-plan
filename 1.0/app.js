/* 跃升计划 · 超级挑战 —— 交互逻辑 */
(function () {
  'use strict';
  var BANK = window.QUESTION_BANK;
  var $ = function (id) { return document.getElementById(id); };
  var DIF = BANK.meta.difficulties;
  var KIND = BANK.meta.kinds;
  var KIND_COLOR = { calc: '#4a8fe7', apply: '#8a74d8', lang: '#e0a23c', eng: '#37b58a', common: '#e27292' };
  var SOLO_TOTAL = 20, BATTLE_ROUNDS = 5;
  var DEFAULT = {
    diff: 2,
    subjects: { '数学': true, '语文': true, '英语': true, '常识': true },
    typeFx: true, anim: true, sound: false, speed: 26
  };

  function loadSettings() {
    try {
      var s = JSON.parse(localStorage.getItem('ysjh_settings') || 'null');
      if (!s) return JSON.parse(JSON.stringify(DEFAULT));
      var out = JSON.parse(JSON.stringify(DEFAULT));
      for (var k in out) if (s[k] !== undefined) out[k] = s[k];
      return out;
    } catch (e) { return JSON.parse(JSON.stringify(DEFAULT)); }
  }
  var S = loadSettings();
  function saveSettings() { try { localStorage.setItem('ysjh_settings', JSON.stringify(S)); } catch (e) {} }

  var G = {
    mode: 'solo', players: [], turn: 0, round: 1, count: 0,
    score: 0, streak: 0, bestStreak: 0, correct: 0,
    current: null, used: {}, locked: true, timeLimit: 30, timeLeft: 0, timer: null,
    hidden: {}, fx: {}, battle: false
  };

  /* ---------- 通用 ---------- */
  function show(id) {
    var all = document.querySelectorAll('.screen');
    for (var i = 0; i < all.length; i++) all[i].classList.toggle('active', all[i].id === id);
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
  function isCorrect(q, val) {
    if (q.t === 'choice') return Number(val) === q.a;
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
    $('app').classList.remove('hidden');
    $('intro').classList.add('off');
    setTimeout(function () { $('intro').classList.add('hidden'); show('screen-menu'); }, 620);
  }
  $('intro').addEventListener('click', enterApp);
  setTimeout(enterApp, 3600);

  /* ---------- 设置 ---------- */
  function renderSettings() {
    var seg = $('difficultySeg'); seg.innerHTML = '';
    DIF.forEach(function (name, i) {
      var b = document.createElement('button');
      b.textContent = name; b.className = S.diff === i ? 'on' : '';
      b.onclick = function () { S.diff = i; saveSettings(); renderSettings(); beep(760, .05); };
      seg.appendChild(b);
    });
    $('difficultyHint').textContent = '当前：' + DIF[S.diff] + ' · 基础分 ' + BANK.meta.basePoints[S.diff] +
      ' 分起，题目实际分值随机浮动；难度决定题目背景色。';

    var subj = $('subjectToggles'); subj.innerHTML = '';
    Object.keys(S.subjects).forEach(function (name) {
      var b = document.createElement('button');
      b.textContent = name; b.className = S.subjects[name] ? 'on' : '';
      b.onclick = function () {
        var enabled = Object.keys(S.subjects).filter(function (k) { return S.subjects[k]; });
        if (S.subjects[name] && enabled.length === 1) { toast('至少保留一个科目'); return; }
        S.subjects[name] = !S.subjects[name]; saveSettings(); renderSettings();
      };
      subj.appendChild(b);
    });
    [['swType', 'typeFx'], ['swAnim', 'anim'], ['swSound', 'sound']].forEach(function (p) {
      var el = $(p[0]); el.classList.toggle('on', !!S[p[1]]);
      el.onclick = function () { S[p[1]] = !S[p[1]]; saveSettings(); renderSettings(); applyAnim(); };
    });
    $('rgSpeed').value = S.speed;
    $('lbSpeed').textContent = S.speed + 'ms';
    $('rgSpeed').oninput = function () {
      S.speed = Number(this.value); $('lbSpeed').textContent = S.speed + 'ms'; saveSettings();
    };
  }
  function applyAnim() { document.body.classList.toggle('no-anim', !S.anim); }
  $('btnSettings').onclick = function () { renderSettings(); show('screen-settings'); };
  document.querySelectorAll('[data-close]').forEach(function (b) {
    b.onclick = function () { clearType(); stopTimer(); show(b.getAttribute('data-close')); };
  });
  $('btnHome').onclick = function () {
    clearType(); stopTimer(); $('shopMask').classList.add('hidden');
    G.battle = false; show('screen-menu');
  };
  applyAnim(); renderSettings();

  /* ---------- 对战设置 ---------- */
  var setup = { count: 2, limit: 30 };
  function renderBattleSetup() {
    var seg = $('playerCountSeg'); seg.innerHTML = '';
    [2, 3, 4].forEach(function (n) {
      var b = document.createElement('button'); b.textContent = n + ' 人';
      b.className = setup.count === n ? 'on' : '';
      b.onclick = function () { setup.count = n; renderBattleSetup(); };
      seg.appendChild(b);
    });
    var box = $('playerInputs'); box.innerHTML = '';
    for (var i = 0; i < setup.count; i++) {
      var inp = document.createElement('input');
      inp.value = (box.children[i] && box.children[i].value) || ('玩家' + (i + 1));
      inp.maxLength = 10; inp.placeholder = '输入第 ' + (i + 1) + ' 位玩家代号';
      box.appendChild(inp);
    }
    var ts = $('timerSeg'); ts.innerHTML = '';
    [[0, '不限时'], [20, '20 秒'], [30, '30 秒'], [45, '45 秒']].forEach(function (p) {
      var b = document.createElement('button'); b.textContent = p[1];
      b.className = setup.limit === p[0] ? 'on' : '';
      b.onclick = function () { setup.limit = p[0]; renderBattleSetup(); };
      ts.appendChild(b);
    });
  }
  $('btnBattle').onclick = function () { renderBattleSetup(); show('screen-battle-setup'); };
  $('btnBattleStart').onclick = function () {
    var names = [];
    var inputs = $('playerInputs').querySelectorAll('input');
    for (var i = 0; i < inputs.length; i++) {
      var n = inputs[i].value.trim();
      if (!n) { toast('请填写所有玩家代号'); return; }
      names.push(n);
    }
    if (new Set(names).size !== names.length) { toast('玩家代号不能重复'); return; }
    startBattle(names);
  };

  /* ---------- 题库抽取 ---------- */
  var poolCache = {};
  function pool() {
    var key = S.diff + '|' + Object.keys(S.subjects).filter(function (k) { return S.subjects[k]; }).join(',');
    if (!poolCache[key]) {
      poolCache[key] = BANK.questions.filter(function (q) { return q.d === S.diff && S.subjects[q.s]; });
    }
    return poolCache[key];
  }
  function pickQuestion() {
    var p = pool();
    if (!p.length) { toast('当前筛选没有题目'); return null; }
    var q, tries = 0;
    do { q = p[Math.floor(Math.random() * p.length)]; tries++; }
    while (G.used[q.i] && tries < 30 && p.length > 1);
    G.used[q.i] = 1;
    return q;
  }

  /* ---------- 游戏启动 ---------- */
  function resetCommon() {
    G.used = {}; G.count = 0; G.score = 0; G.streak = 0; G.bestStreak = 0;
    G.correct = 0; G.hidden = {}; G.fx = {}; clearType(); stopTimer();
    $('feedback').classList.add('hidden'); $('feedback').textContent = '';
  }
  function startSolo() {
    resetCommon(); G.mode = 'solo'; G.battle = false; G.players = [];
    $('hudMode').textContent = DIF[S.diff] + ' · 单人';
    $('sideTitle').textContent = '本局数据';
    $('soloStats').classList.remove('hidden'); $('rankList').classList.add('hidden');
    $('turnStrip').classList.add('hidden'); $('btnShop').classList.add('hidden');
    show('screen-game'); nextQuestion();
  }
  function startBattle(names) {
    resetCommon(); G.mode = 'battle'; G.battle = true; G.timeLimit = setup.limit;
    G.players = names.map(function (n) {
      return { name: n, score: 0, shield: false, handcuff: false, bomb: false, double: false, slow: false, comfort: false };
    });
    G.turn = 0; G.round = 1;
    $('hudMode').textContent = '多方对战 · ' + names.length + '人';
    $('sideTitle').textContent = '实时排名';
    $('soloStats').classList.add('hidden'); $('rankList').classList.remove('hidden');
    $('turnStrip').classList.remove('hidden'); $('btnShop').classList.remove('hidden');
    show('screen-game'); nextQuestion();
  }
  $('btnSolo').onclick = startSolo;
  $('btnAgain').onclick = function () { G.battle ? startBattle(G.players.map(function (p) { return p.name; })) : startSolo(); };

  /* ---------- 出题与计时 ---------- */
  function nextQuestion() {
    if (G.mode === 'solo' && G.count >= SOLO_TOTAL) { finishGame(); return; }
    if (G.mode === 'battle' && G.round > BATTLE_ROUNDS) { finishGame(); return; }
    if (G.mode === 'battle') {
      var p = G.players[G.turn];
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
    if (G.battle && G.timeLimit > 0) startTimer(G.players[G.turn].slow ? Math.ceil(G.timeLimit / 2) : G.timeLimit);
  }
  function renderQuestion(q) {
    var card = $('questionCard');
    card.setAttribute('data-diff', q.d);
    card.style.setProperty('--kind-color', KIND_COLOR[q.k]);
    $('tagKind').textContent = KIND[q.k];
    $('tagKind').style.background = KIND_COLOR[q.k];
    $('tagDiff').textContent = DIF[q.d];
    $('tagSubj').textContent = q.s;
    $('tagPts').textContent = '+' + q.p + ' 分';
    $('qText').innerHTML = mathHtml(q.q);
    $('qIndex').textContent = G.battle
      ? ('第 ' + G.round + ' / ' + BATTLE_ROUNDS + ' 轮 · 第 ' + (G.turn + 1) + ' / ' + G.players.length + ' 位')
      : ('第 ' + (G.count + 1) + ' / ' + SOLO_TOTAL + ' 题');

    var opts = $('options'), blank = $('blankWrap');
    opts.innerHTML = ''; blank.classList.toggle('hidden', q.t !== 'blank');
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
    var all = $('options').children;
    for (var j = 0; j < all.length; j++) all[j].classList.toggle('selected', j === i);
    submitAnswer(i);
  }
  function startTimer(sec) {
    stopTimer(); G.timeLeft = sec; updateTimer();
    G.timer = setInterval(function () {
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
    G.locked = true; stopTimer(); G.count++;
    var ok = timeout ? false : isCorrect(q, val);
    var p = G.players[G.turn], gained = 0;

    if (G.battle) {
      if (ok) {
        gained = q.p;
        if (p.double) { gained *= 2; p.double = false; toast(p.name + ' 的双倍卡生效'); }
        if (p.bomb) { gained = 0; p.bomb = false; toast(p.name + ' 被炸弹影响，答对不得分'); }
        p.score += gained;
      } else if (p.comfort) {
        gained = Math.floor(q.p / 2); p.score += gained; p.comfort = false;
      }
    } else {
      if (ok) { G.score += q.p; G.correct++; G.streak++; G.bestStreak = Math.max(G.bestStreak, G.streak); }
      else G.streak = 0;
    }

    // 选项状态
    var all = $('options').children;
    for (var i = 0; i < all.length; i++) {
      if (i === q.a) all[i].classList.add('correct');
      else if (val !== null && i === Number(val)) all[i].classList.add('wrong');
    }

    var head = ok ? '回答正确！' : (timeout ? '时间到！' : '答错了。');
    var ans = '正确答案：' + q.at;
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
    typeText($('feedback'), msg, cls, afterFeedback);
  }
  function skipQuestion() {
    if (G.locked || !G.current) return;
    $('blankInput').value = '';
    submitAnswer(null, true);
  }
  $('btnSubmit').onclick = function () { submitAnswer($('blankInput').value, false); };
  $('btnSkip').onclick = skipQuestion;

  /* ---------- HUD / 排名 / 结算 ---------- */
  function renderHud() {
    $('hudScore').textContent = G.battle ? G.players[G.turn].score : G.score;
    $('hudStreak').textContent = G.battle ? (G.round + '/' + BATTLE_ROUNDS) : G.streak;
    if (G.battle) {
      var sorted = G.players.slice().sort(function (a, b) { return b.score - a.score; });
      $('rankList').innerHTML = sorted.map(function (p, i) {
        return '<div class="rank-row ' + (G.players[G.turn] === p ? 'me' : '') + '">' +
          '<span class="rank-no">' + (i + 1) + '</span><span class="rank-name">' + escapeHtml(p.name) +
          '</span><span class="rank-score">' + p.score + '</span></div>';
      }).join('');
    } else {
      var rate = G.count ? Math.round(G.correct / G.count * 100) : 0;
      $('soloStats').innerHTML =
        row('已答题数', G.count + ' / ' + SOLO_TOTAL) + row('答对', G.correct) +
        row('正确率', rate + '%') + row('当前连对', G.streak) + row('最高连对', G.bestStreak) +
        row('累计得分', G.score);
    }
  }
  function row(k, v) { return '<div class="stat-row"><span>' + k + '</span><b>' + v + '</b></div>'; }
  function advanceTurn() {
    G.turn++;
    if (G.turn >= G.players.length) { G.turn = 0; G.round++; }
    if (G.round > BATTLE_ROUNDS) { finishGame(); return; }
    renderHud(); nextQuestion();
  }
  function afterFeedback() {
    clearTimeout(G.nextTimer);
    G.nextTimer = setTimeout(function () {
      if (G.battle) advanceTurn(); else nextQuestion();
    }, 1500);
  }
  function finishGame() {
    clearType(); stopTimer(); $('shopMask').classList.add('hidden');
    show('screen-result');
    if (G.battle) {
      var sorted = G.players.slice().sort(function (a, b) { return b.score - a.score; });
      $('resultTitle').textContent = '对战结束';
      $('resultScore').textContent = sorted[0].score;
      $('resultSub').textContent = '冠军：' + sorted[0].name;
      $('resultRank').innerHTML = sorted.map(function (p, i) {
        return '<div class="rank-row"><span class="rank-no">' + (i + 1) + '</span>' +
          '<span class="rank-name">' + escapeHtml(p.name) + '</span>' +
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
  var ITEMS = [
    { id: 'cuff', name: '手铐', cost: 8, color: '#6b7c8c', ico: '铐', desc: '下一位玩家跳过下一回合（护盾可挡）。' },
    { id: 'thief', name: '扒手', cost: 7, color: '#a07a4a', ico: '扒', desc: '从当前第一名身上偷走 3 分。' },
    { id: 'lens', name: '透视眼镜', cost: 5, color: '#4a8fe7', ico: '眼', desc: '本题随机移除一个错误选项。' },
    { id: 'hourglass', name: '时间沙漏', cost: 4, color: '#d39a35', ico: '沙', desc: '本题剩余时间 +15 秒。' },
    { id: 'shield', name: '护盾', cost: 6, color: '#37b58a', ico: '盾', desc: '抵挡下一次手铐或炸弹。' },
    { id: 'bomb', name: '炸弹', cost: 9, color: '#d95757', ico: '炸', desc: '下一位玩家答对也不得分。' },
    { id: 'double', name: '双倍卡', cost: 7, color: '#8a74d8', ico: '×2', desc: '自己下一题答对得分翻倍。' },
    { id: 'note', name: '答案纸条', cost: 10, color: '#c47bab', ico: '纸', desc: '直接提示当前题目的正确答案。' },
    { id: 'swap', name: '换题券', cost: 4, color: '#5aa9a0', ico: '换', desc: '立刻更换当前这一道题。' },
    { id: 'plus', name: '加分卡', cost: 6, color: '#2796bb', ico: '+5', desc: '立即获得 5 分。' },
    { id: 'coin', name: '幸运硬币', cost: 3, color: '#d4a72c', ico: '币', desc: '随机获得 1~6 分。' },
    { id: 'comfort', name: '安慰糖', cost: 5, color: '#e28f6d', ico: '糖', desc: '自己下一题答错也得半分。' },
    { id: 'slow', name: '干扰波', cost: 5, color: '#7a86a8', ico: '扰', desc: '下一位玩家答题时间减半。' },
    { id: 'revive', name: '复活币', cost: 12, color: '#c25b7e', ico: '复', desc: '自己下一题答错按半分计算。' }
  ];
  function openShop() {
    if (!G.battle || G.locked || !G.players.length) { toast('只能在自己的对战回合中打开商店'); return; }
    var on = $('shopMask').classList.toggle('hidden');
    if (!on) renderShop();
  }
  $('btnShop').onclick = openShop;
  $('btnCloseShop').onclick = function () { $('shopMask').classList.add('hidden'); };
  $('shopMask').addEventListener('click', function (e) { if (e.target === this) this.classList.add('hidden'); });
  function renderShop() {
    var p = G.players[G.turn];
    $('shopMoney').textContent = p.score;
    $('shopGrid').innerHTML = ITEMS.map(function (it) {
      return '<div class="shop-item"><span class="shop-ico" style="background:' + it.color + '">' + it.ico + '</span>' +
        '<b>' + it.name + ' · ' + it.cost + ' 分</b><p>' + it.desc + '</p>' +
        '<button class="btn small" data-buy="' + it.id + '" ' + (p.score < it.cost ? 'disabled' : '') + '>购买</button></div>';
    }).join('');
    $('shopGrid').querySelectorAll('[data-buy]').forEach(function (b) {
      b.onclick = function () { buy(b.getAttribute('data-buy')); };
    });
  }
  function buy(id) {
    var it = ITEMS.filter(function (x) { return x.id === id; })[0];
    var p = G.players[G.turn];
    if (!it || p.score < it.cost) { toast('分数不够'); return; }
    p.score -= it.cost;
    var next = G.players[(G.turn + 1) % G.players.length];
    var msg = '购买成功：' + it.name;
    switch (id) {
      case 'cuff': if (next.shield) { next.shield = false; msg = next.name + ' 的护盾挡住了手铐'; } else next.handcuff = true; break;
      case 'thief':
        var lead = G.players.slice().sort(function (a, b) { return b.score - a.score; })[0];
        if (lead !== p && lead.score > 0) { lead.score -= 3; p.score += 3; msg = '从 ' + lead.name + ' 偷走 3 分'; }
        else msg = '没有可偷的目标';
        break;
      case 'lens': G.fx.seeThrough = true; if (G.current && G.current.t === 'choice') applyLens(); break;
      case 'hourglass': if (G.battle && G.timeLimit > 0) { G.timeLeft += 15; updateTimer(); } break;
      case 'shield': p.shield = true; break;
      case 'bomb': if (next.shield) { next.shield = false; msg = next.name + ' 的护盾挡住了炸弹'; } else next.bomb = true; break;
      case 'double': p.double = true; break;
      case 'note': msg = '纸条提示：' + G.current.at; toast(msg); break;
      case 'swap':
        var q = pickQuestion(); if (q) { G.current = q; G.hidden = {}; G.locked = false; renderQuestion(q); }
        msg = '已更换题目'; break;
      case 'plus': p.score += 5; break;
      case 'coin': var r = 1 + Math.floor(Math.random() * 6); p.score += r; msg = '幸运硬币：+' + r + ' 分'; break;
      case 'comfort': p.comfort = true; break;
      case 'slow': next.slow = true; break;
      case 'revive': p.revive = true; p.comfort = true; break;
    }
    renderHud(); renderShop(); toast(msg); beep(1020, .06);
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

  /* ---------- 键盘 ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !introDone) { enterApp(); return; }
    var gameOn = $('screen-game').classList.contains('active');
    if (e.key === 'q' || e.key === 'Q') { if (gameOn && G.battle) { e.preventDefault(); openShop(); } return; }
    if (!gameOn) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      if (skipType()) return;
      if (G.locked) { if (G.mode === 'battle') advanceTurnForce(); return; }
      if (G.current && G.current.t === 'blank') submitAnswer($('blankInput').value, false);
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
    if (G.round > BATTLE_ROUNDS) finishGame(); else advanceTurn();
  }
  $('blankInput').addEventListener('keydown', function (e) { e.stopPropagation(); });
  $('blankInput').addEventListener('keyup', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); submitAnswer(this.value, false); }
  });
})();
