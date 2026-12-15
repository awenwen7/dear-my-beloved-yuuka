const frame = document.querySelector("#original");
const site = "https://awenwen7.github.io/dear-my-beloved-yuuka/";
for (const link of document.querySelectorAll("nav a")) {
  if (link.dataset.collection === "little-things") {
    link.href = "#";
    link.onclick = (e) => {
      e.preventDefault();
      frame.contentWindow.location = new URL("/notebook/index.html#home", location.href).href;
    };
  } else {
    link.href = new URL(link.getAttribute("href"), site);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
}
document.querySelector("#member-toggle").onclick = () =>
  window.open(site + "little-things.html", "_blank", "noopener,noreferrer");

addEventListener("message", function accept(event) {
  if (
    event.source !== parent ||
    parent === window ||
    event.origin !== location.origin ||
    typeof event.data?.html !== "string"
  )
    return;
  removeEventListener("message", accept);
  addEventListener("message", function send(ready) {
    if (
      ready.source !== frame.contentWindow ||
      ready.origin !== "null" ||
      ready.data?.type !== "reader-ready"
    )
      return;
    removeEventListener("message", send);
    frame.contentWindow.postMessage({ type: "open-original", html: event.data.html }, "*");
  });
  frame.src = "/notebook/index.html";
});
