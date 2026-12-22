---
name: brand
description: The Digital Pioneers Academy (DPA) brand for Current, the Python story game. Covers colors with checked contrast for light and dark mode, fonts, the product name and logo, panel shapes, and the tone for words scholars read. Use this skill whenever you build or change anything people see in Current (HTML, CSS, color tokens, layouts, buttons, the code editor, the output panel, the start screen) and whenever you write or edit scholar-facing words (Keeper lines, hints, lesson and story text, button labels, messages, the progress summary). Also use it when someone asks about DPA colors, fonts, the logo or "the look", or wants a page or piece of copy reviewed for brand fit, even if they never say "brand".
---

# DPA brand for Current

This skill is the only copy of the DPA brand for Current. `docs/BRAND.md` just points here, so when the brand changes, change it in this file.

The colors come from DPA's Values and Mission slide decks (SY25-26 and SY26-27), and the hex values are estimates from slide images. They should be checked against the DPA brand file before anything is printed or published. If the work is headed somewhere public, mention that.

## Workflow

1. **Visual work:** use the palette, surfaces, and tokens below. The palette is small on purpose, and every pairing in the table has been checked. If you need a pairing that isn't listed, check it with `scripts/contrast.mjs` first and report the ratio.
2. **Words scholars read:** follow the Tone section.
3. **Before you finish:** walk the checklist at the end.

## Colors

### Palette

| Name | Role | Hex | Text on it |
| --- | --- | --- | --- |
| DPA Green | Primary | `#377421` | White |
| Pioneer Gold | Secondary | `#FFD966` | Navy |
| Pioneer Navy | Tertiary | `#243247` | White |
| Slide Grey | Neutral | `#D9D9D9` | Navy |

Ink is Navy `#243247` on light backgrounds and White `#FFFFFF` on dark ones.

### Surfaces

| Surface | Light mode | Dark mode |
| --- | --- | --- |
| Page background | `#F4F4F4` | `#243247` |
| Panels and cards | `#FFFFFF` | `#2E3E57` (a slightly lighter navy) |

### Checked pairings

WCAG AA needs 4.5:1 for normal text, and 3:1 for large text and for the edges of controls such as fields and buttons. These are the ratios for each pairing.

| Foreground | Background | Ratio | Use |
| --- | --- | --- | --- |
| White | DPA Green | 5.7 | Primary buttons, Earned badge |
| DPA Green | White | 5.7 | Text, links, and the product name on light backgrounds |
| DPA Green | `#F4F4F4` | 5.2 | Text on the light page |
| Navy | White | 13.0 | Body text; field edges and focus ring in light mode |
| Navy | `#F4F4F4` | 11.8 | Body text on the light page |
| Navy | Pioneer Gold | 9.5 | Any text on gold |
| Navy | Slide Grey | 9.2 | Text on grey panels |
| White | Navy | 13.0 | Text in dark mode and in the navy header |
| White | `#2E3E57` | 10.8 | Text on dark panels |
| Pioneer Gold | Navy | 9.5 | Links and focus ring in dark mode |
| Pioneer Gold | `#2E3E57` | 7.9 | Links and focus ring on dark panels |
| Slide Grey | `#2E3E57` | 7.7 | Field and button edges in dark mode |
| DPA Green | Pioneer Gold | 4.2 | Large text only; use navy on gold |
| DPA Green | Slide Grey | 4.0 | Large text only; use navy on grey panels |
| Pioneer Gold | White | 1.4 | Never |
| DPA Green | Navy | 2.3 | Never as text |
| DPA Green | `#2E3E57` | 1.9 | Never as text |
| Slide Grey | White or `#F4F4F4` | 1.4 or 1.3 | Panel edges for decoration only |

What this means in practice:

- **Green** is a strong text color on white and the light page, and works as a fill in both modes. On grey or gold panels it falls just short of AA, so use navy text there. On the dark navy it drops to 2.3:1, so dark mode never uses green text. Green buttons keep their white text in dark mode and get a 1px Slide Grey edge, so the button's shape reads at 7.7:1.
- **Gold** is too bright for text on light backgrounds, so put navy text on gold instead. On navy, gold text reads well, which makes it the link and focus color in dark mode.
- **Slide Grey** barely shows against the light page. It works for panel edges that are only decoration. In light mode, fields and buttons need a navy edge.
- **The palette has no red.** Show errors, and checks that haven't passed, in these same colors with a heading in words. Pair every color signal with a word, such as Earned, Reviewed, or Locked, so color is never the only cue.

### Tokens

```css
:root {
  --page: #F4F4F4;        --panel: #FFFFFF;      --ink: #243247;
  --panel-edge: #D9D9D9;  --field-edge: #243247;
  --primary: #377421;     --on-primary: #FFFFFF; --primary-edge: #377421;
  --accent: #FFD966;      --on-accent: #243247;
  --link: #377421;        --focus: #243247;
  --terminal: #243247;    --on-terminal: #FFFFFF;
}
:root[data-theme="dark"] {
  --page: #243247;        --panel: #2E3E57;      --ink: #FFFFFF;
  --panel-edge: #2E3E57;  --field-edge: #D9D9D9;
  --primary: #377421;     --on-primary: #FFFFFF; --primary-edge: #D9D9D9;
  --accent: #FFD966;      --on-accent: #243247;
  --link: #FFD966;        --focus: #FFD966;
  --terminal: #243247;    --on-terminal: #FFFFFF;
}
```

Follow the system setting by default (`prefers-color-scheme`), and let a saved toggle override it.

## Type

- **Headings and body:** Arial, with bold for headings. The slide titles look like Helvetica Bold, and Arial is the closest web-safe match. Confirm with the school before switching.
- **Accent (a tagline or a quote):** Arial italic, as on the "SY26-27" line of the mission slide. Keep it to short lines, since long italic passages are harder to read.
- **Code, numbers, and identifiers:** JetBrains Mono, so the lessons and the game editor match.
- **Font stacks:** `Arial, Arimo, "Liberation Sans", Helvetica, sans-serif` and `"JetBrains Mono", Cousine, monospace`. ChromeOS ships Arimo, which has the same letter widths as Arial.
- Serve JetBrains Mono from the game's own site (woff2 files in `game/fonts/` with the OFL license). Every request the game makes goes to its own site (INT-07), so don't link a font CDN.
- Set sizes in rem, so 200% zoom scales everything.

## Product name and logo

- The game is called **Current**. Set it in Arial bold: DPA Green on light backgrounds, white on dark ones. Don't put a logo next to it.
- The logo is the "Digital Pioneers Academy" wordmark from the slide decks, with the thin rule and the "ACADEMY" line beneath it. Place it only on white or light grey, never on green or navy. In dark mode, set it inside a white panel. Leave clear space around it equal to the height of the letter "D."
- The wordmark file is `game/img/dpa-wordmark.png`, the black version from the school's website. The school's white version would vanish on white or light grey, so don't use it. Don't redraw or imitate the wordmark in text or SVG.

## Shapes and layout

- Use green, gold, and navy together for the main banner or heading block. In Current, that's the header: a navy bar, "Current" in white, the chapter title in a green block, and the points in a gold chip.
- Use gold sparingly, as an accent band or chip, since it's bright.
- Grey works as a background panel behind content.
- The slide decks use angled banners and corner cuts. On the web, keep to rectangular panels with a small corner radius (4 to 6px), and use at most one angled element per page, such as the title banner.

**Avoid:**

- Borders on one edge of a panel, or a single-line border across the top of a page.
- Gradient fills and drop shadows.
- Gold text on white.
- Stock photos of students or classrooms, unless the school approves them.

## Tone

Brand tone:

- Plain English, with short labels and no jargon.
- No exclamation marks.
- Speak to scholars as capable people who are learning, not as people in trouble.
- Use DPA's own terms: scholars (not students), norms (not rules), Pioneer Points, and mission.
- Avoid pithy, slogan-style sentences that set up a contrast, such as "It's not X. It's Y."

For scholar-facing text, `docs/spec.md` adds:

- Write at about a 6th grade reading level, with short sentences.
- No scholar-facing text uses shaming language or the words "wrong" or "failed," so a mistake never reads as a verdict on the scholar. This covers Keeper's lines, hints, labels, Check results, lessons, and the progress summary.
- Story text stays free of violence, crime, police, and real people or businesses.

| Instead of | Write |
| --- | --- |
| Oops! That's wrong. Try again! | Line 3 has a quote that never closes. Add a quote at the end. |
| Great job!!! You crushed it! | Check passed. You earned 10 Pioneer Points. |
| You failed 3 times, so here's the answer. | The worked solution is open. If you view it, this checkpoint is marked Reviewed. |
| Students must follow the rules. | Scholars follow the crew's norms. |
| It's not about being fast. It's about being careful. | Take your time. Read each line before you run it. |
| Execute the program to validate output. | Press Try to run your code. |

## Before you finish

- Every color comes from the palette or the surfaces. Any pairing not in the table was checked with the script: at least 4.5:1 for text and 3:1 for control edges.
- No gold text on a light background, and no green text in dark mode.
- A visible focus ring in both modes: navy in light mode, gold in dark mode.
- No gradients, drop shadows, one-edge borders, or a rule across the top of the page.
- At most one angled element on the page.
- "Current" is in Arial bold, green on light and white on dark, with no logo beside it.
- The logo sits only on white or light grey, with clear space around it.
- The words have no exclamation marks, no "wrong" or "failed," and no slogan contrasts. They use DPA's terms, short sentences, and plain labels.

## Contrast script

`scripts/contrast.mjs` computes WCAG contrast ratios with Node and no dependencies.

- `node <skill-dir>/scripts/contrast.mjs` prints every brand pairing, from highest ratio to lowest.
- `node <skill-dir>/scripts/contrast.mjs "#377421" "#243247"` checks one pair. Add more pairs to check several at once.
