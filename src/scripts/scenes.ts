import { gsap } from 'gsap';
import { Observer } from 'gsap/Observer';

gsap.registerPlugin(Observer);

/*
  Scene stepper.
  The background is fixed; each <section data-scene> is a full-screen "slide".
  One scroll gesture (wheel, trackpad swipe, touch swipe, arrow key) moves exactly
  one scene, plays a fixed eased transition, and ignores input until it finishes
  AND the gesture has stopped — so fast or inertial scrolling can never skip scenes.
  Add a scene = add a <section data-scene id data-title> with [data-reveal] children.
*/

/** Timing (seconds) */
const OUT_DURATION = 0.5;
const IN_DURATION = 0.85;
const BG_DURATION = 1.4;
/** Input must be quiet this long (ms) after a transition before the next one is accepted.
 *  This swallows trackpad/Magic Mouse inertia so one flick = one scene. */
const QUIET_MS = 180;

function debounce(fn: () => void, ms: number) {
  let t: ReturnType<typeof setTimeout>;
  return () => {
    clearTimeout(t);
    t = setTimeout(fn, ms);
  };
}

export function initScenes() {
  const scenes = gsap.utils.toArray<HTMLElement>('[data-scene]');
  if (scenes.length === 0) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; // plain stacked layout

  const root = document.documentElement;
  root.classList.add('has-stage');

  // Safety net: if a scene can't fit the viewport, use normal scrolling instead.
  const fits = () =>
    scenes.every((s) => {
      const inner = s.firstElementChild as HTMLElement | null;
      return !inner || inner.offsetHeight <= innerHeight - 110;
    });
  if (!fits()) {
    root.classList.remove('has-stage');
    addEventListener('resize', debounce(() => location.reload(), 400), { once: true });
    return;
  }
  addEventListener('resize', debounce(() => { if (!fits()) location.reload(); }, 400));

  const reveals = scenes.map((s) => gsap.utils.toArray<HTMLElement>(s.querySelectorAll('[data-reveal]')));
  const blob = document.querySelector('[data-stage-blob]');
  const ring = document.querySelector('[data-stage-ring]');
  const poly = document.querySelector('[data-stage-poly]');
  const polyAt = (i: number) => ({ scale: 1 + i * 0.025, xPercent: -i * 1.2, yPercent: (i % 2 ? 1 : -1) * 0.8, rotate: i * 0.6 });
  const ghost = document.querySelector<HTMLElement>('[data-stage-ghost]');

  const blobPath = [
    { xPercent: 0, yPercent: 0, rotate: 0, scale: 1 },
    { xPercent: -55, yPercent: 35, rotate: 40, scale: 1.15 },
    { xPercent: -95, yPercent: 10, rotate: 90, scale: 0.9 },
    { xPercent: -30, yPercent: 60, rotate: 140, scale: 1.1 },
    { xPercent: -70, yPercent: 80, rotate: 200, scale: 1 },
  ];

  // ----- state -----
  let current = 0;
  let animating = false;
  let lastInput = 0;
  const markInput = () => (lastInput = performance.now());
  addEventListener('wheel', markInput, { passive: true });
  addEventListener('touchmove', markInput, { passive: true });

  // Start on the scene in the URL hash, if any
  const hashIdx = scenes.findIndex((s) => `#${s.id}` === location.hash);
  if (hashIdx > 0) current = hashIdx;

  scenes.forEach((s, i) => gsap.set(s, { autoAlpha: i === current ? 1 : 0 }));
  gsap.set(blob, blobPath[current % blobPath.length]);
  gsap.set(ring, { rotate: current * 60, xPercent: current * 8 });
  gsap.set(poly, polyAt(current));

  // Opening animation
  gsap.from(reveals[current], {
    y: 40,
    autoAlpha: 0,
    filter: 'blur(8px)',
    duration: 1.1,
    ease: 'power3.out',
    stagger: 0.08,
    delay: 0.1,
    clearProps: 'filter',
  });

  // ----- side index -----
  const indexNav = document.querySelector<HTMLElement>('[data-scene-index]');
  const buttons = scenes.map((scene, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    const title = scene.dataset.title ?? `Scene ${i + 1}`;
    b.innerHTML = `<span class="t">${String(i + 1).padStart(2, '0')} · ${title}</span><span class="bar"></span>`;
    b.setAttribute('aria-label', `Go to ${title}`);
    b.addEventListener('click', () => goTo(i, true));
    indexNav?.appendChild(b);
    return b;
  });

  const counter = document.querySelector<HTMLElement>('[data-scene-counter]');

  function updateChrome(i: number) {
    buttons.forEach((b, j) => b.setAttribute('aria-current', String(i === j)));
    scenes.forEach((s, j) => s.toggleAttribute('inert', i !== j));
    if (counter) counter.textContent = `${String(i + 1).padStart(2, '0')} / ${String(scenes.length).padStart(2, '0')}`;
    history.replaceState(null, '', i === 0 ? location.pathname : `#${scenes[i].id}`);
  }
  updateChrome(current);
  if (ghost) ghost.textContent = String(current + 1).padStart(2, '0');

  // ----- transition -----
  function goTo(next: number, force = false) {
    if (next < 0 || next >= scenes.length || next === current) return;
    if (animating && !force) return;

    const dir = next > current ? 1 : -1;
    const from = current;
    current = next;
    animating = true;
    updateChrome(next);

    gsap.killTweensOf([...reveals[from], ...reveals[next], scenes[from], scenes[next]]);

    const tl = gsap.timeline({
      onComplete: () => {
        // Unlock only once the scroll gesture that triggered this has died down
        const unlock = () => {
          if (performance.now() - lastInput >= QUIET_MS) animating = false;
          else gsap.delayedCall(0.05, unlock);
        };
        unlock();
      },
    });

    // Out: current content lifts away
    tl.to(reveals[from], {
      y: -40 * dir,
      autoAlpha: 0,
      filter: 'blur(6px)',
      duration: OUT_DURATION,
      ease: 'power2.in',
      stagger: { each: 0.035, from: dir > 0 ? 'start' : 'end' },
    });
    tl.set(scenes[from], { autoAlpha: 0 });
    tl.set(scenes[next], { autoAlpha: 1 });

    // In: next content rises into place
    tl.fromTo(
      reveals[next],
      { y: 60 * dir, autoAlpha: 0, filter: 'blur(6px)' },
      {
        y: 0,
        autoAlpha: 1,
        filter: 'blur(0px)',
        duration: IN_DURATION,
        ease: 'power3.out',
        stagger: { each: 0.06, from: dir > 0 ? 'start' : 'end' },
        clearProps: 'filter',
      },
      '-=0.1',
    );

    // Background drifts the whole time (runs alongside, doesn't block input)
    gsap.to(blob, { ...blobPath[next % blobPath.length], duration: BG_DURATION, ease: 'power2.inOut', overwrite: true });
    gsap.to(poly, { ...polyAt(next), duration: BG_DURATION + 0.4, ease: 'power2.inOut', overwrite: true });
    gsap.to(ring, { rotate: next * 60, xPercent: next * 8, duration: BG_DURATION, ease: 'power2.inOut', overwrite: true });
    if (ghost) {
      gsap.to(ghost, {
        autoAlpha: 0,
        y: -30 * dir,
        duration: 0.35,
        ease: 'power2.in',
        overwrite: true,
        onComplete: () => {
          ghost.textContent = String(next + 1).padStart(2, '0');
          gsap.fromTo(ghost, { autoAlpha: 0, y: 30 * dir }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out' });
        },
      });
    }
  }

  const step = (d: number) => goTo(current + d);

  // ----- input -----
  Observer.create({
    target: window,
    type: 'wheel,touch',
    wheelSpeed: -1,
    tolerance: 12,
    debounce: false, // react on the event itself, not the next animation frame
    preventDefault: true,
    onDown: () => step(-1),
    onUp: () => step(1),
  });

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
    if (e.key === ' ' && e.shiftKey) k = -1;
    e.preventDefault();
    if (k === 'home') goTo(0, true);
    else if (k === 'end') goTo(scenes.length - 1, true);
    else step(k);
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
