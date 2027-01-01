# PhoneBox Theme Studio

A visual, browser-based theme designer for [PhoneBox](https://github.com/ersinkoc/phonebox) custom theme packages (`api: 1`). Build cohesive dark and light themes with live previews, contrast checking, procedural SVG backdrops, bundled open-source fonts, synthesized sound cues, and guaranteed-valid `.zip` exports — no CSS required.

> **Independent community project:** PhoneBox Theme Studio is not officially affiliated with or endorsed by PhoneBox.

## Live App

Once GitHub Pages is enabled on `main` (Settings › Pages › Source: **GitHub Actions**), the studio is published at:

https://theamadman.github.io/phonebox-theme-studio/

## Features

- **Live 5-Page PhoneBox Preview** — Switch between *Home*, *System*, *AI Sessions* (including the permission alert modal), *Control Deck*, and *Desk & Extras* (Calendar, Watchlist, 3D Printer, Notes). Click any widget to jump straight to its controls.
- **Side-by-Side Dark & Light Split View** — Compare both sides of dual-mode themes simultaneously in synced live iframes (`Dark | Light | Split`).
- **Shareable `#theme=` Links** — One-click compressed URL sharing directly in the browser (no server required).
- **Mobile-Friendly Layout** — Responsive stacked layout with live preview on top and scrollable horizontal tab strip below on phones and tablets.
- **Built-In QA Toggles** — Preview *Dark / Light / Split*, *Pet* overlay, *Alert* modal, *E-Ink*, *Glass*, *Thick Sliders*, *No Shadows*, *No Motion*, simulated metric load (10–98%), and phone/tablet/browser viewports.
- **Surprise Me Generator** — One-click randomized AA-accessible dark + light themes with cohesive fonts, ornaments, backdrops, and sound cues.
- **Live Code Inspector & Install Guide** — Inspect and copy generated `theme.json`, `theme.css`, and `theme-light.css` right from the Preflight drawer, plus copyable Windows/Linux/macOS folder install paths from the `?` Install Guide modal.
- **Custom Corner Ornaments & Dial Markers** — Upload your own `.svg`, `.png`, or `.webp` corner badges and radial dial zero-markers alongside built-in procedural ornaments.
- **7 Starter Templates** — *Obsidian Studio*, *Drafting Vellum*, *Phosphor CRT*, *Guild Archive*, *Arctic Paper*, *Forge Carbon*, and *Ink & Slate*.
- **Palette & WCAG Contrast Guardrails** — One-click harmony generator + live AA contrast ratios with **Auto-Fix Contrast**.
- **Card Craft, Meters & Dials** — Configure corner radii, double-rim/beveled borders, script-free SVG corner ornaments, segmented/ticked/pill meters, radial dial tracks, and tactile button styles.
- **Bundled SIL OFL Fonts + Upload** — Includes *Share Tech Mono*, *JetBrains Mono*, *VT323*, *Doto Round*, and *Cinzel* (auto-bundled with `OFL-1.1.txt`), plus custom `.woff2`/`.ttf`/`.otf` uploads.
- **Procedural SVG Backdrops + Image Optimizer** — Generate crisp `<8 KB` SVG textures or upload PNG/JPG/WebP/SVG images (auto-resized to WebP).
- **5-Slot Sound Studio** — Audition and customize synthesized `.wav` sound cues (`tap`, `page`, `finish`, `approval`, `notify`) or upload custom `.wav`/`.ogg`/`.mp3` files.
- **Lossless `.zip` Round-Tripping** — Re-import any Studio-exported `.zip` to keep editing visually, or import external hand-crafted PhoneBox themes to inspect and tweak them.
- **PhoneBox `api: 1` Preflight Validator** — Mirrors PhoneBox's manifest, magic-byte, SVG safety, offline CSS tokenizer, Chromium 80 compatibility, and size-limit checks before you export.
- **Direct Folder Save** — In Chrome/Edge, write directly to PhoneBox's `themes/<id>/` folder.

## Installing an Exported Theme in PhoneBox

1. Click **Export .zip** in PhoneBox Theme Studio.
2. In PhoneBox, open **Settings › General › Custom themes**.
3. Click **Install .zip** and select your downloaded file.
4. Pick your theme under **Display › Theme**.

## Local Development

```bash
npm install
npm run dev      # Start local Vite dev server
npm test         # Run Vitest unit tests
npm run build    # Type-check and build dist/
```

## License

MIT
