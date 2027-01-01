# House of Living Bread website

A small, fast website. Sermons come from YouTube automatically, so the site rarely needs touching.

## Changing church details

Everything that might change lives in one file: `src/site.config.mjs`.
Service times, address, phone, email, social links, the giving link, the pastor and the form key are all there.
Edit the value, save, and the whole site updates.

| To do this | Change this in `src/site.config.mjs` |
| --- | --- |
| Show the Give page and menu item | `giveUrl` |
| Send forms straight to the church inbox | `formKey` (free key from web3forms.com) |
| Show the pastor on the About page | `pastor` |
| Change Sunday times or the coffee and fellowship lines | `services` and `sundayFlow` |
| Change Last Friday Prayer or house group details | `gatherings` |
| Add a Christmas, New Year or other special service (shows on the home page until the day after) | `specialServices` |
| Cancel a Sunday, or move Family Sunday to another date (the home page says so, then goes back to normal) | `closedSundays` |
| Show a church phone number | `phone` |
| Add Facebook, Threads or X icons | `social` |
| Set the real web address | `url` |

Page wording lives in `src/pages/` (one file per page). Colours and fonts are at the top of `src/styles/global.css`.

## Photos and the welcome video

The photos are real pictures from Sundays, gently evened in tone; the group picture is in monochrome because it was taken in low light. The edited originals are in `photos-source/site/`.
To add or replace one, save the edited JPG there (about 2000 px on the long side), run `npm run photos`, and use its
file name in a page: `<Photo name="warm-welcome" alt="Say what is happening" />`. If someone asks to be taken down,
delete their photo there, swap the name in the pages, and run it again. Avoid close-ups of children and of people deep in prayer.
Do not use AI-made or stock pictures on these pages. The one exception, chosen by the church, is the Lions Gate Bridge in "Vancouver is for Jesus" on the home page: Adobe Stock 484062503 (free collection), coloured in our navy and gold.

The pastors' welcome video is `public/video/welcome.mp4`, with its captions in `welcome.vtt` and its cover picture in
`photos-source/site/pastors-video.jpg`. It shows on the home page and on About (`src/components/Film.astro`).

## The 3D Vancouver

The "Vancouver is for Jesus" part of the About page is a 3D flight over the real city. The home page shows a photo with a button that leads to it. What each file does, and how to change the route or refresh the map, is in `scripts/city3d/README.md`.

## Replacing the logo

Put the new square logo (mark on its navy background) at `scripts/logo-source.png` and run `npm run assets`.

## Running it

```bash
npm install
npm run dev      # preview at http://localhost:4321
npm run build    # production files go to dist/
```

Any static host works (Vercel, Netlify, Cloudflare Pages). Build command `npm run build`, output folder `dist`.

## Hosting

The site is hosted on Vercel and deploys automatically from the `main` branch of this repository.
Push a change to `main` and the live site updates about a minute later.
