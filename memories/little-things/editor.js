import "../../navigation/navigation.js?v=book1";
import "../../about/about.js";
import "../../shared/dialogs.js";
import { onMembership } from "../../login/login.js?v=book1";
import { openBook } from "./open-book.js";
import { prepare } from "./cloud/media.js";
import { gallery } from "./gallery.js";

const el = (id) => document.getElementById(id);
const table = "/rest/v1/lt_notebooks?book=eq.wen";
const bucket = "little-things-private/wen/";
const filePattern = /^[0-9a-f-]{36}\.(webp|gif|mp4|mov|webm|m4v)$/;
window.lucide?.createIcons();

onMembership(async (api, signal) => {
  const root = el("private");
  root.replaceChildren(el("content").content.cloneNode(true));
  root.hidden = false;
  const frame = el("original"),
    feedback = el("feedback"),
    desk = el("desk"),
    credit = el("credit");
  const pending = new Map(),
    uploaded = new Set(),
    uploading = new Set();
  let port,
    member,
    book,
    busy = false,
    editing = false,
    dirty = false,
    avatar,
    watcher;
  const send = (type, data = {}) => {
    if (!signal.aborted) port?.postMessage({ type, ...data });
  };
  const say = (message) => {
    if (!signal.aborted) feedback.textContent = message;
  };
  const read = async () => {
    const [row] = await api(table + "&select=revision,document,edited_at,editor_name,avatar");
    if (!row) throw Error("unavailable");
    return row;
  };
  const setMode = (value) => {
    editing = value;
    el("read-actions").hidden = value;
    el("write-actions").hidden = !value;
    credit.hidden = value || !book.edited_at;
    dirty = false;
  };
  function stamp() {
    credit.hidden = editing || !book.edited_at;
    if (!book.edited_at) return;
    const formatted = new Intl.DateTimeFormat("ja-JP", {
      timeZone: "Asia/Tokyo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .format(new Date(book.edited_at))
      .replaceAll("/", ".")
      .replace(" ", "　");
    credit.querySelector("span").textContent = book.editor_name + " が編集しました\n" + formatted;
    const icon = credit.querySelector("img");
    icon.hidden = true;
    if (avatar) URL.revokeObjectURL(avatar);
    const name = book.avatar;
    if (/^[a-f0-9-]{36}\.jpg$/.test(name))
      api("/storage/v1/object/authenticated/duo-photos/" + name, { binary: true })
        .then((blob) => {
          if (!signal.aborted && name === book.avatar) {
            icon.src = avatar = URL.createObjectURL(blob);
            icon.hidden = false;
          }
        })
        .catch(() => {});
  }
  async function refresh() {
    if (signal.aborted || busy || !port || document.hidden) return;
    try {
      const [row] = await api(table + "&select=revision");
      if (signal.aborted || busy || !row || row.revision <= book.revision) return;
      if (editing) {
        say("別の端末で更新されました。編集中の内容は残っています。");
        return;
      }
      const latest = await read();
      if (editing || busy || signal.aborted || latest.revision <= book.revision) return;
      book = latest;
      send("load", { document: book.document });
      stamp();
      say("");
    } catch {
      say("更新を確認できませんでした。接続を確認してください。");
    }
  }
  // A lost response can follow a successful write. Only accept a retry when
  // the persisted content matches, including all object and layer ordering.
  function equivalent(a, b) {
    if (a === b) return true;
    if (
      !a ||
      !b ||
      typeof a !== "object" ||
      typeof b !== "object" ||
      Array.isArray(a) !== Array.isArray(b)
    )
      return false;
    const keys = Object.keys(a);
    return (
      keys.length === Object.keys(b).length &&
      keys.every((k) => Object.hasOwn(b, k) && equivalent(a[k], b[k]))
    );
  }
  async function upload(id, blob) {
    try {
      await api("/storage/v1/object/" + bucket + id, { method: "POST", body: blob });
    } catch (error) {
      const stored = await api("/storage/v1/object/authenticated/" + bucket + id, { binary: true });
      if (stored.size !== blob.size) throw error;
      const hash = async (file) =>
        new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer()));
      const [actual, expected] = await Promise.all([hash(stored), hash(blob)]);
      if (!actual.every((v, i) => v === expected[i])) throw error;
    }
    uploaded.add(id);
  }
  async function save(documentData) {
    if (busy || !member.can_edit || !editing) return;
    busy = true;
    el("write-actions").inert = true;
    try {
      if (uploading.size) throw Error("preparing");
      say("保存しています…");
      const [current] = await api(table + "&select=revision");
      const revision = book.revision + 1;
      if (current?.revision === book.revision) {
        for (const asset of documentData.assets) {
          if (!filePattern.test(asset.id)) throw Error("asset");
          const blob = pending.get(asset.id);
          if (blob && !uploaded.has(asset.id)) await upload(asset.id, blob);
        }
        // The database trigger checks old.revision + 1 inside the update.
        await api(table + "&revision=eq." + book.revision, {
          method: "PATCH",
          body: { revision, document: documentData },
        });
      }
      const result = await read();
      if (
        result.revision !== revision ||
        !result.edited_at ||
        !equivalent(documentData, result.document)
      )
        throw Error("conflict");
      signal.throwIfAborted();
      book = result;
      uploaded.clear();
      pending.clear();
      setMode(false);
      stamp();
      send("saved");
      say("");
    } catch (error) {
      send("failed");
      say(
        error.message === "conflict"
          ? "別の端末で更新されました。上書きせず、編集中の内容を残しました。"
          : error.message === "preparing"
            ? "画像の準備が終わってから保存してください。"
            : "保存できませんでした。変更は残っています。接続やファイルサイズを確認し、もう一度保存してください。",
      );
    } finally {
      busy = false;
      el("write-actions")?.removeAttribute("inert");
    }
  }
  async function asset(file, request) {
    if (!member.can_edit || !editing || busy) return;
    uploading.add(request);
    try {
      const { blob, ext } = await prepare(file);
      signal.throwIfAborted();
      if (!editing || !uploading.has(request)) return;
      const id = crypto.randomUUID() + "." + ext;
      pending.set(id, blob);
      send("prepared", {
        request,
        blob,
        asset: { id, name: file.name || "素材", video: blob.type.startsWith("video/") },
      });
    } catch {
      send("convert-error", { request });
    } finally {
      uploading.delete(request);
    }
  }
  function receive({ data: m }) {
    if (signal.aborted || !m) return;
    if (m.type === "asset" && filePattern.test(m.id)) {
      const local = pending.get(m.id);
      if (local) send("media", { id: m.id, blob: local });
      else if (book.document?.assets?.some((a) => a.id === m.id))
        api("/storage/v1/object/authenticated/" + bucket + m.id, { binary: true })
          .then((blob) => send("media", { id: m.id, blob }))
          .catch(() => send("media-error", { id: m.id }));
    }
    if (m.type === "ready") {
      desk.hidden = false;
      el("book-intro").hidden = true;
      el("edit").hidden = !member.can_edit;
      stamp();
    }
    if (m.type === "error") say(m.message);
    if (!editing || !member.can_edit) return;
    if (m.type === "download" && typeof m.html === "string") {
      const a = document.createElement("a");
      const url = URL.createObjectURL(new Blob([m.html], { type: "text/html;charset=utf-8" }));
      a.href = url;
      a.download = "Little-Things.html";
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    }
    if (m.type === "prepare" && m.file instanceof Blob) asset(m.file, m.request);
    if (m.type === "save") save(m.document);
    if (m.type === "history") {
      dirty = m.dirty;
      el("undo").disabled = !m.undo;
      el("redo").disabled = !m.redo;
    }
  }
  function display(html) {
    signal.throwIfAborted();
    el("book-status").textContent = "ノートを開いています…";
    // Render at the real device width from the first frame, even on iOS.
    desk.hidden = false;
    desk.style.visibility = "hidden";
    const timer = setTimeout(() => {
      if (!signal.aborted && desk.style.visibility === "hidden") {
        desk.hidden = true;
        el("book-status").textContent =
          "ノートを開けませんでした。ページを再読み込みしてください。";
      }
    }, 30000);
    function ready(event) {
      if (
        event.origin !== "null" ||
        event.source !== frame.contentWindow ||
        event.data?.type !== "reader-ready"
      )
        return;
      removeEventListener("message", ready);
      const pair = new MessageChannel();
      port = pair.port1;
      port.onmessage = (event) => {
        if (event.data.type === "ready") {
          clearTimeout(timer);
          desk.style.visibility = "";
          desk.hidden = false;
        }
        receive(event);
      };
      frame.contentWindow.postMessage(
        { type: "open-original", html, canEdit: member.can_edit, document: book.document },
        "*",
        [pair.port2],
      );
      html = "";
    }
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        html = "";
      },
      { once: true },
    );
    window.addEventListener("message", ready, { signal });
    frame.src = "notebook/index.html?v=lt2";
  }
  signal.addEventListener(
    "abort",
    () => {
      clearInterval(watcher);
      port?.close();
      uploaded.clear();
      pending.clear();
      uploading.clear();
      book = null;
      if (avatar) URL.revokeObjectURL(avatar);
      root.replaceChildren();
      root.hidden = true;
    },
    { once: true },
  );
  window.addEventListener(
    "beforeunload",
    (event) => {
      if (dirty || busy || uploading.size) {
        event.preventDefault();
        event.returnValue = "";
      }
    },
    { signal },
  );
  try {
    [member] = await api("/rest/v1/lt_members?book=eq.wen&select=can_edit");
    if (!member) throw Error("membership");
    book = await read();
    signal.throwIfAborted();
    el("full-book").onclick = () => {
      el("full-book").textContent = desk.classList.toggle("expanded") ? "閉じる" : "全画面";
    };
    el("edit").onclick = () => {
      if (member.can_edit) {
        say("");
        setMode(true);
        send("edit");
      }
    };
    for (const id of ["undo", "redo", "save"]) el(id).onclick = () => send(id);
    el("cancel").onclick = () => {
      if (busy || ((dirty || uploading.size) && !confirm("保存していない変更を破棄しますか？")))
        return;
      uploaded.clear();
      pending.clear();
      uploading.clear();
      setMode(false);
      say("");
      send("cancel");
      refresh();
    };
    gallery(api, signal, member.can_edit, (layers) => {
      if (!editing) {
        setMode(true);
        send("edit");
      }
      send("legacy", { layers });
    });
    document.addEventListener("visibilitychange", refresh, { signal });
    watcher = setInterval(refresh, 45000);
    openBook(api, signal, member.can_edit, display);
  } catch {
    if (signal.aborted) return;
    el("book-status").textContent = "ノートの設定やアクセス権を確認できませんでした。";
    el("book-retry").hidden = false;
    el("book-retry").onclick = () => location.reload();
  }
});
