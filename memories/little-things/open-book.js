import { lookup, keyBytes, source, restoreBook, storeBook } from "./private-book.js";

export function openBook(api, signal, frame) {
  const el = (id) => document.getElementById(id);
  const intro = el("book-intro"),
    form = el("import-book"),
    code = el("old-book-code"),
    submit = el("import-submit"),
    status = el("book-status"),
    retry = el("book-retry"),
    full = el("full-book");
  let encrypted;
  function error() {
    if (signal.aborted) return;
    status.textContent = "ノートを開けませんでした。接続を確認してください。";
    retry.hidden = false;
  }
  function progress(done, total) {
    status.textContent = "ノートを確認中… " + Math.floor((100 * done) / total) + "%";
  }
  async function payload() {
    if (!encrypted) encrypted = await source(signal);
    signal.throwIfAborted();
    return encrypted;
  }
  async function decrypt(raw) {
    const bytes = await payload();
    const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
    const html = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes.subarray(16, 28) },
      key,
      bytes.subarray(28),
    );
    signal.throwIfAborted();
    return new TextDecoder().decode(html);
  }
  function display(html) {
    signal.throwIfAborted();
    encrypted = null;
    status.textContent = "ノートを開いています…";
    const timer = setTimeout(() => {
      window.removeEventListener("message", send);
      error();
    }, 20000);
    function send(event) {
      if (
        event.source !== frame.contentWindow ||
        event.origin !== "null" ||
        event.data?.type !== "reader-ready"
      )
        return;
      clearTimeout(timer);
      window.removeEventListener("message", send);
      intro.hidden = true;
      frame.hidden = full.hidden = false;
      frame.contentWindow.postMessage({ type: "open-original", html }, "*");
      html = "";
    }
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        html = "";
      },
      { once: true },
    );
    window.addEventListener("message", send, { signal });
    frame.src = "notebook/index.html";
  }
  async function open() {
    retry.hidden = form.hidden = true;
    status.textContent = "ノートを開いています…";
    try {
      const [row] = await api(lookup);
      signal.throwIfAborted();
      if (!row) {
        status.textContent = "";
        form.hidden = false;
        return;
      }
      encrypted = await restoreBook(api, row, progress);
      const raw = keyBytes(row);
      try {
        display(await decrypt(raw));
      } finally {
        raw.fill(0);
      }
    } catch {
      error();
    }
  }
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (submit.disabled) return;
    code.disabled = submit.disabled = true;
    status.textContent = "以前のノートを確認しています…";
    let raw;
    try {
      const material = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(code.value),
        "PBKDF2",
        false,
        ["deriveBits"],
      );
      code.value = "";
      const bytes = await payload();
      raw = new Uint8Array(
        await crypto.subtle.deriveBits(
          {
            name: "PBKDF2",
            salt: bytes.subarray(0, 16),
            iterations: 600000,
            hash: "SHA-256",
          },
          material,
          256,
        ),
      );
      let html;
      try {
        html = await decrypt(raw);
      } catch {
        status.textContent = "以前のノートのパスワードを確認してください。";
        return;
      }
      signal.throwIfAborted();
      await storeBook(api, bytes, raw, progress);
      form.hidden = true;
      display(html);
    } catch {
      form.hidden = true;
      error();
    } finally {
      raw?.fill(0);
      code.value = "";
      code.disabled = submit.disabled = false;
    }
  };
  retry.onclick = open;
  open();
}
