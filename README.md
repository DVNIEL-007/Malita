# Malita — Our Little Universe

A cinematic, mobile-first love letter website. Made by Hunter, for Malita.

## What's inside

```
(repo root)            ← the whole website, served by GitHub Pages
  index.html
  favicon.svg
  css/styles.css
  js/config.js         ← EDIT THIS: every name, message, date, caption, photo and the song
  js/app.js            ← behaviour (opening, music player, gallery, envelope, replay…)
  images/              ← colour-graded photos (640 / 1080 / 1600px WebP + blur placeholders), icons, link-preview image
  audio/best-part.mp3  ← your song (re-encoded to 160 kbps so it loads fast on mobile data)
source-photos/         ← your untouched original uploads (not deployed)
```

No build step and no dependencies. Open `site/index.html` through any static host and it works.

## Editing

Everything personal is in `site/js/config.js`:

- **Messages**: change any string.
- **Gallery order**: reorder the `gallery` array.
- **Where photos appear**: `placement` (opening background, The Beginning, The Yes, Next Chapter, Finale).
- **Captions / alt text**: inside `photos`.
- **Gallery layouts** are picked automatically from each photo's shape. To force one, add `layout: "full" | "wide" | "offset" | "overlap" | "inset"` to a photo.
- **Adding a photo**: put `<id>-640.webp`, `<id>-1080.webp` and `<id>-blur.webp` (a ~24px-wide copy) in `images/`, then add an entry to `photos` with its width/height and `sizes: [640, 1080]`.
- **Song**: replace `audio/best-part.mp3` and update `song`.

## Deploying (free, one link)

**Netlify Drop (easiest, ~1 minute):** go to https://app.netlify.com/drop, sign in, and drag the `site` folder onto the page. You get a link like `something.netlify.app`. Rename it under *Site configuration → Change site name* (e.g. `malita-and-hunter`).

**Cloudflare Pages:** Workers & Pages → Create → Pages → *Upload assets* → drag the `site` folder.

**Vercel:** `npx vercel deploy site` (needs the Vercel CLI and a login).

Size: about 5.8 MB in total (song ≈ 4.2 MB, photos ≈ 1.5 MB). That's far below every free tier's limit (Netlify/Cloudflare/Vercel allow 25 MB+ per file). Photos load progressively, and the song only starts downloading when she taps **Enter our little world**.

The site is marked `noindex`, so search engines won't list it. Only people with the link can find it.

## Notes

- Music never autoplays. It starts when she taps the Enter button. If her browser still blocks it, a "Tap to start our song" prompt appears.
- If the song can't load, the story still works and a gentle note says so.
- "Reduce motion" settings on her phone are respected.
- Fonts (Cormorant Garamond, Manrope, Allura) load from Google Fonts.
- The song is a commercial track. Keep the link private (just between you two) rather than posting it publicly.
