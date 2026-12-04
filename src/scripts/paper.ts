/*
  Long-page helpers for the broadsheet layout:
  - paper grain (a noise tile painted once)
  - the fixed "Nº 02 · About" section indicator
  - gentle fade-up reveals as sections scroll in
*/

/** Paints a small noise tile once and uses it as a repeating background (cheap). */
export function paintGrain() {
  const el = document.querySelector<HTMLElement>('[data-paper-grain]');
  if (!el) return;
  const size = 160;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
    img.data[i + 3] = Math.random() * 255;
  }
  ctx.putImageData(img, 0, 0);
  el.style.backgroundImage = `url(${c.toDataURL()})`;
}

/** Keeps the fixed section indicator in step with the section in view. */
export function trackSections() {
  const out = document.querySelector<HTMLElement>('[data-section-indicator]');
  const sections = [...document.querySelectorAll<HTMLElement>('[data-section]')];
  if (!out || sections.length === 0) return;
  const pad = (n: number) => String(n).padStart(2, '0');
  const set = (i: number) => {
    out.textContent = `Nº ${pad(i + 1)} · ${sections[i].dataset.section}`;
  };
  set(0);
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) set(sections.indexOf(e.target as HTMLElement));
      }
    },
    { rootMargin: '-45% 0px -50% 0px' }, // a thin line just above the middle of the screen
  );
  sections.forEach((s) => io.observe(s));
}

export function initReveals() {
  const els = document.querySelectorAll<HTMLElement>('[data-reveal]');
  if (!('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('js');
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  els.forEach((el) => io.observe(el));
}

/**
 * Fits each [data-fit] line of type to the width of its parent, so display
 * banners run edge to edge whatever the word. Re-fits on resize and once the
 * web fonts have loaded. The inline font-size is the no-JS fallback.
 */
export function fitText() {
  const els = [...document.querySelectorAll<HTMLElement>('[data-fit]')];
  if (els.length === 0) return;
  const fit = () => {
    for (const el of els) {
      const max = Number(el.dataset.fit) || Infinity; // optional cap in px
      el.style.fontSize = '100px';
      const avail = el.parentElement?.clientWidth ?? 0;
      const cs = getComputedStyle(el.parentElement!);
      const inner = avail - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const size = Math.min(max, (100 * inner) / el.scrollWidth) * 0.995;
      el.style.fontSize = `${size}px`;
    }
  };
  fit();
  document.fonts?.ready.then(fit);
  let w = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth !== w) { w = innerWidth; fit(); }
  });
}
