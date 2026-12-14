# Dear My Beloved Yuuka

[開啟網站](https://awenwen7.github.io/dear-my-beloved-yuuka/) · [查看發布進度](https://github.com/awenwen7/dear-my-beloved-yuuka/actions)

## 我要改哪裡？

點功能名稱就能開啟資料夾。要改文字、顏色或按鈕的動作，也可以直接點表格中的檔案。

| 功能 | 文字與結構 | 顏色與排版 | 互動與邏輯 |
| --- | --- | --- | --- |
| [首頁](home/) | [HTML](home/home.html) | [CSS](home/home.css) | [JS](home/home.js) |
| [導覽列、側欄與語言選單](navigation/) | [HTML](navigation/navigation.html) | [CSS](navigation/navigation.css) | [JS](navigation/navigation.js) |
| [關於我們](about/) | [HTML](about/about.html) | [CSS](about/about.css) | [JS](about/about.js) |
| [音樂播放器](player/) | [HTML](player/player.html) | [CSS](player/player.css) | [JS](player/player.js) |
| [相遇時間與倒數](days/) | [HTML](days/days.html) | [CSS](days/days.css) | [JS](days/days.js) |
| [大阪天氣](weather/) | [HTML](weather/weather.html) | [CSS](weather/weather.css) | [JS](weather/weather.js) |
| [會員登入](login/) | [HTML](login/login.html) | [CSS](login/login.css) | [JS](login/login.js) |
| [會員資料與頭像](account/) | [HTML](account/account.html) | [CSS](account/account.css) | [JS](account/account.js) |
| [首頁回憶卡片](memories/) | [HTML](memories/categories.html) | [CSS](memories/memories.css) | [連結](navigation/navigation.html) |
| [私人分頁](memories/) | [HTML](memories/page.html) | [CSS](memories/page.css) | [列表](memories/page.js) · [表單](memories/entries.js) |
| [小日常拼貼](memories/little-things/) | [HTML](memories/little-things/entry.html) | [CSS](memories/little-things/editor.css) | [編輯](memories/little-things/editor.js) · [繪圖](memories/little-things/draw.js) |

- **換首頁照片**　用同名的 PNG 取代 [home/cover.png](home/cover.png)。如果改用其他檔名，請一併更新 [首頁 HTML](home/home.html) 的圖片路徑。
- **改播放清單**　歌曲放在 [audio](player/audio/)，封面放在 [covers](player/covers/)。歌名、順序和檔案路徑都在 [player.js](player/player.js) 的 `tracks`。
- **改會員顯示名稱**　在 [account.js](account/account.js) 搜尋目前的名字。頭像請登入網站後再更換。
- **改共用視窗**　登入和會員視窗共用的按鈕、輸入框和背景在 [shared/dialogs.css](shared/dialogs.css)。

## 回憶分類

首頁和側欄會直接打開所選頁面。六個原有分類頁已複製到這個專案，圖片、音樂和遊戲子頁都使用本專案的檔案。登入新版後，點頭像 → **ふたりの記録**，可開啟每一類的雙人私人紀錄。網站不會把私人紀錄寫回舊站。

| 分類 | 首頁按鈕開啟 | 修改卡片 | 修改私人紀錄 |
| --- | --- | --- | --- |
| 照片 | [新版](https://awenwen7.github.io/dear-my-beloved-yuuka/photos.html) | [卡片](memories/photos/card.html) | [分頁](photos.html) · [內容](memories/photos/entry.html) |
| 插畫與禮物 | [新版](https://awenwen7.github.io/dear-my-beloved-yuuka/illustrations.html) | [原頁](illustrations.html) · [卡片](memories/illustrations/card.html) | [分頁](records-illustrations.html) · [內容](memories/illustrations/entry.html) |
| 電影 | [新版](https://awenwen7.github.io/dear-my-beloved-yuuka/movies.html) | [原頁](movies.html) · [卡片](memories/movies/card.html) | [分頁](records-movies.html) · [內容](memories/movies/entry.html) |
| 遊戲 | [新版](https://awenwen7.github.io/dear-my-beloved-yuuka/games.html) | [原頁](games.html) · [卡片](memories/games/card.html) | [分頁](records-games.html) · [內容](memories/games/entry.html) |
| 紀念日 | [新版](https://awenwen7.github.io/dear-my-beloved-yuuka/important-days.html) | [原頁](important-days.html) · [卡片](memories/important-days/card.html) | [分頁](records-important-days.html) · [內容](memories/important-days/entry.html) |
| 生活小事 | [新版](https://awenwen7.github.io/dear-my-beloved-yuuka/little-things.html) | [卡片](memories/little-things/card.html) | [分頁](little-things.html) · [內容](memories/little-things/entry.html) |
| 音樂回憶 | [新版](https://awenwen7.github.io/dear-my-beloved-yuuka/music.html) | [原頁](music.html) · [卡片](memories/music/card.html) | [分頁](records-music.html) · [內容](memories/music/entry.html) |
| 信件 | [新版](https://awenwen7.github.io/dear-my-beloved-yuuka/letters.html) | [卡片](memories/letters/card.html) | [分頁](letters.html) · [內容](memories/letters/entry.html) |
| 去過的地方 | [新版](https://awenwen7.github.io/dear-my-beloved-yuuka/places.html) | [原頁](places.html) · [卡片](memories/places/card.html) | [分頁](records-places.html) · [內容](memories/places/entry.html) |
| 時間軸 | [新版](https://awenwen7.github.io/dear-my-beloved-yuuka/timeline.html) | [卡片](memories/timeline/card.html) | [分頁](timeline.html) · [內容](memories/timeline/entry.html) |
| 美食 | [新版](https://awenwen7.github.io/dear-my-beloved-yuuka/food.html) | [卡片](memories/food/card.html) | [分頁](food.html) · [內容](memories/food/entry.html) |
| 願望清單 | [新版](https://awenwen7.github.io/dear-my-beloved-yuuka/wishlist.html) | [卡片](memories/wishlist/card.html) | [分頁](wishlist.html) · [內容](memories/wishlist/entry.html) |

- 卡片的英文和日文名稱在 `memory-name` 和 `memory-japanese`，側欄日文在 `data-menu-label`，圖示在 `data-lucide`。請保留 `data-collection` 與分頁檔案中的 `section`。
- 首頁卡片順序在 [categories.html](memories/categories.html)。換連結或名稱時，請一併更新 [導覽列](navigation/navigation.html) 及 [會員選單](account/account.html) 的對應項目。
- 原版分類頁的檔案用原本的名稱，對應的會員紀錄另外使用 `records-` 開頭的 HTML。編輯區在各分類資料夾的 `entry.html`，各頁共用會員驗證與資料讀寫。原本儲存的文字和照片仍能在對應分類查看。

## 搬入的原始頁面

[遊戲子頁](games/)、[動物森友會](animal-crossing.html)、[Splatoon](splatoon.html)、[樣式](css/)、[程式](js/)、[圖片與影片](images/)、[音樂](music/) 均在本專案。原站沒有 Sky、朋友收藏和「其他」的獨立 HTML，這三張卡片會開啟私人遊戲紀錄。

## 小日常拼貼

1. 打開 [Little Things](https://awenwen7.github.io/dear-my-beloved-yuuka/little-things.html)，用已加入雙人名單的帳號登入。第一次由其中一人選取 V36 原始 ZIP 或解壓縮後的 HTML（也可留空，從舊站讀取），輸入舊筆記密碼，點 **引き継ぐ・匯入原筆記**。之後兩名會員登入後，**ノート** 會直接開啟原稿。點 **全画面で読む** 即可全螢幕閱讀。
2. 點 **コラージュ** 開啟拼貼編輯器，用 **写真** 加照片、**メモ** 寫字、**素材** 加貼紙、**背景** 換紙色。每頁上限 16 個圖層，預設有 3 個可移除的裝飾。
3. 拖曳移動，或從 **レイヤー** 選取被蓋住的物件。**大きさ** 控制縮放，**回転** 控制角度，**背面** 與 **前面** 調整圖層順序。
4. 點 **ふたりに保存** 才會寫入私人相簿。在 **作品** 分頁，登入的兩人都可點 **このページを編集** 接著修改。為避免覆蓋，請輪流編輯同一份作品。
5. **HTML 書き出し** 下載包含拼貼成品的獨立網頁，適合離線觀看。檔案本身沒有密碼，持有者可直接看見照片與筆記。請妥善保管，不要放進公開儲存庫。

首次匯入會在本機核對原稿版本，之後從私人資料庫開啟。[閱讀器](notebook/) 沿用原稿排版。新拼貼沿用 V36 的方格紙、紙張比例與活頁夾樣式，舊作品維持原尺寸。新拼貼另外儲存，不會覆寫原稿。首次匯入只在瀏覽器使用舊密碼，加密筆記與筆記專用金鑰由 Supabase 的雙人成員權限保護。請勿公開 memories 資料表或刪除筆記金鑰紀錄。

## 在 GitHub 修改與發布

1. 點上面的檔案，再點鉛筆或選單中的 **Edit file**。
2. 修改後點 **Commit changes**，確認更動已存入 `main`。
3. 等 [GitHub Actions](https://github.com/awenwen7/dear-my-beloved-yuuka/actions) 的 Pages 發布完成，再重新整理網站。

根目錄的 [index.html](index.html) 保留原本的網址。GitHub Pages 會透過 Jekyll 自動把 [首頁](home/home.html) 和各區塊組成完整網頁。`include_relative` 路徑從專案根目錄開始。請保留 [_config.yml](_config.yml)，不要加入 `.nojekyll`。直接在手機或電腦開啟原始 HTML 檔案只會看到部分內容。

**隱私提醒**　這個 GitHub 專案是公開的。私人回憶、會員照片和日期透過 Supabase 取得。請勿上傳私人內容、密碼或管理金鑰。[連線設定](shared/config.js) 只使用專案網址與 Publishable key。
