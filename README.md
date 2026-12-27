<img src="public/media/logo.webp" width="72" alt="">

# Cosmira

Explore the solar system in the browser: a moving 3D model, a page for every planet with its sound, and a quiz. We made it at the NASA Space Apps Challenge in Nepal in October 2024, where it won the People's Choice Award.

**[Open Cosmira](https://sushan-adhikari.github.io/Cosmira/)**

![The 3D view: planets on their orbits around the Sun, with Earth's speed](screenshot.png)

## How to use it

- **Explore** shows the planets moving around the Sun. Choose one at the bottom. On the right, switch between 3D and 2D, zoom in on the chosen planet, and compare **speed**, **size** or **distance**. There is also music.
- **Spaces** has a page for the Sun, each planet and comets, with a NASA photo, the main facts and a sound. On the Earth page you can decide which asteroids are hazardous and check any other asteroid.
- **Quiz** has eight questions and two minutes on the clock.
- **Real orbits** shows where everything really is on any day from 2000 to 2065. Drag Earth around the Sun to change the date.
- **How it works** lets you play with an orbit, shows how Kepler's equation is solved guess by guess, and explains when an asteroid counts as hazardous.

| A planet page | Real orbits |
|---|---|
| ![Jupiter, with facts and a button to listen](docs/jupiter.png) | ![The inner planets inside a ring of months](docs/real-orbits.png) |

## Run it yourself

You need Node 22.12 or newer.

```bash
git clone --depth 1 https://github.com/Sushan-Adhikari/Cosmira && cd Cosmira
npm install
npm run dev      # then open http://localhost:4321/Cosmira/
npm test         # checks the orbits against NASA/JPL
npm run build    # writes the finished site to dist/
```

The site is made with [Astro](https://astro.build) and plain CSS and JavaScript. Every push to `main` is tested, built and published by GitHub Actions.

```
src/pages/            Home, Explore, Spaces, Quiz and How it works
src/data/space.ts     the texts and facts
src/style.css         the 3D model
public/orbits/        draws Real orbits (src/pages/orbits.astro); orbit.js has the astronomy
tools/                download orbits from JPL, cut the planets out of NASA's photos
legacy/               the neural network from 2024
```

## How right are the real orbits?

The orbits come from NASA's Jet Propulsion Laboratory, one set a year for each planet, comet and named asteroid. The page works out the positions in between by solving Kepler's equation. `npm test` compares the result with positions from JPL's Horizons system for dates about halfway between those sets, where the error is largest:

| | Checks | Usually off by | At most |
|---|---|---|---|
| Planets | 64 | 9,500 km | 72,000 km (Saturn, 2060) |
| Named asteroids | 432 | 13,000 km | 1,050,000 km (Nereus, 2060, just after it passes Earth) |
| Comets | 48 | 24,000 km | 356,000 km (Churyumov-Gerasimenko, 2020) |

Earth is 150 million km from the Sun, so even the largest error is less than 2 pixels on the closest view.

- Each of the 2,503 asteroids without a name has only one set of elements, from June 2026. Their positions get less exact the further you go from that year, and I have not measured by how much.
- The 3D model in Explore is not a map. Its planets move in circles from the same start each time, with speeds and sizes adjusted so that you can see them.

## What changed since the hackathon

I repaired the project in December 2026. The look and the pages are ours from 2024.

- **The quiz stopped at the third question** because of a bug. It now runs to the end, and every answer is a fact with an explanation.
- **Some pictures were wrong.** The one on the Uranus page was Triton, a moon of Neptune. All planets now have real NASA photos.
- **Some facts were wrong.** Hale-Bopp takes about 2,400 years to go round the Sun, not 2,533 days.
- **The neural network is gone.** It guessed which asteroids were hazardous, and scored 100% on 37 test asteroids. Only 11 of all 185 were hazardous, so always answering "no" would have scored about 94%. There was also nothing to predict: NASA defines hazardous by a rule, and the site now uses that rule. The notebook is in [`legacy/`](legacy).
- **It loads faster.** Pictures, sounds and video shrank from about 100 MB to under 10 MB, and the site needs one package instead of twelve.

## Credits

Santosh Yadav, Sushan Adhikari, Sunidhi Sharma and Rista Shrestha made Cosmira in October 2024. Sushan Adhikari repaired it and added Real orbits in December 2026. [THIRD_PARTY.md](THIRD_PARTY.md) lists the work of others that it uses. This is a student project and is not connected to NASA.
