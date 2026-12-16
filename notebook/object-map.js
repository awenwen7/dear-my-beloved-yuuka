// A read-only index of the *live* V36 document. No wrappers, data attributes,
// content copies or messages to the host. IDs belong to the pinned edition.
(() => {
  function elementKind(node) {
    if (node.matches("img, image")) return "image";
    if (node.matches("video")) return "video";
    if (node.matches("text, tspan")) return "label";
    if (node.matches("path, rect, circle, ellipse, polygon, polyline, line, use")) return "vector";
    if (node.matches("svg, g")) return "group";
    if (node.matches("button")) return "button";
    if (node.matches(".page-num")) return "number";
    if (node.matches(".ff-swatches i, .ff-rings i, .ringline i")) return "decoration";
    return "group";
  }

  // Read geometry when requested, after fonts, images, zoom and animations have
  // settled. Coordinates are relative to the sheet, not the outer viewport.
  function bounds(entry) {
    const { node, surface } = entry;
    if (!node.isConnected) return null;
    const page = surface.getBoundingClientRect();
    if (!page.width || !page.height) return null;
    let target = node;
    if (node.nodeType === Node.TEXT_NODE) {
      target = document.createRange();
      target.selectNodeContents(node);
    }
    const box = target.getBoundingClientRect();
    if (!box.width && !box.height) return null;
    return {
      x: (box.left - page.left) / page.width,
      y: (box.top - page.top) / page.height,
      width: box.width / page.width,
      height: box.height / page.height,
    };
  }

  function indexBook(manual=false) {
    const cover = document.querySelector(".archive-home .reference-stage svg");
    const book = document.querySelector("main .folder-page");
    if (!cover || !book) return;

    let objects, byNode;
    function add(id, kind, node, surface, part = "node") {
      const entry = Object.freeze({ id, kind, node, surface, part });
      if (objects.has(id)) throw new Error("Duplicate V36 object ID");
      objects.set(id, entry);
      if (!byNode.has(node)) byNode.set(node, []);
      byNode.get(node).push(entry);
    }
    function visit(node, surface, id, kind = elementKind(node)) {
      add(id, kind, node, surface);
      // V36 uses both separate images and CSS artwork on otherwise
      // text-bearing elements. Treat those painted layers independently.
      if (node instanceof HTMLElement) {
        const style = getComputedStyle(node);
        if (style.backgroundImage !== "none" || style.backgroundColor !== "rgba(0, 0, 0, 0)") {
          add(id + "/background", "background", node, surface, "background");
        }
        for (const part of ["::before", "::after"]) {
          const content = getComputedStyle(node, part).content;
          if (content && content !== "none" && content !== "normal")
            add(id + "/" + part, "decoration", node, surface, part);
        }
      }
      // Only the immutable original tree determines paths. Whitespace,
      // mobile visibility and the text or image data never enter an ID.
      let ordinal = 0;
      for (const child of node.childNodes) {
        if (child.nodeType === Node.TEXT_NODE && child.textContent.trim()) {
          add(id + "/t" + ordinal++, "text", child, surface);
        } else if (
          child.nodeType === Node.ELEMENT_NODE &&
          !child.matches("br, style, script")
        ) {
          visit(child, surface, id + "/" + child.localName + ordinal++);
        }
      }
    }
    function refresh() {
      objects = new Map();
      byNode = new WeakMap();
      add("v36/home", "cover", cover, cover);
      // On phones V36 inserts transient SVG groups *around* each folder.
      // Anchor folders by their original data-unit; skip those outer wrappers.
      let other = 0;
      for (const child of cover.children) {
        const unit = child.matches(".folder-unit")
          ? child
          : child.querySelector(":scope > .folder-unit");
        if (unit) visit(unit, cover, "v36/f" + unit.dataset.unit, "folder");
        else visit(child, cover, "v36/home/art" + other++);
      }
      const spread = book.querySelector(".spread");
      if (!spread) return;
      const tabs = [...book.querySelectorAll(".tabs button, .booktabs button")];
      // The rendered tab identifies the spread even during an animated
      // transition when location.hash already points at a different page.
      const tab = tabs.find((b) => b.classList.contains("sel"));
      const match = tab?.getAttribute("onclick")?.match(/folder-(\d+)-(\d+)/);
      if (!match && !manual) return;
      const folder = "v36/f" + (match?.[1] ?? "custom");
      const base = folder + "/spread" + tabs.indexOf(tab);
      tabs.forEach((button, i) => visit(button, book, folder + "/tab" + i, "tab"));
      add(base, "spread", spread, spread);
      const clip = book.querySelector(".real-clip");
      if (clip) visit(clip, spread, base + "/clip");
      let side = 0;
      for (const leaf of spread.children) {
        if (leaf.matches(".sheet, .leaf")) {
          const page = 2 * tabs.indexOf(tab) + ++side;
          visit(leaf, leaf, folder + "/p" + page, "page");
        } else if (leaf.matches(".ff-rings, .ringline")) {
          visit(leaf, spread, base + "/rings", "binding");
        }
      }
    }
    // V36 reconstructs a spread on every turn, then reparents its date
    // annotation. Index the final tree and release references to the old one.
    let queued = false;
    function schedule() {
      if (queued) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        refresh();
      });
    }
    const observer = new MutationObserver(schedule);
    if (!manual) observer.observe(book, { childList: true, subtree: true });
    if (!manual) observer.observe(cover, { childList: true });
    refresh();
    window.v36Objects = Object.freeze({
      entries: () => objects.values(),
      get: (id) => objects.get(id),
      forNode: (node) => Array.from(byNode.get(node) || []),
      bounds: (id) => (objects.has(id) ? bounds(objects.get(id)) : null),
    });
    return refresh;
  }
  window.indexV36Book = indexBook;
})();
