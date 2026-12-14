export function createJournal(request, getSession) {
  const el = (id) => document.getElementById(id);
  const journal = el("journal"),
    pageSize = 10;
  let section, editing, offset;
  const sections = new Map(
    [...document.querySelectorAll(".memory-card")].map((a) => [a.dataset.collection, a]),
  );
  const photos = new Set();
  function resetEditor() {
    editing = null;
    el("entry").reset();
    el("entry").hidden = true;
    el("photo-field").hidden = false;
    el("compose").disabled = el("save").disabled = el("cancel").disabled = false;
  }
  function releaseSection() {
    section?.abort();
    section = null;
    for (const url of photos) URL.revokeObjectURL(url);
    photos.clear();
    el("entries").replaceChildren();
    el("journal-status").textContent = "";
    el("more").hidden = true;
    resetEditor();
  }
  function openSection(category) {
    const session = getSession();
    if (!session) return;
    releaseSection();
    const card = sections.get(category);
    el("journal-title").textContent = card.querySelector(".memory-japanese").textContent;
    el("journal-category").textContent = card
      .querySelector(".memory-name")
      .textContent.toUpperCase();
    if (!journal.open) journal.showModal();
    journal.scrollTop = 0;
    section = Object.assign(new AbortController(), { category, token: session.token });
    offset = 0;
    loadEntries();
  }
  journal.addEventListener("close", releaseSection);
  async function loadEntries() {
    const ctx = section;
    el("more").hidden = true;
    el("journal-status").textContent = "読み込み中…";
    try {
      const rows = await request(
        "/rest/v1/memories?select=id,body,photo,created_at&category=eq." +
          ctx.category +
          "&order=created_at.desc,id.desc&limit=" +
          (pageSize + 1) +
          "&offset=" +
          offset,
        ctx,
      );
      if (ctx.signal.aborted) return;
      for (const row of rows.slice(0, pageSize)) renderEntry(row, ctx);
      offset += Math.min(pageSize, rows.length);
      el("more").hidden = rows.length <= pageSize;
      el("journal-status").textContent = offset ? "" : "まだ記録がありません。";
    } catch {
      if (!ctx.signal.aborted)
        el("journal-status").textContent = "読み込めませんでした。更新してください。";
    }
  }
  function renderEntry(row, ctx) {
    const article = document.createElement("article");
    const stamp = document.createElement("time"),
      story = document.createElement("p"),
      edit = document.createElement("button");
    stamp.textContent = new Date(row.created_at).toLocaleDateString("ja-JP", {
      timeZone: "Asia/Tokyo",
    });
    story.textContent = row.body;
    edit.textContent = "本文を編集";
    edit.onclick = () => {
      if (el("entry").hidden) editor(row);
    };
    article.append(stamp, story);
    if (/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(row.photo)) {
      const img = document.createElement("img");
      img.alt = "思い出の写真";
      article.append(img);
      request("/storage/v1/object/authenticated/duo-photos/" + row.photo, {
        token: ctx.token,
        signal: ctx.signal,
        binary: true,
      })
        .then((blob) => {
          if (ctx.signal.aborted) return;
          img.src = URL.createObjectURL(blob);
          photos.add(img.src);
        })
        .catch(() => {
          img.alt = "写真を表示できませんでした";
        });
    }
    article.append(edit);
    el("entries").append(article);
  }
  function editor(row) {
    editing = row?.id;
    el("story").value = row?.body || "";
    el("photo-field").hidden = !!editing;
    el("entry").hidden = false;
    el("compose").disabled = true;
    el("journal-status").textContent = "";
    journal.scrollTop = 0;
    el("story").focus();
  }
  el("compose").onclick = () => editor();
  el("cancel").onclick = resetEditor;
  el("more").onclick = loadEntries;
  el("refresh").onclick = () => {
    if (el("entry").hidden) openSection(section.category);
    else el("journal-status").textContent = "先に保存するか、キャンセルしてください。";
  };
  el("entry").addEventListener("submit", async (e) => {
    e.preventDefault();
    const ctx = section,
      story = el("story").value.trim(),
      file = el("photo").files[0];
    if (!ctx || el("save").disabled) return;
    const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[file?.type];
    if (!story) {
      el("journal-status").textContent = "本文を入力してください。";
      return;
    }
    if (file && (!ext || file.size > 5242880)) {
      el("journal-status").textContent = "5 MB 以下の JPEG・PNG・WebP を選んでください。";
      return;
    }
    el("save").disabled = el("cancel").disabled = true;
    el("journal-status").textContent = "保存中…";
    const { token, signal, category } = ctx;
    try {
      let photo = null;
      if (file && !editing) {
        photo = crypto.randomUUID() + "." + ext;
        await request("/storage/v1/object/duo-photos/" + photo, {
          token,
          signal,
          method: "POST",
          body: file,
        });
      }
      const path = "/rest/v1/memories" + (editing ? "?id=eq." + encodeURIComponent(editing) : "");
      await request(path, {
        token,
        signal,
        method: editing ? "PATCH" : "POST",
        body: editing ? { body: story } : { body: story, category, photo },
      });
      if (!signal.aborted) openSection(category);
    } catch {
      if (!signal.aborted) {
        el("journal-status").textContent = "保存を確認できませんでした。接続を確認してください。";
        el("save").disabled = el("cancel").disabled = false;
      }
    }
  });

  return {
    openSection,
    releaseSection,
    hasCategory: (key) => sections.has(key),
    refreshToken(token) {
      if (section) section.token = token;
    },
  };
}
