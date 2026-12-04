# Portfolio

**Live site:** https://tadashi269.vercel.app

Personal portfolio built with **Astro 5 + Tailwind 4**, styled as a broadsheet
newspaper: parchment paper, ink-black type, one ember-orange accent, huge Bodoni
display headlines and full-width ink banners. It is one long page; the paper,
its grain and faint column rules stay fixed behind the content. Light (paper) is
the default; the header toggle switches to inverted ink.

## Run it

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # type-check + static build into dist/
```

## Where to edit

| What | File |
| --- | --- |
| Name, headline, bio, stamp rows, skills, timeline, socials | `src/data/site.ts` |
| Colors (paper + ink themes) | `src/styles/tokens.css` |
| Fonts, cards, tags, buttons, drop cap | `src/styles/global.css` |
| Fixed paper background, section indicator | `src/components/Paper.astro`, `src/scripts/paper.ts` |
| Full-width display banners | `src/components/Banner.astro` |

Fonts (self-hosted via Fontsource): Bodoni Moda (display), Source Serif 4 (body),
Playfair Display (titles), Pirata One (the "Correspondence" heading). No sans-serifs.

## Add a project

1. Copy `PROJECT_TEMPLATE.md` to `src/content/projects/my-project.md`.
2. Fill in the frontmatter (`title`, `summary`, `date`, `stack`, `liveUrl`, `repoUrl`, optional `cover` image) and set `draft: false`.
3. Write the case study below the frontmatter in Markdown.

It appears as a card in the "All work!" grid on the homepage (the section appears once
at least one project is published; projects from the last year get a NEW badge) and gets its own page at `/projects/my-project/`.

## Add a section

Create a component whose root is `<section id="..." data-section="Title">` (the
title shows in the corner indicator), mark elements that should fade in with
`data-reveal`, and place it in `src/pages/index.astro`. Put a
`<Banner text="..." />` between sections for a full-width headline; it sizes
itself to fill the width.

## Deploy (Vercel)

1. Push this repo to GitHub.
2. On vercel.com → **Add New → Project** → import the repo. Vercel detects Astro; keep the defaults.
3. Set your real domain in `astro.config.mjs` (`site`) so the sitemap and social links are correct.

Every push to `main` deploys automatically; pull requests get preview URLs.
