# YouTube

YouTube is where most people meet our teaching first, and the website's Teachings page is built from it automatically. The look below is the one established with the Grace for Grace series (The Scapegoat, The Sin Offering, Language of Righteousness): keep every new sermon in it.

## Video titles (the website depends on this)

**Title (Main Scripture) | Series Name Series | House of Living Bread**

- Language of Righteousness (Romans 10) | Grace for Grace Series | House of Living Bread
- The Sin Offering (Leviticus 16) | Grace for Grace Series | House of Living Bread

Rules:

- The sermon title is **exactly the title on the sermon's intro card**. Don't invent a hook instead.
- Write "Grace for Grace **Series**", never "Part 2". A one-off message drops the series: *Title (Scripture) | House of Living Bread*.
- Under YouTube's 100-character limit, with the sermon title in the first 60 characters.
- The website reads the scripture from the brackets and the series from the second part, so keep the pipes and brackets exactly.

## Thumbnails: four layouts (Edition 02)

The old "sermon stage" look (radial blue glow, halo, light specks) is retired. Thumbnails now use one of four layouts. Each series picks one layout and keeps it every week, so the series reads as a set. Source files are in `templates/` (see `templates/README.md`); finished examples are `templates/yt-a.jpg` to `yt-d.jpg`.

| Layout | Use it for | Build |
| --- | --- | --- |
| **A · The table** | Most Sunday messages | `paper` ground. Navy disc (640 px) on the right ringed by the twelve-seat table in `gold`, one seat filled. Pastor Umesh cut out, standing in the disc. Italic gold word (`gold-ink`, Playfair 400 italic, 170 px) above the rest of the title (Playfair 600, 82 px, `navy`). |
| **B · Night** | Short, strong titles (one big word) | `navy` ground with a faint table ring (`#1C3A6E`). Small roman word (64 px) over one huge italic gold word (184 px). Speaker cut-out on the right. |
| **C · Series key art** | Week one and the final week, playlist cover | `paper`, type only. The series name set huge in Playfair 500 with the joining word in an italic gold disc (e.g. *Grace* **for** *Grace*), the series verse in small italic. |
| **D · Story** | Testimonies, baptisms, special Sundays | A navy duotone photo, faded to solid `navy` on the left, title in `paper` with the first words in italic. |

**Every layout:** 1280 x 720 · series and part as a `label` top left (`GRACE FOR GRACE · PART 4`) · title five words at most, exactly **one italic word** · `holb-monogram-navy.svg` (on paper) or `holb-monogram-flat-gold.svg` (on navy), 118 px wide, bottom left, then a 2 px rule and the scripture as a `label` · keep the bottom-right 160 x 90 clear for YouTube's time badge · check it at 168 x 94 px.

**Never:** arrows, red circles, emoji, glows, lens flares, stretched or tilted logos, or the old raster logo.

## Descriptions

In this order:

1. **Hook** (2–3 sentences): a question or a strong claim, naming *Pastor Umesh* and *the Grace for Grace series*, and what the message shows.
2. **Key verse** in quotes, KJV, with the reference: "For with the heart man believeth unto righteousness..." — Romans 10:10 (KJV)
3. **IN THIS MESSAGE**: four or five bullets (•), with references.
4. **Previous message** in this series, with its title and link (the first in a series links to the next).
5. **SCRIPTURES**: every reference, separated by " · ".
6. **CHAPTERS** from the captions, starting 00:00, short Title Case labels; illustrations named (*Illustration: The File Transfer*); announcements get their own chapter.
7. **Three hashtags** (only three show): #SermonTitleNoSpaces #BookChapter #HouseOfLivingBread.

Leave out *About* and *Connect* sections until the channel can add links.

**Tags:** about 12, comma-separated: House of Living Bread, Pastor Umesh, the sermon title, topic phrases, Book chapter sermon, Grace for Grace, church in Vancouver.

## Before you publish

- **Ending:** cut mid-sentence or mid-prayer? Trim in YouTube Studio.
- **People on camera:** anyone called up by name agrees to the video going public.
- **Personal remarks** (travel, family) the pastor may not want public.
- **Time-sensitive announcements:** trim, or give them a chapter.
- **Music:** "[music]" gaps over speech, and any commercial track (Content ID).
- **Settings:** Not made for kids, language, recording date, the series playlist, and the previous video's end screen pointed to the new one.

## Channel art

| Asset | Size | Content |
| --- | --- | --- |
| Profile picture | 800 x 800 | `holb-icon-square.svg` exported to PNG |
| Banner | 2560 x 1440 | `navy` ground with faint table rings at both edges; the gold lockup, a gold hairline and *An open table.* with SUNDAYS 10 A.M. · VANCOUVER, all inside the middle 1546 x 423 safe area. See `templates/yt-banner.jpg`. |
| End screen | Last 20 s | `navy`; *Keep listening.* with the italic word in `gold`; slots for the next message and the playlist. See `templates/yt-end.jpg`. |
| Lower third | 5 s, 10 s in | A `paper` card with a 8 px `gold` edge, bottom left: name in Playfair 38 px, series and scripture in a `gold-ink` label. See `templates/lower.jpg`. |
| Watermark | 300 x 300 PNG under 1 MB | `holb-youtube-watermark.png` |

## Playlists

One playlist per series, named exactly as in the titles (*Grace for Grace*), in order, with the series art as cover. Each video's end screen points to the next message.
