// Snapshot only the selected sheet. Do not serialize the host, original HTML,
// hidden layers, unrelated assets, event handlers or membership state.
window.exportLeaf = async (view, blobs) => {
  const page = document.implementation.createHTMLDocument("小さな日常");
  const width = view.node.offsetWidth;
  page.documentElement.lang = "ja";
  const meta = (name, value) => {
    const tag = page.createElement("meta");
    tag.setAttribute(name, value);
    page.head.append(tag);
    return tag;
  };
  page.head.prepend(meta("charset", "utf-8"));
  meta("http-equiv", "Content-Security-Policy").content =
    "default-src 'none'; style-src 'unsafe-inline'; img-src data:; media-src data:; base-uri 'none'; form-action 'none'";
  meta("name", "viewport").content = "width=" + width;
  const css = page.createElement("style");
  page.head.append(css);
  page.body.style.cssText = "margin:0 auto;width:" + width + "px";
  const media = new Map();
  function inline(node) {
    const asset = node.dataset.asset;
    if (!asset && node.src.startsWith("data:image/")) return node.src;
    const blob = blobs.get(asset);
    if (!blob) throw Error("unavailable");
    if (!media.has(asset))
      media.set(
        asset,
        new Promise((resolve, reject) => {
          const r = new FileReader();
          r.onerror = reject;
          r.onload = () => resolve(r.result);
          r.readAsDataURL(blob);
        }),
      );
    return media.get(asset);
  }
  let seq = 0;
  const copyStyle = (s, target) => {
    for (const k of s) {
      if (k.startsWith("--") || /^(animation|transition|cursor|pointer-events|zoom)/.test(k))
        continue;
      target.setProperty(k, s.getPropertyValue(k));
    }
  };
  async function snapshot(src) {
    if (src.nodeType === 3) return page.createTextNode(src.textContent);
    if (
      src.nodeType !== 1 ||
      src.matches("script,style,link,object,iframe,embed,foreignObject,form,source")
    )
      return;
    const style = getComputedStyle(src);
    if (style.display === "none" || style.visibility === "hidden") return;
    const n = page.createElementNS(src.namespaceURI, src.localName);
    if (src instanceof SVGElement) {
      for (const a of src.attributes) {
        if (!/^(?:on|style|href|xlink:href)/i.test(a.name)) n.setAttribute(a.name, a.value);
      }
    }
    copyStyle(style, n.style);
    if (src === view.node)
      Object.assign(n.style, {
        outline: "none",
        position: "relative",
        margin: "0",
        inset: "auto",
        transform: "none",
      });
    for (const side of ["::before", "::after"]) {
      const pseudo = getComputedStyle(src, side);
      if (!pseudo.content || ["none", "normal"].includes(pseudo.content)) continue;
      const temp = page.createElement("div");
      copyStyle(pseudo, temp.style);
      if (!n.id) n.id = "decoration" + ++seq;
      css.textContent += "#" + CSS.escape(n.id) + side + "{" + temp.style.cssText + "}";
    }
    if (src.matches("img,video")) {
      n.src = await inline(src);
      if (src.matches("video")) n.controls = true;
    }
    for (const child of src.childNodes) {
      const result = await snapshot(child);
      if (result) n.append(result);
    }
    return n;
  }
  page.body.append(await snapshot(view.node));
  return "<!doctype html>" + page.documentElement.outerHTML;
};
