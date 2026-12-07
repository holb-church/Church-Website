# Colour

The palette is the logo's own: midnight navy and bread gold, warmed by off-white and parchment. It should feel like an evening meal by candlelight: deep, calm, warm.

## The palette

| Token | Hex | Name | Role |
| --- | --- | --- | --- |
| `navy` | #011A40 | Midnight Navy | The brand's ground and main text colour |
| `navy-2` | #0B2A5E | Raised Navy | Panels and cards on navy |
| `gold` | #D9B562 | Flat Gold | Gold on navy: rules, labels, buttons, one-colour logo |
| `gold-ink` | #8F6C1C | Antique Gold | Gold on light grounds: italic emphasis, labels, light-ground logo |
| `white` | #FFFDF9 | Warm White | Light ground, text on navy |
| `paper` | #F6F1E6 | Parchment | Alternate light ground, print stock tone |
| `ink-soft` | #4A5873 | Soft Ink | Secondary text on light |
| `line` | #E6DCC6 | Hairline | Dividers on light |

The **metallic gold** of the logo is a vertical gradient of 29 stops. Its four anchor colours are `gold-highlight` #FFE399 (top), `gold-core` #CBA460 (body), `gold-shadow` #8D5A1C (the dark band) and `gold-glow` #E9AA53 (lower edge). It lives inside the logo files. Don't rebuild it for type or shapes; if a tool cannot show the gradient, use `gold-core` or `gold`.

## Proportion

About **60% navy, 30% white or paper, 10% gold.** A navy-led piece (thumbnail, sign) uses white for text and gold for one or two touches. A white-led piece (website section, Sunday slide, letter, bulletin) uses navy for text and `gold-ink` for one or two touches. Gold is never a large flat background.

## Text pairs that pass

Ratios are WCAG 2 contrast. 4.5:1 is the minimum for body text; 3:1 for text at 24px or larger (or 19px bold).

| Text | On | Ratio | OK for |
| --- | --- | --- | --- |
| `navy` | `white` | 16.9:1 | Everything |
| `navy` | `paper` | 15.2:1 | Everything |
| `white` | `navy` | 16.9:1 | Everything |
| `white` | `navy-2` | 13.7:1 | Everything |
| `gold` | `navy` | 8.8:1 | Everything |
| `gold` | `navy-2` | 7.1:1 | Everything |
| `ink-soft` | `white` | 7.0:1 | Everything |
| `ink-soft` | `paper` | 6.4:1 | Everything |
| `gold-ink` | `white` | 4.8:1 | Body text and up |
| `gold-ink` | `paper` | 4.3:1 | **Large text only** (24px, or 19px bold); labels on paper should be `navy` or bold and larger |

## Pairs to avoid

| Pair | Ratio | Why |
| --- | --- | --- |
| `gold` on `white` or `paper` | 1.9:1 | Unreadable. Use `gold-ink`. |
| `gold-ink` on `navy` | 3.5:1 | Muddy. Use `gold`. |
| Metallic gold logo on `white` | under 1.5:1 at the top | Washes out. Use the antique gold or navy lockup. |
| Any text on gold fills larger than a button | | Gold is a highlight, not a ground. |

## Photo overlays

Over photographs, lay navy from `overlay-photo` (0.78) on the text side to 0 across the image, as the website hero does: `linear-gradient(90deg, rgba(1,26,64,.78) 0%, rgba(1,26,64,.45) 42%, rgba(1,26,64,0) 70%)`. For text at the bottom, run it from the bottom edge up. White and gold text on the darkest part of that overlay passes contrast.

## Print and physical colour

Screens and paper show colour differently, so match by eye on a printed proof, never by numbers alone.

| Colour | Spot (nearest match) | Notes |
| --- | --- | --- |
| `navy` | Pantone 282 C | Ask the printer to match the proof to #011A40. On uncoated stock, navy prints lighter: approve a hard proof. |
| `gold` | Pantone 7407 C, or metallic Pantone 871 C | Use metallic ink or gold foil for premium pieces (invitations, business cards, signage letters). |
| `gold-ink` | Pantone 7407 C darkened (ask the printer) | For gold text on light stock when foil is not used. |
| `paper` | A warm, natural or cream stock | Prefer printing on cream stock to printing a cream tint. |

For embroidery choose the thread closest to the Pantone above (a navy and a metallic or old-gold thread). For vinyl and signage, take the hex values and a printed swatch to the supplier and approve a sample.

## Series and seasonal accents

A sermon series or season (Christmas, Easter) may add **one** accent colour for its own artwork, as long as navy, white and the gold logo stay. Pick an accent that is muted and passes 3:1 against navy. See *Sermon series*.
