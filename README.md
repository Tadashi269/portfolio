# Portfolio

Personal portfolio built with **Astro 5 + Tailwind 4**, with scroll-driven scenes
(GSAP ScrollTrigger + Lenis): the background stays fixed while the content on it
changes as you scroll.

## Run it

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # type-check + static build into dist/
```

## Where to edit

| What | File |
| --- | --- |
| Name, headline, bio, skills, timeline, socials | `src/data/site.ts` |
| Colors (light + dark) | `src/styles/tokens.css` |
| Fonts / base styles | `src/styles/global.css` |
| Scene animation timing | `src/scripts/scenes.ts` |
| Fixed background (blob, ring, numeral, grain) | `src/components/ScrollStage.astro` |

## Add a project

1. Copy `src/content/projects/example-project.md` to `src/content/projects/my-project.md`.
2. Fill in the frontmatter (`title`, `summary`, `date`, `stack`, `liveUrl`, `repoUrl`, optional `cover` image) and set `draft: false`.
3. Write the case study below the frontmatter in Markdown.

It appears in a "Selected work" scene on the homepage (the scene appears on its own once
at least one project is published) and gets its own page at `/projects/my-project/`.

## Add a scene

Create a component whose root is `<section data-scene id="..." data-title="...">`,
mark the elements that should animate with `data-reveal`, and place it inside
`<ScrollStage>` in `src/pages/index.astro`. The timeline and side index build themselves.

If a scene is too tall for the screen, or the visitor prefers reduced motion,
the page falls back to normal stacked scrolling.

## Deploy (Vercel)

1. Push this repo to GitHub.
2. On vercel.com → **Add New → Project** → import the repo. Vercel detects Astro; keep the defaults.
3. Set your real domain in `astro.config.mjs` (`site`) so the sitemap and social links are correct.

Every push to `main` deploys automatically; pull requests get preview URLs.
