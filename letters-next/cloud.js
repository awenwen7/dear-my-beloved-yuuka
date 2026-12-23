import "../navigation/navigation.js?v=book1";
import "../about/about.js";
import "../shared/dialogs.js";
import { onMembership } from "../login/login.js?v=book1";
import { mount } from "./letters.js";

onMembership(async (api, signal) => {
  const root = document.querySelector("#private"),
    status = document.querySelector("#letter-status");
  let timer,
    version,
    checking = false,
    generation = 0;
  const paths = {
    letters: "/rest/v1/duo_letters",
    assets: "/rest/v1/letter_assets",
  };
  const valid = (k) => /^[a-f0-9]{64}\.webp(\.thumb)?$/.test(k);
  const get = (k) => {
    if (!valid(k)) throw Error();
    return api("/storage/v1/object/authenticated/letter-paper/" + k, {
      binary: true,
    });
  };
  async function put(k, blob) {
    if (!valid(k) || blob.type !== "image/webp" || blob.size > 20971520)
      throw Error();
    try {
      await api("/storage/v1/object/letter-paper/" + k, {
        method: "POST",
        body: blob,
      });
    } catch {
      // A retry may find a previously committed, immutable object.
      const existing = await get(k);
      if (existing.size !== blob.size) throw Error();
      const a = new Uint8Array(await blob.arrayBuffer()),
        b = new Uint8Array(await existing.arrayBuffer());
      if (!a.every((v, i) => v === b[i])) throw Error();
    }
  }
  async function all(path) {
    const rows = [];
    while (true) {
      const page = await api(
        path + "?order=id&limit=250&offset=" + rows.length,
      );
      if (!page.length) return rows;
      rows.push(...page);
    }
  }
  async function stamp() {
    const v = await api("/rest/v1/rpc/letter_version");
    if (!Array.isArray(v) || v.length !== 2) throw Error();
    return JSON.stringify(v);
  }
  async function snapshot(before) {
    const [letters, assets] = await Promise.all([
      all(paths.letters),
      all(paths.assets),
    ]);
    if (before !== (await stamp())) throw Error();
    return { letters, assets };
  }
  signal.addEventListener(
    "abort",
    () => {
      clearInterval(timer);
      root.hidden = true;
      root.replaceChildren();
      status.textContent = "";
    },
    { once: true },
  );
  try {
    const [{ slot }] = await api("/rest/v1/duo_members?select=slot");
    if (![1, 2].includes(slot)) throw Error();
    version = await stamp();
    const initial = await snapshot(version);
    signal.throwIfAborted();
    root.replaceChildren(
      document.querySelector("#content").content.cloneNode(true),
    );
    root.hidden = false;
    const ui = mount(
      initial,
      {
        slot,
        remote: true,
        get,
        put,
        async save(next, kind, rows, operation) {
          generation++;
          if (rows.some((r) => r.owner !== slot)) throw Error();
          const m = rows[0];
          if (!m.updated_at) {
            if (rows.length !== 1 || operation !== "save") throw Error();
            const {
              id,
              sender,
              recipient,
              title,
              day,
              body,
              env,
              paper,
              wax,
              seal = "heart",
              font,
              name,
              design,
              star,
            } = m;
            await api(paths[kind], {
              method: "POST",
              body:
                kind === "letters"
                  ? {
                      id,
                      sender,
                      recipient,
                      title,
                      day,
                      body,
                      env,
                      paper,
                      wax,
                      seal,
                      font,
                    }
                  : { id, name, design, star },
            });
          } else {
            await api("/rest/v1/rpc/letter_change", {
              method: "POST",
              body: { kind, operation, items: rows },
            });
          }
          // The write succeeded. A failed refresh must not duplicate a new letter.
          version = null;
          try {
            const stampBefore = await stamp();
            Object.assign(next, await snapshot(stampBefore));
            version = stampBefore;
            status.textContent = "";
          } catch {
            if (!signal.aborted)
              status.textContent = "保存済みです。再同期を待っています。";
          }
        },
      },
      signal,
    );
    async function poll() {
      if (signal.aborted || document.hidden || checking || !ui.ready()) return;
      checking = true;
      const start = generation;
      try {
        const latest = await stamp();
        if (latest !== version) {
          const fresh = await snapshot(latest);
          if (signal.aborted || start !== generation || !ui.ready()) return;
          ui.replace(fresh);
          version = latest;
        }
        if (!signal.aborted) status.textContent = "";
      } catch {
        if (!signal.aborted)
          status.textContent = "同期を再試行します。接続を確認してください。";
      } finally {
        checking = false;
      }
    }
    timer = setInterval(poll, 30000);
    for (const event of ["focus", "online", "pageshow"])
      window.addEventListener(event, poll, { signal });
    document.addEventListener("visibilitychange", poll, { signal });
  } catch {
    if (!signal.aborted)
      status.textContent =
        "読み込めませんでした。接続を確認して再読み込みしてください。";
  }
});
