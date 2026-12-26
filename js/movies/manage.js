import { $, node } from "./shelf.js";
import { host } from "../../shared/api.js";
const fields = {
  title: "日本語タイトル",
  english: "英語タイトル",
  originalTitle: "原題",
  chinese: "繁体中文",
  year: "公開年",
  release: "公開日",
  country: "製作国",
  duration: "上映時間（分）",
  genre: "ジャンル（カンマ区切り）",
  director: "監督",
  cast: "出演",
  overview: "あらすじ",
  poster: "ポスター URL",
  backdrop: "背景 URL",
};
const modal = $("editor");
function button(parent, text, click) {
  const b = node("button", text);
  b.type = "button";
  b.onclick = click;
  parent.append(b);
  return b;
}
function field(parent, label, value = "", type = "text") {
  const wrap = node("label", label),
    input = node(type === "textarea" ? "textarea" : "input");
  if (type !== "textarea") input.type = type;
  input.value = value ?? "";
  wrap.append(input);
  parent.append(wrap);
  return input;
}
async function fileData(file) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 2900000
  )
    throw Error("画像は JPEG / PNG / WebP、2.9 MB 以下です");
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}
export function manage(api, signal, all, reload) {
  const error = node("output");
  function page(title) {
    modal.replaceChildren();
    error.textContent = "";
    button(modal, "閉じる ×", () => modal.close());
    modal.append(node("h2", title), error);
    if (!modal.open) modal.showModal();
    modal.firstChild.focus();
    modal.scrollTop = 0;
  }
  async function write(path, method, body, id) {
    if (modal.inert) return;
    modal.inert = true;
    try {
      await api("/rest/v1/" + path, { method, body });
      if (signal.aborted) return;
      modal.close();
      $("sheet").close();
      await reload(id);
    } catch {
      error.textContent =
        "保存できません。重複または更新を確認し、再読み込みしてください。";
      modal.scrollTop = 0;
    } finally {
      modal.inert = false;
    }
  }
  function edit(m = {}, watch = false) {
    page(m.id ? "映画を編集" : "映画を追加");
    const form = node("form"),
      inputs = {},
      files = {},
      records = [],
      dates = node("div"),
      status = node("select");
    if (m.id && !m.tmdb_id && !watch)
      button(modal, "TMDB で不足情報を補う", () => search(m));
    modal.append(form);
    for (const [value, label] of [
      ["watchlist", "観たい映画"],
      ["watched", "鑑賞済み"],
    ])
      status.add(new Option(label, value));
    status.ariaLabel = "カテゴリー";
    status.value = watch ? "watched" : m.status || "watchlist";
    form.append(status, dates);
    function record(h = {}) {
      const date = field(dates, "鑑賞日", h.watched_on, "date"),
        memory = field(dates, "ふたりの思い出", h.memory, "textarea");
      records.push({ id: h.id, date, memory });
    }
    m.history?.forEach(record);
    if (watch) record();
    const more = button(form, "＋ 鑑賞日を追加", () => record());
    status.onchange = () => {
      const watched = status.value === "watched";
      dates.hidden = more.hidden = !watched;
      if (watched && !records.length) record();
    };
    status.onchange();
    const own = m.reviews?.find((r) => r.author === m.me);
    const rating = field(form, "私の評価（1〜5）", own?.rating, "number"),
      note = field(form, "私の感想", own?.note, "textarea");
    rating.min = 1;
    rating.max = 5;
    for (const [key, label] of Object.entries(fields)) {
      inputs[key] = field(
        form,
        label,
        key === "poster" && m.film ? m.film.poster : m[key],
        key === "overview"
          ? "textarea"
          : key === "release"
            ? "date"
            : ["year", "duration"].includes(key)
              ? "number"
              : "text",
      );
    }
    inputs.title.required = true;
    for (const [kind, label] of Object.entries({
      poster: "ポスター",
      cover: "VHS 表紙",
      spine: "VHS 背表紙",
    })) {
      const file = field(form, label, "", "file");
      file.accept = "image/jpeg,image/png,image/webp";
      const clear =
        m.art?.some((a) => a.kind === kind) &&
        field(form, label + "をリセット", "", "checkbox");
      files[kind] = { file, clear };
    }
    if (m.updated_at)
      form.append(
        node(
          "p",
          "更新　" +
            new Date(m.updated_at).toLocaleString("ja-JP", {
              timeZone: "Asia/Tokyo",
            }) +
            " JST",
        ),
      );
    form.append(node("button", "保存する"));
    if (m.id)
      button(form, "ゴミ箱へ", () => {
        if (confirm("ゴミ箱に移しますか？"))
          write("movies?id=eq." + m.id, "PATCH", {
            deleted_at: new Date().toISOString(),
          });
      });
    form.onsubmit = async (e) => {
      e.preventDefault();
      try {
        const film = Object.fromEntries(
          Object.entries(inputs).map(([k, v]) => [k, v.value.trim()]),
        );
        if (!film.title) throw Error("タイトルを入力してください");
        film.genre = film.genre
          .split(/[,、]/)
          .map((s) => s.trim())
          .filter(Boolean);
        for (const key of ["poster", "backdrop"])
          if (
            film[key] &&
            !/^(https:\/\/|images\/movie-posters\/)/.test(film[key])
          )
            throw Error("画像 URL を確認してください");
        if (
          all.some(
            (row) =>
              row.id !== m.id &&
              ((m.tmdb_id && m.tmdb_id === row.tmdb_id) ||
                (row.title === film.title && String(row.year) === film.year)),
          )
        )
          throw Error("登録済みです。ゴミ箱も確認してください");
        const history =
          status.value === "watched"
            ? records.map(({ date, memory, id }) => ({
                watched_on: date.value,
                memory: memory.value,
                id,
              }))
            : [];
        if (history.some((h) => !h.watched_on))
          throw Error("鑑賞日を選んでください");
        const art = {};
        for (const [k, { file, clear }] of Object.entries(files)) {
          if (file.files.length) art[k] = await fileData(file.files[0]);
          else if (clear?.checked) art[k] = "";
        }
        if (signal.aborted) return;
        const payload = {
          film,
          history,
          art,
          status: status.value,
          id: m.id || crypto.randomUUID(),
          version: m.updated_at,
          tmdb_id: m.tmdb_id,
        };
        if (own || rating.value || note.value)
          Object.assign(payload, {
            rating: rating.value || null,
            note: note.value,
          });
        await write("rpc/save_movie", "POST", { payload }, payload.id);
      } catch (e) {
        error.textContent = e.message;
        modal.scrollTop = 0;
      }
    };
  }
  function trash() {
    page("ゴミ箱");
    const deleted = all.filter((m) => m.deleted_at);
    if (!deleted.length) modal.append(node("p", "ゴミ箱は空です"));
    for (const m of deleted) {
      modal.append(node("h3", m.title));
      const path = "movies?id=eq." + m.id + "&deleted_at=not.is.null";
      button(modal, "復元", () =>
        write(path, "PATCH", { deleted_at: null }, m.id),
      );
      button(modal, "完全に削除", () => {
        if (
          confirm(m.title + " を削除しますか？") &&
          confirm("半券と二人の感想も消えます。元に戻せません。")
        )
          write(path, "DELETE");
      });
    }
  }
  function search(existing) {
    page("映画を追加");
    const q = field(modal, "TMDB　/　日本語・English・繁體中文", "", "search"),
      results = node("div");
    q.maxLength = 120;
    q.focus();
    button(modal, "手動で入力", () => {
      cancel();
      edit(existing);
    });
    modal.append(
      results,
      node(
        "p",
        "This product uses the TMDB API but is not endorsed or certified by TMDB.",
      ),
    );
    const logo = node("a");
    logo.href = "https://www.themoviedb.org/";
    const img = new Image();
    img.alt = "TMDB";
    img.src =
      "https://www.themoviedb.org/assets/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg";
    logo.append(img);
    modal.append(logo);
    let timer, ctrl;
    function cancel() {
      clearTimeout(timer);
      ctrl?.abort();
    }
    modal.addEventListener("close", cancel, { once: true });
    signal.addEventListener("abort", cancel, { once: true });
    async function run(body) {
      cancel();
      ctrl = new AbortController();
      const current = ctrl;
      results.textContent = "検索中…";
      try {
        const token = JSON.parse(
          sessionStorage.getItem("dear-yuuka:auth:" + host),
        ).token;
        const res = await fetch(host + "/functions/v1/tmdb-proxy", {
          method: "POST",
          headers: {
            apikey: window.duoConfig.key,
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
          signal: ctrl.signal,
        });
        if (!res.ok)
          throw Error(
            res.status === 429
              ? "少し待って再検索してください"
              : "TMDB に接続できません。手動で入力できます",
          );
        const data = await res.json();
        if (current.signal.aborted) return;
        if (body.action === "details") {
          if (!existing) return edit(data);
          const merged = { ...existing, tmdb_id: data.tmdb_id };
          for (const key of Object.keys(fields))
            if (!merged[key] && data[key]) merged[key] = data[key];
          return edit(merged);
        }
        results.textContent = data.length ? "" : "該当する映画はありません";
        for (const m of data) {
          const b = button(results, m.title + "　" + (m.year || ""), () =>
            run({ action: "details", tmdb_id: m.tmdb_id }),
          );
          if (m.poster) {
            const poster = new Image();
            poster.alt = "";
            poster.loading = "lazy";
            poster.src = m.poster;
            b.prepend(poster);
          }
        }
      } catch (e) {
        if (!current.signal.aborted) results.textContent = e.message;
      }
    }
    q.oninput = () => {
      cancel();
      results.replaceChildren();
      if (q.value.trim())
        timer = setTimeout(
          () => run({ action: "search", query: q.value }),
          350,
        );
    };
    if (existing) {
      q.value = existing.title;
      q.oninput();
    }
  }
  return { edit, trash, search };
}
