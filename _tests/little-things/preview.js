const form = document.querySelector("form");
const input = document.querySelector("#code");
const button = form.querySelector("button");
const error = document.querySelector("#error");
const device = document.querySelector("#device");
const buttons = document.querySelectorAll("footer button");
for (const item of buttons) {
  item.onclick = () => {
    for (const other of buttons) other.setAttribute("aria-pressed", String(other === item));
    device.style.width = item.dataset.width;
    document.querySelector("#window").scrollLeft = 0;
  };
}

async function openArchive(password) {
  const [response, edition] = await Promise.all([fetch("/archive"), fetch("/edition")]);
  if (!response.ok || !edition.ok) throw new Error("archive");
  const data = new Uint8Array(await response.arrayBuffer());
  const fingerprint = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  if (
    Array.from(fingerprint, (x) => x.toString(16).padStart(2, "0")).join("") !==
    (await edition.text())
  )
    throw new Error("edition");
  const material = await crypto.subtle.importKey("raw", password, "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: data.subarray(0, 16), iterations: 600000, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"],
  );
  const clear = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: data.subarray(16, 28) },
    key,
    data.subarray(28),
  );
  return new TextDecoder().decode(clear);
}

form.onsubmit = async (event) => {
  event.preventDefault();
  if (button.disabled) return;
  const password = new TextEncoder().encode(input.value);
  input.value = "";
  button.disabled = true;
  button.textContent = "読み込み中…";
  error.hidden = true;
  try {
    const html = await openArchive(password);
    document.querySelector("main").hidden = true;
    document.querySelector("#stage").hidden = false;
    device.addEventListener(
      "load",
      () => device.contentWindow.postMessage({ html }, location.origin),
      { once: true },
    );
    device.src = "/reader";
  } catch (e) {
    error.textContent =
      e.name === "OperationError"
        ? "元のノートのパスワードを確認してください。"
        : "読み込めませんでした。接続を確認して再度お試しください。";
    error.hidden = false;
    button.disabled = false;
    button.textContent = "ノートを開く";
    input.focus();
  } finally {
    password.fill(0);
  }
};
