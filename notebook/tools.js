window.ltTools = ({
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
  layers: L,
  mobile,
}) => {
  const panel = create("div", "lt-panel"),
    bar = create("div", "lt-bar"),
    outline = create("div", "lt-outline");
  ui.append(panel, bar, outline);
  const waiting = new Map();
  let mode = "";
  const active = () => S.editing && !S.saving;
  const canChange = (item) => active() && item && !L.values(item).locked;
  const msg = displayNotice;
  function button(label, fn, to = panel, cls = "") {
    const b = create("button", cls);
    b.type = "button";
    b.textContent = label;
    b.onclick = () => {
      if (active()) fn();
    };
    to.append(b);
    return b;
  }
  function row(to = panel) {
    const n = create("div", "lt-row");
    to.append(n);
    return n;
  }
  function heading(text, to = panel) {
    const title = create("strong");
    title.textContent = text;
    to.append(title);
    return title;
  }
  function ask(label, initial, submit) {
    const area = row();
    const field = create("input");
    field.value = initial;
    field.placeholder = label;
    field.setAttribute("aria-label", label);
    area.append(field);
    button(
      label,
      () => {
        if (field.value.trim()) submit(field.value.trim());
        else field.focus();
      },
      area,
    );
    if (label === "変更") field.select();
  }
  function confirmAction(label, fn, accept = "削除") {
    const dialog = create("dialog");
    ui.append(dialog);
    heading(label + "しますか？", dialog);
    const group = row(dialog);
    button("キャンセル", () => dialog.close(), group);
    button(
      accept,
      () => {
        dialog.close();
        fn();
      },
      group,
      "lt-accent",
    );
    dialog.onclose = () => dialog.remove();
    dialog.showModal();
  }
  function update(fn, focus = S.selected) {
    record();
    fn();
    redraw();
    select(focus);
    history();
  }
  function add(data, view = viewOfPage()) {
    if (!view?.page) return msg("先にページを開いてください。");
    const item = { id: id(), x: 50, y: 50, z: 50 + view.page.extra.length, ...data };
    S.page = view.page;
    mode = "item";
    update(() => view.page.extra.push(item), item.id);
  }
  function mark() {
    const item = L.selected();
    outline.hidden = !item || !active();
    for (const v of S.views) v.node.classList.toggle("lt-current", active() && v.page === S.page);
    if (outline.hidden) return;
    const r = L.box(item.node);
    Object.assign(outline.style, {
      top: r.top - 3 + "px",
      left: r.left - 3 + "px",
      width: r.width + 6 + "px",
      height: r.height + 6 + "px",
    });
    outline.classList.toggle("lt-locked", !!L.values(item).locked);
  }
  function close() {
    mode = "";
    waiting.clear();
    sync();
  }
  function open(name) {
    mode = mode === name ? "" : name;
    panel.scrollTop = 0;
    sync();
  }
  function field(item, key, label, value, type = "text", range, host = panel) {
    const wrap = create("label"),
      output = create("output");
    wrap.append(label);
    const input = create(type === "area" ? "textarea" : type === "select" ? "select" : "input");
    if (type === "select") {
      for (const [v, t] of range) input.add(new Option(t, v));
    } else if (type !== "area") input.type = type;
    if (type === "range") {
      input.min = range[0];
      input.max = range[1];
      input.step = range[2] || 1;
      output.textContent = value;
    }
    input.dataset.control = key;
    input.value = value;
    let first = true;
    input.oninput = () => {
      if (!canChange(item)) return;
      if (first) {
        record();
        first = false;
      }
      const val = type === "range" ? +input.value : input.value;
      if (key.startsWith("crop-")) {
        const side = key.slice(5);
        const crop = { ...L.values(item).crop, [side]: val };
        if ((crop.left || 0) + (crop.right || 0) > 98 || (crop.top || 0) + (crop.bottom || 0) > 98)
          return;
        L.patch(item, { crop });
      } else L.patch(item, { [key]: val });
      mark();
      history();
      if (type === "range") output.textContent = val;
    };
    input.onchange = () => {
      first = true;
    };
    wrap.append(input);
    if (type === "range") wrap.append(output);
    host.append(wrap);
    return input;
  }
  function duplicate(item) {
    const d = structuredClone(L.values(item));
    delete d.id;
    const rect = L.box(item.node),
      sheet = item.view.node.getBoundingClientRect();
    const x = (100 * (rect.left + rect.width / 2 - sheet.left)) / sheet.width + 3;
    const y = (100 * (rect.top + rect.height / 2 - sheet.top)) / sheet.height + 3;
    const width = Math.max(3, (100 * rect.width) / sheet.width / (d.scale ? d.scale / 100 : 1));
    if (item.extra) return add({ ...d, x, y });
    if (item.kind === "text") {
      const css = getComputedStyle(item.node.nodeType === 3 ? item.node.parentElement : item.node);
      return add({
        kind: "text",
        text: item.node.textContent,
        size: (parseFloat(css.fontSize) * 482) / item.view.node.offsetWidth,
        ...d,
        x,
        y,
        width,
      });
    }
    add({
      ...d,
      x,
      y,
      width,
      source: item.key,
      height: (rect.height * 100) / sheet.height,
      kind: item.kind === "image" ? "image" : "copy",
    });
  }
  function itemPanel(item) {
    if (!item) return heading("ページ上の素材を選択してください");
    const d = L.values(item);
    const r = row();
    heading(L.name(item), r);
    button(
      d.locked ? "ロック解除" : "ロック",
      () => {
        record();
        L.patch(item, { locked: !d.locked });
        history();
        sync();
      },
      r,
    );
    if (d.locked) return;
    button("複製", () => duplicate(item), r);
    button(
      "削除",
      () =>
        update(() => {
          if (item.extra) S.page.extra = S.page.extra.filter((l) => l !== item.extra);
          else S.page.changes[item.key] = { deleted: true };
          mode = "";
        }, null),
      r,
    );
    if (item.kind === "text") {
      field(item, "text", "文字", d.text ?? item.node.textContent, "area");
      field(item, "font", "フォント", d.font || "", "select", [
        ["", "元の書体"],
        ...L.fonts.map((name) => [name, name]),
      ]);
      field(item, "size", "文字サイズ", d.size || 20, "range", [6, 140]);
      field(item, "color", "文字色", d.color || "#514039", "color");
      field(item, "align", "文字揃え", d.align || "left", "select", [
        ["left", "左"],
        ["center", "中央"],
        ["right", "右"],
      ]);
    }
    if (item.kind === "image") {
      picker(true);
      const crop = create("details"),
        summary = create("summary");
      summary.textContent = "切り抜き";
      crop.append(summary);
      panel.append(crop);
      for (const [k, label] of [
        ["top", "上"],
        ["right", "右"],
        ["bottom", "下"],
        ["left", "左"],
      ])
        field(item, "crop-" + k, label, d.crop?.[k] || 0, "range", [0, 95], crop);
    }
    if (item.extra) field(item, "width", "幅", d.width || 46, "range", [2, 160]);
    field(item, "scale", "大きさ", d.scale ?? 100, "range", [5, 400]);
    field(item, "angle", "回転", d.angle || 0, "range", [-180, 180]);
    field(item, "opacity", "透明度", d.opacity ?? 100, "range", [0, 100]);
    const order = row();
    for (const [label, dir] of [
      ["最背面", -2],
      ["背面", -1],
      ["前面", 1],
      ["最前面", 2],
    ])
      button(label, () => reorder(item, dir), order);
  }
  function z(item) {
    return (
      L.values(item).z ??
      (parseInt(
        getComputedStyle(item.node.nodeType === 3 ? item.node.parentElement : item.node).zIndex,
        10,
      ) ||
        0)
    );
  }
  function stack() {
    return [...(viewOfPage()?.items.values() || [])]
      .filter((i) => !L.values(i).deleted)
      .sort((a, b) => z(a) - z(b));
  }
  function reorder(item, dir) {
    if (!canChange(item)) return;
    const list = stack(),
      i = list.indexOf(item);
    const to =
      Math.abs(dir) === 2
        ? dir < 0
          ? 0
          : list.length - 1
        : Math.max(0, Math.min(i + dir, list.length - 1));
    if (to === i) return;
    record();
    const step = Math.sign(dir),
      target = z(list[to]);
    // Resolve ties without re-wrapping the text or decorations of unrelated layers.
    const next = list[to + step];
    const level = next && Math.abs(z(next) - target) > 1 ? target + step : target;
    const data = item.extra || (item.view.page.changes[item.key] ??= {});
    data.z = next ? level : target + step;
    if (next && level === target) {
      for (let k = to; k !== i; k -= step) {
        if (z(list[k]) !== target) break;
        const sibling = list[k];
        if (!L.values(sibling).locked)
          (sibling.extra || (sibling.view.page.changes[sibling.key] ??= {})).z = target - step;
      }
    }
    redraw();
    select(item.key);
    history();
  }
  function picker(replace = false) {
    const label = create("label", "lt-picker"),
      file = create("input");
    file.type = "file";
    file.multiple = !replace;
    file.accept = replace ? "image/*" : "image/*,video/mp4,video/quicktime,video/webm,video/x-m4v";
    label.append(replace ? "写真を変更" : "写真・動画・素材を追加", file);
    panel.append(label);
    file.onchange = () => {
      for (const f of file.files) queue(f, replace ? S.selected : null);
      file.value = "";
    };
  }
  function queue(file, target = null, props = {}) {
    if (!S.page) return;
    const request = id();
    waiting.set(request, { target, page: S.page.id, props });
    msg("素材を準備しています…");
    post("prepare", { file, request });
  }
  function receive(m) {
    if (m.type === "legacy") {
      if (!S.page) return msg("作品を貼るページを開いてください。");
      for (const data of m.layers) {
        if (data.file) {
          const { file, ...rest } = data;
          queue(file, null, rest);
        } else add(data);
      }
      return;
    }
    const request = waiting.get(m.request);
    if (!request) return;
    waiting.delete(m.request);
    if (m.type === "convert-error") {
      msg("変換できませんでした。元のファイルを確認し、もう一度選んでください。");
      return;
    }
    const { asset, blob } = m;
    record();
    S.doc.assets.push(asset);
    L.media({ id: asset.id, blob });
    const page = S.doc.folders.flatMap((f) => f.pages).find((p) => p.id === request.page);
    let key = request.target;
    if (page) {
      if (key) {
        const data = page.extra.find((l) => l.id === key) || (page.changes[key] ??= {});
        if (!data.locked) data.asset = asset.id;
      } else {
        key = id();
        page.extra.push({
          id: key,
          kind: asset.video ? "video" : "image",
          x: 50,
          y: 50,
          width: 46,
          z: 50 + page.extra.length,
          asset: asset.id,
          ...request.props,
        });
      }
    }
    if (!waiting.size) msg("");
    if (page === S.page) {
      mode = "item";
      redraw();
      select(key);
    }
    history();
  }
  function library() {
    picker();
    const group = create("div", "lt-library");
    panel.append(group);
    for (const asset of S.doc.assets) {
      const b = button(
        "",
        () => add({ asset: asset.id, kind: asset.video ? "video" : "image" }),
        group,
      );
      const thumb = create(asset.video ? "video" : "img");
      thumb.preload = "metadata";
      thumb.playsInline = true;
      L.load(thumb, asset.id);
      b.append(thumb, asset.name);
    }
  }
  function layersPanel() {
    for (const item of stack().reverse()) {
      const b = button(
        (L.values(item).locked ? "🔒 " : "") + L.name(item),
        () => {
          mode = "item";
          select(item.key);
        },
        panel,
        "lt-entry",
      );
      if (item.kind === "image") b.prepend(item.node.cloneNode(false));
    }
  }
  function folderPanel() {
    ask("フォルダを追加", "", (title) => {
      record();
      S.doc.folders.push(newFolder(title));
      render(-1);
      history();
    });
    S.doc.folders.forEach((f, i) => {
      const line = row();
      button(
        folderLabel(f),
        () => {
          mode = "";
          go(i);
        },
        line,
      );
      button(
        "名前を変更",
        () =>
          ask("変更", folderLabel(f), (title) =>
            update(() => {
              f.name = title;
            }),
          ),
        line,
      );
      if (S.doc.folders.length > 1)
        button(
          "削除",
          () =>
            confirmAction("フォルダと中のページを削除", () => {
              record();
              S.doc.folders.splice(i, 1);
              render(-1);
              history();
            }),
          line,
        );
    });
  }
  function pages() {
    const f = S.folder,
      idx = pageIndex();
    const changePage = (fn, i) => {
      const fi = current();
      record();
      fn();
      render(fi, i);
      history();
    };
    const r = row();
    button("ページを追加", () => changePage(() => f.pages.splice(idx + 1, 0, blank()), idx + 1), r);
    button(
      "複製",
      () =>
        changePage(
          () => f.pages.splice(idx + 1, 0, { ...structuredClone(S.page), id: id() }),
          idx + 1,
        ),
      r,
    );
    if (f.pages.length > 1)
      button(
        "削除",
        () =>
          confirmAction("ページを削除", () =>
            changePage(
              () => {
                const [old] = f.pages.splice(idx, 1);
                for (const tab of f.tabs)
                  if (tab.target === old.id)
                    tab.target = f.pages[Math.min(idx, f.pages.length - 1)].id;
              },
              Math.min(idx, f.pages.length - 2),
            ),
          ),
        r,
      );
    button(
      "HTML に書き出す",
      () =>
        confirmAction(
          "このページをパスワード保護のない HTML として端末に保存",
          async () => {
            try {
              const html = await L.exportPage();
              if (active()) post("download", { html });
            } catch {
              msg("書き出せませんでした。素材の読み込みを確認してください。");
            }
          },
          "書き出す",
        ),
      r,
    );
    const paper = row();
    for (const [key, label] of [
      ["original", "原紙"],
      ["blank", "無地"],
      ["grid", "方眼"],
      ["lined", "横罫"],
    ])
      button(
        label,
        () =>
          update(() => {
            S.page.paper = key;
          }),
        paper,
        key === S.page.paper ? "lt-accent" : "",
      );
    const order = row();
    const list = create("select");
    list.setAttribute("aria-label", "移動先");
    f.pages.forEach((p, i) => list.add(new Option(i + 1 + " ページ", String(i), false, i === idx)));
    order.append(list);
    button(
      "ここへ移動",
      () =>
        changePage(() => f.pages.splice(+list.value, 0, ...f.pages.splice(idx, 1)), +list.value),
      order,
    );
    button("開く", () => render(current(), +list.value), order);
    ask("タブを追加", "", (title) =>
      update(() => f.tabs.push({ id: id(), title, target: S.page.id })),
    );
    f.tabs.forEach((t) => {
      const tr = row();
      button(
        t.title,
        () =>
          render(
            current(),
            f.pages.findIndex((p) => p.id === t.target),
          ),
        tr,
      );
      button(
        "名前を変更",
        () =>
          ask("変更", t.title, (title) =>
            update(() => {
              t.title = title;
            }),
          ),
        tr,
      );
      button(
        "このページに設定",
        () =>
          update(() => {
            t.target = S.page.id;
          }),
        tr,
      );
    });
  }
  function sync() {
    bar.replaceChildren();
    panel.replaceChildren();
    ui.hidden = !S.editing;
    mark();
    if (!S.editing) return;
    if (!S.folder && mode !== "folders") mode = "";
    if (S.folder) {
      if (!mobile())
        for (const v of S.views)
          if (v.page)
            button(
              S.folder.pages.indexOf(v.page) + 1 + "頁",
              () => select(null, v),
              bar,
              S.page === v.page ? "lt-accent" : "",
            );
      button(
        "文字",
        () => {
          add({
            kind: "text",
            text: "メモ",
            size: 22,
            color: "#514039",
            align: "center",
            width: 58,
          });
          panel.querySelector("textarea")?.select();
        },
        bar,
      );
      for (const [key, label] of [
        ["library", "写真・素材"],
        ["item", "調整"],
        ["layers", "レイヤー"],
        ["pages", "ページ"],
      ])
        button(label, () => open(key), bar, key === mode ? "lt-accent" : "");
    }
    button("フォルダ", () => open("folders"), bar, mode === "folders" ? "lt-accent" : "");
    panel.hidden = !mode;
    if (mode) {
      button("閉じる", () => open(mode), panel, "lt-close");
      if (mode === "item") itemPanel(L.selected());
      if (mode === "library") library();
      if (mode === "layers") layersPanel();
      if (mode === "pages") pages();
      if (mode === "folders") folderPanel();
    }
  }
  const pointers = new Map();
  let gesture;
  const point = (e) => ({ x: e.clientX, y: e.clientY });
  const midpoint = () => {
    const [a, b = a] = pointers.values();
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      length: Math.hypot(b.y - a.y, b.x - a.x),
      angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
    };
  };
  function start(item) {
    const d = L.values(item);
    gesture = {
      item,
      at: midpoint(),
      base: { x: d.x || 0, y: d.y || 0, scale: d.scale ?? 100, angle: d.angle || 0 },
      recorded: false,
    };
  }
  root.addEventListener(
    "pointerdown",
    (e) => {
      if (!active() || e.button !== 0 || !e.target.closest(".sheet,.leaf")) return;
      let item = pointers.size ? gesture?.item : L.hit(e.clientX, e.clientY);
      const v = S.views.find((v) => v.node.contains(e.target));
      if (!v?.page) return;
      if (!item) {
        select(null, v);
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      if (!pointers.size) {
        mode = "item";
        select(item.key, item.view);
      }
      if (!canChange(item) || pointers.size >= 2) return;
      pointers.set(e.pointerId, point(e));
      root.setPointerCapture(e.pointerId);
      start(item);
    },
    true,
  );
  root.addEventListener("pointermove", (e) => {
    if (!active() || !gesture || !pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, point(e));
    const { at, item, base } = gesture,
      now = midpoint(),
      r = item.view.node.getBoundingClientRect();
    if (!canChange(item) || !r.width) return;
    if (!gesture.recorded) {
      if (Math.hypot(now.x - at.x, now.y - at.y) < 2 && !at.length) return;
      record();
      gesture.recorded = true;
    }
    const changes = {
      x: base.x + (100 * (now.x - at.x)) / r.width,
      y: base.y + (100 * (now.y - at.y)) / r.height,
    };
    if (at.length && pointers.size === 2) {
      changes.scale = Math.max(5, Math.min(400, (base.scale * now.length) / at.length));
      changes.angle = ((base.angle + now.angle - at.angle + 540) % 360) - 180;
    }
    L.patch(item, changes);
    mark();
  });
  function end(e) {
    if (!pointers.delete(e.pointerId) || !gesture) return;
    if (pointers.size) start(gesture.item);
    else {
      gesture = null;
      history();
      sync();
    }
  }
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    root.addEventListener(event, end);
  root.addEventListener(
    "click",
    (e) => {
      if (S.editing && e.target.closest(".sheet,.leaf")) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  addEventListener("scroll", mark, { passive: true });
  document.fonts.ready.then(mark);
  return { sync, mark, close, receive, waiting: () => waiting.size > 0 };
};
