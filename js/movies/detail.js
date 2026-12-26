import { $, node, reduced } from "./shelf.js";
import { ticketFor } from "./ticket.js";
function ink(svg) {
  const dots = svg.querySelectorAll("circle"),
    delays = [0, 120, 220, 300, 360, 420, 180];
  const start = performance.now() + 520;
  let frame;
  function tick(now) {
    dots.forEach((c, i) => {
      const p = reduced()
        ? 1
        : Math.max(0, Math.min(1, (now - start - delays[i]) / 1250));
      c.setAttribute("r", 720 * (1 - (1 - p) ** 3));
    });
    if (!reduced() && now < start + 1670) frame = requestAnimationFrame(tick);
    else svg.querySelector("image").removeAttribute("mask");
  }
  tick(performance.now());
  return () => cancelAnimationFrame(frame);
}
export function detail(m, cover, edit) {
  const sheet = $("sheet"),
    box = node("div", null, "spread"),
    info = node("div"),
    tickets = node("section");
  tickets.id = "tickets";
  const close = node("button", "×", "close");
  close.ariaLabel = "閉じる";
  box.innerHTML =
    '<svg viewBox="0 0 474 900" aria-hidden="true"><defs><filter id="bleed" x="-50%" y="-50%" width="200%" height="200%"><feTurbulence type="fractalNoise" baseFrequency=".011" numOctaves="3" seed="7" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="120" xChannelSelector="R" yChannelSelector="G"/></filter><mask id="ink" maskUnits="userSpaceOnUse" x="-200" y="-200" width="874" height="1300"><g fill="white" filter="url(#bleed)"><circle cx="150" cy="330"/><circle cx="340" cy="600"/><circle cx="250" cy="120"/><circle cx="90" cy="760"/><circle cx="400" cy="250"/><circle cx="260" cy="860"/><circle cx="230" cy="470"/></g></mask></defs><image width="474" height="900" preserveAspectRatio="xMidYMid meet" mask="url(#ink)"/></svg>';
  const svg = box.firstChild;
  if (m.poster) svg.querySelector("image").setAttribute("href", m.poster);
  else svg.replaceWith(node("div", m.title, "noPoster"));
  box.prepend(info);
  sheet.replaceChildren(close, box);
  const r = cover.getBoundingClientRect();
  sheet.style.transformOrigin =
    r.left + r.width / 2 + "px " + (r.top + r.height / 2) + "px";
  const previous = document.activeElement;
  sheet.showModal();
  sheet.scrollTop = 0;
  const anim = sheet.animate(
    [
      {
        clipPath:
          "inset(" +
          [r.top, innerWidth - r.right, innerHeight - r.bottom, r.left]
            .map((v) => Math.max(0, v) + "px")
            .join(" ") +
          " round 3px)",
        transform: "rotate(-4.5deg)",
      },
      {
        clipPath: "inset(0px 0px 0px 0px round 0px)",
        transform: "rotate(0deg)",
      },
    ],
    {
      duration: reduced() ? 1 : 1050,
      easing: "cubic-bezier(.76,0,.18,1)",
      fill: "both",
    },
  );
  const stop = ink(svg);
  let closing = false,
    index = 0;
  close.onclick = async () => {
    if (closing) return;
    closing = true;
    stop();
    sheet.scrollTop = 0;
    anim.reverse();
    try {
      await anim.finished;
      sheet.close();
    } catch {}
  };
  sheet.oncancel = (e) => {
    e.preventDefault();
    close.click();
  };
  sheet.onclose = () => {
    stop();
    anim.cancel();
    sheet.replaceChildren();
    if (previous === document.body)
      $("selected").focus({ preventScroll: true });
  };
  function line(tag, text) {
    if (!text) return;
    const row = node(tag, null, "line"),
      inner = node("span", text);
    row.append(inner);
    info.append(row);
    if (!reduced())
      inner.animate(
        { transform: ["translateY(105%)", "translateY(0)"] },
        {
          duration: 900,
          delay: 620 + 75 * index++,
          easing: "cubic-bezier(.2,.8,.2,1)",
          fill: "both",
        },
      );
  }
  line(
    "small",
    [m.year, m.duration && m.duration + " MIN", m.country]
      .filter(Boolean)
      .join("　/　"),
  );
  line("h2", m.title);
  line("em", m.english);
  line("p", m.originalTitle && "原題　" + m.originalTitle);
  line("p", m.genre?.join(" · "));
  line("div", m.director && "監督　" + m.director);
  line("div", m.cast && "出演　" + m.cast);
  if (m.overview) {
    const measure = node("div");
    info.append(measure);
    let s = "";
    for (const char of m.overview) {
      measure.textContent = s + char;
      if (
        char === "\n" ||
        measure.offsetHeight >
          parseFloat(getComputedStyle(measure).lineHeight) * 1.5
      ) {
        line("div", s);
        s = char.trim();
      } else s += char;
    }
    measure.remove();
    line("div", s);
  }
  if (m.status === "watched") {
    const jump = node("button", "OUR TICKET　/　思い出の半券", "action");
    jump.onclick = () =>
      tickets.scrollIntoView({ behavior: reduced() ? "instant" : "smooth" });
    info.append(jump);
    sheet.append(tickets);
    tickets.append(node("small", "WEN & YUUKA　/　OUR MEMORIES ♡"));
    for (const [i, h] of m.history.entries()) {
      tickets.append(
        ticketFor(
          {
            ...m,
            category: ["watched"],
            watchedDate: h.watched_on.replaceAll("-", "."),
          },
          m.number - 1 + i,
          () =>
            sheet.scrollTo({
              top: 0,
              behavior: reduced() ? "instant" : "smooth",
            }),
        ),
        node("p", h.memory),
      );
    }
    for (const review of m.reviews || [])
      tickets.append(
        node(
          "p",
          [
            review.author === m.me ? "私" : "あなた",
            review.rating && review.rating + " / 5",
            review.note,
          ]
            .filter(Boolean)
            .join("　"),
        ),
      );
  }
  if (edit) {
    const watch = node(
      "button",
      m.status === "watched" ? "もう一度鑑賞する" : "鑑賞済みにする",
      "action",
    );
    watch.onclick = () => edit(m, true);
    info.append(watch);
  }
}
