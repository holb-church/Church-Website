# House of Living Bread brand guidelines

The living version with live mockups is the Brand Guidelines artifact: https://claude.ai/artifact/MhfsBF9KGeR8Yzn11aa5qU. This folder keeps a copy beside the code so the website and future assets follow the same rules.

- Sections: `01-logo.md` to `17-production.md`
- Logo files: `logos/` (SVG, plus the YouTube watermark PNG)
- Colour and type tokens: `tokens.json` (the website's `src/styles/global.css` uses the same values)

House of Living Bread is a church family in Vancouver, BC. This book is the single reference for everything the church makes: YouTube thumbnails, video, social posts, the website, ads, printed matter, Sunday screens, signage and merch. Read this page first, then the section for the thing you are making. Every rule names a token, a type style or a logo file in this system, so a person or an agent can follow it exactly.

## The idea in one line

**There's a seat at the table for you.** The name comes from John 6:51, "I am the living bread which came down from heaven." Pastor Umesh received it during the lockdown while studying how Jesus fed the hungry crowds: there was more than enough, and twelve baskets were left over to share. The brand carries that story. The **O** of the monogram is a full circle that the H, L and B pass through: the table everyone gathers around. Gold is the bread, warm and given. Navy is the evening the meal is shared in.

| Brand pillar | What it means for design |
| --- | --- |
| **Encounter** (a place to encounter Jesus) | Reverent, uncluttered layouts. One idea per piece. Scripture set with care. |
| **Belong** (a family to belong to) | Real people from our own church, warm light, the table and the meal. Plain words, "we" and "you". |
| **Grow** (a life to grow in) | Calm confidence, generous space, nothing shouty. Teaching is presented as something to come back to. |

Vision: *Revealing Jesus, transforming lives, restoring hearts.*

## The five rules that matter most

1. **Use the logo files, never a copy.** Pick a file from Assets → Logos. Never retype HOUSE OF LIVING BREAD, redraw, trace a screenshot or recolour by hand. See *Logo*.
2. **Gold gradients only on dark grounds.** The logo's metallic gold appears only in the logo artwork on `navy`, `navy-2`, the sermon stage or a dark photo. The one other gradient is the **title gold** (`title-gold-light` → `gold` → `title-gold-deep`) for the gold word of a sermon or series title. On white or `paper` use `holb-lockup-antique-gold.svg` or `holb-lockup-navy.svg` and flat `gold-ink`.
3. **Navy, white, a touch of gold.** Roughly 60% `navy`, 30% `white`/`paper`, 10% gold. Gold is the highlight: a rule, an italic word, a label, the logo. It is never a large background.
4. **Two typefaces only.** Playfair Display for headlines and scripture, Montserrat for everything else. Italic Playfair in gold is the brand's signature emphasis.
5. **Square and spacious.** Corners are square (`radius-none`), margins are generous (`safe-margin`, `space-5`, `space-6`), and every piece has one message and one action.

## Visual foundations

- **Two grounds.** The brand's everyday ground is `navy` (#011A40), the logo's own. Sermon thumbnails and their Instagram posts use the established **sermon stage**: a radial from `stage-blue` through `stage-indigo` and `stage-deep` to `stage-edge`, with a `glow-gold` halo behind the preacher. Use the stage for sermon content and navy for everything else.
- **Colour.** `navy` is the ground of the brand; `white` (warm white, not pure white) and `paper` are the light grounds; `gold` is gold on navy; `gold-ink` is gold on light; `ink-soft` is secondary text; `line` is hairlines. Full pairs and contrast ratios are in *Colour*.
- **Type.** Headlines `display-xl`, `display-l`, `display-m` in Playfair Display 400 with tight tracking (-0.02em). Running text `body` and `lede` in Montserrat. Eyebrows, dates and scripture citations in `label`: Montserrat 600, uppercase, tracked 0.3em. Thumbnails only: `thumbnail-title` (Playfair 700).
- **Layout.** Left-aligned text, a strong left edge, lots of air. Full-bleed photographs and full-width navy bands alternate with white sections. Centre only ceremonial pieces: title slides, covers, signage, the end card.
- **Lines, not boxes.** Separate things with a 1px `line` hairline (on light) or a 1px `gold` rule (on navy). No drop shadows, no rounded cards, no gradients other than the navy photo overlay.
- **Shadows.** Only `shadow-logo-glow`, behind the gold logo on navy, as in the primary square artwork.
- **Buttons.** Square, uppercase `button` style, 1px border. Navy fill on light; `gold` fill with navy text on navy; outline white on photos.
- **Photo overlay.** Navy at `overlay-photo` (0.78) on the text side, fading to clear across the image. Never a flat grey or black overlay.
- **Motion.** Slow and gentle: fades and slow push-ins of 0.6–1.2 s, ease-out. No spins, bounces, glitches or whooshes.

## Iconography and motifs

- Icons are thin line drawings: 1.5px stroke, square ends, in `gold` on navy or `navy` on light. No filled, emoji or 3D icons. On the website, keep to the icon set already used there.
- Brand motifs, used sparingly and always drawn in line: **the table** (a circle with twelve places, one of them "your seat"), **the loaf** (a rounded loaf with three scores), **twelve baskets** (twelve small circles or marks in a row or ring). One motif per piece.
- The O circle may be used alone as a hairline frame around a photo or a word. Never fill it.

## Logo files at a glance

| Ground | Full lockup | Monogram only |
| --- | --- | --- |
| `navy`, `navy-2`, dark photos | `holb-lockup-gold-reverse.svg` (primary) | `holb-monogram-gold.svg` |
| `white`, `paper` | `holb-lockup-antique-gold.svg` or `holb-lockup-navy.svg` | `holb-monogram-antique-gold.svg` or `holb-monogram-navy.svg` |
| Busy or mid-tone photos, video | `holb-lockup-white.svg` | `holb-monogram-white.svg` |
| Foil, embroidery, screen print on navy | `holb-lockup-flat-gold.svg` | `holb-monogram-flat-gold.svg` |
| Newsprint, fax, one-colour black | `holb-lockup-black.svg` | `holb-monogram-black.svg` |
| Profile pictures, app icons | `holb-icon-square.svg` | |
| YouTube channel watermark | `holb-youtube-watermark.png` | |
| The full square artwork (shares, covers) | `holb-primary-square.svg` | |

## Names and spelling

- **House of Living Bread** in running text. **House of Living Bread Church** on first mention to people who don't know us: ads, Google, flyers for the neighbourhood, signage. **HOLB** only for hashtags, file names and internal notes, never as a headline.
- Canadian spelling, as on the website: colour, centre, neighbour, honour, Christ-centred.
- Times: **10 a.m.**, **6 p.m. to 7:30 p.m.**, **Sundays at 10 a.m.** Dates: **Sunday, December 7**. No leading zeros, no "10:00AM".
- Pastors: **Pastors Umesh and Sweta Koli**, then **Pastor Umesh**, **Pastor Sweta**.
- Pronouns for God are capitalised: He, Him, His.
- Address: 6625 Fraser St, Vancouver, BC V5X 3T6. Web: houseoflivingbread.com. Email: info@holb.ca. Phone: 604-404-8556. Instagram: @_houseoflivingbread_. YouTube: @HouseofLivingBread.

## Making something new: the checklist

1. Find the section for the format (YouTube, Video, Social, Website, Ads, Print, Sermon series, Events, Sunday screens, Signage, Merch) and start from its size and layout.
2. Pick the ground first (navy, white or a photo), then the logo file from the table above.
3. Write one message and one action. Check the words against *Voice*.
4. Set type only in the styles named here. Check contrast pairs in *Colour*.
5. Keep the logo's clear space and minimum size. Check *Logo → Misuse*.
6. Export with the naming and formats in *Production*, and have the pastors approve anything public that speaks for the church.
