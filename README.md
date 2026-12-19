# Purr-fect Match

Search adoptable pets near a US city or ZIP, save the ones you want, and contact the rescue.

![Search results on Purr-fect Match](assets/img/screenshot.jpg)

**Live demo:** [halliecalhoun.github.io/Purr-fect-Match](https://halliecalhoun.github.io/Purr-fect-Match/)

## Features

- Search by city or ZIP, such as San Diego, CA or 92109, and a radius of 10, 25, 50, or 100 miles
- Sort by closest or newest. Each pet shows when it was posted, an age from the birth date when the shelter sent one, and the shelter's city
- Quick look and a profile with the full posted date, shelter contact, an adoption link, and a map
- Save favorites on this device, share a pet, and optionally use your location to fill a ZIP
- Phone layout: bottom tabs, a filters sheet, and load-more results
- Offline and API failures stay on the page, with a fallback to open-data listings

## Tech stack

- HTML, CSS, and JavaScript
- [RescueGroups](https://rescuegroups.org) for US adoptable pets. The public read-only key is in `assets/js/api.js`
- [Petnecto](https://petnecto.com) for Zaragoza, Taiwan, King County, and Montgomery County
- [OpenStreetMap](https://www.openstreetmap.org/copyright) for the shelter map
- Capacitor for the iOS app. See [APP_STORE.md](APP_STORE.md). App Store screenshots are in [app-store/](app-store/)
- GitHub Pages

## Run locally

Node 18 or newer.

```bash
npm install
npm start
```

Open [http://localhost:8000](http://localhost:8000).

```bash
npm test
npm run cap:sync
```

Privacy policy: [privacy.html](privacy.html).

## Deploy

GitHub Pages is already publishing `master` with GitHub Actions. Each push to `master` updates [the live site](https://halliecalhoun.github.io/Purr-fect-Match/).

## Authors

Hallie Calhoun, Alfred Chan, Christopher Celestino, and Victoire Baron.
