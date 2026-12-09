// VortexAnime Interactive Engine & Info Panel

// State Management
let currentFilter = {
  category: "all",
  language: "all",
  year: "all",
  search: "",
  sort: "popular"
};

let activeAnime = null;
let activeSeasonNumber = 1;
let activeEpisodeNumber = null;

// DOM Elements
const animeGrid = document.getElementById("animeGrid");
const categoryFilter = document.getElementById("categoryFilter");
const languageFilter = document.getElementById("languageFilter");
const yearFilter = document.getElementById("yearFilter");
const searchInput = document.getElementById("searchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");
const resetFiltersBtn = document.getElementById("resetFiltersBtn");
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
const trailerFrame = document.getElementById("trailerFrame");
const trailerYoutubeLink = document.getElementById("trailerYoutubeLink");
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

// Toast
const toast = document.getElementById("toast");
const toastText = document.getElementById("toastText");

// Initialize Website
document.addEventListener("DOMContentLoaded", () => {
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

function hydrateHero() {
  if (!Array.isArray(ANIME_DATA) || ANIME_DATA.length === 0) return;
  const featured = ANIME_DATA[0];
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

  // Sorting Chips
  document.querySelectorAll(".view-toggles .chip").forEach((chip) => {
    chip.addEventListener("click", (e) => {
      document.querySelectorAll(".view-toggles .chip").forEach((c) => c.classList.remove("active"));
      e.target.classList.add("active");
      currentFilter.sort = e.target.dataset.sort;
      renderGrid();
    });
  });

  // Season Dropdown Change
  seasonSelect.addEventListener("change", (e) => {
    if (!activeAnime) return;
    selectSeason(Number(e.target.value));
  });

  // Escape Key Closes Modal
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && animeInfoModal.classList.contains("open")) {
      closeAnimeInfo();
    }
  });
}

function matchesYearFilter(anime, yearFilterValue) {
  if (yearFilterValue === "all") return true;
  const years = (anime.years && anime.years.length ? anime.years : [anime.releaseYear || anime.year])
    .map((y) => parseInt(y, 10))
    .filter((y) => !Number.isNaN(y));

  if (yearFilterValue === "Classic") {
    return years.some((y) => y < 2010);
  }
  if (yearFilterValue.includes("-")) {
    const [start, end] = yearFilterValue.split("-").map((n) => parseInt(n, 10));
    return years.some((y) => y >= start && y <= end);
  }
  const target = parseInt(yearFilterValue, 10);
  return years.includes(target);
}

function matchesCategoryFilter(anime, categoryValue) {
  if (categoryValue === "all") return true;
  const target = categoryValue.toLowerCase();
  if (anime.category.toLowerCase() === target) return true;
  if (Array.isArray(anime.filterCategories) && anime.filterCategories.some((c) => c.toLowerCase() === target)) {
    return true;
  }
  if (Array.isArray(anime.genres) && anime.genres.some((g) => g.toLowerCase() === target)) {
    return true;
  }
  return false;
}

function matchesLanguageFilter(anime, langValue) {
  if (langValue === "all") return true;
  const keyword = langValue.split(" ")[0].toLowerCase();
  if (anime.language.toLowerCase().includes(keyword)) return true;
  if (Array.isArray(anime.languages) && anime.languages.some((l) => l.toLowerCase().includes(keyword))) {
    return true;
  }
  return false;
}

// Filter and Render Grid
function renderGrid() {
  let filtered = ANIME_DATA.filter((item) => {
    const matchCategory = matchesCategoryFilter(item, currentFilter.category);
    const matchLanguage = matchesLanguageFilter(item, currentFilter.language);
    const matchYear = matchesYearFilter(item, currentFilter.year);
    const castText = Array.isArray(item.cast)
      ? item.cast.map((c) => `${c.character} ${c.voiceActor}`).join(" ").toLowerCase()
      : "";
    const genresText = Array.isArray(item.genres) ? item.genres.join(" ").toLowerCase() : "";

    const matchSearch =
      !currentFilter.search ||
      item.title.toLowerCase().includes(currentFilter.search) ||
      (item.romajiTitle || "").toLowerCase().includes(currentFilter.search) ||
      item.category.toLowerCase().includes(currentFilter.search) ||
      genresText.includes(currentFilter.search) ||
      castText.includes(currentFilter.search) ||
      item.description.toLowerCase().includes(currentFilter.search);

    return matchCategory && matchLanguage && matchYear && matchSearch;
  });

  // Sort
  if (currentFilter.sort === "rating") {
    filtered.sort((a, b) => b.rating - a.rating);
  } else if (currentFilter.sort === "latest") {
    filtered.sort((a, b) => parseInt(b.year, 10) - parseInt(a.year, 10));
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

      return `
      <div class="anime-card" onclick="openAnimeInfo(${anime.id})">
        <div class="card-thumbnail-wrapper">
          <img src="${escapeHtml(anime.image)}" alt="${escapeHtml(anime.title)} Official Poster" class="card-thumbnail" loading="lazy" />
          <div class="card-top-badges">
            <span class="card-rating-badge"><i class="fa-solid fa-star"></i> ${anime.rating}</span>
            <span class="card-lang-badge">${escapeHtml(anime.language)}</span>
          </div>
          <span class="card-bottom-badge"><i class="fa-solid fa-layer-group"></i> ${seasonText}</span>
          <div class="card-overlay-actions">
            <button class="play-hover-btn" title="Open Info, Trailer &amp; Episodes">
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
    sort: "popular"
  };

  categoryFilter.value = "all";
  languageFilter.value = "all";
  yearFilter.value = "all";
  searchInput.value = "";
  clearSearchBtn.style.display = "none";

  document.querySelectorAll(".view-toggles .chip").forEach((c) => c.classList.remove("active"));
  document.querySelector(".view-toggles .chip[data-sort='popular']").classList.add("active");

  renderGrid();
  showToast("All filters have been reset");
}

// Open Info Panel Modal (1. Trailer -> 2. Info & Cast -> 3. Season Selector -> 4. Serial Episodes)
function openAnimeInfo(animeId) {
  const anime = ANIME_DATA.find((a) => a.id === animeId);
  if (!anime) return;

  activeAnime = anime;
  activeSeasonNumber = anime.seasons && anime.seasons.length ? anime.seasons[0].seasonNumber : 1;
  activeEpisodeNumber = null;

  // Header
  modalTitle.textContent = anime.title;
  modalSubtitle.textContent = anime.romajiTitle !== anime.title ? anime.romajiTitle : `${anime.studio} • ${anime.releaseYear}`;
  modalBadge.textContent = anime.language;

  // 1. Official Trailer (First Thing)
  if (anime.trailerId) {
    trailerFrame.src = `https://www.youtube.com/embed/${anime.trailerId}?rel=0`;
    trailerYoutubeLink.href = `https://www.youtube.com/watch?v=${anime.trailerId}`;
    trailerYoutubeLink.style.display = "inline-flex";
  } else {
    trailerFrame.src = "";
    trailerYoutubeLink.style.display = "none";
  }

  // 2. Anime Info (Poster, Stats, Genres, Summary, Cast)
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

  // 3. Season Selector (Exact Number of Seasons)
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

  // 4. Render Episodes Serially for Chosen Season
  selectSeason(activeSeasonNumber);

  // Open modal & reset scroll to top so Trailer is the very first thing visible
  animeInfoModal.classList.add("open");
  document.body.style.overflow = "hidden";
  if (infoModalScroll) infoModalScroll.scrollTop = 0;
}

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
  }
  showToast(`S${activeSeasonNumber} • EP ${String(epNumber).padStart(2, "0")}${epTitle}`);
}

function closeAnimeInfo() {
  animeInfoModal.classList.remove("open");
  trailerFrame.src = "";
  document.body.style.overflow = "auto";
}

function closeAnimeInfoOnBackdrop(e) {
  if (e.target === animeInfoModal) {
    closeAnimeInfo();
  }
}

function showToast(msg) {
  toastText.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}
