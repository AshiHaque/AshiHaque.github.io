# ash-portfolio

Personal portfolio and networking site for Ashiful (Ash) Haque.

Static HTML, CSS and JavaScript.

## Files

```
index.html          Home
projects.html       Projects
about.html          About
content.html        Content
contact.html        Contact
assets/css/styles.css   All styling for all five pages
assets/js/main.js       All behaviour for all five pages
assets/img/             Logo mark, plus the image slots listed below
.nojekyll           Stops GitHub Pages running Jekyll over the files
```

Nav, footer and theme toggle are hand-maintained in each page's HTML. At five
pages that's cheaper than adding a static site generator, but if the page count
grows, moving to Eleventy with the nav and footer as partials is the next step.

## Running it locally

Any static server works. From the repo root:

```bash
python -m http.server 4173
```

Then open <http://127.0.0.1:4173>.

## Deploying

Live at **<https://ashihaque.github.io/>**.

There is no build step and no CI. GitHub Pages watches `main` on the
`AshiHaque.github.io` repo and rebuilds on every push, which takes about a
minute. `.nojekyll` stops Pages running the files through Jekyll first.

```bash
git add -A && git commit -m "your message" && git push
```

Editing files in GitHub's web UI deploys too, so `git pull` before starting
local work or the two copies diverge.

For a custom domain, add a `CNAME` file at the repo root containing the bare
domain and point DNS at GitHub Pages. None registered yet.

## Things that still need a real file or value

| Item | Where | What's needed |
|---|---|---|
| LinkedIn post permalinks | `content.html`, all three feed items | All point at the profile, not the individual posts. |
| Trisolutions role title | `about.html` timeline | Says "Tech Consultant / Product Manager"; the LinkedIn post said "Web Developer". Only one can be right. |
| Custom domain | `CNAME` at repo root, plus DNS | None registered. Live at `ashihaque.github.io` until then. |

### Image slots

**All four image slots are currently removed from the markup** — three product
screenshots on Projects, and the London Tech Week photo on Content. Rather than
ship dashed placeholders on a live site, those rows run full width via
`.proj-card--no-shot` and `.feed-item--no-shot`.

The CSS (`.shot`, `.shot--duotone`) and the `main.js` fallback are both still in
place, and each removal left an HTML comment holding the exact markup to paste
back. To restore one: save the file, drop the `--no-shot` class, paste the
snippet from the comment.

Intended paths when they exist:

| Image | Path |
|---|---|
| EduSync | `assets/img/edusync.png` |
| BetterShelf | `assets/img/bettershelf.png` |
| Fake news detector | `assets/img/fake-news-detector.png` |
| London Tech Week | `assets/img/london-tech-week.jpg` |

While a slot is present but its file is missing, `main.js` catches the load
error and swaps the box to a labelled dashed placeholder, so a broken image icon
never ships.

### Contact form

Delivery goes through **Web3Forms**, wired and ready:

```html
<form id="contactForm" data-endpoint="https://api.web3forms.com/submit" ...>
  <input type="hidden" name="access_key" value="…">
```

Submissions land in whichever inbox that access key was registered with at
<https://web3forms.com>.

The key is public by design. It lives in client-side HTML where any visitor can
read it, and it only routes submissions to that inbox, so committing it to a
public repo is fine. It is not a secret credential and does not need to move to
an environment variable.

`main.js` POSTs a `FormData` body with `Accept: application/json` and reads the
JSON reply. Web3Forms answers `200` with `{success: false, message: "…"}` on a
bad key or a tripped honeypot, so the status code alone isn't trusted. Any
failure shows "That didn't send, email me directly" and logs the provider's
message to the console, rather than showing a false thank-you.

Fields sent: `access_key`, `subject`, `from_name`, `name`, `email`, `message`,
plus a hidden `botcheck` honeypot that catches bots.

To switch providers later, change `data-endpoint` and swap the hidden fields.

### Verify it end to end

Once deployed, send yourself one real message from the live page and confirm it
arrives. **Check spam on the first one** — Web3Forms mail often lands there
until you mark it as safe.

## Motion and the reduced-motion setting

Every animation on this site is wrapped in `@media (prefers-reduced-motion:
reduce)`. If your OS has "show animations" turned off, the marquee freezes, the
hero glow stops following the cursor, and scroll reveals appear instantly. That
is correct behaviour, not a bug, but it does mean the site looks static on a
machine with the setting on.

On Windows: **Settings → Accessibility → Visual effects → Animation effects**.

To check what the browser currently reports, run this in the console:

```js
matchMedia('(prefers-reduced-motion: reduce)').matches
```

## Theme

**Dark is the default**, set as `data-theme="dark"` on `<html>` in all five
pages. The toggle writes `ash-theme` to `localStorage`, and a small inline
script in each page's `<head>` applies the stored choice before first paint so
there's no flash on navigation.

To flip the default back, change that one attribute in the five HTML files.
Nothing in the CSS assumes a default: `:root` holds the light values and
`[data-theme="dark"]` overrides them, so either can lead.

## Deviations from the design handover

The design files are treated as high-fidelity and were followed closely. Four
deliberate departures, all reversible:

1. **Accent text on dark surfaces.** `--accent` (`#7C2A1E`) as *text* on
   `#15120E` gives about 2:1, well under WCAG AA. On dark surfaces accent text
   therefore steps up to `--accent-2` (`#9C3B28`), via the `--accent-text` and
   `--accent-on-dark` tokens. That reaches 2.73:1, still short of AA, and it is
   a deliberate trade.

   **Both values come from the brand table.** An earlier version of this build
   used a lightened `#D2573C`, which does clear AA at 4.65:1 but reads as
   terracotta, a direction the design brief rejects by name. Anything light
   enough to pass AA against `#15120E` stops being oxblood, so brand wins here
   and the gap is documented rather than designed away.

   In light mode nothing changed: accent text is `#7C2A1E` on `#F2EFE9` at
   8.29:1, comfortably past AA.

   The affected text is the dark-mode eyebrows and mono CTAs, plus the stats
   band suffixes and marquee glyph, which sit on the dark band in both themes.
   If accessibility later outranks brand fidelity here, raising both tokens to
   roughly `#CC5B4E` reaches 4.66:1 at close to the original hue.
2. **Stats band label opacity** raised from `0.48` to `0.62` white, taking those
   labels from 4.38:1 to 5.5:1.
3. **Mobile nav.** The design reference hides the nav links below 900px with
   nothing in their place. Here the links hide at 640px and a disclosure menu
   takes over, per the handover's note to add one if the real build wants
   working mobile nav.
4. **Marquee band and default theme**, both owner decisions that overrule the
   design handover. The handover says the accent *"should never become a
   background colour or a large fill"*, and names light as the default theme.
   The marquee is now a solid accent fill in light mode with `--on-accent`
   text, and dark leads. Controlled by the `--strip-bg` / `--strip-text` /
   `--strip-sep` tokens, so reverting is a three-line change.

   Note the interaction: the red band only appears in light mode, which is now
   the theme most visitors won't land on.

5. **Per-project CTAs on Projects.** The design cards have no outbound links.
   The build handover specifies one CTA per card, so each card carries one,
   styled as the external-link arrow already in the component list: EduSync →
   `edusync.it`, Agentic Framework and BetterShelf → the contact form, Telegram
   × Notion and fake news detector → GitHub.

## Accessibility

- Skip link, visible `:focus-visible` rings on every interactive element.
- `prefers-reduced-motion: reduce` drops all transforms and animations and keeps
  colour and opacity only. The marquee, cursor glow and travelling pipeline
  pulse all stop.
- Nav active page is marked with `aria-current="page"`, not colour alone.
- Decorative elements (grain, marquee, pipeline connectors) are `aria-hidden`.
- Body copy contrast: `--muted-2` on `--paper` is 6.95:1, `--ink` on `--card`
  passes comfortably.
- Known gap: `--muted` (`#8C8579`) on `--paper` is 3.18:1. It's used on small
  mono labels (project index numbers, timeline dates, tags), which is under AA
  for text that size. Darkening `--muted` to about `#6F695E` fixes it, at the
  cost of a slightly heavier look than the design specifies. Left as designed
  pending a call on it.

## Copy

Copy is taken verbatim from the design files, which the handover marks as final,
with one exception: the GB News line on About uses the exact agreed framing,
"drove an AI Taskforce, replacing a supplier costing over £600k a year."

Note that the design copy uses em dashes throughout, which the build handover's
copywriting rules prohibit. That's left alone deliberately rather than rewritten
silently, since the handover calls the final copy pass a discrete step.
