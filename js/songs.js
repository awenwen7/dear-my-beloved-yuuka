// 音楽ページの曲順。id は曲ごとに固有の値を使い、パスは music.html を基準に指定。
const tracks = [
  {
    title: "踊り子",
    artist: "Vaundy",
    src: "music/踊り子.mp3",
    cover: "images/music-covers/odori-ko.webp",
    type: "vocal",
    language: "ja",
    id: "odori-ko",
    album: "踊り子 - Single",
    year: 2021,
  },
  {
    title: "金木犀の夜",
    artist: "きのこ帝国",
    src: "music/金木犀の夜.mp3",
    cover: "images/music-covers/kinmokusei.webp",
    type: "vocal",
    language: "ja",
    id: "kinmokusei",
    album: "タイム・ラプス",
    year: 2018,
  },
  {
    title: "21",
    artist: "Gracie Abrams",
    src: "music/21.mp3",
    cover: "images/music-covers/21.webp",
    type: "vocal",
    language: "en",
    id: "21",
    album: "minor",
    year: 2020,
  },
  {
    title: "her",
    artist: "JVKE",
    src: "music/her.mp3",
    cover: "images/music-covers/her.webp",
    type: "vocal",
    language: "en",
    id: "her",
    album: "her - Single",
    year: 2024,
  },
  {
    title: "梅雨",
    artist: "ゲシュタルト乙女",
    src: "music/梅雨.mp3",
    cover: "images/music-covers/tsuyu.webp",
    type: "vocal",
    language: "ja",
    id: "tsuyu",
    album: "梅雨 - Single",
    year: 2025,
  },
  {
    title: "Credits",
    artist: "Splatoon Raiders OST",
    src: "music/Credits Splatoon Raiders OST.mp3",
    cover: "images/music-covers/splatoon-raiders.webp",
    type: "instrumental",
    language: "none",
    id: "splatoon-raiders",
    album: "Splatoon Raiders OST",
    year: 2026,
  },
  {
    title: "Light song",
    artist: "haruka nakamura",
    src: "music/Light song.mp3",
    cover: "images/music-covers/look-back.webp",
    type: "vocal",
    language: "en",
    id: "look-back",
    album: "劇場アニメ ルックバック オリジナルサウンドトラック",
    year: 2024,
  },
  {
    title: "September",
    artist: "Earth, Wind & Fire",
    src: "music/September.mp3",
    cover: "images/music-covers/september.webp",
    type: "vocal",
    language: "en",
    id: "september",
    album: "The Best of Earth, Wind & Fire, Vol. 1",
    year: 1978,
  },
];

// _tools/music/lyrics.cjs が確認したファイルだけを読み込む。
const lyricIndex = {
  "21": {
    "files": []
  },
  "odori-ko": {
    "files": []
  },
  "kinmokusei": {
    "files": []
  },
  "her": {
    "files": []
  },
  "tsuyu": {
    "files": []
  },
  "look-back": {
    "files": []
  },
  "september": {
    "files": []
  }
};
for (const song of tracks) {
  if (song.type === "instrumental") {
    song.lyrics = null;
    continue;
  }
  const { files, revision } = lyricIndex[song.id] || { files: [] };
  song.lyrics = { revision };
  for (const key of files) song.lyrics[key] = `music/lyrics/${song.id}/${key}.lrc`;
}
