(() => {
  "use strict";
  const el = id => document.getElementById(id);
  const config = window.duoConfig || {};
  const host = (config.url || "").replace(/\/$/, "");
  const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(host) &&
    /^sb_publishable_[A-Za-z0-9_-]+$/.test(config.key);
  const sections = new Map([...document.querySelectorAll(".memory-card")].map(a => [a.dataset.collection, a]));
  const login = el("login"), journal = el("journal"), pageSize = 10;
  let session, attempt, ticker, pendingCategory, section, editing, offset;
  const photos = new Set();

  const storageKey = "dear-yuuka:auth:" + host;
  let restoring = false;
  function remember(auth) {
    try {
      if (auth) sessionStorage.setItem(storageKey, JSON.stringify(auth));
      else sessionStorage.removeItem(storageKey);
    } catch {
      el("notice").textContent = "このブラウザでは再読み込みの際にログインが必要です。";
    }
  }
  function credentials(auth) {
    const expires = auth.expires_at ? Number(auth.expires_at)*1000 : Date.now()+Number(auth.expires_in)*1000;
    if (!auth.access_token || !auth.refresh_token || !Number.isFinite(expires) || expires <= Date.now()) throw new Error();
    return {token:auth.access_token,refresh:auth.refresh_token,expires};
  }
  async function renew(auth) {
    const next = credentials(await request("/auth/v1/token?grant_type=refresh_token", {
      method:"POST", body:{refresh_token:auth.refresh}
    }));
    return next;
  }
  // The profile only stores a private object name. Never trust arbitrary URLs in user metadata.
  let avatarUrl, avatarTask;
  const picker = el("choose-avatar");
  function showPhoto(blob) {
    if (avatarUrl) URL.revokeObjectURL(avatarUrl);
    avatarUrl = blob ? URL.createObjectURL(blob) : null;
    document.querySelectorAll(".member-avatar").forEach(icon => {
      icon.replaceChildren();
      if (avatarUrl) {
        const img = new Image();
        img.alt = "";
        img.src = avatarUrl;
        icon.append(img);
      }
    });
  }
  function startPhotoTask() {
    avatarTask?.abort();
    avatarTask = new AbortController();
    return avatarTask.signal;
  }
  async function profile(slot) {
    const signal = startPhotoTask();
    showPhoto(null);
    picker.disabled = false;
    picker.value = "";
    el("avatar-status").textContent = "";
    el("account-name").textContent = slot === 1 ? "ウェン" : slot === 2 ? "ゆうか" : "";
    el("member-toggle").setAttribute("aria-label", slot ? "マイページ" : "ログイン");
    if (!slot) return;
    try {
      const token = session.token;
      const user = await request("/auth/v1/user", {token,signal});
      const name = user.user_metadata?.duo_avatar;
      if (!/^[a-f0-9-]{36}\.jpg$/.test(name)) return;
      const blob = await request("/storage/v1/object/authenticated/duo-photos/"+name,
        {token,signal,binary:true});
      if (!signal.aborted) showPhoto(blob);
    } catch {
      if (!signal.aborted) el("avatar-status").textContent = "写真を読み込めませんでした。";
    }
  }
  picker.addEventListener("change", async () => {
    const file = picker.files[0];
    if (!file || !session) return;
    const signal = startPhotoTask();
    const status = el("avatar-status");
    picker.disabled = true;
    picker.value = "";
    status.textContent = "保存中…";
    const src = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = src;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 384;
      const side = Math.min(img.naturalWidth,img.naturalHeight);
      canvas.getContext("2d").drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,384,384);
      const blob = await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",0.91));
      if (!blob || signal.aborted) throw new Error();
      const name = crypto.randomUUID()+".jpg";
      await request("/storage/v1/object/duo-photos/"+name,
        {method:"POST",token:session.token,signal,body:blob});
      await request("/auth/v1/user",
        {method:"PUT",token:session.token,signal,body:{data:{duo_avatar:name}}});
      if (!signal.aborted) {
        showPhoto(blob);
        status.textContent = "写真を保存しました。";
      }
    } catch {
      if (!signal.aborted) status.textContent = "保存できませんでした。JPEG または PNG でお試しください。";
    } finally {
      URL.revokeObjectURL(src);
      if (!signal.aborted) picker.disabled = false;
    }
  });
  async function request(path, {token, method = "GET", body, signal, binary} = {}) {
    const headers = {apikey: config.key};
    if (token) headers.Authorization = "Bearer " + token;
    if (body instanceof Blob) headers["Content-Type"] = body.type;
    else if (body) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(body);
    }
    const result = await fetch(host + path, {
      headers, method, body, signal, cache:"no-store", credentials:"omit", redirect:"error"
    });
    if (!result.ok) {
      if (result.status === 401 && token && token === session?.token) lock("もう一度ログインしてください。");
      throw new Error("Request failed");
    }
    if (binary) return result.blob();
    if (method === "GET" || path.startsWith("/auth/v1/token")) return result.json();
  }

  function resetEditor() {
    editing = null;
    el("entry").reset();
    el("entry").hidden = true;
    el("photo-field").hidden = false;
    el("compose").disabled = el("save").disabled = el("cancel").disabled = false;
  }
  function releaseSection() {
    section?.abort();
    section = null;
    for (const url of photos) URL.revokeObjectURL(url);
    photos.clear();
    el("entries").replaceChildren();
    el("journal-status").textContent = "";
    el("more").hidden = true;
    resetEditor();
  }
  function lock(message = "", leaving = false) {
    if (!leaving) remember(null);
    el("account").close();
    profile(null);
    const old = session;
    session = null;
    attempt?.abort();
    clearInterval(ticker);
    releaseSection();
    if (journal.open) journal.close();
    document.body.classList.remove("member");
    el("counters").hidden = true;
    el("open-login").hidden = false;
    el("notice").textContent = message;
    el("access-text").textContent = "ふたりの時間と、思い出の記録";
    for (const id of ["date-countdown","meeting-days","meeting-hours","meeting-minutes","meeting-seconds","meeting-footer"])
      el(id).textContent = "";
    el("sign-in").reset();
    if (old && !leaving) request("/auth/v1/logout?scope=local", {method:"POST",token:old.token}).catch(() => {});
  }
  function tick() {
    if (!session) return;
    const now = Date.now();
    if (now >= session.expires - 90000 && !session.renewing && now >= (session.retry || 0)) {
      const current = session;
      current.renewing = true;
      renew(current).then(async next => {
        if (session !== current) return;
        Object.assign(current,next);
        remember(next);
        if (section) section.token = next.token;
        const [member] = await request("/rest/v1/duo_members?select=slot",next);
        if (session === current && member?.slot !== current.slot) lock("もう一度ログインしてください。");
      }).catch(() => {
        if (session !== current) return;
        if (Date.now() >= current.expires) lock("もう一度ログインしてください。");
        else current.retry = Date.now()+15000;
      }).finally(() => {current.renewing=false;});
    }
    if (now >= session.expires) {
      el("counters").hidden = true;
      if (journal.open) journal.close();
      return;
    }
    el("counters").hidden = false;
    const day = 86400000, japan = 9 * 3600000;
    const remaining = Math.floor((session.next+japan)/day) - Math.floor((now+japan)/day);
    el("date-countdown").textContent = Math.max(0, remaining);
    const seconds = Math.max(0, Math.floor((now - session.met) / 1000));
    el("meeting-days").textContent = Math.floor(seconds / 86400);
    for (const [name, unit, mod] of [["hours",3600,24], ["minutes",60,60], ["seconds",1,60]])
      el("meeting-"+name).textContent = String(Math.floor(seconds/unit)%mod).padStart(2,"0");
  }
  function openLogin(category) {
    if (restoring) return;
    pendingCategory = category;
    el("login-error").textContent = "";
    el("sign-in").hidden = !configured;
    el("login-note").textContent = configured ? "ふたりだけのアカウントでログイン" : "ログインの準備中です。設定が完了するまで、非公開の記録は表示されません。";
    login.showModal();
    if (configured) el("email").focus();
  }
  async function activate(auth,signal) {
    const opts = {token:auth.token,signal};
    const [[days],[member]] = await Promise.all([
      request("/rest/v1/our_days?select=first_met,next_date",opts),
      request("/rest/v1/duo_members?select=slot",opts)
    ]);
    if (![1,2].includes(member?.slot) || !days || signal.aborted) throw new Error();
    const met = Date.parse(days.first_met+"T00:00:00+09:00");
    const next = Date.parse(days.next_date+"T00:00:00+09:00");
    if (!Number.isFinite(met) || !Number.isFinite(next)) throw new Error();
    session = {...auth,met,next,slot:member.slot};
    login.close();
    el("notice").textContent = "";
    remember(auth);
    profile(member.slot);
    el("access-text").textContent = "ふたりの時間";
    el("meeting-footer").textContent = days.first_met.replaceAll("-", ".")+" — これからも一緒に";
    el("open-login").hidden = true;

    document.body.classList.add("member");
    tick();
    ticker = setInterval(tick,1000);
    if (pendingCategory) openSection(pendingCategory);
    pendingCategory = null;
  }

  async function restore() {
    if (!configured || session || restoring) return;
    let auth;
    try { auth = JSON.parse(sessionStorage.getItem(storageKey)); } catch { return; }
    if (!auth?.refresh) return;
    restoring = true;
    attempt = new AbortController();
    const {signal} = attempt;
    try {
      if (auth.expires <= Date.now()+90000) {
        auth = await renew(auth);
        if (signal.aborted) return;
        remember(auth);
      }
      await activate(auth,signal);
    } catch {
      if (!signal.aborted) lock("ログインを復元できませんでした。もう一度ログインしてください。");
    } finally { restoring = false; }
  }
  el("sign-in").addEventListener("submit", async e => {
    e.preventDefault();
    if (!configured || el("submit-login").disabled) return;
    el("submit-login").disabled = true;
    el("login-error").textContent = "";
    attempt = new AbortController();
    const {signal} = attempt;
    let token;
    try {
      const auth = await request("/auth/v1/token?grant_type=password", {
        method:"POST", body:{email:el("email").value.trim(), password:el("password").value}, signal
      });
      token = auth.access_token;
      await activate(credentials(auth),signal);
    } catch {
      if (token && !session) request("/auth/v1/logout?scope=local", {method:"POST",token}).catch(() => {});
      if (!signal.aborted) el("login-error").textContent = "ログインできませんでした。アカウントと接続を確認してください。";
    } finally {
      el("password").value = "";
      el("submit-login").disabled = false;
    }
  });
  login.addEventListener("close", () => {attempt?.abort(); el("sign-in").reset();});
  el("open-login").onclick = () => openLogin();

  el("account-logout").onclick = () => lock();
  window.addEventListener("pagehide", () => {login.close(); pendingCategory=null; lock("",true);});
  window.addEventListener("pageshow",restore);
  document.addEventListener("DOMContentLoaded", () => {
    el("member-toggle").onclick = () => {
      if (session) el("account").showModal();
      else openLogin();
    };
    restore();
  });
  document.addEventListener("visibilitychange", tick);
  document.querySelectorAll("[data-close]").forEach(button => button.onclick = () => button.closest("dialog").close());
  document.addEventListener("click", e => {
    const a = e.target.closest("a[data-collection]");
    if (!a || !sections.has(a.dataset.collection)) return;
    e.preventDefault();
    tick();
    if (session && session.expires <= Date.now()) return;
    if (session) openSection(a.dataset.collection);
    else openLogin(a.dataset.collection);
  });

  function openSection(category) {
    if (!session) return;
    releaseSection();
    const card = sections.get(category);
    el("journal-title").textContent = card.querySelector(".memory-japanese").textContent;
    el("journal-category").textContent = card.querySelector(".memory-name").textContent.toUpperCase();
    if (!journal.open) journal.showModal();
    journal.scrollTop = 0;
    section = Object.assign(new AbortController(), {category, token:session.token});
    offset = 0;
    loadEntries();
  }
  journal.addEventListener("close", releaseSection);
  async function loadEntries() {
    const ctx = section;
    el("more").hidden = true;
    el("journal-status").textContent = "読み込み中…";
    try {
      const rows = await request("/rest/v1/memories?select=id,body,photo,created_at&category=eq." + ctx.category +
        "&order=created_at.desc,id.desc&limit=" + (pageSize+1) + "&offset=" + offset, ctx);
      if (ctx.signal.aborted) return;
      for (const row of rows.slice(0,pageSize)) renderEntry(row,ctx);
      offset += Math.min(pageSize, rows.length);
      el("more").hidden = rows.length <= pageSize;
      el("journal-status").textContent = offset ? "" : "まだ記録がありません。";
    } catch {
      if (!ctx.signal.aborted) el("journal-status").textContent = "読み込めませんでした。更新してください。";
    }
  }
  function renderEntry(row,ctx) {
    const article = document.createElement("article");
    const stamp = document.createElement("time"), story = document.createElement("p"), edit = document.createElement("button");
    stamp.textContent = new Date(row.created_at).toLocaleDateString("ja-JP", {timeZone:"Asia/Tokyo"});
    story.textContent = row.body;
    edit.textContent = "本文を編集";
    edit.onclick = () => { if (el("entry").hidden) editor(row); };
    article.append(stamp, story);
    if (/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(row.photo)) {
      const img = document.createElement("img");
      img.alt = "思い出の写真";
      article.append(img);
      request("/storage/v1/object/authenticated/duo-photos/"+row.photo,
        {token:ctx.token, signal:ctx.signal, binary:true}).then(blob => {
          if (ctx.signal.aborted) return;
          img.src = URL.createObjectURL(blob);
          photos.add(img.src);
        }).catch(() => {img.alt = "写真を表示できませんでした";});
    }
    article.append(edit);
    el("entries").append(article);
  }
  function editor(row) {
    editing = row?.id;
    el("story").value = row?.body || "";
    el("photo-field").hidden = !!editing;
    el("entry").hidden = false;
    el("compose").disabled = true;
    el("journal-status").textContent = "";
    journal.scrollTop = 0;
    el("story").focus();
  }
  el("compose").onclick = () => editor();
  el("cancel").onclick = resetEditor;
  el("more").onclick = loadEntries;
  el("refresh").onclick = () => {
    if (el("entry").hidden) openSection(section.category);
    else el("journal-status").textContent = "先に保存するか、キャンセルしてください。";
  };
  el("entry").addEventListener("submit", async e => {
    e.preventDefault();
    const ctx = section, story = el("story").value.trim(), file = el("photo").files[0];
    if (!ctx || el("save").disabled) return;
    const ext = {"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[file?.type];
    if (!story) {el("journal-status").textContent = "本文を入力してください。"; return;}
    if (file && (!ext || file.size > 5242880)) {
      el("journal-status").textContent = "5 MB 以下の JPEG・PNG・WebP を選んでください。"; return;
    }
    el("save").disabled = el("cancel").disabled = true;
    el("journal-status").textContent = "保存中…";
    const {token,signal,category} = ctx;
    try {
      let photo = null;
      if (file && !editing) {
        photo = crypto.randomUUID()+"."+ext;
        await request("/storage/v1/object/duo-photos/"+photo, {token,signal,method:"POST",body:file});
      }
      const path = "/rest/v1/memories" + (editing ? "?id=eq."+encodeURIComponent(editing) : "");
      await request(path, {token,signal,method:editing?"PATCH":"POST",
        body:editing ? {body:story} : {body:story,category,photo}});
      if (!signal.aborted) openSection(category);
    } catch {
      if (!signal.aborted) {
        el("journal-status").textContent = "保存を確認できませんでした。接続を確認してください。";
        el("save").disabled = el("cancel").disabled = false;
      }
    }
  });
})();
