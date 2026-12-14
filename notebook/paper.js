// Read only presentation values from the opened book. Nothing is sent to a server.
(() => {
  const hex = (color) => {
    const parts = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(color);
    if (!parts) return null;
    return (
      "#" +
      parts
        .slice(1)
        .map((n) => Number(n).toString(16).padStart(2, "0"))
        .join("")
    );
  };
  function sample() {
    const sheet = document
      .elementsFromPoint(innerWidth * 0.45, innerHeight * 0.49)
      .filter(
        (node) => node.offsetWidth > innerWidth * 0.22 && node.offsetHeight > innerHeight * 0.35,
      );
    let paper;
    for (const node of sheet) {
      const style = getComputedStyle(node);
      paper = hex(style.backgroundColor);
      if (paper) break;
    }
    const font = getComputedStyle(document.querySelector("article p, main p, p") || document.body);
    const ink = hex(font.color);
    if (paper && ink && paper !== ink)
      parent.postMessage(
        { type: "notebook-paper", paper, ink, sans: font.fontFamily.includes("sans-serif") },
        "*",
      );
  }
  // The parent sends the verified, original HTML once, never its key or any session data.
  addEventListener("message", function receive(event) {
    if (
      event.source !== parent ||
      event.origin !== location.origin ||
      event.data?.type !== "open-original" ||
      typeof event.data.html !== "string"
    )
      return;
    removeEventListener("message", receive);
    document.open();
    document.write(event.data.html);
    document.close();
    requestAnimationFrame(sample);
    addEventListener("click", () => setTimeout(sample, 650));
  });
  if (parent !== window) parent.postMessage({ type: "reader-ready" }, location.origin);
})();
