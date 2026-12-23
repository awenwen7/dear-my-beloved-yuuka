const icons = () => {
  lucide.createIcons();
  document
    .querySelectorAll("#box svg[data-lucide]")
    .forEach((icon) => icon.removeAttribute("data-lucide"));
};
const h = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const defaults = () => ({
  color: "#fffaf0",
  mode: "cover",
  x: 0,
  y: 0,
  zoom: 100,
  angle: 0,
  opacity: 100,
  size: 100,
  density: 100,
  cropW: 100,
  cropH: 100,
  cropX: 50,
  cropY: 50,
});
const font = () => ({
  family: "serif",
  size: 17,
  color: "#443b31",
  line: 2,
  spacing: 1,
  align: "left",
  padding: 8,
});
const jst = (d, time = false) =>
  new Date(d)
    .toLocaleString("sv-SE", { timeZone: "Asia/Tokyo" })
    .slice(0, time ? 16 : 10);
const wait = (n) => new Promise((r) => setTimeout(r, n));
const trim =
  '<svg class="trim" viewBox="0 0 500 316" preserveAspectRatio="none" fill="none" stroke="currentColor"><path d="M16 0L250 180L484 0 M25 0L250 176L475 0" stroke-width=".85"/></svg>';
const sprig =
  '<svg class="trim" viewBox="0 0 500 316" fill="currentColor"><g transform="translate(25 292) rotate(-33)"><path d="M0 0Q40 -12 91 0" stroke="currentColor" fill="none"/>' +
  [18, 32, 46, 60, 74]
    .map(
      (x, i) =>
        '<path transform="translate(' +
        x +
        " -4) scale(" +
        (1 - i * 0.1) +
        ')" d="M0 0Q-12 -9 -6 -21Q4 -14 0 0 M6 0Q10 13 23 14Q19 4 6 0"/>',
    )
    .join("") +
  '</g><path d="M445 260l2 10 7 2-7 2-2 10-2-10-7-2 7-2z M463 249l1 6 5 1-5 1-1 6-1-6-5-1 5-1z"/></svg>';
export function mount(data, store, signal) {
  const box = document.querySelector("#box"),
    $ = (s) => box.querySelector(s),
    stage = $("#stage"),
    ticks = $("#ticks"),
    dialog = $("dialog"),
    slot = store.slot;
  const cache = new Map(),
    nodes = new Map(),
    reduce = matchMedia("(prefers-reduced-motion:reduce)");
  function load(key) {
    if (!cache.has(key)) {
      const original = key.replace(/\.thumb$/, "");
      const p = (
        originals.includes(original)
          ? fetch(new URL("materials/v1/" + original, import.meta.url)).then(
              (r) => {
                if (!r.ok) throw Error();
                return r.blob();
              },
            )
          : store.get(key)
      )
        .then((create) => createImageBitmap(create))
        .catch((e) => {
          cache.delete(key);
          throw e;
        });
      cache.set(key, p);
      if (cache.size > 22) cache.delete(cache.keys().next().value);
    }
    return cache.get(key);
  }
  function paint(container, b) {
    container.style.setProperty("--paper", b.color);
    if (!b.key) return;
    const els = [
      ...container.querySelectorAll(
        ":scope > .texture,:scope > .fold > .texture,:scope > .flap > .texture",
      ),
    ];
    load(b.key)
      .then((source) => {
        // Crop only the disposable render source. Keep the original immutable.
        let img = source;
        if (b.cropW < 100 || b.cropH < 100) {
          img = document.createElement("canvas");
          img.width = Math.max(1, Math.round((source.width * b.cropW) / 100));
          img.height = Math.max(1, Math.round((source.height * b.cropH) / 100));
          img
            .getContext("2d")
            .drawImage(
              source,
              -Math.round(((source.width - img.width) * b.cropX) / 100),
              -Math.round(((source.height - img.height) * b.cropY) / 100),
            );
        }
        if (!container.isConnected) return;
        const w = +container.dataset.w || container.offsetWidth,
          ht = +container.dataset.h || container.offsetHeight;
        if (!w || !ht) return;
        const c = document.createElement("canvas");
        c.width = 1000;
        c.height = Math.round((1000 * ht) / w);
        const ctx = c.getContext("2d"),
          W = c.width,
          H = c.height;
        ctx.globalAlpha = b.opacity / 100;
        ctx.translate(W * (0.5 + b.x / 100), H * (0.5 + b.y / 100));
        ctx.rotate((b.angle * Math.PI) / 180);
        const scale =
          ((b.mode === "tile"
            ? ((W / 4 / img.width) * b.size) / 100
            : Math[b.mode === "cover" ? "max" : "min"](
                W / img.width,
                H / img.height,
              )) *
            b.zoom) /
          100;
        const a = img.width * scale,
          d = img.height * scale;
        let tile;
        if (b.mode === "tile") {
          const t = document.createElement("canvas");
          t.width = Math.min(2048, Math.ceil((a * 100) / b.density));
          t.height = Math.min(2048, Math.ceil((d * 100) / b.density));
          t.getContext("2d").drawImage(
            img,
            0,
            0,
            (t.width * b.density) / 100,
            (t.height * b.density) / 100,
          );
          const p = ctx.createPattern(t, "repeat");
          p.setTransform(
            new DOMMatrix().scale(
              (a * 100) / b.density / t.width,
              (d * 100) / b.density / t.height,
            ),
          );
          ctx.fillStyle = p;
          tile = (offset) => {
            ctx.save();
            ctx.resetTransform();
            ctx.clearRect(0, 0, W, H);
            ctx.translate(
              W * (0.5 + b.x / 100),
              H * (0.5 + b.y / 100) - offset,
            );
            ctx.rotate((b.angle * Math.PI) / 180);
            // The pattern origin follows the document, the painted area stays viewport-sized.
            const inv = ctx.getTransform().inverse();
            const center = inv.transformPoint(new DOMPoint(W / 2, H / 2));
            const radius = Math.hypot(W, H) / 2 + 1;
            ctx.fillRect(
              center.x - radius,
              center.y - radius,
              2 * radius,
              2 * radius,
            );
            ctx.restore();
          };
          tile(0);
        } else ctx.drawImage(img, -a / 2, -d / 2, a, d);
        const ink = container.querySelector(":scope > .ink");
        if (ink) {
          els[0].replaceChildren(c);
          const flap = container.querySelector(".leaf");
          const underside = c.cloneNode();
          if (flap) flap.append(underside);
          const sync = () => {
            if (tile) tile((ink.scrollTop * H) / (+container.dataset.h || ht));
            if (flap) {
              const face = underside.getContext("2d");
              face.clearRect(0, 0, W, H);
              face.drawImage(c, 0, 0);
            }
          };
          sync();
          if (tile) ink.addEventListener("scroll", sync, { passive: true });
          return;
        }
        els.forEach((el) => {
          const line = el.querySelector(".trim");
          const copy = c.cloneNode();
          copy.getContext("2d").drawImage(c, 0, 0);
          el.replaceChildren(copy);
          if (line) el.append(line);
        });
      })
      .catch(() => {
        container.title = "画像を読み込めませんでした";
      });
  }
  function envelope(m) {
    const el = document.createElement("div");
    el.className = "mail";
    el.tabIndex = 0;
    el.role = "button";
    el.ariaLabel = m.title;
    el.innerHTML =
      '<div class="env"><div class="texture"></div><div class="sheet"><div class="texture"></div></div><div class="fold"><div class="texture"></div></div><div class="fold bottom"><div class="texture">' +
      "</div>" +
      sprig +
      '</div><div class="flap"><div class="texture">' +
      trim +
      '</div></div><div class="wax"><i data-lucide="' +
      h(m.seal || "heart") +
      '"></i></div></div>';
    el.style.setProperty("--wax", m.wax);
    paint(el.firstChild, { ...defaults(), ...m.env });
    return el;
  }
  function paper(el, m) {
    const f = { ...font(), ...m.font };
    el.innerHTML = '<div class="texture"></div><div class="ink"></div>';
    const ink = el.lastChild;
    Object.assign(ink.style, {
      fontFamily: f.family,
      fontSize: f.size + "px",
      lineHeight: f.line,
      letterSpacing: f.spacing + "px",
      padding: f.padding + "%",
      textAlign: f.align,
      color: f.color,
    });
    ink.textContent =
      m.day.replaceAll("-", ".") +
      "\n\n" +
      m.title +
      "\n\n" +
      m.recipient +
      "へ\n\n" +
      m.body +
      "\n\n" +
      m.sender +
      " より";
    paint(el, { ...defaults(), ...m.paper });
  }
  let list = [],
    pos = Math.floor(data.letters.filter((m) => !m.deleted_at).length / 2),
    target = 0,
    frame,
    drag,
    reading = false,
    animations = [],
    current = -1;
  function rebuild(id) {
    list = data.letters
      .filter((m) => !m.deleted_at)
      .sort(
        (a, b) =>
          a.day.localeCompare(b.day) ||
          String(a.created_at || "").localeCompare(String(b.created_at || "")),
      );
    nodes.clear();
    stage.replaceChildren();
    ticks.replaceChildren();
    current = -1;
    pos = Math.min(pos, Math.max(0, list.length - 1));
    target = Math.max(
      0,
      list.findIndex((m) => m.id === id),
    );
    $("#ruler").hidden = !list.length;
    if (!list.length)
      stage.innerHTML =
        '<p style="text-align:center;margin-top:18vh">＋ から最初の手紙を書きましょう</p>';
    draw();
    move(target);
  }
  const clamp = (x) => Math.max(0, Math.min(list.length - 1, x)),
    pitch = () => Math.min(innerWidth * 0.32, 170);
  function draw() {
    const n = Math.round(pos),
      m = list[n];
    if (n !== current) {
      current = n;
      $("#title").textContent = m?.title || "";
      $("#by").textContent = m ? m.sender + "  →  " + m.recipient : "";
      $("output").textContent = m ? m.day.replaceAll("-", " . ") : "";
      $("#prev").disabled = !n;
      $("#next").disabled = n >= list.length - 1;
      ticks.replaceChildren();
      for (
        let i = Math.max(0, n - 6);
        i <= Math.min(n + 6, list.length - 1);
        i++
      ) {
        const t = document.createElement("div");
        t.className = "tick";
        t.dataset.i = i;
        t.innerHTML =
          "<span><em>" + h(list[i].day.replaceAll("-", ".")) + "</em></span>";
        ticks.append(t);
      }
    }
    for (const [i, el] of nodes)
      if (Math.abs(i - n) > 2) {
        el.remove();
        nodes.delete(i);
      }
    let added = false;
    for (
      let i = Math.max(0, n - 2);
      i <= Math.min(n + 2, list.length - 1);
      i++
    ) {
      let el = nodes.get(i);
      if (!el) {
        el = envelope(list[i]);
        el.dataset.i = i;
        nodes.set(i, el);
        stage.append(el);
        added = true;
      }
      const d = i - pos,
        a = Math.min(1, Math.abs(d));
      el.classList.toggle("selected", n === i);
      el.style.transform =
        "translateX(calc(var(--gap) * " +
        d +
        ")) translateY(" +
        a * 4 +
        "%) rotateZ(" +
        Math.sign(d) * a * 6 +
        "deg) rotateY(" +
        -Math.sign(d) * a * 9 +
        "deg) scale(" +
        (1 - a * 0.12) +
        ")";
    }
    for (const t of ticks.children) {
      t.style.width = pitch() + "px";
      t.style.transform = "translateX(" + (t.dataset.i - pos) * pitch() + "px)";
    }
    if (added) icons();
  }
  function move(x) {
    cancelAnimationFrame(frame);
    target = clamp(Math.round(x));
    function step() {
      pos += 0.17 * (target - pos);
      if (reduce.matches || Math.abs(target - pos) < 0.002) pos = target;
      else frame = requestAnimationFrame(step);
      draw();
    }
    step();
  }
  $("#prev").onclick = () => move(target - 1);
  $("#next").onclick = () => move(target + 1);
  for (const area of [stage, $("#ruler")]) {
    area.onpointerdown = (e) => {
      if (reading || drag) return;
      cancelAnimationFrame(frame);
      area.setPointerCapture(e.pointerId);
      drag = {
        id: e.pointerId,
        start: e.clientX,
        x: e.clientX,
        time: e.timeStamp,
        v: 0,
        idx: e.target.closest(".mail")?.dataset.i,
      };
    };
    area.onpointermove = (e) => {
      if (drag?.id !== e.pointerId) return;
      const dx =
        (drag.x - e.clientX) /
        (area === stage
          ? parseFloat(getComputedStyle(nodes.get(current) || stage).width)
          : pitch());
      drag.v = dx / Math.max(8, e.timeStamp - drag.time);
      drag.time = e.timeStamp;
      drag.x = e.clientX;
      pos = clamp(pos + dx);
      draw();
    };
    area.onpointerup = area.onpointercancel = (e) => {
      if (drag?.id !== e.pointerId) return;
      const d = drag;
      drag = null;
      if (Math.abs(e.clientX - d.start) < 5 && e.type === "pointerup") {
        if (area === stage && +d.idx === current) return open();
        move(
          area === stage
            ? +(d.idx ?? current)
            : pos + (e.clientX - innerWidth / 2) / pitch(),
        );
      } else move(pos + (e.timeStamp - d.time < 90 ? d.v * 140 : 0));
    };
    let last = 0,
      sum = 0;
    area.onwheel = (e) => {
      if (reading || drag) return;
      e.preventDefault();
      sum += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (e.timeStamp - last > 180 && Math.abs(sum) > 14) {
        move(target + Math.sign(sum));
        last = e.timeStamp;
        sum = 0;
      }
    };
  }
  let pendingOpen = 0;
  async function open() {
    if (reading || !list[current]) return;
    move(current);
    cancelAnimationFrame(frame);
    pos = current;
    draw();
    const request = ++pendingOpen,
      chosen = list[current];
    if (chosen.paper?.key) {
      try {
        await load(chosen.paper.key);
      } catch {
        if (request === pendingOpen && !signal.aborted)
          await ask("便箋を読み込めませんでした。もう一度お試しください。");
        return;
      }
      if (
        signal.aborted ||
        request !== pendingOpen ||
        dialog.open ||
        drag ||
        list[current] !== chosen ||
        target !== current
      )
        return;
    }
    reading = true;
    box.classList.add("read");
    $("#back").hidden = false;
    for (const e of box.querySelectorAll("footer,#ruler,.mail:not(.selected)"))
      e.inert = true;
    const el = nodes.get(current),
      env = el.firstChild,
      s = env.querySelector(".sheet"),
      flap = env.querySelector(".flap");

    const w = s.offsetWidth,
      H = s.offsetHeight,
      W = Math.min(700, innerWidth * 0.92),
      height = innerHeight - Math.max(125, innerHeight * 0.22);
    const down = innerHeight * 0.23,
      up = -H * 1.14,
      center =
        innerHeight * 0.535 -
        env.getBoundingClientRect().top -
        env.offsetHeight / 2;
    s.dataset.w = W;
    s.dataset.h = height;
    paper(s, list[current]);
    const leaf = document.createElement("div");
    leaf.className = "leaf";
    s.append(leaf);
    function run(node, frames) {
      const a = node.animate(
        frames.map(([offset, styles]) => ({
          offset,
          ...styles,
          easing: "cubic-bezier(.42,0,.18,1)",
        })),
        { duration: reduce.matches ? 1 : 2100, fill: "both" },
      );
      animations.push(a);
    }
    run(env, [
      [0, { transform: "none" }],
      [0.25, { transform: "translateY(" + down + "px)" }],
      [1, { transform: "translateY(" + down + "px)" }],
    ]);
    run(env.lastChild, [
      [0.13, { opacity: 1, transform: "none" }],
      [0.29, { opacity: 0, transform: "translateY(-16px) scale(.76)" }],
      [1, { opacity: 0 }],
    ]);
    run(flap, [
      [0.24, { transform: "rotateX(0deg)", zIndex: 2 }],
      [0.37, { transform: "rotateX(90deg)", zIndex: 2 }],
      [0.371, { transform: "rotateX(91deg)", zIndex: 0 }],
      [0.49, { transform: "rotateX(180deg)", zIndex: 0 }],
      [1, { transform: "rotateX(180deg)", zIndex: 0 }],
    ]);
    for (const f of env.querySelectorAll(".fold")) f.style.zIndex = 2;
    env.lastChild.style.zIndex = 3;
    const start = {
      width: w + "px",
      height: H + "px",
      left: "50%",
      top: "50%",
      transform: "translate(-50%,-50%)",
      zIndex: 1,
    };
    const out = {
      ...start,
      transform: "translate(-50%,calc(-50% + " + up + "px))",
    };
    run(s, [
      [0, start],
      [0.46, start],
      [0.71, out],
      [0.712, { ...out, zIndex: 4 }],
      [
        1,
        {
          ...start,
          width: W + "px",
          height: height + "px",
          transform: "translate(-50%,calc(-50% + " + (center - down) + "px))",
          zIndex: 4,
        },
      ],
    ]);
    run(leaf, [
      [0, { transform: "rotateX(180deg)", opacity: 0 }],
      [0.69, { transform: "rotateX(180deg)", opacity: 0 }],
      [0.75, { transform: "rotateX(172deg)", opacity: 1 }],
      [0.86, { transform: "rotateX(90deg)", opacity: 1 }],
      [0.985, { transform: "rotateX(0deg)", opacity: 0 }],
      [1, { opacity: 0 }],
    ]);
    run(s, [
      [0, { clipPath: "inset(-6% -6% -6%)" }],
      [0.71, { clipPath: "inset(-6% -6% -6%)" }],
      [0.82, { clipPath: "inset(-6% -6% 50%)" }],
      [0.86, { clipPath: "inset(-6% -6% 50%)" }],
      [0.985, { clipPath: "inset(-6% -6% -6%)" }],
      [1, { clipPath: "none" }],
    ]);
    run(s.querySelector(".ink"), [
      [0, { opacity: 0 }],
      [0.8, { opacity: 0 }],
      [1, { opacity: 1 }],
    ]);
  }
  async function close() {
    pendingOpen++;
    if (!reading) return;
    if (reading === "closing") return;
    reading = "closing";
    animations.forEach((a) => a.reverse());
    await Promise.allSettled(animations.map((a) => a.finished));
    animations.forEach((a) => a.cancel());
    animations = [];
    nodes.get(current).querySelector(".sheet").replaceChildren();
    box.classList.remove("read");
    $("#back").hidden = true;
    for (const e of box.querySelectorAll("[inert]")) e.inert = false;
    reading = false;
  }
  $("#back").onclick = close;
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        dialog.open ||
        drag ||
        $(".letter-prompt") ||
        document.querySelector("#account[open],#login[open],#side-menu.active")
      )
        return;
      if (e.key === "Escape") close();
      if (reading) return;
      if (e.key === "ArrowLeft") move(target - 1);
      if (e.key === "ArrowRight") move(target + 1);
      if (e.key === "Enter" && e.target.closest(".mail")) open();
    },
    { signal },
  );
  window.addEventListener(
    "resize",
    () => {
      if (reading) close();
      else draw();
    },
    { signal },
  );
  // Keep destructive confirmation separate from the edit drawer.
  function ask(message, accept = "OK", initial = null) {
    if (signal.aborted) return Promise.resolve(null);
    const popup = document.createElement("dialog");
    popup.className = "letter-prompt";
    popup.setAttribute("aria-label", message);
    popup.innerHTML =
      "<p></p>" +
      (initial === null ? "" : '<input aria-label="名前">') +
      '<div class="actions">' +
      (accept === "OK" ? "" : '<button id="decline">キャンセル</button>') +
      '<button id="accept"></button></div>';
    popup.querySelector("p").textContent = message;
    const input = popup.querySelector("input");
    if (input) input.value = initial;
    const ok = popup.querySelector("#accept");
    ok.textContent = accept;
    ok.onclick = () => popup.close("yes");
    const cancel = popup.querySelector("#decline");
    if (cancel) cancel.onclick = () => popup.close();
    box.append(popup);
    return new Promise((resolve) => {
      const abort = () => popup.close();
      signal.addEventListener("abort", abort, { once: true });
      popup.onclose = () => {
        signal.removeEventListener("abort", abort);
        popup.remove();
        resolve(
          popup.returnValue === "yes"
            ? input
              ? input.value.trim()
              : true
            : null,
        );
      };
      popup.showModal();
      if (input) input.select();
    });
  }
  let busy = false;
  function panel(title, body) {
    dialog.innerHTML =
      '<div class="bar"><h2>' +
      h(title) +
      '</h2><button aria-label="閉じる" id="exit"><i data-lucide="x"></i></button></div>' +
      body;
    if (!dialog.open) dialog.showModal();
    $("#exit").onclick = hide;
    icons();
  }
  async function hide() {
    if (busy) return;
    dialog.classList.add("away");
    await wait(reduce.matches ? 0 : 250);
    dialog.close();
    dialog.classList.remove("away");
    dialog.replaceChildren();
  }
  dialog.oncancel = (e) => {
    e.preventDefault();
    hide();
  };
  dialog.onclick = (e) => {
    if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left)
      hide();
  };
  async function persist(kind, rows, action = "save") {
    if (busy) return false;
    busy = true;
    try {
      const map = new Map(rows.map((r) => [r.id, r])),
        next = { ...data };
      next[kind] = data[kind]
        .filter((r) => !map.has(r.id))
        .concat(action === "purge" ? [] : rows);
      await store.save(next, kind, rows, action);
      signal.throwIfAborted();
      data = next;
      return true;
    } catch {
      if (!signal.aborted)
        await ask(
          "保存を確認できませんでした。接続、空き容量、他の端末での変更をご確認ください。",
        );
      return false;
    } finally {
      busy = false;
    }
  }
  function manage(bin) {
    const rows = (
      bin
        ? data.letters
            .filter((m) => m.deleted_at)
            .sort((a, b) => b.deleted_at.localeCompare(a.deleted_at))
        : list
    ).filter((m) => m.owner === slot);
    panel(
      bin ? "ゴミ箱" : "編集",
      "<p>" +
        (slot === 1 ? "Wen" : "Yuuka") +
        " ・ " +
        rows.length +
        " 通</p>" +
        rows
          .map(
            (m, i) =>
              '<div class="row"><input type="checkbox" aria-label="' +
              h(m.title) +
              '" value="' +
              i +
              '"><button data-row="' +
              i +
              '">' +
              h(m.title) +
              "<br><small>" +
              h(m.day) +
              (m.updated_at
                ? "　更新 " + jst(m.updated_at, true) + " JST"
                : "") +
              (bin ? "　削除 " + jst(m.deleted_at, true) + " JST" : "") +
              "</small></button></div>",
          )
          .join("") +
        '<div class="actions"><button id="change" disabled>' +
        (bin ? "復元" : "ゴミ箱に移動") +
        "</button>" +
        (bin ? '<button id="purge" disabled>完全に削除</button>' : "") +
        "</div>",
    );
    const selected = () =>
      [...dialog.querySelectorAll(":checked")].map((e) => rows[e.value]);
    dialog
      .querySelectorAll("input")
      .forEach(
        (e) =>
          (e.onchange = () =>
            dialog
              .querySelectorAll(".actions button")
              .forEach((b) => (b.disabled = !selected().length))),
      );
    dialog.querySelectorAll("[data-row]").forEach(
      (e) =>
        (e.onclick = () => {
          const m = rows[e.dataset.row];
          if (!bin) return compose(structuredClone(m));
          panel(
            "ゴミ箱",
            '<div class="sheet archived"></div><button id="return">戻る</button>',
          );
          paper($(".archived"), m);
          $("#return").onclick = () => manage(true);
        }),
    );
    async function update(purge) {
      const items = selected();
      if (
        !items.length ||
        (purge &&
          !(await ask(
            "この手紙を完全に削除しますか？\n削除した手紙は元に戻すことができません。",
            "完全に削除",
          )))
      )
        return;
      const rows = items.map((m) => ({
        ...m,
        deleted_at: bin ? null : new Date().toISOString(),
      }));
      if (!(await persist("letters", rows, purge ? "purge" : "save"))) return;
      await hide();
      if (!bin) {
        for (const [i, el] of nodes)
          if (items.includes(list[i])) {
            el.style.scale = ".8";
            el.style.opacity = 0;
          }
        await wait(reduce.matches ? 0 : 450);
      }
      const remain = list.filter((m) => !items.includes(m));
      rebuild(
        bin && !purge
          ? items[0].id
          : remain[Math.min(current, remain.length - 1)]?.id,
      );
    }
    $("#change").onclick = () => update(false);
    if (bin) $("#purge").onclick = () => update(true);
  }
  const originals = [
    "blue-starlight",
    "blue-polka-dot",
    "white-grid",
    "mint-stars",
    "silver-sparkle",
    "pixel-hearts",
    "blue-grid",
  ].map((k) => k + ".webp");
  const presets = [
    "星空の光",
    "水色ドット",
    "白い方眼",
    "星のかけら",
    "銀色のきらめき",
    "小さなハート",
    "水色チェック",
  ];
  const field = (label, key, value, type = "text", attrs = "") =>
    "<label>" +
    label +
    "<input " +
    attrs +
    ' type="' +
    type +
    '" name="' +
    key +
    '" value="' +
    h(value) +
    '"></label>';
  const select = (label, key, value, opts) =>
    "<label>" +
    label +
    '<select name="' +
    key +
    '">' +
    Object.entries(opts)
      .map(
        ([k, v]) =>
          '<option value="' +
          k +
          '" ' +
          (k === value ? "selected" : "") +
          ">" +
          v +
          "</option>",
      )
      .join("") +
    "</select></label>";
  function compose(m) {
    m.font = { ...font(), ...m.font };
    m.env = { ...defaults(), ...m.env };
    m.paper = { ...defaults(), ...m.paper };
    const f = m.font;
    panel(
      m.created_at || list.some((l) => l.id === m.id) ? "編集" : "手紙を書く",
      "<form>" +
        field("件名", "title", m.title, "text", "required") +
        '<div class="pair">' +
        field("差出人", "sender", m.sender, "text", "readonly") +
        field("宛先", "recipient", m.recipient, "text", "required") +
        "</div>" +
        field("日付", "day", m.day, "date", "required") +
        '<label>本文<textarea name="body" rows="6" required>' +
        h(m.body) +
        '</textarea></label><h3>デザイン素材</h3><div class="pair"><button type="button" id="env">封筒</button><button type="button" id="paper">便箋</button></div><div id="design"></div><details><summary>封蝋・文字設定</summary><div class="pair">' +
        select("封蝋", "seal", m.seal, {
          heart: "ハート",
          star: "星",
          flower: "花",
          circle: "丸",
        }) +
        field("色", "wax", m.wax, "color") +
        select("書体", "family", f.family, {
          serif: "明朝体",
          "sans-serif": "ゴシック体",
          monospace: "等幅",
        }) +
        select("揃え", "align", f.align, {
          left: "左",
          center: "中央",
          right: "右",
        }) +
        field("文字色", "color", f.color, "color") +
        [
          ["文字サイズ", "size", 12, 36],
          ["行間", "line", 1, 3],
          ["字間", "spacing", 0, 8],
          ["余白", "padding", 2, 20],
        ]
          .map(([l, k, a, b]) =>
            field(
              l,
              k,
              f[k],
              "range",
              'min="' + a + '" max="' + b + '" step="0.1"',
            ),
          )
          .join("") +
        '</div></details><div class="actions"><button type="button" id="cancel">キャンセル</button><button id="save">保存</button></div></form>',
    );
    const form = $("dialog form");
    let part = "env";
    function preview() {
      const area = $("#sample");
      if (!area) return;
      area.replaceChildren();
      if (part === "env") area.append(envelope(m));
      else {
        area.innerHTML = '<div class="sheet"></div>';
        const paperSample = area.firstChild;
        const ratio =
          Math.min(700, innerWidth * 0.92) /
          (innerHeight - Math.max(125, innerHeight * 0.22));
        const w = Math.min(
          area.clientWidth * 0.92,
          area.clientHeight * 0.92 * ratio,
        );
        Object.assign(paperSample.style, {
          width: w + "px",
          height: w / ratio + "px",
          left: "50%",
          top: "50%",
          transform: "translate(-50%,-50%)",
        });
        paper(paperSample, m);
      }
      icons();
    }
    function designs(p) {
      part = p;
      const b = (m[p] = { ...defaults(), ...m[p] });
      $("#env").classList.toggle("active", p === "env");
      $("#paper").classList.toggle("active", p === "paper");
      $("#design").innerHTML =
        '<div id="sample" aria-label="プレビュー"></div><details open><summary>マイデザイン</summary><input type="search" placeholder="素材を検索"><div id="library"></div><label>アップロード<input type="file" accept="image/png,image/jpeg,image/webp"></label></details><details><summary>背景を調整</summary><div id="adjust" class="pair">' +
        field("下地", "color", b.color, "color") +
        field("HEX", "hex", b.color) +
        select("表示", "mode", b.mode, {
          cover: "塗りつぶし",
          contain: "全体を表示",
          tile: "繰り返し",
        }) +
        [
          ["切り抜き幅 (%)", "cropW", 5, 100],
          ["切り抜き高さ (%)", "cropH", 5, 100],
          ["切り抜き位置・横", "cropX", 0, 100],
          ["切り抜き位置・縦", "cropY", 0, 100],
          ["拡大", "zoom", 20, 400],
          ["回転", "angle", -180, 180],
          ["透明度調整（不透明度）", "opacity", 0, 100],
          ["柄のサイズ", "size", 10, 300],
          ["密度", "density", 10, 100],
          ["横位置", "x", -100, 100],
          ["縦位置", "y", -100, 100],
        ]
          .map(([l, k, a, z]) =>
            field(l, k, b[k], "range", 'min="' + a + '" max="' + z + '"'),
          )
          .join("") +
        '<button type="button" id="solid">単色にする</button><button type="button" id="reset">初期化</button><button type="button" id="keep">デザインを保存</button></div></details>';
      const search = $("#design input[type=search]");
      const presetsBox = document.createElement("div");
      presetsBox.className = "presets";
      search.after(presetsBox);
      presetsBox.setAttribute("aria-label", "標準デザイン");
      originals.forEach((key, i) => {
        const button = document.createElement("button");
        button.type = "button";
        button.title = presets[i];
        button.disabled = true;
        const image = new Image();
        image.alt = presets[i];
        image.loading = "lazy";
        image.onload = () => {
          button.disabled = false;
          button.hidden = false;
        };
        image.onerror = () => {
          image.remove();
          button.textContent = presets[i] + "（未登録）";
        };
        image.src = new URL("materials/v1/" + key, import.meta.url);
        button.append(image);
        presetsBox.append(button);
        button.onclick = () => {
          m[p] = { ...defaults(), key, version: 1 };
          designs(p);
        };
      });
      function library() {
        const lib = $("#library");
        lib.replaceChildren();
        for (const b of presetsBox.children)
          b.style.display = b.title.includes(search.value) ? "" : "none";
        for (const a of data.assets
          .filter(
            (a) =>
              !a.hidden &&
              a.name.toLowerCase().includes(search.value.toLowerCase()),
          )
          .sort((a, b) => Number(b.star) - Number(a.star))) {
          const row = document.createElement("div");
          row.className = "asset";
          row.innerHTML =
            '<button type="button"><span></span>' +
            h(a.name) +
            '</button><button type="button" aria-label="お気に入り">' +
            (a.star ? "★" : "☆") +
            "</button>" +
            (a.owner === slot
              ? '<button type="button" aria-label="名前を変更"><i data-lucide="pencil"></i></button><button type="button" aria-label="削除"><i data-lucide="trash-2"></i></button>'
              : "");
          lib.append(row);
          const [use, star, rename, del] = row.children;
          use.firstChild.style.backgroundColor = a.design.color;
          if (a.design.key) {
            const watcher = new IntersectionObserver(([entry]) => {
              if (!entry.isIntersecting) return;
              watcher.disconnect();
              load(a.design.key + ".thumb")
                .then((img) => {
                  const c = document.createElement("canvas");
                  c.width = img.width;
                  c.height = img.height;
                  c.getContext("2d").drawImage(img, 0, 0);
                  use.firstChild.append(c);
                })
                .catch(() => {});
            });
            watcher.observe(use);
          }
          use.onclick = () => {
            m[p] = structuredClone(a.design);
            designs(p);
          };
          const change = async (patch) => {
            if (await persist("assets", [{ ...a, ...patch }])) library();
          };
          star.disabled = !!store.remote && a.owner !== slot;
          star.onclick = () => change({ star: !a.star });
          if (rename)
            rename.onclick = async () => {
              const name = await ask("素材名", "保存", a.name);
              if (name) change({ name });
            };
          if (del)
            del.onclick = async () => {
              if (await ask("素材一覧から削除しますか？", "削除"))
                change({ hidden: true });
            };
        }
        icons();
      }
      search.oninput = library;
      library();
      async function keep(name) {
        if (
          name &&
          (await persist("assets", [
            {
              name,
              id: crypto.randomUUID(),
              owner: slot,
              design: structuredClone(b),
              star: false,
            },
          ]))
        )
          library();
      }
      $("#keep").onclick = async () =>
        keep(await ask("デザイン名", "保存", ""));
      $("#solid").onclick = () => {
        m[p] = { ...defaults(), color: b.color };
        designs(p);
      };
      $("#reset").onclick = () => {
        m[p] = {
          ...defaults(),
          color: p === "env" ? "#a8c6d7" : defaults().color,
        };
        designs(p);
      };
      $("#design input[type=file]").onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const controls = [
          ...form.querySelectorAll("button,input,select,textarea"),
        ].filter((el) => !el.disabled);
        controls.forEach((el) => (el.disabled = true));
        const exit = $("#exit");
        exit.disabled = true;
        const cancel = (e) => e.preventDefault();
        const previousCancel = dialog.oncancel;
        dialog.oncancel = cancel;
        const previousClick = dialog.onclick;
        dialog.onclick = null;
        try {
          if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
            throw Error();
          const img = await createImageBitmap(file);
          const key =
            Array.from(
              new Uint8Array(
                await crypto.subtle.digest("SHA-256", await file.arrayBuffer()),
              ),
              (x) => x.toString(16).padStart(2, "0"),
            ).join("") + ".webp";
          async function convert(max) {
            const c = document.createElement("canvas"),
              r = Math.min(1, max / Math.max(img.width, img.height));
            c.width = Math.max(1, Math.round(img.width * r));
            c.height = Math.max(1, Math.round(img.height * r));
            c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
            const blob = await new Promise((ok) =>
              c.toBlob(ok, "image/webp", 0.9),
            );
            if (blob?.type !== "image/webp") throw Error();
            return blob;
          }
          if (!data.assets.some((a) => a.design.key === key)) {
            await store.put(
              key,
              file.type === "image/webp" &&
                Math.max(img.width, img.height) <= 2560
                ? file
                : await convert(2560),
            );
            await store.put(key + ".thumb", await convert(144));
          }
          img.close();
          b.key = key;
          if (!data.assets.some((a) => !a.hidden && a.design.key === key))
            await keep(file.name);
          preview();
        } catch {
          await ask("画像を保存できませんでした。");
        } finally {
          controls.forEach((el) => (el.disabled = false));
          exit.disabled = false;
          dialog.oncancel = previousCancel;
          dialog.onclick = previousClick;
        }
      };
      const sample = $("#sample");
      sample.onpointerdown = (e) => {
        sample.setPointerCapture(e.pointerId);
        const { x, y } = b;
        const rect = sample.firstChild.getBoundingClientRect();
        sample.onpointermove = (t) => {
          b.x = Math.max(
            -100,
            Math.min(100, x + (100 * (t.clientX - e.clientX)) / rect.width),
          );
          b.y = Math.max(
            -100,
            Math.min(100, y + (100 * (t.clientY - e.clientY)) / rect.height),
          );
          for (const k of ["x", "y"])
            $("#adjust [name=" + k + "]").value = b[k];
          preview();
        };
      };
      sample.onlostpointercapture = () => (sample.onpointermove = null);
      preview();
    }
    $("#env").onclick = () => designs("env");
    $("#paper").onclick = () => designs("paper");
    designs(part);
    form.oninput = (e) => {
      const el = e.target,
        k = el.name;
      if (!k) return;
      const v = el.type === "range" ? +el.value : el.value;
      if (el.closest("#adjust")) {
        if (k === "hex") {
          if (!/^#[a-f0-9]{6}$/i.test(v)) return;
          m[part].color = v;
          $("#adjust [name=color]").value = v;
        } else {
          m[part][k] = v;
          if (k === "color") $("#adjust [name=hex]").value = v;
        }
      } else if (Object.hasOwn(f, k)) f[k] = v;
      else m[k] = v;
      preview();
    };
    $("#cancel").onclick = hide;
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (!m.title?.trim() || !m.body?.trim()) return;
      m.env.version ??= 1;
      m.paper.version ??= 1;
      m.created_at ??= new Date().toISOString();
      if (await persist("letters", [m])) {
        await hide();
        rebuild(m.id);
      }
    };
  }
  async function launch(fn) {
    if (reading === "closing" || drag || dialog.open) return;
    await close();
    if (!dialog.open) fn();
  }
  $("#add").onclick = () =>
    launch(() =>
      compose({
        id: crypto.randomUUID(),
        owner: slot,
        sender: slot === 1 ? "Wen" : "Yuuka",
        recipient: slot === 1 ? "Yuuka" : "Wen",
        day: jst(Date.now()),
        env: { color: "#a8c6d7" },
        wax: "#913d43",
      }),
    );
  $("#edit").onclick = () => launch(() => manage(false));
  $("#trash").onclick = () => launch(() => manage(true));
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(frame);
    dialog.close();
    box.remove();
    cache.clear();
  });
  rebuild(data.letters[Math.floor(data.letters.length / 2)]?.id);
  move(target);
  icons();
  return {
    ready: () => !busy && !dialog.open && !drag && !reading && pos === target,
    replace(fresh) {
      const id = list[current]?.id;
      data = fresh;
      rebuild(id);
    },
  };
}
