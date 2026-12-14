import { W, H, names, paint, hit } from "./draw.js?v=book1";
import { notebook } from "./notebook.js";
const clamp = (n, max) => Math.max(0, Math.min(n, max));
const valid = (data) =>
  data?.format === "little-1" &&
  typeof data.title === "string" &&
  (!data.stock || [data.stock.paper, data.stock.ink].every((c) => /^#[a-f0-9]{6}$/i.test(c))) &&
  Array.isArray(data.layers) &&
  data.layers.length <= 16 &&
  data.layers.every(
    (l) =>
      l &&
      Object.hasOwn(names, l.kind) &&
      [l.x, l.y, l.size, l.angle].every(Number.isFinite) &&
      l.x >= 0 &&
      l.x <= W &&
      l.y >= 0 &&
      l.y <= H &&
      l.size >= 12 &&
      l.size <= 220 &&
      Math.abs(l.angle) <= 180 &&
      (l.kind !== "photo" || /^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(l.src)) &&
      (l.kind !== "note" ||
        (typeof l.text === "string" && l.text.length <= 220 && /^#[a-f0-9]{6}$/i.test(l.color))),
  );
function create(kind, x = W / 2, y = H / 2, size = 100, angle = 0) {
  const item = { kind, x, y, size, angle };
  if (kind === "note") Object.assign(item, { text: "", color: "#60463d" });
  return item;
}
function fresh() {
  return {
    format: "little-1",
    title: "",
    paper: 0,
    layers: [
      create("stamp", 1015, 192, 85, 8),
      create("flower", 175, 1290, 105, 16),
      create("tape", 270, 150, 98, -12),
    ],
  };
}
async function compress(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElement("canvas"),
      factor = Math.min(1, 1440 / Math.max(img.width, img.height));
    c.width = Math.max(1, Math.round(img.width * factor));
    c.height = Math.max(1, Math.round(img.height * factor));
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise((resolve) => c.toBlob(resolve, "image/webp", 0.9));
    if (!blob || blob.size > 5242880) throw new Error("size");
    const preview = new Image();
    const src = URL.createObjectURL(blob);
    try {
      preview.src = src;
      await preview.decode();
      return { blob, preview };
    } finally {
      URL.revokeObjectURL(src);
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}
export function start({ save, upload, image, signal, api }) {
  const el = (id) => document.getElementById(id);
  const studio = el("studio"),
    canvas = el("sheet"),
    message = el("feedback"),
    note = el("note"),
    title = el("page-name");
  let doc = fresh(),
    selected = -1,
    id = null,
    bounds = [],
    drag = null,
    baseline = JSON.stringify(doc),
    busy = false;
  const images = new Map(),
    pending = new Map(),
    history = [],
    future = [];
  const layer = () => doc.layers[selected];
  const serialize = () => JSON.stringify(doc);
  const changed = () => baseline !== serialize();
  const discard = () => !changed() || confirm("保存していない変更を破棄しますか？");
  const draw = () => {
    bounds = paint(canvas, doc, images, selected);
  };
  const say = (s) => (message.textContent = s);
  window.addEventListener(
    "beforeunload",
    (event) => {
      if (changed()) {
        event.preventDefault();
        event.returnValue = true;
      }
    },
    { signal },
  );
  signal.addEventListener("abort", () => {
    images.clear();
    pending.clear();
    history.length = future.length = 0;
    canvas.width = 0;
  });
  document.fonts.ready.then(() => {
    if (!signal.aborted) draw();
  });
  function controls() {
    const item = layer();
    title.value = doc.title;
    el("layers").replaceChildren(new Option("選択なし", "-1"));
    doc.layers.forEach((l, i) =>
      el("layers").add(
        new Option(
          i + 1 + " · " + names[l.kind] + (l.text ? "　" + l.text.slice(0, 10) : ""),
          String(i),
        ),
        1,
      ),
    );
    el("layers").value = String(selected);
    el("writing").hidden = el("inks").hidden = item?.kind !== "note";
    if (note.value !== (item?.text || "")) note.value = item?.text || "";
    for (const b of studio.querySelectorAll("[data-ink]")) {
      b.style.backgroundColor = b.dataset.ink;
      b.setAttribute("aria-pressed", String(item?.color === b.dataset.ink));
    }
    el("scale").value = item?.size ?? 100;
    el("angle").value = item?.angle ?? 0;
    el("scale").disabled = el("angle").disabled = el("remove").disabled = !item;
    el("zoom").textContent = item ? item.size + "%" : "–";
    el("degrees").textContent = item ? item.angle + "°" : "–";
    el("front").disabled = !item || selected === doc.layers.length - 1;
    el("back").disabled = selected < 1;
    el("undo").disabled = !history.length;
    el("redo").disabled = !future.length;
    draw();
  }
  function snapshot() {
    return { json: serialize(), selected };
  }
  function collect() {
    const used = new Set(doc.layers.map((l) => l.src));
    for (const state of [...history, ...future])
      for (const item of JSON.parse(state.json).layers) used.add(item.src);
    for (const key of images.keys())
      if (!used.has(key)) {
        images.delete(key);
        pending.delete(key);
      }
  }
  function record(state = snapshot()) {
    history.push(state);
    if (history.length > 35) history.shift();
    future.length = 0;
    collect();
    say("");
  }
  function travel(from, to) {
    if (!from.length) return;
    to.push(snapshot());
    const prev = from.pop();
    doc = JSON.parse(prev.json);
    selected = prev.selected;
    say("");
    controls();
  }
  el("undo").onclick = () => travel(history, future);
  el("redo").onclick = () => travel(future, history);
  function reset(data, rowId, loaded = new Map()) {
    images.clear();
    pending.clear();
    loaded.forEach((v, k) => images.set(k, v));
    doc = structuredClone(data);
    id = rowId;
    baseline = serialize();
    history.length = future.length = 0;
    selected = -1;
    drag = null;
    controls();
    say("");
    show("write-page");
  }
  let stationery;
  function newSheet() {
    const paper = fresh();
    if (stationery) paper.stock = { ...stationery };
    return paper;
  }
  const show = notebook(api, signal, (stock) => {
    stationery = stock;
    // A page already in progress always retains the paper on which it was started.
    if (!id && !changed() && !history.length) {
      doc.stock = { ...stock };
      baseline = serialize();
      controls();
    }
  });
  el("new-page").onclick = () => {
    if (discard()) reset(newSheet(), null);
  };
  function add(kind, src, file) {
    if (doc.layers.length >= 16) return say("素材は16個までです。");
    record();
    const shift = ((doc.layers.length - 3) % 6) * 42;
    const item = create(kind, W / 2 + shift, H / 2 + shift);
    if (kind === "note" && doc.stock) item.color = doc.stock.ink;
    if (src) {
      item.src = src;
      images.set(src, file.preview);
      pending.set(src, { blob: file.blob });
    }
    doc.layers.push(item);
    selected = doc.layers.length - 1;
    controls();
  }
  el("add-note").onclick = () => {
    add("note");
    if (layer()?.kind === "note") {
      note.focus();
      note.scrollIntoView({ block: "center" });
    }
  };
  el("add-sticker").onclick = (event) => {
    const stamps = el("stamps");
    stamps.hidden = !stamps.hidden;
    event.currentTarget.setAttribute("aria-expanded", String(!stamps.hidden));
  };
  studio
    .querySelectorAll("[data-kind]")
    .forEach((btn) => (btn.onclick = () => add(btn.dataset.kind)));
  studio.querySelectorAll("[data-ink]").forEach(
    (btn) =>
      (btn.onclick = () => {
        record();
        layer().color = btn.dataset.ink;
        controls();
      }),
  );
  el("paper").onclick = () => {
    record();
    doc.paper = (doc.paper + 1) % 4;
    controls();
  };
  function freeze(value) {
    busy = value;
    studio.inert = value;
    studio.setAttribute("aria-busy", String(value));
  }
  async function photos(files) {
    if (busy || !files.length) return;
    if (doc.layers.length + files.length > 16) return say("写真と素材は合計16個までです。");
    freeze(true);
    say("写真を準備中…");
    try {
      for (const file of files) {
        const { blob, preview } = await compress(file);
        signal.throwIfAborted();
        const key = crypto.randomUUID() + ".webp";
        add("photo", key, { blob, preview });
      }
    } catch {
      say("写真を開けませんでした。JPEG・PNG などの画像を選んでください。");
    } finally {
      freeze(false);
    }
  }
  el("add-photo").onchange = (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    photos(files);
  };
  canvas.ondragover = (e) => e.preventDefault();
  canvas.ondrop = (e) => {
    e.preventDefault();
    photos([...e.dataTransfer.files]);
  };
  el("layers").onchange = (e) => {
    selected = Number(e.target.value);
    controls();
  };
  function order(delta) {
    record();
    const item = doc.layers.splice(selected, 1)[0];
    selected += delta;
    doc.layers.splice(selected, 0, item);
    controls();
  }
  el("front").onclick = () => order(1);
  el("back").onclick = () => order(-1);
  el("remove").onclick = () => {
    record();
    doc.layers.splice(selected, 1);
    selected = Math.min(selected, doc.layers.length - 1);
    controls();
  };
  for (const input of [note, title, el("angle"), el("scale")]) {
    let before;
    input.onfocus = () => {
      before = snapshot();
    };
    input.onpointerdown = () => {
      before = snapshot();
    };
    input.oninput = () => {
      if (before) {
        record(before);
        before = null;
      }
      if (input === title) doc.title = title.value;
      else if (input === note) layer().text = note.value;
      else layer()[input.id === "scale" ? "size" : "angle"] = +input.value;
      say("");
      draw();
      el("zoom").textContent = el("scale").value + "%";
      el("degrees").textContent = el("angle").value + "°";
      el("undo").disabled = !history.length;
      el("redo").disabled = true;
    };
    input.onchange = () => {
      before = null;
      controls();
    };
  }
  const point = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height };
  };
  canvas.onpointerdown = (e) => {
    if (drag || e.button !== 0) return;
    const p = point(e);
    if (!bounds[selected] || !hit(bounds[selected], p))
      selected = bounds.findLastIndex((box) => hit(box, p));
    controls();
    if (!layer()) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { pointer: e.pointerId, dx: p.x - layer().x, dy: p.y - layer().y, before: snapshot() };
  };
  canvas.onpointermove = (e) => {
    if (drag?.pointer !== e.pointerId || !layer()) return;
    const p = point(e);
    layer().x = clamp(Math.round(p.x - drag.dx), W);
    layer().y = clamp(Math.round(p.y - drag.dy), H);
    draw();
  };
  canvas.onlostpointercapture = (e) => {
    if (drag?.pointer !== e.pointerId) return;
    if (drag.before.json !== serialize()) record(drag.before);
    drag = null;
    controls();
  };
  canvas.onkeydown = (e) => {
    if (!layer() || !e.key.startsWith("Arrow")) return;
    e.preventDefault();
    record();
    const l = layer(),
      step = e.shiftKey ? 30 : 5;
    l.x = clamp(l.x + step * ((e.key === "ArrowRight") - (e.key === "ArrowLeft")), W);
    l.y = clamp(l.y + step * ((e.key === "ArrowDown") - (e.key === "ArrowUp")), H);
    controls();
  };
  function ready() {
    if (doc.layers.some((l) => l.kind === "note" && !l.text.trim())) {
      say("空のメモに文字を入れるか、削除してください。");
      return false;
    }
    if (!doc.layers.length) {
      say("写真やメモを追加してください。");
      return false;
    }
    if (serialize().length > 5000) {
      say("メモを少し短くしてください。");
      return false;
    }
    return true;
  }
  el("save-page").onclick = async () => {
    if (!ready() || busy) return;
    freeze(true);
    say("ふたりのノートに保存中…");
    try {
      const data = structuredClone(doc);
      for (const l of data.layers) {
        const asset = pending.get(l.src);
        if (asset) {
          asset.name ??= await upload(asset.blob);
          l.src = asset.name;
        }
      }
      await save(id, JSON.stringify(data));
      signal.throwIfAborted();
      reset(newSheet(), null);
      say("保存しました。下の記録から編集できます。");
      show("read-album");
    } catch {
      say("保存できませんでした。接続を確認して再度お試しください。");
    } finally {
      freeze(false);
    }
  };
  el("export").onclick = () => {
    if (!ready()) return;
    const out = document.createElement("canvas");
    out.width = W;
    out.height = H;
    paint(out, doc, images);
    const safe = document.createElement("span");
    safe.textContent = doc.title || "小さな日常";
    const page =
      '<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>' +
      safe.innerHTML +
      "</title><style>body{background:#f3ede4;margin:0;text-align:center;color:#694a43;padding:18px}h1{font:22px Georgia,serif;overflow-wrap:anywhere}img{width:min(100%,760px);box-shadow:0 8px 32px #5e3c2722}</style><main><h1>" +
      safe.innerHTML +
      '</h1><img alt="小さな日常" src="' +
      out.toDataURL("image/png") +
      '"></main></html>';
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([page], { type: "text/html;charset=utf-8" }));
    link.download = "little-things-" + new Date().toISOString().slice(0, 10) + ".html";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    say("HTML を書き出しました。サイトに残すには「ふたりに保存」を押してください。");
  };
  controls();
  return {
    render(article, row, data) {
      if (!valid(data)) return false;
      const heading = document.createElement("h3"),
        view = document.createElement("canvas"),
        edit = document.createElement("button");
      heading.textContent = data.title || "小さな日常";
      view.width = 720;
      view.height = 900;
      view.setAttribute("aria-label", heading.textContent);
      edit.textContent = "読み込み中…";
      edit.disabled = true;
      article.append(heading, view, edit);
      async function fetchImages() {
        const loaded = new Map();
        for (const l of data.layers) {
          if (!article.isConnected) throw new Error("detached");
          if (l.kind === "photo" && !loaded.has(l.src)) loaded.set(l.src, await image(l.src));
        }
        signal.throwIfAborted();
        return loaded;
      }
      edit.onclick = async () => {
        if (busy || !discard()) return;
        freeze(true);
        edit.disabled = true;
        edit.textContent = "読み込み中…";
        try {
          reset(data, row.id, await fetchImages());
        } catch {
          say("写真を読み込めませんでした。");
        } finally {
          freeze(false);
          edit.disabled = false;
          edit.textContent = "このページを編集";
        }
      };
      async function preview() {
        try {
          paint(view, data, await fetchImages());
          edit.textContent = "このページを編集";
          edit.disabled = false;
        } catch {
          edit.textContent = "写真を読み込めませんでした。更新してください。";
        }
      }
      if (typeof IntersectionObserver === "undefined") preview();
      else {
        function stop() {
          observer.disconnect();
          signal.removeEventListener("abort", stop);
        }
        const observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              stop();
              preview();
            }
          },
          { rootMargin: "350px" },
        );
        observer.observe(view);
        signal.addEventListener("abort", stop, { once: true });
        article.addEventListener("release", stop, { once: true });
      }
      return true;
    },
  };
}
