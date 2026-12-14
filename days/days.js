export function renderDays(session, now) {
  const el = (id) => document.getElementById(id);
  const day = 86400000,
    japan = 9 * 3600000;
  const remaining = Math.floor((session.next + japan) / day) - Math.floor((now + japan) / day);
  el("date-countdown").textContent = Math.max(0, remaining);
  const seconds = Math.max(0, Math.floor((now - session.met) / 1000));
  el("meeting-days").textContent = Math.floor(seconds / 86400);
  for (const [name, unit, mod] of [
    ["hours", 3600, 24],
    ["minutes", 60, 60],
    ["seconds", 1, 60],
  ])
    el("meeting-" + name).textContent = String(Math.floor(seconds / unit) % mod).padStart(2, "0");
}
