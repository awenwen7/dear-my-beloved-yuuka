// The sandbox receives only the verified document, never a member session or book key.
(() => {
  function prepare(html) {
    // The new site's navigation is already outside this frame. V36's mobile
    // layout rewrites CSS rules, then normally reloads the entire site to undo
    // those changes. In the sandbox restore just the affected styles instead.
    return html
      .replace('<link rel="stylesheet" href="css/navigation.css">', "")
      .replace('<script src="js/navigation.js"></script>', "")
      .replace("if(!mq.matches){location.reload();return}update()", "if(innerWidth) fitPage()")
      .replace(
        "setup();new MutationObserver",
        `
        const originalStyles = Array.from(document.querySelectorAll("style"));
        let mobile = mq.matches;
        function fitPage() {
          if (mobile !== mq.matches) {
            mobile = mq.matches;
            if (mobile) setup();
            else for (const style of originalStyles) style.textContent = style.textContent;
          }
          update();
        }
        setup();new MutationObserver`,
      );
  }

  addEventListener("message", function receive(event) {
    if (
      event.source !== parent ||
      event.origin !== location.origin ||
      event.data?.type !== "open-original" ||
      typeof event.data.html !== "string"
    )
      return;
    removeEventListener("message", receive);
    const indexBook = window.indexV36Book;
    document.open();
    document.addEventListener("DOMContentLoaded", indexBook, { once: true });
    document.write(prepare(event.data.html));
    document.close();
  });
  if (parent !== window) parent.postMessage({ type: "reader-ready" }, location.origin);
})();
