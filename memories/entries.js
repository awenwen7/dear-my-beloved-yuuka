export function start({ save, upload, image, category, signal }) {
  const el = (id) => document.getElementById(id);
  const form = el("entry"),
    fields = form.elements,
    compose = el("compose"),
    cancel = el("cancel"),
    submit = el("save"),
    status = el("status");
  let editing;
  function close() {
    form.reset();
    form.hidden = true;
    compose.hidden = false;
    editing = null;
  }
  function open(id, data = {}) {
    if (!form.hidden) return form.scrollIntoView({ block: "center" });
    editing = id;
    fields.title.value = data.title || "";
    fields.detail.value = data.detail || "";
    fields.note.value = data.note || "";
    if (el("rating")) el("rating").value = data.rating || "";
    if (el("fulfilled")) el("fulfilled").checked = !!data.done;
    el("photo-field").hidden = fields.photo.disabled = !!id;
    compose.hidden = true;
    form.hidden = false;
    fields.title.focus();
  }
  const games = new Map([
    ["sky", "Sky 星を紡ぐ子どもたち"],
    ["tomodachi-collection", "トモダチコレクション"],
    ["other", "その他"],
  ]);
  const game = category === "games" && games.get(new URLSearchParams(location.search).get("game"));
  if (game) document.querySelector(".mast h1").textContent = game;
  compose.onclick = () => open(null, { title: game || "" });
  cancel.onclick = close;
  form.onsubmit = async (event) => {
    event.preventDefault();
    const data = {
      format: "diary-1",
      title: fields.title.value.trim(),
      detail: fields.detail.value.trim(),
      note: fields.note.value.trim(),
      rating: el("rating")?.value,
      done: el("fulfilled")?.checked,
    };
    if (!data.title) {
      fields.title.focus();
      return;
    }
    const file = fields.photo.files[0];
    if (
      file &&
      (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5242880)
    ) {
      status.textContent = "5 MB 以下の JPEG・PNG・WebP を選んでください。";
      return;
    }
    submit.disabled = cancel.disabled = true;
    status.textContent = "保存中…";
    try {
      await save(editing, JSON.stringify(data), file && !editing ? await upload(file) : null);
      if (!signal.aborted) close();
    } catch {
      status.textContent = "保存できませんでした。接続を確認してください。";
    } finally {
      submit.disabled = cancel.disabled = false;
    }
  };
  return {
    render(article, row, data) {
      if (data?.format !== "diary-1") return false;
      const add = (tag, text) => {
        const node = document.createElement(tag);
        node.textContent = text;
        article.append(node);
        return node;
      };
      if (row.photo)
        image(row.photo)
          .then((img) => {
            img.alt = data.title;
            article.prepend(img);
          })
          .catch(() => add("p", "写真を読み込めませんでした。"));
      add("h3", (data.done ? "✓ " : "") + data.title);
      if (data.detail) add("small", data.detail);
      if (data.rating) add("small", data.rating);
      if (data.note) add("p", data.note);
      if (category === "wishlist") {
        const check = add("button", data.done ? "願いに戻す" : "叶った！");
        check.onclick = async () => {
          check.disabled = true;
          try {
            await save(row.id, JSON.stringify({ ...data, done: !data.done }));
          } catch {
            check.disabled = false;
            status.textContent = "更新できませんでした。";
          }
        };
      }
      add("button", "編集").onclick = () => open(row.id, data);
      return true;
    },
  };
}
