# Queen of Tarts

Website for Queen of Tarts, an Irish café and bakery in Docklands, Dublin.

It is a static site: plain HTML, one CSS file and one JavaScript file. There is no framework, no library and no build step. What is in this repository is exactly what gets published.

Built with the help of [Claude Code](https://claude.com/claude-code), Anthropic's AI coding assistant.

## Pages

| File | Page |
|---|---|
| `index.html` | Home: opening video, stacked cards, social banner |
| `products.html` | Our products, by category |
| `services.html` | Custom orders, events and catering |
| `about.html` | Meet our Queen (Kate Griffin) |
| `contact.html` | Request form, address, opening hours, phone and map |

## Folders

```
assets/
  css/style.css   all styles
  js/main.js      all behaviour
  fonts/          Roboto and Yeseva One (SIL Open Font License, see OFL.txt)
  images/         photos (.webp), logo, icons, hero videos
```

## Run it locally

Any static server will do. From the project folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening the files directly (`file://`) also works. The browser will warn about the font preloads, but the fonts still load.

## Publishing

The site is published by Cloudflare Pages, connected to this repository. Every push to `main` is published automatically, usually in about a minute. Pages settings: no framework, no build command, output directory `/`.

## Editing

**Shared parts.** The `<head>`, header, footer, cookie banner and privacy dialog are repeated in all five pages, because a static site has no includes. When you change one of them, make the same change in every page.

**Colours.** The brand palette lives at the top of `style.css` as variables (`--red`, `--wine`, `--cream`, `--beige`, `--beige-dark`, `--grey`). Change the colour there, not in individual rules.

**Breakpoints.** Styles are written for phones first. Larger screens are adjusted at `600px` (tablets), `900px` (desktop layout, fixed menu, stacked cards) and `1200px` (wide screens).

**Images.**
- Use `.webp` and give every `<img>` its real `width` and `height`, so the page does not jump while loading.
- Below the first screen, add `loading="lazy"`.
- Large photos also have a 640px copy (`name-640.webp`, some also `name-900.webp`), listed in `srcset`, so phones download less.
- If you replace a photo, replace its smaller copies too.

**Video.**
- `hero.mp4` (1920×1080) is the desktop video.
- `hero-phone.mp4` (1280×720) is the same video, lighter, for phones, where the video is cut short so the first card shows down to its ornament.
- `hero-mobile.mp4` is a vertical crop for portrait tablets.
- `hero-poster.webp` shows while the video loads.
- The page picks the video with the `media` attribute on `<source>`.

## How things work

**Stacked cards (Home).**
- From 900px wide, the Home cards pin with CSS `position: sticky` and slide over each other.
- The small tilt and shrink while scrolling are CSS scroll-driven animations. `main.js` only works out where each card pins, once on load and again when the window is resized, and passes it to the CSS. Browsers without scroll-driven animations show the cards stacking without the tilt.
- The effect is switched off on smaller screens and for visitors who ask their system to reduce motion.

**Request form.**
- The form is sent with Web3Forms. Messages go to the email address registered with the access key in `index.html` and `contact.html`.
- The key is public by design.
- The form is sent in the background and shows a status message, so the visitor stays on the page.

**Cookies and map.**
- The site stores only the visitor's cookie choice, in `localStorage`. It sets no advertising or analytics cookies.
- The Google map on the Contact page loads only after the visitor accepts cookies.
- "Manage Cookies" in the footer reopens the banner.

**Accessibility.**
- The site has a skip link and a visible focus ring.
- The product tabs work with the arrow, Home and End keys.
- The video has a pause button and does not play for visitors who ask to reduce motion.
- Keyboard focus that lands on a covered card scrolls that card back into view.

## Still to do before launch

Every item is marked `PLACEHOLDER` in the HTML. To find them all, search for that word.

- **Social links:** the Instagram, TikTok and Facebook bubbles in `index.html` need real URLs. Remove `data-placeholder` once the URL is in place.
- **Phone:** the number on the Contact page is fictitious.
- **Address:** only "Docklands, Dublin" is shown. Add the full address.
- **Link previews:** in every page, `og:image` must become a full URL (`https://your-domain/assets/images/og-image.jpg`) once the domain is known.
- **Form:** send one real test request and check that it arrives.
