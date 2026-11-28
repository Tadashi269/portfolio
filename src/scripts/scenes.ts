import { gsap } from 'gsap';

/*
  Scene stepper.
  The background is fixed; each <section data-scene> is a full-screen "slide".

  Input model:
  - Wheel/trackpad events are grouped into *gestures*. A gesture starts after a
    short pause, a change of direction, or a sudden acceleration (a new flick while
    the old one's inertia is still coming in). Each gesture moves one scene;
    trackpad inertia never counts as a new gesture.
  - Input that arrives mid-transition is queued (one step), never dropped.
  - Holding a mouse wheel spinning keeps stepping; decaying inertia doesn't.
  - Touch: a 45px swipe moves one scene, even before the finger lifts.

  Add a scene = add a <section data-scene id data-title> with [data-reveal] children.
*/

/** Transition timing (seconds) */
const OUT_DURATION = 0.35;
const IN_DELAY = 0.22; // the next scene starts coming in before the old one is gone
const IN_DURATION = 0.6;
const BG_DURATION = 1.1;

/** Gesture detection */
const GESTURE_GAP_MS = 140; // a pause this long starts a new gesture
const TRIGGER_PX = 28; // scroll needed within a gesture before it moves a scene
const SWIPE_PX = 45; // touch distance needed

/** Smallest a scene may be scaled to fit the screen before falling back to plain scrolling */
const MIN_FIT = 0.72;

function debounce(fn: () => void, ms: number) {
  let t: ReturnType<typeof setTimeout>;
  return () => {
    clearTimeout(t);
    t = setTimeout(fn, ms);
  };
}

/** Paints a small noise tile once and uses it as a repeating background (cheap). */
export function paintGrain() {
  const el = document.querySelector<HTMLElement>('[data-stage-grain]');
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

export function initScenes() {
  const scenes = gsap.utils.toArray<HTMLElement>('[data-scene]');
  if (scenes.length === 0) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; // plain stacked layout

  const root = document.documentElement;
  root.classList.add('has-stage');

  // Fit every scene into the screen. Content that is a little too tall (short
  // phones with browser toolbars) is scaled down slightly; only if a scene would
  // need to shrink below MIN_FIT do we fall back to normal scrolling.
  const fitAll = () =>
    scenes.every((s) => {
      const inner = s.firstElementChild as HTMLElement | null;
      if (!inner) return true;
      const cs = getComputedStyle(s);
      const avail = s.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const scale = Math.min(1, avail / inner.offsetHeight); // offsetHeight ignores transforms
      inner.style.transformOrigin = 'left center';
      inner.style.transform = scale < 1 ? `scale(${scale.toFixed(3)})` : '';
      return scale >= MIN_FIT;
    });

  // Only a width change (rotation, desktop window resize) can justify switching
  // modes. Height-only changes, like a phone's address bar showing/hiding while
  // scrolling, must never reload the page.
  let lastWidth = innerWidth;
  const widthChanged = () => {
    const changed = Math.abs(innerWidth - lastWidth) > 40;
    if (changed) lastWidth = innerWidth;
    return changed;
  };

  if (!fitAll()) {
    root.classList.remove('has-stage');
    scenes.forEach((s) => ((s.firstElementChild as HTMLElement | null)?.style.removeProperty('transform')));
    addEventListener('resize', debounce(() => { if (widthChanged()) location.reload(); }, 400));
    return;
  }
  addEventListener('resize', debounce(() => {
    const ok = fitAll();
    if (!ok && widthChanged()) location.reload();
  }, 250));

  const reveals = scenes.map((s) => gsap.utils.toArray<HTMLElement>(s.querySelectorAll('[data-reveal]')));
  const blob = document.querySelector('[data-stage-blob]');
  const ring = document.querySelector('[data-stage-ring]');
  const poly = document.querySelector('[data-stage-poly]');
  const ghost = document.querySelector<HTMLElement>('[data-stage-ghost]');

  const polyAt = (i: number) => ({ scale: 1 + i * 0.025, xPercent: -i * 1.2, yPercent: (i % 2 ? 1 : -1) * 0.8 });
  const blobPath = [
    { xPercent: 0, yPercent: 0, scale: 1 },
    { xPercent: -55, yPercent: 35, scale: 1.15 },
    { xPercent: -95, yPercent: 10, scale: 0.9 },
    { xPercent: -30, yPercent: 60, scale: 1.1 },
    { xPercent: -70, yPercent: 80, scale: 1 },
  ];
  const ringAt = (i: number) => ({ rotate: i * 60, xPercent: i * 8 });
  const pad = (n: number) => String(n).padStart(2, '0');

  // ----- state -----
  let current = 0;
  let active: gsap.core.Timeline | null = null;
  let queued = 0; // pending steps, -2..+2

  const hashIdx = scenes.findIndex((s) => `#${s.id}` === location.hash);
  if (hashIdx > 0) current = hashIdx;

  scenes.forEach((s, i) => gsap.set(s, { autoAlpha: i === current ? 1 : 0 }));
  gsap.set(blob, blobPath[current % blobPath.length]);
  gsap.set(ring, ringAt(current));
  gsap.set(poly, polyAt(current));
  if (ghost) ghost.textContent = pad(current + 1);

  // Opening animation (transform + opacity only: GPU-cheap)
  gsap.from(reveals[current], { y: 36, autoAlpha: 0, duration: 0.9, ease: 'power3.out', stagger: 0.07, delay: 0.1 });

  // ----- side index + counter -----
  const indexNav = document.querySelector<HTMLElement>('[data-scene-index]');
  const buttons = scenes.map((scene, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    const title = scene.dataset.title ?? `Scene ${i + 1}`;
    b.innerHTML = `<span class="t">${pad(i + 1)} · ${title}</span><span class="bar"></span>`;
    b.setAttribute('aria-label', `Go to ${title}`);
    b.addEventListener('click', () => goTo(i, true));
    indexNav?.appendChild(b);
    return b;
  });
  const counter = document.querySelector<HTMLElement>('[data-scene-counter]');

  function updateChrome(i: number) {
    buttons.forEach((b, j) => b.setAttribute('aria-current', String(i === j)));
    scenes.forEach((s, j) => s.toggleAttribute('inert', i !== j));
    if (counter) counter.textContent = `${pad(i + 1)} / ${pad(scenes.length)}`;
    history.replaceState(null, '', i === 0 ? location.pathname + location.search : `#${scenes[i].id}`);
  }
  updateChrome(current);

  // ----- transition -----
  function goTo(next: number, force = false) {
    next = Math.max(0, Math.min(scenes.length - 1, next));
    if (next === current) return;
    if (active) {
      if (!force) return;
      active.progress(1); // jump the running transition to its end
    }
    queued = 0;

    const dir = next > current ? 1 : -1;
    const from = current;
    current = next;
    updateChrome(next);

    const tl = gsap.timeline({
      defaults: { overwrite: 'auto' },
      onComplete: () => {
        active = null;
        if (queued) {
          const q = Math.sign(queued);
          const rest = queued - q;
          const before = current;
          goTo(current + q);
          queued = current === before ? 0 : rest; // stop at the first/last scene
        } else if (wheelStillPushing()) {
          rearm(); // a mouse wheel is still spinning: allow the next step
        }
      },
    });
    active = tl;

    tl.to(reveals[from], {
      y: -32 * dir,
      autoAlpha: 0,
      duration: OUT_DURATION,
      ease: 'power2.in',
      stagger: { each: 0.025, from: dir > 0 ? 'start' : 'end' },
    }, 0);
    tl.set(scenes[from], { autoAlpha: 0 }, OUT_DURATION + 0.1);
    tl.set(scenes[next], { autoAlpha: 1 }, IN_DELAY);
    tl.fromTo(
      reveals[next],
      { y: 48 * dir, autoAlpha: 0 },
      {
        y: 0,
        autoAlpha: 1,
        duration: IN_DURATION,
        ease: 'power3.out',
        stagger: { each: 0.045, from: dir > 0 ? 'start' : 'end' },
        immediateRender: true,
      },
      IN_DELAY,
    );

    // Background drifts alongside; it never blocks input
    gsap.to(poly, { ...polyAt(next), duration: BG_DURATION + 0.3, ease: 'power2.inOut', overwrite: true });
    gsap.to(blob, { ...blobPath[next % blobPath.length], duration: BG_DURATION, ease: 'power2.inOut', overwrite: true });
    gsap.to(ring, { ...ringAt(next), duration: BG_DURATION, ease: 'power2.inOut', overwrite: true });
    if (ghost) {
      gsap.to(ghost, {
        autoAlpha: 0,
        y: -24 * dir,
        duration: 0.25,
        ease: 'power2.in',
        overwrite: true,
        onComplete: () => {
          ghost.textContent = pad(next + 1);
          gsap.fromTo(ghost, { autoAlpha: 0, y: 24 * dir }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power3.out' });
        },
      });
    }
  }

  /** Move one step, or queue it if a transition is running. */
  function request(dir: number) {
    if (active) {
      // Queue up to two steps in the same direction; a reversal replaces the queue
      queued = Math.sign(queued) === dir ? Math.max(-2, Math.min(2, queued + dir)) : dir;
    } else goTo(current + dir);
  }

  // ----- wheel / trackpad gestures -----
  let lastTime = 0;
  let lastAbs = 0;
  let lastDir = 0;
  let peak = 0;
  let gestureStart = 0;
  let armed = true; // this gesture can still trigger a step
  let acc = 0;

  function rearm() {
    armed = true;
    acc = 0;
    peak = lastAbs;
    gestureStart = performance.now();
  }
  const wheelStillPushing = () =>
    performance.now() - lastTime < 120 && lastAbs >= 30 && lastAbs >= peak * 0.8;

  addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey) return; // pinch-zoom on trackpads
      e.preventDefault();
      let d = e.deltaY;
      if (e.deltaMode === 1) d *= 16; // lines → px
      else if (e.deltaMode === 2) d *= innerHeight;
      if (Math.abs(d) < 1) return;

      const now = performance.now();
      const abs = Math.abs(d);
      const dir = Math.sign(d);
      const isNew =
        now - lastTime > GESTURE_GAP_MS ||
        dir !== lastDir ||
        // a fresh flick on top of decaying inertia
        (now - gestureStart > 200 && abs > Math.max(lastAbs * 1.6, 12));

      if (isNew) {
        armed = true;
        acc = 0;
        peak = 0;
        gestureStart = now;
      }
      peak = Math.max(peak, abs);
      lastTime = now;
      lastAbs = abs;
      lastDir = dir;

      if (!armed) return;
      acc += d;
      if (Math.abs(acc) >= TRIGGER_PX) {
        armed = false;
        request(Math.sign(acc));
      }
    },
    { passive: false },
  );

  // ----- touch -----
  let touchY = 0;
  let touchFired = false;
  addEventListener('touchstart', (e) => {
    touchY = e.touches[0].clientY;
    touchFired = false;
  }, { passive: true });
  addEventListener('touchmove', (e) => {
    e.preventDefault(); // no rubber-band / pull-to-refresh
    if (touchFired) return;
    const dy = touchY - e.touches[0].clientY;
    if (Math.abs(dy) >= SWIPE_PX) {
      touchFired = true;
      request(Math.sign(dy));
    }
  }, { passive: false });

  // ----- keyboard -----
  addEventListener('keydown', (e) => {
    const t = e.target;
    if (t instanceof Element && t.closest('input, textarea, select, [contenteditable]')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const map: Record<string, number | 'home' | 'end'> = {
      ArrowDown: 1, PageDown: 1, ' ': 1,
      ArrowUp: -1, PageUp: -1,
      Home: 'home', End: 'end',
    };
    let k = map[e.key];
    if (k === undefined) return;
    e.preventDefault();
    if (e.key === ' ' && e.shiftKey) k = -1;
    if (k === 'home') goTo(0, true);
    else if (k === 'end') goTo(scenes.length - 1, true);
    else if (!(e.repeat && active)) request(k); // held keys don't pile up
  });

  // Same-page hash changes (typed URL, back/forward)
  addEventListener('hashchange', () => {
    const i = scenes.findIndex((s) => `#${s.id}` === location.hash);
    goTo(i < 0 ? 0 : i, true);
  });

  // Header links like /#about
  document.querySelectorAll<HTMLAnchorElement>('[data-jump]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const i = scenes.findIndex((s) => s.id === a.dataset.jump);
      if (i < 0) return;
      e.preventDefault();
      goTo(i, true);
    });
  });
}
