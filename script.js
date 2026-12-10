// VortexAnime: Discovery Catalog (Anime / Movies / Series), Multi-Format Player & Persistent Library

const STORAGE_KEYS = {
  CUSTOM_ANIME: "vortex_custom_anime_v1",
  PREFS: "vortex_site_prefs_v1",
  WATCHLIST: "vortex_watchlist_v1",
  HISTORY: "vortex_watch_history_v1",
  SAVED_LINKS: "vortex_saved_links_v1",
  AUTO_DISCOVER_TS: "vortex_auto_discover_ts_v1"
};

const DEFAULT_PREFS = {
  fluidGlow: true,
  transparency: "comfy",
  defaultLanguage: "all",
  autoNext: true,
  subtitlesDefault: false,
  tmdbKey: "",
  autoDiscoverOnOpen: true
};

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

// Runtime State
let CATALOG = [];
let sitePrefs = { ...DEFAULT_PREFS };
let watchlistIds = [];
let watchHistory = [];
let savedLinksMap = {};
let lastDiscoveryResults = [];

let currentFilter = {
  category: "all",
  language: "all",
  year: "all",
  search: "",
  sort: "popular",
  freeOnly: false,
  scope: "all" // all | anime | movie | series | watchlist | saved
};

// Active Modal & Multi-Format Player State
let activeAnime = null;
let activeSeasonNumber = 1;
let activeEpisodeNumber = null;
let playerMode = "trailer"; // trailer | episode | custom
let activeEngine = "youtube"; // youtube | native
let ytPlayer = null;
let ytApiReady = false;
let ytPendingLoad = null;

// Race-safe Addon/Extension Stream Resolver State
let activeStreamRequestId = 0;
let activeStreamAbortController = null;
let currentResolvedStreams = [];
let activeStreamIndex = -1;
let failedStreamUids = new Set();
let hlsInstance = null;
let currentLocalVideoBlobUrl = null;
let currentSubtitleBlobUrl = null;
let progressTimer = null;
let historySaveCounter = 0;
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

// Hero & Shelves
const heroBackdrop = document.getElementById("heroBackdrop");
const heroTitle = document.getElementById("heroTitle");
const heroDescription = document.getElementById("heroDescription");
const heroMeta = document.getElementById("heroMeta");
const heroBookmarkBtn = document.getElementById("heroBookmarkBtn");
const continueWatchingSection = document.getElementById("continueWatchingSection");
const continueWatchingGrid = document.getElementById("continueWatchingGrid");
const watchlistCountBadge = document.getElementById("watchlistCountBadge");
const savedLinksCountBadge = document.getElementById("savedLinksCountBadge");

// Live Discovery Elements
const liveDiscoveryPanel = document.getElementById("liveDiscoveryPanel");
const toggleDiscoverPanelBtn = document.getElementById("toggleDiscoverPanelBtn");
const discoverProviderSelect = document.getElementById("discoverProviderSelect");
const discoverQueryInput = document.getElementById("discoverQueryInput");
const discoverStatusBar = document.getElementById("discoverStatusBar");
const discoverResultsGrid = document.getElementById("discoverResultsGrid");

// Info Panel Modal Elements
const animeInfoModal = document.getElementById("animeInfoModal");
const infoModalScroll = document.getElementById("infoModalScroll");
const modalTitle = document.getElementById("modalTitle");
const modalSubtitle = document.getElementById("modalSubtitle");
const modalBadge = document.getElementById("modalBadge");
const modalBookmarkBtn = document.getElementById("modalBookmarkBtn");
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
const ytPlayerMount = document.getElementById("ytPlayerMount");
const nativeVideoPlayer = document.getElementById("nativeVideoPlayer");
const playerModeLabel = document.getElementById("playerModeLabel");
const playerFreeBadge = document.getElementById("playerFreeBadge");
const switchTrailerBtn = document.getElementById("switchTrailerBtn");
const switchEpisodeBtn = document.getElementById("switchEpisodeBtn");
const switchCustomBtn = document.getElementById("switchCustomBtn");
const playerMediaLoader = document.getElementById("playerMediaLoader");
const customSubUrlInput = document.getElementById("customSubUrlInput");
const customDubUrlInput = document.getElementById("customDubUrlInput");
const localVideoFileInput = document.getElementById("localVideoFileInput");
const localSubtitleFileInput = document.getElementById("localSubtitleFileInput");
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
const addonStreamsBar = document.getElementById("addonStreamsBar");
const addonStreamsLabel = document.getElementById("addonStreamsLabel");
const addonStreamsList = document.getElementById("addonStreamsList");
const activeAddonSelect = document.getElementById("activeAddonSelect");

// Settings Modal Elements
const websiteSettingsBtn = document.getElementById("websiteSettingsBtn");
const settingsModal = document.getElementById("settingsModal");
const autoAnimeTitleInput = document.getElementById("autoAnimeTitleInput");
const autoYoutubeUrlInput = document.getElementById("autoYoutubeUrlInput");
const autoSyncStatus = document.getElementById("autoSyncStatus");
const savedLinksManagerList = document.getElementById("savedLinksManagerList");
const stremioManifestInput = document.getElementById("stremioManifestInput");
const cloudstreamRepoInput = document.getElementById("cloudstreamRepoInput");
const extensionStatusBanner = document.getElementById("extensionStatusBanner");
const installedExtensionsList = document.getElementById("installedExtensionsList");
const prefTmdbKey = document.getElementById("prefTmdbKey");
const prefAutoDiscoverOnOpen = document.getElementById("prefAutoDiscoverOnOpen");
const bgSyncIndicator = document.getElementById("bgSyncIndicator");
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
  if (ytPendingLoad && activeEngine === "youtube") {
    const task = ytPendingLoad;
    ytPendingLoad = null;
    loadYouTubeIntoPlayer(task);
  }
};

// Initialize Website
document.addEventListener("DOMContentLoaded", () => {
  loadPreferences();
  loadLibraryState();
  loadCatalog();
  applyPreferencesToUI();
  hydrateHero();
  renderContinueWatching();
  updateLibraryBadges();
  renderGrid();
  setupEventListeners();
  setupNativeVideoListeners();

  // Automatically discover & permanently save Anime, Movies, Series & Free YouTube streams in background
  if (sitePrefs.autoDiscoverOnOpen) {
    setTimeout(() => {
      autoBackgroundDiscoverAndPersist();
    }, 150);
  }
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

function readJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function loadPreferences() {
  sitePrefs = { ...DEFAULT_PREFS, ...readJsonStorage(STORAGE_KEYS.PREFS, {}) };
}

function savePreferences() {
  localStorage.setItem(STORAGE_KEYS.PREFS, JSON.stringify(sitePrefs));
}

function loadLibraryState() {
  watchlistIds = readJsonStorage(STORAGE_KEYS.WATCHLIST, []);
  watchHistory = readJsonStorage(STORAGE_KEYS.HISTORY, []);
  savedLinksMap = readJsonStorage(STORAGE_KEYS.SAVED_LINKS, {});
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
  if (prefTmdbKey) prefTmdbKey.value = sitePrefs.tmdbKey || "";
  if (prefAutoDiscoverOnOpen) prefAutoDiscoverOnOpen.checked = sitePrefs.autoDiscoverOnOpen !== false;
  if (psAutoNextToggle) psAutoNextToggle.checked = sitePrefs.autoNext;
  subtitlesOn = Boolean(sitePrefs.subtitlesDefault);
}

function loadCatalog() {
  const base = (Array.isArray(ANIME_DATA) ? ANIME_DATA : []).map((item) => ({
    mediaType: "anime",
    ...item
  }));
  const custom = readJsonStorage(STORAGE_KEYS.CUSTOM_ANIME, []);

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
      byTitle.set(key, { mediaType: "anime", ...item });
    }
  });

  CATALOG = Array.from(byTitle.values());
}

function getCustomAnimeList() {
  return readJsonStorage(STORAGE_KEYS.CUSTOM_ANIME, []);
}

function saveCustomAnimeList(newItems) {
  localStorage.setItem(STORAGE_KEYS.CUSTOM_ANIME, JSON.stringify(newItems));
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
  updateHeroBookmarkIcon();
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

  discoverQueryInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      runLiveDiscovery();
    }
  });

  seasonSelect.addEventListener("change", (e) => {
    if (!activeAnime) return;
    selectSeason(Number(e.target.value));
  });

  // Player Volume & Seek
  vpVolumeSlider.addEventListener("input", (e) => {
    const vol = Number(e.target.value);
    if (activeEngine === "youtube" && ytPlayer && typeof ytPlayer.setVolume === "function") {
      ytPlayer.setVolume(vol);
      if (vol > 0 && isMuted) {
        ytPlayer.unMute();
        isMuted = false;
      }
    } else if (activeEngine === "native") {
      nativeVideoPlayer.volume = vol / 100;
      if (vol > 0 && isMuted) {
        nativeVideoPlayer.muted = false;
        isMuted = false;
      }
    }
    updateVolumeIcon(vol);
  });

  vpSeekSlider.addEventListener("input", (e) => {
    const pct = Number(e.target.value);
    if (activeEngine === "youtube" && ytPlayer && typeof ytPlayer.getDuration === "function") {
      const dur = ytPlayer.getDuration() || 0;
      if (dur > 0) ytPlayer.seekTo((pct / 100) * dur, true);
    } else if (activeEngine === "native") {
      const dur = nativeVideoPlayer.duration || 0;
      if (dur > 0) nativeVideoPlayer.currentTime = (pct / 100) * dur;
    }
    vpProgressFill.style.width = `${pct}%`;
  });

  psSpeedSelect.addEventListener("change", (e) => {
    const rate = Number(e.target.value);
    if (activeEngine === "youtube" && ytPlayer && typeof ytPlayer.setPlaybackRate === "function") {
      ytPlayer.setPlaybackRate(rate);
    }
    nativeVideoPlayer.playbackRate = rate;
    showToast(`Playback speed set to ${rate}x`);
  });

  psQualitySelect.addEventListener("change", (e) => {
    const q = e.target.value;
    if (activeEngine === "native" && hlsInstance && q.startsWith("hls:")) {
      const levelIdx = Number(q.split(":")[1]);
      hlsInstance.currentLevel = levelIdx;
      showToast(`HLS Quality: ${e.target.options[e.target.selectedIndex].text}`);
      return;
    }
    if (activeEngine === "youtube" && ytPlayer && typeof ytPlayer.setPlaybackQuality === "function") {
      ytPlayer.setPlaybackQuality(q);
    }
    showToast(`Quality preference: ${e.target.options[e.target.selectedIndex].text}`);
  });

  psAudioSelect.addEventListener("change", (e) => {
    const mode = e.target.value;
    if (mode === "off") {
      subtitlesOn = false;
      toggleNativeSubtitleTracks(false);
      updateSubtitleOverlay();
      return;
    }

    subtitlesOn = true;
    toggleNativeSubtitleTracks(true);
    updateSubtitleOverlay();

    // Switch Sub / Dub source dynamically
    if (!activeAnime) return;
    const saved = savedLinksMap[activeAnime.title.toLowerCase()];
    if (playerMode === "custom" && saved) {
      const url = mode === "dub" && saved.dubUrl ? saved.dubUrl : saved.subUrl;
      if (url) playStreamUrl(url, mode.toUpperCase());
      return;
    }

    if (activeEngine === "native" && nativeVideoPlayer.audioTracks && nativeVideoPlayer.audioTracks.length > 1) {
      const tracks = nativeVideoPlayer.audioTracks;
      for (let i = 0; i < tracks.length; i++) {
        tracks[i].enabled = mode === "dub" ? i === 1 : i === 0;
      }
      return;
    }

    if (activeAnime.freeYouTube && playerMode === "episode") {
      const desiredList =
        mode === "dub" && activeAnime.freeYouTube.playlistDub
          ? activeAnime.freeYouTube.playlistDub
          : activeAnime.freeYouTube.playlistSub;
      if (desiredList) loadEpisodeStream(activeEpisodeNumber || 1, desiredList);
    }
  });

  psGlowToggle.addEventListener("change", (e) => {
    vortexPlayerShell.classList.toggle("no-glow", !e.target.checked);
  });

  // Local Video & Subtitle Pickers
  localVideoFileInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (currentLocalVideoBlobUrl) URL.revokeObjectURL(currentLocalVideoBlobUrl);
    currentLocalVideoBlobUrl = URL.createObjectURL(file);
    playerMode = "custom";
    updateSourceSwitchButtons("custom");
    playerModeLabel.textContent = `${activeAnime ? activeAnime.title + " — " : ""}${file.name}`;
    vpNowPlayingTag.textContent = "Local File";
    loadNativeVideoStream(currentLocalVideoBlobUrl, file.name.toLowerCase().endsWith(".m3u8"));
    showToast(`Loaded local video: ${file.name}`);
    e.target.value = "";
  });

  localSubtitleFileInput.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    attachSubtitleText(text, file.name);
    e.target.value = "";
  });

  // Main Website Settings
  if (websiteSettingsBtn) {
    websiteSettingsBtn.addEventListener("click", openSettingsModal);
  }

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

  if (prefAutoDiscoverOnOpen) {
    prefAutoDiscoverOnOpen.addEventListener("change", (e) => {
      sitePrefs.autoDiscoverOnOpen = e.target.checked;
      savePreferences();
      if (sitePrefs.autoDiscoverOnOpen) {
        autoBackgroundDiscoverAndPersist(true);
      }
    });
  }

  prefTmdbKey.addEventListener("change", (e) => {
    sitePrefs.tmdbKey = e.target.value.trim();
    savePreferences();
    showToast(sitePrefs.tmdbKey ? "TMDB API Key saved" : "TMDB API Key cleared");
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

function setupNativeVideoListeners() {
  nativeVideoPlayer.addEventListener("play", () => {
    if (activeEngine !== "native") return;
    isPlaying = true;
    updatePlayIcons(true);
  });

  nativeVideoPlayer.addEventListener("pause", () => {
    if (activeEngine !== "native") return;
    isPlaying = false;
    updatePlayIcons(false);
    recordWatchProgress();
  });

  nativeVideoPlayer.addEventListener("ended", () => {
    if (activeEngine !== "native") return;
    isPlaying = false;
    updatePlayIcons(false);
    if (psAutoNextToggle.checked && playerMode === "episode") {
      playAdjacentEpisode(1);
    }
  });

  nativeVideoPlayer.addEventListener("timeupdate", () => {
    if (activeEngine !== "native") return;
    const cur = nativeVideoPlayer.currentTime || 0;
    const dur = nativeVideoPlayer.duration || 0;
    if (dur > 0) {
      const pct = Math.min(100, (cur / dur) * 100);
      vpProgressFill.style.width = `${pct}%`;
      vpSeekSlider.value = String(pct);
    }
    vpTimeDisplay.textContent = `${formatTime(cur)} / ${formatTime(dur)}`;
    if (nativeVideoPlayer.buffered.length > 0 && dur > 0) {
      const bEnd = nativeVideoPlayer.buffered.end(nativeVideoPlayer.buffered.length - 1);
      vpBufferedBar.style.width = `${Math.min(100, (bEnd / dur) * 100)}%`;
    }
    historySaveCounter++;
    if (historySaveCounter % 12 === 0) recordWatchProgress();
  });

  nativeVideoPlayer.addEventListener("error", () => {
    if (activeEngine !== "native") return;
    if (!nativeVideoPlayer.getAttribute("src")) return;
    handlePlaybackFailure("Direct video stream failed to load.");
  });
}

// ==========================================================================
// Watchlist, Continue Watching & Saved Links
// ==========================================================================
function isWatchlisted(id) {
  return watchlistIds.includes(id);
}

function toggleWatchlist(id, evt) {
  if (evt) evt.stopPropagation();
  const item = CATALOG.find((c) => c.id === id);
  if (!item) return;

  if (isWatchlisted(id)) {
    watchlistIds = watchlistIds.filter((x) => x !== id);
    showToast(`Removed ${item.title} from Watchlist`);
  } else {
    watchlistIds.unshift(id);
    showToast(`Saved ${item.title} to Watchlist`);
  }
  localStorage.setItem(STORAGE_KEYS.WATCHLIST, JSON.stringify(watchlistIds));
  updateLibraryBadges();
  updateHeroBookmarkIcon();
  updateModalBookmarkIcon();
  renderGrid();
}

function toggleActiveWatchlist() {
  if (!activeAnime) return;
  toggleWatchlist(activeAnime.id);
}

function updateHeroBookmarkIcon() {
  if (!heroBookmarkBtn || !CATALOG.length) return;
  const saved = isWatchlisted(CATALOG[0].id);
  heroBookmarkBtn.innerHTML = saved ? `<i class="fa-solid fa-bookmark"></i>` : `<i class="fa-regular fa-bookmark"></i>`;
  heroBookmarkBtn.classList.toggle("saved", saved);
}

function updateModalBookmarkIcon() {
  if (!modalBookmarkBtn || !activeAnime) return;
  const saved = isWatchlisted(activeAnime.id);
  modalBookmarkBtn.innerHTML = saved ? `<i class="fa-solid fa-bookmark"></i>` : `<i class="fa-regular fa-bookmark"></i>`;
  modalBookmarkBtn.classList.toggle("saved", saved);
}

function updateLibraryBadges() {
  if (watchlistCountBadge) watchlistCountBadge.textContent = String(watchlistIds.length);
  if (savedLinksCountBadge) savedLinksCountBadge.textContent = String(Object.keys(savedLinksMap).length);
}

function clearWatchlist() {
  watchlistIds = [];
  localStorage.removeItem(STORAGE_KEYS.WATCHLIST);
  updateLibraryBadges();
  updateHeroBookmarkIcon();
  updateModalBookmarkIcon();
  renderGrid();
  showToast("Watchlist cleared");
}

function recordWatchProgress() {
  if (!activeAnime) return;
  let cur = 0;
  let dur = 0;
  if (activeEngine === "youtube" && ytPlayer && typeof ytPlayer.getCurrentTime === "function") {
    cur = ytPlayer.getCurrentTime() || 0;
    dur = ytPlayer.getDuration() || 0;
  } else if (activeEngine === "native") {
    cur = nativeVideoPlayer.currentTime || 0;
    dur = nativeVideoPlayer.duration || 0;
  }

  const entry = {
    id: activeAnime.id,
    title: activeAnime.title,
    image: activeAnime.image,
    seasonNumber: activeSeasonNumber || 1,
    episodeNumber: activeEpisodeNumber || 1,
    mode: playerMode,
    currentTime: Math.floor(cur),
    duration: Math.floor(dur),
    updatedAt: Date.now()
  };

  watchHistory = [entry, ...watchHistory.filter((h) => h.id !== activeAnime.id)].slice(0, 12);
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(watchHistory));
  renderContinueWatching();
}

function renderContinueWatching() {
  if (!continueWatchingSection || !continueWatchingGrid) return;
  if (!watchHistory.length) {
    continueWatchingSection.style.display = "none";
    return;
  }

  continueWatchingSection.style.display = "block";
  continueWatchingGrid.innerHTML = watchHistory
    .map((h) => {
      const pct = h.duration > 0 ? Math.min(100, Math.round((h.currentTime / h.duration) * 100)) : 12;
      const epTag = h.mode === "trailer" ? "Trailer" : `S${h.seasonNumber} • EP ${String(h.episodeNumber).padStart(2, "0")}`;
      const timeTag = h.currentTime > 0 ? ` • ${formatTime(h.currentTime)}` : "";
      return `
      <div class="continue-card" onclick="resumeFromHistory(${h.id})">
        <img src="${escapeHtml(h.image)}" alt="${escapeHtml(h.title)}" class="continue-thumb" loading="lazy" />
        <div class="continue-info">
          <div class="continue-title">${escapeHtml(h.title)}</div>
          <div class="continue-sub"><i class="fa-solid fa-play"></i> ${epTag}${timeTag}</div>
          <div class="continue-bar">
            <div class="continue-bar-fill" style="width: ${pct}%"></div>
          </div>
        </div>
      </div>
    `;
    })
    .join("");
}

function resumeFromHistory(id) {
  const hist = watchHistory.find((h) => h.id === id);
  openAnimeInfo(id, hist);
}

function clearWatchHistory() {
  watchHistory = [];
  localStorage.removeItem(STORAGE_KEYS.HISTORY);
  renderContinueWatching();
  showToast("Watch history cleared");
}

function saveCurrentLinksOffline() {
  if (!activeAnime) return;
  const subUrl = customSubUrlInput.value.trim();
  const dubUrl = customDubUrlInput.value.trim();
  if (!subUrl && !dubUrl) {
    showToast("Enter a Sub or Dub stream URL first");
    return;
  }
  const key = activeAnime.title.toLowerCase();
  savedLinksMap[key] = {
    id: activeAnime.id,
    title: activeAnime.title,
    subUrl,
    dubUrl,
    updatedAt: new Date().toISOString()
  };
  localStorage.setItem(STORAGE_KEYS.SAVED_LINKS, JSON.stringify(savedLinksMap));
  updateLibraryBadges();
  renderSavedLinksManager();
  renderGrid();
  showToast(`Saved offline stream link for ${activeAnime.title}`);
}

function renderSavedLinksManager() {
  if (!savedLinksManagerList) return;
  const items = Object.values(savedLinksMap);
  if (!items.length) {
    savedLinksManagerList.innerHTML = `<p class="auto-desc">No saved offline links yet. Open any title and click <strong>Stream / Local / .SRT → Save Link Offline</strong>.</p>`;
    return;
  }
  savedLinksManagerList.innerHTML = items
    .map(
      (item) => `
      <div class="saved-link-row">
        <div class="saved-link-info">
          <h5>${escapeHtml(item.title)}</h5>
          <p>${escapeHtml(item.subUrl || item.dubUrl)}</p>
        </div>
        <div class="saved-link-actions">
          <button type="button" class="btn btn-primary btn-sm" data-key="${escapeHtml(item.title.toLowerCase())}" onclick="playSavedLinkItem(this.dataset.key)">
            <i class="fa-solid fa-play"></i> Play
          </button>
          <button type="button" class="btn btn-reset-inline btn-sm" data-key="${escapeHtml(item.title.toLowerCase())}" onclick="removeSavedLink(this.dataset.key)">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>
      </div>
    `
    )
    .join("");
}

function playSavedLinkItem(titleKey) {
  const saved = savedLinksMap[titleKey];
  const item = CATALOG.find((c) => c.title.toLowerCase() === titleKey);
  if (!saved || !item) return;
  closeSettingsModal();
  openAnimeInfo(item.id);
  toggleCustomStreamDrawer(true);
  playCustomStreamInputs();
}

function removeSavedLink(titleKey) {
  delete savedLinksMap[titleKey];
  localStorage.setItem(STORAGE_KEYS.SAVED_LINKS, JSON.stringify(savedLinksMap));
  updateLibraryBadges();
  renderSavedLinksManager();
  renderGrid();
  showToast("Removed saved link");
}

function exportSavedLinksJson() {
  const blob = new Blob([JSON.stringify(savedLinksMap, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "vortex-saved-links.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast("Exported saved links backup");
}

// ==========================================================================
// Media Scope & Filtering
// ==========================================================================
function setMediaScope(scope) {
  currentFilter.scope = scope;
  document.querySelectorAll(".scope-pill").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.scope === scope);
  });
  renderGrid();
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
    const mType = item.mediaType || "anime";
    if (currentFilter.scope === "anime" && mType !== "anime") return false;
    if (currentFilter.scope === "movie" && mType !== "movie") return false;
    if (currentFilter.scope === "series" && mType !== "series") return false;
    if (currentFilter.scope === "watchlist" && !isWatchlisted(item.id)) return false;
    if (currentFilter.scope === "saved" && !savedLinksMap[item.title.toLowerCase()]) return false;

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

  resultsCount.textContent = `Showing ${filtered.length} Titles`;

  if (filtered.length === 0) {
    animeGrid.innerHTML = "";
    noResultsMessage.style.display = "block";
    return;
  }

  noResultsMessage.style.display = "none";
  animeGrid.innerHTML = filtered
    .map((anime) => {
      const mType = anime.mediaType || "anime";
      const seasonText =
        mType === "movie"
          ? "Movie"
          : anime.seasonCount === 1
            ? "1 Season"
            : `${anime.seasonCount} Seasons`;
      const yearLabel =
        anime.releaseYear && anime.year && anime.releaseYear !== anime.year
          ? `${anime.releaseYear}–${anime.year}`
          : anime.releaseYear || anime.year;
      const freeBadge = anime.freeYouTube
        ? `<span class="card-free-badge" title="Playable Free Inside Website"><i class="fa-brands fa-youtube"></i> Free</span>`
        : savedLinksMap[anime.title.toLowerCase()]
          ? `<span class="card-free-badge" style="background:rgba(6,182,212,0.88)" title="Has Saved Offline Link"><i class="fa-solid fa-link"></i> Saved</span>`
          : "";
      const savedWatch = isWatchlisted(anime.id);

      return `
      <div class="anime-card" onclick="openAnimeInfo(${anime.id})">
        <div class="card-thumbnail-wrapper">
          <img src="${escapeHtml(anime.image)}" alt="${escapeHtml(anime.title)} Official Poster" class="card-thumbnail" loading="lazy" />
          <div class="card-top-badges">
            <span class="card-rating-badge"><i class="fa-solid fa-star"></i> ${anime.rating}</span>
            <span class="card-lang-badge">${escapeHtml(anime.language)}</span>
          </div>
          <button type="button" class="card-bookmark-btn ${savedWatch ? "saved" : ""}" onclick="toggleWatchlist(${anime.id}, event)" title="Toggle Watchlist">
            <i class="${savedWatch ? "fa-solid" : "fa-regular"} fa-bookmark"></i>
          </button>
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
    freeOnly: false,
    scope: "all"
  };

  categoryFilter.value = "all";
  languageFilter.value = "all";
  yearFilter.value = "all";
  searchInput.value = "";
  clearSearchBtn.style.display = "none";
  if (freeYouTubeFilterChip) freeYouTubeFilterChip.classList.remove("active");

  document.querySelectorAll(".view-toggles .chip[data-sort]").forEach((c) => c.classList.remove("active"));
  document.querySelector(".view-toggles .chip[data-sort='popular']").classList.add("active");
  document.querySelectorAll(".scope-pill").forEach((b) => b.classList.toggle("active", b.dataset.scope === "all"));

  renderGrid();
  showToast("All filters have been reset");
}

// ==========================================================================
// Live Official Discovery (AniList / TVMaze / TMDB)
// ==========================================================================
function toggleLiveDiscoveryPanel() {
  const open = liveDiscoveryPanel.style.display === "none";
  liveDiscoveryPanel.style.display = open ? "flex" : "none";
  toggleDiscoverPanelBtn.classList.toggle("active", open);
  if (open && !lastDiscoveryResults.length) {
    quickDiscoverPreset("movie");
  }
}

function setDiscoverStatus(htmlMsg, visible = true) {
  discoverStatusBar.style.display = visible ? "block" : "none";
  discoverStatusBar.innerHTML = htmlMsg;
}

async function quickDiscoverPreset(presetType) {
  discoverQueryInput.value = "";
  if (presetType === "anime") discoverProviderSelect.value = "anilist-anime";
  if (presetType === "movie") discoverProviderSelect.value = "anilist-movie";
  if (presetType === "series") discoverProviderSelect.value = "tvmaze-series";
  await runLiveDiscovery(presetType);
}

async function runLiveDiscovery(presetType = null) {
  const provider = discoverProviderSelect.value;
  const queryText = discoverQueryInput.value.trim();

  setDiscoverStatus(`<i class="fa-solid fa-spinner fa-spin"></i> Querying official metadata APIs...`);
  discoverResultsGrid.innerHTML = "";

  try {
    let items = [];

    if (provider === "anilist-anime" || provider === "anilist-movie" || (provider === "auto" && (!presetType || presetType !== "series"))) {
      const format = provider === "anilist-movie" || presetType === "movie" ? "MOVIE" : "TV";
      const alItems = await searchAniListDiscovery(queryText, format);
      items.push(...alItems);
    }

    if (provider === "tvmaze-series" || provider === "auto") {
      const tvItems = await searchTVMazeDiscovery(queryText || "Dark");
      items.push(...tvItems);
    }

    if (provider === "stremio" || provider === "auto") {
      if (window.VortexExtensions) {
        const stItems = await window.VortexExtensions.searchStremioCatalogs(queryText);
        items.push(...stItems);
      }
    }

    if (provider === "tmdb" || (provider === "auto" && sitePrefs.tmdbKey)) {
      if (!sitePrefs.tmdbKey) {
        setDiscoverStatus("To query TMDB directly, add your optional TMDB v3 API Key in <strong>Settings → Site &amp; Player</strong>.");
        return;
      }
      const tmdbItems = await searchTMDBDiscovery(queryText || "Inception");
      items.push(...tmdbItems);
    }

    lastDiscoveryResults = items.slice(0, 12);
    if (!lastDiscoveryResults.length) {
      setDiscoverStatus("No results found. Try another title or source.");
      return;
    }

    setDiscoverStatus(`Found <strong>${lastDiscoveryResults.length}</strong> official titles — automatically added to your catalog!`, true);
    discoverResultsGrid.innerHTML = lastDiscoveryResults
      .map(
        (d, idx) => `
        <div class="discover-card">
          <img src="${escapeHtml(d.image)}" alt="${escapeHtml(d.title)}" class="discover-card-img" loading="lazy" />
          <div class="discover-card-body">
            <div class="discover-card-title">${escapeHtml(d.title)}</div>
            <div class="discover-card-meta">
              <span>${escapeHtml(d.sourceLabel)}</span>
              <span>★ ${d.rating} • ${escapeHtml(d.year)}</span>
            </div>
            <div class="discover-card-actions">
              <button type="button" class="btn btn-primary btn-sm" style="flex:1" onclick="openDiscoveredItem(${idx}, false)">
                <i class="fa-solid fa-play"></i> Open &amp; Watch
              </button>
            </div>
          </div>
        </div>
      `
      )
      .join("");

    // Automatically save discovered titles permanently into catalog in background
    autoPersistDiscoveryItems(lastDiscoveryResults);
  } catch (err) {
    setDiscoverStatus(`Discovery error: ${escapeHtml(err.message)}`);
  }
}

function setBgSyncStatus(text, active = true) {
  if (!bgSyncIndicator) return;
  bgSyncIndicator.style.display = active ? "inline-flex" : "none";
  if (text) bgSyncIndicator.innerHTML = `<i class="fa-solid fa-rotate fa-spin"></i> ${text}`;
}

function buildQuickRecordFromDiscovery(d, nextId) {
  if (d.provider === "anilist" && d.media) {
    const m = d.media;
    const isMovie = d.mediaType === "movie" || m.format === "MOVIE";
    const title = m.title.english || m.title.romaji;
    const genres = m.genres?.length ? m.genres : ["Action"];
    const supportedCats = ["Action", "Fantasy", "Supernatural", "Sci-Fi", "Romance", "Psychological", "Shounen", "Dark Fantasy", "Slice of Life"];
    const filterCategories = genres.filter((g) => supportedCats.includes(g));
    if (!filterCategories.length) filterCategories.push(genres[0] || "Action");
    const ytId = m.trailer?.site === "youtube" ? (m.trailer.id || "").trim() : "";
    const year = String(m.seasonYear || "2024");
    const dur = m.duration || (isMovie ? 110 : 24);
    return {
      id: nextId,
      anilistId: m.id,
      mediaType: isMovie ? "movie" : "anime",
      needsDetailHydration: !isMovie,
      title,
      romajiTitle: m.title.romaji || title,
      category: filterCategories[0],
      filterCategories,
      genres,
      studio: m.studios?.nodes?.[0]?.name || "Official Studio",
      language: "Japanese (Sub)",
      languages: ["Japanese (Sub)", "English (Dub)", "Dual Audio"],
      year,
      releaseYear: year,
      years: [year],
      rating: m.averageScore ? Math.round((m.averageScore / 10) * 10) / 10 : 8.2,
      duration: isMovie ? `${dur}m` : `${dur}m / Ep`,
      totalEpisodes: m.episodes || 1,
      seasonCount: 1,
      image: m.coverImage.extraLarge || m.coverImage.large,
      banner: m.bannerImage || m.coverImage.extraLarge || m.coverImage.large,
      trailerId: ytId,
      embedUrl: ytId ? `https://www.youtube.com/embed/${ytId}?rel=0` : "",
      description: stripHtmlClient(m.description || ""),
      cast: (m.characters?.edges || []).map((e) => ({
        character: e.node.name.full,
        role: (e.role || "CHARACTER").replace(/\b\w/g, (c) => c.toUpperCase()),
        image: e.node.image.medium || e.node.image.large || "",
        voiceActor: e.voiceActors?.[0]?.name?.full || "TBA"
      })),
      seasons: [
        {
          seasonNumber: 1,
          title: isMovie ? "Feature Film" : "Season 1",
          year,
          episodeCount: 1,
          episodes: [
            {
              number: 1,
              title: isMovie ? title : `${title} — Episode 1`,
              synopsis: stripHtmlClient(m.description || "").slice(0, 280) || "Official release.",
              airdate: year,
              runtime: dur
            }
          ]
        }
      ]
    };
  }

  if (d.provider === "tvmaze" && d.tvmazeShow) {
    const s = d.tvmazeShow;
    const year = (s.premiered || "2024").slice(0, 4);
    const genres = s.genres?.length ? s.genres : ["Action"];
    const dur = s.averageRuntime || s.runtime || 45;
    return {
      id: nextId,
      tvmazeId: s.id,
      imdbId: s.externals?.imdb || "",
      mediaType: "series",
      needsDetailHydration: true,
      title: s.name,
      romajiTitle: s.network?.name || s.webChannel?.name || "TV Series",
      category: genres[0],
      filterCategories: genres,
      genres,
      studio: s.network?.name || s.webChannel?.name || "TV Network",
      language: "English (Dub)",
      languages: ["English (Dub)"],
      year,
      releaseYear: year,
      years: [year],
      rating: s.rating?.average || 8.0,
      duration: `${dur}m / Ep`,
      totalEpisodes: 1,
      seasonCount: 1,
      image: s.image?.original || s.image?.medium || "",
      banner: s.image?.original || s.image?.medium || "",
      trailerId: "",
      embedUrl: "",
      description: stripHtmlClient(s.summary || ""),
      cast: [],
      seasons: [
        {
          seasonNumber: 1,
          title: "Season 1",
          year,
          episodeCount: 1,
          episodes: [{ number: 1, title: s.name, synopsis: stripHtmlClient(s.summary || ""), airdate: year, runtime: dur }]
        }
      ]
    };
  }
  return null;
}

function autoPersistDiscoveryItems(discoveryItems) {
  const customList = getCustomAnimeList();
  const existingKeys = new Set(CATALOG.map((c) => c.title.toLowerCase()));
  let nextId = Math.max(0, ...CATALOG.map((c) => c.id || 0), ...customList.map((c) => c.id || 0)) + 1;
  let added = 0;

  for (const d of discoveryItems) {
    if (!d?.title) continue;
    const key = d.title.toLowerCase();
    if (existingKeys.has(key)) continue;
    const rec = buildQuickRecordFromDiscovery(d, nextId);
    if (rec && rec.image) {
      customList.push(rec);
      existingKeys.add(key);
      nextId++;
      added++;
    }
  }

  if (added > 0) {
    saveCustomAnimeList(customList);
    loadCatalog();
    renderGrid();
  }
  return added;
}

async function hydrateCatalogItemDetails(item) {
  if (!item || !item.needsDetailHydration) return item;
  try {
    let hydrated = null;
    if (item.mediaType === "series" && item.tvmazeId) {
      const showRes = await fetch(`https://api.tvmaze.com/shows/${item.tvmazeId}`);
      if (showRes.ok) {
        hydrated = await fetchTVMazeFullRecord(await showRes.json());
      }
    } else if (item.anilistId) {
      hydrated = await fetchOfficialAnimeRecord({ id: item.anilistId }, item.freeYouTube || null);
      hydrated.mediaType = item.mediaType || hydrated.mediaType;
    }

    if (!hydrated) return item;
    hydrated.id = item.id;
    hydrated.needsDetailHydration = false;

    const customList = getCustomAnimeList().map((c) =>
      c.title.toLowerCase() === item.title.toLowerCase() ? hydrated : c
    );
    saveCustomAnimeList(customList);
    loadCatalog();
    renderGrid();
    return CATALOG.find((c) => c.id === item.id) || hydrated;
  } catch {
    return item;
  }
}

async function autoBackgroundDiscoverAndPersist(force = false) {
  const lastTs = Number(localStorage.getItem(STORAGE_KEYS.AUTO_DISCOVER_TS) || 0);
  const sixHoursMs = 6 * 60 * 60 * 1000;
  const hasMovies = CATALOG.some((c) => c.mediaType === "movie");
  const hasSeries = CATALOG.some((c) => c.mediaType === "series");

  if (!force && hasMovies && hasSeries && Date.now() - lastTs < sixHoursMs) {
    return;
  }

  setBgSyncStatus("Auto-discovering Anime, Movies & Series...", true);
  let totalAdded = 0;

  try {
    // 1. Discover Trending Anime & Top Anime Movies from AniList in 2 batch queries
    const [alAnime, alMovies] = await Promise.all([
      searchAniListDiscovery("", "TV").catch(() => []),
      searchAniListDiscovery("", "MOVIE").catch(() => [])
    ]);
    totalAdded += autoPersistDiscoveryItems([...alAnime, ...alMovies]);

    // 2. Discover Popular TV Series from TVMaze in 1 batch request
    try {
      const tmRes = await fetch("https://api.tvmaze.com/shows?page=0");
      if (tmRes.ok) {
        const allShows = await tmRes.json();
        const topSeries = allShows
          .filter((s) => s.image?.medium && (s.rating?.average || 0) >= 8.2)
          .sort((a, b) => (b.weight || 0) - (a.weight || 0))
          .slice(0, 6)
          .map((show) => ({
            provider: "tvmaze",
            tvmazeShow: show,
            mediaType: "series",
            sourceLabel: "TVMaze Series",
            title: show.name,
            image: show.image.original || show.image.medium,
            year: (show.premiered || "—").slice(0, 4),
            rating: show.rating?.average || 8.0
          }));
        totalAdded += autoPersistDiscoveryItems(topSeries);
      }
    } catch {}

    // 3. Auto-sync official free YouTube presets (Muse Asia)
    const customList = getCustomAnimeList();
    for (const preset of OFFICIAL_FREE_YOUTUBE_PRESETS) {
      if (CATALOG.some((c) => c.title.toLowerCase() === preset.title.toLowerCase() && c.freeYouTube)) continue;
      try {
        const rec = await fetchOfficialAnimeRecord({ id: preset.anilistId }, preset.freeYouTube);
        const filtered = customList.filter((c) => c.title.toLowerCase() !== rec.title.toLowerCase());
        filtered.push(rec);
        customList.length = 0;
        customList.push(...filtered);
        saveCustomAnimeList(customList);
        loadCatalog();
        totalAdded++;
      } catch {}
    }

    // 4. Discover from any installed Stremio catalog addons
    if (window.VortexExtensions) {
      try {
        const stItems = await window.VortexExtensions.searchStremioCatalogs("");
        for (const st of stItems.slice(0, 4)) {
          if (CATALOG.some((c) => c.title.toLowerCase() === st.title.toLowerCase())) continue;
          const rec = await fetchStremioMetaRecord(st.stremioAddon, st.stremioMeta);
          const cl = getCustomAnimeList().filter((c) => c.title.toLowerCase() !== rec.title.toLowerCase());
          cl.push(rec);
          saveCustomAnimeList(cl);
          loadCatalog();
          totalAdded++;
        }
      } catch {}
    }

    localStorage.setItem(STORAGE_KEYS.AUTO_DISCOVER_TS, String(Date.now()));
    renderGrid();
    if (totalAdded > 0) {
      showToast(`Auto-discovered & saved ${totalAdded} official Anime, Movies & Series`);
    }
  } finally {
    setBgSyncStatus("", false);
  }
}

async function searchAniListDiscovery(searchText, format = "TV") {
  const fields = `
    id format episodes duration seasonYear averageScore genres
    title { romaji english }
    coverImage { large extraLarge }
    bannerImage
    trailer { id site }
    studios(isMain: true) { nodes { name } }
    description(asHtml: false)
    characters(sort: [ROLE, FAVOURITES_DESC], perPage: 6) {
      edges {
        role
        node { name { full } image { medium large } }
        voiceActors(language: JAPANESE, sort: FAVOURITES_DESC) { name { full } }
      }
    }
  `;
  const query = searchText
    ? `query ($search: String, $format: MediaFormat) {
        Page(page: 1, perPage: 6) {
          media(search: $search, type: ANIME, format: $format, sort: POPULARITY_DESC) { ${fields} }
        }
      }`
    : `query ($format: MediaFormat) {
        Page(page: 1, perPage: 6) {
          media(type: ANIME, format: $format, sort: POPULARITY_DESC) { ${fields} }
        }
      }`;

  const res = await fetch("https://graphql.anilist.co", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables: searchText ? { search: searchText, format } : { format } })
  });
  const json = await res.json();
  return (json?.data?.Page?.media || []).map((m) => ({
    provider: "anilist",
    anilistId: m.id,
    media: m,
    mediaType: format === "MOVIE" ? "movie" : "anime",
    sourceLabel: format === "MOVIE" ? "AniList Movie" : "AniList Anime",
    title: m.title.english || m.title.romaji,
    image: m.coverImage.extraLarge || m.coverImage.large,
    year: String(m.seasonYear || "—"),
    rating: m.averageScore ? Math.round((m.averageScore / 10) * 10) / 10 : 8.2
  }));
}

async function searchTVMazeDiscovery(searchText) {
  const res = await fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(searchText)}`);
  if (!res.ok) return [];
  const list = await res.json();
  return list
    .filter((entry) => entry.show?.image?.medium)
    .slice(0, 6)
    .map(({ show }) => ({
      provider: "tvmaze",
      tvmazeShow: show,
      mediaType: "series",
      sourceLabel: "TVMaze Series",
      title: show.name,
      image: show.image.original || show.image.medium,
      year: (show.premiered || "—").slice(0, 4),
      rating: show.rating?.average || 8.0
    }));
}

async function searchTMDBDiscovery(searchText) {
  const res = await fetch(
    `https://api.themoviedb.org/3/search/multi?api_key=${encodeURIComponent(sitePrefs.tmdbKey)}&query=${encodeURIComponent(searchText)}`
  );
  if (!res.ok) throw new Error(`TMDB returned HTTP ${res.status}`);
  const data = await res.json();
  return (data.results || [])
    .filter((r) => (r.media_type === "movie" || r.media_type === "tv") && r.poster_path)
    .slice(0, 6)
    .map((r) => ({
      provider: "tmdb",
      tmdbItem: r,
      mediaType: r.media_type === "movie" ? "movie" : "series",
      sourceLabel: r.media_type === "movie" ? "TMDB Movie" : "TMDB Series",
      title: r.title || r.name,
      image: `https://image.tmdb.org/t/p/w500${r.poster_path}`,
      year: (r.release_date || r.first_air_date || "—").slice(0, 4),
      rating: r.vote_average ? Math.round(r.vote_average * 10) / 10 : 7.8
    }));
}

async function openDiscoveredItem(idx, saveOnly = false) {
  const d = lastDiscoveryResults[idx];
  if (!d) return;

  const existing = CATALOG.find((c) => c.title.toLowerCase() === d.title.toLowerCase());
  if (existing) {
    if (!saveOnly) openAnimeInfo(existing.id);
    else showToast(`${existing.title} is already in your catalog`);
    return;
  }

  setDiscoverStatus(`<i class="fa-solid fa-spinner fa-spin"></i> Loading full official details for <strong>${escapeHtml(d.title)}</strong>...`);
  try {
    let record;
    if (d.provider === "anilist") {
      record = await fetchOfficialAnimeRecord({ id: d.anilistId });
      record.mediaType = d.mediaType;
    } else if (d.provider === "tvmaze") {
      record = await fetchTVMazeFullRecord(d.tvmazeShow);
    } else if (d.provider === "stremio-meta") {
      record = await fetchStremioMetaRecord(d.stremioAddon, d.stremioMeta);
    } else {
      record = await fetchTMDBFullRecord(d.tmdbItem);
    }

    const customList = getCustomAnimeList().filter((c) => c.title.toLowerCase() !== record.title.toLowerCase());
    customList.push(record);
    saveCustomAnimeList(customList);
    loadCatalog();
    renderGrid();

    setDiscoverStatus(`Loaded <strong>${escapeHtml(record.title)}</strong> (${record.seasonCount} season${record.seasonCount > 1 ? "s" : ""}, ${record.totalEpisodes} episodes).`);
    showToast(`Added ${record.title}`);
    if (!saveOnly) openAnimeInfo(record.id);
  } catch (err) {
    setDiscoverStatus(`Failed to load details: ${escapeHtml(err.message)}`);
  }
}

async function fetchStremioMetaRecord(addon, metaSummary) {
  let meta = metaSummary;
  try {
    const res = await fetch(`${addon.baseUrl}/meta/${metaSummary.type}/${encodeURIComponent(metaSummary.id)}.json`);
    if (res.ok) {
      const json = await res.json();
      if (json?.meta) meta = json.meta;
    }
  } catch {}

  const isMovie = meta.type === "movie";
  const year = String(meta.releaseInfo || meta.year || "2024").slice(0, 4);
  const videos = Array.isArray(meta.videos) ? meta.videos : [];
  const epMap = new Map();

  videos.forEach((v) => {
    const sNum = Number(v.season || 1);
    if (sNum <= 0) return;
    if (!epMap.has(sNum)) epMap.set(sNum, []);
    epMap.get(sNum).push({
      number: Number(v.episode || v.number || epMap.get(sNum).length + 1),
      title: v.title || v.name || `Episode ${v.episode || v.number || 1}`,
      synopsis: v.overview || v.description || meta.description || "Official episode synopsis unavailable.",
      airdate: (v.released || "").slice(0, 10) || year,
      runtime: parseInt(meta.runtime, 10) || (isMovie ? 110 : 45)
    });
  });

  const seasons = Array.from(epMap.keys())
    .sort((a, b) => a - b)
    .map((sNum) => {
      const eps = epMap.get(sNum).sort((a, b) => a.number - b.number);
      return {
        seasonNumber: sNum,
        title: `Season ${sNum}`,
        year,
        episodeCount: eps.length,
        episodes: eps
      };
    });

  if (!seasons.length) {
    seasons.push({
      seasonNumber: 1,
      title: isMovie ? "Feature Film" : "Season 1",
      year,
      episodeCount: 1,
      episodes: [
        {
          number: 1,
          title: meta.name,
          synopsis: meta.description || "Play via installed Stremio / CloudStream addons.",
          airdate: year,
          runtime: parseInt(meta.runtime, 10) || (isMovie ? 110 : 45)
        }
      ]
    });
  }

  const genres = Array.isArray(meta.genres) && meta.genres.length ? meta.genres : ["Action"];
  const ytTrailer = meta.trailers?.[0]?.source || "";
  const nextId = Math.max(0, ...CATALOG.map((c) => c.id || 0)) + 1;

  return {
    id: nextId,
    mediaType: isMovie ? "movie" : "series",
    imdbId: meta.id?.startsWith("tt") ? meta.id : "",
    title: meta.name,
    romajiTitle: addon.name,
    category: genres[0],
    filterCategories: genres,
    genres,
    studio: addon.name,
    language: "English (Dub)",
    languages: ["English (Dub)"],
    year,
    releaseYear: year,
    years: [year],
    rating: parseFloat(meta.imdbRating) || 8.0,
    duration: meta.runtime || (isMovie ? "110m" : "45m / Ep"),
    totalEpisodes: seasons.reduce((a, s) => a + s.episodeCount, 0),
    seasonCount: seasons.length,
    image: meta.poster || "",
    banner: meta.background || meta.poster || "",
    trailerId: ytTrailer,
    embedUrl: ytTrailer ? `https://www.youtube.com/embed/${ytTrailer}?rel=0` : "",
    description: meta.description || "",
    cast: (meta.cast || []).slice(0, 8).map((cName) => ({
      character: cName,
      role: "Cast",
      image: "",
      voiceActor: cName
    })),
    seasons
  };
}

async function fetchTVMazeFullRecord(show) {
  const [seasonsRes, epsRes, castRes] = await Promise.all([
    fetch(`https://api.tvmaze.com/shows/${show.id}/seasons`),
    fetch(`https://api.tvmaze.com/shows/${show.id}/episodes`),
    fetch(`https://api.tvmaze.com/shows/${show.id}/cast`)
  ]);
  const tmSeasons = seasonsRes.ok ? await seasonsRes.json() : [];
  const tmEpisodes = epsRes.ok ? await epsRes.json() : [];
  const tmCast = castRes.ok ? await castRes.json() : [];

  const today = new Date().toISOString().slice(0, 10);
  const epMap = new Map();
  tmEpisodes.forEach((ep) => {
    if (ep.airdate && ep.airdate > today) return;
    const sNum = ep.season || 1;
    if (!epMap.has(sNum)) epMap.set(sNum, []);
    epMap.get(sNum).push({
      number: ep.number || epMap.get(sNum).length + 1,
      title: (ep.name || `Episode ${ep.number}`).trim(),
      synopsis: stripHtmlClient(ep.summary) || "Official episode synopsis unavailable.",
      airdate: ep.airdate || "",
      runtime: ep.runtime || show.runtime || 45
    });
  });

  const seasonMetaMap = new Map(tmSeasons.map((s) => [s.number, s]));
  const years = new Set();
  const seasons = Array.from(epMap.keys())
    .sort((a, b) => a - b)
    .map((sNum) => {
      const eps = epMap.get(sNum).sort((a, b) => a.number - b.number);
      const meta = seasonMetaMap.get(sNum) || {};
      const sYear = (meta.premiereDate || eps[0]?.airdate || show.premiered || "").slice(0, 4);
      if (sYear) years.add(sYear);
      return {
        seasonNumber: sNum,
        title: meta.name ? `Season ${sNum}: ${meta.name}` : `Season ${sNum}`,
        year: sYear,
        episodeCount: eps.length,
        episodes: eps
      };
    });

  const firstYear = (show.premiered || "").slice(0, 4) || "2024";
  if (firstYear) years.add(firstYear);
  const genres = show.genres?.length ? show.genres : ["Action"];
  const nextId = Math.max(0, ...CATALOG.map((c) => c.id || 0)) + 1;

  return {
    id: nextId,
    mediaType: "series",
    title: show.name,
    romajiTitle: show.network?.name || show.webChannel?.name || "TV Series",
    category: genres[0],
    filterCategories: genres,
    genres,
    studio: show.network?.name || show.webChannel?.name || "TV Network",
    language: "English (Dub)",
    languages: ["English (Dub)"],
    year: seasons[seasons.length - 1]?.year || firstYear,
    releaseYear: firstYear,
    years: Array.from(years).sort(),
    rating: show.rating?.average || 8.0,
    duration: `${show.averageRuntime || show.runtime || 45}m / Ep`,
    totalEpisodes: seasons.reduce((acc, s) => acc + s.episodeCount, 0),
    seasonCount: seasons.length || 1,
    image: show.image?.original || show.image?.medium || "",
    banner: show.image?.original || show.image?.medium || "",
    trailerId: "",
    embedUrl: "",
    description: stripHtmlClient(show.summary),
    cast: tmCast.slice(0, 8).map((c) => ({
      character: c.character?.name || "Character",
      role: "Cast",
      image: c.character?.image?.medium || c.person?.image?.medium || "",
      voiceActor: c.person?.name || "Actor"
    })),
    seasons: seasons.length
      ? seasons
      : [
          {
            seasonNumber: 1,
            title: "Season 1",
            year: firstYear,
            episodeCount: 1,
            episodes: [{ number: 1, title: show.name, synopsis: stripHtmlClient(show.summary), airdate: firstYear, runtime: 45 }]
          }
        ]
  };
}

async function fetchTMDBFullRecord(item) {
  const isMovie = item.media_type === "movie";
  const detailUrl = `https://api.themoviedb.org/3/${isMovie ? "movie" : "tv"}/${item.id}?api_key=${encodeURIComponent(sitePrefs.tmdbKey)}&append_to_response=videos,credits`;
  const res = await fetch(detailUrl);
  const d = await res.json();
  const ytTrailer = (d.videos?.results || []).find((v) => v.site === "YouTube" && v.type === "Trailer") || (d.videos?.results || []).find((v) => v.site === "YouTube");
  const title = d.title || d.name;
  const year = (d.release_date || d.first_air_date || "2024").slice(0, 4);
  const genres = (d.genres || []).map((g) => g.name);
  const nextId = Math.max(0, ...CATALOG.map((c) => c.id || 0)) + 1;

  const seasons = isMovie
    ? [
        {
          seasonNumber: 1,
          title: "Feature Film",
          year,
          episodeCount: 1,
          episodes: [
            {
              number: 1,
              title,
              synopsis: d.overview || "Official synopsis unavailable.",
              airdate: d.release_date || year,
              runtime: d.runtime || 120
            }
          ]
        }
      ]
    : (d.seasons || [])
        .filter((s) => s.season_number > 0)
        .map((s) => ({
          seasonNumber: s.season_number,
          title: s.name || `Season ${s.season_number}`,
          year: (s.air_date || year).slice(0, 4),
          episodeCount: s.episode_count || 1,
          episodes: Array.from({ length: Math.min(24, s.episode_count || 1) }, (_, i) => ({
            number: i + 1,
            title: `Episode ${i + 1}`,
            synopsis: s.overview || d.overview || "Episode details from TMDB.",
            airdate: s.air_date || year,
            runtime: d.episode_run_time?.[0] || 45
          }))
        }));

  return {
    id: nextId,
    mediaType: isMovie ? "movie" : "series",
    title,
    romajiTitle: d.tagline || (isMovie ? "Feature Film" : "TV Series"),
    category: genres[0] || "Action",
    filterCategories: genres.length ? genres : ["Action"],
    genres: genres.length ? genres : ["Action"],
    studio: d.production_companies?.[0]?.name || "TMDB Official",
    language: "English (Dub)",
    languages: ["English (Dub)"],
    year,
    releaseYear: year,
    years: [year],
    rating: d.vote_average ? Math.round(d.vote_average * 10) / 10 : 7.8,
    duration: isMovie ? `${d.runtime || 120}m` : `${d.episode_run_time?.[0] || 45}m / Ep`,
    totalEpisodes: seasons.reduce((a, s) => a + s.episodeCount, 0),
    seasonCount: seasons.length || 1,
    image: d.poster_path ? `https://image.tmdb.org/t/p/w500${d.poster_path}` : "",
    banner: d.backdrop_path ? `https://image.tmdb.org/t/p/w1280${d.backdrop_path}` : "",
    trailerId: ytTrailer?.key || "",
    embedUrl: ytTrailer?.key ? `https://www.youtube.com/embed/${ytTrailer.key}?rel=0` : "",
    description: d.overview || "",
    cast: (d.credits?.cast || []).slice(0, 8).map((c) => ({
      character: c.character || "Role",
      role: "Cast",
      image: c.profile_path ? `https://image.tmdb.org/t/p/w185${c.profile_path}` : "",
      voiceActor: c.name
    })),
    seasons
  };
}

// ==========================================================================
// Info Panel & Multi-Format Independent Video Player Engine
// ==========================================================================
function openAnimeInfo(animeId, resumeHistoryItem = null) {
  const anime = CATALOG.find((a) => a.id === animeId);
  if (!anime) return;

  activeAnime = anime;
  activeSeasonNumber = resumeHistoryItem?.seasonNumber || (anime.seasons?.[0]?.seasonNumber ?? 1);
  activeEpisodeNumber = resumeHistoryItem?.episodeNumber || null;

  modalTitle.textContent = anime.title;
  modalSubtitle.textContent = anime.romajiTitle !== anime.title ? anime.romajiTitle : `${anime.studio} • ${anime.releaseYear}`;
  modalBadge.textContent = anime.language;
  updateModalBookmarkIcon();

  // Pre-fill saved offline links if any exist for this title
  const saved = savedLinksMap[anime.title.toLowerCase()];
  customSubUrlInput.value = saved?.subUrl || "";
  customDubUrlInput.value = saved?.dubUrl || "";
  playerMediaLoader.style.display = "none";
  currentResolvedStreams = [];
  activeStreamIndex = -1;
  failedStreamUids = new Set();
  if (addonStreamsBar) addonStreamsBar.style.display = "none";

  // 1. Setup Player Mode & Populate Specific Addon Selector
  const hasFree = Boolean(anime.freeYouTube);
  const hasAnyAddons = Boolean(window.VortexExtensions && window.VortexExtensions.hasAnyInstalledExtensions());
  populateAddonSelector(anime);
  switchEpisodeBtn.style.display = hasFree || hasAnyAddons ? "inline-flex" : "none";
  switchEpisodeBtn.innerHTML = hasFree
    ? `<i class="fa-solid fa-circle-play"></i> Watch Free Episode`
    : `<i class="fa-solid fa-circle-play"></i> Watch via Addons`;
  playerFreeBadge.style.display = hasFree ? "inline-flex" : "none";

  if (resumeHistoryItem && resumeHistoryItem.mode === "episode") {
    resolveAndPlayEpisodeStreams(anime, activeSeasonNumber, activeEpisodeNumber || 1, resumeHistoryItem.currentTime, true);
  } else if (resumeHistoryItem && resumeHistoryItem.mode === "custom" && (saved?.subUrl || saved?.dubUrl)) {
    toggleCustomStreamDrawer(true);
    playStreamUrl(saved.subUrl || saved.dubUrl, "Saved Stream", resumeHistoryItem.currentTime);
  } else {
    switchPlayerMode("trailer");
    if (hasAnyAddons) {
      // Pre-search Episode 1 streams and show Specific Addon Selector immediately on open
      resolveAndPlayEpisodeStreams(anime, activeSeasonNumber, 1, 0, false);
    }
  }

  // 2-4. Populate Info, Cast, Seasons & Serial Episodes
  renderInfoPanelDetails(anime, resumeHistoryItem?.episodeNumber || null);

  animeInfoModal.classList.add("open");
  document.body.style.overflow = "hidden";
  if (infoModalScroll) infoModalScroll.scrollTop = 0;

  // Hydrate full seasons, serial episodes & cast in background if auto-discovered item is compact
  if (anime.needsDetailHydration) {
    hydrateCatalogItemDetails(anime).then((hydrated) => {
      if (activeAnime && activeAnime.id === hydrated.id && hydrated.seasons) {
        activeAnime = hydrated;
        renderInfoPanelDetails(hydrated, activeEpisodeNumber);
      }
    });
  }
}

function renderInfoPanelDetails(anime, highlightEp = null) {
  infoPoster.src = anime.image;
  infoPoster.alt = `${anime.title} Official Poster`;

  const seasonCountLabel =
    anime.mediaType === "movie" ? "Feature Film" : anime.seasonCount === 1 ? "1 Season" : `${anime.seasonCount} Seasons`;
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

  selectSeason(activeSeasonNumber, highlightEp);
}

function updateSourceSwitchButtons(mode) {
  switchTrailerBtn.classList.toggle("active", mode === "trailer");
  switchEpisodeBtn.classList.toggle("active", mode === "episode");
  switchCustomBtn.classList.toggle("active", mode === "custom");
}

function toggleCustomStreamDrawer(forceOpen) {
  const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : playerMediaLoader.style.display === "none";
  playerMediaLoader.style.display = shouldOpen ? "flex" : "none";
  if (shouldOpen) updateSourceSwitchButtons("custom");
}

function switchPlayerMode(mode, resumeTime = 0) {
  if (!activeAnime) return;
  playerMode = mode;
  updateSourceSwitchButtons(mode);

  if (mode === "trailer") {
    playerModeLabel.textContent = "Official Trailer";
    vpNowPlayingTag.textContent = "Official Trailer";
    if (activeAnime.trailerId) {
      loadYouTubeIntoPlayer({ type: "video", videoId: activeAnime.trailerId, autoplay: false });
    } else {
      switchToNativeMode();
      resetNativePlayer();
      vpNowPlayingTag.textContent = "Load Stream / File";
      toggleCustomStreamDrawer(true);
    }
  } else if (mode === "episode") {
    if (activeAnime.freeYouTube) {
      playerModeLabel.textContent = `${activeAnime.title} — Free Official Stream`;
      loadEpisodeStream(activeEpisodeNumber || 1, null, resumeTime);
    } else {
      resolveAndPlayEpisodeStreams(activeAnime, activeSeasonNumber, activeEpisodeNumber || 1, resumeTime, true);
    }
  }
  updateSubtitleOverlay();
}

function loadEpisodeStream(epNumber, overridePlaylistId = null, resumeTime = 0) {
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
      autoplay: true,
      startSeconds: resumeTime
    });
  } else if (free.videoId) {
    loadYouTubeIntoPlayer({
      type: "video",
      videoId: free.videoId,
      autoplay: true,
      startSeconds: resumeTime
    });
  }
  updateSubtitleOverlay();
}

function playCustomStreamInputs() {
  const useDub = psAudioSelect.value === "dub" && customDubUrlInput.value.trim();
  const rawUrl = (useDub ? customDubUrlInput.value : customSubUrlInput.value || customDubUrlInput.value).trim();
  if (!rawUrl) {
    showToast("Enter a .mp4, .m3u8 (HLS), or YouTube link");
    return;
  }
  playStreamUrl(rawUrl, useDub ? "Custom Dub" : "Custom Stream");
}

function playStreamUrl(rawUrl, label = "Custom Stream", resumeTime = 0) {
  playerMode = "custom";
  updateSourceSwitchButtons("custom");
  const ytParsed = parseYouTubeInput(rawUrl);

  if (ytParsed) {
    playerModeLabel.textContent = `${activeAnime ? activeAnime.title + " — " : ""}${label}`;
    vpNowPlayingTag.textContent = label;
    if (ytParsed.playlistSub) {
      loadYouTubeIntoPlayer({
        type: "playlist",
        playlistId: ytParsed.playlistSub,
        index: Math.max(0, (activeEpisodeNumber || 1) - 1),
        autoplay: true,
        startSeconds: resumeTime
      });
    } else if (ytParsed.videoId) {
      loadYouTubeIntoPlayer({
        type: "video",
        videoId: ytParsed.videoId,
        autoplay: true,
        startSeconds: resumeTime
      });
    }
    return;
  }

  const isHls = rawUrl.toLowerCase().includes(".m3u8");
  playerModeLabel.textContent = `${activeAnime ? activeAnime.title + " — " : ""}${isHls ? "HLS Stream" : "Direct Video"}`;
  vpNowPlayingTag.textContent = isHls ? "HLS .m3u8" : "MP4 / Stream";
  loadNativeVideoStream(rawUrl, isHls, resumeTime);
}

// Switch between YouTube & HTML5/HLS engines
function switchToYouTubeMode() {
  activeEngine = "youtube";
  resetNativePlayer();
  nativeVideoPlayer.style.display = "none";
  ytPlayerMount.style.display = "block";
  resetQualityDropdownToYouTube();
}

function switchToNativeMode() {
  activeEngine = "native";
  stopProgressLoop();
  if (ytPlayer && typeof ytPlayer.stopVideo === "function") ytPlayer.stopVideo();
  ytPlayerMount.style.display = "none";
  nativeVideoPlayer.style.display = "block";
  vortexPlayerShell.classList.add("yt-api-ready");
}

function resetNativePlayer() {
  if (hlsInstance) {
    hlsInstance.destroy();
    hlsInstance = null;
  }
  nativeVideoPlayer.pause();
  nativeVideoPlayer.removeAttribute("src");
  nativeVideoPlayer.load();
}

function loadNativeVideoStream(srcUrl, isHls = false, resumeTime = 0) {
  switchToNativeMode();
  resetNativePlayer();

  const applyResumeAndPlay = () => {
    nativeVideoPlayer.volume = Number(vpVolumeSlider.value || 85) / 100;
    nativeVideoPlayer.playbackRate = Number(psSpeedSelect.value || 1);
    if (resumeTime > 0) nativeVideoPlayer.currentTime = resumeTime;
    nativeVideoPlayer.play().catch(() => {});
  };

  if (isHls && typeof Hls !== "undefined" && Hls.isSupported()) {
    hlsInstance = new Hls({ enableWorker: true });
    hlsInstance.loadSource(srcUrl);
    hlsInstance.attachMedia(nativeVideoPlayer);
    hlsInstance.on(Hls.Events.MANIFEST_PARSED, (_ev, data) => {
      populateHlsQualityOptions(data.levels || []);
      applyResumeAndPlay();
    });
    hlsInstance.on(Hls.Events.ERROR, (_ev, data) => {
      if (data.fatal) handlePlaybackFailure(`HLS error: ${data.details}`);
    });
  } else {
    nativeVideoPlayer.src = srcUrl;
    nativeVideoPlayer.addEventListener("loadedmetadata", applyResumeAndPlay, { once: true });
  }
}

function populateHlsQualityOptions(levels) {
  psQualitySelect.innerHTML = `<option value="hls:-1" selected>Auto (Adaptive)</option>`;
  levels.forEach((lvl, idx) => {
    const label = lvl.height ? `${lvl.height}p` : `Level ${idx + 1}`;
    psQualitySelect.innerHTML += `<option value="hls:${idx}">${label}</option>`;
  });
}

function resetQualityDropdownToYouTube() {
  psQualitySelect.innerHTML = `
    <option value="default" selected>Auto</option>
    <option value="hd1080">1080p HD</option>
    <option value="hd720">720p HD</option>
    <option value="large">480p SD</option>
    <option value="medium">360p</option>
  `;
}

// .SRT -> .VTT Subtitle Converter & Cue Renderer
function srtToVtt(srtText) {
  const normalized = srtText.replace(/\r+/g, "").trim();
  if (normalized.startsWith("WEBVTT")) return normalized;
  const vttBody = normalized
    .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2")
    .replace(/(\d{2}:\d{2}),(\d{3})/g, "$1.$2");
  return `WEBVTT\n\n${vttBody}\n`;
}

function attachSubtitleText(rawText, fileName = "subtitles.vtt") {
  const vttContent = srtToVtt(rawText);
  if (currentSubtitleBlobUrl) URL.revokeObjectURL(currentSubtitleBlobUrl);
  currentSubtitleBlobUrl = URL.createObjectURL(new Blob([vttContent], { type: "text/vtt" }));

  // Remove prior tracks
  nativeVideoPlayer.querySelectorAll("track").forEach((t) => t.remove());
  const track = document.createElement("track");
  track.kind = "subtitles";
  track.label = fileName;
  track.srclang = "en";
  track.src = currentSubtitleBlobUrl;
  track.default = true;
  nativeVideoPlayer.appendChild(track);

  track.addEventListener("load", () => {
    const textTrack = nativeVideoPlayer.textTracks?.[0];
    if (!textTrack) return;
    textTrack.mode = "hidden"; // Render cleanly in our glass overlay!
    textTrack.oncuechange = () => {
      if (!subtitlesOn) return;
      const cue = textTrack.activeCues?.[0];
      playerSubtitleText.textContent = cue ? cue.text : "";
      playerSubtitlesOverlay.style.display = cue ? "block" : "none";
    };
  });

  subtitlesOn = true;
  psAudioSelect.value = "sub";
  updateSubtitleOverlay();
  showToast(`Loaded subtitles: ${fileName}`);
}

function toggleNativeSubtitleTracks(enabled) {
  if (!nativeVideoPlayer.textTracks) return;
  for (let i = 0; i < nativeVideoPlayer.textTracks.length; i++) {
    nativeVideoPlayer.textTracks[i].mode = enabled ? "hidden" : "disabled";
  }
}

function loadYouTubeIntoPlayer(config) {
  switchToYouTubeMode();
  if (!ytApiReady || typeof YT === "undefined" || !YT.Player) {
    ytPendingLoad = config;
    vortexPlayerShell.classList.remove("yt-api-ready");
    if (ytPlayerMount && !ytPlayer) {
      const origin = window.location.protocol.startsWith("http") ? `&origin=${encodeURIComponent(window.location.origin)}` : "";
      const src =
        config.type === "playlist"
          ? `https://www.youtube.com/embed/videoseries?list=${config.playlistId}&index=${config.index || 0}&controls=1&modestbranding=1&rel=0&enablejsapi=1${origin}`
          : `https://www.youtube.com/embed/${config.videoId}?controls=1&modestbranding=1&rel=0&enablejsapi=1${config.autoplay ? "&autoplay=1" : ""}${origin}`;
      ytPlayerMount.innerHTML = `<iframe src="${src}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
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
    ytPlayerMount.innerHTML = `<div id="ytApiFrameHost"></div>`;
    const initOpts = {
      width: "100%",
      height: "100%",
      playerVars,
      events: {
        onReady: (ev) => {
          vortexPlayerShell.classList.add("yt-api-ready");
          ev.target.setVolume(Number(vpVolumeSlider.value || 85));
          if (config.type === "playlist") {
            ev.target.loadPlaylist({ list: config.playlistId, listType: "playlist", index: config.index || 0, startSeconds: config.startSeconds || 0 });
          } else if (config.autoplay) {
            ev.target.loadVideoById({ videoId: config.videoId, startSeconds: config.startSeconds || 0 });
          }
          startProgressLoop();
        },
        onStateChange: handleYTStateChange,
        onError: () => {
          if (playerMode === "episode" && currentResolvedStreams.length > 1) {
            handlePlaybackFailure("YouTube stream unavailable or region-restricted.");
          }
        }
      }
    };
    if (config.type === "video") initOpts.videoId = config.videoId;
    ytPlayer = new YT.Player("ytApiFrameHost", initOpts);
  } else {
    vortexPlayerShell.classList.add("yt-api-ready");
    if (config.type === "playlist") {
      ytPlayer.loadPlaylist({ list: config.playlistId, listType: "playlist", index: config.index || 0, startSeconds: config.startSeconds || 0 });
    } else if (config.autoplay) {
      ytPlayer.loadVideoById({ videoId: config.videoId, startSeconds: config.startSeconds || 0 });
    } else {
      ytPlayer.cueVideoById({ videoId: config.videoId, startSeconds: config.startSeconds || 0 });
    }
    startProgressLoop();
  }
}

function handleYTStateChange(event) {
  if (typeof YT === "undefined" || activeEngine !== "youtube") return;
  if (event.data === YT.PlayerState.PLAYING) {
    isPlaying = true;
    updatePlayIcons(true);
    const rate = Number(psSpeedSelect.value || 1);
    if (typeof ytPlayer.setPlaybackRate === "function") ytPlayer.setPlaybackRate(rate);
  } else if (event.data === YT.PlayerState.PAUSED) {
    isPlaying = false;
    updatePlayIcons(false);
    recordWatchProgress();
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
  if (activeEngine === "native") {
    if (nativeVideoPlayer.paused) nativeVideoPlayer.play().catch(() => {});
    else nativeVideoPlayer.pause();
    return;
  }
  if (!ytPlayer || typeof ytPlayer.getPlayerState !== "function") return;
  if (ytPlayer.getPlayerState() === 1) ytPlayer.pauseVideo();
  else ytPlayer.playVideo();
}

function seekRelative(deltaSec) {
  if (activeEngine === "native") {
    const dur = nativeVideoPlayer.duration || 0;
    const cur = nativeVideoPlayer.currentTime || 0;
    nativeVideoPlayer.currentTime = Math.max(0, Math.min(dur || cur + deltaSec, cur + deltaSec));
    return;
  }
  if (!ytPlayer || typeof ytPlayer.getCurrentTime !== "function") return;
  const cur = ytPlayer.getCurrentTime() || 0;
  const dur = ytPlayer.getDuration() || 0;
  ytPlayer.seekTo(Math.max(0, Math.min(dur || cur + deltaSec, cur + deltaSec)), true);
}

function skipIntro() {
  seekRelative(85);
  showToast("Skipped intro (+85s)");
}

function seekFromProgressBar(e) {
  const rect = e.currentTarget.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  if (activeEngine === "native") {
    const dur = nativeVideoPlayer.duration || 0;
    if (dur > 0) nativeVideoPlayer.currentTime = ratio * dur;
  } else if (ytPlayer && typeof ytPlayer.getDuration === "function") {
    const dur = ytPlayer.getDuration() || 0;
    if (dur > 0) ytPlayer.seekTo(ratio * dur, true);
  }
  vpProgressFill.style.width = `${ratio * 100}%`;
  vpSeekSlider.value = String(ratio * 100);
}

function togglePlayerMute() {
  if (activeEngine === "native") {
    nativeVideoPlayer.muted = !nativeVideoPlayer.muted;
    isMuted = nativeVideoPlayer.muted;
    updateVolumeIcon(isMuted ? 0 : Number(vpVolumeSlider.value || 85));
    return;
  }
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
  if (vol === 0 || isMuted) vpMuteBtn.innerHTML = `<i class="fa-solid fa-volume-xmark"></i>`;
  else if (vol < 50) vpMuteBtn.innerHTML = `<i class="fa-solid fa-volume-low"></i>`;
  else vpMuteBtn.innerHTML = `<i class="fa-solid fa-volume-high"></i>`;
}

function togglePlayerSubtitles() {
  subtitlesOn = !subtitlesOn;
  if (!subtitlesOn) psAudioSelect.value = "off";
  else if (psAudioSelect.value === "off") psAudioSelect.value = "sub";
  toggleNativeSubtitleTracks(subtitlesOn);
  updateSubtitleOverlay();
}

function updateSubtitleOverlay() {
  vpSubtitleBtn.classList.toggle("active", subtitlesOn);
  if (!subtitlesOn || !activeAnime) {
    playerSubtitlesOverlay.style.display = "none";
    return;
  }
  // If native video has loaded .vtt/.srt cues, oncuechange handles text
  if (activeEngine === "native" && nativeVideoPlayer.textTracks?.length > 0) {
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

function togglePictureInPicture() {
  if (activeEngine !== "native" || !document.pictureInPictureEnabled) {
    showToast("Picture-in-Picture works with Direct .mp4 / .m3u8 or Local Video streams");
    return;
  }
  if (document.pictureInPictureElement) {
    document.exitPictureInPicture().catch(() => {});
  } else {
    nativeVideoPlayer.requestPictureInPicture?.().catch(() => {});
  }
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
    if (activeEngine !== "youtube" || !ytPlayer || typeof ytPlayer.getCurrentTime !== "function") return;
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
    historySaveCounter++;
    if (isPlaying && historySaveCounter % 6 === 0) recordWatchProgress();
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
function selectSeason(seasonNumber, highlightEp = null) {
  if (!activeAnime) return;
  const season = activeAnime.seasons.find((s) => s.seasonNumber === seasonNumber) || activeAnime.seasons[0];
  if (!season) return;

  activeSeasonNumber = season.seasonNumber;
  activeEpisodeNumber = highlightEp;

  seasonSelect.value = String(season.seasonNumber);
  document.querySelectorAll(".season-pill-btn").forEach((btn) => {
    btn.classList.toggle("active", Number(btn.dataset.season) === season.seasonNumber);
  });

  selectedSeasonHeading.textContent = `${season.title} (${season.year}) — Episodes`;
  selectedSeasonEpCount.textContent = `${season.episodes.length} Episodes`;

  episodesSerialList.innerHTML = season.episodes
    .map((ep) => {
      const epStr = String(ep.number).padStart(2, "0");
      const isAct = highlightEp === ep.number ? "active" : "";
      return `
      <div class="episode-row ${isAct}" data-ep="${ep.number}" onclick="selectEpisode(${ep.number})">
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

// ==========================================================================
// Core Episode Stream Playback via Stremio Addons, CloudStream Extensions,
// Free Official YouTube & Saved Links (Race-Safe & Non-Repeating Error Logic)
// ==========================================================================
function populateAddonSelector(anime) {
  if (!activeAddonSelect || !window.VortexExtensions) return;
  const prevVal = activeAddonSelect.value || "all";
  const opts = window.VortexExtensions.getSelectableSources(anime, savedLinksMap);
  activeAddonSelect.innerHTML = opts
    .map((o) => `<option value="${escapeHtml(o.uid)}">${escapeHtml(o.label)}</option>`)
    .join("");
  if (opts.some((o) => o.uid === prevVal)) {
    activeAddonSelect.value = prevVal;
  } else {
    activeAddonSelect.value = "all";
  }
}

function onAddonSelectorChange() {
  if (!activeAnime) return;
  const targetEp = activeEpisodeNumber || 1;
  resolveAndPlayEpisodeStreams(activeAnime, activeSeasonNumber, targetEp, 0, true);
}

function retryEpisodeWithSelectedAddon() {
  if (!activeAnime) return;
  const targetEp = activeEpisodeNumber || 1;
  resolveAndPlayEpisodeStreams(activeAnime, activeSeasonNumber, targetEp, 0, true);
}

function selectEpisode(epNumber) {
  activeEpisodeNumber = epNumber;
  document.querySelectorAll(".episode-row").forEach((row) => {
    row.classList.toggle("active", Number(row.dataset.ep) === epNumber);
  });

  if (!activeAnime) return;
  resolveAndPlayEpisodeStreams(activeAnime, activeSeasonNumber, epNumber, 0, true);
}

async function resolveAndPlayEpisodeStreams(anime, seasonNumber, epNumber, resumeTime = 0, autoPlay = true) {
  // 1. Cancel any older in-flight stream request so rapid episode switches never collide
  if (activeStreamAbortController) {
    activeStreamAbortController.abort();
  }
  activeStreamAbortController = new AbortController();
  const requestId = ++activeStreamRequestId;

  // 2. Cleanly reset failed-stream set and UI state for the newly chosen episode
  failedStreamUids = new Set();
  currentResolvedStreams = [];
  activeStreamIndex = -1;

  const season = anime.seasons.find((s) => s.seasonNumber === seasonNumber);
  const ep = season && season.episodes.find((item) => item.number === epNumber);
  const epLabel = `S${seasonNumber} • EP ${String(epNumber).padStart(2, "0")}`;
  const epTitle = ep ? `: ${ep.title}` : "";
  const chosenAddonUid = activeAddonSelect ? activeAddonSelect.value : "all";

  if (autoPlay) vpNowPlayingTag.textContent = epLabel;
  if (addonStreamsBar) {
    addonStreamsBar.style.display = "flex";
    addonStreamsLabel.textContent = `Searching ${chosenAddonUid === "all" ? "addons" : "selected addon"} for ${epLabel}...`;
    addonStreamsList.innerHTML = `<span class="auto-desc"><i class="fa-solid fa-spinner fa-spin"></i> Checking selected Stremio / CloudStream sources...</span>`;
  }

  try {
    const result = window.VortexExtensions
      ? await window.VortexExtensions.resolveStreamsForEpisode(
          anime,
          seasonNumber,
          epNumber,
          savedLinksMap,
          activeStreamAbortController.signal,
          chosenAddonUid
        )
      : { streams: [], diagnostics: [] };

    // Ignore stale response if user already clicked another episode or closed modal
    if (requestId !== activeStreamRequestId || !activeAnime || activeAnime.id !== anime.id) return;

    const resolved = result.streams || [];
    const diagnostics = result.diagnostics || [];
    currentResolvedStreams = resolved;
    renderResolvedStreamChips(epLabel, diagnostics);

    const firstPlayableIdx = resolved.findIndex((s) => s.playableInBrowser);
    if (autoPlay && firstPlayableIdx >= 0) {
      playStreamCandidate(firstPlayableIdx, resumeTime);
      if (infoModalScroll) infoModalScroll.scrollTo({ top: 0, behavior: "smooth" });
      showToast(`Playing ${epLabel}${epTitle}`);
    } else if (autoPlay) {
      const diagSummary = diagnostics.length ? diagnostics.join(" • ") : "No stream addons installed";
      addonStreamsLabel.textContent = resolved.length
        ? `${epLabel} — ${resolved.length} source(s) found (not browser-playable)`
        : `${epLabel} — ${diagSummary}`;
      updateSubtitleOverlay();
      recordWatchProgress();
      showToast(`${epLabel}: ${diagSummary}`);
    }
  } catch (err) {
    if (err.name === "AbortError") return;
    if (requestId !== activeStreamRequestId) return;
    if (addonStreamsLabel) addonStreamsLabel.textContent = `${epLabel} — Addon lookup error`;
    if (addonStreamsList) addonStreamsList.innerHTML = `<span class="auto-desc">${escapeHtml(err.message)}</span>`;
  }
}

function renderResolvedStreamChips(epLabel, diagnostics = []) {
  if (!addonStreamsBar || !addonStreamsList) return;
  addonStreamsBar.style.display = "flex";
  if (!currentResolvedStreams.length) {
    const hasInstalled = window.VortexExtensions && window.VortexExtensions.getInstalled().length > 0;
    addonStreamsLabel.textContent = hasInstalled
      ? `${epLabel} — Addon Results (0 Streams)`
      : `${epLabel} — No Addon / Extension Streams`;
    addonStreamsList.innerHTML = diagnostics.length
      ? `<span class="auto-desc">${escapeHtml(diagnostics.join(" • "))}</span>`
      : `<span class="auto-desc">Install a Stremio stream addon or CloudStream-Web extension in <strong>Manage Addons</strong>, or use <strong>Stream / Local / .SRT</strong> above.</span>`;
    return;
  }

  addonStreamsLabel.textContent = `${epLabel} — Available Streams (${currentResolvedStreams.length})`;
  addonStreamsList.innerHTML = currentResolvedStreams
    .map((s, idx) => {
      const isAct = idx === activeStreamIndex ? "active" : "";
      const isFailed = failedStreamUids.has(s.uid) ? "failed" : "";
      const isUnplayable = !s.playableInBrowser ? "unplayable" : "";
      const titleTip = s.notWebReadyReason ? `${s.title} (${s.notWebReadyReason})` : s.title;
      return `
      <button type="button" class="stream-source-chip ${isAct} ${isFailed} ${isUnplayable}" onclick="playStreamCandidate(${idx})" title="${escapeHtml(titleTip)}">
        <span>${escapeHtml(s.provider)} • ${escapeHtml(s.title)}</span>
        <span class="stream-fmt-tag">${escapeHtml(s.formatLabel || s.quality)}</span>
      </button>
    `;
    })
    .join("");
}

function playStreamCandidate(idx, resumeTime = 0) {
  const stream = currentResolvedStreams[idx];
  if (!stream || !activeAnime) return;

  if (!stream.playableInBrowser) {
    if (stream.externalUrl) {
      showToast(`"${stream.provider}" is an external link only (not embeddable).`);
    } else {
      showToast(stream.notWebReadyReason || "This stream format cannot play in a web browser.");
    }
    return;
  }

  activeStreamIndex = idx;
  const epLabel = `S${activeSeasonNumber} • EP ${String(activeEpisodeNumber || 1).padStart(2, "0")}`;
  renderResolvedStreamChips(epLabel);

  playerMode = "episode";
  updateSourceSwitchButtons("episode");
  playerModeLabel.textContent = `${activeAnime.title} — ${epLabel} (${stream.provider})`;
  vpNowPlayingTag.textContent = `${epLabel} • ${stream.formatLabel || "Stream"}`;

  // Cleanly stop previous playback engine before loading new stream
  resetNativePlayer();
  if (ytPlayer && typeof ytPlayer.stopVideo === "function") ytPlayer.stopVideo();

  // Attach subtitles returned by Stremio / CloudStream extension if present
  if (Array.isArray(stream.subtitles) && stream.subtitles.length > 0 && stream.subtitles[0].url) {
    fetch(stream.subtitles[0].url)
      .then((r) => (r.ok ? r.text() : null))
      .then((txt) => {
        if (txt) attachSubtitleText(txt, `${stream.subtitles[0].lang || "Sub"}.vtt`);
      })
      .catch(() => {});
  }

  if (stream.isYouTube) {
    if (stream.playlistSub || stream.playlistDub) {
      const plist =
        psAudioSelect.value === "dub" && stream.playlistDub ? stream.playlistDub : stream.playlistSub;
      loadYouTubeIntoPlayer({
        type: "playlist",
        playlistId: plist,
        index: Math.max(0, (activeEpisodeNumber || 1) - 1),
        autoplay: true,
        startSeconds: resumeTime
      });
    } else if (stream.ytId) {
      loadYouTubeIntoPlayer({
        type: "video",
        videoId: stream.ytId,
        autoplay: true,
        startSeconds: resumeTime
      });
    } else if (stream.url) {
      const parsed = parseYouTubeInput(stream.url);
      if (parsed?.videoId) {
        loadYouTubeIntoPlayer({ type: "video", videoId: parsed.videoId, autoplay: true, startSeconds: resumeTime });
      }
    }
  } else if (stream.url) {
    loadNativeVideoStream(stream.url, Boolean(stream.isM3u8), resumeTime);
  }

  updateSubtitleOverlay();
  recordWatchProgress();
}

// Single-pass non-repeating fallback if a stream fails to load
function handlePlaybackFailure(reasonMsg) {
  const current = currentResolvedStreams[activeStreamIndex];
  if (current) {
    if (failedStreamUids.has(current.uid)) return; // Guard against duplicate error events
    failedStreamUids.add(current.uid);
  }

  const nextIdx = currentResolvedStreams.findIndex(
    (s, idx) => idx !== activeStreamIndex && s.playableInBrowser && !failedStreamUids.has(s.uid)
  );
  const epLabel = `S${activeSeasonNumber} • EP ${String(activeEpisodeNumber || 1).padStart(2, "0")}`;
  renderResolvedStreamChips(epLabel);

  if (nextIdx >= 0) {
    showToast(`Switching stream (${reasonMsg})`);
    playStreamCandidate(nextIdx, 0);
  } else {
    resetNativePlayer();
    showToast(reasonMsg || "No other playable stream available for this episode.");
  }
}

function closeAnimeInfo() {
  if (activeStreamAbortController) {
    activeStreamAbortController.abort();
    activeStreamAbortController = null;
  }
  activeStreamRequestId++;
  recordWatchProgress();
  animeInfoModal.classList.remove("open");
  stopProgressLoop();
  togglePlayerSettings(false);
  resetNativePlayer();
  if (ytPlayer && typeof ytPlayer.stopVideo === "function") {
    ytPlayer.stopVideo();
  }
  if (ytPlayerMount && !ytPlayer) ytPlayerMount.innerHTML = "";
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
// Settings Modal, Stremio/CloudStream Extensions & Auto-Sync Workflow
// ==========================================================================
function openSettingsModal() {
  renderSavedLinksManager();
  renderInstalledExtensions();
  settingsModal.classList.add("open");
  document.body.style.overflow = "hidden";
}

function openExtensionsSettings() {
  if (animeInfoModal.classList.contains("open")) closeAnimeInfo();
  openSettingsModal();
  switchSettingsTab("extensions");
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
  document.getElementById("settingsTabExtensions").classList.toggle("active", tabName === "extensions");
  document.getElementById("settingsTabLibrary").classList.toggle("active", tabName === "library");
  document.getElementById("settingsTabPreferences").classList.toggle("active", tabName === "preferences");
}

function setExtStatus(htmlMsg, visible = true) {
  if (!extensionStatusBanner) return;
  extensionStatusBanner.style.display = visible ? "block" : "none";
  extensionStatusBanner.innerHTML = htmlMsg;
}

async function handleInstallStremioAddon() {
  const url = stremioManifestInput.value.trim();
  if (!url) {
    setExtStatus("Paste a Stremio <code>manifest.json</code> URL first.");
    return;
  }
  setExtStatus(`<i class="fa-solid fa-spinner fa-spin"></i> Fetching Stremio addon manifest...`);
  try {
    const entry = await window.VortexExtensions.installStremioAddon(url);
    stremioManifestInput.value = "";
    renderInstalledExtensions();
    setExtStatus(`Installed Stremio addon <strong>${escapeHtml(entry.name)}</strong> (v${escapeHtml(entry.version)}) — resources: ${escapeHtml(entry.resources.join(", "))}.`);
    showToast(`Added Stremio addon: ${entry.name}`);
  } catch (err) {
    setExtStatus(`Could not install Stremio addon: ${escapeHtml(err.message)}`);
  }
}

async function installPresetCinemetaAddon() {
  stremioManifestInput.value = "https://v3-cinemeta.strem.io/manifest.json";
  await handleInstallStremioAddon();
}

async function handleInstallCloudStreamExt() {
  const inputVal = cloudstreamRepoInput.value.trim();
  if (!inputVal) {
    setExtStatus("Paste a CloudStream <code>repo.json</code> / <code>plugins.json</code> URL or Extension JSON.");
    return;
  }
  setExtStatus(`<i class="fa-solid fa-spinner fa-spin"></i> Loading CloudStream extension / repository...`);
  try {
    const res = await window.VortexExtensions.installCloudStreamExtension(inputVal);
    cloudstreamRepoInput.value = "";
    renderInstalledExtensions();
    setExtStatus(escapeHtml(res.note));
    showToast("CloudStream extension added");
  } catch (err) {
    setExtStatus(`Could not install CloudStream extension: ${escapeHtml(err.message)}`);
  }
}

async function handleInstallSampleCloudStreamExt() {
  try {
    const res = await window.VortexExtensions.installSampleCloudStreamExtension();
    renderInstalledExtensions();
    setExtStatus(`Installed sample CloudStream-Web provider! Open <strong>Solo Leveling → Season 1 → EP 01</strong> to test direct MP4 playback via extensions.`);
    showToast(res.note);
  } catch (err) {
    setExtStatus(`Error: ${escapeHtml(err.message)}`);
  }
}

function renderInstalledExtensions() {
  if (!installedExtensionsList || !window.VortexExtensions) return;
  const list = window.VortexExtensions.getInstalled();
  if (!list.length) {
    installedExtensionsList.innerHTML = `<p class="auto-desc">No Stremio addons or CloudStream extensions installed yet.</p>`;
    return;
  }

  installedExtensionsList.innerHTML = list
    .map((ext, extIdx) => {
      const kindLabel =
        ext.kind === "stremio"
          ? "Stremio Addon"
          : ext.kind === "cloudstream-web"
            ? "CloudStream Web"
            : `CloudStream Repo (${ext.plugins?.length || 0} plugins)`;
      const detail =
        ext.kind === "stremio"
          ? `Resources: ${(ext.resources || []).join(", ")} • Types: ${(ext.types || []).join(", ")}`
          : ext.description || "";
      const browseBtn =
        ext.kind === "cloudstream-repo" && (ext.plugins?.length || 0) > 0
          ? `<button type="button" class="btn btn-glass btn-sm" onclick="toggleRepoPluginsDrawer(${extIdx})">
               <i class="fa-solid fa-list"></i> Browse Plugins (${ext.plugins.length})
             </button>`
          : "";
      const drawerHtml =
        ext.kind === "cloudstream-repo" && (ext.plugins?.length || 0) > 0
          ? `<div id="repoDrawer_${extIdx}" class="repo-plugins-drawer" style="display: none;">
               <input type="text" class="glass-input pml-input" placeholder="Filter ${ext.plugins.length} plugins by name, language, or type..." oninput="filterRepoPlugins(${extIdx}, this.value)" />
               <div id="repoPluginsList_${extIdx}" class="repo-plugins-list">${renderRepoPluginRows(ext, "")}</div>
             </div>`
          : "";

      return `
      <div class="saved-link-row" style="flex-direction: column; align-items: stretch;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:0.75rem;">
          <div class="saved-link-info">
            <h5>${escapeHtml(ext.name)} <span class="ext-kind-pill">${escapeHtml(kindLabel)}</span></h5>
            <p>${escapeHtml(detail)}</p>
          </div>
          <div class="saved-link-actions">
            ${browseBtn}
            <button type="button" class="btn btn-glass btn-sm" data-uid="${escapeHtml(ext.uid)}" onclick="toggleExtensionItem(this.dataset.uid)">
              ${ext.enabled ? "Enabled" : "Disabled"}
            </button>
            <button type="button" class="btn btn-reset-inline btn-sm" data-uid="${escapeHtml(ext.uid)}" onclick="removeExtensionItem(this.dataset.uid)">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </div>
        ${drawerHtml}
      </div>
    `;
    })
    .join("");
}

function renderRepoPluginRows(ext, filterQuery) {
  const q = (filterQuery || "").toLowerCase().trim();
  const plugins = (ext.plugins || []).filter(
    (p) =>
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.description || "").toLowerCase().includes(q) ||
      (p.lang || "").toLowerCase().includes(q) ||
      (p.tvTypes || []).join(" ").toLowerCase().includes(q)
  );
  if (!plugins.length) return `<p class="auto-desc">No matching plugins in repository.</p>`;
  return plugins
    .slice(0, 50)
    .map((p) => {
      const typesStr = (p.tvTypes || []).join(", ") || "Media";
      const badge = p.isAndroidCs3 ? ".cs3 Android" : "Web";
      const iconHtml = p.iconUrl
        ? `<img src="${escapeHtml(p.iconUrl)}" alt="" class="repo-plugin-icon" loading="lazy" />`
        : `<span class="repo-plugin-icon" style="display:flex;align-items:center;justify-content:center;"><i class="fa-solid fa-plug"></i></span>`;
      const pluginUid = `csplugin:${ext.uid}::${p.name}`;
      return `
      <div class="repo-plugin-row">
        ${iconHtml}
        <div class="repo-plugin-meta">
          <strong>${escapeHtml(p.name)} <span class="ext-kind-pill">${escapeHtml(p.lang || "en")} • ${escapeHtml(badge)}</span></strong>
          <span>${escapeHtml(typesStr)}${p.description ? " — " + escapeHtml(p.description) : ""}</span>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-puid="${escapeHtml(pluginUid)}" onclick="selectPluginForPlayer(this.dataset.puid)">
          Select
        </button>
      </div>
    `;
    })
    .join("");
}

function toggleRepoPluginsDrawer(extIdx) {
  const el = document.getElementById(`repoDrawer_${extIdx}`);
  if (el) el.style.display = el.style.display === "none" ? "flex" : "none";
}

function filterRepoPlugins(extIdx, query) {
  const list = window.VortexExtensions.getInstalled();
  const ext = list[extIdx];
  const container = document.getElementById(`repoPluginsList_${extIdx}`);
  if (ext && container) {
    container.innerHTML = renderRepoPluginRows(ext, query);
  }
}

function selectPluginForPlayer(pluginUid) {
  if (activeAddonSelect) {
    // Ensure option exists and select it
    if (!Array.from(activeAddonSelect.options).some((o) => o.value === pluginUid)) {
      const opt = document.createElement("option");
      opt.value = pluginUid;
      opt.textContent = pluginUid.split("::").pop();
      activeAddonSelect.appendChild(opt);
    }
    activeAddonSelect.value = pluginUid;
  }
  showToast(`Selected plugin: ${pluginUid.split("::").pop()}`);
  closeSettingsModal();
  if (activeAnime) {
    openAnimeInfo(activeAnime.id);
  } else if (CATALOG.length) {
    openAnimeInfo(CATALOG[0].id);
  }
}

function toggleExtensionItem(uid) {
  window.VortexExtensions.toggleExtensionEnabled(uid);
  renderInstalledExtensions();
  showToast("Updated extension status");
}

function removeExtensionItem(uid) {
  window.VortexExtensions.removeExtension(uid);
  renderInstalledExtensions();
  showToast("Removed extension");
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
        format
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
  if (!media) throw new Error("Title not found on AniList.");

  const title = media.title.english || media.title.romaji;
  const durationNum = media.duration || 24;
  const isMovie = media.format === "MOVIE";

  let seasons = [];
  const years = new Set();
  if (!isMovie) {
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
  }

  const firstYear = String(media.seasonYear || (seasons[0]?.year || "2024"));
  if (firstYear) years.add(firstYear);
  if (!seasons.length) {
    seasons = [
      {
        seasonNumber: 1,
        title: isMovie ? "Feature Film" : "Season 1",
        year: firstYear,
        episodeCount: 1,
        episodes: [
          {
            number: 1,
            title: isMovie ? title : `${title} — Episode 1`,
            synopsis: stripHtmlClient(media.description).slice(0, 320) || "Official release.",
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
    mediaType: isMovie ? "movie" : "anime",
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
    duration: isMovie ? `${durationNum}m` : `${durationNum}m / Ep`,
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
  localStorage.removeItem(STORAGE_KEYS.AUTO_DISCOVER_TS);
  loadCatalog();
  renderGrid();
  setAutoStatus("Cleared browser-imported titles. Showing base repository catalog.");
  showToast("Cleared browser-added titles");
}

function showToast(msg) {
  toastText.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}
