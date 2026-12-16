import { legacy, lookup, keyBytes, source, restoreBook, storeBook } from "./private-book.js?v=lt2";

export function openBook(api, signal, canEdit, display) {
  const el = (id) => document.getElementById(id);
  const intro = el("book-intro"),
    form = el("import-book"),
    code = el("old-book-code"),
    archive = el("book-file"),
    submit = el("import-submit"),
    status = el("book-status"),
    retry = el("book-retry");
  let encrypted;
  archive.onchange = () => {
    encrypted = null;
    status.textContent = "";
  };
  function error() {
    if (signal.aborted) return;
    status.textContent = "ノートを開けませんでした。接続を確認してください。";
    retry.hidden = false;
  }
  function progress(done, total) {
    status.textContent = "ノートを確認中… " + Math.floor((100 * done) / total) + "%";
  }
  async function payload() {
    if (!encrypted) encrypted = await source(signal, archive.files[0]);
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
  async function open() {
    retry.hidden = form.hidden = true;
    status.textContent = "ノートを開いています…";
    try {
      let [row] = await api(lookup);
      const migrate = !row;
      if (!row) [row] = await legacy(api)(lookup);
      signal.throwIfAborted();
      if (!row) {
        status.textContent = canEdit ? "" : "Wen がノートを取り込むまでお待ちください。";
        form.hidden = !canEdit;
        retry.hidden = canEdit;
        return;
      }
      encrypted = await restoreBook(migrate ? legacy(api) : api, row, progress);
      const raw = keyBytes(row);
      try {
        const html = await decrypt(raw);
        if (migrate && canEdit) await storeBook(api, encrypted, raw, progress);
        signal.throwIfAborted();
        encrypted = null;
        display(html);
      } finally {
        raw.fill(0);
      }
    } catch {
      error();
    }
  }
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!canEdit || submit.disabled) return;
    archive.disabled = code.disabled = submit.disabled = true;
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
      let bytes;
      try {
        bytes = await payload();
      } catch {
        if (!signal.aborted)
          status.textContent = archive.files.length
            ? "V36 の ZIP または中の little-things.html を選んでください。"
            : "以前のノートを取得できませんでした。V36 の ZIP または HTML を選んでください。";
        return;
      }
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
      archive.value = "";
      form.hidden = true;
      encrypted = null;
      display(html);
    } catch {
      form.hidden = true;
      error();
    } finally {
      raw?.fill(0);
      code.value = "";
      archive.disabled = code.disabled = submit.disabled = false;
    }
  };
  retry.onclick = open;
  open();
}
