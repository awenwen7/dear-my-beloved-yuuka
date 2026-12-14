import { openBook } from "./open-book.js";
export function notebook(api, signal, onPaper) {
  const el = (id) => document.getElementById(id);
  const frame = el("original"),
    full = el("full-book"),
    book = el("notebook");
  const tabs = el("book-tabs"),
    album = el("album"),
    editor = el("studio");
  const restoreScroll = () => document.body.classList.remove("reading");
  signal.addEventListener("abort", restoreScroll, { once: true });
  function expand(state) {
    book.classList.toggle("expanded", state);
    document.body.classList.toggle("reading", state);
    full.setAttribute("aria-pressed", String(state));
    full.querySelector("span").textContent = state ? "閉じる" : "全画面で読む";
  }
  full.onclick = () => expand(!book.classList.contains("expanded"));
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && book.classList.contains("expanded")) expand(false);
    },
    { signal },
  );
  function show(name, scroll = true) {
    for (const button of tabs.querySelectorAll("button"))
      button.setAttribute("aria-pressed", String(button.id === name));
    book.hidden = name !== "read-book";
    album.hidden = name !== "read-album";
    editor.hidden = name !== "write-page";
    if (scroll) tabs.scrollIntoView({ block: "start" });
  }
  for (const button of tabs.querySelectorAll("button")) button.onclick = () => show(button.id);
  window.addEventListener(
    "message",
    (event) => {
      if (event.source !== frame.contentWindow || event.origin !== "null") return;
      const msg = event.data;
      if (
        msg?.type !== "notebook-paper" ||
        ![msg.ink, msg.paper].every((v) => /^#[0-9a-f]{6}$/i.test(v))
      )
        return;
      onPaper({ ink: msg.ink, paper: msg.paper, sans: msg.sans === true });
    },
    { signal },
  );
  show("read-book", false);
  openBook(api, signal, frame);
  return show;
}
