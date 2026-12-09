"""
VortexAnime Official Automation Sync Script
Automatically fetches anime from official sources (AniList, TVMaze, and official YouTube channels)
and updates anime-data.js without manual editing.
"""

import argparse
import html
import json
import os
import re
import socket
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

# Prefer IPv4 on hosts with broken IPv6 routes
_orig_getaddrinfo = socket.getaddrinfo
def _ipv4_getaddrinfo(*args, **kwargs):
    res = _orig_getaddrinfo(*args, **kwargs)
    return [r for r in res if r[0] == socket.AF_INET] or res
socket.getaddrinfo = _ipv4_getaddrinfo

OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))

ANILIST_DETAIL_QUERY = """
query ($search: String, $id: Int) {
  Media(search: $search, id: $id, type: ANIME, sort: POPULARITY_DESC) {
    id
    title { romaji english native }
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
        node {
          name { full }
          image { medium large }
        }
        voiceActors(language: JAPANESE, sort: FAVOURITES_DESC) {
          name { full }
        }
      }
    }
  }
}
"""

ANILIST_TRENDING_QUERY = """
query ($perPage: Int) {
  Page(page: 1, perPage: $perPage) {
    media(type: ANIME, sort: TRENDING_DESC, format_in: [TV, ONA]) {
      id
      title { romaji english }
    }
  }
}
"""

# Official free anime YouTube channels (RSS feeds)
OFFICIAL_YT_CHANNELS = [
    ("Muse Asia", "UCGbshtvS9t-8CW11W7TooQg"),
    ("Ani-One Asia", "UC0wNSTMWIL3qaorLx0jie6A"),
]

# Verified official free YouTube playlists
VERIFIED_FREE_PLAYLISTS = {
    "spy x family": {
        "provider": "Muse Asia (Official YouTube)",
        "playlistSub": "PLwLSw1_eDZl1wGMYg5oB3uEns0CZNl6sI",
        "playlistDub": "PLwLSw1_eDZl2K50osRye4kFgrJsbBTauM",
    },
    "tokyo revengers": {
        "provider": "Muse Asia (Official YouTube)",
        "playlistSub": "PLwLSw1_eDZl3F9AGKbC7iRIGeU2XosgTy",
    },
}


def strip_html(text: str) -> str:
    if not text:
        return ""
    cleaned = re.sub(r"<br\s*/?>", "\n", text, flags=re.IGNORECASE)
    cleaned = re.sub(r"<[^>]+>", "", cleaned)
    cleaned = html.unescape(cleaned)
    return re.sub(r"\n{3,}", "\n\n", cleaned).strip()


def fetch_json(url: str, post_data: dict | None = None) -> dict:
    headers = {"User-Agent": "VortexAnime-AutoSync/1.0", "Accept": "application/json"}
    data = None
    method = "GET"
    if post_data is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(post_data).encode("utf-8")
        method = "POST"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with OPENER.open(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def fetch_text(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": "VortexAnime-AutoSync/1.0"})
    with OPENER.open(req, timeout=20) as resp:
        return resp.read().decode("utf-8", errors="replace")


def load_existing_data(data_path: str) -> list[dict]:
    if not os.path.exists(data_path):
        return []
    with open(data_path, "r", encoding="utf-8") as f:
        raw = f.read()
    m = re.search(r"const\s+ANIME_DATA\s*=\s*(\[.*\])\s*;", raw, flags=re.DOTALL)
    if not m:
        return []
    return json.loads(m.group(1))


def map_primary_category(genres: list[str]) -> tuple[str, list[str]]:
    supported = [
        "Action", "Fantasy", "Supernatural", "Sci-Fi", "Romance",
        "Psychological", "Shounen", "Dark Fantasy", "Slice of Life"
    ]
    matched = [g for g in genres if g in supported]
    if "Horror" in genres or "Thriller" in genres:
        if "Dark Fantasy" not in matched and "Fantasy" in genres:
            matched.append("Dark Fantasy")
        if "Psychological" not in matched:
            matched.append("Psychological")
    if not matched:
        matched = ["Action"]
    return matched[0], matched


def fetch_tvmaze_seasons(title: str, default_duration: int) -> tuple[list[dict], set[str]]:
    try:
        show = fetch_json(
            f"https://api.tvmaze.com/singlesearch/shows?q={urllib.parse.quote(title)}&embed=episodes"
        )
    except Exception:
        return [], set()

    show_id = show.get("id")
    if not show_id:
        return [], set()

    try:
        tm_seasons = fetch_json(f"https://api.tvmaze.com/shows/{show_id}/seasons")
    except Exception:
        tm_seasons = []

    tm_episodes = show.get("_embedded", {}).get("episodes", [])
    today = time.strftime("%Y-%m-%d")
    ep_by_season: dict[int, list[dict]] = {}
    for ep in tm_episodes:
        airdate = ep.get("airdate") or ""
        if not airdate or airdate > today:
            continue
        s_num = ep.get("season") or 1
        ep_by_season.setdefault(s_num, []).append({
            "number": ep.get("number") or (len(ep_by_season.get(s_num, [])) + 1),
            "title": (ep.get("name") or f"Episode {ep.get('number')}").strip(),
            "synopsis": strip_html(ep.get("summary") or "") or "Official episode synopsis unavailable.",
            "airdate": airdate,
            "runtime": ep.get("runtime") or default_duration or 24,
        })

    seasons = []
    years = set()
    season_meta = {s.get("number"): s for s in tm_seasons if s.get("number")}
    for s_num in sorted(ep_by_season.keys()):
        eps = sorted(ep_by_season[s_num], key=lambda e: e["number"])
        meta = season_meta.get(s_num, {})
        prem = meta.get("premiereDate") or eps[0]["airdate"]
        s_year = prem[:4] if prem else ""
        if s_year:
            years.add(s_year)
        s_name = (meta.get("name") or "").strip()
        s_title = f"Season {s_num}: {s_name}" if s_name and not s_name.lower().startswith("season") else (s_name or f"Season {s_num}")
        seasons.append({
            "seasonNumber": s_num,
            "title": s_title,
            "year": s_year,
            "episodeCount": len(eps),
            "episodes": eps,
        })
    return seasons, years


def build_anime_entry(
    next_id: int,
    search_title: str | None = None,
    anilist_id: int | None = None,
    free_youtube: dict | None = None,
) -> dict | None:
    vars_dict = {"id": anilist_id} if anilist_id else {"search": search_title}
    resp = fetch_json("https://graphql.anilist.co", {"query": ANILIST_DETAIL_QUERY, "variables": vars_dict})
    media = (resp.get("data") or {}).get("Media")
    if not media:
        return None

    title = media["title"].get("english") or media["title"].get("romaji") or search_title or "Untitled Anime"
    romaji = media["title"].get("romaji") or title
    poster = media["coverImage"].get("extraLarge") or media["coverImage"].get("large")
    banner = media.get("bannerImage") or poster
    trailer = media.get("trailer") or {}
    yt_id = (trailer.get("id") or "").strip() if trailer.get("site") == "youtube" else ""
    genres = media.get("genres") or ["Action"]
    category, filter_cats = map_primary_category(genres)
    duration_num = media.get("duration") or 24
    studios = [s["name"] for s in (media.get("studios", {}).get("nodes") or [])]

    cast = []
    for edge in (media.get("characters") or {}).get("edges", []):
        vas = edge.get("voiceActors") or []
        cast.append({
            "character": edge["node"]["name"]["full"],
            "role": edge.get("role", "CHARACTER").title(),
            "image": edge["node"]["image"].get("medium") or edge["node"]["image"].get("large") or "",
            "voiceActor": vas[0]["name"]["full"] if vas else "TBA",
        })

    seasons, years = fetch_tvmaze_seasons(title, duration_num)
    first_year = str(media.get("seasonYear") or (seasons[0]["year"] if seasons else "2024"))
    if first_year:
        years.add(first_year)
    if not seasons:
        seasons = [{
            "seasonNumber": 1,
            "title": "Season 1",
            "year": first_year,
            "episodeCount": 1,
            "episodes": [{
                "number": 1,
                "title": f"{title} — Episode 1",
                "synopsis": strip_html(media.get("description") or "")[:240] or "Watch official release.",
                "airdate": first_year,
                "runtime": duration_num,
            }],
        }]

    latest_year = seasons[-1]["year"] or first_year
    avg_score = media.get("averageScore")
    rating = round(avg_score / 10.0, 1) if avg_score else 8.5

    entry = {
        "id": next_id,
        "title": title,
        "romajiTitle": romaji,
        "category": category,
        "filterCategories": filter_cats,
        "genres": genres,
        "studio": studios[0] if studios else "Official Studio",
        "language": "Japanese (Sub)" if not free_youtube else "Dual Audio",
        "languages": ["Japanese (Sub)", "English (Dub)", "Dual Audio"],
        "year": latest_year,
        "releaseYear": first_year,
        "years": sorted(years),
        "rating": rating,
        "duration": f"{duration_num}m / Ep",
        "totalEpisodes": sum(s["episodeCount"] for s in seasons),
        "seasonCount": len(seasons),
        "image": poster,
        "banner": banner,
        "trailerId": yt_id,
        "embedUrl": f"https://www.youtube.com/embed/{yt_id}?rel=0" if yt_id else "",
        "description": strip_html(media.get("description") or ""),
        "cast": cast,
        "seasons": seasons,
    }

    preset_yt = VERIFIED_FREE_PLAYLISTS.get(title.lower())
    if free_youtube or preset_yt:
        entry["freeYouTube"] = free_youtube or preset_yt
    return entry


def fetch_official_yt_rss_candidates(limit: int = 3) -> list[tuple[str, dict]]:
    candidates = []
    ns = {"atom": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
    for channel_name, cid in OFFICIAL_YT_CHANNELS:
        try:
            xml_text = fetch_text(f"https://www.youtube.com/feeds/videos.xml?channel_id={cid}")
            root = ET.fromstring(xml_text)
            for entry in root.findall("atom:entry", ns):
                raw_title = entry.find("atom:title", ns).text or ""
                vid = entry.find("yt:videoId", ns).text or ""
                m = re.match(r"^(.+?)\s*[-–]\s*Episode\s+(\d+)", raw_title, flags=re.IGNORECASE)
                if not m:
                    continue
                anime_name = re.sub(r"\s+Season\s+\d+$", "", m.group(1).strip(), flags=re.IGNORECASE)
                ep_num = int(m.group(2))
                candidates.append((
                    anime_name,
                    {
                        "provider": f"{channel_name} (Official YouTube)",
                        "videoId": vid,
                        "episodeNumber": ep_num,
                        "videoTitle": raw_title,
                    },
                ))
                if len(candidates) >= limit:
                    return candidates
        except Exception:
            continue
    return candidates


def main() -> None:
    parser = argparse.ArgumentParser(description="Auto-sync official anime into VortexAnime")
    parser.add_argument("--data-file", default="anime-data.js")
    parser.add_argument("--title", default="", help="Optional anime title to auto-add")
    parser.add_argument("--youtube-playlist", default="", help="Optional free YouTube playlist ID")
    parser.add_argument("--youtube-video", default="", help="Optional free YouTube video ID")
    parser.add_argument("--sync-trending", action="store_true", help="Sync top trending anime from AniList")
    parser.add_argument("--sync-youtube", action="store_true", help="Sync latest free episodes from official YouTube channels")
    args = parser.parse_args()

    existing = load_existing_data(args.data_file)
    by_title = {item["title"].lower(): item for item in existing}
    next_id = max((item["id"] for item in existing), default=0) + 1
    added = 0

    def upsert(title: str, yt_info: dict | None = None) -> None:
        nonlocal next_id, added
        key = title.strip().lower()
        if key in by_title:
            if yt_info and not by_title[key].get("freeYouTube"):
                by_title[key]["freeYouTube"] = yt_info
                print(f"Updated free YouTube stream for existing anime: {by_title[key]['title']}")
            return
        item = build_anime_entry(next_id, search_title=title, free_youtube=yt_info)
        if not item:
            print(f"Could not resolve '{title}' on AniList.")
            return
        if item["title"].lower() in by_title:
            return
        existing.append(item)
        by_title[item["title"].lower()] = item
        next_id += 1
        added += 1
        print(f"Added: {item['title']} ({item['seasonCount']} seasons, {item['totalEpisodes']} eps)")

    if args.title:
        yt_meta = None
        if args.youtube_playlist:
            yt_meta = {"provider": "Official YouTube Playlist", "playlistSub": args.youtube_playlist.strip()}
        elif args.youtube_video:
            yt_meta = {"provider": "Official YouTube", "videoId": args.youtube_video.strip()}
        upsert(args.title, yt_meta)

    if args.sync_youtube:
        for anime_name, yt_meta in fetch_official_yt_rss_candidates(limit=4):
            upsert(anime_name, yt_meta)
            time.sleep(0.4)

    if args.sync_trending:
        t_resp = fetch_json("https://graphql.anilist.co", {"query": ANILIST_TRENDING_QUERY, "variables": {"perPage": 6}})
        for media in (t_resp.get("data", {}).get("Page", {}).get("media") or []):
            t = media["title"].get("english") or media["title"].get("romaji")
            if t:
                upsert(t)
                time.sleep(0.4)

    # Always ensure Tokyo Revengers official free YouTube series is synced if sync flags used
    if args.sync_youtube and "tokyo revengers" not in by_title:
        upsert("Tokyo Revengers", VERIFIED_FREE_PLAYLISTS["tokyo revengers"])

    js_output = (
        "// Official Anime Dataset fetched from AniList, TVMaze & Official YouTube Sources\n"
        f"const ANIME_DATA = {json.dumps(existing, indent=2, ensure_ascii=False)};\n"
    )
    with open(args.data_file, "w", encoding="utf-8") as f:
        f.write(js_output)
    print(f"Sync complete. Total anime: {len(existing)}, Newly added: {added}")


if __name__ == "__main__":
    main()
