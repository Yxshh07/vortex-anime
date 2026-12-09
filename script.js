// VortexAnime Data & Interactive Engine

const ANIME_DATA = [
  {
    id: 1,
    title: "Solo Leveling: Arise",
    category: "Action",
    language: "Japanese (Sub)",
    year: "2024",
    rating: 9.8,
    episodes: 12,
    image: "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=800&q=80",
    embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ", // Demo player placeholder
    description: "In a world where hunters battle deadly monsters, Sung Jinwoo starts as the weakest hunter of all mankind, discovering a secret mechanism to level up endlessly."
  },
  {
    id: 2,
    title: "Demon Slayer: Hashira Training Arc",
    category: "Dark Fantasy",
    language: "Hindi (Dub)",
    year: "2024",
    rating: 9.6,
    episodes: 8,
    image: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=800&q=80",
    embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    description: "Tanjiro undergoes rigorous training with the powerful Hashira to prepare for the ultimate showdown against Muzan Kibutsuji."
  },
  {
    id: 3,
    title: "Jujutsu Kaisen Season 2",
    category: "Supernatural",
    language: "Dual Audio",
    year: "2023",
    rating: 9.7,
    episodes: 23,
    image: "https://images.unsplash.com/photo-1563089145-599997674d42?auto=format&fit=crop&w=800&q=80",
    embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    description: "Explores the past connection between Satoru Gojo and Suguru Geto during their student years at Jujutsu High, followed by the Shibuya Incident."
  },
  {
    id: 4,
    title: "Attack on Titan: The Final Season",
    category: "Action",
    language: "English (Dub)",
    year: "2023",
    rating: 9.9,
    episodes: 28,
    image: "https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80",
    embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    description: "Eren Yeager vows to eliminate all titans after his hometown is breached, uncovering secrets about humanity and the world beyond walls."
  },
  {
    id: 5,
    title: "Chainsaw Man",
    category: "Dark Fantasy",
    language: "Japanese (Sub)",
    year: "2022",
    rating: 9.2,
    episodes: 12,
    image: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80",
    embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    description: "Denji merges with his pet devil Pochita to become Chainsaw Man, hunting dangerous devils for Public Safety Devil Hunters."
  },
  {
    id: 6,
    title: "Frieren: Beyond Journey's End",
    category: "Fantasy",
    language: "Japanese (Sub)",
    year: "2023",
    rating: 9.8,
    episodes: 28,
    image: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80",
    embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    description: "An elf mage who defeated the Demon King reflects on the passing of time, mortal companions, and life's quiet beauty."
  },
  {
    id: 7,
    title: "Cyberpunk: Edgerunners",
    category: "Sci-Fi",
    language: "English (Dub)",
    year: "2022",
    rating: 9.4,
    episodes: 10,
    image: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=800&q=80",
    embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    description: "A street kid trying to survive in a technology and body modification-obsessed city of the future decides to become a mercenary outlaw."
  },
  {
    id: 8,
    title: "My Hero Academia Season 7",
    category: "Shounen",
    language: "Hindi (Dub)",
    year: "2024",
    rating: 9.1,
    episodes: 21,
    image: "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=800&q=80",
    embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    description: "Izuku Midoriya continues his journey to become the top hero while society faces full-scale war against All For One."
  },
  {
    id: 9,
    title: "Bleach: Thousand-Year Blood War",
    category: "Action",
    language: "Dual Audio",
    year: "2024",
    rating: 9.5,
    episodes: 26,
    image: "https://images.unsplash.com/photo-1514539079130-25950c84af65?auto=format&fit=crop&w=800&q=80",
    embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    description: "Ichigo Kurosaki returns to defend Soul Society against Yhwach and the Quincy empire in a war spanning centuries."
  },
  {
    id: 10,
    title: "Kaguya-sama: Love Is War",
    category: "Romance",
    language: "English (Dub)",
    year: "2020-2021",
    rating: 9.0,
    episodes: 36,
    image: "https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=800&q=80",
    embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    description: "Two genius student council leaders engage in intellectual mind games to force each other to confess their feelings first."
  },
  {
    id: 11,
    title: "Death Note",
    category: "Psychological",
    language: "Dual Audio",
    year: "Classic",
    rating: 9.7,
    episodes: 37,
    image: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=800&q=80",
    embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    description: "High school student Light Yagami discovers a mysterious notebook that grants him the power to kill anyone whose name he writes in it."
  },
  {
    id: 12,
    title: "Spy x Family Season 2",
    category: "Slice of Life",
    language: "Hindi (Dub)",
    year: "2023",
    rating: 9.3,
    episodes: 12,
    image: "https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80",
    embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    description: "A secret spy, an assassin, and a telepathic child pretend to be a normal family while keeping their true identities hidden."
  }
];

// State Management
let currentFilter = {
  category: "all",
  language: "all",
  year: "all",
  search: "",
  sort: "popular"
};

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
const videoModal = document.getElementById("videoModal");
const videoPlayerFrame = document.getElementById("videoPlayerFrame");
const modalTitle = document.getElementById("modalTitle");
const modalBadge = document.getElementById("modalBadge");
const toast = document.getElementById("toast");
const toastText = document.getElementById("toastText");

// Initialize Website
document.addEventListener("DOMContentLoaded", () => {
  renderGrid();
  setupEventListeners();
});

// Event Listeners Setup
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
  document.querySelectorAll(".view-toggles .chip").forEach(chip => {
    chip.addEventListener("click", (e) => {
      document.querySelectorAll(".view-toggles .chip").forEach(c => c.classList.remove("active"));
      e.target.classList.add("active");
      currentFilter.sort = e.target.dataset.sort;
      renderGrid();
    });
  });
}

// Filter and Render Logic
function renderGrid() {
  let filtered = ANIME_DATA.filter(item => {
    const matchCategory = currentFilter.category === "all" || item.category === currentFilter.category;
    const matchLanguage = currentFilter.language === "all" || item.language.includes(currentFilter.language.split(" ")[0]);
    const matchYear = currentFilter.year === "all" || item.year === currentFilter.year;
    const matchSearch = !currentFilter.search || 
      item.title.toLowerCase().includes(currentFilter.search) || 
      item.category.toLowerCase().includes(currentFilter.search) ||
      item.description.toLowerCase().includes(currentFilter.search);

    return matchCategory && matchLanguage && matchYear && matchSearch;
  });

  // Sort
  if (currentFilter.sort === "rating") {
    filtered.sort((a, b) => b.rating - a.rating);
  } else if (currentFilter.sort === "latest") {
    filtered.sort((a, b) => b.id - a.id);
  }

  // Update Count
  resultsCount.textContent = `Showing ${filtered.length} Anime`;

  // Render HTML
  if (filtered.length === 0) {
    animeGrid.innerHTML = "";
    noResultsMessage.style.display = "block";
  } else {
    noResultsMessage.style.display = "none";
    animeGrid.innerHTML = filtered.map(anime => `
      <div class="anime-card" onclick="openPlayer(${anime.id})">
        <div class="card-thumbnail-wrapper">
          <img src="${anime.image}" alt="${anime.title}" class="card-thumbnail" loading="lazy" />
          <div class="card-top-badges">
            <span class="card-rating-badge"><i class="fa-solid fa-star"></i> ${anime.rating}</span>
            <span class="card-lang-badge">${anime.language}</span>
          </div>
          <div class="card-overlay-actions">
            <button class="play-hover-btn" title="Watch Now">
              <i class="fa-solid fa-play"></i>
            </button>
          </div>
        </div>
        <div class="card-body">
          <h4 class="anime-card-title">${anime.title}</h4>
          <div class="anime-card-meta">
            <span class="anime-genre-tag">${anime.category}</span>
            <span><i class="fa-solid fa-calendar-days"></i> ${anime.year}</span>
          </div>
        </div>
      </div>
    `).join("");
  }
}

// Reset Filters Function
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
  
  document.querySelectorAll(".view-toggles .chip").forEach(c => c.classList.remove("active"));
  document.querySelector(".view-toggles .chip[data-sort='popular']").classList.add("active");

  renderGrid();
  showToast("All filters have been reset");
}

// Modal Player Functions
function openPlayer(animeId) {
  const anime = ANIME_DATA.find(a => a.id === animeId);
  if (!anime) return;

  modalTitle.textContent = anime.title;
  modalBadge.textContent = anime.language;
  // Demo stream embed (Big Buck Bunny demo or youtube)
  videoPlayerFrame.src = "https://www.youtube.com/embed/L3oOldviigY?autoplay=1";
  videoModal.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closePlayer() {
  videoModal.classList.remove("open");
  videoPlayerFrame.src = "";
  document.body.style.overflow = "auto";
}

function closePlayerOnBackdrop(e) {
  if (e.target === videoModal) {
    closePlayer();
  }
}

// Toast Notification
function showToast(msg) {
  toastText.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

// Hero details toggle
function toggleDetails(id) {
  const anime = ANIME_DATA.find(a => a.id === id);
  if (anime) {
    showToast(`Category: ${anime.category} | Release: ${anime.year} | Rating: ${anime.rating}`);
  }
}
