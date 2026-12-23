// گەڕان لە نێوان لاپەڕەکاندا بە hash (بۆ نموونە ‎#recipe-abc) تا دوگمەی گەڕانەوەی مۆبایل کار بکات.

export const HOME = 'recipes';
const ROOTS = ['recipes', 'plan', 'shop', 'home', 'family'];

const trail = [];
let replacing = false;
let render = () => {};

export function parseHash() {
  const [view, id = ''] = location.hash.replace(/^#/, '').split('-');
  return { view: view || HOME, id };
}
const hashOf = (view, id) => `#${view}${id ? `-${id}` : ''}`;

export function go(view, id) {
  const hash = hashOf(view, id);
  if (hash === location.hash) return render();
  location.hash = hash;
}

export function replaceWith(view, id) {
  const hash = hashOf(view, id);
  if (hash === location.hash) return render();
  replacing = true;
  location.replace(hash);
}

/** گەڕانەوە بۆ لاپەڕەی پێشوو؛ ئەگەر نەبوو بۆ fallback. */
export function back(fallback = HOME) {
  if (trail.length > 1) history.back();
  else replaceWith(fallback);
}

/** کلیک لەسەر تابەکانی خوارەوە: مێژووی گەڕانەوە پڕ نەبێت لە تاب. */
export function openTab(view) {
  const here = parseHash().view;
  if (here === view) return window.scrollTo({ top: 0, behavior: 'smooth' });
  if (view !== HOME && here !== HOME && ROOTS.includes(here)) return replaceWith(view);
  if (view === HOME && trail.at(-2) === `#${HOME}`) return history.back();
  go(view);
}

const positions = new Map();
export function startRouter(show) {
  render = () => show(parseHash(), { fresh: false });
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const arrive = () => {
    const hash = location.hash || `#${HOME}`;
    let returning = false;
    if (replacing) trail.pop();
    else if (trail.at(-2) === hash) {
      trail.pop();
      trail.pop();
      returning = true;
    }
    replacing = false;
    trail.push(hash);
    show(parseHash(), { fresh: true });
    window.scrollTo(0, returning ? positions.get(hash) ?? 0 : 0);
  };
  addEventListener('scroll', () => positions.set(trail.at(-1), window.scrollY), { passive: true });
  addEventListener('hashchange', arrive);
  arrive();
}

/** هەمان لاپەڕە دووبارە دەکێشێتەوە بێ ئەوەی شوێنی سکڕۆڵ بگۆڕێت. */
export function refresh() {
  const y = window.scrollY;
  render();
  window.scrollTo(0, y);
}
