// ==========================================================================
// VORTEXANIME - INTERACTIVE CORE JAVASCRIPT LOGIC
// ==========================================================================

document.addEventListener("DOMContentLoaded", () => {
  // State Management
  let currentAnimeList = [...animeDatabase];
  let activeSpotlightAnime = animeDatabase[0];
  let currentlyPlayingAnime = animeDatabase[0];
  let currentEpisodeIndex = 0;
  let watchlist = JSON.parse(localStorage.getItem("vortex_watchlist") || "[]");

  // DOM Elements
  const animeGrid = document.getElementById("animeGrid");
  const resultsCount = document.getElementById("resultsCount");
  const noResultsState = document.getElementById("noResultsState");

  // Filter Dropdowns & Inputs
  const categoryFilter = document.getElementById("categoryFilter");
  const languageFilter = document.getElementById("languageFilter");
  const yearFilter = document.getElementById("yearFilter");
  const sortFilter = document.getElementById("sortFilter");
  const resetFiltersBtn = document.getElementById("resetFiltersBtn");
  const clearAllFiltersBtn = document.getElementById("clearAllFiltersBtn");
  const searchInput = document.getElementById("animeSearchInput");
  const clearSearchBtn = document.getElementById("clearSearchBtn");
  const quickGenreChips = document.getElementById("quickGenreChips");

  // Spotlight Elements
  const heroSpotlight = document.getElementById("heroSpotlight");
  const spotlightBackdrop = document.getElementById("spotlightBackdrop");
  const heroTitle = document.getElementById("heroTitle");
  const heroJpTitle = document.getElementById("heroJpTitle");
  const heroDesc = document.getElementById("heroDesc");
  const heroRating = document.getElementById("heroRating");
  const heroYear = document.getElementById("heroYear");
  const heroQuality = document.getElementById("heroQuality");
  const heroCategories = document.getElementById("heroCategories");
  const heroLanguages = document.getElementById("heroLanguages");
  const heroEpisodes = document.getElementById("heroEpisodes");
  const heroWatchBtn = document.getElementById("heroWatchBtn");
  const heroTrailerBtn = document.getElementById("heroTrailerBtn");
  const heroBookmarkBtn = document.getElementById("heroBookmarkBtn");
  const spotlightMiniSelector = document.getElementById("spotlightMiniSelector");

  // Modal / Theater Player Elements
  const streamModal = document.getElementById("streamModal");
  const modalCloseBtn = document.getElementById("modalCloseBtn");
  const vortexVideoPlayer = document.getElementById("vortexVideoPlayer");
  const videoSource = document.getElementById("videoSource");
  const modalTitle = document.getElementById("modalTitle");
  const modalEpisodeTitle = document.getElementById("modalEpisodeTitle");
  const modalGenres = document.getElementById("modalGenres");
  const modalDescription = document.getElementById("modalDescription");
  const episodesScrollList = document.getElementById("episodesScrollList");
  const episodesTotalPill = document.getElementById("episodesTotalPill");
  const filterEpisodeInput = document.getElementById("filterEpisodeInput");
  const prevEpisodeBtn = document.getElementById("prevEpisodeBtn");
  const nextEpisodeBtn = document.getElementById("nextEpisodeBtn");
  const modalWatchlistToggle = document.getElementById("modalWatchlistToggle");
  const modalShareBtn = document.getElementById("modalShareBtn");

  // Comments in Modal
  const newCommentInput = document.getElementById("newCommentInput");
  const submitCommentBtn = document.getElementById("submitCommentBtn");
  const commentsList = document.getElementById("commentsList");
  const commentCounter = document.getElementById("commentCounter");

  // Watchlist Drawer
  const openWatchlistBtn = document.getElementById("openWatchlistBtn");
  const closeWatchlistBtn = document.getElementById("closeWatchlistBtn");
  const watchlistDrawer = document.getElementById("watchlistDrawer");
  const watchlistItems = document.getElementById("watchlistItems");
  const watchlistCountBadge = document.getElementById("watchlistCount");

  // Floating Direct Contact Menu
  const floatingContactTrigger = document.getElementById("floatingContactTrigger");
  const floatingContactMenu = document.getElementById("floatingContactMenu");

  // Mobile Drawer
  const mobileMenuToggle = document.getElementById("mobileMenuToggle");
  const mobileDrawer = document.getElementById("mobileDrawer");
  const drawerCloseBtn = document.getElementById("drawerCloseBtn");

  // ========================================================================
  // INITIALIZATION
  // ========================================================================
  function init() {
    setupSpotlight(activeSpotlightAnime);
    renderSpotlightMiniSelector();
    applyFilters();
    updateWatchlistUI();
    setupEventListeners();
  }

  // ========================================================================
  // HERO SPOTLIGHT SETUP
  // ========================================================================
  function setupSpotlight(anime) {
    activeSpotlightAnime = anime;
    spotlightBackdrop.style.backgroundImage = `url('${anime.banner}')`;
    heroTitle.textContent = anime.title;
    heroJpTitle.textContent = anime.japaneseTitle;
    heroDesc.textContent = anime.description;
    heroRating.textContent = anime.rating;
    heroYear.textContent = anime.releaseYear;
    heroQuality.textContent = anime.quality;
    heroCategories.textContent = anime.categories.join(" • ");
    heroLanguages.textContent = anime.languagesAvailable.join(" • ");
    heroEpisodes.textContent = `${anime.episodesCount} Episodes`;

    const isSaved = watchlist.includes(anime.id);
    heroBookmarkBtn.innerHTML = isSaved ? '<i class="fa-solid fa-bookmark"></i>' : '<i class="fa-regular fa-bookmark"></i>';
    heroBookmarkBtn.classList.toggle("bookmarked", isSaved);
  }

  function renderSpotlightMiniSelector() {
    spotlightMiniSelector.innerHTML = "";
    // Show top 4 trending anime in spotlight quick switcher
    animeDatabase.slice(0, 4).forEach((anime) => {
      const miniCard = document.createElement("div");
      miniCard.className = `mini-thumb-card ${anime.id === activeSpotlightAnime.id ? "active" : ""}`;
      miniCard.title = anime.title;
      miniCard.innerHTML = `<img src="${anime.poster}" alt="${anime.title}" loading="lazy">`;
      miniCard.addEventListener("click", () => {
        setupSpotlight(anime);
        document.querySelectorAll(".mini-thumb-card").forEach(c => c.classList.remove("active"));
        miniCard.classList.add("active");
      });
      spotlightMiniSelector.appendChild(miniCard);
    });
  }

  // ========================================================================
  // FILTERING LOGIC (CATEGORIES, LANGUAGE, RELEASE YEAR, SEARCH, SORT)
  // ========================================================================
  function applyFilters() {
    const selectedCategory = categoryFilter.value;
    const selectedLanguage = languageFilter.value;
    const selectedYear = yearFilter.value;
    const selectedSort = sortFilter.value;
    const searchQuery = searchInput.value.trim().toLowerCase();

    let filtered = animeDatabase.filter((anime) => {
      // 1. Category Filter
      const matchesCategory =
        selectedCategory === "all" ||
        anime.categories.some(cat => cat.toLowerCase() === selectedCategory.toLowerCase());

      // 2. Language Filter
      const matchesLanguage =
        selectedLanguage === "all" ||
        anime.language.toLowerCase() === selectedLanguage.toLowerCase() ||
        anime.languagesAvailable.some(lang => lang.toLowerCase().includes(selectedLanguage.toLowerCase()));

      // 3. Release Year Filter
      const matchesYear =
        selectedYear === "all" ||
        String(anime.releaseYear) === selectedYear;

      // 4. Search Filter (Title, Japanese Title, Synopsis, Categories)
      const matchesSearch =
        searchQuery === "" ||
        anime.title.toLowerCase().includes(searchQuery) ||
        anime.japaneseTitle.toLowerCase().includes(searchQuery) ||
        anime.categories.some(c => c.toLowerCase().includes(searchQuery)) ||
        String(anime.releaseYear).includes(searchQuery);

      return matchesCategory && matchesLanguage && matchesYear && matchesSearch;
    });

    // Sort order
    if (selectedSort === "rating-desc") {
      filtered.sort((a, b) => b.rating - a.rating);
    } else if (selectedSort === "year-desc") {
      filtered.sort((a, b) => b.releaseYear - a.releaseYear);
    } else if (selectedSort === "year-asc") {
      filtered.sort((a, b) => a.releaseYear - b.releaseYear);
    } else if (selectedSort === "title-asc") {
      filtered.sort((a, b) => a.title.localeCompare(b.title));
    }

    currentAnimeList = filtered;
    renderAnimeGrid(filtered);
    updateFilterCounts(filtered.length);
  }

  function updateFilterCounts(count) {
    resultsCount.textContent = `Showing ${count} Anime Release${count === 1 ? "" : "s"}`;
    if (count === 0) {
      noResultsState.classList.remove("hidden");
    } else {
      noResultsState.classList.add("hidden");
    }
  }

  // ========================================================================
  // RENDER ANIME GRID CARDS
  // ========================================================================
  function renderAnimeGrid(animeList) {
    animeGrid.innerHTML = "";

    animeList.forEach((anime) => {
      const isSaved = watchlist.includes(anime.id);
      const card = document.createElement("article");
      card.className = "anime-card";
      card.setAttribute("data-id", anime.id);

      card.innerHTML = `
        <div class="card-thumbnail-wrap">
          <img src="${anime.poster}" alt="${anime.title} Poster" class="card-poster" loading="lazy">
          
          <div class="card-badges-top">
            <span class="card-quality-pill">${anime.quality}</span>
            <button class="card-bookmark-btn ${isSaved ? "active" : ""}" data-id="${anime.id}" title="${isSaved ? "Remove from Watchlist" : "Add to Watchlist"}">
              <i class="${isSaved ? "fa-solid" : "fa-regular"} fa-bookmark"></i>
            </button>
          </div>

          <div class="card-hover-overlay">
            <div class="card-play-action-btn">
              <i class="fa-solid fa-play"></i>
            </div>
          </div>
        </div>

        <div class="card-details">
          <div class="card-meta-row">
            <span class="card-year"><i class="fa-regular fa-calendar"></i> ${anime.releaseYear}</span>
            <span class="card-rating"><i class="fa-solid fa-star"></i> ${anime.rating}</span>
          </div>

          <h3 class="card-title" title="${anime.title}">${anime.title}</h3>

          <div class="card-tags">
            ${anime.categories.slice(0, 2).map(cat => `<span class="mini-category-tag">${cat}</span>`).join("")}
            <span class="mini-category-tag">${anime.episodesCount} Ep</span>
          </div>

          <div class="card-audio-row">
            <span class="card-audio-pill"><i class="fa-solid fa-volume-high"></i> ${anime.language}</span>
            <span>${anime.status}</span>
          </div>
        </div>
      `;

      // Card Click -> Open Streaming Modal
      card.addEventListener("click", (e) => {
        // Prevent trigger if clicking bookmark button directly
        if (e.target.closest(".card-bookmark-btn")) return;
        openStreamModal(anime, 0);
      });

      // Bookmark Button Event
      const bookmarkBtn = card.querySelector(".card-bookmark-btn");
      bookmarkBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleWatchlist(anime.id);
      });

      animeGrid.appendChild(card);
    });
  }

  // ========================================================================
  // STREAMING & WATCHING MODAL LOGIC
  // ========================================================================
  function openStreamModal(anime, epIndex = 0) {
    currentlyPlayingAnime = anime;
    currentEpisodeIndex = epIndex;

    modalTitle.textContent = anime.title;
    const currentEp = anime.episodes[epIndex] || anime.episodes[0];
    modalEpisodeTitle.textContent = `Episode ${currentEp.ep} - ${currentEp.title}`;
    modalDescription.textContent = anime.description;

    // Genres
    modalGenres.innerHTML = anime.categories
      .map(cat => `<span class="overview-tag">${cat}</span>`)
      .join("") + `
      <span class="overview-tag"><i class="fa-solid fa-calendar"></i> ${anime.releaseYear}</span>
      <span class="overview-tag"><i class="fa-solid fa-star"></i> ${anime.rating}</span>
      <span class="overview-tag"><i class="fa-solid fa-headphones"></i> ${anime.language}</span>
    `;

    // Video Source
    vortexVideoPlayer.poster = anime.banner;
    videoSource.src = anime.trailerVideo;
    vortexVideoPlayer.load();
    vortexVideoPlayer.play().catch(() => {
      // Autoplay with sound might be blocked by browser policy
    });

    // Populate Episodes
    renderModalEpisodes(anime);

    // Watchlist state on modal
    const isSaved = watchlist.includes(anime.id);
    modalWatchlistToggle.innerHTML = isSaved
      ? '<i class="fa-solid fa-bookmark"></i> Saved'
      : '<i class="fa-regular fa-bookmark"></i> Save';

    streamModal.classList.add("active");
    streamModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function renderModalEpisodes(anime, filterQuery = "") {
    episodesScrollList.innerHTML = "";
    episodesTotalPill.textContent = `${anime.episodesCount} Episodes`;

    const filteredEps = anime.episodes.filter(ep => {
      if (!filterQuery) return true;
      return (
        String(ep.ep).includes(filterQuery) ||
        ep.title.toLowerCase().includes(filterQuery.toLowerCase())
      );
    });

    if (filteredEps.length === 0) {
      episodesScrollList.innerHTML = `<p style="color:#94a3b8;font-size:0.85rem;padding:10px;">No matching episodes found.</p>`;
      return;
    }

    filteredEps.forEach((ep, idx) => {
      const epCard = document.createElement("div");
      epCard.className = `episode-item-card ${idx === currentEpisodeIndex ? "active" : ""}`;
      epCard.innerHTML = `
        <div class="ep-thumb-wrap">
          <img src="${ep.thumbnail}" alt="Episode ${ep.ep}">
          <span class="ep-num-pill">EP ${ep.ep}</span>
        </div>
        <div class="ep-info">
          <span class="ep-title">${ep.title}</span>
          <span class="ep-duration"><i class="fa-regular fa-clock"></i> ${ep.duration}</span>
        </div>
      `;

      epCard.addEventListener("click", () => {
        currentEpisodeIndex = idx;
        modalEpisodeTitle.textContent = `Episode ${ep.ep} - ${ep.title}`;
        document.querySelectorAll(".episode-item-card").forEach(c => c.classList.remove("active"));
        epCard.classList.add("active");
        
        // Reset player & play
        vortexVideoPlayer.currentTime = 0;
        vortexVideoPlayer.play();
        showToast(`Playing Episode ${ep.ep}: ${ep.title}`);
      });

      episodesScrollList.appendChild(epCard);
    });
  }

  function closeStreamModal() {
    streamModal.classList.remove("active");
    streamModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    vortexVideoPlayer.pause();
  }

  // ========================================================================
  // WATCHLIST MANAGEMENT
  // ========================================================================
  function toggleWatchlist(animeId) {
    const anime = animeDatabase.find(a => a.id === animeId);
    if (!anime) return;

    const index = watchlist.indexOf(animeId);
    if (index > -1) {
      watchlist.splice(index, 1);
      showToast(`Removed "${anime.title}" from Watchlist`);
    } else {
      watchlist.push(animeId);
      showToast(`Added "${anime.title}" to Watchlist! ⭐`);
    }

    localStorage.setItem("vortex_watchlist", JSON.stringify(watchlist));
    updateWatchlistUI();
    renderAnimeGrid(currentAnimeList);

    // Update hero if matching
    if (activeSpotlightAnime.id === animeId) {
      setupSpotlight(activeSpotlightAnime);
    }
  }

  function updateWatchlistUI() {
    watchlistCountBadge.textContent = watchlist.length;

    watchlistItems.innerHTML = "";
    if (watchlist.length === 0) {
      watchlistItems.innerHTML = `
        <div style="text-align:center;padding:40px 10px;color:#64748b;">
          <i class="fa-regular fa-bookmark" style="font-size:2rem;margin-bottom:10px;"></i>
          <p>Your watchlist is currently empty.<br>Save cozy anime to watch later!</p>
        </div>
      `;
      return;
    }

    watchlist.forEach((id) => {
      const anime = animeDatabase.find(a => a.id === id);
      if (!anime) return;

      const item = document.createElement("div");
      item.className = "watchlist-card";
      item.innerHTML = `
        <img src="${anime.poster}" alt="${anime.title}">
        <div class="watchlist-card-info">
          <h5>${anime.title}</h5>
          <span>${anime.releaseYear} • ${anime.language}</span>
        </div>
        <button class="watchlist-remove-btn" title="Remove"><i class="fa-solid fa-trash-can"></i></button>
      `;

      item.querySelector(".watchlist-card-info").addEventListener("click", () => {
        watchlistDrawer.classList.remove("active");
        openStreamModal(anime);
      });

      item.querySelector(".watchlist-remove-btn").addEventListener("click", (e) => {
        e.stopPropagation();
        toggleWatchlist(id);
      });

      watchlistItems.appendChild(item);
    });
  }

  // ========================================================================
  // TOAST NOTIFICATIONS
  // ========================================================================
  window.showToast = function(msg) {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = "toast-item";
    toast.textContent = msg;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3400);
  };

  // ========================================================================
  // EVENT LISTENERS
  // ========================================================================
  function setupEventListeners() {
    // Dropdown Filters
    categoryFilter.addEventListener("change", applyFilters);
    languageFilter.addEventListener("change", applyFilters);
    yearFilter.addEventListener("change", applyFilters);
    sortFilter.addEventListener("change", applyFilters);

    // Reset Filters
    function resetAll() {
      categoryFilter.value = "all";
      languageFilter.value = "all";
      yearFilter.value = "all";
      sortFilter.value = "rating-desc";
      searchInput.value = "";
      clearSearchBtn.style.display = "none";
      document.querySelectorAll(".genre-chip").forEach(c => c.classList.remove("active"));
      document.querySelector('.genre-chip[data-genre="all"]').classList.add("active");
      applyFilters();
      showToast("Filters reset to default.");
    }

    resetFiltersBtn.addEventListener("click", resetAll);
    clearAllFiltersBtn.addEventListener("click", resetAll);

    // Live Search
    searchInput.addEventListener("input", () => {
      clearSearchBtn.style.display = searchInput.value ? "block" : "none";
      applyFilters();
    });

    clearSearchBtn.addEventListener("click", () => {
      searchInput.value = "";
      clearSearchBtn.style.display = "none";
      applyFilters();
    });

    // Keyboard Shortcut "/" to Search
    document.addEventListener("keydown", (e) => {
      if (e.key === "/" && document.activeElement !== searchInput) {
        e.preventDefault();
        searchInput.focus();
      }
      if (e.key === "Escape") {
        if (streamModal.classList.contains("active")) {
          closeStreamModal();
        }
        if (watchlistDrawer.classList.contains("active")) {
          watchlistDrawer.classList.remove("active");
        }
        if (floatingContactMenu.classList.contains("show")) {
          floatingContactMenu.classList.remove("show");
        }
      }
    });

    // Quick Genre Chips
    quickGenreChips.addEventListener("click", (e) => {
      const chip = e.target.closest(".genre-chip");
      if (!chip) return;

      document.querySelectorAll(".genre-chip").forEach(c => c.classList.remove("active"));
      chip.classList.add("active");

      const genre = chip.getAttribute("data-genre");
      categoryFilter.value = genre;
      applyFilters();
    });

    // Spotlight Buttons
    heroWatchBtn.addEventListener("click", () => {
      openStreamModal(activeSpotlightAnime);
    });

    heroTrailerBtn.addEventListener("click", () => {
      openStreamModal(activeSpotlightAnime);
    });

    heroBookmarkBtn.addEventListener("click", () => {
      toggleWatchlist(activeSpotlightAnime.id);
    });

    // Modal Close
    modalCloseBtn.addEventListener("click", closeStreamModal);
    streamModal.addEventListener("click", (e) => {
      if (e.target === streamModal) {
        closeStreamModal();
      }
    });

    // Episode search filter inside modal
    filterEpisodeInput.addEventListener("input", (e) => {
      renderModalEpisodes(currentlyPlayingAnime, e.target.value.trim());
    });

    // Modal Navigation (Prev/Next episode)
    prevEpisodeBtn.addEventListener("click", () => {
      if (currentEpisodeIndex > 0) {
        currentEpisodeIndex--;
        const ep = currentlyPlayingAnime.episodes[currentEpisodeIndex];
        modalEpisodeTitle.textContent = `Episode ${ep.ep} - ${ep.title}`;
        vortexVideoPlayer.currentTime = 0;
        vortexVideoPlayer.play();
        renderModalEpisodes(currentlyPlayingAnime);
      } else {
        showToast("Already at the first episode!");
      }
    });

    nextEpisodeBtn.addEventListener("click", () => {
      if (currentEpisodeIndex < currentlyPlayingAnime.episodes.length - 1) {
        currentEpisodeIndex++;
        const ep = currentlyPlayingAnime.episodes[currentEpisodeIndex];
        modalEpisodeTitle.textContent = `Episode ${ep.ep} - ${ep.title}`;
        vortexVideoPlayer.currentTime = 0;
        vortexVideoPlayer.play();
        renderModalEpisodes(currentlyPlayingAnime);
      } else {
        showToast("This is the latest episode released!");
      }
    });

    // Modal Watchlist Toggle
    modalWatchlistToggle.addEventListener("click", () => {
      toggleWatchlist(currentlyPlayingAnime.id);
      const isSaved = watchlist.includes(currentlyPlayingAnime.id);
      modalWatchlistToggle.innerHTML = isSaved
        ? '<i class="fa-solid fa-bookmark"></i> Saved'
        : '<i class="fa-regular fa-bookmark"></i> Save';
    });

    // Modal Share Link
    modalShareBtn.addEventListener("click", () => {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(window.location.href);
        showToast("Direct anime streaming link copied to clipboard! 📋");
      } else {
        showToast("Shareable link ready!");
      }
    });

    // Server Buttons
    document.querySelectorAll(".server-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".server-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        showToast(`Switched to ${btn.textContent.trim()}`);
      });
    });

    // Audio Buttons
    document.querySelectorAll(".audio-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".audio-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        showToast(`Audio Track: ${btn.textContent.trim()}`);
      });
    });

    // Comments Submission
    submitCommentBtn.addEventListener("click", handleAddComment);
    newCommentInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") handleAddComment();
    });

    function handleAddComment() {
      const text = newCommentInput.value.trim();
      if (!text) return;

      const commentItem = document.createElement("div");
      commentItem.className = "comment-item";
      commentItem.innerHTML = `
        <div class="comment-avatar">ME</div>
        <div class="comment-body">
          <span class="comment-user">You <span class="comment-time">Just now</span></span>
          <p class="comment-text">${escapeHTML(text)}</p>
        </div>
      `;

      commentsList.prepend(commentItem);
      newCommentInput.value = "";
      const count = parseInt(commentCounter.textContent || "0") + 1;
      commentCounter.textContent = count;
      showToast("Comment posted!");
    }

    // Watchlist Drawer Open / Close
    openWatchlistBtn.addEventListener("click", () => {
      watchlistDrawer.classList.add("active");
    });

    closeWatchlistBtn.addEventListener("click", () => {
      watchlistDrawer.classList.remove("active");
    });

    watchlistDrawer.addEventListener("click", (e) => {
      if (e.target === watchlistDrawer) {
        watchlistDrawer.classList.remove("active");
      }
    });

    // Floating Contact Menu Toggle
    floatingContactTrigger.addEventListener("click", () => {
      floatingContactMenu.classList.toggle("show");
    });

    // Close floating contact menu when clicking outside
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".floating-quick-contact")) {
        floatingContactMenu.classList.remove("show");
      }
    });

    // Mobile Menu Drawer
    mobileMenuToggle.addEventListener("click", () => {
      mobileDrawer.classList.add("open");
    });

    drawerCloseBtn.addEventListener("click", () => {
      mobileDrawer.classList.remove("open");
    });

    document.querySelectorAll(".mobile-nav-item").forEach(item => {
      item.addEventListener("click", () => {
        mobileDrawer.classList.remove("open");
      });
    });

    // Top rated nav link
    const navTrending = document.getElementById("navTrending");
    if (navTrending) {
      navTrending.addEventListener("click", (e) => {
        e.preventDefault();
        sortFilter.value = "rating-desc";
        applyFilters();
        document.getElementById("catalog").scrollIntoView({ behavior: "smooth" });
        showToast("Sorted by Top Rated!");
      });
    }
  }

  function escapeHTML(str) {
    const p = document.createElement("p");
    p.textContent = str;
    return p.innerHTML;
  }

  // Start the application
  init();
});
