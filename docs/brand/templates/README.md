# Templates (Edition 02)

Finished examples of every template in the brand book, as JPG, plus the HTML source to make new ones.

| File | What it is | Size |
| --- | --- | --- |
| `yt-a.jpg` to `yt-d.jpg` | Thumbnail layouts A (table), B (night), C (series key art), D (story) | 1280 x 720 |
| `yt-banner.jpg`, `yt-end.jpg`, `lower.jpg` | Channel banner (shown at half size), end screen, lower third | 1280 x 720 |
| `ig-sunday`, `ig-message`, `ig-verse`, `ig-word`, `ig-family`, `ig-christmas` | Feed posts | 1080 x 1350 |
| `car-1` to `car-3` | Sunday recap carousel | 1080 x 1350 |
| `story.jpg` | Story | 1080 x 1920 |
| `screen.jpg` | Sunday welcome slide, parchment ground | 16:9 (shown at the screen's ratio) |
| `slide-lyric.jpg`, `slide-verse.jpg` | Sunday lyric and scripture slides, parchment ground | 1920 x 1080 |
| `banner.jpg`, `shelter.jpg` | Street banner and bus shelter ad | print artwork, shown small |

The product and signage photos in `../mockups/` were generated for the brand book with the real logo files applied. They show how merch should look; ask the printer for their own proof before ordering.

## Making a new one

1. Open `source/templates.html`, find the template by its `id` (for example `yt-a`), and change the words: series label, title (keep exactly one word in `class="it"` for the italic), scripture.
2. To swap the speaker photo, replace `source/img/umesh.png` with a new cut-out (transparent PNG, chest up, facing left).
3. Run `node docs/brand/templates/source/render.mjs yt-a 1` (use `2` for double size). The PNG lands in `source/out/`.

`lib.js` draws the table ring (`data-ring`) and the seal (`data-seal`). Logos are read from `../logos/`. `source/img/hands.jpg` is a generated stand-in photo: replace it with church photography when we have it.
