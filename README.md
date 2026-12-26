<img src="web/logo.svg" width="56" alt="">

# Cosmira

A working model of the solar system that you turn by hand. Drag Earth around the Sun and the date changes with it, along with the planets, six comets and every asteroid that NASA calls potentially hazardous.

**[Open Cosmira](https://sushan-adhikari.github.io/Cosmira/)**

![The inner planets on 26 December 2026 inside a ring of months, with Earth pointing at December](screenshot.png)

## How to use it

- **Drag** Earth, or the ring of months, to move through time. Drag Jupiter and time moves at Jupiter's pace. You can also press **Play**, type a date, or use the arrow keys.
- **See as far as** Mars, Jupiter or Neptune.
- **Select** any planet, comet or named asteroid to see its path, its distance and a short note.
- **Days worth a visit** jumps to real events, such as Apophis passing 38,000 km from Earth's centre on 13 April 2029.
- **Six questions** is a quiz. After each answer, "Show me" sets the model to show why.

## How right is it?

The orbits come from NASA's Jet Propulsion Laboratory, one set a year from 2000 to 2066 for each planet, comet and named asteroid. The page works out the positions in between by solving Kepler's equation. `make test` compares the result with positions that JPL's Horizons system gives for dates about halfway between those sets, where the error is largest:

| | Checks | Usually off by | At most |
|---|---|---|---|
| Planets | 64 | 9,500 km | 72,000 km (Saturn, 2060) |
| Named asteroids | 432 | 13,000 km | 1,050,000 km (Nereus, 2060, just after it passes Earth) |
| Comets | 48 | 24,000 km | 356,000 km (Churyumov-Gerasimenko, 2020) |

For comparison, Earth is 150 million km from the Sun, so even the largest error is less than 2 pixels on the closest view.

- Each of the 2,503 asteroids without a name has only one set of elements, from June 2026. Their positions get less exact the further you go from that year, and I have not measured by how much.
- Sizes are not to scale. Distances between the orbits are.
- The model ignores Earth's pull on asteroids that come very close. For the exact moments of those visits the page shows JPL's own distance.

## Run it yourself

```bash
git clone --depth 1 https://github.com/Sushan-Adhikari/Cosmira && cd Cosmira
make serve    # http://localhost:8018, needs only Python 3
make test     # needs Node 20 or newer
make data     # downloads the orbits again from JPL, a few minutes
```

There is nothing to install or build. `web/orbit.js` holds the astronomy, `web/app.js` the page, and `tools/fetch.py` says exactly which data is used.

## The hackathon version

We made the first Cosmira at the NASA Space Apps Challenge in Nepal, on 5 and 6 October 2024. It is in [`legacy/`](legacy). Looking at it again two years later:

- The planets moved in plain circles that did not follow any date.
- A small neural network guessed which asteroids were hazardous. Its 100% accuracy came from 37 test asteroids. Only 11 of all 185 in the data were hazardous, so always answering "no" would have scored about 94%. There was also nothing to predict, because hazardous is defined by a rule: the orbit comes within 0.05 au of Earth's, and the brightness (H) is 22 or brighter. Of the 2,557 asteroids on NASA's list today, 2,525 meet that rule exactly and the other 32 are slightly fainter.
- The quiz stopped at the third question, because of a bug.
- The comet page gave Hale-Bopp a period of 2,533 days. It is about 2,400 years.

## Credits

Santosh Yadav, Sushan Adhikari, Sunidhi Sharma and Rista Shrestha made the 2024 version. Sushan Adhikari rebuilt it in December 2026. Orbits, close approaches and test positions: NASA/JPL [Small-Body Database](https://ssd.jpl.nasa.gov/tools/sbdb_query.html) and [Horizons](https://ssd.jpl.nasa.gov/horizons/). This is a student project and is not connected to NASA.
