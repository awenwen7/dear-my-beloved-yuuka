// 以固定的紙張座標繪圖，手機、桌面及匯出使用同一個版面。
export const W = 1200;
// Original saved collages stay 4:5. V36 sheets use the mobile notebook's 482 × 693 ratio.
export const heightFor = (doc) => (doc.layout === "v36" ? Math.round((W * 693) / 482) : 1500);
export const names = {
  photo: "写真",
  note: "メモ",
  tape: "テープ",
  heart: "ハート",
  flower: "花束",
  star: "星",
  stamp: "切手",
  clip: "クリップ",
};
const papers = ["#fffcf4", "#f8e5e3", "#e7eee4", "#dfedf3"];
export function paint(canvas, doc, images, selected = -1, transparent = false) {
  const c = canvas.getContext("2d");
  const H = heightFor(doc);
  c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  const rect = (color, x, y, w, h) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const shape = (color, d) => {
    c.fillStyle = color;
    c.fill(new Path2D(d));
  };
  const notebook = doc.layout === "v36";
  if (!transparent && notebook) {
    rect(doc.paper ? papers[doc.paper] || "#f3eee4" : "#f3eee4", 0, 0, W, H);
    const grid = (18 * W) / 482;
    for (let x = grid; x < W; x += grid) rect("#a58e7930", x - 2, 0, 2, H);
    for (let y = H - grid; y > 0; y -= grid) rect("#a58e7930", 0, y, W, 2);
    const shade = c.createLinearGradient(0, 0, W, 0);
    shade.addColorStop(0, "#9b85692a");
    shade.addColorStop(0.06, "#9b856900");
    shade.addColorStop(0.94, "#9b856900");
    shade.addColorStop(1, "#9b85692a");
    rect(shade, 0, 0, W, H);
    rect("#b5a28d", 85, 145, W - 170, 2);
    c.save();
    c.fillStyle = "#514039";
    c.font = "28px monospace";
    c.letterSpacing = "4px";
    c.fillText(doc.title.trim() || "LITTLE THINGS", 85, 118, W - 310);
    c.fillStyle = "#927d6c";
    c.textAlign = "right";
    c.fillText("W & Y", W - 50, H - 32);
    c.restore();
  } else if (!transparent) {
    rect((!doc.paper && doc.stock?.paper) || papers[doc.paper] || papers[0], 0, 0, W, H);
    if (!doc.paper && !doc.stock)
      for (let y = 20; y < H; y += 40)
        for (let x = 20; x < W; x += 40) rect("#b5987c55", x, y, 3, 3);
  }
  const bounds = [];
  doc.layers.forEach((layer, index) => {
    const { kind, x, y, size, angle } = layer;
    c.save();
    c.translate(x, y);
    c.rotate((angle * Math.PI) / 180);
    c.scale(size / 100, size / 100);
    let w = 240,
      h = 240;
    switch (kind) {
      case "photo": {
        const img = images.get(layer.src);
        if (!img) throw new Error("photo");
        const ratio = 635 / Math.max(img.width, img.height);
        w = img.width * ratio + 34;
        h = img.height * ratio + 58;
        c.shadowColor = "#4a37302e";
        c.shadowOffsetY = 6;
        c.shadowBlur = 14;
        rect("#ffffff", -w / 2, -h / 2, w, h);
        c.shadowColor = "transparent";
        c.drawImage(img, -w / 2 + 17, -h / 2 + 17, w - 34, h - 58);
        break;
      }
      case "note": {
        c.font = doc.stock?.sans ? "52px sans-serif" : '52px "Noto Serif JP",serif';
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillStyle = layer.color;
        const lines = [];
        for (const paragraph of layer.text.split("\n")) {
          let line = "";
          for (const letter of paragraph) {
            if (c.measureText(line + letter).width > 920) {
              lines.push(line);
              line = "";
            }
            line += letter;
          }
          lines.push(line);
        }
        h = lines.length * 78;
        w = Math.max(120, ...lines.map((l) => c.measureText(l).width)) + 16;
        lines.forEach((line, i) => c.fillText(line, 0, 39 + i * 78 - h / 2));
        break;
      }
      case "tape":
        w = 345;
        h = 84;
        rect("#ca9a79af", -w / 2, -42, w, h);
        for (let i = -170; i < 170; i += 32) rect("#fff6e354", i, -42, 13, h);
        for (let i = -37; i < 42; i += 32) rect("#fff6e354", -w / 2, i, w, 13);
        break;
      case "clip": {
        w = 104;
        h = 240;
        const wire = new Path2D(
          "M-45 35V-70C-45 -128 45 -128 45 -70V76C45 124 -21 124 -21 76V-66C-21 -95 20 -95 20 -66V44",
        );
        c.lineCap = "round";
        c.shadowColor = "#493a3355";
        c.shadowBlur = 6;
        c.shadowOffsetY = 6;
        c.strokeStyle = "#756c63";
        c.lineWidth = 13;
        c.stroke(wire);
        c.shadowColor = "transparent";
        c.strokeStyle = "#d1c7b8";
        c.lineWidth = 9;
        c.stroke(wire);
        c.translate(-2, -2);
        c.strokeStyle = "#fffdf0";
        c.lineWidth = 3;
        c.stroke(wire);
        c.translate(2, 2);
        break;
      }
      case "heart":
        shape(
          "#b8585c",
          "M0 105C-10 87 -145 -8 -99 -76Q-45 -129 0 -47Q52 -129 100 -70C151 -5 24 79 0 105Z",
        );
        shape("#efb4a5", "M-86 -25Q-80 -87 -51 -66Q-82 -49 -86 -25");
        break;
      case "flower":
        w = 260;
        h = 360;
        shape(
          "#617965",
          "M-40 170Q31 16 26 -104L33 -104Q34 16 -32 170 M-7 90Q-86 -4 -81 -71L-76 -72Q-80 -7 1 82 M-20 134Q1 33 85 -17L89 -13Q4 44 -12 135",
        );
        shape(
          "#809278",
          "M16 15Q15 -65 -40 -73Q-45 -20 16 15 M-36 48Q-65 -33 -110 0Q-101 32 -36 48 M-2 103Q84 105 95 40Q39 43 -2 103 M18 -2Q74 -55 103 -66Q85 -8 18 -2",
        );
        for (const [a, b, r, hue] of [
          [26, -112, 1, "#b85f62"],
          [-79, -85, 0.69, "#df988b"],
          [79, 8, 0.72, "#c97577"],
        ]) {
          c.save();
          c.translate(a, b);
          c.scale(r, r);
          for (let j = 0; j < 5; j++) {
            c.rotate(Math.PI * 0.4);
            c.fillStyle = hue;
            c.beginPath();
            c.ellipse(0, -29, 26, 31, 0, 0, Math.PI * 2);
            c.fill();
          }
          c.fillStyle = "#eec57e";
          c.beginPath();
          c.arc(0, 0, 18, 0, Math.PI * 2);
          c.fill();
          c.restore();
        }
        break;
      case "star":
        shape("#c68d3c", "M0 -120Q6 -9 95 0Q7 9 0 120Q-8 9 -95 0Q-7 -9 0 -120");
        shape(
          "#eec57e",
          "M-79 -111Q-77 -75 -50 -70Q-77 -68 -79 -40Q-83 -68 -109 -70Q-83 -75 -79 -111",
        );
        break;
      case "stamp":
        w = 250;
        h = 310;
        rect("#fff", -122, -148, 244, 296);
        c.strokeStyle = "#b8665f";
        c.lineWidth = 6;
        c.setLineDash([10, 9]);
        c.strokeRect(-118, -144, 236, 288);
        c.setLineDash([]);
        rect("#b8665f", -102, -128, 204, 256);
        c.fillStyle = "#fff2d7";
        c.textAlign = "center";
        c.font = "27px Georgia";
        c.fillText("W   &   Y", 0, -78);
        c.font = "115px serif";
        c.fillText("♡", 0, 51);
        c.font = "20px Georgia";
        c.fillText("WITH LOVE", 0, 104);
        break;
    }
    bounds.push({ ...layer, w, h });
    if (index === selected) {
      c.strokeStyle = "#96605b";
      c.lineWidth = (4 * 100) / size;
      c.setLineDash([13, 9]);
      c.strokeRect(-w / 2 - 8, -h / 2 - 8, w + 16, h + 16);
    }
    c.restore();
  });
  return bounds;
}
export function hit(box, point) {
  const t = (box.angle * Math.PI) / 180,
    dx = ((point.x - box.x) * 100) / box.size,
    dy = ((point.y - box.y) * 100) / box.size;
  return (
    Math.abs(dx * Math.cos(t) + dy * Math.sin(t)) <= box.w / 2 + 12 &&
    Math.abs(dy * Math.cos(t) - dx * Math.sin(t)) <= box.h / 2 + 12
  );
}
