# Kavin R V — personal academic website

Plain HTML, CSS and a little JavaScript. There's no build step and no framework, so pushing it to GitHub is all it takes.

**Two materials, one garden.** Light mode is *sakura liquid glass*: blossom-pink light behind glossy glass with tempered, iridescent rims. Dark mode is *midnight matte metal*: blue-black with a fine noise grain, like sandpaper or frosted glass, quiet titanium-temper reflections and light-red accents. Switching themes opens the new one along a slow spiral that unwinds from your portrait. Going to dark, the spiral's edges glow light red and shed a few embers. Going to light, they catch the light like glass and let go of a few leaves.

## What's where

```
index.html                 Home: profile, About, Interests, Education, Experience, News box, Publications
news.html                  Full news page (grouped by year)
publications/*.html        One page per paper (abstract, details, share, BibTeX, related)
js/data.js                 ★ the one file to edit for News and Publications
js/render.js               Draws news and publications from data.js while the page loads (nothing jumps); holds the icon set
js/main.js                 Theme switch (the spiral) and its effects, button rim glow, nav pill, scroll reflections, BibTeX copy
css/style.css              All styling; colours live in the two token blocks at the top (light, then dark)
assets/cv.pdf              Your CV
assets/og-card.png         The preview image shown when the site is shared (1200×630)
assets/fonts/              Mona Sans, self-hosted (SIL Open Font License, see OFL.txt)
sitemap.xml, robots.txt    For search engines
```

## Everyday edits

- **News:** add a line at the top of `SITE_NEWS` in `js/data.js`, for example `{ date: "Oct 2026", html: 'Something happened.' }`. The home-page box and the News page both update.
- **Publications:** add an entry at the top of `SITE_PUBS` in `js/data.js`. Its buttons appear on the home page and on the paper's own page.
  - Optional `summary: '...'` shows a one-line takeaway under the title.
  - Icons are picked from the button label (PDF, arXiv, Code, Dataset, Anthology, OpenReview, Slides, Video…). Add `icon: 'code'` to a link to override.
  - For a new paper page, copy one of the files in `publications/`, edit its title, authors, date, abstract, details and BibTeX, and set the entry's `page` to the new file.
- **Portrait:** the profile shows a placeholder that changes with the theme (glass in light, matte metal in dark). No photo is used.
- **Nav style:** in `js/data.js`, set `SITE_OPTIONS.nav` to `'pill'` (floating glass capsule) or `'bar'` (classic full-width bar). Every page follows it.
- **Bio, interests, education, experience, social links:** edit them directly in `index.html`.
- **Check before pushing:** `node --check js/data.js` prints nothing when the file is valid. A missing comma there empties the News and Publications lists, and the page then says so in red.

## Look and feel

- Colours, glass, glints and glows are tokens at the top of `css/style.css`: the `:root` block (light) and the `html[data-theme="dark"]` block (dark).
- The theme follows the visitor's system setting until they choose one with the toggle.
- Motion respects *Reduce motion*: the theme switches instantly and the leaves and ambient light hold still.
- The spiral transition uses the View Transitions API (Chrome, Edge, Safari 18+). Other browsers swap the theme instantly and still draw the spiral's lit edges. Its speed and shape are set in `spiral()` and `switchTheme()` in `js/main.js`.

## Publishing on GitHub Pages

1. Put the contents of this folder at the root of the repository `<username>.github.io`. `index.html` must be at the top level.
2. Push. The site is live at `https://<username>.github.io` within a minute or two. Hard-refresh (Ctrl/Cmd + Shift + R) after updates, because Pages caches CSS and JS.

To preview locally, run `python3 -m http.server 8000` in this folder and open http://localhost:8000. Opening `index.html` directly also works.

If the site's address is ever not `https://kavinrv.github.io`, replace that string in the five HTML files, `sitemap.xml` and `robots.txt`.

## Credits

Icons are from Font Awesome Free 7 (CC BY 4.0), embedded in `js/render.js`. The typeface is Mona Sans by GitHub (SIL OFL 1.1).

Nothing on the site uses `assets/background.png`, `script.js` or `styles.css`. They are kept only because they were in the repository, and you can delete them.
