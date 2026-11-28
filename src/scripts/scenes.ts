import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

function debounce(fn: () => void, ms: number) {
  let t: ReturnType<typeof setTimeout>;
  return () => {
    clearTimeout(t);
    t = setTimeout(fn, ms);
  };
}

/** How much scroll (in viewport heights) each scene gets. */
const SCROLL_PER_SCENE = 1.2;

/**
 * Builds one scrubbed GSAP timeline from every <section data-scene>.
 * Each scene's [data-reveal] children animate out, the next scene's animate in,
 * while the fixed background drifts slightly. Adding a scene = adding a section.
 */
export function initScenes() {
  const track = document.querySelector<HTMLElement>('[data-scenes-track]');
  const scenes = gsap.utils.toArray<HTMLElement>('[data-scene]');
  if (!track || scenes.length === 0) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return; // keep the plain stacked layout

  const root = document.documentElement;
  root.classList.add('has-stage');

  // Safety net: if any scene's content can't fit the viewport (very short
  // windows, long bios), fall back to normal stacked scrolling.
  const fits = () =>
    scenes.every((s) => {
      const inner = s.firstElementChild as HTMLElement | null;
      return !inner || inner.offsetHeight <= innerHeight - 110;
    });
  if (!fits()) {
    root.classList.remove('has-stage');
    // Re-check after resize (e.g. rotating a phone) by reloading into the right mode
    addEventListener('resize', debounce(() => location.reload(), 400), { once: true });
    return;
  }
  addEventListener('resize', debounce(() => { if (!fits()) location.reload(); }, 400));

  track.style.height = `${scenes.length * SCROLL_PER_SCENE * 100}svh`;

  // Smooth scrolling, driven by GSAP's ticker so ScrollTrigger stays in sync
  const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  const reveals = scenes.map((s) => s.querySelectorAll<HTMLElement>('[data-reveal]'));
  const blob = document.querySelector('[data-stage-blob]');
  const ring = document.querySelector('[data-stage-ring]');
  const ghost = document.querySelector<HTMLElement>('[data-stage-ghost]');

  // Background positions per scene (blob drifts, ring rotates)
  const blobPath = [
    { xPercent: 0, yPercent: 0, rotate: 0, scale: 1 },
    { xPercent: -55, yPercent: 35, rotate: 40, scale: 1.15 },
    { xPercent: -95, yPercent: 10, rotate: 90, scale: 0.9 },
    { xPercent: -30, yPercent: 60, rotate: 140, scale: 1.1 },
    { xPercent: -70, yPercent: 80, rotate: 200, scale: 1 },
  ];

  gsap.set(scenes.slice(1), { autoAlpha: 0 });
  reveals.slice(1).forEach((r) => gsap.set(r, { autoAlpha: 0, y: 70 }));

  // Opening animation for the first scene (plays on load, not on scroll)
  gsap.from(reveals[0], {
    y: 50,
    autoAlpha: 0,
    filter: 'blur(8px)',
    duration: 1.1,
    ease: 'power3.out',
    stagger: 0.08,
    delay: 0.1,
    clearProps: 'filter',
  });

  const tl = gsap.timeline({
    defaults: { ease: 'power2.inOut' },
    scrollTrigger: {
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.8,
      snap: {
        snapTo: 'labels',
        duration: { min: 0.25, max: 0.7 },
        delay: 0.08,
        ease: 'power2.inOut',
      },
      onUpdate: () => setActive(activeIndex()),
    },
  });

  tl.addLabel('s0');
  for (let i = 1; i < scenes.length; i++) {
    tl.to({}, { duration: 0.5 }); // hold on the current scene
    const out = `out${i}`;
    tl.addLabel(out);
    tl.to(reveals[i - 1], {
      y: -50,
      autoAlpha: 0,
      filter: 'blur(6px)',
      duration: 0.5,
      stagger: 0.03,
    }, out);
    tl.set(scenes[i - 1], { autoAlpha: 0 });
    tl.set(scenes[i], { autoAlpha: 1 });
    tl.fromTo(
      reveals[i],
      { y: 70, autoAlpha: 0, filter: 'blur(6px)' },
      { y: 0, autoAlpha: 1, filter: 'blur(0px)', duration: 0.6, stagger: 0.05, ease: 'power3.out' },
    );
    const bp = blobPath[i % blobPath.length];
    if (blob) tl.to(blob, { ...bp, duration: 1.1, ease: 'sine.inOut' }, out);
    if (ring) tl.to(ring, { rotate: i * 60, xPercent: i * 8, duration: 1.1, ease: 'sine.inOut' }, out);
    tl.addLabel(`s${i}`);
  }
  tl.to({}, { duration: 0.3 });

  const sceneTimes = scenes.map((_, i) => tl.labels[`s${i}`]);

  function activeIndex() {
    const t = tl.time();
    let idx = 0;
    sceneTimes.forEach((st, i) => {
      // Switch the indicator halfway through a transition
      const prev = sceneTimes[i - 1] ?? 0;
      if (i > 0 && t >= (prev + st) / 2 + 0.15) idx = i;
    });
    return idx;
  }

  function scrollForScene(i: number) {
    const st = tl.scrollTrigger!;
    return st.start + (st.end - st.start) * (sceneTimes[i] / tl.duration());
  }

  // Side index nav
  const indexNav = document.querySelector<HTMLElement>('[data-scene-index]');
  const buttons = scenes.map((scene, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    const title = scene.dataset.title ?? `Scene ${i + 1}`;
    b.innerHTML = `<span class="t">${String(i + 1).padStart(2, '0')} · ${title}</span><span class="bar"></span>`;
    b.setAttribute('aria-label', `Go to ${title}`);
    b.addEventListener('click', () => lenis.scrollTo(scrollForScene(i), { duration: 1.4 }));
    indexNav?.appendChild(b);
    return b;
  });

  let current = -1;
  function setActive(i: number) {
    if (i === current) return;
    current = i;
    buttons.forEach((b, j) => b.setAttribute('aria-current', String(i === j)));
    scenes.forEach((s, j) => s.toggleAttribute('inert', i !== j));
    if (ghost) {
      gsap.to(ghost, {
        autoAlpha: 0,
        y: -20,
        duration: 0.25,
        onComplete: () => {
          ghost.textContent = String(i + 1).padStart(2, '0');
          gsap.fromTo(ghost, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.45 });
        },
      });
    }
  }
  setActive(0);

  // Header links like /#about jump to the matching scene
  document.querySelectorAll<HTMLAnchorElement>('[data-jump]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const i = scenes.findIndex((s) => s.id === a.dataset.jump);
      if (i < 0) return;
      e.preventDefault();
      lenis.scrollTo(scrollForScene(i), { duration: 1.4 });
    });
  });

  // Deep link on load (e.g. arriving at /#contact)
  const hashIdx = scenes.findIndex((s) => `#${s.id}` === location.hash);
  if (hashIdx > 0) requestAnimationFrame(() => lenis.scrollTo(scrollForScene(hashIdx), { immediate: true }));
}
