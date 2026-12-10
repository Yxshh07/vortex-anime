// ==========================================================================
// VortexAnime Extensions & Addons Engine
// Unified adapter modeled on:
//   1. Stremio Addon Protocol (manifest.json, /catalog, /meta, /stream/{type}/{id}.json)
//   2. CloudStream Provider & Repo Architecture (repo.json -> plugins.json -> ExtractorLink)
// ==========================================================================

const EXTENSIONS_STORAGE_KEY = "vortex_extensions_v1";
const EXTERNAL_IDS_CACHE_KEY = "vortex_external_ids_cache_v1";

// Sample CloudStream-Web Extension Template (for reference & quick testing)
const SAMPLE_CLOUDSTREAM_WEB_EXTENSION = {
  id: "vortex.public.sample",
  name: "Public Sample Streams (CloudStream Web Format)",
  version: "1.1.0",
  author: "VortexAnime",
  kind: "cloudstream-web",
  supportedTypes: ["anime", "movie", "series"],
  description: "Example CloudStream-style ExtractorLink provider mapping episodes to direct .mp4 demo streams.",
  streamsByTitle: {
    "solo leveling": {
      "1:1": [
        {
          source: "Blender Open Demo",
          name: "1080p MP4 Demo (Ep 1)",
          url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
          quality: "1080p",
          isM3u8: false
        }
      ],
      "1:2": [
        {
          source: "Blender Open Demo",
          name: "1080p MP4 Demo (Ep 2)",
          url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
          quality: "1080p",
          isM3u8: false
        }
      ],
      "1:3": [
        {
          source: "Blender Open Demo",
          name: "1080p MP4 Demo (Ep 3)",
          url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
          quality: "1080p",
          isM3u8: false
        }
      ]
    },
    "demon slayer: kimetsu no yaiba": {
      "1:1": [
        {
          source: "Blender Open Demo",
          name: "1080p MP4 Demo (Ep 1)",
          url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
          quality: "1080p",
          isM3u8: false
        }
      ]
    }
  }
};

window.VortexExtensions = (() => {
  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function getInstalled() {
    return readJson(EXTENSIONS_STORAGE_KEY, []);
  }

  function saveInstalled(list) {
    writeJson(EXTENSIONS_STORAGE_KEY, list);
  }

  function getExternalIdsCache() {
    return readJson(EXTERNAL_IDS_CACHE_KEY, {});
  }

  function setExternalIdsCache(cache) {
    writeJson(EXTERNAL_IDS_CACHE_KEY, cache);
  }

  function normalizeStremioBaseUrl(rawUrl) {
    let url = (rawUrl || "").trim();
    if (url.startsWith("stremio://")) {
      url = "https://" + url.slice("stremio://".length);
    }
    return url.replace(/\/manifest\.json(\?.*)?$/i, "").replace(/\/+$/, "");
  }

  // Install a Stremio Addon via its manifest.json URL
  async function installStremioAddon(rawUrl) {
    const baseUrl = normalizeStremioBaseUrl(rawUrl);
    if (!baseUrl) throw new Error("Enter a valid Stremio manifest.json URL.");
    const manifestUrl = `${baseUrl}/manifest.json`;

    const res = await fetch(manifestUrl);
    if (!res.ok) throw new Error(`Failed to fetch manifest.json (HTTP ${res.status})`);
    const manifest = await res.json();
    if (!manifest.id || !manifest.name) {
      throw new Error("Invalid Stremio manifest: missing 'id' or 'name'.");
    }

    const rawResources = manifest.resources || [];
    const resourceNames = rawResources.map((r) => (typeof r === "string" ? r : r.name)).filter(Boolean);
    const streamResObj = rawResources.find((r) => typeof r === "object" && r.name === "stream");

    // Merge top-level and resource-level types & idPrefixes
    const mergedTypes = Array.from(
      new Set([...(manifest.types || []), ...(streamResObj?.types || [])])
    );
    const mergedPrefixes = Array.from(
      new Set([...(manifest.idPrefixes || []), ...(streamResObj?.idPrefixes || [])])
    );

    const entry = {
      uid: `stremio:${manifest.id}`,
      kind: "stremio",
      enabled: true,
      id: manifest.id,
      name: manifest.name,
      version: manifest.version || "1.0.0",
      description: manifest.description || "Stremio HTTP Addon",
      logo: manifest.logo || "",
      baseUrl,
      manifestUrl,
      resources: resourceNames,
      types: mergedTypes.length ? mergedTypes : ["movie", "series", "anime"],
      idPrefixes: mergedPrefixes,
      catalogs: manifest.catalogs || []
    };

    const list = getInstalled().filter((x) => x.uid !== entry.uid);
    list.push(entry);
    saveInstalled(list);
    return entry;
  }

  // Install a CloudStream Repository (repo.json / plugins.json) or CloudStream-Web JSON Extension
  async function installCloudStreamExtension(rawUrlOrJson) {
    const trimmed = (rawUrlOrJson || "").trim();
    if (!trimmed) throw new Error("Enter a CloudStream repo.json / plugins.json URL or paste Extension JSON.");

    let data;
    let sourceUrl = "";
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      data = JSON.parse(trimmed);
    } else {
      sourceUrl = trimmed;
      const res = await fetch(trimmed);
      if (!res.ok) throw new Error(`Failed to fetch CloudStream JSON (HTTP ${res.status})`);
      data = await res.json();
    }

    // Case A: Vortex / CloudStream-Web JSON Extension (executable directly in browser)
    if (!Array.isArray(data) && (data.kind === "cloudstream-web" || data.streamsByTitle || data.streamEndpointTemplate)) {
      const extId = data.id || `csweb.${(data.name || "provider").toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
      const entry = {
        uid: `csweb:${extId}`,
        kind: "cloudstream-web",
        enabled: true,
        id: extId,
        name: data.name || "CloudStream Web Provider",
        version: String(data.version || "1.0.0"),
        description: data.description || "Web-compatible ExtractorLink extension",
        author: data.author || "Community",
        supportedTypes: data.supportedTypes || ["anime", "movie", "series"],
        streamEndpointTemplate: data.streamEndpointTemplate || "",
        streamsByTitle: data.streamsByTitle || {},
        sourceUrl
      };
      const list = getInstalled().filter((x) => x.uid !== entry.uid);
      list.push(entry);
      saveInstalled(list);
      return { installed: [entry], note: "Installed executable CloudStream-Web extension." };
    }

    // Case B: CloudStream repo.json ({ name, pluginLists: [...] })
    let pluginListEntries = [];
    let repoName = "CloudStream Repository";
    if (!Array.isArray(data) && Array.isArray(data.pluginLists)) {
      repoName = data.name || repoName;
      for (const plUrl of data.pluginLists) {
        try {
          const plRes = await fetch(plUrl);
          if (plRes.ok) {
            const plJson = await plRes.json();
            if (Array.isArray(plJson)) pluginListEntries.push(...plJson);
          }
        } catch {}
      }
    } else if (Array.isArray(data)) {
      pluginListEntries = data;
    } else {
      throw new Error("Unrecognized CloudStream repo.json or plugins.json structure.");
    }

    const repoUid = `csrepo:${(sourceUrl || repoName).toLowerCase()}`;
    const webCapableCount = pluginListEntries.filter((p) => p.manifestUrl || p.streamEndpointTemplate).length;
    const entry = {
      uid: repoUid,
      kind: "cloudstream-repo",
      enabled: true,
      id: repoUid,
      name: repoName,
      version: String(data.manifestVersion || 1),
      description: data.description || `CloudStream repository with ${pluginListEntries.length} plugins`,
      sourceUrl,
      plugins: pluginListEntries.map((p) => ({
        name: p.name || p.internalName || "Plugin",
        description: p.description || "",
        version: p.version || 1,
        lang: p.language || p.lang || "en",
        tvTypes: p.tvTypes || [],
        authors: p.authors || [],
        iconUrl: p.iconUrl || "",
        url: p.url || "",
        manifestUrl: p.manifestUrl || "",
        streamEndpointTemplate: p.streamEndpointTemplate || "",
        isAndroidCs3: Boolean(p.url && p.url.toLowerCase().endsWith(".cs3"))
      }))
    };

    const list = getInstalled().filter((x) => x.uid !== entry.uid);
    list.push(entry);
    saveInstalled(list);

    return {
      installed: [entry],
      note:
        webCapableCount > 0
          ? `Indexed ${pluginListEntries.length} CloudStream plugins (${webCapableCount} web-playable).`
          : `Indexed ${pluginListEntries.length} CloudStream plugins. Note: compiled .cs3 plugins require Android CloudStream; attach CloudStream-Web JSON or Stremio stream addons for direct browser playback.`
    };
  }

  function installSampleCloudStreamExtension() {
    return installCloudStreamExtension(JSON.stringify(SAMPLE_CLOUDSTREAM_WEB_EXTENSION));
  }

  function toggleExtensionEnabled(uid) {
    const list = getInstalled().map((ext) => (ext.uid === uid ? { ...ext, enabled: !ext.enabled } : ext));
    saveInstalled(list);
    return list;
  }

  function removeExtension(uid) {
    const list = getInstalled().filter((ext) => ext.uid !== uid);
    saveInstalled(list);
    return list;
  }

  function hasStreamProviders() {
    return getInstalled().some(
      (e) =>
        e.enabled &&
        ((e.kind === "stremio" && e.resources.includes("stream")) || e.kind === "cloudstream-web")
    );
  }

  function hasAnyInstalledExtensions() {
    return getInstalled().some((e) => e.enabled);
  }

  // Build list of specific selectable addons/extensions/plugins for the player dropdown
  function getSelectableSources(item, savedLinksMap) {
    const options = [{ uid: "all", label: "All Installed Addons & Sources" }];
    if (item?.freeYouTube) {
      options.push({ uid: "builtin:yt", label: `YouTube Free • ${item.freeYouTube.provider || "Official"}` });
    }
    if (item && savedLinksMap?.[item.title.toLowerCase()]) {
      options.push({ uid: "saved", label: "Saved Offline Link" });
    }

    const installed = getInstalled().filter((e) => e.enabled);
    for (const ext of installed) {
      if (ext.kind === "stremio") {
        const resNote = ext.resources.includes("stream") ? "Stream" : "Catalog Only";
        options.push({ uid: ext.uid, label: `Stremio • ${ext.name} (${resNote})` });
      } else if (ext.kind === "cloudstream-web") {
        options.push({ uid: ext.uid, label: `CloudStream Web • ${ext.name}` });
      } else if (ext.kind === "cloudstream-repo") {
        const plugins = ext.plugins || [];
        // Prioritize anime/matching tvTypes plugins first, up to 40 in dropdown
        const sorted = [...plugins].sort((a, b) => {
          const aMatch = (a.tvTypes || []).some((t) => /anime|movie|tv/i.test(t)) ? 0 : 1;
          const bMatch = (b.tvTypes || []).some((t) => /anime|movie|tv/i.test(t)) ? 0 : 1;
          return aMatch - bMatch || a.name.localeCompare(b.name);
        });
        sorted.slice(0, 50).forEach((p) => {
          const tag = p.isAndroidCs3 ? ".cs3 Android" : "Web";
          options.push({
            uid: `csplugin:${ext.uid}::${p.name}`,
            label: `${ext.name} → ${p.name} [${p.lang || "en"}] (${tag})`
          });
        });
      }
    }
    return options;
  }

  // Resolve IMDb (tt...), Kitsu (season-aware), AniList & MAL IDs so Stremio idPrefixes match accurately
  async function resolveExternalIds(item, seasonNumber, signal) {
    const cacheKey = `${item.title.toLowerCase()}::s${seasonNumber}`;
    const cache = getExternalIdsCache();
    const cached = cache[cacheKey] || {};

    const result = {
      imdbId: item.imdbId || cached.imdbId || "",
      kitsuId: item.kitsuId || cached.kitsuId || "",
      anilistId: item.anilistId || cached.anilistId || "",
      malId: item.malId || cached.malId || "",
      tvmazeId: item.tvmazeId || cached.tvmazeId || ""
    };

    // 1. TVMaze externals.imdb
    if (!result.imdbId && item.mediaType !== "movie") {
      try {
        const res = await fetch(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(item.title)}`, { signal });
        if (res.ok) {
          const show = await res.json();
          if (show?.externals?.imdb) result.imdbId = show.externals.imdb;
          if (show?.id) result.tvmazeId = String(show.id);
        }
      } catch {}
    }

    // 2. Stremio Cinemeta IMDb lookup (Movies & Series)
    if (!result.imdbId) {
      const cType = item.mediaType === "movie" ? "movie" : "series";
      try {
        const res = await fetch(
          `https://v3-cinemeta.strem.io/catalog/${cType}/top/search=${encodeURIComponent(item.title)}.json`,
          { signal }
        );
        if (res.ok) {
          const data = await res.json();
          const first = data?.metas?.[0];
          if (first?.id && first.id.startsWith("tt")) {
            result.imdbId = first.id;
          }
        }
      } catch {}
    }

    // 3. AniList ID + MAL ID lookup
    if (!result.anilistId || !result.malId) {
      try {
        const q = `query ($search: String) { Media(search: $search, type: ANIME, sort: POPULARITY_DESC) { id idMal } }`;
        const searchStr = seasonNumber > 1 ? `${item.title} Season ${seasonNumber}` : item.title;
        const res = await fetch("https://graphql.anilist.co", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ query: q, variables: { search: searchStr } }),
          signal
        });
        if (res.ok) {
          const j = await res.json();
          const m = j?.data?.Media;
          if (m?.id && !result.anilistId) result.anilistId = String(m.id);
          if (m?.idMal && !result.malId) result.malId = String(m.idMal);
        }
      } catch {}
    }

    // 4. Season-aware Kitsu ID lookup (for anime addons using kitsu:ID:ep)
    if (!result.kitsuId && (item.mediaType || "anime") === "anime") {
      const searchQueries = seasonNumber > 1 ? [`${item.title} Season ${seasonNumber}`, item.title] : [item.title];
      for (const kq of searchQueries) {
        try {
          const res = await fetch(
            `https://kitsu.io/api/edge/anime?filter[text]=${encodeURIComponent(kq)}&page[limit]=1`,
            { headers: { Accept: "application/vnd.api+json" }, signal }
          );
          if (res.ok) {
            const data = await res.json();
            const first = data?.data?.[0];
            if (first?.id) {
              result.kitsuId = String(first.id);
              break;
            }
          }
        } catch {}
      }
    }

    cache[cacheKey] = result;
    setExternalIdsCache(cache);
    return result;
  }

  function classifyStreamUrl(streamObj) {
    const rawUrl = (streamObj.url || "").trim();
    const ytId = (streamObj.ytId || "").trim();
    const lowerUrl = rawUrl.toLowerCase();
    const hints = streamObj.behaviorHints || {};

    if (ytId) {
      return {
        isYouTube: true,
        isM3u8: false,
        playableInBrowser: true,
        formatLabel: "YouTube"
      };
    }
    if (streamObj.infoHash && !rawUrl) {
      return {
        isYouTube: false,
        isM3u8: false,
        playableInBrowser: false,
        notWebReadyReason: "Torrent infoHash requires a local Stremio/Debrid bridge",
        formatLabel: "Torrent"
      };
    }
    if (rawUrl && (rawUrl.startsWith("http://") || rawUrl.startsWith("https://"))) {
      if (lowerUrl.includes("youtube.com") || lowerUrl.includes("youtu.be")) {
        return { isYouTube: true, isM3u8: false, playableInBrowser: true, formatLabel: "YouTube" };
      }
      const isM3u8 = Boolean(streamObj.isM3u8) || lowerUrl.includes(".m3u8");
      const notWebReadyHint = Boolean(hints.notWebReady);
      // Allow trying any HTTP(S) URL directly in our player even if addon sets notWebReady
      return {
        isYouTube: false,
        isM3u8,
        playableInBrowser: true,
        notWebReadyReason: notWebReadyHint ? "Direct HTTP stream (codec may depend on browser)" : "",
        formatLabel: isM3u8 ? "HLS .m3u8" : notWebReadyHint ? "Direct HTTP" : "MP4 / Direct"
      };
    }
    return {
      isYouTube: false,
      isM3u8: false,
      playableInBrowser: false,
      notWebReadyReason: streamObj.externalUrl ? "External page link only" : "No playable stream URL",
      formatLabel: streamObj.externalUrl ? "External" : "Unsupported"
    };
  }

  function buildStremioRequests(item, ids, seasonNumber, episodeNumber, addon) {
    const isMovie = item.mediaType === "movie";
    const addonTypes = addon.types || ["movie", "series", "anime"];
    const typesToTry = isMovie
      ? ["movie"].filter((t) => addonTypes.includes(t))
      : ["series", "anime"].filter((t) => addonTypes.includes(t));

    if (!typesToTry.length) return [];

    const prefixes = addon.idPrefixes || [];
    const allowsPrefix = (p) => !prefixes.length || prefixes.some((pref) => p.startsWith(pref));
    const requests = [];

    for (const stremioType of typesToTry) {
      if (ids.imdbId && allowsPrefix("tt")) {
        requests.push({
          stremioType,
          videoId: isMovie ? ids.imdbId : `${ids.imdbId}:${seasonNumber}:${episodeNumber}`
        });
      }
      if (ids.kitsuId && allowsPrefix("kitsu:")) {
        requests.push({
          stremioType,
          videoId: isMovie ? `kitsu:${ids.kitsuId}` : `kitsu:${ids.kitsuId}:${episodeNumber}`
        });
      }
      if (ids.malId && allowsPrefix("mal:")) {
        requests.push({
          stremioType,
          videoId: isMovie ? `mal:${ids.malId}` : `mal:${ids.malId}:${episodeNumber}`
        });
      }
      if (ids.anilistId && allowsPrefix("anilist:")) {
        requests.push({
          stremioType,
          videoId: isMovie ? `anilist:${ids.anilistId}` : `anilist:${ids.anilistId}:${episodeNumber}`
        });
      }
    }
    return requests;
  }

  // Core Unified Stream Resolver (returns { streams, diagnostics })
  async function resolveStreamsForEpisode(item, seasonNumber, episodeNumber, savedLinksMap, signal, selectedSourceUid = "all") {
    const streams = [];
    const diagnostics = [];
    const titleKey = item.title.toLowerCase();
    const wantAll = !selectedSourceUid || selectedSourceUid === "all";

    // Handle explicit selection of a CloudStream .cs3 Android plugin
    if (selectedSourceUid && selectedSourceUid.startsWith("csplugin:")) {
      const rest = selectedSourceUid.slice("csplugin:".length);
      const sepIdx = rest.indexOf("::");
      const repoUid = sepIdx >= 0 ? rest.slice(0, sepIdx) : "";
      const pluginName = sepIdx >= 0 ? rest.slice(sepIdx + 2) : rest;
      const repo = getInstalled().find((e) => e.uid === repoUid);
      const plugin = repo?.plugins?.find((p) => p.name === pluginName);
      if (plugin?.manifestUrl || plugin?.streamEndpointTemplate) {
        // Web-bridged plugin
        if (plugin.manifestUrl) {
          const tempAddon = { uid: selectedSourceUid, kind: "stremio", name: plugin.name, baseUrl: normalizeStremioBaseUrl(plugin.manifestUrl), resources: ["stream"], types: ["movie", "series", "anime"], idPrefixes: [] };
          const ids = await resolveExternalIds(item, seasonNumber, signal);
          const reqs = buildStremioRequests(item, ids, seasonNumber, episodeNumber, tempAddon);
          for (const reqInfo of reqs) {
            const safeVideoId = encodeURIComponent(reqInfo.videoId).replace(/%3A/gi, ":");
            try {
              const res = await fetch(`${tempAddon.baseUrl}/stream/${reqInfo.stremioType}/${safeVideoId}.json`, { signal });
              if (res.ok) {
                const data = await res.json();
                (data.streams || []).forEach((s, idx) => {
                  streams.push({ uid: `${selectedSourceUid}:${idx}`, provider: plugin.name, title: s.title || s.name || `Stream ${idx + 1}`, url: s.url || "", ytId: s.ytId || "", quality: s.name || "HD", ...classifyStreamUrl(s) });
                });
              }
            } catch {}
          }
        }
      } else {
        diagnostics.push(
          `${pluginName} (.cs3 Android DEX binary) runs inside the CloudStream Android app and cannot execute natively inside a web browser. Choose a Stremio HTTP addon, CloudStream-Web extension, Free YouTube, or Saved Link.`
        );
      }
      return { streams, diagnostics };
    }

    // 1. Built-in Official Free YouTube Stream (Muse Asia / Official)
    if (item.freeYouTube && (wantAll || selectedSourceUid === "builtin:yt")) {
      streams.push({
        uid: `builtin:yt:${item.id}:${seasonNumber}:${episodeNumber}`,
        provider: item.freeYouTube.provider || "Official YouTube",
        title: `Free Official Stream (S${seasonNumber} • EP ${String(episodeNumber).padStart(2, "0")})`,
        quality: "1080p",
        formatLabel: "YouTube Free",
        isYouTube: true,
        isM3u8: false,
        playableInBrowser: true,
        playlistSub: item.freeYouTube.playlistSub || "",
        playlistDub: item.freeYouTube.playlistDub || "",
        ytId: item.freeYouTube.videoId || ""
      });
    }

    // 2. User Offline Saved Links
    const saved = savedLinksMap?.[titleKey];
    if ((wantAll || selectedSourceUid === "saved") && saved?.subUrl) {
      const cls = classifyStreamUrl({ url: saved.subUrl });
      streams.push({
        uid: `saved:sub:${item.id}`,
        provider: "Saved Link (Sub)",
        title: "Saved Sub Stream",
        url: saved.subUrl,
        quality: "Saved",
        ...cls
      });
    }
    if ((wantAll || selectedSourceUid === "saved") && saved?.dubUrl) {
      const cls = classifyStreamUrl({ url: saved.dubUrl });
      streams.push({
        uid: `saved:dub:${item.id}`,
        provider: "Saved Link (Dub)",
        title: "Saved Dub Stream",
        url: saved.dubUrl,
        quality: "Saved",
        ...cls
      });
    }

    const installed = getInstalled().filter(
      (ext) => ext.enabled && (wantAll || ext.uid === selectedSourceUid)
    );
    if (!installed.length) {
      return { streams, diagnostics };
    }

    const slug = titleKey.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const ids = await resolveExternalIds(item, seasonNumber, signal);

    // 3. Query CloudStream-Web Extensions
    for (const ext of installed.filter((e) => e.kind === "cloudstream-web")) {
      let extCount = 0;
      const epKey = `${seasonNumber}:${episodeNumber}`;
      const matchedMap = ext.streamsByTitle?.[titleKey] || ext.streamsByTitle?.[slug];
      const epList = matchedMap?.[epKey] || matchedMap?.[String(episodeNumber)] || [];
      epList.forEach((lnk, idx) => {
        const cls = classifyStreamUrl(lnk);
        streams.push({
          uid: `${ext.uid}:${epKey}:${idx}`,
          provider: ext.name,
          title: lnk.name || lnk.source || `Stream ${idx + 1}`,
          url: lnk.url || "",
          ytId: lnk.ytId || "",
          referer: lnk.referer || "",
          quality: lnk.quality || "HD",
          subtitles: lnk.subtitles || [],
          ...cls
        });
        extCount++;
      });

      if (ext.streamEndpointTemplate) {
        try {
          const epUrl = ext.streamEndpointTemplate
            .replace(/\{title\}/g, encodeURIComponent(item.title))
            .replace(/\{slug\}/g, encodeURIComponent(slug))
            .replace(/\{imdbId\}/g, encodeURIComponent(ids.imdbId || ""))
            .replace(/\{kitsuId\}/g, encodeURIComponent(ids.kitsuId || ""))
            .replace(/\{malId\}/g, encodeURIComponent(ids.malId || ""))
            .replace(/\{season\}/g, String(seasonNumber))
            .replace(/\{episode\}/g, String(episodeNumber));
          const res = await fetch(epUrl, { signal });
          if (res.ok) {
            const data = await res.json();
            (data.streams || data.links || []).forEach((lnk, idx) => {
              const cls = classifyStreamUrl(lnk);
              streams.push({
                uid: `${ext.uid}:tpl:${idx}`,
                provider: ext.name,
                title: lnk.name || lnk.title || lnk.source || `Link ${idx + 1}`,
                url: lnk.url || "",
                ytId: lnk.ytId || "",
                quality: lnk.quality || "HD",
                subtitles: lnk.subtitles || [],
                ...cls
              });
              extCount++;
            });
          }
        } catch {}
      }
      diagnostics.push(`${ext.name}: ${extCount} stream(s)`);
    }

    // 4. Report non-stream Stremio addons (e.g. Cinemeta catalog/meta only) & query stream Stremio addons
    for (const addon of installed.filter((e) => e.kind === "stremio")) {
      if (!addon.resources.includes("stream")) {
        diagnostics.push(`${addon.name}: catalog/meta only (no stream resource)`);
      }
    }

    const streamAddons = installed.filter((e) => e.kind === "stremio" && e.resources.includes("stream"));
    await Promise.all(
      streamAddons.map(async (addon) => {
        const reqs = buildStremioRequests(item, ids, seasonNumber, episodeNumber, addon);
        if (!reqs.length) {
          diagnostics.push(`${addon.name}: no matching ID/type`);
          return;
        }

        let foundCount = 0;
        let corsOrNetError = false;
        let lastHttpErr = 0;

        for (const reqInfo of reqs) {
          // Keep literal ':' in Stremio path segments (standard Stremio REST URL convention)
          const safeVideoId = encodeURIComponent(reqInfo.videoId).replace(/%3A/gi, ":");
          const endpoint = `${addon.baseUrl}/stream/${reqInfo.stremioType}/${safeVideoId}.json`;
          try {
            const res = await fetch(endpoint, { signal });
            if (!res.ok) {
              lastHttpErr = res.status;
              continue;
            }
            const data = await res.json();
            const list = data.streams || [];
            list.forEach((s, idx) => {
              const cls = classifyStreamUrl(s);
              streams.push({
                uid: `${addon.uid}:${reqInfo.videoId}:${idx}`,
                provider: addon.name,
                title: (s.title || s.name || s.description || `Stream ${idx + 1}`).replace(/\n+/g, " • "),
                url: s.url || "",
                ytId: s.ytId || "",
                externalUrl: s.externalUrl || "",
                quality: s.name || "Addon",
                subtitles: s.subtitles || [],
                ...cls
              });
              foundCount++;
            });
            if (foundCount > 0) break;
          } catch (err) {
            if (err.name === "AbortError") throw err;
            corsOrNetError = true;
          }
        }

        if (foundCount > 0) {
          diagnostics.push(`${addon.name}: ${foundCount} stream(s)`);
        } else if (corsOrNetError) {
          diagnostics.push(`${addon.name}: blocked by browser CORS / unreachable`);
        } else if (lastHttpErr) {
          diagnostics.push(`${addon.name}: HTTP ${lastHttpErr}`);
        } else {
          diagnostics.push(`${addon.name}: 0 streams for this episode`);
        }
      })
    );

    return { streams, diagnostics };
  }

  // Query installed Stremio catalog addons for Discover Online integration
  async function searchStremioCatalogs(searchText) {
    const addons = getInstalled().filter((e) => e.enabled && e.kind === "stremio" && e.resources.includes("catalog"));
    const results = [];
    for (const addon of addons) {
      for (const cat of (addon.catalogs || []).slice(0, 2)) {
        const baseCat = `${addon.baseUrl}/catalog/${cat.type}/${cat.id}`;
        const url = searchText ? `${baseCat}/search=${encodeURIComponent(searchText)}.json` : `${baseCat}.json`;
        try {
          const res = await fetch(url);
          if (!res.ok) continue;
          const data = await res.json();
          (data.metas || []).slice(0, 6).forEach((m) => {
            if (!m.poster) return;
            results.push({
              provider: "stremio-meta",
              stremioAddon: addon,
              stremioMeta: m,
              mediaType: m.type === "movie" ? "movie" : "series",
              sourceLabel: addon.name,
              title: m.name,
              image: m.poster,
              year: String(m.releaseInfo || m.year || "—").slice(0, 4),
              rating: m.imdbRating || 8.0
            });
          });
        } catch {}
      }
    }
    return results;
  }

  return {
    getInstalled,
    installStremioAddon,
    installCloudStreamExtension,
    installSampleCloudStreamExtension,
    toggleExtensionEnabled,
    removeExtension,
    hasStreamProviders,
    hasAnyInstalledExtensions,
    getSelectableSources,
    resolveStreamsForEpisode,
    searchStremioCatalogs
  };
})();
