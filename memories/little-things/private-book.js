// Old notebook import only. The source URL is never a navigation destination.
// Verify the pinned encrypted edition before saving any rows or rendering its HTML.
const digest = "a40a23e945fb30288e594cc4e051ed69c4b7f4bc2b65f84f8387c8fb09353728";
const part = "notebook-v1-part-";

const table = "/rest/v1/lt_archive";
const size = 3600; // 4,800 base64 characters, below the existing 5,000 character limit.
const batch = 160;
const marker = "notebook-v1-ready-";
const select = table + "?select=body&book=eq.wen&body=like.";
export const lookup = select + marker + "*&order=created_at.desc&limit=1";
export const legacy = (api) => (path) =>
  api(path.replace("lt_archive", "memories").replace("book=eq.wen", "category=eq.little-things"));
export const keyBytes = (entry) =>
  Uint8Array.from(atob(entry.body.split(":")[1]), (c) => c.charCodeAt(0));

async function verified(bytes) {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  if (Array.from(hash, (x) => x.toString(16).padStart(2, "0")).join("") !== digest)
    throw new Error("Edition mismatch");
  return bytes;
}
// V36 contains one deflated little-things.html with a known length.
// Limit both input and inflated bytes and verify the pinned payload below.
async function localSource(file) {
  const limit = 12_000_000;
  if (file.size > limit || file.size < 30) throw new Error("Invalid size");
  if (/\.html$/i.test(file.name)) return file.text();
  const header = new DataView(await file.slice(0, 30).arrayBuffer());
  const packed = header.getUint32(18, true);
  const length = header.getUint32(22, true);
  const start = 30 + header.getUint16(26, true) + header.getUint16(28, true);
  if (
    header.getUint32(0, true) !== 0x04034b50 ||
    header.getUint16(8, true) !== 8 ||
    !length ||
    length > limit ||
    !packed ||
    start + packed > file.size
  )
    throw new Error("Unexpected archive");
  const stream = file
    .slice(start, start + packed)
    .stream()
    .pipeThrough(new DecompressionStream("deflate-raw"));
  const reader = stream.getReader();
  const output = new Uint8Array(length);
  let offset = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      output.set(value, offset);
      offset += value.byteLength;
    }
  } finally {
    await reader.cancel();
  }
  if (offset !== length) throw new Error("Incomplete archive");
  return new TextDecoder().decode(output);
}
async function remoteSource(signal) {
  const res = await fetch(
    "https://awenwen7.github.io/forever-my-beloved-yuuka/little-things.html",
    {
      credentials: "omit",
      signal,
      redirect: "error",
    },
  );
  if (!res.ok) throw new Error("Unable to read original");
  return res.text();
}
export async function source(signal, file) {
  const html = await (file ? localSource(file) : remoteSource(signal));
  signal.throwIfAborted();

  // Treat the old file as data; do not execute code from the download.
  const fields = Array.from(html.matchAll(/decode\('([A-Za-z0-9+/=]+)'\)/g), (m) => atob(m[1]));
  if (fields.length !== 3 || fields[0].length !== 16 || fields[1].length !== 12)
    throw new Error("Format mismatch");
  const bytes = new Uint8Array(28 + fields[2].length);
  let offset = 0;
  for (const value of fields)
    for (let i = 0; i < value.length; i++) bytes[offset++] = value.charCodeAt(i);
  return verified(bytes);
}
const label = (i) => part + String(i).padStart(4, "0") + "-";
const row = (body) => ({ body });
async function parts(api, total, onProgress) {
  const found = new Map();
  const limit = 400;
  for (let offset = 0; offset < total * 3; offset += limit) {
    const rows = await api(select + part + "*&order=id.asc&limit=" + limit + "&offset=" + offset);
    for (const { body } of rows) {
      const index = Number(body.slice(part.length, part.length + 4));
      if (index < total && body.startsWith(label(index)))
        found.set(index, body.slice(part.length + 5));
    }
    onProgress(found.size, total);
    if (rows.length < limit || found.size === total) break;
  }
  return found;
}
export async function restoreBook(api, entry, onProgress) {
  const length = Number(entry.body.slice(marker.length).split(":")[0]);
  if (!Number.isInteger(length) || length < 29 || length > 12000000)
    throw new Error("Invalid length");
  const total = Math.ceil(length / size),
    found = await parts(api, total, onProgress);
  if (found.size !== total) throw new Error("Incomplete notebook");
  const bytes = new Uint8Array(length);
  for (let i = 0; i < total; i++) {
    const value = atob(found.get(i));
    for (let j = 0; j < value.length; j++) bytes[i * size + j] = value.charCodeAt(j);
  }
  return verified(bytes);
}
export async function storeBook(api, bytes, raw, onProgress) {
  if ((await api(lookup)).length) return;
  const total = Math.ceil(bytes.length / size);
  const found = await parts(api, total, onProgress);
  const missing = [];
  for (let i = 0; i < total; i++) {
    const value = btoa(String.fromCharCode(...bytes.subarray(i * size, (i + 1) * size)));
    if (!found.has(i)) missing.push(row(label(i) + value));
    else if (found.get(i) !== value) throw new Error("Unexpected notebook data");
  }
  for (let i = 0; i < missing.length; i += batch) {
    await api(table, { method: "POST", body: missing.slice(i, i + batch) });
    onProgress(Math.min(total, found.size + i + batch), total);
  }
  // A partial transfer can resume without publishing a ready marker.
  const entry = row(marker + bytes.length + ":" + btoa(String.fromCharCode(...raw)));
  await restoreBook(api, entry, onProgress);
  await api(table, { method: "POST", body: entry });
}
