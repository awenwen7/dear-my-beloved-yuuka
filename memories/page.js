import "../navigation/navigation.js?v=book1";
import "../about/about.js";
import "../shared/dialogs.js";
import { onMembership } from "../login/login.js?v=book1";

const el = (id) => document.getElementById(id);
const category = document.body.dataset.section;
const table = "/rest/v1/memories";
const picture = /^[a-f0-9-]{36}\.(jpg|png|webp)$/;
window.lucide?.createIcons();

onMembership(async (api, signal) => {
  const root = el("private");
  const blobs = new Set();
  root.replaceChildren(el("content").content.cloneNode(true));
  signal.addEventListener(
    "abort",
    () => {
      root.hidden = true;
      root.replaceChildren();
      blobs.forEach((url) => URL.revokeObjectURL(url));
    },
    { once: true },
  );
  const status = el("status"),
    list = el("entries"),
    more = el("more"),
    refresh = el("refresh");
  const pageSize = 6;
  let offset = 0,
    revision = 0;
  const active = () => signal.throwIfAborted();
  async function upload(blob) {
    const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[blob.type];
    if (!ext || blob.size > 5242880) throw new Error("photo");
    const name = crypto.randomUUID() + "." + ext;
    await api("/storage/v1/object/duo-photos/" + name, { method: "POST", body: blob });
    active();
    return name;
  }
  async function image(name) {
    if (!picture.test(name)) throw new Error("photo");
    const blob = await api("/storage/v1/object/authenticated/duo-photos/" + name, { binary: true });
    active();
    const img = new Image();
    img.src = URL.createObjectURL(blob);
    blobs.add(img.src);
    try {
      await img.decode();
      active();
      return img;
    } finally {
      URL.revokeObjectURL(img.src);
      blobs.delete(img.src);
    }
  }
  async function save(id, body, photo = null) {
    if (!body.trim() || body.length > 5000) throw new Error("length");
    const where = "?category=eq." + category + "&id=eq." + encodeURIComponent(id);
    await api(table + (id ? where : ""), {
      method: id ? "PATCH" : "POST",
      body: id ? { body } : { category, body, photo },
    });
    active();
    await load(true);
    active();
  }
  async function load(reset = false) {
    const current = ++revision;
    more.disabled = refresh.disabled = true;
    status.textContent = "読み込み中…";
    if (reset) {
      for (const item of list.children) item.dispatchEvent(new Event("release"));
      list.replaceChildren();
      offset = 0;
      more.hidden = true;
    }
    try {
      const rows = await api(
        table +
          "?select=id,body,photo,created_at&body=not.like.notebook-v1-*&category=eq." +
          category +
          "&order=created_at.desc,id.desc&limit=" +
          (pageSize + 1) +
          "&offset=" +
          offset,
      );
      if (signal.aborted || current !== revision) return;
      for (const row of rows.slice(0, pageSize)) {
        if (row.body.startsWith("notebook-v1-")) continue;
        const article = document.createElement("article");
        const time = document.createElement("time");
        time.textContent = new Date(row.created_at).toLocaleDateString("ja-JP", {
          timeZone: "Asia/Tokyo",
        });
        article.append(time);
        list.append(article);
        let data = null;
        try {
          data = JSON.parse(row.body);
        } catch {}
        if (editor.render(article, row, data)) continue;
        const p = document.createElement("p");
        p.textContent = row.body;
        article.append(p);
        if (row.photo)
          image(row.photo)
            .then((img) => {
              img.alt = "思い出の写真";
              article.append(img);
            })
            .catch(() => article.append("写真を読み込めませんでした。"));
        const edit = document.createElement("button");
        edit.textContent = "本文を編集";
        edit.onclick = () => {
          edit.hidden = true;
          const input = document.createElement("textarea"),
            cancel = document.createElement("button"),
            submit = document.createElement("button");
          input.value = row.body;
          input.maxLength = 5000;
          cancel.textContent = "キャンセル";
          submit.textContent = "保存";
          cancel.onclick = () => {
            input.remove();
            submit.remove();
            cancel.remove();
            edit.hidden = false;
          };
          submit.onclick = async () => {
            submit.disabled = cancel.disabled = true;
            try {
              await save(row.id, input.value.trim());
            } catch {
              submit.disabled = cancel.disabled = false;
              status.textContent = "本文と接続を確認してください。";
            }
          };
          article.append(input, cancel, submit);
          input.focus();
        };
        article.append(edit);
      }
      offset += Math.min(rows.length, pageSize);
      more.hidden = rows.length <= pageSize;
      status.textContent = offset ? "" : "まだ記録がありません。";
    } catch {
      if (current === revision) status.textContent = "読み込めませんでした。更新してください。";
    } finally {
      if (current === revision) more.disabled = refresh.disabled = false;
    }
  }
  let editor;
  try {
    const module =
      category === "little-things"
        ? await import("./little-things/editor.js?v=book1")
        : await import("./entries.js?v=book1");
    active();
    editor = module.start({ save, upload, image, signal, category, api });
    more.onclick = () => load();
    refresh.onclick = () => load(true);
    root.hidden = false;
    window.lucide?.createIcons();
    load();
  } catch {
    if (!signal.aborted) el("notice").textContent = "ページを再読み込みしてください。";
  }
});
