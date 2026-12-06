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

## Thumbnails: the series layout

See the *YouTubeThumbnail* card, which rebuilds the Language of Righteousness thumbnail.

**Canvas:** 1280 x 720, JPG or PNG under 2 MB.

| Layer | Spec |
| --- | --- |
| **Background: the sermon stage** | Radial gradient, ellipse 75% x 95% centred at 74% / 46%: `stage-blue` 0%, `stage-indigo` 36%, `stage-deep` 70%, `stage-edge` 100%. |
| **Halo** | A 620 px circle of `glow-gold` behind the preacher's head (radial, clear by 70%). |
| **Light specks** | Three to six tiny gold dots (3–6 px, #FFD98A with a soft glow) scattered around the halo. Never more. |
| **Preacher** | Pastor Umesh cut out, head to waist, on the right, touching the bottom edge, about 690 px tall. Soft gold drop-shadow (`glow-gold` at 0.5) and a dark shadow under. **Flip him to face the title** if the photo faces away. Use a sharp still photo, not a video frame; the raised or open hand must be clean. |
| **Bottom fade** | 160 px from `stage-edge` at 0 to 0.55, along the bottom. |
| **Series label** | Left 76 px, `label` style at 20 px, `gold`: GRACE FOR GRACE SERIES. 18 px above the title. |
| **Title, first line** | `thumbnail-title`: Playfair Display 500, 84 px, `white`, soft dark text shadow. Small words in italic: *The* Sin, Language *of*. |
| **Title, gold word** | Playfair Display 500, 96 px, filled with the title gold gradient (`title-gold-light` 0%, `title-gold-mid` 40%, `gold` 65%, `title-gold-deep` 100%). Long words set smaller so they clear his hand. |
| **Rule** | 96 x 2 px `gold`, 18 px under the title. |
| **Scripture line** | `label` style 22 px, `white` at 88%: ROMANS 5 · ROMANS 10. |
| **Logo** | `holb-monogram-gold.svg`, 62 px tall, bottom-left at 76 / 44 px. |

**Keep clear:** the bottom-right 240 x 100 px (YouTube's duration badge).

**Logo note:** earlier thumbnails used an older raster copy of the logo with the name line, at 62 px tall. At that size the name line is about 3 px high and can't be read, and the raster has stray specks and a redder gold. Use the vector monogram from Assets → Logos from now on.

**Rules**

- Each new thumbnail starts from the latest one adjusted by hand, so positions stay consistent across the series.
- Same layout for every message in a series; only the photo, title and scripture change.
- No arrows, red circles, emoji or YouTube clichés.
- Check it at phone size (about 168 x 94 px): the title must still read.
- A new series keeps this layout and may change the label, one accent colour and the background image; see *Sermon series*.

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
| Banner | 2560 x 1440 | `navy` ground; primary lockup and *There's a seat at the table for you.* centred inside the middle 1546 x 423 safe area; *Sundays at 10 a.m.* in `label`. |
| Watermark | 300 x 300 PNG under 1 MB | `holb-youtube-watermark.png` |

## Playlists

One playlist per series, named exactly as in the titles (*Grace for Grace*), in order, with the series art as cover. Each video's end screen points to the next message.
