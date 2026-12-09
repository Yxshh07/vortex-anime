<div align="center">

# 🌀 VortexAnime

**Ultra-Fluid, Transparent Glassmorphism Anime Streaming & Discovery Hub**

[![Live Demo](https://img.shields.io/badge/Live%20Site-GitHub%20Pages-8b5cf6?style=for-the-badge&logo=githubpages&logoColor=white)](https://yxshh07.github.io/vortex-anime/)
[![GitHub Repo](https://img.shields.io/badge/Repository-Yxshh07%2Fvortex--anime-06b6d4?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Yxshh07/vortex-anime)
[![Auto Sync](https://img.shields.io/badge/Workflow-Auto--Sync%20Enabled-10b981?style=for-the-badge&logo=githubactions&logoColor=white)](.github/workflows/auto-sync-anime.yml)
[![Zero Build](https://img.shields.io/badge/Stack-HTML5%20%7C%20CSS3%20%7C%20Vanilla%20JS-f59e0b?style=for-the-badge)](#%EF%B8%8F-project-structure)

**[Launch Live Website →](https://yxshh07.github.io/vortex-anime/)**

</div>

---

## ✨ Highlights

- **Fluid Glassmorphic Design** — Deep dark comfy palette with animated ambient glow blobs, frosted-glass panels (`backdrop-filter`), and responsive layouts for desktop, tablet, and mobile.
- **Official Posters & Metadata** — Powered by **AniList** & **TVMaze** with high-resolution official posters, banners, studio info, ratings, genres, and character cast with voice actors.
- **Structured Info Panel** — Clicking any anime opens an ordered, scrollable modal:
  1. **Independent Video Player** (Official Trailer & Free Episode Playback)
  2. **Anime Details** (Poster, Rating, Release Year, Genres, Summary, & Cast)
  3. **Season Switcher** (Exact season count per series via dropdown & quick pills)
  4. **Serial Episode List** (Numbered episodes with title, runtime, air date, & synopsis)
- **Independent In-Site Video Player** — Plays official trailers and free YouTube anime streams (such as **Muse Asia** official playlists) directly inside the website without opening external tabs, featuring:
  - Play/Pause (`Space` / `K`), `-10s` / `+10s` (`←` / `→`), **Skip Intro (`+85s`)**, & Previous/Next Episode
  - Interactive progress scrubber, volume slider & mute (`M`), Subtitles/CC overlay, Theater Mode, & Fullscreen (`F`)
  - In-player **Settings Gear** for playback speed (`0.5x`–`2.0x`), quality, audio/sub track switching, auto-play next episode, and ambient glow
- **Smart Catalog Filtering** — Filter by **Category / Genre**, **Audio / Language** (`Japanese Sub`, `English Dub`, `Hindi Dub`, `Dual Audio`), **Release Year** (`2026` through `Classics`), **Free Streams**, and live search across titles, genres, and cast.
- **Website Settings & Official Auto-Sync** — Compact gear icon right beside the search bar opens site transparency controls, fluid glow toggles, default language preferences, and a live **Auto-Fetch & Add** workflow.
- **Direct Social Contact** — Quick-redirect pills for **WhatsApp**, **Instagram**, and **YouTube** in both the header and footer.

---

## 🤖 Automated Catalog Sync

VortexAnime includes two ways to add anime from official sources without manually editing files:

1. **In-Browser Auto-Importer** *(Settings Gear beside Search Bar → Auto-Add & Sync Workflow)*
   - Enter any anime title or AniList URL (plus an optional free YouTube video/playlist URL) to fetch its official poster, trailer, summary, cast, seasons, and serial episodes live.
   - Use **Sync Free YouTube Catalog** to import verified free official YouTube releases, or **Export Updated `anime-data.js`** anytime.
2. **GitHub Actions Scheduled Workflow** ([`.github/workflows/auto-sync-anime.yml`](.github/workflows/auto-sync-anime.yml))
   - Runs automatically every Monday at `06:00 UTC` via [`scripts/auto_sync.py`](scripts/auto_sync.py), or on-demand from the **Actions** tab (`Run workflow`) with optional `anime_title` and `youtube_playlist_id` inputs.

---

## 🗂️ Project Structure

| File / Folder | Purpose |
| --- | --- |
| [`index.html`](index.html) | Main layout, filter controls, Info Panel modal, Independent Player shell, and Settings hub |
| [`style.css`](style.css) | Fluid animations, glassmorphism theme, responsive grid, player & modal styling |
| [`script.js`](script.js) | Filtering engine, YouTube IFrame Player API controller, Settings & live Auto-Sync logic |
| [`anime-data.js`](anime-data.js) | Pre-fetched official anime catalog (posters, trailers, cast, seasons, & episode synopses) |
| [`scripts/auto_sync.py`](scripts/auto_sync.py) | Python automation script querying AniList, TVMaze, and official YouTube RSS feeds |
| [`.github/workflows/auto-sync-anime.yml`](.github/workflows/auto-sync-anime.yml) | Scheduled & manual GitHub Actions workflow for automated catalog updates |

---

## 🚀 Run Locally

Clone the repository and start any static HTTP server:

```bash
git clone https://github.com/Yxshh07/vortex-anime.git
cd vortex-anime
python -m http.server 8080
```

Then open **[http://localhost:8080](http://localhost:8080)** in your browser. *(Using an HTTP server instead of `file://` ensures the YouTube IFrame Player API runs with full custom controls.)*

---

<div align="center">

Made with fluid glassmorphism • **[Visit Live Site](https://yxshh07.github.io/vortex-anime/)**

</div>
