// Shared by the player and the offline importer. All times are integer milliseconds.
function parseLrc(source) {
  const lines = source.replace(/^\uFEFF/, "").split(/\r\n?|\n/);
  const byTime = new Map();
  let offset = 0;
  const tags = {};
  for (let line of lines) {
    line = line.trim();
    if (!line) continue;
    const tag = line.match(/^\[([a-z]+):([^\]]*)\]$/i);
    if (tag) {
      const key = tag[1].toLowerCase();
      tags[key] = tag[2].trim();
      if (key === "offset") {
        if (!/^[+-]?\d+$/.test(tags[key])) throw Error("Invalid offset");
        offset = Number(tags[key]);
      }
      continue;
    }
    const times = [];
    let match;
    while ((match = line.match(/^\[(\d+):([0-5]\d)(?:[.:](\d{1,3}))?\]/))) {
      const ms = (+match[1] * 60 + +match[2]) * 1000 + Number((match[3] || "").padEnd(3, "0"));
      times.push(ms);
      line = line.slice(match[0].length).trimStart();
    }
    if (!times.length || /^\[\d+:/.test(line)) throw Error("Invalid timestamp");
    for (const ms of times) {
      if (!byTime.has(ms)) byTime.set(ms, new Set());
      if (line) byTime.get(ms).add(line);
    }
  }
  const cues = Array.from(byTime, ([ms, text]) => ({
    ms: ms - offset,
    text: [...text].join("\n"),
  })).sort((a, b) => a.ms - b.ms);
  if (!cues.some((c) => c.text) || cues.some((c) => !Number.isSafeInteger(c.ms)))
    throw Error("No valid cues");
  return { tags, cues };
}
if (typeof module !== "undefined") module.exports = parseLrc;
