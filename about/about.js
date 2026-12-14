function closeAbout() {
  const modal = document.getElementById("aboutModal");
  modal.hidden = true;
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}
document
  .querySelectorAll("[data-about-close]")
  .forEach((b) => b.addEventListener("click", closeAbout));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !document.getElementById("aboutModal").hidden) closeAbout();
});
