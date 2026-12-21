// Offline only. Validate everything before copying files or updating the catalog.
const fs = require("node:fs");
const { join, resolve } = require("node:path");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const assert = require("node:assert/strict");
const parseLrc = require("../../js/lrc.js");
const [action = "--check", inbox] = process.argv.slice(2);
assert(
  ["--check", "--sync", "--import"].includes(action) && Boolean(inbox) === (action === "--import"),
  "Usage: node _tools/music/lyrics.cjs [--check | --sync | --import DIRECTORY]",
);
const root = resolve(__dirname, "../..");
const base = join(root, "music/lyrics");
const file = join(root, "js/songs.js");
const code = fs.readFileSync(file, "utf8");
const songs = require("node:vm").runInNewContext(code + "\ntracks");
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const json = (value) => JSON.stringify(value, null, 2);
const read = (path) => JSON.parse(fs.readFileSync(path, "utf8"));
const index = Object.create(null);
const writes = new Map();
const ids = new Set(songs.map((t) => t.id));
assert(ids.size === songs.length, "Duplicate song ID");
const variants = ["original", "ja", "zh-TW"];
function entries(dir) {
  if (!fs.existsSync(dir)) return [];
  assert(!fs.lstatSync(dir).isSymbolicLink(), "Unexpected symlink");
  return fs.readdirSync(dir);
}
if (inbox) {
  const names = fs.readdirSync(inbox);
  assert(names.length > 0 && names.every((id) => ids.has(id)), "Empty import or unknown song ID");
}
for (const name of entries(base)) {
  if (name !== "README.md") assert(ids.has(name), "Unregistered folder: " + name);
}
for (const song of songs) {
  const { id, title, artist, album, year, language, type, src } = song;
  assert(/^[a-z0-9_-]+$/i.test(id), "Invalid song ID");
  const audio = join(root, src);
  const bytes = fs.readFileSync(audio);
  const info = JSON.parse(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "format=duration:format_tags:stream_tags",
      "-of",
      "json",
      audio,
    ]),
  );
  const durationMs = Math.round(Number(info.format.duration) * 1000);
  assert(durationMs > 0, id + ": duration missing");
  const embedded =
    /lyrics|sylt|uslt/i.test(JSON.stringify(info)) ||
    ["SYLT", "USLT", "LYRICSBEGIN"].some((tag) => bytes.includes(tag));
  const identity = {
    id,
    title,
    artist,
    album,
    year,
    language,
    type,
    durationMs,
    audioSha256: digest(bytes),
  };
  const dir = join(base, id);
  const rights = join(dir, "rights.json");
  const bundle = inbox && fs.existsSync(join(inbox, id)) ? join(inbox, id) : null;
  const validNames = ["rights.json", ...variants.map((k) => k + ".lrc")];
  for (const folder of [dir, bundle].filter(Boolean)) {
    for (const name of entries(folder)) {
      assert(
        validNames.includes(name) && fs.lstatSync(join(folder, name)).isFile(),
        id + ": unexpected file " + name,
      );
    }
  }
  const saved = fs.existsSync(rights) ? read(rights) : { recording: identity, files: {} };
  const incoming = bundle ? read(join(bundle, "rights.json")) : { recording: identity, files: {} };
  for (const record of [saved, incoming]) {
    assert.deepEqual(record.recording, identity, id + ": recording mismatch");
    assert(
      Object.keys(record.files).every((k) => variants.includes(k)),
      id + ": unsupported language",
    );
  }
  const files = {};
  const parsed = {};
  for (const key of variants) {
    const name = key + ".lrc";
    const target = join(dir, name);
    const source = bundle && join(bundle, name);
    const existing = fs.existsSync(target);
    const importing = source && fs.existsSync(source);
    assert(Boolean(saved.files[key]) === existing, id + ": unmatched local rights " + name);
    assert(
      Boolean(incoming.files[key]) === Boolean(importing),
      id + ": unmatched import rights " + name,
    );
    if (!existing && !importing) continue;
    assert(type !== "instrumental" && language !== key, id + ": not a translation target");
    const data = fs.readFileSync(importing ? source : target);
    const sha256 = digest(data);
    if (importing && existing) {
      assert(fs.readFileSync(target).equals(data), id + ": refusing overwrite of " + name);
    }
    const grant = importing ? incoming.files[key] : saved.files[key];
    const {
      source: origin,
      license,
      publicRepository,
      websiteDisplay,
      translation,
      versionVerified,
    } = grant;
    assert(
      [origin, license].every((v) => typeof v === "string" && v.trim().length > 0) &&
        publicRepository === true &&
        websiteDisplay === true &&
        versionVerified === true &&
        (key === "original" || translation === true),
      id + ": missing authorization/version check for " + name,
    );
    if (grant.sha256 || !importing) assert.equal(grant.sha256, sha256, id + ": changed file");
    const { tags, cues } = parseLrc(new TextDecoder("utf-8", { fatal: true }).decode(data));
    for (const [tag, value] of Object.entries({ ti: title, ar: artist, al: album })) {
      if (tags[tag])
        assert.equal(tags[tag].normalize(), value.normalize(), id + ": LRC " + tag + " mismatch");
    }
    if (tags.length) {
      const match = tags.length.match(/^(\d+):([0-5]\d(?:\.\d+)?)$/);
      assert(
        match && Math.abs((+match[1] * 60 + +match[2]) * 1000 - durationMs) < 2000,
        id + ": length mismatch",
      );
    }
    assert(
      cues.some((c) => c.text && c.ms >= 0) && cues.at(-1).ms <= durationMs,
      id + ": cues out of range",
    );
    parsed[key] = cues;
    files[key] = {
      source: origin,
      license,
      publicRepository,
      websiteDisplay,
      versionVerified,
      translation: key !== "original",
      sha256,
    };
    if (importing && !existing) writes.set(target, data);
  }
  if (parsed.original) {
    const times = new Set(parsed.original.filter((c) => c.text).map((c) => c.ms));
    for (const key of ["ja", "zh-TW"]) {
      assert(
        !parsed[key] || parsed[key].every((c) => !c.text || times.has(c.ms)),
        id + ": translation timestamp mismatch",
      );
    }
  }
  const names = Object.keys(files);
  const status =
    type === "instrumental"
      ? "instrumental"
      : files.original
        ? "available"
        : names.length
          ? "translation-only"
          : "pending";
  const result = { recording: identity, embeddedLyrics: embedded, status, files };
  if (saved.releaseReference) result.releaseReference = saved.releaseReference;
  if (type !== "instrumental") {
    index[id] = { files: names };
    if (names.length) index[id].revision = digest(json(files)).slice(0, 16);
  }
  const text = json(result) + "\n";
  if (!fs.existsSync(rights) || fs.readFileSync(rights, "utf8") !== text) writes.set(rights, text);
  console.log(
    id,
    durationMs,
    embedded ? "embedded: review required" : "no embedded lyrics",
    status,
    names.join(","),
  );
}
const pattern = /^const lyricIndex = \{[^;]*\};$/m;
assert(pattern.test(code), "Missing lyricIndex");
const updated = code.replace(pattern, "const lyricIndex = " + json(index) + ";");
if (updated !== code) writes.set(file, updated);
if (action === "--check") assert(!writes.size, "Outdated records. Review and run --sync");
else
  for (const [path, value] of writes) {
    fs.mkdirSync(require("node:path").dirname(path), { recursive: true });
    fs.writeFileSync(path, value, { flag: path.endsWith(".lrc") ? "wx" : "w" });
  }
console.log("Verified", songs.length, "songs;", writes.size, "updates");
