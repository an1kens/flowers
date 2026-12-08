# Flowers

Grow a bouquet with your hands. Your webcam feed fills the screen and a bouquet
of hand-drawn flowers grows over it:

- **Left hand:** spread your thumb and index finger apart to grow the stems.
- **Right hand:** spread them to make the flowers bloom.

There are ten flowers (lily, iris, cherry blossom, tulip, rose, peony, dahlia,
magnolia, sunflower, orchid) plus a mixed Garden bouquet. Everything is drawn
in code on a canvas, with no images.

**Live:** https://an1kens.github.io/flowers/

## No camera?

It works without one. Drag on the screen: up grows the bouquet, right makes it
bloom. On a desktop the scroll wheel also blooms, and the arrow keys work too.
Until you interact, the bouquet plays a short demo on its own.

## Keys

| Key | Does |
| --- | --- |
| Tab / 1–9 / 0 | Next flower / pick a flower / Garden |
| r | Fold the bouquet back down |
| h | Swap which hand grows and which blooms |
| m | Latch mode: flowers stay open when you relax your hand |
| [ / ] | Make blooming more / less sensitive |
| d | Show tracking debug info |

## Run locally

It's a static site with no build step:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Camera access needs `localhost` or HTTPS.

Hand tracking uses MediaPipe's HandLandmarker (`@mediapipe/tasks-vision`),
loaded from a CDN.

## Releasing

Before committing a change that will be deployed, run:

```bash
python3 tools/bump-version.py
```

It gives every script a fresh version tag in `index.html`, so returning
visitors don't get a mix of cached old files and new ones.
