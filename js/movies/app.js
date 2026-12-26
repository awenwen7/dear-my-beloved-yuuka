import { onMembership } from "../../login/login.js?v=book1";
import { $, shelf } from "./shelf.js";
import { detail } from "./detail.js";
import { manage } from "./manage.js";
lucide.createIcons();
const legacy = movies.map((m, i) => ({
  ...m,
  number: i + 1,
  status: m.watchedDate ? "watched" : "watchlist",
  history: m.watchedDate
    ? [{ watched_on: m.watchedDate.replaceAll(".", "-") }]
    : [],
}));
let all = legacy,
  filter = 0,
  tools;
const rack = shelf((m, cover) => detail(m, cover, tools?.edit));
// Search aliases for legacy records that predate translated title fields.
const aliases = {
  "robot-dreams": "再見機器人 機器人之夢",
  "look-back": "驀然回首",
  intouchables: "逆轉人生 觸不可及",
  "society-of-the-snow": "絕地盟約 La sociedad de la nieve",
  "happy-death-day": "忌日快樂",
  incantation: "咒",
  "the-bucket-list": "一路玩到掛",
  "green-book": "幸福綠皮書",
  "the-shawshank-redemption": "刺激1995 月黑高飛",
  sing: "歡樂好聲音 星夢動物園",
  "happy-death-day-2u": "祝你忌日快樂",
  "sing-2": "歡樂好聲音2 星夢動物園2",
  "last-christmas": "去年聖誕節",
  "the-map-of-tiny-perfect-things": "小確幸地圖",
  "the-last-10-years": "餘命10年",
  "night-at-the-museum": "博物館驚魂夜 翻生侏羅館",
  chef: "五星主廚快餐車",
  abigail: "噬血芭蕾",
  "all-quiet-on-the-western-front": "西線無戰事 Im Westen nichts Neues",
  "the-menu": "五星饗魘 五腥級盛宴 餐單",
};
const search = $("movie-search");
const normalize = (value) =>
  String(value ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .trim();
search.addEventListener("input", () => show());
function show(id = rack.current()?.id) {
  const query = normalize(search.value);
  $("empty").textContent = query
    ? "該当する映画がありません　＋ 映画を追加"
    : "まだ映画がありません　＋ 映画を追加";

  rack.set(
    all.filter(
      (m) =>
        !m.deleted_at &&
        (!filter || m.status === ["", "watched", "watchlist"][filter]) &&
        (!query ||
          [
            m.title,
            m.english,
            m.originalTitle,
            m.chinese,
            aliases[m.legacy_id ?? m.id],
            ...Object.values(m.titles ?? {}),
          ].some((title) => normalize(title).includes(query))),
    ),
    id,
  );
}
const buttons = [...$("filters").children];
buttons.forEach(
  (b, i) =>
    (b.onclick = () => {
      filter = i;
      buttons.forEach((el, j) => el.setAttribute("aria-pressed", i === j));
      $("filters").style.setProperty("--offset", i * 100 + "%");
      show();
    }),
);
function reset() {
  search.value = "";
  tools = null;
  all = legacy;
  $("editor").inert = false;
  for (const id of ["sheet", "editor"]) {
    $(id).close();
    $(id).replaceChildren();
  }
  $("sync").textContent = "公開アーカイブ　/　ログインで共同管理";
  buttons[0].click();
}
reset();
function action(fn) {
  if (tools) return fn(tools);
  if (!document.body.classList.contains("member")) $("member-toggle").click();
  else $("sync").textContent = "共有庫に接続できません。設定をご確認ください";
}
$("add").onclick = $("empty").onclick = () => action((t) => t.search());
$("edit").onclick = () => action((t) => t.edit(rack.current()));
$("trash").onclick = () => action((t) => t.trash());
onMembership((api, signal) => {
  let prev = "",
    serial = 0;
  async function load(id) {
    const seq = ++serial;
    try {
      const { id: me } = await api("/auth/v1/user");
      const rows = [];
      for (;;) {
        const page = await api(
          "/rest/v1/movies?select=*,history:movie_watch_history(*),reviews:movie_reviews(*),art:movie_art(id,kind,updated_at)&order=number&limit=100&offset=" +
            rows.length,
        );
        rows.push(...page);
        if (page.length < 100) break;
      }
      const key = JSON.stringify(rows);
      if (signal.aborted || seq !== serial) return;
      if (!id && document.querySelector("#sheet[open],#editor[open]")) return;
      if (key !== prev) {
        const fresh = rows.map((r) => ({
          ...r.film,
          ...r,
          me,
          history: r.history.sort((a, b) =>
            a.watched_on.localeCompare(b.watched_on),
          ),
        }));
        if (signal.aborted || seq !== serial) return;
        for (const m of fresh) {
          if (!m.art.length) continue;
          let task;
          m.loadArt = () =>
            (task ??= api(
              "/rest/v1/movie_art?select=kind,src&movie_id=eq." + m.id,
            )
              .then((items) => {
                if (signal.aborted) return;
                for (const a of items)
                  if (["poster", "cover", "spine"].includes(a.kind))
                    m[a.kind] = a.src;
                m.loadArt = null;
              })
              .catch(() => {
                task = null;
                throw Error("画像を取得できません");
              }));
        }
        all = fresh;
        prev = key;
        tools = manage(api, signal, all, load);
        if (id) {
          search.value = "";
          buttons[0].click();
        }
        show(id);
      }
      $("sync").textContent =
        "共有中　/　" +
        new Date().toLocaleTimeString("ja-JP", { timeZone: "Asia/Tokyo" }) +
        " JST";
    } catch {
      if (!signal.aborted)
        $("sync").textContent =
          "同期できません　/　" +
          (tools ? "再試行中" : "公開アーカイブを表示中");
    }
  }
  const timer = setInterval(() => {
    if (!document.hidden && !document.querySelector("dialog[open]")) load();
  }, 20000);
  signal.addEventListener("abort", () => {
    clearInterval(timer);
    reset();
  });
  load();
});
