# The 3D Vancouver on the About page

`src/components/CityFlight.astro` shows a 3D flight over the real city that ends at 6625 Fraser Street.

- `src/city3d/journey.js`: the camera path and its timing. `p` is the scroll position, 0 to 1. Start here to change what people see and when.
- `src/city3d/flight.js`: joins the picture to scrolling, the words and the landmark labels.
- `src/city3d/film.js`: phones and tablets. The live city needs more memory than a phone gives a web page (the browser then closes the page), so they play a film of the same flight, moved by scrolling. The film is `public/city/flight-tall.film` (upright) and `flight-wide.film` (sideways).
- `src/city3d/landmarks.js`: the landmarks modelled by hand.
- `src/city3d/city.js`, `glsl.js`: the city, light, water and lens.
- `src/city3d/street.js`: Fraser Street around the church: lamps, signals, cars, the bus, people and the gold arrows to the back entrance (`WAY` is the route, in metres).
- `src/city3d/streetglsl.js`, `crowd.js`, `closeup.js`: the road surface and lamp light, the car and people models, the leafy trees and shop windows.
- Corners, signals, stop signs, lamps, bus stops and hydrants near the church follow OpenStreetMap; a few lamps and benches fill gaps in the map. Shop fronts, cars and people are made up and carry no real names.
- `src/styles/flight.css`: words, labels and the still version.
- `public/city/vancouver.dat`: the map data, 2.6 MB, loaded only as someone scrolls near the section.
- `public/city/*.jpg`: still pictures of the first and last view, shown while it loads, when someone prefers less motion, or when their browser can't draw 3D.

Positions are metres east and north of 49.26 N, 123.10 W. The church is at (640, -3971).

## Filming the flight again for phones

Do this after any change to the city, the camera path or the place names, or phones will show the old flight:

```
node scripts/city3d/film.mjs tall /tmp/tall && python3 scripts/city3d/film.py /tmp/tall public/city/flight-tall.film 720x1280
node scripts/city3d/film.mjs wide /tmp/wide && python3 scripts/city3d/film.py /tmp/wide public/city/flight-wide.film 1152x720
```

To try it on a computer, open `/about?flight=film#city`. `?flight=3d` asks for the live city on any device.
If the browser closes the page while the flight is running, the next visit shows the still picture for a day.

## Rebuilding the map data

Only needed to refresh the map. Python 3 with pyarrow, shapely, numpy, pillow and scipy. Run in one folder with `data/` and `build/` inside:

`ov.py` (Overture Maps buildings, roads, water, parks), `dem.py` (heights), `prep.py`, `prep2.py`, `terr.py`, `prep3.py`, `fix_floating.py`, `pack.py`. The last one writes `build/vancouver.dat`.

Map data © OpenStreetMap contributors and Overture Maps Foundation. The credit on the picture must stay.
