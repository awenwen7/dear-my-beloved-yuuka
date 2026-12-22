import { onMembership } from "../../login/login.js?v=book1";
import { host } from "../../shared/api.js";
import { cover, inspect } from "./media.js";

const $ = (id) => document.getElementById(id),
  dialog = $("library"),
  form = $("music-form"),
  f = form.elements;
const base = tracks.slice(),
  tools = $("music-tools"),
  save = $("save-track"),
  bin = $("bin"),
  canvas = form.querySelector("canvas");
const notice = dialog.querySelector("p"),
  progress = dialog.querySelector("progress");
const lrc = ["original", "ja", "zh-TW"];
for (const key of lrc) {
  const label = document.createElement("label");
  label.innerHTML =
    key +
    '.lrc<input type="file" accept=".lrc" name="' +
    key +
    '"><textarea rows="3" name="text-' +
    key +
    '" placeholder="LRC"></textarea>';
  form.querySelector("details").append(label);
}
const endpoint = "/rest/v1/music_tracks",
  storage = "/storage/v1/object/",
  bucket = "music-duo";
const names = { 1: "ウェン", 2: "ゆうか" };
function update(list) {
  tracks.splice(0, tracks.length, ...list);
  document.dispatchEvent(new Event("music-update"));
}
function button(parent, label, action) {
  const b = document.createElement("button");
  b.textContent = label;
  b.onclick = action;
  parent.append(b);
}
function clock(n) {
  return n ? Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0") : "";
}
onMembership((api, signal) => {
  let records = [],
    version = "",
    editing = false,
    busy = false,
    selected,
    art,
    duration,
    seq = 0,
    read = 0,
    artSeq = 0,
    audioSeq = 0,
    loading = 0;
  const covers = new Map();
  const get = (path) => api(storage + "authenticated/" + bucket + "/" + path, { binary: true });
  const clean = async (paths) => {
    if (!paths.length) return;
    try {
      await api(storage + bucket, { method: "DELETE", body: { prefixes: paths } });
    } catch {
      $("music-note").textContent = "未使用ファイルの削除を確認してください。";
    }
  };
  async function refresh() {
    const n = ++read;
    const rows = await api(endpoint + "?select=*&order=position");
    const stamp = JSON.stringify(rows);
    if (stamp === version || n !== read || signal.aborted) return;
    const list = [];
    const used = new Set();
    for (const t of [...base, ...rows.filter((r) => !base.some((b) => b.id === r.id))]) {
      const r = rows.find((r) => r.id === t.id);
      if (!r) {
        list.push(t);
        continue;
      }
      if (r.deleted) continue;
      const old = tracks.find((s) => s.id === r.id);
      if (r.assets.cover) used.add(r.assets.cover);
      if (old?.revision === r.revision) {
        list.push(old);
        continue;
      }
      const a = r.assets,
        s = { ...t, ...r, lyrics: { ...t.lyrics } };
      if (a.cover) {
        if (!covers.has(a.cover)) {
          const blob = await get(a.cover);
          if (signal.aborted || n !== read) return;
          covers.set(a.cover, URL.createObjectURL(blob));
        }
        s.cover = covers.get(a.cover);
      }
      if (a.audio) {
        s.src = "";
        s.download = async () => URL.createObjectURL(await get(a.audio));
      }
      for (const key of lrc) if (a[key]) s.lyrics[key] = a[key];
      s.readLyrics = async (key) => (await get(a[key])).text();
      list.push(s);
    }
    if (signal.aborted || n !== read) return;
    records = rows;
    version = stamp;
    update(list);
    for (const [path, url] of covers)
      if (!used.has(path)) {
        URL.revokeObjectURL(url);
        covers.delete(path);
      }
    if (dialog.open && form.hidden) showBin();
  }
  function poll() {
    if (!document.hidden && !busy)
      refresh().catch(() => {
        if (!signal.aborted)
          $("music-note").textContent = "曲庫の同期に失敗しました。接続と設定を確認してください。";
      });
  }
  const timer = setInterval(poll, 30000);
  window.addEventListener("focus", poll, { signal });
  document.addEventListener("visibilitychange", poll, { signal });
  signal.addEventListener("abort", () => {
    clearInterval(timer);
    seq++;
    dialog.close();
    form.reset();
    lock(false);
    for (const el of form.querySelectorAll("textarea")) el.value = el.defaultValue = "";
    $("lyrics-lines").replaceChildren();
    bin.replaceChildren();
    tools.hidden = true;
    $("music-note").textContent = "";
    $("credits").textContent = "";
    canvas.width = 400;
    update(base);
    for (const url of covers.values()) URL.revokeObjectURL(url);
  });
  function actions() {
    document.querySelectorAll(".edit-actions").forEach((e) => e.remove());
    if (!editing) return;
    for (const row of document.querySelectorAll("#song-list .row")) {
      const s = tracks.find((t) => t.id === row.dataset.id);
      const div = document.createElement("div");
      div.className = "edit-actions";
      button(div, "編集", () => open(s));
      button(div, "ゴミ箱へ", () => change(s, { deleted: true }));
      row.after(div);
    }
  }
  document.addEventListener("music-list", actions, { signal });
  function lock(state) {
    busy = state;
    dialog.querySelectorAll("button,input,textarea,select").forEach((e) => (e.disabled = state));
    save.disabled = state || !!loading;
  }
  function close() {
    if (busy) return;
    seq++;
    dialog.classList.add("closing");
    setTimeout(() => {
      if (!signal.aborted) {
        dialog.close();
        dialog.classList.remove("closing");
        form.reset();
        art = null;
      }
    }, 190);
  }
  dialog.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  $("cancel-track").onclick = close;
  function show(title, trash) {
    $("lib-title").textContent = title;
    notice.textContent = "";
    bin.replaceChildren();
    form.hidden = save.hidden = trash;
    progress.hidden = true;
    dialog.classList.remove("closing");
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  function showBin() {
    bin.replaceChildren();
    for (const s of records.filter((s) => s.deleted && !s.purged)) {
      const div = document.createElement("div");
      div.className = "bin-row";
      const span = document.createElement("span");
      span.textContent = s.title;
      div.append(span);
      button(div, "復元", () => change(s, { deleted: false }));
      button(div, "完全に削除", () => {
        if (confirm("完全に削除しますか？元に戻せません。")) change(s, null);
      });
      bin.append(div);
    }
    if (!bin.childElementCount) bin.textContent = "ゴミ箱は空です";
  }
  $("music-trash").onclick = () => {
    show("ゴミ箱", true);
    showBin();
  };
  $("edit-tracks").onclick = (e) => {
    editing = !editing;
    e.currentTarget.setAttribute("aria-pressed", editing);
    actions();
  };
  $("add-track").onclick = () => open(null);
  function work(task) {
    const id = seq;
    loading++;
    save.disabled = true;
    notice.textContent = "";
    task()
      .catch((e) => {
        if (id === seq) notice.textContent = e.message;
      })
      .finally(() => {
        if (id === seq) save.disabled = --loading > 0 || busy;
      });
  }
  function open(s) {
    seq++;
    ((artSeq = 0), (audioSeq = 0), (loading = 0));
    selected = s;
    art = null;
    duration = s?.duration;
    form.reset();
    canvas.width = 400;
    form.querySelector("details").open = false;
    save.disabled = false;
    save.textContent = s ? "変更を保存" : "曲を追加する";
    for (const k of ["title", "artist", "album", "year", "language", "type"])
      if (s) f[k].value = s[k] || "";
    f.image.required = f.mp3.required = !s;
    f.lengthLabel.value = clock(duration);
    $("credits").textContent = s?.creator
      ? "追加者 " + names[s.creator] + "　編集者 " + names[s.editor]
      : "";
    show(s ? "音楽を編集" : "音楽を追加", false);
    const id = seq;
    if (s) {
      const img = new Image();
      img.onload = () => {
        if (id === seq && !f.image.files.length) canvas.getContext("2d").drawImage(img, 0, 0, 400, 400);
      };
      img.src = s.cover;
      for (const k of lrc)
        if (s.lyrics?.[k])
          work(async () => {
            const text = s.assets?.[k]
              ? await s.readLyrics(k)
              : await fetch(s.lyrics[k]).then((r) => r.text());
            if (seq === id) {
              const el = f["text-" + k];
              el.value = el.defaultValue = text;
            }
          });
    }
    for (const k of lrc) {
      const el = f["text-" + k];
      el.value = el.defaultValue = "";
      f[k].onchange = () =>
        work(async () => {
          const file = f[k].files[0];
          if (!file) return;
          if (file.size > 512000 || !/\.lrc$/i.test(file.name)) throw Error("LRC を確認してください");
          const text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
          parseLrc(text);
          if (seq === id) el.value = text;
        });
    }
    f.image.onchange = () =>
      work(async () => {
        art = null;
        const file = f.image.files[0];
        if (!file) return;
        const request = ++artSeq,
          c = document.createElement("canvas"),
          blob = await cover(file, c);
        if (seq === id && request === artSeq) {
          art = blob;
          canvas.getContext("2d").drawImage(c, 0, 0, 400, 400);
        }
      });
    f.mp3.onchange = () =>
      work(async () => {
        duration = null;
        const file = f.mp3.files[0];
        if (!file) return;
        const request = ++audioSeq,
          result = await inspect(file);
        if (seq !== id || request !== audioSeq) return;
        duration = result.duration;
        f.lengthLabel.value = clock(duration);
        for (const [key, value] of Object.entries(result.fields))
          if (value && !f[key].value) f[key].value = value;
      });
  }
  function upload(path, blob, onProgress) {
    return new Promise((resolve, reject) => {
      signal.throwIfAborted();
      const auth = JSON.parse(sessionStorage.getItem("dear-yuuka:auth:" + host));
      const xhr = new XMLHttpRequest();
      xhr.open("POST", host + storage + bucket + "/" + path);
      xhr.setRequestHeader("apikey", window.duoConfig.key);
      xhr.setRequestHeader("Authorization", "Bearer " + auth.token);
      xhr.setRequestHeader("Content-Type", blob.type);
      xhr.upload.onprogress = (e) => onProgress(e.loaded);
      xhr.timeout = 180000;
      xhr.onerror = xhr.ontimeout = xhr.onabort = () => reject(Error("アップロードに失敗しました"));
      xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : xhr.onerror());
      const cancel = () => xhr.abort();
      signal.addEventListener("abort", cancel, { once: true });
      xhr.onloadend = () => signal.removeEventListener("abort", cancel);
      blob.arrayBuffer().then((bytes) => {
        if (signal.aborted) reject(Error("Session expired"));
        else xhr.send(bytes);
      }, reject);
    });
  }
  async function change(song, patch, files = {}) {
    if (busy) return;
    lock(true);
    const note = dialog.open ? notice : $("music-note");
    note.textContent = "";
    const added = [],
      original = song?.assets || {},
      assets = { ...original };
    let committed = false;
    try {
      const total = Object.values(files).reduce((n, b) => n + (b?.size || 0), 0);
      let done = 0;
      progress.hidden = !total;
      progress.value = 0;
      for (const [key, blob] of Object.entries(files)) {
        if (!blob) {
          delete assets[key];
          continue;
        }
        const path =
          crypto.randomUUID() + "." + (key === "cover" ? "webp" : key === "audio" ? "mp3" : "lrc");
        added.push(path);
        assets[key] = path;
        await upload(path, blob, (n) => (progress.value = (100 * (done + n)) / total));
        done += blob.size;
        progress.value = (100 * done) / total;
      }
      const id = song?.id || crypto.randomUUID();
      const path = endpoint + "?id=eq." + encodeURIComponent(id) + "&revision=eq." + song?.revision;
      const local = base.some((t) => t.id === id);
      if (!patch && local) patch = { purged: true, assets: {} };
      if (!song?.revision) {
        const { title, artist, album, year, type, language } = song || {};
        await api(endpoint, {
          method: "POST",
          body: { id, title, artist, album, year, type, language, assets, ...patch },
        });
      } else {
        await api(path, {
          method: patch ? "PATCH" : "DELETE",
          body: patch ? { assets, ...patch } : undefined,
        });
        const [after] = await api(endpoint + "?id=eq." + encodeURIComponent(id));
        if (
          patch
            ? after?.revision !== song.revision + 1 ||
              JSON.stringify(Object.entries(after.assets).sort()) !==
                JSON.stringify(Object.entries(patch.assets || assets).sort())
            : after
        )
          throw Error("更新が競合しました。再読み込みしてください。");
      }
      committed = true;
      await clean(
        Object.values(original).filter(
          (p) => !Object.values(patch ? patch.assets || assets : {}).includes(p),
        ),
      );
      if (dialog.open && !form.hidden) {
        dialog.close();
        form.reset();
      }
      await refresh();
    } catch (e) {
      if (!committed) await clean(added);
      if (!signal.aborted) {
        note.textContent = committed
          ? "保存済みです。再読み込みしてください。"
          : "保存できませんでした。接続を確認して再試行してください。";
        if (dialog.open && !form.hidden) save.textContent = "再試行";
        poll();
      }
    } finally {
      if (!signal.aborted) {
        lock(false);
        progress.hidden = true;
      }
    }
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    if (loading || busy) return;
    try {
      const files = {},
        title = f.title.value.trim();
      if (
        !title ||
        ((!selected || f.image.files.length) && !art) ||
        ((!selected || f.mp3.files.length) && !duration)
      )
        throw Error("画像・曲名・MP3 を確認してください");
      if (art) files.cover = art;
      if (f.mp3.files.length) files.audio = f.mp3.files[0].slice(0, undefined, "audio/mpeg");
      for (const k of lrc) {
        const el = f["text-" + k],
          v = el.value.trim();
        if (v === el.defaultValue.trim()) continue;
        if (v) {
          const { cues } = parseLrc(v);
          if (duration && cues.at(-1).ms > duration * 1000) throw Error("歌詞の時間を確認してください");
          files[k] = new Blob([v], { type: "text/plain" });
          if (files[k].size > 512000) throw Error("歌詞が長すぎます");
        } else files[k] = null;
      }
      change(
        selected,
        {
          title,
          artist: f.artist.value.trim(),
          album: f.album.value.trim(),
          year: +f.year.value || null,
          duration,
          type: f.type.value,
          language: f.type.value === "instrumental" ? "none" : f.language.value,
        },
        files,
      );
    } catch (err) {
      notice.textContent = "入力内容を確認してください。" + err.message;
    }
  };
  api("/rest/v1/duo_members?select=slot")
    .then(([member]) => {
      if (!signal.aborted && [1, 2].includes(member?.slot)) {
        tools.hidden = false;
        api("/rest/v1/rpc/music_unused")
          .then((rows) => clean(rows.map((r) => r.path)))
          .catch(() => {});
        poll();
      }
    })
    .catch(() => {});
});

// Keep the sticky action row above iOS's software keyboard.
function fitPanel() {
  const viewport = window.visualViewport;
  if (!viewport || !dialog.open || innerWidth > 700) return;
  dialog.style.maxHeight = Math.floor(viewport.height * 0.9) + "px";
  dialog.style.bottom = Math.max(0, innerHeight - viewport.offsetTop - viewport.height) + "px";
  if (dialog.contains(document.activeElement))
    document.activeElement.scrollIntoView({block:"nearest"});
}
window.visualViewport?.addEventListener("resize", fitPanel);
dialog.addEventListener("close", () => {
  dialog.style.maxHeight = dialog.style.bottom = "";
});
