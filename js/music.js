// Minimal Silver — the list, deck and <audio> share one selection.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const audio = $("audio-player"),
    stage = $("stage"),
    list = $("song-list");
  const play = $("play-button"),
    prev = $("previous-button"),
    next = $("next-button");
  const shuffle = $("shuffle-button"),
    repeat = $("repeat-button"),
    mute = $("mute-button");
  const volume = $("volume-bar"),
    seek = $("progress-bar"),
    search = $("search-input");
  const metadata = $("metadata"),
    message = $("status");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const lyrics = createMusicLyrics(audio, stage);
  const transition = 650;
  const pad = (n) => String(n).padStart(2, "0");
  const time = (t) =>
    Number.isFinite(t) ? Math.floor(t / 60) + ":" + pad(Math.floor(t % 60)) : "0:00";
  const wrap = (i) => ((i % songs.length) + songs.length) % songs.length;
  const normalize = (text) => text.normalize("NFKC").toLowerCase().trim();
  const icon = (button, name) => button.querySelector("use").setAttribute("href", "#" + name);
  function label(button, text) {
    button.setAttribute("aria-label", text);
    button.title = text;
  }
  function fill(input) {
    input.style.setProperty("--fill", (100 * input.value) / input.max + "%");
  }
  const preferences = "dear-yuuka:music:v3";
  let prefs = {};
  try {
    prefs = JSON.parse(localStorage.getItem(preferences)) || {};
  } catch {}
  const settings = {
    shuffle: prefs.shuffle === true,
    repeat: [0, 1, 2].includes(prefs.repeat) ? prefs.repeat : 0,
    volume: Number.isFinite(prefs.volume) && prefs.volume > 0 && prefs.volume <= 1 ? prefs.volume : 0.7,
    muted: prefs.muted === true,
  };
  function persist() {
    try {
      localStorage.setItem(preferences, JSON.stringify(settings));
    } catch {}
  }
  let songs = [],
    current = null,
    playing = false,
    scrubbing = false,
    loadId = 0;
  let infoTimer,
    history = [];
  const slots = new Map(),
    rows = new Map(),
    failedCovers = new Set();
  const modes = ["リピートなし", "全曲リピート", "1曲リピート"];
  function syncLoop() {
    // Do not drain and reopen a one-song playlist at its natural end.
    audio.loop = settings.repeat === 2 || (settings.repeat === 1 && songs.length === 1);
  }
  function syncModes() {
    syncLoop();
    repeat.classList.toggle("single", settings.repeat === 2);
    repeat.setAttribute("aria-pressed", String(settings.repeat !== 0));
    label(repeat, modes[settings.repeat]);
    shuffle.setAttribute("aria-pressed", String(settings.shuffle));
    persist();
  }
  shuffle.onclick = () => {
    settings.shuffle = !settings.shuffle;
    history = [];
    syncModes();
  };
  repeat.onclick = () => {
    settings.repeat = (settings.repeat + 1) % 3;
    syncModes();
  };

  // iOS can expose a read-only volume property. In that case attach a gain
  // node during the first user gesture, leaving hardware volume untouched.
  let context, gain;
  let needsGain = false;
  try {
    audio.volume = 0.5;
    needsGain = audio.volume !== 0.5;
  } catch {
    needsGain = true;
  }
  if (needsGain && !(window.AudioContext || window.webkitAudioContext)) {
    volume.disabled = true;
    volume.title = "端末で音量を調整してください";
  }
  function enableVolume() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!needsGain || !Context) return;
    if (!context) {
      try {
        context = new Context();
        gain = context.createGain();
        gain.gain.value = settings.volume;
        gain.connect(context.destination);
        context.createMediaElementSource(audio).connect(gain);
      } catch {
        gain = null;
        volume.disabled = true;
        volume.title = "端末で音量を調整してください";
      }
    }
    if (context?.state !== "running") context?.resume().catch(() => {});
  }
  function syncVolume() {
    audio.muted = settings.muted;
    if (gain) gain.gain.value = settings.volume;
    else if (!needsGain) audio.volume = settings.volume;
    volume.value = settings.muted ? 0 : settings.volume;
    fill(volume);
    icon(mute, settings.muted ? "muted" : "volume");
    label(mute, settings.muted ? "ミュートを解除" : "ミュート");
    mute.setAttribute("aria-pressed", String(settings.muted));
    persist();
  }
  mute.onclick = () => {
    settings.muted = !settings.muted;
    syncVolume();
  };
  volume.oninput = () => {
    settings.muted = Number(volume.value) === 0;
    if (!settings.muted) settings.volume = Number(volume.value);
    syncVolume();
  };

  function cover(image, track) {
    const fallback = () => {
      failedCovers.add(track.cover);
      image.removeAttribute("src");
      image.alt = "";
      image.title = "ジャケットを読み込めません";
      image.classList.add("missing");
    };
    if (failedCovers.has(track.cover)) return fallback();
    image.onerror = fallback;
    image.src = track.cover;
    image.draggable = false;
  }
  function makeDisc(track) {
    const button = document.createElement("button");
    button.className = "music-disc";
    button.dataset.id = track.id;
    button.innerHTML = '<span class="disc-face"><img alt=""><span class="hub"></span></span>';
    cover(button.querySelector("img"), track);
    button.onclick = () => {
      if (track === current) lyrics.toggle();
      else choose(track, playing, Math.sign(Number(button.style.getPropertyValue("--offset"))));
    };
    return button;
  }
  function position(button, offset) {
    const distance = Math.abs(offset);
    button.style.setProperty("--offset", offset);
    button.style.setProperty("--scale", distance === 0 ? 1 : distance === 1 ? 0.76 : 0.62);
    button.style.zIndex = String(10 - distance);
    button.dataset.distance = distance;
  }
  // Keep the moving faces in the DOM so pausing never resets their angle.
  // Recycle the edges of the visible window without flying across the middle.
  function layout(direction) {
    const old = new Map(slots);
    slots.clear();
    const entering = [];
    const center = songs.indexOf(current);
    const offsets =
      songs.length >= 5
        ? [-2, -1, 0, 1, 2]
        : songs.length >= 3
          ? [-1, 0, 1]
          : songs.length === 2
            ? [0, direction < 0 ? -1 : 1]
            : songs.length
              ? [0]
              : [];
    for (const offset of offsets) {
      const track = songs[wrap(center + offset)];
      const previous = old.get(track.id);
      const reuse = previous && (!direction || previous.offset === offset + direction);
      const button = reuse ? previous.button : makeDisc(track);
      if (reuse) old.delete(track.id);
      else stage.append(button);
      if (!direction || !reuse) {
        button.style.transition = "none";
        position(button, offset + direction);
        if (direction) button.style.opacity = "0";
        entering.push(button);
      }
      slots.set(track.id, { button, offset });
      if (Math.abs(offset) > 1 && button === document.activeElement) button.blur();
      button.tabIndex = Math.abs(offset) > 1 ? -1 : 0;
      button.setAttribute("aria-hidden", String(Math.abs(offset) > 1));
      button.setAttribute(
        "aria-label",
        (offset < 0 ? "前の曲" : offset > 0 ? "次の曲" : "選択中") + "：" + track.title,
      );
    }
    if (entering.length) void stage.offsetWidth;
    for (const { button, offset } of slots.values()) {
      button.style.transition = "";
      button.style.opacity = "";
      position(button, offset);
    }
    for (const { button, offset } of old.values()) {
      if (button === document.activeElement)
        slots.get(current?.id)?.button.focus({ preventScroll: true });
      if (!direction) {
        button.remove();
        continue;
      }
      button.classList.remove("is-playing");
      button.disabled = true;
      button.setAttribute("aria-hidden", "true");
      button.style.pointerEvents = "none";
      position(button, offset - direction);
      button.style.zIndex = "1";
      button.style.opacity = "0";
      setTimeout(() => button.remove(), transition);
    }
  }
  function updateInfo(animate) {
    clearTimeout(infoTimer);
    const show = () => {
      $("current-title").textContent = current?.title || "—";
      $("current-artist").textContent = current?.artist || "";
      $("current-album").textContent = current?.album || "";
      $("current-year").textContent = current?.year || "";
      metadata.classList.remove("changing");
    };
    if (!animate) return show();
    metadata.classList.add("changing");
    infoTimer = setTimeout(show, transition / 2);
  }
  function syncPlayback() {
    playing = !!current && !audio.paused && !audio.ended && !audio.error;
    icon(play, playing ? "pause" : "play");
    label(play, playing ? "一時停止" : "再生");
    for (const { button, offset } of slots.values()) {
      button.classList.toggle("is-playing", offset === 0 && playing);
    }
    for (const [track, row] of rows) {
      const active = track === current;
      const pause = active && playing;
      if (active) row.setAttribute("aria-current", "true");
      else row.removeAttribute("aria-current");
      icon(row, pause ? "pause" : "play");
      row.setAttribute(
        "aria-label",
        (pause ? "一時停止" : "再生") + "：" + track.title + "、" + track.artist,
      );
    }
  }
  function timeline() {
    const duration = audio.duration;
    const ready = Number.isFinite(duration) && duration > 0 && !!current && !audio.error;
    seek.disabled = !ready;
    if (!ready) scrubbing = false;
    if (!scrubbing) seek.value = ready ? (audio.currentTime * 100) / duration : 0;
    fill(seek);
    const elapsed = ready
      ? time(scrubbing ? (seek.value * duration) / 100 : audio.currentTime)
      : "0:00";
    $("current-time").textContent = elapsed;
    $("duration").textContent = ready ? time(duration) : "0:00";
    seek.setAttribute("aria-valuetext", elapsed + " / " + $("duration").textContent);
  }
  function mediaError() {
    if (!current) return;
    message.textContent = "音声を読み込めませんでした。再生ボタンで再試行できます。";
    syncPlayback();
    timeline();
  }
  let pendingAudio;
  function start() {
    if (pendingAudio) {
      const pending = pendingAudio;
      enableVolume();
      pending.then(() => {
        if (current && current.src && !pendingAudio && pending.track === current) start();
      });
      return;
    }
    if (current?.download && !current.src) {
      loadPrivate(current);
      start();
      return;
    }
    if (!current) return;
    enableVolume();
    const request = loadId;
    message.textContent = "";
    // Starting a fully drained WebKit stream by seeking can stall at EOF.
    // Reset the stream for an explicit replay, leaving pause/resume intact.
    if (audio.error || audio.ended) audio.load();
    audio.play().catch((error) => {
      if (request !== loadId || error.name === "AbortError") return;
      if (audio.error) mediaError();
      else message.textContent = "再生ボタンを押して、もう一度お試しください。";
      syncPlayback();
    });
  }
  function toggle() {
    if (audio.paused || audio.ended || audio.error) start();
    else audio.pause();
  }
  function loadPrivate(track) {
    message.textContent = "読み込み中…";
    const pending = track
      .download()
      .then((url) => {
        if (pending !== pendingAudio) return URL.revokeObjectURL(url);
        track.src = url;
        audio.src = url;
        audio.load();
        message.textContent = "";
      })
      .catch(() => {
        if (pending === pendingAudio)
          message.textContent = "読み込みに失敗しました。再生で再試行してください。";
      })
      .finally(() => {
        if (pending === pendingAudio) pendingAudio = null;
      });
    pending.track = track;
    pendingAudio = pending;
  }
  function choose(track, autoplay = false, direction = 0) {
    syncLoop();
    const changed = current !== track;
    const animate = changed && current && track && !reduced.matches ? direction : 0;
    if (changed) {
      loadId++;
      audio.pause();
      pendingAudio = null;
      if (current?.download && current.src) {
        URL.revokeObjectURL(current.src);
        current.src = "";
      }
      current = track;
      scrubbing = false;
      message.textContent = "";
      if (track?.src) audio.src = track.src;
      else audio.removeAttribute("src");
      audio.load();
      if (track?.download) loadPrivate(track);
    }
    updateInfo(animate);
    layout(animate);
    lyrics.select(current);
    $("number").textContent = pad(songs.indexOf(current) + 1);
    $("total").textContent = pad(songs.length);
    play.disabled = !current;
    prev.disabled = next.disabled = songs.length < 2;
    stage.hidden = !current;
    syncPlayback();
    timeline();
    if (autoplay) start();
  }
  function advance(direction, autoplay, followShuffle = false) {
    const count = songs.length;
    if (count < 2) return;
    const i = songs.indexOf(current);
    let target = songs[wrap(i + direction)];
    if (settings.shuffle && followShuffle) {
      if (direction > 0) {
        history.push(current);
        if (history.length > count) history.shift();
        target = songs[wrap(i + 1 + Math.floor(Math.random() * (count - 1)))];
      } else target = history.pop() || target;
    } else history = [];
    choose(target, autoplay, direction);
  }
  play.onclick = toggle;
  prev.onclick = () => advance(-1, true, true);
  next.onclick = () => advance(1, true, true);
  audio.onended = () => {
    if (!current) return;
    if (audio.loop) {
      start();
      return;
    }
    if (songs.length > 1 && (settings.shuffle || settings.repeat === 1 || current !== songs.at(-1)))
      advance(1, true, true);
    else syncPlayback();
  };
  audio.onerror = () => {
    if (audio.error) mediaError();
  };
  for (const event of ["playing", "play", "pause"]) audio.addEventListener(event, syncPlayback);
  for (const event of ["durationchange", "timeupdate", "loadedmetadata", "emptied"])
    audio.addEventListener(event, timeline);
  // Keep the native range for keyboard and assistive technology. Pointer
  // capture lets a finger leave the thin track without losing the drag.
  function seekTo(seconds) {
    if (seek.disabled || !Number.isFinite(seconds)) return;
    audio.currentTime = Math.max(0, Math.min(audio.duration, seconds));
    lyrics.sync();
    timeline();
  }
  function preview(event) {
    const rect = seek.getBoundingClientRect();
    seek.value = (100 * (event.clientX - rect.left)) / rect.width;
    timeline();
  }
  seek.onpointerdown = (event) => {
    if (event.button !== 0 || !event.isPrimary || seek.disabled) return;
    event.preventDefault();
    seek.focus({ preventScroll: true });
    seek.setPointerCapture(event.pointerId);
    scrubbing = true;
    preview(event);
  };
  seek.onpointermove = (event) => {
    if (scrubbing && seek.hasPointerCapture(event.pointerId)) preview(event);
  };
  seek.onpointerup = (event) => {
    if (!scrubbing || !event.isPrimary) return;
    preview(event);
    scrubbing = false;
    seekTo((audio.duration * seek.value) / 100);
  };
  function cancelDrag() {
    scrubbing = false;
    timeline();
  }
  seek.onpointercancel = seek.onlostpointercapture = cancelDrag;
  window.addEventListener("blur", cancelDrag);
  seek.oninput = () => {
    if (!scrubbing) seekTo((audio.duration * seek.value) / 100);
  };
  seek.onkeydown = (event) => {
    const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    if (!scrubbing) seekTo(audio.currentTime + step * (event.shiftKey ? 10 : 5));
  };
  for (const event of ["seeking", "seeked"]) audio.addEventListener(event, timeline);

  let scrolling;
  function stopScroll() {
    cancelAnimationFrame(scrolling);
    scrolling = null;
  }
  for (const event of ["wheel", "touchstart", "pointerdown", "keydown"])
    window.addEventListener(event, stopScroll, { capture: true, passive: true });
  document.querySelector(".jump").onclick = (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    stopScroll();
    const start = window.scrollY;
    const top = document.querySelector(".site-header").getBoundingClientRect().bottom;
    const distance = $("collection").getBoundingClientRect().top - top - 18;
    const began = performance.now();
    function move(now) {
      const fraction = reduced.matches ? 1 : Math.min(1, Math.max(0, (now - began) / 720));
      window.scrollTo({
        top: start + (distance * (1 - Math.cos(Math.PI * fraction))) / 2,
        behavior: "instant",
      });
      if (fraction < 1) scrolling = requestAnimationFrame(move);
      else {
        scrolling = null;
        if (location.hash !== "#collection") window.history.pushState(null, "", "#collection");
      }
    }
    move(began);
  };

  // Wheel bursts have a momentum tail. Require both a quiet gap and a
  // completed transition before counting the next gesture.
  let sum = 0,
    lastWheel = -Infinity,
    locked = false,
    unlockAt = 0;
  stage.addEventListener(
    "wheel",
    (event) => {
      if (event.ctrlKey || songs.length < 2) return;
      const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      if (!delta) return;
      event.preventDefault();
      const now = event.timeStamp;
      if (now - lastWheel > 260) {
        sum = 0;
        if (now >= unlockAt) locked = false;
      }
      lastWheel = now;
      if (locked) return;
      if (sum * delta < 0) sum = 0;
      sum += delta * [1, 16, stage.clientHeight][event.deltaMode];
      if (Math.abs(sum) < 36) return;
      advance(Math.sign(sum), playing);
      locked = true;
      unlockAt = now + transition;
      sum = 0;
    },
    { passive: false },
  );
  let touch = null,
    suppressUntil = 0;
  stage.addEventListener(
    "touchstart",
    (e) => {
      touch = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  stage.addEventListener("touchcancel", () => {
    touch = null;
  });
  stage.addEventListener(
    "touchend",
    (e) => {
      if (!touch || songs.length < 2) return;
      const dx = touch.clientX - e.changedTouches[0].clientX;
      const dy = touch.clientY - e.changedTouches[0].clientY;
      touch = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 32) return;
      suppressUntil = performance.now() + 350;
      advance(Math.sign(Math.abs(dx) > Math.abs(dy) ? dx : dy), playing);
    },
    { passive: true },
  );
  stage.addEventListener(
    "click",
    (e) => {
      if (performance.now() < suppressUntil) e.stopPropagation();
    },
    true,
  );
  document.addEventListener("keydown", (e) => {
    if (
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.shiftKey ||
      e.target.closest("input,textarea,select,[contenteditable],dialog,#lyrics-panel") ||
      document.querySelector(
        "dialog[open],.side-menu.active,#language-menu:not([hidden]),#aboutModal:not([hidden])",
      )
    )
      return;
    if (!["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(e.key) || songs.length < 2)
      return;
    e.preventDefault();
    if (!e.repeat) advance(["ArrowDown", "ArrowRight"].includes(e.key) ? 1 : -1, playing);
  });

  const filters = { type: "all", language: "all" };
  function buttons(key, names) {
    const group = $(key + "-filter");
    for (const t of tracks) if (t[key] && !Object.hasOwn(names, t[key])) names[t[key]] = t[key];
    for (const [value, text] of Object.entries(names)) {
      const b = document.createElement("button");
      b.textContent = text;
      b.dataset.value = value;
      b.onclick = () => {
        filters[key] = value;
        filter();
      };
      group.append(b);
    }
  }
  function filter() {
    const term = normalize(search.value);
    for (const key of Object.keys(filters)) {
      for (const b of $(key + "-filter").children)
        b.setAttribute("aria-pressed", String(b.dataset.value === filters[key]));
    }
    songs = tracks.filter(
      (t) =>
        (filters.type === "all" || filters.type === t.type) &&
        (filters.language === "all" || filters.language === t.language) &&
        [t.title, t.artist, t.album].some((v) => normalize(v || "").includes(term)),
    );
    history = [];
    rows.clear();
    list.replaceChildren();
    songs.forEach((track, i) => {
      const node = $("song-row").content.cloneNode(true);
      const row = node.querySelector("button");
      rows.set(track, row);
      row.dataset.id = track.id;
      row.querySelector(".index").textContent = pad(i + 1);
      cover(row.querySelector("img"), track);
      row.querySelector("strong").textContent = track.title;
      row.querySelector(".details span").textContent = track.artist;
      row.onclick = () => {
        history = [];
        if (current === track) toggle();
        else choose(track, true, Math.sign(i - songs.indexOf(current)));
      };
      list.append(node);
    });
    document.querySelector(".empty").hidden = songs.length > 0;
    choose(songs.find((t) => t.id === current?.id) || songs[0] || null);
    document.dispatchEvent(new Event("music-list"));
  }
  buttons("type", { all: "All", vocal: "歌入り", instrumental: "インスト（純音楽）" });
  buttons("language", {
    all: "All",
    ja: "日本語",
    en: "英語",
    zh: "中国語",
    ko: "韓国語",
    other: "その他",
    none: "言語なし",
  });
  search.oninput = filter;
  $("reset").onclick = () => {
    filters.language = filters.type = "all";
    search.value = "";
    filter();
    search.focus({ preventScroll: true });
  };
  document.addEventListener("music-update", filter);
  syncModes();
  syncVolume();
  filter();
})();
