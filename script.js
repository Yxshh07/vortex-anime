// VortexAnime Interactive Engine, Independent Player & Official Auto-Sync Workflow

const STORAGE_KEYS = {
  CUSTOM_ANIME: "vortex_custom_anime_v1",
  PREFS: "vortex_site_prefs_v1"
};

const DEFAULT_PREFS = {
  fluidGlow: true,
  transparency: "comfy",
  defaultLanguage: "all",
  autoNext: true,
  subtitlesDefault: false
};

// Curated official free-to-watch YouTube anime presets (verified Muse Asia official channels/playlists)
const OFFICIAL_FREE_YOUTUBE_PRESETS = [
  {
    title: "Tokyo Revengers",
    anilistId: 120120,
    freeYouTube: {
      provider: "Muse Asia (Official YouTube)",
      playlistSub: "PLwLSw1_eDZl3F9AGKbC7iRIGeU2XosgTy"
    }
  },
  {
    title: "The Detective Is Already Dead",
    anilistId: 128712,
    freeYouTube: {
      provider: "Muse Asia (Official YouTube)",
      videoId: "IjnFqCeRuqY",
      episodeNumber: 10
    }
  },
  {
    title: "Sasaki and Peeps",
    anilistId: 152682,
    freeYouTube: {
      provider: "Muse Asia (Official YouTube)",
      videoId: "95yHseELNhU",
      episodeNumber: 10
    }
  }
];

// Runtime Catalog & Preferences
let CATALOG = [];
let sitePrefs = { ...DEFAULT_PREFS };

// Filter State
let currentFilter = {
  category: "all",
  language: "all",
  year: "all",
  search: "",
  sort: "popular",
  freeOnly: false
};

// Active Modal & Player State
let activeAnime = null;
let activeSeasonNumber = 1;
let activeEpisodeNumber = null;
let playerMode = "trailer"; // "trailer" | "episode"
let ytPlayer = null;
let ytApiReady = false;
let ytPendingLoad = null;
let progressTimer = null;
let isPlaying = false;
let isMuted = false;
let subtitlesOn = false;

// DOM Elements
const animeGrid = document.getElementById("animeGrid");
const categoryFilter = document.getElementById("categoryFilter");
const languageFilter = document.getElementById("languageFilter");
const yearFilter = document.getElementById("yearFilter");
const searchInput = document.getElementById("searchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");
const resetFiltersBtn = document.getElementById("resetFiltersBtn");
const freeYouTubeFilterChip = document.getElementById("freeYouTubeFilterChip");
const resultsCount = document.getElementById("resultsCount");
const noResultsMessage = document.getElementById("noResultsMessage");

// Hero Elements
const heroBackdrop = document.getElementById("heroBackdrop");
const heroTitle = document.getElementById("heroTitle");
const heroDescription = document.getElementById("heroDescription");
const heroMeta = document.getElementById("heroMeta");

// Info Panel Modal Elements
const animeInfoModal = document.getElementById("animeInfoModal");
const infoModalScroll = document.getElementById("infoModalScroll");
const modalTitle = document.getElementById("modalTitle");
const modalSubtitle = document.getElementById("modalSubtitle");
const modalBadge = document.getElementById("modalBadge");
const infoPoster = document.getElementById("infoPoster");
const infoStatsPills = document.getElementById("infoStatsPills");
const infoGenresRow = document.getElementById("infoGenresRow");
const infoSummary = document.getElementById("infoSummary");
const infoCastGrid = document.getElementById("infoCastGrid");
const seasonCountBadge = document.getElementById("seasonCountBadge");
const seasonSelect = document.getElementById("seasonSelect");
const seasonPills = document.getElementById("seasonPills");
const selectedSeasonHeading = document.getElementById("selectedSeasonHeading");
const selectedSeasonEpCount = document.getElementById("selectedSeasonEpCount");
const episodesSerialList = document.getElementById("episodesSerialList");

// Independent Player Elements
const vortexPlayerShell = document.getElementById("vortexPlayerShell");
const playerModeLabel = document.getElementById("playerModeLabel");
const playerFreeBadge = document.getElementById("playerFreeBadge");
const switchTrailerBtn = document.getElementById("switchTrailerBtn");
const switchEpisodeBtn = document.getElementById("switchEpisodeBtn");
const playerCenterBtn = document.getElementById("playerCenterBtn");
const vpPlayBtn = document.getElementById("vpPlayBtn");
const vpMuteBtn = document.getElementById("vpMuteBtn");
const vpVolumeSlider = document.getElementById("vpVolumeSlider");
const vpSeekSlider = document.getElementById("vpSeekSlider");
const vpProgressFill = document.getElementById("vpProgressFill");
const vpBufferedBar = document.getElementById("vpBufferedBar");
const vpTimeDisplay = document.getElementById("vpTimeDisplay");
const vpNowPlayingTag = document.getElementById("vpNowPlayingTag");
const vpSubtitleBtn = document.getElementById("vpSubtitleBtn");
const playerSubtitlesOverlay = document.getElementById("playerSubtitlesOverlay");
const playerSubtitleText = document.getElementById("playerSubtitleText");
const playerSettingsPopover = document.getElementById("playerSettingsPopover");
const psSpeedSelect = document.getElementById("psSpeedSelect");
const psQualitySelect = document.getElementById("psQualitySelect");
const psAudioSelect = document.getElementById("psAudioSelect");
const psAutoNextToggle = document.getElementById("psAutoNextToggle");
const psGlowToggle = document.getElementById("psGlowToggle");

// Website Settings & Automation Modal Elements
const websiteSettingsBtn = document.getElementById("websiteSettingsBtn");
const settingsModal = document.getElementById("settingsModal");
const autoAnimeTitleInput = document.getElementById("autoAnimeTitleInput");
const autoYoutubeUrlInput = document.getElementById("autoYoutubeUrlInput");
const autoSyncStatus = document.getElementById("autoSyncStatus");
const prefFluidGlow = document.getElementById("prefFluidGlow");
const prefTransparency = document.getElementById("prefTransparency");
const prefDefaultLanguage = document.getElementById("prefDefaultLanguage");
const prefAutoNext = document.getElementById("prefAutoNext");
const prefSubtitlesDefault = document.getElementById("prefSubtitlesDefault");

// Toast
const toast = document.getElementById("toast");
const toastText = document.getElementById("toastText");

// YouTube IFrame API Global Callback
window.onYouTubeIframeAPIReady = function () {
  ytApiReady = true;
  if (ytPendingLoad) {
    const task = ytPendingLoad;
    ytPendingLoad = null;
    loadYouTubeIntoPlayer(task);
  }
};

// Initialize Website
document.addEventListener("DOMContentLoaded", () => {
  loadPreferences();
  loadCatalog();
  applyPreferencesToUI();
  hydrateHero();
  renderGrid();
  setupEventListeners();
});

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function loadPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.PREFS) || "{}");
    sitePrefs = { ...DEFAULT_PREFS, ...saved };
  } catch {
    sitePrefs = { ...DEFAULT_PREFS };
  }
}

function savePreferences() {
  localStorage.setItem(STORAGE_KEYS.PREFS, JSON.stringify(sitePrefs));
}

function applyPreferencesToUI() {
  document.body.classList.toggle("no-blobs", !sitePrefs.fluidGlow);
  document.body.classList.remove("theme-ultra", "theme-deep");
  if (sitePrefs.transparency === "ultra") document.body.classList.add("theme-ultra");
  if (sitePrefs.transparency === "deep") document.body.classList.add("theme-deep");

  if (sitePrefs.defaultLanguage && sitePrefs.defaultLanguage !== "all") {
    currentFilter.language = sitePrefs.defaultLanguage;
    languageFilter.value = sitePrefs.defaultLanguage;
  }

  if (prefFluidGlow) prefFluidGlow.checked = sitePrefs.fluidGlow;
  if (prefTransparency) prefTransparency.value = sitePrefs.transparency;
  if (prefDefaultLanguage) prefDefaultLanguage.value = sitePrefs.defaultLanguage;
  if (prefAutoNext) prefAutoNext.checked = sitePrefs.autoNext;
  if (prefSubtitlesDefault) prefSubtitlesDefault.checked = sitePrefs.subtitlesDefault;
  if (psAutoNextToggle) psAutoNextToggle.checked = sitePrefs.autoNext;
  subtitlesOn = Boolean(sitePrefs.subtitlesDefault);
}

function loadCatalog() {
  const base = Array.isArray(ANIME_DATA) ? [...ANIME_DATA] : [];
  let custom = [];
  try {
    custom = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_ANIME) || "[]");
  } catch {
    custom = [];
  }

  const byTitle = new Map();
  base.forEach((item) => byTitle.set(item.title.toLowerCase(), { ...item }));
  custom.forEach((item) => {
    const key = item.title.toLowerCase();
    if (byTitle.has(key)) {
      const existing = byTitle.get(key);
      if (item.freeYouTube && !existing.freeYouTube) {
        existing.freeYouTube = item.freeYouTube;
      }
    } else {
      byTitle.set(key, item);
    }
  });

  CATALOG = Array.from(byTitle.values());
}

function saveCustomAnimeList(newItems) {
  localStorage.setItem(STORAGE_KEYS.CUSTOM_ANIME, JSON.stringify(newItems));
}

function getCustomAnimeList() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_ANIME) || "[]");
  } catch {
    return [];
  }
}

function hydrateHero() {
  if (!CATALOG.length) return;
  const featured = CATALOG[0];
  if (heroBackdrop) {
    heroBackdrop.style.backgroundImage = `url('${featured.banner || featured.image}')`;
  }
  if (heroTitle) heroTitle.textContent = featured.title;
  if (heroDescription) heroDescription.textContent = featured.description;
  if (heroMeta) {
    const seasonLabel = featured.seasonCount === 1 ? "1 Season" : `${featured.seasonCount} Seasons`;
    heroMeta.innerHTML = `
      <span><i class="fa-solid fa-star meta-star"></i> ${featured.rating}</span>
      <span><i class="fa-regular fa-clock"></i> ${escapeHtml(featured.duration)}</span>
      <span><i class="fa-solid fa-calendar-days"></i> ${escapeHtml(featured.releaseYear)}</span>
      <span><i class="fa-solid fa-layer-group"></i> ${seasonLabel}</span>
    `;
  }
}

function setupEventListeners() {
  categoryFilter.addEventListener("change", (e) => {
    currentFilter.category = e.target.value;
    renderGrid();
  });

  languageFilter.addEventListener("change", (e) => {
    currentFilter.language = e.target.value;
    renderGrid();
  });

  yearFilter.addEventListener("change", (e) => {
    currentFilter.year = e.target.value;
    renderGrid();
  });

  searchInput.addEventListener("input", (e) => {
    currentFilter.search = e.target.value.toLowerCase().trim();
    clearSearchBtn.style.display = currentFilter.search ? "block" : "none";
    renderGrid();
  });

  clearSearchBtn.addEventListener("click", () => {
    searchInput.value = "";
    currentFilter.search = "";
    clearSearchBtn.style.display = "none";
    renderGrid();
  });

  resetFiltersBtn.addEventListener("click", resetFilters);

  // Sorting Chips (excluding free-yt chip which toggles independently)
  document.querySelectorAll(".view-toggles .chip[data-sort]").forEach((chip) => {
    chip.addEventListener("click", (e) => {
      document.querySelectorAll(".view-toggles .chip[data-sort]").forEach((c) => c.classList.remove("active"));
      e.currentTarget.classList.add("active");
      currentFilter.sort = e.currentTarget.dataset.sort;
      renderGrid();
    });
  });

  if (freeYouTubeFilterChip) {
    freeYouTubeFilterChip.addEventListener("click", () => {
      currentFilter.freeOnly = !currentFilter.freeOnly;
      freeYouTubeFilterChip.classList.toggle("active", currentFilter.freeOnly);
      renderGrid();
    });
  }

  // Season Dropdown Change
  seasonSelect.addEventListener("change", (e) => {
    if (!activeAnime) return;
    selectSeason(Number(e.target.value));
  });

  // Independent Player Control Listeners
  vpVolumeSlider.addEventListener("input", (e) => {
    const vol = Number(e.target.value);
    if (ytPlayer && typeof ytPlayer.setVolume === "function") {
      ytPlayer.setVolume(vol);
      if (vol > 0 && isMuted) {
        ytPlayer.unMute();
        isMuted = false;
      }
    }
    updateVolumeIcon(vol);
  });

  vpSeekSlider.addEventListener("input", (e) => {
    const pct = Number(e.target.value);
    if (ytPlayer && typeof ytPlayer.getDuration === "function") {
      const dur = ytPlayer.getDuration() || 0;
      if (dur > 0) {
        ytPlayer.seekTo((pct / 100) * dur, true);
      }
    }
    vpProgressFill.style.width = `${pct}%`;
  });

  psSpeedSelect.addEventListener("change", (e) => {
    const rate = Number(e.target.value);
    if (ytPlayer && typeof ytPlayer.setPlaybackRate === "function") {
      ytPlayer.setPlaybackRate(rate);
    }
    showToast(`Playback speed set to ${rate}x`);
  });

  psQualitySelect.addEventListener("change", (e) => {
    const q = e.target.value;
    if (ytPlayer && typeof ytPlayer.setPlaybackQuality === "function") {
      ytPlayer.setPlaybackQuality(q);
    }
    showToast(`Quality preference: ${e.target.options[e.target.selectedIndex].text}`);
  });

  psAudioSelect.addEventListener("change", (e) => {
    const mode = e.target.value;
    if (mode === "off") {
      subtitlesOn = false;
      updateSubtitleOverlay();
    } else {
      subtitlesOn = true;
      updateSubtitleOverlay();
      if (activeAnime && activeAnime.freeYouTube && playerMode === "episode") {
        const desiredList =
          mode === "dub" && activeAnime.freeYouTube.playlistDub
            ? activeAnime.freeYouTube.playlistDub
            : activeAnime.freeYouTube.playlistSub;
        if (desiredList) {
          loadEpisodeStream(activeEpisodeNumber || 1, desiredList);
        }
      }
    }
  });

  psGlowToggle.addEventListener("change", (e) => {
    vortexPlayerShell.classList.toggle("no-glow", !e.target.checked);
  });

  // Main Website Settings Button beside Search Bar
  if (websiteSettingsBtn) {
    websiteSettingsBtn.addEventListener("click", openSettingsModal);
  }

  // Site Preference Toggles
  prefFluidGlow.addEventListener("change", (e) => {
    sitePrefs.fluidGlow = e.target.checked;
    savePreferences();
    applyPreferencesToUI();
  });

  prefTransparency.addEventListener("change", (e) => {
    sitePrefs.transparency = e.target.value;
    savePreferences();
    applyPreferencesToUI();
  });

  prefDefaultLanguage.addEventListener("change", (e) => {
    sitePrefs.defaultLanguage = e.target.value;
    savePreferences();
    languageFilter.value = sitePrefs.defaultLanguage;
    currentFilter.language = sitePrefs.defaultLanguage;
    renderGrid();
  });

  prefAutoNext.addEventListener("change", (e) => {
    sitePrefs.autoNext = e.target.checked;
    psAutoNextToggle.checked = sitePrefs.autoNext;
    savePreferences();
  });

  prefSubtitlesDefault.addEventListener("change", (e) => {
    sitePrefs.subtitlesDefault = e.target.checked;
    subtitlesOn = sitePrefs.subtitlesDefault;
    savePreferences();
    updateSubtitleOverlay();
  });

  // Keyboard Shortcuts
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (settingsModal.classList.contains("open")) closeSettingsModal();
      if (animeInfoModal.classList.contains("open")) closeAnimeInfo();
      return;
    }

    if (!animeInfoModal.classList.contains("open")) return;
    if (["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;

    if (e.code === "Space" || e.key.toLowerCase() === "k") {
      e.preventDefault();
      togglePlayerPlay();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      seekRelative(-10);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      seekRelative(10);
    } else if (e.key.toLowerCase() === "m") {
      togglePlayerMute();
    } else if (e.key.toLowerCase() === "f") {
      togglePlayerFullscreen();
    }
  });
}

function matchesYearFilter(anime, yearFilterValue) {
  if (yearFilterValue === "all") return true;
  const years = (anime.years && anime.years.length ? anime.years : [anime.releaseYear || anime.year])
    .map((y) => parseInt(y, 10))
    .filter((y) => !Number.isNaN(y));

  if (yearFilterValue === "Classic") return years.some((y) => y < 2010);
  if (yearFilterValue.includes("-")) {
    const [start, end] = yearFilterValue.split("-").map((n) => parseInt(n, 10));
    return years.some((y) => y >= start && y <= end);
  }
  return years.includes(parseInt(yearFilterValue, 10));
}

function matchesCategoryFilter(anime, categoryValue) {
  if (categoryValue === "all") return true;
  const target = categoryValue.toLowerCase();
  if ((anime.category || "").toLowerCase() === target) return true;
  if (Array.isArray(anime.filterCategories) && anime.filterCategories.some((c) => c.toLowerCase() === target)) return true;
  if (Array.isArray(anime.genres) && anime.genres.some((g) => g.toLowerCase() === target)) return true;
  return false;
}

function matchesLanguageFilter(anime, langValue) {
  if (langValue === "all") return true;
  const keyword = langValue.split(" ")[0].toLowerCase();
  if ((anime.language || "").toLowerCase().includes(keyword)) return true;
  if (Array.isArray(anime.languages) && anime.languages.some((l) => l.toLowerCase().includes(keyword))) return true;
  return false;
}

function renderGrid() {
  let filtered = CATALOG.filter((item) => {
    const matchCategory = matchesCategoryFilter(item, currentFilter.category);
    const matchLanguage = matchesLanguageFilter(item, currentFilter.language);
    const matchYear = matchesYearFilter(item, currentFilter.year);
    const matchFree = !currentFilter.freeOnly || Boolean(item.freeYouTube);

    const castText = Array.isArray(item.cast)
      ? item.cast.map((c) => `${c.character} ${c.voiceActor}`).join(" ").toLowerCase()
      : "";
    const genresText = Array.isArray(item.genres) ? item.genres.join(" ").toLowerCase() : "";

    const matchSearch =
      !currentFilter.search ||
      item.title.toLowerCase().includes(currentFilter.search) ||
      (item.romajiTitle || "").toLowerCase().includes(currentFilter.search) ||
      (item.category || "").toLowerCase().includes(currentFilter.search) ||
      genresText.includes(currentFilter.search) ||
      castText.includes(currentFilter.search) ||
      (item.description || "").toLowerCase().includes(currentFilter.search);

    return matchCategory && matchLanguage && matchYear && matchFree && matchSearch;
  });

  if (currentFilter.sort === "rating") {
    filtered.sort((a, b) => b.rating - a.rating);
  } else if (currentFilter.sort === "latest") {
    filtered.sort((a, b) => parseInt(b.year || b.releaseYear || 0, 10) - parseInt(a.year || a.releaseYear || 0, 10));
  }

  resultsCount.textContent = `Showing ${filtered.length} Anime`;

  if (filtered.length === 0) {
    animeGrid.innerHTML = "";
    noResultsMessage.style.display = "block";
    return;
  }

  noResultsMessage.style.display = "none";
  animeGrid.innerHTML = filtered
    .map((anime) => {
      const seasonText = anime.seasonCount === 1 ? "1 Season" : `${anime.seasonCount} Seasons`;
      const yearLabel =
        anime.releaseYear && anime.year && anime.releaseYear !== anime.year
          ? `${anime.releaseYear}–${anime.year}`
          : anime.releaseYear || anime.year;
      const freeBadge = anime.freeYouTube
        ? `<span class="card-free-badge" title="Playable Free Inside Website"><i class="fa-brands fa-youtube"></i> Free</span>`
        : "";

      return `
      <div class="anime-card" onclick="openAnimeInfo(${anime.id})">
        <div class="card-thumbnail-wrapper">
          <img src="${escapeHtml(anime.image)}" alt="${escapeHtml(anime.title)} Official Poster" class="card-thumbnail" loading="lazy" />
          <div class="card-top-badges">
            <span class="card-rating-badge"><i class="fa-solid fa-star"></i> ${anime.rating}</span>
            <span class="card-lang-badge">${escapeHtml(anime.language)}</span>
          </div>
          <span class="card-bottom-badge"><i class="fa-solid fa-layer-group"></i> ${seasonText}</span>
          ${freeBadge}
          <div class="card-overlay-actions">
            <button class="play-hover-btn" title="Open Trailer, Info &amp; Episodes">
              <i class="fa-solid fa-play"></i>
            </button>
          </div>
        </div>
        <div class="card-body">
          <h4 class="anime-card-title">${escapeHtml(anime.title)}</h4>
          <div class="anime-card-meta">
            <span class="anime-genre-tag">${escapeHtml(anime.category)}</span>
            <span><i class="fa-solid fa-calendar-days"></i> ${escapeHtml(yearLabel)}</span>
          </div>
        </div>
      </div>
    `;
    })
    .join("");
}

function resetFilters() {
  currentFilter = {
    category: "all",
    language: "all",
    year: "all",
    search: "",
    sort: "popular",
    freeOnly: false
  };

  categoryFilter.value = "all";
  languageFilter.value = "all";
  yearFilter.value = "all";
  searchInput.value = "";
  clearSearchBtn.style.display = "none";
  if (freeYouTubeFilterChip) freeYouTubeFilterChip.classList.remove("active");

  document.querySelectorAll(".view-toggles .chip[data-sort]").forEach((c) => c.classList.remove("active"));
  document.querySelector(".view-toggles .chip[data-sort='popular']").classList.add("active");

  renderGrid();
  showToast("All filters have been reset");
}

// ==========================================================================
// Info Panel & Independent Video Player Engine
// ==========================================================================
function openAnimeInfo(animeId) {
  const anime = CATALOG.find((a) => a.id === animeId);
  if (!anime) return;

  activeAnime = anime;
  activeSeasonNumber = anime.seasons && anime.seasons.length ? anime.seasons[0].seasonNumber : 1;
  activeEpisodeNumber = null;

  modalTitle.textContent = anime.title;
  modalSubtitle.textContent = anime.romajiTitle !== anime.title ? anime.romajiTitle : `${anime.studio} • ${anime.releaseYear}`;
  modalBadge.textContent = anime.language;

  // 1. Setup Independent Player (starts with Official Trailer as first thing)
  const hasFree = Boolean(anime.freeYouTube);
  switchEpisodeBtn.style.display = hasFree ? "inline-flex" : "none";
  playerFreeBadge.style.display = hasFree ? "inline-flex" : "none";
  switchPlayerMode("trailer");

  // 2. Populate Anime Info (Poster, Stats, Genres, Summary, Cast)
  infoPoster.src = anime.image;
  infoPoster.alt = `${anime.title} Official Poster`;

  const seasonCountLabel = anime.seasonCount === 1 ? "1 Season" : `${anime.seasonCount} Seasons`;
  infoStatsPills.innerHTML = `
    <span class="info-stat-pill star"><i class="fa-solid fa-star"></i> ${anime.rating} / 10</span>
    <span class="info-stat-pill"><i class="fa-solid fa-calendar-days"></i> ${escapeHtml(anime.releaseYear)}</span>
    <span class="info-stat-pill"><i class="fa-solid fa-layer-group"></i> ${seasonCountLabel}</span>
    <span class="info-stat-pill"><i class="fa-solid fa-film"></i> ${anime.totalEpisodes} Episodes</span>
    <span class="info-stat-pill"><i class="fa-regular fa-clock"></i> ${escapeHtml(anime.duration)}</span>
    <span class="info-stat-pill"><i class="fa-solid fa-building"></i> ${escapeHtml(anime.studio)}</span>
    <span class="info-stat-pill"><i class="fa-solid fa-language"></i> ${escapeHtml((anime.languages || [anime.language]).join(", "))}</span>
  `;

  infoGenresRow.innerHTML = (anime.genres || [anime.category])
    .map((genre) => `<span class="info-genre-chip">${escapeHtml(genre)}</span>`)
    .join("");

  infoSummary.textContent = anime.description;

  infoCastGrid.innerHTML = (anime.cast || [])
    .map(
      (member) => `
      <div class="cast-card">
        <img src="${escapeHtml(member.image)}" alt="${escapeHtml(member.character)}" class="cast-avatar" loading="lazy" />
        <div class="cast-meta">
          <div class="cast-char-name">${escapeHtml(member.character)}</div>
          <div class="cast-va-name">VA: ${escapeHtml(member.voiceActor)}</div>
          <div class="cast-role-tag">${escapeHtml(member.role)}</div>
        </div>
      </div>
    `
    )
    .join("");

  // 3. Populate Season Icon & Selector
  seasonCountBadge.textContent = seasonCountLabel;
  seasonSelect.innerHTML = anime.seasons
    .map(
      (s) =>
        `<option value="${s.seasonNumber}">${escapeHtml(s.title)} (${escapeHtml(s.year)}) • ${s.episodeCount} Eps</option>`
    )
    .join("");

  seasonPills.innerHTML = anime.seasons
    .map(
      (s) => `
      <button type="button" class="season-pill-btn ${s.seasonNumber === activeSeasonNumber ? "active" : ""}" data-season="${s.seasonNumber}" onclick="selectSeason(${s.seasonNumber})">
        S${s.seasonNumber} • ${escapeHtml(s.year)} (${s.episodeCount} Ep)
      </button>
    `
    )
    .join("");

  // 4. Populate Serial Episodes
  selectSeason(activeSeasonNumber);

  animeInfoModal.classList.add("open");
  document.body.style.overflow = "hidden";
  if (infoModalScroll) infoModalScroll.scrollTop = 0;
}

function switchPlayerMode(mode) {
  if (!activeAnime) return;
  playerMode = mode;
  switchTrailerBtn.classList.toggle("active", mode === "trailer");
  switchEpisodeBtn.classList.toggle("active", mode === "episode");

  if (mode === "trailer") {
    playerModeLabel.textContent = "Official Trailer";
    vpNowPlayingTag.textContent = "Official Trailer";
    if (activeAnime.trailerId) {
      loadYouTubeIntoPlayer({ type: "video", videoId: activeAnime.trailerId, autoplay: false });
    }
  } else {
    playerModeLabel.textContent = `${activeAnime.title} — Free Official Stream`;
    loadEpisodeStream(activeEpisodeNumber || 1);
  }
  updateSubtitleOverlay();
}

function loadEpisodeStream(epNumber, overridePlaylistId = null) {
  if (!activeAnime || !activeAnime.freeYouTube) return;
  const free = activeAnime.freeYouTube;
  const targetEp = epNumber || free.episodeNumber || 1;
  activeEpisodeNumber = targetEp;

  const playlistId =
    overridePlaylistId ||
    (psAudioSelect.value === "dub" && free.playlistDub ? free.playlistDub : free.playlistSub);

  vpNowPlayingTag.textContent = `S${activeSeasonNumber} • EP ${String(targetEp).padStart(2, "0")}`;
  playerModeLabel.textContent = `${activeAnime.title} — S${activeSeasonNumber} EP ${String(targetEp).padStart(2, "0")}`;

  if (playlistId) {
    loadYouTubeIntoPlayer({
      type: "playlist",
      playlistId,
      index: Math.max(0, targetEp - 1),
      autoplay: true
    });
  } else if (free.videoId) {
    loadYouTubeIntoPlayer({
      type: "video",
      videoId: free.videoId,
      autoplay: true
    });
  }
  updateSubtitleOverlay();
}

function loadYouTubeIntoPlayer(config) {
  if (!ytApiReady || typeof YT === "undefined" || !YT.Player) {
    ytPendingLoad = config;
    vortexPlayerShell.classList.remove("yt-api-ready");
    // Direct iframe fallback until YT API finishes initializing
    const mount = document.getElementById("ytPlayerMount");
    if (mount && !ytPlayer) {
      const origin = window.location.protocol.startsWith("http") ? `&origin=${encodeURIComponent(window.location.origin)}` : "";
      const src =
        config.type === "playlist"
          ? `https://www.youtube.com/embed/videoseries?list=${config.playlistId}&index=${config.index || 0}&controls=1&modestbranding=1&rel=0&enablejsapi=1${origin}`
          : `https://www.youtube.com/embed/${config.videoId}?controls=1&modestbranding=1&rel=0&enablejsapi=1${config.autoplay ? "&autoplay=1" : ""}${origin}`;
      mount.innerHTML = `<iframe src="${src}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
    }
    return;
  }

  const playerVars = {
    controls: 0,
    disablekb: 1,
    modestbranding: 1,
    rel: 0,
    playsinline: 1,
    iv_load_policy: 3
  };
  if (window.location.protocol.startsWith("http")) {
    playerVars.origin = window.location.origin;
  }

  if (!ytPlayer) {
    const mount = document.getElementById("ytPlayerMount");
    mount.innerHTML = `<div id="ytApiFrameHost"></div>`;
    const initOpts = {
      width: "100%",
      height: "100%",
      playerVars,
      events: {
        onReady: (ev) => {
          vortexPlayerShell.classList.add("yt-api-ready");
          ev.target.setVolume(Number(vpVolumeSlider.value || 85));
          if (config.type === "playlist") {
            ev.target.loadPlaylist({ list: config.playlistId, listType: "playlist", index: config.index || 0 });
          } else if (config.autoplay) {
            ev.target.playVideo();
          }
          startProgressLoop();
        },
        onStateChange: handleYTStateChange
      }
    };
    if (config.type === "video") {
      initOpts.videoId = config.videoId;
    }
    ytPlayer = new YT.Player("ytApiFrameHost", initOpts);
  } else {
    vortexPlayerShell.classList.add("yt-api-ready");
    if (config.type === "playlist") {
      ytPlayer.loadPlaylist({ list: config.playlistId, listType: "playlist", index: config.index || 0 });
    } else if (config.autoplay) {
      ytPlayer.loadVideoById(config.videoId);
    } else {
      ytPlayer.cueVideoById(config.videoId);
    }
    startProgressLoop();
  }
}

function handleYTStateChange(event) {
  if (typeof YT === "undefined") return;
  if (event.data === YT.PlayerState.PLAYING) {
    isPlaying = true;
    updatePlayIcons(true);
    const rate = Number(psSpeedSelect.value || 1);
    if (typeof ytPlayer.setPlaybackRate === "function") ytPlayer.setPlaybackRate(rate);
  } else if (event.data === YT.PlayerState.PAUSED) {
    isPlaying = false;
    updatePlayIcons(false);
  } else if (event.data === YT.PlayerState.ENDED) {
    isPlaying = false;
    updatePlayIcons(false);
    if (psAutoNextToggle.checked && playerMode === "episode") {
      playAdjacentEpisode(1);
    }
  }
}

function updatePlayIcons(playing) {
  vortexPlayerShell.classList.toggle("playing", playing);
  const icon = playing ? `<i class="fa-solid fa-pause"></i>` : `<i class="fa-solid fa-play"></i>`;
  vpPlayBtn.innerHTML = icon;
  playerCenterBtn.innerHTML = icon;
}

function togglePlayerPlay() {
  if (!ytPlayer || typeof ytPlayer.getPlayerState !== "function") return;
  const state = ytPlayer.getPlayerState();
  if (state === 1) {
    ytPlayer.pauseVideo();
  } else {
    ytPlayer.playVideo();
  }
}

function seekRelative(deltaSec) {
  if (!ytPlayer || typeof ytPlayer.getCurrentTime !== "function") return;
  const cur = ytPlayer.getCurrentTime() || 0;
  const dur = ytPlayer.getDuration() || 0;
  const next = Math.max(0, Math.min(dur || cur + deltaSec, cur + deltaSec));
  ytPlayer.seekTo(next, true);
}

function skipIntro() {
  seekRelative(85);
  showToast("Skipped intro (+85s)");
}

function seekFromProgressBar(e) {
  const rect = e.currentTarget.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  if (ytPlayer && typeof ytPlayer.getDuration === "function") {
    const dur = ytPlayer.getDuration() || 0;
    if (dur > 0) ytPlayer.seekTo(ratio * dur, true);
  }
  vpProgressFill.style.width = `${ratio * 100}%`;
  vpSeekSlider.value = String(ratio * 100);
}

function togglePlayerMute() {
  if (!ytPlayer) return;
  if (isMuted) {
    ytPlayer.unMute();
    isMuted = false;
    updateVolumeIcon(Number(vpVolumeSlider.value || 85));
  } else {
    ytPlayer.mute();
    isMuted = true;
    updateVolumeIcon(0);
  }
}

function updateVolumeIcon(vol) {
  if (vol === 0 || isMuted) {
    vpMuteBtn.innerHTML = `<i class="fa-solid fa-volume-xmark"></i>`;
  } else if (vol < 50) {
    vpMuteBtn.innerHTML = `<i class="fa-solid fa-volume-low"></i>`;
  } else {
    vpMuteBtn.innerHTML = `<i class="fa-solid fa-volume-high"></i>`;
  }
}

function togglePlayerSubtitles() {
  subtitlesOn = !subtitlesOn;
  vpSubtitleBtn.classList.toggle("active", subtitlesOn);
  if (!subtitlesOn) psAudioSelect.value = "off";
  else if (psAudioSelect.value === "off") psAudioSelect.value = "sub";
  updateSubtitleOverlay();
}

function updateSubtitleOverlay() {
  vpSubtitleBtn.classList.toggle("active", subtitlesOn);
  if (!subtitlesOn || !activeAnime) {
    playerSubtitlesOverlay.style.display = "none";
    return;
  }
  const epLabel = activeEpisodeNumber ? `S${activeSeasonNumber} • EP ${String(activeEpisodeNumber).padStart(2, "0")}` : "Trailer";
  playerSubtitleText.textContent = `${activeAnime.title} (${epLabel}) • Subtitles Active`;
  playerSubtitlesOverlay.style.display = "block";
}

function togglePlayerSettings(forceState) {
  const open = typeof forceState === "boolean" ? forceState : !playerSettingsPopover.classList.contains("open");
  playerSettingsPopover.classList.toggle("open", open);
}

function toggleTheaterMode() {
  vortexPlayerShell.classList.toggle("theater");
  document.getElementById("vpTheaterBtn").classList.toggle("active", vortexPlayerShell.classList.contains("theater"));
}

function togglePlayerFullscreen() {
  if (!document.fullscreenElement) {
    vortexPlayerShell.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
}

function startProgressLoop() {
  stopProgressLoop();
  progressTimer = setInterval(() => {
    if (!ytPlayer || typeof ytPlayer.getCurrentTime !== "function") return;
    const cur = ytPlayer.getCurrentTime() || 0;
    const dur = ytPlayer.getDuration() || 0;
    const loaded = typeof ytPlayer.getVideoLoadedFraction === "function" ? ytPlayer.getVideoLoadedFraction() : 0;
    if (dur > 0) {
      const pct = Math.min(100, (cur / dur) * 100);
      vpProgressFill.style.width = `${pct}%`;
      vpSeekSlider.value = String(pct);
      vpBufferedBar.style.width = `${Math.min(100, loaded * 100)}%`;
    }
    vpTimeDisplay.textContent = `${formatTime(cur)} / ${formatTime(dur)}`;
  }, 500);
}

function stopProgressLoop() {
  if (progressTimer) {
    clearInterval(progressTimer);
    progressTimer = null;
  }
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

function playAdjacentEpisode(offset) {
  if (!activeAnime) return;
  const season = activeAnime.seasons.find((s) => s.seasonNumber === activeSeasonNumber);
  if (!season || !season.episodes.length) return;
  const currentIdx = season.episodes.findIndex((e) => e.number === (activeEpisodeNumber || 1));
  const nextIdx = Math.max(0, Math.min(season.episodes.length - 1, (currentIdx >= 0 ? currentIdx : 0) + offset));
  selectEpisode(season.episodes[nextIdx].number);
}

// ==========================================================================
// Season & Serial Episodes
// ==========================================================================
function selectSeason(seasonNumber) {
  if (!activeAnime) return;
  const season = activeAnime.seasons.find((s) => s.seasonNumber === seasonNumber) || activeAnime.seasons[0];
  if (!season) return;

  activeSeasonNumber = season.seasonNumber;
  activeEpisodeNumber = null;

  seasonSelect.value = String(season.seasonNumber);
  document.querySelectorAll(".season-pill-btn").forEach((btn) => {
    btn.classList.toggle("active", Number(btn.dataset.season) === season.seasonNumber);
  });

  selectedSeasonHeading.textContent = `${season.title} (${season.year}) — Episodes`;
  selectedSeasonEpCount.textContent = `${season.episodes.length} Episodes`;

  episodesSerialList.innerHTML = season.episodes
    .map((ep) => {
      const epStr = String(ep.number).padStart(2, "0");
      return `
      <div class="episode-row" data-ep="${ep.number}" onclick="selectEpisode(${ep.number})">
        <div class="episode-num-badge">
          <span class="ep-prefix">EP</span>
          <span class="ep-val">${epStr}</span>
        </div>
        <div class="episode-content">
          <div class="episode-top-line">
            <h5 class="episode-title">${ep.number}. ${escapeHtml(ep.title)}</h5>
            <span class="episode-meta">
              <span><i class="fa-regular fa-clock"></i> ${ep.runtime}m</span>
              <span><i class="fa-regular fa-calendar"></i> ${escapeHtml(ep.airdate)}</span>
            </span>
          </div>
          <p class="episode-synopsis">${escapeHtml(ep.synopsis)}</p>
        </div>
      </div>
    `;
    })
    .join("");
}

function selectEpisode(epNumber) {
  activeEpisodeNumber = epNumber;
  document.querySelectorAll(".episode-row").forEach((row) => {
    row.classList.toggle("active", Number(row.dataset.ep) === epNumber);
  });

  let epTitle = "";
  if (activeAnime) {
    const season = activeAnime.seasons.find((s) => s.seasonNumber === activeSeasonNumber);
    const ep = season && season.episodes.find((item) => item.number === epNumber);
    if (ep) epTitle = `: ${ep.title}`;

    if (activeAnime.freeYouTube) {
      playerMode = "episode";
      switchTrailerBtn.classList.remove("active");
      switchEpisodeBtn.classList.add("active");
      loadEpisodeStream(epNumber);
      if (infoModalScroll) infoModalScroll.scrollTo({ top: 0, behavior: "smooth" });
      showToast(`Playing S${activeSeasonNumber} • EP ${String(epNumber).padStart(2, "0")}${epTitle}`);
      return;
    }
  }

  vpNowPlayingTag.textContent = `S${activeSeasonNumber} • EP ${String(epNumber).padStart(2, "0")}`;
  updateSubtitleOverlay();
  showToast(`S${activeSeasonNumber} • EP ${String(epNumber).padStart(2, "0")}${epTitle}`);
}

function closeAnimeInfo() {
  animeInfoModal.classList.remove("open");
  stopProgressLoop();
  togglePlayerSettings(false);
  if (ytPlayer && typeof ytPlayer.stopVideo === "function") {
    ytPlayer.stopVideo();
  }
  const mount = document.getElementById("ytPlayerMount");
  if (mount && !ytPlayer) mount.innerHTML = "";
  isPlaying = false;
  updatePlayIcons(false);
  document.body.style.overflow = "auto";
}

function closeAnimeInfoOnBackdrop(e) {
  if (e.target === animeInfoModal) {
    closeAnimeInfo();
  }
}

// ==========================================================================
// Website Settings & In-Browser Official Auto-Sync Workflow
// ==========================================================================
function openSettingsModal() {
  settingsModal.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeSettingsModal() {
  settingsModal.classList.remove("open");
  document.body.style.overflow = "auto";
}

function closeSettingsOnBackdrop(e) {
  if (e.target === settingsModal) {
    closeSettingsModal();
  }
}

function switchSettingsTab(tabName) {
  document.querySelectorAll(".settings-tab-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tabName);
  });
  document.getElementById("settingsTabAutomation").classList.toggle("active", tabName === "automation");
  document.getElementById("settingsTabPreferences").classList.toggle("active", tabName === "preferences");
}

function setAutoStatus(htmlMsg, isVisible = true) {
  autoSyncStatus.style.display = isVisible ? "block" : "none";
  autoSyncStatus.innerHTML = htmlMsg;
}

function parseYouTubeInput(rawUrl) {
  const val = (rawUrl || "").trim();
  if (!val) return null;
  const listMatch = val.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  if (listMatch) {
    return { provider: "Official YouTube Playlist", playlistSub: listMatch[1] };
  }
  const vidMatch = val.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/) || val.match(/^([a-zA-Z0-9_-]{11})$/);
  if (vidMatch) {
    return { provider: "Official YouTube", videoId: vidMatch[1] };
  }
  return null;
}

function parseAniListQuery(rawInput) {
  const val = (rawInput || "").trim();
  const idMatch = val.match(/anilist\.co\/anime\/(\d+)/i);
  if (idMatch) return { id: Number(idMatch[1]) };
  return { search: val };
}

function stripHtmlClient(htmlStr) {
  if (!htmlStr) return "";
  const div = document.createElement("div");
  div.innerHTML = htmlStr.replace(/<br\s*\/?>/gi, "\n");
  return (div.textContent || div.innerText || "").trim();
}

async function fetchOfficialAnimeRecord(queryOpts, freeYouTubeMeta = null) {
  const query = `
    query ($search: String, $id: Int) {
      Media(search: $search, id: $id, type: ANIME, sort: POPULARITY_DESC) {
        id
        title { romaji english }
        coverImage { extraLarge large }
        bannerImage
        trailer { id site }
        genres
        seasonYear
        averageScore
        duration
        studios(isMain: true) { nodes { name } }
        description(asHtml: false)
        characters(sort: [ROLE, FAVOURITES_DESC], perPage: 8) {
          edges {
            role
            node { name { full } image { medium large } }
            voiceActors(language: JAPANESE, sort: FAVOURITES_DESC) { name { full } }
          }
        }
      }
    }
  `;

  const alRes = await fetch("https://graphql.anilist.co", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables: queryOpts })
  });
  if (!alRes.ok) throw new Error(`AniList returned HTTP ${alRes.status}`);
  const alJson = await alRes.json();
  const media = alJson?.data?.Media;
  if (!media) throw new Error("Anime not found on AniList.");

  const title = media.title.english || media.title.romaji;
  const durationNum = media.duration || 24;

  // Fetch seasons & serial episodes from TVMaze
  let seasons = [];
  const years = new Set();
  try {
    const tmShowRes = await fetch(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(title)}&embed=episodes`);
    if (tmShowRes.ok) {
      const tmShow = await tmShowRes.json();
      let tmSeasons = [];
      try {
        const sRes = await fetch(`https://api.tvmaze.com/shows/${tmShow.id}/seasons`);
        if (sRes.ok) tmSeasons = await sRes.json();
      } catch {}

      const seasonMetaMap = new Map(tmSeasons.map((s) => [s.number, s]));
      const today = new Date().toISOString().slice(0, 10);
      const epMap = new Map();
      (tmShow._embedded?.episodes || []).forEach((ep) => {
        if (!ep.airdate || ep.airdate > today) return;
        const sNum = ep.season || 1;
        if (!epMap.has(sNum)) epMap.set(sNum, []);
        epMap.get(sNum).push({
          number: ep.number || epMap.get(sNum).length + 1,
          title: (ep.name || `Episode ${ep.number}`).trim(),
          synopsis: stripHtmlClient(ep.summary) || "Official episode synopsis unavailable.",
          airdate: ep.airdate,
          runtime: ep.runtime || durationNum
        });
      });

      Array.from(epMap.keys())
        .sort((a, b) => a - b)
        .forEach((sNum) => {
          const eps = epMap.get(sNum).sort((a, b) => a.number - b.number);
          const meta = seasonMetaMap.get(sNum) || {};
          const sYear = (meta.premiereDate || eps[0].airdate || "").slice(0, 4);
          if (sYear) years.add(sYear);
          const rawName = (meta.name || "").trim();
          const sTitle =
            rawName && !rawName.toLowerCase().startsWith("season")
              ? `Season ${sNum}: ${rawName}`
              : rawName || `Season ${sNum}`;
          seasons.push({
            seasonNumber: sNum,
            title: sTitle,
            year: sYear,
            episodeCount: eps.length,
            episodes: eps
          });
        });
    }
  } catch {}

  const firstYear = String(media.seasonYear || (seasons[0]?.year || "2024"));
  if (firstYear) years.add(firstYear);
  if (!seasons.length) {
    seasons = [
      {
        seasonNumber: 1,
        title: "Season 1",
        year: firstYear,
        episodeCount: 1,
        episodes: [
          {
            number: 1,
            title: `${title} — Episode 1`,
            synopsis: stripHtmlClient(media.description).slice(0, 260) || "Official release.",
            airdate: firstYear,
            runtime: durationNum
          }
        ]
      }
    ];
  }

  const genres = media.genres?.length ? media.genres : ["Action"];
  const supportedCats = ["Action", "Fantasy", "Supernatural", "Sci-Fi", "Romance", "Psychological", "Shounen", "Dark Fantasy", "Slice of Life"];
  const filterCategories = genres.filter((g) => supportedCats.includes(g));
  if (!filterCategories.length) filterCategories.push("Action");

  const ytId = media.trailer?.site === "youtube" ? (media.trailer.id || "").trim() : "";
  const nextId = Math.max(0, ...CATALOG.map((c) => c.id || 0)) + 1;

  return {
    id: nextId,
    title,
    romajiTitle: media.title.romaji || title,
    category: filterCategories[0],
    filterCategories,
    genres,
    studio: media.studios?.nodes?.[0]?.name || "Official Studio",
    language: freeYouTubeMeta ? "Dual Audio" : "Japanese (Sub)",
    languages: ["Japanese (Sub)", "English (Dub)", "Dual Audio"],
    year: seasons[seasons.length - 1]?.year || firstYear,
    releaseYear: firstYear,
    years: Array.from(years).sort(),
    rating: media.averageScore ? Math.round((media.averageScore / 10) * 10) / 10 : 8.5,
    duration: `${durationNum}m / Ep`,
    totalEpisodes: seasons.reduce((acc, s) => acc + s.episodeCount, 0),
    seasonCount: seasons.length,
    image: media.coverImage.extraLarge || media.coverImage.large,
    banner: media.bannerImage || media.coverImage.extraLarge || media.coverImage.large,
    trailerId: ytId,
    embedUrl: ytId ? `https://www.youtube.com/embed/${ytId}?rel=0` : "",
    freeYouTube: freeYouTubeMeta || undefined,
    description: stripHtmlClient(media.description),
    cast: (media.characters?.edges || []).map((e) => ({
      character: e.node.name.full,
      role: (e.role || "CHARACTER").replace(/\b\w/g, (c) => c.toUpperCase()),
      image: e.node.image.medium || e.node.image.large || "",
      voiceActor: e.voiceActors?.[0]?.name?.full || "TBA"
    })),
    seasons
  };
}

async function runAutoImportAnime() {
  const rawTitle = autoAnimeTitleInput.value.trim();
  if (!rawTitle) {
    setAutoStatus("Please enter an anime title or AniList URL first.");
    return;
  }

  const btn = document.getElementById("autoImportBtn");
  btn.disabled = true;
  setAutoStatus(`<i class="fa-solid fa-spinner fa-spin"></i> Fetching official poster, trailer, cast, seasons &amp; episodes for <strong>${escapeHtml(rawTitle)}</strong>...`);

  try {
    const queryOpts = parseAniListQuery(rawTitle);
    const ytMeta = parseYouTubeInput(autoYoutubeUrlInput.value);
    const record = await fetchOfficialAnimeRecord(queryOpts, ytMeta);

    const customList = getCustomAnimeList().filter((c) => c.title.toLowerCase() !== record.title.toLowerCase());
    customList.push(record);
    saveCustomAnimeList(customList);
    loadCatalog();
    renderGrid();

    autoAnimeTitleInput.value = "";
    autoYoutubeUrlInput.value = "";
    setAutoStatus(`Added <strong>${escapeHtml(record.title)}</strong> (${record.seasonCount} seasons, ${record.totalEpisodes} episodes) with official poster &amp; cast!`);
    showToast(`Added ${record.title} to VortexAnime`);
  } catch (err) {
    setAutoStatus(`Import failed: ${escapeHtml(err.message)}`);
  } finally {
    btn.disabled = false;
  }
}

async function syncOfficialFreeYouTubeCatalog() {
  const btn = document.getElementById("syncFreeYoutubeBtn");
  btn.disabled = true;
  setAutoStatus(`<i class="fa-solid fa-spinner fa-spin"></i> Syncing official free-to-watch YouTube anime (Muse Asia) with posters, seasons &amp; episodes...`);

  try {
    const customList = getCustomAnimeList();
    let syncedCount = 0;

    for (const preset of OFFICIAL_FREE_YOUTUBE_PRESETS) {
      const existsInCatalog = CATALOG.some((c) => c.title.toLowerCase() === preset.title.toLowerCase() && c.freeYouTube);
      if (existsInCatalog) continue;

      const record = await fetchOfficialAnimeRecord({ id: preset.anilistId }, preset.freeYouTube);
      const filteredCustom = customList.filter((c) => c.title.toLowerCase() !== record.title.toLowerCase());
      filteredCustom.push(record);
      customList.length = 0;
      customList.push(...filteredCustom);
      syncedCount++;
    }

    saveCustomAnimeList(customList);
    loadCatalog();
    renderGrid();

    setAutoStatus(
      syncedCount > 0
        ? `Synced <strong>${syncedCount}</strong> official free-to-watch YouTube anime into the catalog! Click <strong>Free Streams</strong> on the main page to filter them.`
        : `All preset official free YouTube anime are already synced in your catalog!`
    );
    showToast("Free YouTube catalog synced");
  } catch (err) {
    setAutoStatus(`Sync failed: ${escapeHtml(err.message)}`);
  } finally {
    btn.disabled = false;
  }
}

function exportAnimeDataJs() {
  const content = `// Official Anime Dataset fetched from AniList, TVMaze & Official YouTube Sources\nconst ANIME_DATA = ${JSON.stringify(CATALOG, null, 2)};\n`;
  const blob = new Blob([content], { type: "application/javascript" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "anime-data.js";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast("Exported updated anime-data.js");
}

function clearCustomImportedAnime() {
  localStorage.removeItem(STORAGE_KEYS.CUSTOM_ANIME);
  loadCatalog();
  renderGrid();
  setAutoStatus("Cleared browser-imported anime. Showing base repository catalog.");
  showToast("Cleared browser-added anime");
}

function showToast(msg) {
  toastText.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}
