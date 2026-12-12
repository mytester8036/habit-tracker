/* Habit Tracker — vanilla JS. Mockup persisted in localStorage. Motion via GSAP (CDN). */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const STORAGE_KEY = 'habit-tracker-v1';

  const COLORS = ['#10b981', '#f59e0b', '#0ea5e9', '#f43f5e', '#8b5cf6', '#84cc16'];
  const ICON_KEYS = ['water', 'book', 'fit', 'moon', 'code', 'leaf', 'bolt'];
  const ICON_PATH = {
    water: 'M12 3s6 6.2 6 10.5A6 6 0 0 1 6 13.5C6 9.2 12 3 12 3z',
    book:  'M2 4h6a3 3 0 0 1 3 3v13a2.5 2.5 0 0 0-2.5-2.5H2zM22 4h-6a3 3 0 0 0-3 3v13a2.5 2.5 0 0 1 2.5-2.5H22z',
    fit:   'M7 8v8M4 10v4M17 8v8M20 10v4M7 12h10',
    moon:  'M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z',
    code:  'M14.5 8l5 6-5 6M9.5 8l-5 6 5 6',
    leaf:  'M4 20C4 10 12 4 20 4c0 8-6 16-16 16zM4 20c4-4 8-7 12-9',
    bolt:  'M13 2 4 14h7l-1 8 9-12h-7z',
  };
  const FLAME_PATH = 'M12 2s6 6 6 11a6 6 0 0 1-12 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3 1-6 2-10z';
  const CHECK_PATH = 'M20 6 9 17l-5-5';
  const TRASH_PATH = 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6';

  const SVG = (inner, size = 24) =>
    `<svg class="ic" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const gsapOK = typeof window.gsap !== 'undefined';
  const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const MOTION = gsapOK && !reduce;

  // ---------- state ----------
  let habits = load();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const data = JSON.parse(raw);
      if (!Array.isArray(data)) return [];
      return data.filter((h) => h && h.id && typeof h.name === 'string');
    } catch { return []; }
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(habits)); } catch { /* ignore */ }
  }

  // ---------- dates / streaks ----------
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const todayStr = () => ymd(new Date());
  const shiftDays = (days) => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + days);
    return d;
  };
  const isDone = (h, ds) => !!(h.history && h.history[ds]);
  const dateFmt = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

  function currentStreak(h) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    if (!isDone(h, ymd(d))) d.setDate(d.getDate() - 1); // ongoing if today still pending
    let n = 0;
    while (isDone(h, ymd(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  function last7(h) {
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const d = shiftDays(-i);
      const ds = ymd(d);
      out.push({ ds, done: isDone(h, ds), today: i === 0 });
    }
    return out;
  }

  // ---------- dom ----------
  const el = {
    today: $('#today'),
    form: $('#addForm'),
    input: $('#habitInput'),
    addBtn: $('#addBtn'),
    habits: $('#habits'),
    empty: $('#empty'),
    count: $('#progressCount'),
    track: $('#progressTrack'),
    fill: $('#progressFill'),
    msg: $('#progressMsg'),
    card: $('#progressCard'),
  };

  // ---------- render ----------
  function habitRow(h) {
    const done = isDone(h, todayStr());
    const st = currentStreak(h);
    return `
      <li class="habit${done ? ' is-done' : ''}" data-id="${h.id}" style="--c:${h.color}">
        <button class="habit-check" type="button" aria-pressed="${done}" aria-label="Mark ${esc(h.name)} as ${done ? 'not ' : ''}done for today">
          ${SVG(CHECK_PATH, 22)}
        </button>
        <button class="habit-icon" type="button" aria-label="Change icon and color">
          ${SVG(ICON_PATH[h.icon] || ICON_PATH.bolt, 20)}
        </button>
        <div class="habit-info">
          <div class="habit-line">
            <span class="habit-name">${esc(h.name)}</span>
            <span class="streak${st > 0 ? '' : ' hidden'}">${SVG(FLAME_PATH, 14)}<span>${st}</span></span>
          </div>
          <div class="habit-days">${last7(h).map((d) => `<span class="dot${d.done ? ' on' : ''}${d.today ? ' today' : ''}"></span>`).join('')}</div>
        </div>
        <button class="habit-del" type="button" aria-label="Delete ${esc(h.name)}">${SVG(TRASH_PATH, 16)}</button>
      </li>`;
  }

  function refreshRow(id) {
    const h = habits.find((x) => x.id === id);
    const row = el.habits.querySelector(`.habit[data-id="${id}"]`);
    if (!h || !row) return;
    const done = isDone(h, todayStr());
    const st = currentStreak(h);
    row.classList.toggle('is-done', done);
    row.style.setProperty('--c', h.color);
    const check = row.querySelector('.habit-check');
    check.setAttribute('aria-pressed', String(done));
    check.setAttribute('aria-label', `Mark ${h.name} as ${done ? 'not ' : ''}done for today`);
    const streakEl = row.querySelector('.streak');
    if (st > 0) {
      streakEl.classList.remove('hidden');
      streakEl.innerHTML = `${SVG(FLAME_PATH, 14)}<span>${st}</span>`;
    } else {
      streakEl.classList.add('hidden');
    }
    row.querySelector('.habit-days').innerHTML = last7(h)
      .map((d) => `<span class="dot${d.done ? ' on' : ''}${d.today ? ' today' : ''}"></span>`)
      .join('');
  }

  function updateProgress(animate) {
    const total = habits.length;
    const done = habits.filter((h) => isDone(h, todayStr())).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const complete = total > 0 && done === total;

    el.count.textContent = `${done} / ${total}`;
    el.track.setAttribute('aria-valuenow', pct);
    el.card.classList.toggle('is-complete', complete);
    el.msg.textContent = total === 0
      ? 'Add your first habit to start your streak.'
      : complete
        ? 'All done for today — nice work!'
        : `${total - done} to go.`;

    if (animate && MOTION) {
      gsap.to(el.fill, { width: pct + '%', duration: 0.5, ease: 'power3.out' });
    } else {
      el.fill.style.width = pct + '%';
    }
  }

  function render() {
    el.habits.innerHTML = habits.map(habitRow).join('');
    el.empty.hidden = habits.length > 0;
    updateProgress(false);
  }

  // ---------- actions ----------
  function addHabit(name) {
    const h = {
      id: 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: name.trim().slice(0, 60),
      color: COLORS[habits.length % COLORS.length],
      icon: ICON_KEYS[habits.length % ICON_KEYS.length],
      history: {},
    };
    habits.unshift(h);
    save();
    render();
    const row = el.habits.querySelector(`.habit[data-id="${h.id}"]`);
    if (row && MOTION) gsap.from(row, { y: 14, duration: 0.4, ease: 'power3.out' });
    el.input.value = '';
    updateInputState();
  }

  function toggle(id) {
    const h = habits.find((x) => x.id === id);
    if (!h) return;
    const ds = todayStr();
    const now = !isDone(h, ds);
    const totalBefore = habits.length;
    const doneBefore = habits.filter((x) => isDone(x, todayStr())).length;
    const wasAll = totalBefore > 0 && doneBefore === totalBefore;
    h.history = h.history || {};
    if (now) h.history[ds] = true;
    else delete h.history[ds];
    save();

    refreshRow(id);

    const row = el.habits.querySelector(`.habit[data-id="${id}"]`);
    const check = row && row.querySelector('.habit-check');
    const streakEl = row && row.querySelector('.streak');
    if (MOTION) {
      if (check) gsap.fromTo(check, { scale: 0.55 }, { scale: 1, duration: 0.4, ease: 'back.out(2.4)' });
      if (now && streakEl && !streakEl.classList.contains('hidden')) {
        gsap.fromTo(streakEl, { scale: 1.45 }, { scale: 1, duration: 0.45, ease: 'back.out(2)' });
      }
    }

    const total = habits.length;
    const doneNow = habits.filter((x) => isDone(x, todayStr())).length;
    const nowAll = total > 0 && doneNow === total;
    updateProgress(true);
    if (now) fireTinyBurst();
    if (now && nowAll && !wasAll) fireCelebration();
  }

  function deleteHabit(id) {
    const row = el.habits.querySelector(`.habit[data-id="${id}"]`);
    habits = habits.filter((x) => x.id !== id);
    save();
    const finish = () => render();
    if (row && MOTION) {
      gsap.to(row, { x: -26, opacity: 0, duration: 0.25, ease: 'power2.in', onComplete: finish });
    } else {
      finish();
    }
  }

  function cycleStyle(id) {
    const h = habits.find((x) => x.id === id);
    if (!h) return;
    h.color = COLORS[(COLORS.indexOf(h.color) + 1) % COLORS.length];
    h.icon = ICON_KEYS[(ICON_KEYS.indexOf(h.icon) + 1) % ICON_KEYS.length];
    save();
    refreshRow(id);
    const tile = el.habits.querySelector(`.habit[data-id="${id}"] .habit-icon`);
    if (tile && MOTION) {
      gsap.fromTo(tile, { scale: 1.35, rotate: 18 }, { scale: 1, rotate: 0, duration: 0.45, ease: 'back.out(2)' });
    }
  }

  // ---------- confetti (canvas physics via canvas-confetti) ----------
  const CONFETTI_COLORS = ['#10b981', '#f59e0b', '#0ea5e9', '#f43f5e', '#8b5cf6', '#84cc16'];
  const cfReady = typeof window.confetti === 'function';
  function fireTinyBurst() {
    if (!cfReady || reduce) return;
    window.confetti({
      particleCount: 16, spread: 60, startVelocity: 22, ticks: 100,
      origin: { x: 0.5, y: 0.74 }, colors: CONFETTI_COLORS, scalar: 0.9,
    });
  }
  function fireCelebration() {
    if (!cfReady || reduce) return;
    const base = { startVelocity: 36, decay: 0.92, ticks: 200, colors: CONFETTI_COLORS, scalar: 1.1 };
    window.confetti(Object.assign({ particleCount: 120, spread: 95, origin: { x: 0.5, y: 0.6 } }, base));
    window.confetti(Object.assign({ particleCount: 70, spread: 110, startVelocity: 42, origin: { x: 0.18, y: 0.82 } }, base));
    window.confetti(Object.assign({ particleCount: 70, spread: 110, startVelocity: 42, origin: { x: 0.82, y: 0.82 } }, base));
  }

  function updateInputState() {
    el.addBtn.disabled = el.input.value.trim().length === 0;
  }

  // ---------- init ----------
  function init() {
    el.today.textContent = dateFmt.format(new Date());
    render();
    updateInputState();

    el.form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = el.input.value.trim();
      if (v) addHabit(v);
    });
    el.input.addEventListener('input', updateInputState);

    el.habits.addEventListener('click', (e) => {
      const row = e.target.closest('.habit');
      if (!row) return;
      const id = row.dataset.id;
      if (e.target.closest('.habit-check')) toggle(id);
      else if (e.target.closest('.habit-icon')) cycleStyle(id);
      else if (e.target.closest('.habit-del')) deleteHabit(id);
    });

    if (MOTION) {
      gsap.from('.topbar, .progress-card, .add-area', { y: 16, duration: 0.55, stagger: 0.07, ease: 'power3.out', delay: 0.08 });
      gsap.from('.habit', { y: 12, duration: 0.4, stagger: 0.05, ease: 'power3.out', delay: 0.16 });
    }
    // Rows never fade to opacity 0; re-assert visibility on restore/bfcache.
    window.addEventListener('pageshow', () => {
      document.querySelectorAll('.topbar, .progress-card, .add-area, .habit').forEach((n) => { n.style.opacity = '1'; });
      if (MOTION) gsap.from('.habit', { y: 10, duration: 0.35, stagger: 0.04, ease: 'power3.out' });
    });
  }

  init();
})();
