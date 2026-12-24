import { host, configured, createRequest } from "../shared/api.js";
import { renderDays } from "../days/days.js";
import { createProfile } from "../account/account.js";

const el = (id) => document.getElementById(id);
const login = el("login");
let session, attempt, ticker;
const request = createRequest((token) => {
  if (token === session?.token) lock("もう一度ログインしてください。");
});
const profile = createProfile(request, () => session);
let mount, dispose;
export function onMembership(start) {
  mount = start;
  if (session) showPrivate();
}
function showPrivate() {
  if (!mount || dispose) return;
  const owner = session;
  const controller = new AbortController();
  const { signal } = controller;
  const api = (path, options = {}) => {
    if (signal.aborted || session !== owner || Date.now() >= owner.expires)
      throw new Error("Session expired");
    return request(path, { ...options, signal, token: owner.token });
  };
  dispose = () => {
    controller.abort();
    dispose = null;
  };
  mount(api, signal);
}

const storageKey = "dear-yuuka:auth:" + host;
let restoring = false;
function remember(auth) {
  try {
    if (auth) sessionStorage.setItem(storageKey, JSON.stringify(auth));
    else sessionStorage.removeItem(storageKey);
  } catch {
    if (el("notice"))
      el("notice").textContent = "このブラウザでは再読み込みの際にログインが必要です。";
  }
}
function credentials(auth) {
  const expires = auth.expires_at
    ? Number(auth.expires_at) * 1000
    : Date.now() + Number(auth.expires_in) * 1000;
  if (
    !auth.access_token ||
    !auth.refresh_token ||
    !Number.isFinite(expires) ||
    expires <= Date.now()
  )
    throw new Error();
  return { token: auth.access_token, refresh: auth.refresh_token, expires };
}
async function renew(auth) {
  const next = credentials(
    await request("/auth/v1/token?grant_type=refresh_token", {
      method: "POST",
      body: { refresh_token: auth.refresh },
    }),
  );
  return next;
}
function lock(message = "", leaving = false) {
  if (!leaving) remember(null);
  el("account").close();
  profile(null);
  const old = session;
  session = null;
  attempt?.abort();
  clearInterval(ticker);
  dispose?.();
  el("account").querySelector("details").open = false;

  document.body.classList.remove("member");
  if (el("counters")) el("counters").hidden = true;
  if (el("open-login")) el("open-login").hidden = false;
  if (el("notice")) el("notice").textContent = message;
  if (el("access-text")) el("access-text").textContent = "ふたりの時間と、思い出の記録";
  for (const id of [
    "date-countdown",
    "meeting-days",
    "meeting-hours",
    "meeting-minutes",
    "meeting-seconds",
    "meeting-footer",
  ])
    if (el(id)) el(id).textContent = "";
  el("sign-in").reset();
  if (old && !leaving)
    request("/auth/v1/logout?scope=local", { method: "POST", token: old.token }).catch(() => {});
}
function tick() {
  if (!session) return;
  const now = Date.now();
  if (now >= session.expires - 90000 && !session.renewing && now >= (session.retry || 0)) {
    const current = session;
    current.renewing = true;
    renew(current)
      .then(async (next) => {
        if (session !== current) return;
        Object.assign(current, next);
        remember(next);

        const [member] = await request("/rest/v1/duo_members?select=slot", next);
        if (session === current && member?.slot !== current.slot)
          lock("もう一度ログインしてください。");
      })
      .catch(() => {
        if (session !== current) return;
        if (Date.now() >= current.expires) lock("もう一度ログインしてください。");
        else current.retry = Date.now() + 15000;
      })
      .finally(() => {
        current.renewing = false;
      });
  }
  if (now >= session.expires) {
    lock("もう一度ログインしてください。");

    return;
  }
  if (!el("counters")) return;
  el("counters").hidden = false;
  renderDays(session, now);
}
function openLogin() {
  if (restoring) return;

  el("login-error").textContent = "";
  el("sign-in").hidden = !configured;
  el("login-note").textContent = configured
    ? "ふたりだけのアカウントでログイン"
    : "ログインの準備中です。設定が完了するまで、非公開の記録は表示されません。";
  login.showModal();
  if (configured) el("email").focus();
}
async function activate(auth, signal) {
  const opts = { token: auth.token, signal };
  const [[days], [member]] = await Promise.all([
    request("/rest/v1/our_days?select=first_met,next_date", opts),
    request("/rest/v1/duo_members?select=slot", opts),
  ]);
  if (![1, 2].includes(member?.slot) || !days || signal.aborted) throw new Error();
  const met = Date.parse(days.first_met + "T00:00:00+09:00");
  const next = Date.parse(days.next_date + "T00:00:00+09:00");
  if (!Number.isFinite(met) || !Number.isFinite(next)) throw new Error();
  session = { ...auth, met, next, slot: member.slot };
  login.close();
  if (el("notice")) el("notice").textContent = "";
  remember(auth);
  profile(member.slot);
  if (el("access-text")) el("access-text").textContent = "ふたりの時間";
  if (el("meeting-footer"))
    el("meeting-footer").textContent = days.first_met.replaceAll("-", ".") + " — これからも一緒に";
  if (el("open-login")) el("open-login").hidden = true;

  document.body.classList.add("member");
  tick();
  ticker = setInterval(tick, 1000);
  showPrivate();
}


// Keep email-link credentials isolated from the normal tab session.
function emailLink() {
  const hash = new URLSearchParams(location.hash.slice(1));
  const query = new URLSearchParams(location.search);
  const type = hash.get("type") || query.get("type");
  if (!["invite", "recovery"].includes(type) &&
      ![hash, query].some(p => p.has("error_code") || p.has("error"))) return null;
  const token = hash.get("access_token");
  history.replaceState(history.state, "", location.pathname);
  return { token: ["invite", "recovery"].includes(type) ? token : null };
}
let link = emailLink();

async function setupPassword() {
  const original = el("sign-in");
  const form = original.cloneNode(false);
  const note = el("login-note");
  const tip = login.querySelector(".session-tip");
  const error = el("login-error");
  const previous = [note.textContent, tip.textContent];
  const controller = new AbortController();
  const { signal } = controller;
  const token = link.token;
  original.replaceWith(form);
  note.textContent = "リンクを確認しています…";
  tip.textContent = "";
  error.textContent = "";
  login.addEventListener("close", () => {
    controller.abort();
    form.reset();
    form.replaceWith(original);
    [note.textContent, tip.textContent] = previous;
    error.textContent = "";
    link = null;
  }, { once: true });
  login.showModal();

  function expired() {
    form.reset();
    form.replaceChildren();
    note.textContent = "リンクを確認できませんでした。";
    tip.textContent = "接続を確認し、新しい再設定メールのリンクを開いてください。";
    error.textContent = "";
  }
  if (!configured || !token) return expired();
  try {
    const opts = { token, signal };
    const [user, [member]] = await Promise.all([
      request("/auth/v1/user", opts),
      request("/rest/v1/duo_members?select=slot", opts),
    ]);
    if (signal.aborted) return;
    if (!user.email || ![1, 2].includes(member?.slot)) return expired();
    note.textContent = "パスワードを設定する";
    tip.textContent = user.email + " ご自身のアカウントか確認してください。";
  } catch {
    if (!signal.aborted) expired();
    return;
  }
  function field(title) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "password";
    input.autocomplete = "new-password";
    input.required = true;
    label.append(title, input);
    form.append(label);
    return input;
  }
  const first = field("新しいパスワード");
  const second = field("パスワードの確認");
  const save = document.createElement("button");
  save.type = "submit";
  save.className = "access-btn";
  save.textContent = "パスワードを設定する";
  form.append(save);
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (save.disabled || signal.aborted) return;
    if (first.value !== second.value) {
      error.textContent = "パスワードが一致しません。";
      second.focus();
      return;
    }
    save.disabled = true;
    error.textContent = "";
    try {
      await createRequest(expired)("/auth/v1/user", {
        method: "PUT", token, signal, body: { password: first.value },
      });
      if (signal.aborted) return;
      form.reset();
      request("/auth/v1/logout?scope=local", { method: "POST", token }).catch(() => {});
      login.close();
      login.addEventListener("close", () => {
        openLogin();
        el("login-note").textContent = "設定しました。新しいパスワードでログインしてください。";
      }, { once: true });
    } catch {
      if (!signal.aborted && save.isConnected) {
        error.textContent = "設定できませんでした。接続を確認し、別の長いパスワードでお試しください。";
        save.disabled = false;
      }
    }
  };
}

async function restore() {
  if (link) return;
  if (!configured || session || restoring) return;
  let auth;
  try {
    auth = JSON.parse(sessionStorage.getItem(storageKey));
  } catch {
    return;
  }
  if (!auth?.refresh) return;
  restoring = true;
  attempt = new AbortController();
  const { signal } = attempt;
  try {
    if (auth.expires <= Date.now() + 90000) {
      auth = await renew(auth);
      if (signal.aborted) return;
      remember(auth);
    }
    await activate(auth, signal);
  } catch {
    if (!signal.aborted) lock("ログインを復元できませんでした。もう一度ログインしてください。");
  } finally {
    restoring = false;
  }
}
el("sign-in").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!configured || el("submit-login").disabled) return;
  el("submit-login").disabled = true;
  el("login-error").textContent = "";
  attempt = new AbortController();
  const { signal } = attempt;
  let token;
  try {
    const auth = await request("/auth/v1/token?grant_type=password", {
      method: "POST",
      body: { email: el("email").value.trim(), password: el("password").value },
      signal,
    });
    token = auth.access_token;
    await activate(credentials(auth), signal);
  } catch {
    if (token && !session)
      request("/auth/v1/logout?scope=local", { method: "POST", token }).catch(() => {});
    if (!signal.aborted)
      el("login-error").textContent =
        "ログインできませんでした。アカウントと接続を確認してください。";
  } finally {
    el("password").value = "";
    el("submit-login").disabled = false;
  }
});
login.addEventListener("close", () => {
  attempt?.abort();
  el("sign-in").reset();
});
if (el("open-login")) el("open-login").onclick = () => openLogin();

el("account-logout").onclick = () => lock();
window.addEventListener("pagehide", () => {
  login.close();

  lock("", true);
});
window.addEventListener("pageshow", restore);
document.addEventListener("DOMContentLoaded", () => {
  el("member-toggle").onclick = () => {
    if (session) el("account").showModal();
    else openLogin();
  };
  if (link) setupPassword();
  else restore();
});
document.addEventListener("visibilitychange", tick);
