# Ealonso95.github.io

Portfolio published at https://elonso95.github.io/, with one page per language: English at the root and Spanish in `/es/`.

## Structure

- `src/index.html`: page template. Elements with the `translate` class and a `data-key` are filled with the texts of each language.
- `data/translations.js`: texts for each language.
- `data/recommendations.json`: recommendations shown in the testimonials carousel. Each one has `name`, `linkedin` and `text`, a list of paragraphs where `""` leaves a blank line. The carousel and its indicators are generated from this list.
- `dist/` and `assets/`: styles, scripts, images and documents.
- `scripts/build.js`: generates the published site in `_site/`.

## Build

```
node scripts/build.js
```

Open `_site/` with any static server to preview it. On every push to `main`, the `Deploy site` workflow builds the site and publishes it to GitHub Pages.
