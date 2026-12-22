function createMusicLyrics(audio, stage) {
  "use strict";
  const element = (id) => document.getElementById(id);
  const panel = element("lyrics-panel");
  const lines = element("lyrics-lines");
  const mode = element("lyrics-mode");
  const message = element("lyrics-message");
  const notice = element("lyrics-notice");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const cache = new Map();
  const languages = { ja: "日本語", "zh-TW": "繁體中文" };
  const missing = "歌詞はまだ登録されていません";
  let track, request, frame, active;
  let opened = false,
    cues = [],
    texts = {};

  async function load(song, key, signal) {
    if (song.readLyrics && song.assets[key]) return parseLrc(await song.readLyrics(key)).cues;
    const path = song.lyrics[key];
    if (!/^[a-z0-9_-]+$/i.test(song.id) || path !== "music/lyrics/" + song.id + "/" + key + ".lrc")
      throw Error("Invalid lyric path");
    if (cache.has(path)) return cache.get(path);
    const url = new URL(path, location.href);
    // Reuse across reloads in this tab only while the catalog revision matches.
    const storageKey = "dear-yuuka:lrc:" + url.href;
    const revision = song.lyrics.revision;
    if (revision) {
      try {
        const saved = JSON.parse(sessionStorage.getItem(storageKey));
        if (saved?.revision === revision) {
          const data = parseLrc(saved.source).cues;
          cache.set(path, data);
          return data;
        }
      } catch {}
    }
    const response = await fetch(url, {
      signal,
      mode: "same-origin",
      redirect: "error",
      cache: "no-cache",
    });
    if (!response.ok) throw Error("Unavailable lyrics");
    const source = new TextDecoder("utf-8", { fatal: true }).decode(await response.arrayBuffer());
    const data = parseLrc(source).cues;
    cache.set(path, data);
    if (revision) {
      try {
        sessionStorage.setItem(storageKey, JSON.stringify({ revision, source }));
      } catch {}
    }
    return data;
  }

  const resume = element("lyrics-return");
  let slide;
  function readManually() {
    cancelAnimationFrame(slide);
    if (!resume.hidden) return;
    lines.scrollTo({ top: lines.scrollTop, behavior: "instant" });
    resume.hidden = false;
  }
  lines.addEventListener("wheel", readManually, { passive: true });
  lines.addEventListener("touchmove", readManually, { passive: true });
  lines.addEventListener("keydown", (event) => {
    if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", "Tab"].includes(event.key))
      readManually();
  });
  resume.onclick = () => {
    resume.hidden = true;
    center(true);
  };
  function center(smooth) {
    cancelAnimationFrame(slide);
    if (!resume.hidden) return;
    const row = active?.row || lines.firstElementChild;
    if (!row) return;
    const start = lines.scrollTop;
    const target = row.offsetTop + (row.offsetHeight - lines.clientHeight) / 2;
    if (!smooth || reduced.matches) {
      lines.scrollTop = target;
      return;
    }
    const began = performance.now();
    function move(now) {
      const t = Math.min(1, Math.max(0, (now - began) / 550));
      lines.scrollTop = start + (target - start) * (1 - Math.cos(Math.PI * t)) / 2;
      if (t < 1) slide = requestAnimationFrame(move);
    }
    slide = requestAnimationFrame(move);
  }
  function sync(smooth = false) {
    if (!opened || !cues.length) return;
    const ms = Math.round(audio.currentTime * 1000);
    let left = 0,
      right = cues.length;
    while (left < right) {
      const mid = (left + right) >> 1;
      if (cues[mid].ms <= ms) left = mid + 1;
      else right = mid;
    }
    const current = cues[left - 1];
    if (current === active) return;
    active?.row?.removeAttribute("aria-current");
    active = current;
    active?.row?.setAttribute("aria-current", "true");
    if (active?.row || !current) center(smooth);
  }
  function follow() {
    cancelAnimationFrame(frame);
    if (!opened || !cues.length || audio.paused || audio.ended) return;
    sync(true);
    frame = requestAnimationFrame(follow);
  }
  audio.addEventListener("playing", follow);
  for (const event of ["seeked", "seeking", "loadedmetadata", "pause", "timeupdate"]) {
    audio.addEventListener(event, () => sync(event === "timeupdate" && !audio.seeking));
  }
  new ResizeObserver(() => {
    if (opened) center(false);
  }).observe(lines);

  function makeRow(cue, translated, lang, translationLang) {
    const row = document.createElement("li");
    const jump = document.createElement("button");
    jump.className = "lyric-seek";
    jump.textContent = cue.text;
    jump.lang = lang;
    if (translated) {
      const sub = document.createElement("small");
      sub.lang = translationLang;
      sub.textContent = translated;
      jump.append(sub);
    }
    jump.onclick = () => {
      resume.hidden = true;
      audio.currentTime = Math.max(0, cue.ms / 1000);
      sync();
      center(false);
    };
    const heart = document.createElement("button");
    heart.className = "lyric-heart";
    heart.setAttribute("aria-label", "お気に入り：" + cue.text);
    heart.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3.9 13C-2 7 6 0 12 6c6-6 14 1 8.1 7Z"/></svg>';
    const key = "dear-yuuka:lyric:" + track.id + ":" + cue.ms;
    let liked = false;
    try {
      liked = localStorage.getItem(key) === "1";
    } catch {}
    heart.setAttribute("aria-pressed", String(liked));
    heart.onclick = () => {
      try {
        if (liked) localStorage.removeItem(key);
        else localStorage.setItem(key, "1");
        liked = !liked;
        heart.setAttribute("aria-pressed", String(liked));
        notice.textContent = "";
      } catch {
        notice.textContent = "お気に入りを保存できませんでした";
      }
    };
    row.append(jump, heart);
    return row;
  }

  function render() {
    resume.hidden = true;
    const [key, translation] = mode.value.split("+");
    // Match actual timestamps only. A missing translation must not shift later lines.
    const translated = new Map(texts[translation]?.map((c) => [c.ms, c.text]));
    const lang = key === "original" ? track.language : key;
    const fragment = document.createDocumentFragment();
    cues = texts[key].map((c) => {
      if (!c.text) return c;
      const row = makeRow(c, translated.get(c.ms), lang, translation);
      fragment.append(row);
      return { ...c, row };
    });
    lines.replaceChildren(fragment);
    message.textContent = "";
    lines.hidden = false;
    active = null;
    sync();
    center(false);
    follow();
  }
  mode.onchange = render;

  async function refresh() {
    resume.hidden = true;
    cancelAnimationFrame(slide);
    request?.abort();
    request = new AbortController();
    const { signal } = request;
    cues = [];
    active = null;
    texts = {};
    lines.replaceChildren();
    mode.replaceChildren();
    mode.hidden = lines.hidden = true;
    notice.textContent = "";
    if (track.type === "instrumental") {
      message.textContent = "歌詞のない音楽";
      return;
    }
    const keys = ["original", ...Object.keys(languages)].filter(
      (k) => track.lyrics?.[k] && k !== track.language,
    );
    if (!keys.length) {
      message.textContent = missing;
      return;
    }
    message.textContent = "歌詞を読み込んでいます";
    const results = await Promise.allSettled(keys.map((key) => load(track, key, signal)));
    if (signal.aborted) return;
    for (const [i, result] of results.entries()) {
      if (result.status === "fulfilled") texts[keys[i]] = result.value;
    }
    const translations = Object.keys(languages).filter((k) => texts[k]);
    if (texts.original) {
      const name = languages[track.language];
      mode.add(new Option(name ? "原文（" + name + "）" : "原文", "original"));
      for (const k of translations) {
        const times = new Set(texts[k].filter((c) => c.text).map((c) => c.ms));
        if (texts.original.some((c) => c.text && times.has(c.ms))) {
          mode.add(
            new Option(
              translations.length > 1 ? "双語（" + languages[k] + "）" : "双語",
              "original+" + k,
            ),
          );
        }
      }
    }
    for (const k of translations) mode.add(new Option(languages[k], k));
    if (!mode.length) {
      message.textContent = missing;
      return;
    }
    mode.hidden = false;
    render();
  }

  function updateButtons() {
    for (const button of stage.querySelectorAll(".music-disc:not(:disabled)")) {
      const central = button.dataset.distance === "0";
      button.inert = opened && !central;
      if (central) {
        button.setAttribute("aria-controls", panel.id);
        button.setAttribute("aria-expanded", String(opened));
        button.setAttribute(
          "aria-label",
          (opened ? "歌詞を閉じる" : "歌詞を表示") + "：" + track.title,
        );
      } else {
        button.removeAttribute("aria-controls");
        button.removeAttribute("aria-expanded");
      }
    }
  }
  function toggle() {
    opened = !opened;
    stage.parentElement.classList.toggle("lyrics-open", opened);
    panel.inert = !opened;
    panel.setAttribute("aria-hidden", String(!opened));
    updateButtons();
    if (opened) refresh();
    else {
      cancelAnimationFrame(slide);
      request?.abort();
      cancelAnimationFrame(frame);
    }
  }
  element("lyrics-close").onclick = () => {
    toggle();
    stage.querySelector('[data-distance="0"]:not(:disabled)')?.focus({ preventScroll: true });
  };
  function select(song) {
    const changed = track !== song;
    track = song;
    if (!track && opened) toggle();
    else {
      updateButtons();
      if (changed && opened) refresh();
    }
  }
  return { select, toggle, sync };
}
