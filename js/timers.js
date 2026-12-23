// کاتژمێری چێشتخانە. کاتی کۆتایی هەڵدەگیرێت، بۆیە بە گۆڕینی لاپەڕە یان داخستنی ئەپەکە لەبیر ناچێت.
import { save, state } from './store.js';
import { btn, h, icon, iconBtn, sheet, stepper } from './ui.js';
import { clockText, uid } from './util.js';

let audio = null;
let pill = null;
let lastBeep = 0;

const left = (t) => (t.end - Date.now()) / 1000;

function wakeAudio() {
  // دەنگ تەنها دوای دەستلێدانی بەکارهێنەر ڕێگەی پێ دەدرێت، بۆیە لە کاتی دەستپێکردندا ئامادەی دەکەین.
  audio ??= 'AudioContext' in window ? new AudioContext() : null;
  audio?.resume().catch(() => {});
}

function beep() {
  navigator.vibrate?.([250, 120, 250]);
  if (audio?.state !== 'running') return;
  [0, 0.22, 0.44].forEach((at, i) => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const t = audio.currentTime + at;
    osc.frequency.value = [784, 988, 1175][i];
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.22);
  });
}

export async function notify(title, body, tag) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.showNotification(title, { body, tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', lang: 'ckb', dir: 'rtl' });
  } catch (error) {
    console.error(error);
  }
}

export function startTimer(label, minutes) {
  wakeAudio();
  state.timers.push({ id: uid(), label, end: Date.now() + minutes * 60e3, rang: false });
  save('timers');
  tick();
}

function stopTimer(timer) {
  state.timers = state.timers.filter((t) => t.id !== timer.id);
  save('timers');
  tick();
}

function openTimers() {
  wakeAudio();
  sheet('کاتژمێرەکان', (close) =>
    h('ul.plain-list', null, state.timers.map((t) =>
      h('li.timer-row', null,
        h('div', null, h('strong', null, t.label), h('span.timer-left', { 'data-timer': t.id }, left(t) > 0 ? clockText(left(t)) : 'کاتەکە تەواو بوو')),
        btn('small', 'plus', '٥ خولەک', () => {
          t.end = Math.max(Date.now(), t.end) + 5 * 60e3;
          t.rang = false;
          save('timers');
          close();
          tick();
        }),
        iconBtn('trash', 'سڕینەوە', () => { stopTimer(t); close(); })))));
}

export function timerSheet(label, suggestions = []) {
  sheet('کاتژمێر', (close) => {
    let minutes = suggestions[0]?.minutes ?? 10;
    const box = h('div');
    const draw = () => box.replaceChildren(stepper('خولەک', minutes, (n) => (minutes = n), { max: 720, unit: 'خولەک' }));
    draw();
    return [
      suggestions.length > 1 && h('div.chips', null, suggestions.map((s) => h('button.chip', { type: 'button', onclick: () => { minutes = s.minutes; draw(); } }, s.label))),
      box,
      btn('primary.wide', 'timer', 'دەستپێکردن', () => { startTimer(label, minutes); close(); }),
      h('p.hint', null, 'با ئەپەکە کراوە بێت، ئەگینا مۆبایلەکە ڕێگە بە دەنگی ئاگادارکردنەوە نادات.'),
    ];
  });
}

function tick() {
  const now = Date.now();
  const ringing = state.timers.filter((t) => t.end <= now);
  for (const t of ringing) {
    if (t.rang) continue;
    t.rang = true;
    save('timers');
    notify('کاتەکە تەواو بوو', t.label, `timer-${t.id}`);
  }
  // دەنگەکە تا ٢ خولەک بەردەوام دەبێت، یان تا دەست لە دوگمەکە دەدرێت.
  if (ringing.some((t) => now - t.end < 120e3) && now - lastBeep > 1500) {
    lastBeep = now;
    beep();
  }
  document.querySelectorAll('[data-timer]').forEach((el) => {
    const t = state.timers.find((x) => x.id === el.dataset.timer);
    el.textContent = t && left(t) > 0 ? clockText(left(t)) : 'کاتەکە تەواو بوو';
  });
  if (!pill) return;
  const next = [...state.timers].sort((a, b) => a.end - b.end)[0];
  pill.hidden = !next;
  if (!next) return;
  const over = next.end <= now;
  pill.classList.toggle('ringing', over);
  pill.querySelector('.pill-label').textContent = next.label;
  pill.querySelector('.pill-time').textContent = over ? 'تەواو بوو، بیوەستێنە' : clockText(left(next));
}

export function mountTimers(parent) {
  pill = h('button.timer-pill', {
    type: 'button', hidden: true,
    onclick: () => {
      const over = state.timers.filter((t) => t.end <= Date.now());
      if (over.length) over.forEach(stopTimer);
      else openTimers();
    },
  }, icon('timer', 20), h('span.pill-label'), h('span.pill-time'));
  parent.append(pill);
  setInterval(tick, 500);
  tick();
}
