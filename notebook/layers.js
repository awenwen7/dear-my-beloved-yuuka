// Only deltas are persisted. A pristine sheet always comes from the verified V36 DOM.
window.ltLayers = ({ S, post, create, displayNotice, viewOfPage }) => {
  const blobs = new Map(),
    urls = new Map(),
    requests = new Set();
  const fonts = [
    "Noto Serif TC",
    "Noto Serif JP",
    "Noto Sans TC",
    "Klee One",
    "Yomogi",
    "Zen Antique Soft",
    "Ma Shan Zheng",
    "Cormorant Garamond",
    "Georgia",
    "Arial",
  ];
  const box = (node) => {
    if (node.nodeType !== 3) return node.getBoundingClientRect();
    const r = document.createRange();
    r.selectNodeContents(node);
    return r.getBoundingClientRect();
  };
  const selected = () => viewOfPage()?.items.get(S.selected);
  const values = (item) => item.extra || item.view.page.changes[item.key] || {};
  const patch = (item, props) => {
    const layer = item.extra || (item.view.page.changes[item.key] ??= {});
    Object.assign(layer, props);
    apply(item);
  };
  const all = () => S.views.flatMap((v) => [...v.items.values()]);
  const name = (item) => {
    const d = values(item);
    if (item.kind === "text") return (d.text ?? item.original?.textContent ?? "メモ").slice(0, 22);
    return (
      S.doc.assets.find((a) => a.id === d.asset)?.name ||
      {
        image: "写真・素材",
        video: "動画",
        vector: "イラスト",
        background: "背景素材",
        decoration: "飾り",
        group: "フレーム",
      }[item.kind] ||
      "素材"
    );
  };
  function load(node, id) {
    node.dataset.asset = id;
    if (urls.has(id)) node.src = urls.get(id);
    else if (!requests.has(id)) {
      requests.add(id);
      post("asset", { id });
    }
  }
  function media({ id, blob }) {
    requests.delete(id);
    if (!blob) {
      displayNotice("素材を読み込めませんでした。接続を確認してください。");
      return;
    }
    if (!S.doc.assets.some((a) => a.id === id)) return;
    blobs.set(id, blob);
    if (!urls.has(id)) urls.set(id, URL.createObjectURL(blob));
    for (const n of document.querySelectorAll("[data-asset]"))
      if (n.dataset.asset === id) n.src = urls.get(id);
  }
  function clear() {
    urls.forEach((url) => URL.revokeObjectURL(url));
    urls.clear();
    blobs.clear();
    requests.clear();
  }
  function paintPaper(view) {
    const p = view.page.paper;
    if (!p || p === "original") return;
    const line = "repeating-linear-gradient(0deg,transparent 0 17px,#a58e7930 17px 18px)";
    view.node.style.setProperty(
      "background",
      p === "grid"
        ? line + "," + line.replace("0deg", "90deg") + ",#f3eee4"
        : p === "lined"
          ? "repeating-linear-gradient(#f4efe5 0 27px,#c9bba8 27px 28px)"
          : "#f4efe5",
      "important",
    );
  }
  function mount(view) {
    const { node, page } = view;
    paintPaper(view);
    // Keep structural IDs relative to the source leaf even after duplication or reordering.
    const prefix = window.v36Objects.forNode(node).find((x) => x.kind === "page").id;
    for (const entry of window.v36Objects.entries()) {
      if (entry.surface !== node || entry.node === node || entry.kind === "number") continue;
      const n = entry.node;
      if (n.parentElement?.closest(".page-num")) continue;
      if (entry.kind === "group" && (n.children.length || n.textContent.trim())) continue;
      const key = entry.id.slice(prefix.length);
      view.items.set(key, { key, view, kind: entry.kind, original: n, node: n, part: entry.part });
    }
    for (const item of view.items.values()) if (page.changes[item.key]) apply(item);
    for (const extra of page.extra) {
      const item = { view, key: extra.id, kind: extra.kind, extra };
      view.items.set(extra.id, item);
      apply(item);
    }
  }
  function createNew(item, d) {
    const { view, kind } = item;
    let n = create(
      kind === "text" || kind === "copy" ? "div" : kind === "video" ? "video" : "img",
      "lt-added",
    );
    if (kind === "copy") {
      const ref = view.items.get(d.source);
      if (ref) {
        const src = ref.original;
        const style = getComputedStyle(src, ref.part.startsWith("::") ? ref.part : null);
        const r = box(src),
          base = box(view.node);
        if (ref.kind === "vector") {
          const svg = src.ownerSVGElement.cloneNode(false),
            bounds = src.getBBox();
          const padding = parseFloat(style.strokeWidth) || 1;
          svg.setAttribute(
            "viewBox",
            [
              bounds.x - padding,
              bounds.y - padding,
              bounds.width + padding * 2,
              bounds.height + padding * 2,
            ].join(" "),
          );
          for (const defs of src.ownerSVGElement.querySelectorAll("defs"))
            svg.append(defs.cloneNode(true));
          const shape = src.cloneNode(true);
          for (const prop of [
            "fill",
            "stroke",
            "stroke-width",
            "stroke-linecap",
            "stroke-linejoin",
          ])
            shape.style.setProperty(prop, style.getPropertyValue(prop));
          shape.removeAttribute("transform");
          shape.style.transform = "none";
          svg.append(shape);
          svg.style.width = "100%";
          svg.style.height = "100%";
          n.append(svg);
          n.style.height = d.height + "%";
        } else {
          for (const key of ["background", "border", "box-shadow", "border-radius", "clip-path"])
            n.style.setProperty(key, style.getPropertyValue(key));
          n.style.height = (d.height || (100 * r.height) / base.height) + "%";
        }
      }
    }
    if (kind === "video") {
      n.controls = true;
      n.playsInline = true;
      n.preload = "metadata";
    }
    if (kind === "image") {
      n.classList.add("zoom-photo");
      n.alt = "";
      n.draggable = false;
    }
    if (d.source) {
      const origin = view.items.get(d.source);
      if (origin?.original instanceof HTMLImageElement) n.src = origin.original.src;
    }
    view.node.append(n);
    item.node = n;
    return n;
  }
  function paintLayer(item) {
    const host = item.original;
    const part = item.part;
    const css = getComputedStyle(host, part === "background" ? null : part);
    const deco = create("div", "lt-paint");
    for (const key of [
      "background",
      "border",
      "border-radius",
      "box-shadow",
      "clip-path",
      "transform",
      "opacity",
    ])
      deco.style.setProperty(key, css.getPropertyValue(key));
    if (part === "background") {
      host.style.setProperty("background", "transparent", "important");
      host.style.setProperty("box-shadow", "none", "important");
      deco.style.inset = "0";
      deco.style.transform = "none";
    } else {
      for (const key of ["top", "left", "width", "height", "right", "bottom"])
        deco.style.setProperty(key, css.getPropertyValue(key));
      host.classList.add(part === "::before" ? "lt-before" : "lt-after");
    }
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    host.style.isolation = "isolate";
    deco.style.zIndex = "-1";
    host.append(deco);
    item.node = deco;
  }
  function apply(item) {
    const d = values(item);
    const { view, kind } = item;
    if (!item.extra && Object.keys(d).every((k) => k === "locked")) return;
    if (!item.node) createNew(item, d);
    if (item.original === item.node && item.part !== "node") paintLayer(item);
    if (item.node.nodeType === 3) {
      const span = create("span", "lt-text");
      item.node.replaceWith(span);
      span.append(item.node);
      item.node = span;
    }
    let n = item.node;
    if (d.deleted) {
      n.style.setProperty("visibility", "hidden", "important");
      return;
    }
    if (item.extra) {
      n.style.left = (d.x ?? 50) + "%";
      n.style.top = (d.y ?? 50) + "%";
      n.style.width = (d.width ?? (kind === "text" ? 60 : 46)) + "%";
      n.style.transform = "translate(-50%,-50%)";
      n.style.transformOrigin = "0 0";
    }
    if (kind === "text") {
      if (d.text !== undefined && n.textContent !== d.text) n.textContent = d.text;
      if (d.font === "") n.style.removeProperty("font-family");
      if (fonts.includes(d.font))
        n.style.setProperty("font-family", '"' + d.font + '",serif', "important");
      if (d.size)
        n.style.setProperty(
          "font-size",
          (d.size * (view.node.offsetWidth || 482)) / 482 + "px",
          "important",
        );
      if (d.color) n.style.setProperty("color", d.color, "important");
      if (d.align) {
        n.style.textAlign = d.align;
        if (!item.extra) n.style.minWidth = "100%";
      }
    }
    if (d.asset && n.dataset.asset !== d.asset) load(n, d.asset);
    if (d.crop) {
      const { top = 0, right = 0, bottom = 0, left = 0 } = d.crop;
      n.style.clipPath = "inset(" + [top, right, bottom, left].map((x) => x + "%").join(" ") + ")";
    }
    if (d.opacity != null) n.style.setProperty("opacity", String(d.opacity / 100), "important");
    if (d.angle != null) n.style.rotate = d.angle + "deg";
    if (d.scale != null) n.style.scale = String(d.scale / 100);
    if (!item.extra && (d.x != null || d.y != null)) {
      // Cancel transforms of the original parent (rotated cards and tape).
      let matrix = new DOMMatrix();
      for (let a = n.parentElement; a && a !== view.node; a = a.parentElement) {
        const transform = getComputedStyle(a).transform;
        if (transform !== "none") matrix = new DOMMatrix(transform).multiply(matrix);
      }
      const move = new DOMPoint(
        ((d.x || 0) * view.node.offsetWidth) / 100,
        ((d.y || 0) * view.node.offsetHeight) / 100,
        0,
        0,
      ).matrixTransform(matrix.inverse());
      n.style.translate = move.x + "px " + move.y + "px";
    }
    if (d.z != null) {
      for (let a = n; a && a !== view.node; a = a.parentElement) {
        if (getComputedStyle(a).position === "static") a.style.position = "relative";
        a.style.setProperty("z-index", String(d.z), "important");
      }
    }
  }
  function resize() {
    for (const item of all())
      if (item.view.node.offsetWidth && (item.extra || item.view.page.changes[item.key]))
        apply(item);
  }
  function hit(x, y) {
    const list = document.elementsFromPoint(x, y);
    const top = all().find((it) => it.node === list[0] && it.extra);
    if (top) return top;
    for (const item of all().reverse()) {
      if (values(item).deleted || !item.view.node.offsetWidth) continue;
      const r = box(item.node);
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
      if (
        item.kind === "text" &&
        list.some((n) => n === item.node || n === item.node.parentElement)
      )
        return item;
    }
    const items = all().filter((i) => !values(i).deleted);
    for (const n of list) {
      const match = items.find((i) => i.node === n && i.part !== "background");
      if (match) return match;
    }
    // V36 decorative images often have pointer-events:none.
    return items.reverse().find((i) => {
      const r = box(i.node);
      return i.kind === "image" && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    });
  }
  return {
    exportPage: () => window.exportLeaf(viewOfPage(), blobs),
    fonts,
    box,
    selected,
    values,
    patch,
    name,
    load,
    media,
    clear,
    mount,
    resize,
    hit,
  };
};
