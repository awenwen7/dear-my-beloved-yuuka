// This module runs only in the opaque-origin reader. It never receives auth credentials.
window.mountNotebook = ({ port, initial, canEdit, indexBook }) => {
  const $ = (s) => document.querySelector(s);
  const create = (tag, cls) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    return n;
  };
  const id = () => crypto.randomUUID();
  const copy = structuredClone;
  const post = (type, data = {}) => port.postMessage({ type, ...data });
  const mobile = () => matchMedia("(max-width:760px)").matches;
  const root = $(".folder-page"),
    home = $(".archive-home");
  const units = Array.from(document.querySelectorAll(".folder-unit"));
  const orig = window.route;
  const original = (i) => {
    window.ltPath = "#" + i;
    try {
      orig();
    } finally {
      delete window.ltPath;
    }
  };
  const book = { version: 1, folders: [], assets: [] };
  const templates = new Map(),
    sheets = new Map();
  const blank = (base = null) => ({ id: id(), base, changes: {}, extra: [], paper: "original" });
  const tags = [".tabs", ".booktabs"];
  const newFolder = (name) => ({ id: id(), skin: 0, name, tabs: [], pages: [blank()] });
  const labels = units.map((n) => n.querySelector(".folder-group text")?.textContent || "");
  const folderLabel = (f) => f.name ?? labels[f.skin];
  // Generate the two native V36 types with the original JS, including all
  // inline pictures and the exact markup of each side of every spread.
  for (const [skin, keys] of [
    [0, [0, 1, 2]],
    [1, [3, 4, 5]],
    [2, [6, 7]],
  ]) {
    const folder = { id: String(skin), skin, tabs: [], pages: [] };
    for (const key of keys) {
      original("folder-" + skin + "-" + key);
      const date = root.querySelector(".right-collage .nc-date");
      if (date) date.closest(".sheet").append(date);
      const tab = root.querySelector(".tabs .sel,.booktabs .sel");
      const pair = [...root.querySelectorAll(".spread>.sheet,.spread>.leaf")];
      if (!tab || pair.length !== 2) throw Error("V36 structure");
      if (!templates.has(skin)) templates.set(skin, root.cloneNode(true));
      const pages = pair.map((node, i) => {
        const base = skin + ":" + key + ":" + i;
        sheets.set(base, node.cloneNode(true));
        return { ...blank(base), id: base };
      });
      folder.pages.push(...pages);
      folder.tabs.push({ id: skin + ":" + key, title: tab.textContent, target: pages[0].id });
    }
    book.folders.push(folder);
  }
  original("home");
  const reindex = indexBook(true);
  let saved = copy(initial || book);
  const state = {
    doc: copy(saved),
    folder: null,
    page: null,
    editing: false,
    saving: false,
    selected: null,
    views: [],
    history: [],
    future: [],
  };
  const S = state;
  const current = () => S.doc.folders.findIndex((f) => f === S.folder);
  const pageIndex = () => S.folder?.pages.indexOf(S.page) ?? -1;
  const path = (f, p) => "folder-" + f + "-" + p;
  function go(f, p = 0) {
    const hash = f < 0 ? "home" : path(f, p);
    if (location.hash === "#" + hash) render();
    else location.hash = hash;
  }
  const extra = create("div", "lt-folders");
  home.append(extra);
  const ui = create("div", "lt-ui");
  document.body.append(ui);
  // The original click handlers close over the original three indices.
  // After a deletion intercept only remapped covers, before those handlers.
  units.forEach((unit, i) => {
    const remap = (e) => {
      if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
      const fi = S.doc.folders.findIndex((f) => f.id === String(i));
      if (fi === i || fi < 0) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      unit.classList.add("opening");
      go(fi);
    };
    unit.addEventListener("click", remap, true);
    unit.addEventListener("keydown", remap, true);
  });
  function cover() {
    extra.replaceChildren();
    for (const [i, unit] of units.entries()) {
      const f = S.doc.folders.find((x) => x.id === String(i));
      unit.style.display = f ? "" : "none";
      if (!f) continue;
      const text = unit.querySelector(".folder-group text");
      if (text && text.textContent !== folderLabel(f)) text.textContent = folderLabel(f);
      const group = unit.querySelector(".folder-group");
      group.setAttribute("aria-label", folderLabel(f));
    }
    for (const [i, f] of S.doc.folders.entries()) {
      if (["0", "1", "2"].includes(f.id)) continue;
      const b = create("button");
      b.textContent = folderLabel(f);
      b.onclick = () => go(i);
      extra.append(b);
    }
  }
  function snapshot() {
    return { doc: copy(S.doc), folder: current(), page: pageIndex(), selected: S.selected };
  }
  function history() {
    post("history", {
      undo: !!S.history.length,
      redo: !!S.future.length,
      dirty: JSON.stringify(S.doc) !== JSON.stringify(saved),
    });
  }
  function record() {
    if (!S.editing || S.saving) return;
    S.history.push(snapshot());
    if (S.history.length > 75) S.history.shift();
    S.future.length = 0;
  }
  function travel(from, to) {
    if (!from.length || S.saving) return;
    to.push(snapshot());
    const snap = from.pop();
    S.doc = snap.doc;
    render(snap.folder, snap.page);
    select(snap.selected);
    history();
  }
  function select(key, view) {
    if (view) S.page = view.page;
    S.selected = key;
    tools.sync();
  }
  function displayNotice(message = "") {
    post("error", { message });
  }
  function viewOfPage() {
    return S.views.find((v) => v.page === S.page);
  }
  function resize() {
    const personal = root.querySelector(".personal-book");
    if (personal && mobile() && personal.clientWidth > 12)
      personal.style.setProperty("--paper-zoom", Math.min(1, (personal.clientWidth - 12) / 510));
    if (!S.folder) return;
    for (const [index, v] of S.views.entries()) {
      v.node.classList.toggle("mobile-hidden", mobile() && v.page !== S.page);
    }
    const buttons = root.querySelectorAll(".turns button,.bookfoot button");
    const count = S.folder.pages.length,
      step = mobile() ? 1 : 2,
      index = mobile() ? pageIndex() : pageIndex() & ~1;
    const num = (n) => String(n).padStart(S.folder.skin === 0 ? 2 : 1, "0");
    root.querySelector(".turns span,.bookfoot span").textContent =
      num(Math.floor(index / step) + 1) + " / " + num(Math.ceil(count / step));
    buttons.forEach((button, i) => {
      button.disabled = i === 0 ? index === 0 : index + step >= count;
      button.onclick = () => go(current(), index + (i === 0 ? -step : step));
    });
    layers.resize();
    tools?.mark();
  }
  function render(fIndex, pIndex) {
    const oldY = scrollY;
    const match = location.hash.match(/^#folder-(\d+)(?:-(\d+))?$/);
    const explicit = typeof fIndex === "number";
    const fi = explicit ? fIndex : match ? +match[1] : -1;
    const f = S.doc.folders[fi];
    S.views = [];
    S.selected = null;
    S.folder = f || null;
    S.page = null;
    cover();
    if (!f) {
      original("home");
      root.replaceChildren();
      reindex();
      tools.sync();
      return;
    }
    const index = Math.min(f.pages.length - 1, Math.max(0, (explicit ? pIndex : +match[2]) || 0));
    S.page = f.pages[index];
    const first = index & ~1;
    const skin = f.skin;
    const shell = templates.get(skin).cloneNode(true);
    root.replaceChildren(...shell.childNodes);
    root.classList.add("active");
    home.classList.remove("active");
    const header = root.querySelector(".archive-top span,.booknav span");
    if (f.name) header.textContent = f.name;
    if (skin !== 0) root.classList.add("lt-leaves");
    else root.classList.remove("lt-leaves");
    const tabs = root.querySelector(tags[skin ? 1 : 0]);
    tabs.replaceChildren();
    const tabStarts = f.tabs.map((t) => f.pages.findIndex((p) => p.id === t.target));
    const active = Math.max(...tabStarts.filter((n) => n <= index));
    f.tabs.forEach((tab, i) => {
      const b = create("button");
      b.className = tabStarts[i] === active ? "sel" : "";
      b.textContent = tab.title;
      b.setAttribute(
        "onclick",
        "location.hash='folder-" + fi + "-" + Math.max(0, tabStarts[i]) + "'",
      );
      tabs.append(b);
    });
    for (const [i, placeholder] of [
      ...root.querySelectorAll(".spread>.sheet,.spread>.leaf"),
    ].entries()) {
      const page = f.pages[first + i] || null;
      const node = page?.base
        ? sheets.get(page.base).cloneNode(true)
        : create(placeholder.localName, placeholder.className);
      if (!page?.base) node.classList.add("lt-blank");
      if (!page?.base && !skin) node.append(create("span", "page-num"));
      const number = node.querySelector(".page-num");
      if (number) number.textContent = page ? String(first + i + 1).padStart(2, "0") : "";
      placeholder.replaceWith(node);
      S.views.push({ node, page, items: new Map() });
    }
    reindex();
    resize();
    for (const view of S.views) if (view.page) layers.mount(view);
    tools.sync();
    if (explicit) scrollTo(0, oldY);
    else scrollTo(0, 0);
  }
  function redraw() {
    render(current(), pageIndex());
  }
  const context = {
    S,
    ui,
    root,
    post,
    select,
    create,
    id,
    record,
    history,
    displayNotice,
    viewOfPage,
    go,
    redraw,
    render,
    current,
    pageIndex,
    newFolder,
    folderLabel,
    blank,
    mobile,
  };
  const layers = window.ltLayers(context);
  const tools = window.ltTools({ ...context, layers });
  window.ltResize = resize;
  window.route = () => render();
  function reset(doc) {
    S.editing = false;
    S.saving = false;
    S.history = [];
    S.future = [];
    document.body.classList.remove("lt-editing", "lt-saving");
    tools.close();
    layers.clear();
    const fi = current(),
      pi = pageIndex();
    S.doc = copy(doc);
    render(fi, pi);
  }
  port.onmessage = ({ data: m }) => {
    if (m.type === "load" && !S.editing) {
      saved = copy(m.document || book);
      reset(saved);
    }
    if (m.type === "media" || m.type === "media-error") {
      layers.media(m);
      return;
    }
    if (!canEdit) return;
    if (m.type === "edit") {
      S.editing = true;
      document.body.classList.add("lt-editing");
      tools.sync();
      history();
      return;
    }
    if (!S.editing) return;
    if (m.type === "cancel") {
      reset(saved);
      return;
    }
    if (m.type === "failed") {
      S.saving = false;
      document.body.classList.remove("lt-saving");
      return;
    }
    if (m.type === "saved") {
      saved = copy(S.doc);
      reset(saved);
      return;
    }
    if (S.saving) return;
    if (m.type === "undo") travel(S.history, S.future);
    if (m.type === "redo") travel(S.future, S.history);
    if (m.type === "save") {
      if (tools.waiting()) return displayNotice("素材の準備をお待ちください。");
      S.saving = true;
      document.body.classList.add("lt-saving");
      post("save", { document: S.doc });
    }
    if (m.type === "prepared" || m.type === "convert-error" || m.type === "legacy")
      tools.receive(m);
  };
  render();
  post("ready");
};
