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
| [回憶列表與編輯視窗](memories/) | [HTML](memories/memories.html) | [CSS](memories/memories.css) | [JS](memories/memories.js) |

- **換首頁照片**　用同名的 PNG 取代 [home/cover.png](home/cover.png)。如果改用其他檔名，請一併更新 [首頁 HTML](home/home.html) 的圖片路徑。
- **改播放清單**　歌曲放在 [audio](player/audio/)，封面放在 [covers](player/covers/)。歌名、順序和檔案路徑都在 [player.js](player/player.js) 的 `tracks`。
- **改會員顯示名稱**　在 [account.js](account/account.js) 搜尋目前的名字。頭像請登入網站後再更換。
- **改共用視窗**　登入、會員與回憶視窗共用的按鈕、輸入框和背景在 [shared/dialogs.css](shared/dialogs.css)。

## 回憶分類

點下面的分類就能編輯各自的 `card.html`。卡片的英文和日文名稱在 `memory-name` 和 `memory-japanese`，側欄日文在 `data-menu-label`，圖示在 `data-lucide`。請保留 `data-collection`，網站靠它找到原本的回憶。

| | | |
| --- | --- | --- |
| [照片](memories/photos/card.html) | [插畫與禮物](memories/illustrations/card.html) | [電影](memories/movies/card.html) |
| [遊戲](memories/games/card.html) | [紀念日](memories/important-days/card.html) | [生活小事](memories/little-things/card.html) |
| [音樂回憶](memories/music/card.html) | [信件](memories/letters/card.html) | [去過的地方](memories/places/card.html) |
| [時間軸](memories/timeline/card.html) | [美食](memories/food/card.html) | [願望清單](memories/wishlist/card.html) |

要改首頁卡片順序，請在 [categories.html](memories/categories.html) 移動對應的整行。側欄順序在 [navigation.html](navigation/navigation.html)。所有分類共用同一個回憶視窗，新增、編輯和照片上傳只需改 [memories.js](memories/memories.js) 一次。

## 在 GitHub 修改與發布

1. 點上面的檔案，再點鉛筆或選單中的 **Edit file**。
2. 修改後點 **Commit changes**，確認更動已存入 `main`。
3. 等 [GitHub Actions](https://github.com/awenwen7/dear-my-beloved-yuuka/actions) 的 Pages 發布完成，再重新整理網站。

根目錄的 [index.html](index.html) 保留原本的網址。GitHub Pages 會透過 Jekyll 自動把 [首頁](home/home.html) 和各區塊組成完整網頁。`include_relative` 路徑從專案根目錄開始。請保留 [_config.yml](_config.yml)，不要加入 `.nojekyll`。直接在手機或電腦開啟原始 HTML 檔案只會看到部分內容。

**隱私提醒**　這個 GitHub 專案是公開的。私人回憶、會員照片和日期透過 Supabase 取得。請勿上傳私人內容、密碼或管理金鑰。[連線設定](shared/config.js) 只使用專案網址與 Publishable key。
