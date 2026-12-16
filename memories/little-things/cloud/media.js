// Decode locally, keeping the input File and the full alpha channel until success.
import { defaultOptions } from "./webp/meta.js";

export function animatedGIF(bytes) {
  if (bytes.length < 13) throw Error("gif");
  let i = 13 + (bytes[10] & 128 ? 3 * (2 << (bytes[10] & 7)) : 0),
    frames = 0;
  while (i < bytes.length) {
    const block = bytes[i++];
    if (block === 0x3b) return false;
    if (block === 0x2c) {
      if (++frames === 2) return true;
      const flags = bytes[i + 8];
      i += 10 + (flags & 128 ? 3 * (2 << (flags & 7)) : 0);
    } else if (block === 0x21) i++;
    else throw Error("gif");
    while (bytes[i]) i += bytes[i] + 1;
    i++;
  }
  throw Error("gif");
}
let codec;
export async function webp(canvas) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.9));
  if (blob?.type === "image/webp" && blob.size) return blob;
  // Some Safari versions silently return PNG from toBlob("image/webp").
  const { default: init } = await import("./webp/webp_enc.js");
  const encoder = await (codec ??= init({ noInitialRun: true }));
  const { width, height } = canvas;
  const pixels = canvas.getContext("2d").getImageData(0, 0, width, height);
  const result = encoder.encode(pixels.data, width, height, { ...defaultOptions, quality: 90 });
  if (!result?.byteLength) throw Error("webp");
  return new Blob([result], { type: "image/webp" });
}
export async function prepare(file) {
  const formats = {
    "video/mp4": "mp4",
    "video/quicktime": "mov",
    "video/webm": "webm",
    "video/x-m4v": "m4v",
  };
  if (!file.size) throw Error("empty");
  if (Object.hasOwn(formats, file.type)) return { ext: formats[file.type], blob: file };
  const head = String.fromCharCode(...new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  if (head.startsWith("GIF8") && animatedGIF(new Uint8Array(await file.arrayBuffer())))
    return {
      ext: "gif",
      blob: file.type === "image/gif" ? file : file.slice(0, file.size, "image/gif"),
    };
  const url = URL.createObjectURL(file);
  const canvas = document.createElement("canvas");
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    if (head.startsWith("RIFF") && head.slice(8) === "WEBP")
      return {
        ext: "webp",
        blob: file.type === "image/webp" ? file : file.slice(0, file.size, "image/webp"),
      };
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext("2d").drawImage(img, 0, 0);
    return { ext: "webp", blob: await webp(canvas) };
  } finally {
    canvas.width = 0;
    URL.revokeObjectURL(url);
  }
}
