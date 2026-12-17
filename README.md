# Short-form editor portfolio

A one-page static site: plain HTML, CSS and JS, no build step. Deploys to Cloudflare Pages as-is.

```
index.html   page markup
styles.css   all styles
app.js       clip grid, filters, video facade, copy-email, form
clips.json   your portfolio clips (edit this, not the HTML)
_headers     Cloudflare security and cache headers
```

Live at https://notjulzz.github.io/portfolio/ (GitHub Pages, repo notJulzz/portfolio, main branch, root folder).

## 1. Preview locally

The clip grid loads `clips.json` with `fetch`, which browsers block on `file://`. Run a small local server from this folder instead:

```
python -m http.server 8080
```

or `npx serve .`, then open http://localhost:8080.

## 2. Add clips to `clips.json`

**Self-hosted video (what the site uses now):** put a compressed MP4 and a cover JPG in `media/`, then add an entry with `"video": "media/name.mp4"` and `"poster": "media/name.jpg"`. Keep each MP4 well under 25 MB, Cloudflare Pages' per-file limit. The current files were made with:

```
ffmpeg -i in.mp4 -vf scale=720:-2 -c:v libx264 -crf 27 -preset slow -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart media/name.mp4
ffmpeg -ss 0.8 -i in.mp4 -frames:v 1 -vf scale=540:-2 -q:v 4 media/name.jpg
```

**Or a YouTube Short:**

1. Upload each clip to YouTube as a Short and set visibility to **Unlisted** (it can still be embedded, but won't show on your channel).
2. Copy the 11-character video ID from the link. In `https://youtube.com/shorts/abc123XYZ_-`, the ID is `abc123XYZ_-`.
3. Add or edit an entry:

```json
{
  "id": "clip-07",
  "youtubeId": "abc123XYZ_-",
  "title": "The one habit that doubled our output",
  "clientOrShow": "The Growth Show · Ep. 42",
  "category": "Podcast",
  "duration": "0:48",
  "note": "Pattern-interrupt hook in first 1.5s + kinetic captions"
}
```

- Order in the file is the order on the page.
- `category` and `duration` show as small labels on the card; leave them `""` to hide them.
- Optional `"poster": "posters/clip-07.jpg"` uses your own 9:16 cover image instead of the YouTube thumbnail (YouTube's thumbnail for Shorts is 4:3 and gets cropped).
- Entries still set to `REPLACE_WITH_YT_ID` show a placeholder card.

Videos are never loaded until someone presses play; only then is a `youtube-nocookie.com` iframe added.

## 3. The inquiry form (FormSubmit)

The form posts to `https://formsubmit.co/ajax/julianlim313@gmail.com`, which emails each inquiry to that address. No key or server is needed.

The first time it is used, FormSubmit doesn't deliver the message. Instead it emails an **Activate Form** link to that address. Click it once, and every inquiry after that arrives in the inbox.

## 4. Deploy to Cloudflare Pages

**Drag and drop:** Cloudflare dashboard → Workers & Pages → Create → Pages → Upload assets → drop this folder.

**From Git:** push this folder to a GitHub repo, then Create → Pages → Connect to Git. Use:

- Framework preset: None
- Build command: (leave empty)
- Build output directory: `/`

**CLI:**

```
npx wrangler pages deploy . --project-name=your-portfolio
```

`_headers` is picked up automatically and adds `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin` to every page.
