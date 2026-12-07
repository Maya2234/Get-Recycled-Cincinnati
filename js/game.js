/* Get Recycled · game logic + page wiring */
(() => {
  const $ = (s) => document.querySelector(s);
  const ROUNDS = 10;

  /* ---------- static art ---------- */
  buildTitle($('#titleArt'), ['GET', 'RECYCLED']);
  document.body.style.setProperty('--world', `url(${buildWorldTile()})`);
  buildSkyline($('#skyline'));
  document.querySelectorAll('canvas[data-sprite]').forEach((cv) => drawSprite(cv.dataset.sprite, 4, cv));

  /* ---------- sound (tiny square-wave blips) ---------- */
  let soundOn = localStorage.getItem('gr-sound') !== 'off';
  let actx = null;
  function blip(notes) {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      let t = actx.currentTime;
      notes.forEach(([freq, dur]) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = 'square';
        o.frequency.value = freq;
        g.gain.setValueAtTime(0.06, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(actx.destination);
        o.start(t); o.stop(t + dur);
        t += dur * 0.9;
      });
    } catch (e) { /* audio unavailable */ }
  }
  const SFX = {
    right: () => blip([[660, 0.08], [880, 0.08], [1320, 0.14]]),
    wrong: () => blip([[220, 0.12], [165, 0.22]]),
    start: () => blip([[523, 0.07], [659, 0.07], [784, 0.07], [1047, 0.15]]),
    pick: () => blip([[440, 0.05], [587, 0.06]]),
    whoosh: () => blip([[880, 0.04], [660, 0.04], [440, 0.06]]),
    end: () => blip([[784, 0.1], [988, 0.1], [1175, 0.1], [1568, 0.3]]),
  };
  const soundBtn = $('#soundToggle');
  function paintSound() {
    soundBtn.setAttribute('aria-pressed', String(soundOn));
    soundBtn.querySelector('.sound-label').textContent = soundOn ? 'Sound on' : 'Sound off';
  }
  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    localStorage.setItem('gr-sound', soundOn ? 'on' : 'off');
    paintSound();
  });
  paintSound();

  /* ---------- facts card ---------- */
  const FACTS = [
    ['soda_can', 'A recycled aluminum can can be back on the shelf as a new can in about 60 days.'],
    ['batteries', 'Batteries aren\'t allowed in Cincinnati\'s recycling OR trash. They start fires. Take them to the Hub.'],
    ['plastic_bag', 'Plastic bags wrap around sorting machines and shut lines down. Never bag your recycling.'],
    ['cardboard', 'Cincinnati asks you to break boxes down to 3 ft × 3 ft so they fit and sort.'],
    ['water_bottle', 'Put plastic caps back ON bottles. Loose caps are too small to sort.'],
    ['glass_jar', 'Rumpke takes glass of every color, and runs its own glass recycling plant.'],
    ['leaf', 'Cincinnati diverted 19,724 tons from the landfill in 2024. That\'s about 21% of its waste.'],
    ['eyeglasses', 'The Hub gives old eyeglasses, shoes and jeans to local nonprofits for free.'],
    ['clamshell', 'Berry clamshells aren\'t accepted curbside in Cincinnati yet. When in doubt, leave it out!'],
    ['laptop', 'The Hub\'s Tinker Team repairs some electronics so they get a second life.'],
  ];
  let factIdx = Math.floor(Math.random() * FACTS.length);
  function showFact() {
    const [sprite, text] = FACTS[factIdx];
    drawSprite(sprite, 4, $('#factIcon'));
    $('#factText').textContent = text;
  }
  $('#nextFact').addEventListener('click', () => { factIdx = (factIdx + 1) % FACTS.length; showFact(); });
  showFact();

  /* ---------- game state ---------- */
  let deck = [], round = 0, score = 0, streak = 0, answered = false, results = [];
  let mode = localStorage.getItem('gr-mode') || 'medium';
  let timerId = null, timeLeft = 0;
  const modeInputs = document.querySelectorAll('input[name="mode"]');
  modeInputs.forEach((r) => {
    r.checked = r.value === mode;
    r.addEventListener('change', () => { mode = r.value; localStorage.setItem('gr-mode', mode); paintBest(); });
  });
  const screens = { start: $('#screenStart'), play: $('#screenPlay'), end: $('#screenEnd') };
  function show(name) {
    Object.entries(screens).forEach(([k, el]) => el.classList.toggle('hidden', k !== name));
  }

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* Balanced deck for the chosen mode: 3 of each destination + 1 wildcard.
     Prefers the mode's signature level and avoids last game's items. */
  function buildDeck() {
    const m = MODES[mode];
    const recent = JSON.parse(localStorage.getItem('gr-recent') || '[]');
    const inMode = ITEMS.filter((i) => m.levels.includes(i.level));
    const rank = (i) => (recent.includes(i.id) ? 2 : 0) + (i.level === m.prefer ? 0 : 1);
    const pick = (dest, n) => shuffle(inMode.filter((i) => i.answer === dest))
      .sort((a, b) => rank(a) - rank(b)).slice(0, n);
    const chosen = [...pick('curb', 3), ...pick('hub', 3), ...pick('trash', 3)];
    const rest = shuffle(inMode.filter((i) => !chosen.includes(i))).sort((a, b) => rank(a) - rank(b));
    chosen.push(rest[0]);
    localStorage.setItem('gr-recent', JSON.stringify(chosen.map((i) => i.id)));
    return shuffle(chosen);
  }

  /* ---------- hard-mode timer ---------- */
  function stopTimer() { clearInterval(timerId); timerId = null; }
  function startTimer() {
    stopTimer();
    const total = MODES[mode].timer;
    const wrap = $('#timer'), bar = $('#timerBar');
    wrap.classList.toggle('hidden', !total);
    if (!total) return;
    timeLeft = total * 10;
    const paint = () => {
      const pct = (timeLeft / (total * 10)) * 100;
      bar.style.width = pct + '%';
      wrap.classList.toggle('low', pct <= 33);
    };
    paint();
    timerId = setInterval(() => {
      timeLeft--;
      paint();
      if (timeLeft <= 0) { stopTimer(); choose(null); }
    }, 100);
  }

  function renderPips() {
    const pips = $('#pips');
    pips.innerHTML = '';
    for (let i = 0; i < ROUNDS; i++) {
      const s = document.createElement('span');
      const r = results[i];
      s.className = 'pip' + (r === undefined ? (i === round ? ' now' : '') : r.correct ? ' ok' : ' bad');
      pips.appendChild(s);
    }
    pips.setAttribute('aria-label', `Question ${Math.min(round + 1, ROUNDS)} of ${ROUNDS}, ${score} correct`);
  }

  function renderHud() {
    $('#hudRound').textContent = `${MODES[mode].label} · ${Math.min(round + 1, ROUNDS)}/${ROUNDS}`;
    $('#hudScore').textContent = `★ ${score}` + (streak >= 3 ? `  🔥${streak}` : '');
    renderPips();
  }

  function startGame() {
    deck = buildDeck();
    round = 0; score = 0; streak = 0; results = [];
    show('play');
    SFX.start();
    nextItem();
  }

  function nextItem() {
    answered = false;
    const item = deck[round];
    const cv = $('#itemCanvas');
    drawSprite(item.id, 8, cv);
    cv.classList.remove('drop'); void cv.offsetWidth; cv.classList.add('drop');
    cv.classList.remove('flying', 'gone', 'dragging', 'returning');
    cv.style.transform = '';
    offset = { x: 0, y: 0 };
    $('#itemName').textContent = item.name;
    $('#feedback').classList.add('hidden');
    $('#hintBtn').classList.toggle('hidden', !MODES[mode].hints);
    $('#hintBtn').disabled = false;
    $('#hintText').classList.add('hidden');
    startTimer();
    document.querySelectorAll('.bin').forEach((b) => {
      b.disabled = false;
      b.classList.remove('correct', 'wrong', 'dim');
    });
    renderHud();
  }

  function choose(dest) {
    if (answered) return;
    answered = true;
    stopTimer();
    $('#hintBtn').classList.add('hidden');
    const item = deck[round];
    const correct = dest === item.answer;
    results[round] = { item, dest, correct };
    if (correct) { score++; streak++; SFX.right(); } else { streak = 0; SFX.wrong(); }

    document.querySelectorAll('.bin').forEach((b) => {
      b.disabled = true;
      if (b.dataset.dest === item.answer) b.classList.add('correct');
      else if (b.dataset.dest === dest) b.classList.add('wrong');
      else b.classList.add('dim');
    });

    const head = $('#fbHead');
    head.className = 'fb-head ' + (correct ? 'ok' : 'bad');
    head.textContent = correct
      ? pickOne(['Nice sort!', 'Correct!', 'Nailed it!', 'Bin-go!', 'Sorted!'])
      : dest === null
        ? `Time's up! This one goes to ${DESTINATIONS[item.answer].long}.`
        : `Not quite. This one goes to ${DESTINATIONS[item.answer].long}.`;
    $('#fbWhy').textContent = item.why;
    $('#fbTip').textContent = '💡 ' + item.tip;
    $('#feedback').classList.remove('hidden');
    $('#nextBtn').textContent = round === ROUNDS - 1 ? 'See my grade ▶' : 'Next ▶';
    $('#nextBtn').focus({ preventScroll: true });
    renderHud();
  }

  function pickOne(a) { return a[Math.floor(Math.random() * a.length)]; }

  function advance() {
    if (!answered) return;
    round++;
    if (round >= ROUNDS) endGame();
    else nextItem();
  }

  function endGame() {
    const g = GRADES.find((x) => score >= x.min);
    $('#gradeLetter').textContent = g.grade;
    $('#gradeLetter').dataset.grade = g.grade[0];
    $('#gradeTitle').textContent = g.title;
    $('#gradeScore').textContent = `${score} / ${ROUNDS} sorted correctly`;
    $('#gradeMsg').textContent = g.msg;

    const missed = results.filter((r) => !r.correct);
    const review = $('#review');
    review.innerHTML = '';
    if (missed.length) {
      const h = document.createElement('h3');
      h.textContent = 'Items to review';
      review.appendChild(h);
      const ul = document.createElement('ul');
      missed.forEach(({ item, dest }) => {
        const li = document.createElement('li');
        const cv = drawSprite(item.id, 3);
        cv.setAttribute('aria-hidden', 'true');
        li.appendChild(cv);
        const t = document.createElement('div');
        t.innerHTML = `<b></b><span class="rv-ans"></span><span class="rv-why"></span>`;
        t.querySelector('b').textContent = item.name;
        t.querySelector('.rv-ans').textContent = dest
          ? `You said ${DESTINATIONS[dest].label} → goes to ${DESTINATIONS[item.answer].label}`
          : `Ran out of time → goes to ${DESTINATIONS[item.answer].label}`;
        t.querySelector('.rv-why').textContent = item.why;
        li.appendChild(t);
        ul.appendChild(li);
      });
      review.appendChild(ul);
    }

    const best = Number(localStorage.getItem('gr-best-' + mode) || 0);
    if (score > best) localStorage.setItem('gr-best-' + mode, String(score));
    paintBest();
    $('#gradeScore').textContent += ` · ${MODES[mode].label} mode`;
    // nudge strong players up a level
    const next = mode === 'easy' ? 'medium' : mode === 'medium' ? 'hard' : null;
    const up = $('#levelUpBtn');
    up.classList.toggle('hidden', !(next && score >= 8));
    if (next) { up.textContent = `Try ${MODES[next].label} mode ▲`; up.dataset.next = next; }
    buildShare(g);
    show('end');
    SFX.end();
    if (score >= 9) confetti();
    renderHud();
    $('#hudRound').textContent = 'Complete!';
  }

  /* ---------- share score ---------- */
  function buildShare(g) {
    const squares = results.map((r) => (r.correct ? '🟩' : '🟥')).join('');
    const url = location.href.split('#')[0];
    const text =
      `♻️ I got ${/^[AF]/.test(g.grade) ? 'an' : 'a'} ${g.grade} on Get Recycled: Cincinnati! (${MODES[mode].label} mode, ${score}/10)\n` +
      `${squares}\n` +
      `I'm officially a "${g.title}". Think you can sort better than me? 🗑️\n` +
      url;
    $('#shareText').value = text;
    $('#shareStatus').textContent = '';
    $('#nativeShareBtn').classList.toggle('hidden', !navigator.share);
    updateSms();
  }
  function updateSms() {
    $('#smsBtn').href = 'sms:?&body=' + encodeURIComponent($('#shareText').value);
  }
  $('#shareText').addEventListener('input', updateSms);
  $('#copyBtn').addEventListener('click', async () => {
    const t = $('#shareText');
    try { await navigator.clipboard.writeText(t.value); }
    catch (e) { t.select(); document.execCommand('copy'); }
    $('#shareStatus').textContent = 'Copied! Paste it into a text, chat or post.';
  });
  $('#nativeShareBtn').addEventListener('click', async () => {
    try { await navigator.share({ title: 'Get Recycled: Cincinnati', text: $('#shareText').value }); }
    catch (e) { /* user cancelled */ }
  });

  function paintBest() {
    const best = localStorage.getItem('gr-best-' + mode);
    $('#bestLine').textContent = best ? `Your best on ${MODES[mode].label}: ${best}/10` : '';
  }
  paintBest();

  /* ---------- pixel leaf confetti ---------- */
  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const host = $('#game');
    const sprites = ['leaf', 'soda_can', 'water_bottle', 'leaf'];
    for (let i = 0; i < 24; i++) {
      const c = drawSprite(sprites[i % sprites.length], 2);
      c.className = 'confetti';
      c.style.left = `${Math.random() * 100}%`;
      c.style.animationDelay = `${Math.random() * 0.6}s`;
      c.style.setProperty('--spin', `${(Math.random() * 720 - 360) | 0}deg`);
      host.appendChild(c);
      setTimeout(() => c.remove(), 2600);
    }
  }

  /* ---------- input: clicks, keys, drag ---------- */
  $('#startBtn').addEventListener('click', startGame);
  $('#againBtn').addEventListener('click', startGame);
  $('#menuBtn').addEventListener('click', () => { stopTimer(); show('start'); renderHud(); $('#hudRound').textContent = 'Ready?'; });
  $('#levelUpBtn').addEventListener('click', (e) => {
    mode = e.currentTarget.dataset.next;
    localStorage.setItem('gr-mode', mode);
    modeInputs.forEach((r) => { r.checked = r.value === mode; });
    startGame();
  });
  $('#hintBtn').addEventListener('click', () => {
    const item = deck[round];
    $('#hintText').textContent = HINTS[item.answer];
    $('#hintText').classList.remove('hidden');
    $('#hintBtn').disabled = true;
  });
  $('#nextBtn').addEventListener('click', advance);
  /* ---------- drag-and-drop into bins (mouse + touch) ---------- */
  const sprite = $('#itemCanvas');
  const bins = [...document.querySelectorAll('.bin')];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let drag = null, flying = false, offset = { x: 0, y: 0 };

  function setOffset(x, y, extra = '') {
    offset = { x, y };
    sprite.style.transform = `translate(${x}px, ${y}px) ${extra}`;
  }

  /* Fly the item into a bin, then score it. Used by drag, click and keys. */
  function flyInto(bin) {
    if (answered || flying || !bin) return;
    const dest = bin.dataset.dest;
    if (reduceMotion.matches) { choose(dest); return; }
    flying = true;
    stopTimer();
    const s = sprite.getBoundingClientRect();
    const t = bin.querySelector('canvas').getBoundingClientRect();
    const dx = t.left + t.width / 2 - (s.left + s.width / 2);
    const dy = t.top + t.height * 0.35 - (s.top + s.height / 2);
    bins.forEach((b) => b.classList.toggle('lid-open', b === bin));
    sprite.classList.add('flying');
    sprite.classList.remove('dragging');
    setOffset(offset.x + dx, offset.y + dy, 'scale(.22) rotate(25deg)');
    SFX.whoosh();
    setTimeout(() => {
      sprite.classList.add('gone');
      bin.classList.remove('lid-open');
      bin.classList.add('gulp');
      setTimeout(() => bin.classList.remove('gulp'), 400);
      flying = false;
      choose(dest);
    }, 340);
  }

  bins.forEach((b) => b.addEventListener('click', () => flyInto(b)));

  document.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('summary, a, input, textarea')) return;
    if (screens.play.classList.contains('hidden')) return;
    const map = { '1': 'curb', '2': 'hub', '3': 'trash' };
    if (map[e.key] && !answered) {
      e.preventDefault();
      flyInto(bins.find((b) => b.dataset.dest === map[e.key]));
    }
  });

  sprite.addEventListener('pointerdown', (e) => {
    if (answered || flying) return;
    e.preventDefault();
    drag = { x: e.clientX, y: e.clientY };
    sprite.setPointerCapture(e.pointerId);
    sprite.classList.add('dragging');
    $('#screenPlay').classList.add('is-dragging');
    SFX.pick();
  });
  sprite.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    const tilt = Math.max(-18, Math.min(18, dx / 12));
    setOffset(dx, dy, `scale(.85) rotate(${tilt}deg)`);
    const over = binAt(e.clientX, e.clientY);
    bins.forEach((b) => b.classList.toggle('lid-open', b === over));
  });
  const endDrag = (e) => {
    if (!drag) return;
    drag = null;
    $('#screenPlay').classList.remove('is-dragging');
    const over = binAt(e.clientX, e.clientY);
    if (over && !answered) { flyInto(over); return; }
    // missed every bin: spring back to the pedestal
    bins.forEach((b) => b.classList.remove('lid-open'));
    sprite.classList.remove('dragging');
    sprite.classList.add('returning');
    setOffset(0, 0);
    setTimeout(() => sprite.classList.remove('returning'), 300);
  };
  sprite.addEventListener('pointerup', endDrag);
  sprite.addEventListener('pointercancel', endDrag);
  function binAt(x, y) {
    return bins.find((b) => {
      const r = b.getBoundingClientRect();
      const pad = 18; // a little forgiveness around each bin
      return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
    });
  }

  // "Play" button in hero: scroll to the game and focus it
  document.querySelector('.btn-start').addEventListener('click', (e) => {
    e.preventDefault();
    $('#game').scrollIntoView({ behavior: 'smooth', block: 'center' });
    $('#game').focus({ preventScroll: true });
  });

  renderHud();
  $('#hudRound').textContent = 'Ready?';
})();
