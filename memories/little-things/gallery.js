// Read previous collage records without mutating them. Import an independent
// copy of each layer into the current V36 sheet.
import { paint, heightFor, W, names } from "./draw.js";
async function picture(api, name) {
  if (!/^[a-f0-9-]{36}\.(webp|png|jpg)$/.test(name)) throw Error("file");
  const blob = await api("/storage/v1/object/authenticated/duo-photos/" + name, { binary: true });
  const img = new Image();
  img.src = URL.createObjectURL(blob);
  try {
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(img.src);
  }
}
async function split(doc, images) {
  const out = [];
  for (const l of doc.layers) {
    const base = {
      x: (l.x * 100) / W,
      y: (l.y * 100) / heightFor(doc),
      angle: l.angle,
      scale: l.size,
    };
    if (l.kind === "note") {
      out.push({
        ...base,
        kind: "text",
        text: l.text,
        color: l.color,
        size: 21,
        width: 80,
        align: "center",
      });
      continue;
    }
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = heightFor(doc);
    const [bounds] = paint(
      canvas,
      { ...doc, layers: [{ ...l, x: W / 2, y: canvas.height / 2, angle: 0, size: 100 }] },
      images,
      -1,
      true,
    );
    const part = document.createElement("canvas");
    part.width = Math.ceil(bounds.w + 24);
    part.height = Math.ceil(bounds.h + 24);
    part
      .getContext("2d")
      .drawImage(canvas, (part.width - W) / 2, (part.height - canvas.height) / 2);
    const blob = await new Promise((r) => part.toBlob(r, "image/png"));
    if (!blob) throw Error("render");
    out.push({
      ...base,
      width: (part.width * 100) / W,
      file: new File([blob], names[l.kind] + ".png", { type: blob.type }),
    });
    canvas.width = part.width = 0;
  }
  return out;
}
export function gallery(api, signal, canEdit, insert) {
  const album = document.getElementById("album"),
    list = document.getElementById("entries");
  document.getElementById("dismiss").onclick = () => album.close();
  const path =
    "/rest/v1/memories?select=body,photo&category=eq.little-things&body=not.like.notebook-v1-*&order=created_at.desc,id.desc&limit=6&offset=";
  async function show(offset) {
    const more = document.createElement("button");
    try {
      const rows = await api(path + offset);
      for (const row of rows) {
        signal.throwIfAborted();
        const article = document.createElement("article");
        list.append(article);
        try {
          let doc;
          try {
            doc = JSON.parse(row.body);
          } catch {}
          if (doc?.format !== "little-1") {
            article.textContent = row.body;
            if (row.photo) article.append(await picture(api, row.photo));
            continue;
          }
          const heading = document.createElement("h3"),
            canvas = document.createElement("canvas"),
            images = new Map();
          heading.textContent = doc.title || "小さな日常";
          article.append(heading, canvas);
          canvas.width = 720;
          canvas.height = (720 * heightFor(doc)) / W;
          for (const l of doc.layers)
            if (l.kind === "photo" && !images.has(l.src))
              images.set(l.src, await picture(api, l.src));
          paint(canvas, doc, images);
          if (canEdit) {
            const b = document.createElement("button");
            b.textContent = "開いているページにコピー";
            b.onclick = async () => {
              b.disabled = true;
              try {
                const layers = await split(doc, images);
                signal.throwIfAborted();
                insert(layers);
                album.close();
              } catch {
                b.textContent = "コピーできませんでした。再試行";
              } finally {
                b.disabled = false;
              }
            };
            article.append(b);
          }
        } catch {
          article.textContent = "作品を読み込めませんでした。";
        }
      }
      if (!offset && !rows.length) list.textContent = "保存された作品はまだありません。";
      if (rows.length === 6) {
        more.textContent = "もっと見る";
        list.append(more);
        more.onclick = () => {
          more.remove();
          show(offset + 6);
        };
      }
    } catch {
      more.textContent = "読み込みを再試行";
      more.onclick = () => {
        more.remove();
        show(offset);
      };
      list.append(more);
    }
  }
  document.getElementById("works").onclick = () => {
    if (!list.childNodes.length) show(0);
    album.showModal();
  };
}
