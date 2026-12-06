# Website

houseoflivingbread.com is the most complete expression of the brand and its code is the source of the colour and type tokens here. New pages and features should be built from what is already there.

## Structure

- A full-bleed photograph opens the home page; then **one idea per section**.
- White sections alternate with a few full-width **navy statement bands**. `paper` tints a section when two white ones meet.
- Each section carries **one action**: a button or an arrow link.
- Content width 78 rem; gutters 20–72 px; section padding `space-6` (80–152 px).

## Header and footer

- Header: the text lockup (`holb-monogram-navy.svg` or gold on the photo hero, plus the name in `label`), one visible button (PLAN A VISIT) and a MENU button. Sticky, warm white at 92% with a hairline `line` border.
- Footer: `navy` ground, `holb-lockup-gold-reverse.svg` or the monogram, address, service time, socials, and the *Review us on Google* link.

## Components

| Component | Rule |
| --- | --- |
| **Button** | Square (`radius-none`), `button` type, min height 54 px, padding 16 x 30 px. Navy fill with white text on light; hover inverts to an outline. `gold` fill with navy text on navy. Outline in white on photos. |
| **Arrow link** | `button` type with a 1px `gold` underline and a → that slides 6 px on hover. |
| **Inline link** | Underline in `gold`, 1.5 px, offset 5 px; turns navy on hover. |
| **Label** | `label` style in `gold-ink` above headlines. |
| **Verse** | `verse` style with the citation in `label`. |
| **Focus ring** | 2 px solid `gold-ink`, 4 px offset, `radius-focus`. |

## Imagery on the web

- Hero photos at least 2400 px wide, served as WebP or AVIF with JPG fallback; navy overlay as in *Colour*.
- Every image has alt text that says what is in it ("Church members laughing around a table as bread is passed").

## Accessibility

WCAG 2.1 AA: text pairs from *Colour* only, visible focus, real buttons and links, captions on video, nothing that flashes. Test on a phone before publishing.

## Email

Newsletter and email headers: `navy` band 600 px wide with the monogram in gold at 72 px, centred; body on `white` in Montserrat (fall back to Arial in email clients), headlines in Playfair (fall back to Georgia). One button per email. Signature: name, role, *House of Living Bread Church*, phone, website. No logo image in personal signatures; the name is enough.
