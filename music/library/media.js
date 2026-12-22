import { defaultOptions } from "./webp/meta.js";
export async function cover(file, canvas) {
  if (file.size > 20 * 1024 ** 2) throw Error("画像は20 MB以下にしてください");
  const img = new Image(),
    url = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  try {
    img.src = url;
    await img.decode();
    const w = img.naturalWidth,
      h = img.naturalHeight,
      d = Math.min(w, h);
    canvas.width = canvas.height = Math.min(1600, d);
    canvas
      .getContext("2d")
      .drawImage(img, (w - d) / 2, (h - d) / 2, d, d, 0, 0, canvas.width, canvas.height);
  } catch {
    throw Error("画像を読み込めません。HEIC は JPEG または PNG に変換してください。");
  } finally {
    img.src = "";
  }
  let blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.9));
  if (blob?.type === "image/webp") return blob;
  const { default: init } = await import("./webp/webp_enc.js");
  const codec = await init({ noInitialRun: true }),
    n = canvas.width;
  const data = codec.encode(canvas.getContext("2d").getImageData(0, 0, n, n).data, n, n, {
    ...defaultOptions,
    quality: 90,
  });
  if (!data?.length) throw Error("WebP への変換に失敗しました");
  return new Blob([data], { type: "image/webp" });
}
function tags(bytes) {
  const out = {},
    str = (b) => new TextDecoder("latin1").decode(b);
  const num = (i, sync) => bytes.slice(i, i + 4).reduce((a, b) => a * (sync ? 128 : 256) + b, 0);
  if (str(bytes.slice(0, 3)) !== "ID3") return out;
  const stop = Math.min(bytes.length, num(6, true) + 10);
  for (let i = 10; i + 10 < stop; ) {
    const key = { TIT2: "title", TPE1: "artist", TALB: "album", TYER: "year", TDRC: "year" }[
      str(bytes.slice(i, i + 4))
    ];
    const size = num(i + 4, bytes[3] === 4);
    if (!size || i + 10 + size > stop) break;
    if (key) {
      const data = bytes.slice(i + 11, i + 10 + size);
      const enc = ["latin1", data[0] === 254 ? "utf-16be" : "utf-16le", "utf-16be", "utf-8"][
        bytes[i + 10]
      ];
      const value = new TextDecoder(enc).decode(data).split("\0")[0].trim();
      if (value) out[key] = key === "year" ? value.match(/^\d{4}/)?.[0] : value;
    }
    i += 10 + size;
  }
  return out;
}
export async function inspect(file) {
  if (!/\.mp3$/i.test(file.name) || !file.size || file.size > 50 * 1024 ** 2)
    throw Error("50 MB 以下の MP3 を選択してください");
  const b = new Uint8Array(await file.arrayBuffer());
  const start =
    b[0] === 73 && b[1] === 68 && b[2] === 51
      ? 10 + b.slice(6, 10).reduce((s, v) => s * 128 + v, 0)
      : 0;
  if (!b.slice(start, start + 4096).some((v, i) => v === 255 && (b[start + i + 1] & 230) === 226))
    throw Error("MP3 形式を確認してください");
  const audio = new Audio(),
    url = URL.createObjectURL(file);
  try {
    await new Promise((ok, fail) => {
      const timer = setTimeout(fail, 20000);
      audio.onloadedmetadata = () => {
        clearTimeout(timer);
        ok();
      };
      audio.onerror = () => {
        clearTimeout(timer);
        fail();
      };
      audio.src = url;
      audio.load();
    });
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) throw Error();
    let fields = {};
    try {
      fields = tags(b);
    } catch {}
    return { fields, duration: audio.duration };
  } catch {
    // WebKit can initially report an indefinite duration for a local file.
    try {
      const ctx = new OfflineAudioContext(1, 1, 44100);
      const fields = tags(b);
      const decoded = await ctx.decodeAudioData(b.buffer);
      return { fields, duration: decoded.duration };
    } catch {
      throw Error("MP3 を再生できません");
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}
