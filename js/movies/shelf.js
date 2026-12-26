export const $ = (id) => document.getElementById(id),
  reduced = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
export function node(tag, text, cls) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
const smoothB = (r) =>
  Math.abs(r) >= 1
    ? Math.sign(r) * 0.5
    : (r + Math.sin(Math.PI * r) / Math.PI) / 2;
const tones = new Map();
function sleeve(el, m) {
  if (m.loadArt && !el.hidden)
    m.loadArt()
      .then(() => {
        if (el.movie === m && !m.loadArt) sleeve(el, m);
      })
      .catch(() => {
        $("sync").textContent = "画像を取得できません";
      });
  const sp = node("div", null, "face sp"),
    cv = node("div", null, "face cv");
  el.replaceChildren(sp, cv);
  const poster = m.poster?.replace("/w780/", "/w342/");
  el.style.setProperty("--tone", tones.get(poster) || "#383632");
  for (const face of [sp, cv]) {
    const custom = face === sp ? m.spine : m.cover;
    if (custom || poster) {
      const img = new Image();
      img.alt = "";
      if (el.hidden) img.loading = "lazy";
      img.draggable = false;
      if (!custom && face === sp && !tones.has(poster)) {
        img.onload = () => {
          try {
            const ctx = document.createElement("canvas").getContext("2d");
            ctx.drawImage(img, 0, 0, 1, 1);
            const rgb = Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(
              0,
              3,
            );
            const color =
              "rgb(" + rgb.map((c) => Math.round(c * 0.55)).join(",") + ")";
            tones.set(poster, color);
            el.style.setProperty("--tone", color);
          } catch {}
        };
        if (poster.startsWith("https://image.tmdb.org/"))
          img.crossOrigin = "anonymous";
      }
      img.src = custom || poster;
      img.onerror = () => img.remove();
      face.append(img);
      if (custom) {
        img.className = "custom";
        continue;
      }
    }
    face.append(node("span", m.title));
    if (face === sp) face.append(node("small", m.year));
    face.append(node("b", "VHS"));
  }
}
export function shelf(open) {
  const root = $("shelf"),
    stage = $("stage"),
    pointer = $("pointer");
  let list = [],
    target = 0,
    pos = 0,
    raf = 0,
    H,
    ws,
    d,
    gap,
    drag,
    hover,
    tx = 0,
    ty = 0,
    last = 0;
  let pool = [];
  const at = (i) => list[i];
  const clamp = (i) => Math.max(0, Math.min(i, list.length - 1));
  function resize() {
    H =
      innerWidth < 768
        ? Math.min(innerWidth * 0.6, innerHeight * 0.4)
        : Math.min(
            Math.min(
              innerHeight * 0.46,
              Math.max(225, (innerHeight - 415) / 1.33),
            ),
            innerWidth * 0.31,
          );
    ws = 0.135 * H;
    d = 0.64 * H;
    gap = 0.018 * H;

    for (const [key, val] of Object.entries({ H, ws, d }))
      root.style.setProperty("--" + key, val + "px");
    draw();
  }
  function draw() {
    stage.hidden = !list.length;
    // Center a short row as a unit. For longer rows keep the active cover in view.
    const stride = ws + gap;
    const shift =
      (list.length - 1) * stride + d + ws <= innerWidth
        ? (pos - (list.length - 1) / 2) * stride
        : 0;
    for (let i = 0; i < pool.length; i++) {
      const el = pool[i],
        r = i - pos,
        m = list[i];
      const t = Math.max(0, 1 - Math.abs(r)),
        o = t * t * (3 - 2 * t);
      const x = shift + r * (ws + gap) + (d - ws + 1.6 * gap) * smoothB(r);
      el.hidden = Math.abs(x) > innerWidth / 2 + ws * 2 + d * o;
      if (el.movie !== m || (el.deferArt && !el.hidden)) {
        el.deferArt = el.hidden && !!m.loadArt;
        sleeve(el, m);
        el.movie = m;
      }
      if (el.hidden) continue;
      if (el.lift !== (hover === i ? 1 : 0)) {
        el.lift = hover === i ? 1 : 0;
        el.style.transition =
          !reduced() && pos === target && !drag
            ? "transform .25s ease"
            : "none";
      }
      if (pos !== target || drag || o > 0) el.style.transition = "none";
      const y = -o * 0.025 * H - el.lift * 0.045 * H;
      el.style.transform =
        "translate3d(" +
        x +
        "px," +
        y +
        "px," +
        o * 0.2 * H +
        "px) rotateZ(" +
        -4.5 * o +
        "deg) rotateX(" +
        tx * o +
        "deg) rotateY(" +
        (-90 + ty) * o +
        "deg)";
      el.style.zIndex = Math.round(100 - Math.abs(r) * 4);
      el.firstChild.style.setProperty("--shade", o * 0.55);
      el.lastChild.style.setProperty("--shade", (1 - o) * 0.5);
    }
  }
  function step(now) {
    raf = 0;
    const delta = target - pos;
    pos +=
      delta * (reduced() ? 1 : 1 - Math.exp(-Math.min(48, now - last) / 100));
    last = now;
    if (Math.abs(target - pos) < 0.001) pos = target;
    draw();
    if (pos !== target) raf = requestAnimationFrame(step);
  }
  function go(i, refresh = false) {
    if (!refresh && clamp(i) === target && pos === target) return;
    target = clamp(i);
    const m = at(target),
      title = $("selected");
    title.replaceChildren();
    $("empty").hidden = !!m;
    for (const id of ["selected", "edit"]) $(id).disabled = !m;
    $("prev").disabled = target === 0;
    $("next").disabled = target >= list.length - 1;
    $("count").textContent = m
      ? String(list.indexOf(m) + 1).padStart(2, "0") +
        "　/　" +
        String(list.length).padStart(2, "0")
      : "00";
    if (m) {
      const main = m.english || m.originalTitle || m.title;
      for (const text of [
        main,
        [main !== m.title ? m.title : "", m.year].filter(Boolean).join("　·　"),
      ]) {
        const line = node("div"),
          span = node("span", text);
        line.append(span);
        title.append(line);
        if (!reduced())
          span.animate(
            { transform: ["translateY(110%)", "translateY(0)"] },
            { duration: 650, easing: "cubic-bezier(.2,.8,.2,1)" },
          );
      }
    }
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(step);
    }
  }
  function enter() {
    if (!list.length) return;
    cancelAnimationFrame(raf);
    raf = 0;
    pos = target;
    draw();
    open(at(target), pool[target].lastChild);
  }
  $("selected").onclick = enter;
  $("prev").onclick = () => go(target - 1);
  $("next").onclick = () => go(target + 1);
  window.addEventListener("keydown", (e) => {
    if (
      e.isComposing ||
      e.target.matches("input,textarea,select,[contenteditable]") ||
      document.querySelector("dialog[open]") ||
      $("menu-toggle").ariaExpanded === "true"
    )
      return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      go(target + (e.key === "ArrowLeft" ? -1 : 1));
    }
  });
  let wheel = 0;
  root.onwheel = (e) => {
    const direction = Math.sign(
      Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY,
    );
    if (clamp(target + direction) === target) return;
    e.preventDefault();
    if (
      Date.now() - wheel > 260 &&
      Math.abs(e.deltaX) + Math.abs(e.deltaY) > 5
    ) {
      wheel = Date.now();
      go(target + direction);
    }
  };
  function hit(e) {
    if (!list.length) return;
    const direct = e.target.closest(".tape");
    if (direct) return direct;
    for (const el of pool) {
      if (el.hidden) continue;
      const rect = (
        Math.abs(el.idx - pos) < 0.5 ? el.lastChild : el.firstChild
      ).getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      )
        return el;
    }
  }
  root.onpointerdown = (e) => {
    const el = hit(e);
    if (!list.length || !e.isPrimary) return;
    root.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, pos, idx: el?.idx };
  };
  root.onpointermove = (e) => {
    pointer.style.left = e.clientX + "px";
    pointer.style.top = e.clientY + "px";
    if (drag) {
      const diff = drag.x - e.clientX;
      if (Math.abs(diff) > 6 || drag.moved) {
        drag.moved = true;
        cancelAnimationFrame(raf);
        raf = 0;
        pos = clamp(drag.pos + diff / (ws * 2));
        draw();
      }
      return;
    }
    const el = hit(e),
      active = el && el.idx === target;
    pointer.classList.toggle("open", !!active);
    pointer.textContent = active ? "OPEN\n開く" : "";
    hover = active ? null : el?.idx;
    const rect = root.getBoundingClientRect();
    tx = active ? (0.5 - (e.clientY - rect.top) / rect.height) * 12 : 0;
    const face = active && el.lastChild.getBoundingClientRect();
    ty = active ? ((e.clientX - face.left) / face.width - 0.5) * 12 : 0;
    if (reduced()) tx = ty = 0;
    if (!raf) draw();
  };
  root.onpointerleave = () => {
    hover = null;
    tx = ty = 0;
    if (!raf) draw();
  };
  root.onpointercancel = () => {
    drag = null;
    go(target);
  };
  root.onpointerup = () => {
    if (!drag) return;
    const { idx, moved } = drag;
    drag = null;
    if (moved) go(Math.round(pos));
    else if (idx === target) enter();
    else if (idx != null) go(idx);
  };
  window.addEventListener("resize", resize);
  resize();
  return {
    current: () => at(target),
    set(items, id) {
      cancelAnimationFrame(raf);
      raf = 0;
      drag = null;
      hover = null;
      tx = ty = 0;
      list = [...new Map(items.map((m) => [m.id, m])).values()];
      pool = list.map((m, idx) => {
        const el = node("div", null, "tape");
        el.idx = idx;
        el.dataset.movieId = m.id;
        return el;
      });
      stage.replaceChildren(...pool);
      pos = Math.max(
        0,
        list.findIndex((m) => m.id === id),
      );
      go(pos, true);
      draw();
      stage.getAnimations().forEach((a) => a.cancel());
      if (!reduced())
        stage.animate(
          { translate: ["4vw 0", "0 0"] },
          { duration: 520, easing: "cubic-bezier(.2,.8,.2,1)" },
        );
    },
  };
}
