# Habit Tracker

A clean, mobile-first habit tracker **mockup**. HTML / CSS / vanilla JS, with GSAP for snappy
micro-animations. Data persists in your browser via `localStorage` — no backend, no build step.

## Features
- Add habits (name only — icon and color auto-assigned, tap the icon to cycle)
- Tick off a habit for today (animated check, streak bump, progress fill, confetti on 100%)
- Per-habit current streak + 7-day history strip
- Delete habits
- Responsive down to phone sizes; respects `prefers-reduced-motion`

## Run locally
Any static server works, e.g.:
```
npx serve .
```
(or just open `index.html` — though ES/features are happiest over `http://`).

## Deploy (Vercel)
Static site — Vercel auto-detects and serves `index.html` at the root. Push this repo to GitHub
and import it in Vercel (or deploy directly). No build command or output directory needed.

## Data
Stored under the key `habit-tracker-v1` in `localStorage`. Clearing site data resets it.
