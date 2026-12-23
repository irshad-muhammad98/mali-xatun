// ڕێگری لە کوژانەوەی شاشە لە کاتی لێناندا (Screen Wake Lock).

let lock = null;
let wanted = false;
let report = () => {};

export const canStayAwake = 'wakeLock' in navigator;

async function acquire() {
  if (!wanted || !canStayAwake || document.visibilityState !== 'visible') return;
  try {
    const got = await navigator.wakeLock.request('screen');
    if (!wanted) return void got.release();
    lock = got;
    report(true);
    got.addEventListener('release', () => {
      if (lock !== got) return;
      lock = null;
      if (wanted) report(false);
    });
  } catch {
    report(false); // بۆ نموونە کاتێک پاتری زۆر کەمە
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && wanted && !lock) acquire();
});

/** onchange(true) واتە شاشە ناکوژێتەوە. */
export function stayAwake(onchange) {
  wanted = true;
  report = onchange;
  report(Boolean(lock));
  if (!lock) acquire();
}

export function allowSleep() {
  wanted = false;
  report = () => {};
  lock?.release();
  lock = null;
}
