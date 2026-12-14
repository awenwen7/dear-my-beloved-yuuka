(() => {
  const bgm = document.getElementById('bgm');
  const bgmToggle = document.getElementById('bgm-toggle');

  if (bgm && bgmToggle) {
    const syncBgm = () => {
      bgmToggle.setAttribute('aria-pressed', String(!bgm.paused && !bgm.error));
    };

    ['play', 'pause', 'ended', 'error'].forEach(event => {
      bgm.addEventListener(event, syncBgm);
    });

    bgmToggle.addEventListener('click', async () => {
      if (bgm.paused) {
        try {
          await bgm.play();
        } catch {
          syncBgm();
        }
      } else {
        bgm.pause();
      }
    });

    syncBgm();
  }

  const albums = [
    {
  name: 'ウェンウェンのスケッチブック',
  theme: 'ribbons',
  label: 'Spring',
  cover: 'images/illustrations/notebook01.webp',
  colors: ['#c0d2df', '#637f93', '#8daabc'],
  pages: ['୨୧✧⋆♡2024♡⋆✧୨୧\nふたりの物語のはじまり',
          '୨୧✧⋆♡2024♡⋆✧୨୧\n初めて祝った誕生日',
          '୨୧✧⋆♡2024♡⋆✧୨୧\n三人のハロウィン',
          '୨୧✧⋆♡2024♡⋆✧୨୧\nℳ𝑒𝓇𝓇𝓎𝒞𝒽𝓇𝒾𝓈𝓉𝓂𝒶𝓈𐂂',
          '୨୧✧⋆♡2024♡⋆✧୨୧\nランダム武器大会',
          '୨୧✧⋆♡2025♡⋆✧୨୧\nバレンタイン',
          '୨୧✧⋆♡2025♡⋆✧୨୧\nバレンタイン',
          '୨୧✧⋆♡2025♡⋆✧୨୧\nホワイトデー',
          '୨୧✧⋆♡2025♡⋆✧୨୧\nホワイトデー',
          '୨୧✧⋆♡2025♡⋆✧୨୧\n5月20日',
          '୨୧✧⋆♡2025♡⋆✧୨୧\nふたりの記念日',
          '୨୧✧⋆♡2025♡⋆✧୨୧\nふたりの記念日',
          '୨୧✧⋆♡2025♡⋆✧୨୧\nふたりの記念日',
          '୨୧✧⋆♡2025♡⋆✧୨୧\n七夕',
          '୨୧✧⋆♡2025♡⋆✧୨୧\n優花優花の誕生日',
          '୨୧✧⋆♡2025♡⋆✧୨୧\nハロウィン',
          '୨୧✧⋆♡2025♡⋆✧୨୧\nクリスマス',
          '୨୧✧⋆♡2025♡⋆✧୨୧\nクリスマス',
          '୨୧✧⋆♡2026♡⋆✧୨୧\nバレンタイン',
          '୨୧✧⋆♡2026♡⋆✧୨୧\n出会って600日目',
          '୨୧✧⋆♡2026♡⋆✧୨୧\nホワイトデー' ],
  art: ['images/illustrations/2024-first-illustration.png',
        'images/illustrations/2024-birthday.png',
        'images/illustrations/2024-halloween.png',
        'images/illustrations/2024-christmas.png',
        'images/illustrations/ランダム武器大会のイラスト.jpg',
        'images/illustrations/2025-valentine day1.png',
        'images/illustrations/2025-valentine day2.png',
        'images/illustrations/2025-white day1.png',
        'images/illustrations/2025-white day2.png',
        'images/illustrations/2025-520day.png',
        'images/illustrations/anniversaries1.png',
        'images/illustrations/anniversaries2.png',
        'images/illustrations/anniversaries3.png',
        'images/illustrations/2025-たなばた.png',
        'images/illustrations/2025-birthday.png',
        'images/illustrations/2025-halloween.png',
        'images/illustrations/2025-christmas1.png',
        'images/illustrations/2025-christmas2.png',
        'images/illustrations/2026-valentine day.png',
        'images/illustrations/600day.png',
        'images/illustrations/2026-white day.png' ],
  videos: ['', 'images/illustrations/2024-birthday.mp4', '', ''],
  memories: ['優花優花と連絡先を交換して、友達になってから初めて描いた絵。夏休みの間、ずっと一緒に過ごしてくれた優花優花に、ありがとうの気持ちを込めて描いた一枚。優花のおかげでpeachとも出会い、三人でたくさんの思い出をつくることができた。今でも大切な、あの夏の思い出。',
             '連絡先を交換したばかりの頃、優花優花のXのIDを見て、誕生日がいつか当てたんだ！ʕ ◦`꒳´◦ʔ誕生日まであと一週間もなかったから、短いアニメーションを作ってお祝いしたよ。あの頃はまだ毎日メッセージを送り合うほどじゃなかったから、いきなりお祝いしたらびっくりさせちゃうかな、距離を縮めすぎって思われないかなって、送る前はちょっとドキドキしてた(๑•́︿•̀๑)でもでも、楽しくお祝いできて、本当によかった！ 優花優花ありがとうね！！♡⋆˙✩( ⸝⸝⸝^ ^)(> <⸝⸝⸝ )✩˙⋆♡',
             'スプラトゥーンのグランドフェスが終わってから、初めて一緒に参加したフェス🎃🍬(´∀`)ノ🍬🎃！！当時、ゲームニュースでハロウィンのギアがたくさん配布されていたので、優花優花とpeachにどのギアが一番好きか聞いてみた。꒰⁠⑅⁠ᵕ⁠༚⁠ᵕ⁠꒱⁠˖⁠♡˖⁠꒰⁠ᵕ⁠༚⁠ᵕ⁠⑅⁠꒱',
             '']
},
    {
      name: '優花優花のスケッチブック',
      theme: 'silver',
      label: 'Birthday',
      cover: 'images/illustrations/notebook02.webp',
      colors: ['#cfdae0', '#70848e', '#b7c8d2'],
      pages: ['誕生日のイラスト', '誕生日のプレゼント', 'バースデーカード', '誕生日の記録'],
      memories: ['', '', '', '']
    },
    {
      name: '冬のスケッチ',
      theme: 'flowers',
      label: 'Winter',
      cover: 'images/illustrations/notebook03.webp',
      colors: ['#b9d2e2', '#52768f', '#7da5c0'],
      pages: ['冬の空', '冬のスケッチ', 'あたたかい日', '冬の思い出'],
      memories: ['', '', '', '']
    },
    {
      name: '記念日',
      theme: 'stripes',
      label: 'Anniversary',
      cover: 'images/illustrations/notebook04.webp',
      colors: ['#cbdbe5', '#52677f', '#9cb5c7'],
      pages: ['記念日のイラスト', '記念日の贈りもの', 'ふたりのカード', '記念日の記録'],
      memories: ['', '', '', '']
    },
    {
      name: 'スマホの絵',
      theme: 'phone',
      label: 'Our drawings',
      phone: true,
      colors: ['#bed3e1', '#476577', '#83a5bd'],
      pages: ['ふたりで描いた絵', 'スマホのお絵描き', '小さなスケッチ', 'ふたりの作品'],
      memories: ['', '', '', '']
    }
  ];

  // 可在各本畫冊的資料中加入 cover: 'images/cover.webp'
  // 每頁可在 memories 陣列中填入註記，順序與 pages 相同。可用 \n 換行。
  // 以及 art: ['images/page-1.webp', '', '', '']。空字串代表空白頁。

  const find = selector => document.querySelector(selector);
  const track = find('.album-track');
  if (!track) return;

  const reader = find('.album-reader');
  const book = find('.album-book');
  const lid = find('.book-lid');
  const left = find('.left-leaf');
  const right = find('.right-leaf');
  const leftFolio = find('.folio-left .leaf-number');
  const rightFolio = find('.folio-right .leaf-number');
  const pageNumber = find('#page-number');
  const shadow = find('.paper-shadow');
  const veil = find('.reader-veil');
  const detail = find('.album-detail');
  const notes = find('.reader-notes');
  const noteLeft = find('.reader-note-left');
  const noteRight = find('.reader-note-right');
  const close = find('#close-book');
  const prev = find('#prev-page');
  const next = find('#next-page');

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compactShelf = matchMedia('(max-width: 620px)');

  let index = Math.max(0, albums.findIndex(item =>
    item.theme === document.documentElement.dataset.notebookTheme
  ));
  let page = 0;
  let busy = false;
  let source;
  let jacket;
  let openMotions = [];
  let audio;

  const active = () => albums[index];
  const width = () => right.offsetWidth;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const wrapped = value => ((value % albums.length) + albums.length) % albums.length;

  const play = (node, frames, duration, easing = 'cubic-bezier(.36,0,.26,1)') =>
    node.animate(frames, {
      duration: reduced.matches ? 0 : duration,
      easing,
      fill: 'both'
    });

  const finish = motions => Promise.all(motions.map(motion => motion.finished));
  const cancel = motions => motions.forEach(motion => motion.cancel());

  function paintColors(node, item) {
    ['cloth', 'edge', 'ribbon'].forEach((name, i) => {
      node.style.setProperty('--' + name, item.colors[i]);
    });
  }

  function makeCover(item, interactive) {
    const cover = document.createElement(interactive ? 'button' : 'div');
    cover.className = 'album-cover' + (item.phone ? ' phone-cover' : '');

    if (interactive) {
      cover.type = 'button';
      cover.setAttribute('aria-label', item.name + 'を開く');
    } else {
      cover.setAttribute('aria-hidden', 'true');
    }

    const label = document.createElement('span');
    label.className = 'cover-label';
    label.textContent = item.label;
    cover.append(label);

    paintColors(cover, item);

    if (item.cover && !item.phone) {
      const coverUrl = new URL(item.cover, document.baseURI).href;
      cover.style.setProperty('--cover-image', `url("${coverUrl}")`);
      cover.classList.add('with-image');
    }

    return cover;
  }

   function showArt(frame, number, playVideo = false) {
    const videoPath = active().videos?.[number];

    if (playVideo && videoPath) {
      const video = document.createElement('video');
      video.src = videoPath;

      const poster = active().art?.[number];
      if (poster) video.poster = poster;

      video.controls = true;
      video.playsInline = true;
      video.preload = 'metadata';
      frame.replaceChildren(video);

      detail.addEventListener('close', () => video.pause(), { once: true });
      video.play().catch(() => {
        // 手機若擋住自動播放，可點影片內的播放鍵。
      });
      return;
    }
    const path = active().art?.[number];
    frame.replaceChildren();

    if (path) {
      const image = document.createElement('img');
      image.src = path;
      image.alt = active().pages[number];
      frame.append(image);
    }
  }

  function makeMemoryNote(number) {
    const note = document.createElement('span');
    note.className = 'memory-note';
    note.dataset.paper = ['ribbon', 'grid', 'blue', 'cream'][number % 4];

    const message = document.createElement('span');
    message.className = 'memory-text';
    message.dir = 'auto';
    message.textContent = active().memories?.[number] || '';
    note.append(message);
    return note;
  }

  function renderMemory(slot, number) {
    const note = makeMemoryNote(number);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'reader-note-button';
    button.setAttribute('aria-label', `${active().pages[number]}の思い出を読む`);
    button.append(note);
    button.addEventListener('click', () => openMemory(number, note));
    slot.replaceChildren(button);
  }

    function paintLeaf(leaf, number) {
    leaf.innerHTML = `
      <span class="leaf-title"></span>
      <span class="art-frame"></span>
    `;

    leaf.querySelector('.leaf-title').textContent = active().pages[number];

    const hasArt = Boolean(active().art?.[number]);
    if (leaf instanceof HTMLButtonElement) {
      leaf.setAttribute('aria-disabled', String(!hasArt));
      leaf.tabIndex = hasArt ? 0 : -1;
    }
    showArt(leaf.querySelector('.art-frame'), number);
        if (active().videos?.[number]) {
      const playButton = document.createElement('button');
      playButton.type = 'button';
      playButton.className = 'art-play-button';
      playButton.textContent = '▶';
      playButton.setAttribute('aria-label', '動画を再生');

      if (leaf === left || leaf === right) {
        playButton.addEventListener('click', event => {
          event.stopPropagation();
          openDetail(number, false, undefined, true);
        });
      } else {
        playButton.inert = true;
      }

      leaf.append(playButton);
    }

    const pageLabel = document.createElement('small');
    pageLabel.className = 'leaf-number';
    pageLabel.textContent = String(number + 1).padStart(2, '0');
    leaf.append(pageLabel);
  }

  function render() {
    const step = active().phone ? 1 : 2;
    const last = page + step - 1;
    paintLeaf(left, page);
    paintLeaf(right, last);
    if (step === 2) renderMemory(noteLeft, page);
    else noteLeft.replaceChildren();
    renderMemory(noteRight, last);

    prev.disabled = page === 0;
    next.disabled = page + step >= active().pages.length;

    leftFolio.textContent = String(page + 1).padStart(2, '0');
    rightFolio.textContent = String(last + 1).padStart(2, '0');
    const visiblePages = step === 1 ? page + 1 : `${page + 1}–${last + 1}`;
    pageNumber.textContent = `${visiblePages} / ${active().pages.length}`;
  }

  function sound(paper = false) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!audio) audio = new Audio();

    audio.resume().catch(() => {});
    const gain = audio.createGain();
    const time = audio.currentTime;
    gain.connect(audio.destination);

    if (paper) {
      const length = Math.round(audio.sampleRate * .64);
      const buffer = audio.createBuffer(1, length, audio.sampleRate);
      const data = buffer.getChannelData(0);

      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / length) ** 2;
      }

      const noise = audio.createBufferSource();
      const filter = audio.createBiquadFilter();
      noise.buffer = buffer;
      filter.type = 'bandpass';
      filter.frequency.value = 1300;
      gain.gain.value = .27;
      noise.connect(filter);
      filter.connect(gain);

      noise.onended = () => {
        noise.disconnect();
        filter.disconnect();
        gain.disconnect();
      };

      noise.start();
    } else {
      const tone = audio.createOscillator();
      tone.frequency.setValueAtTime(575, time);
      tone.frequency.exponentialRampToValueAtTime(270, time + .12);
      gain.gain.setValueAtTime(.17, time);
      gain.gain.exponentialRampToValueAtTime(.001, time + .12);
      tone.connect(gain);

      tone.onended = () => {
        tone.disconnect();
        gain.disconnect();
      };

      tone.start();
      tone.stop(time + .13);
    }
  }

  function shelfPose() {
    const start = source.getBoundingClientRect();
    const end = book.getBoundingClientRect();
    const x = start.left - end.left;
    const y = start.top + start.height / 2 - end.top - end.height / 2;
    return `translate(${x}px, ${y}px) scale(${start.width / width()})`;
  }

  function readerPose() {
    const x = active().phone ? -width() / 2 : 0;
    return `translate(${x}px, 0px) scale(1)`;
  }

  function fold(closing) {
    const motion = (node, start, end) =>
      play(node, closing ? [end, start] : [start, end], 580);

    if (active().phone) {
      return [motion(jacket, { opacity: 1 }, { opacity: 0 })];
    }

    return [
      motion(lid, { transform: 'rotateY(180deg)' }, { transform: 'rotateY(12deg)' }),
      motion(right, { transform: 'rotateY(0deg)' }, { transform: 'rotateY(-12deg)' })
    ];
  }

  async function openBook(button) {
    if (busy || reader.open) return;

    busy = true;
    sound();
    source = button;
    page = 0;

    reader.classList.toggle('phone-mode', Boolean(active().phone));
    find('#album-title').textContent = active().name;
    paintColors(book, active());
    render();

    jacket = makeCover(active(), false);
    lid.append(jacket);
    lid.style.transform = 'rotateY(180deg)';
    book.style.transform = '';

    reader.showModal();
    source.style.visibility = 'hidden';

    const end = readerPose();
    const fly = [
      play(book, [{ transform: shelfPose() }, { transform: end }], 410),
      play(veil, [{ opacity: 0 }, { opacity: 1 }], 410)
    ];

    try {
      await finish(fly);
      book.style.transform = end;
      cancel(fly);

      openMotions = fold(false);
      await finish(openMotions);

      reader.classList.add('ready');
      close.focus({ preventScroll: true });
    } finally {
      busy = false;
    }
  }

  async function closeBook() {
    if (busy || !reader.open) return;

    busy = true;
    sound();
    reader.classList.remove('ready');

    const shut = fold(true);
    cancel(openMotions);
    openMotions = [];
    let fly = [];

    try {
      await finish(shut);
      book.style.transform = '';

      fly = [
        play(book, [{ transform: readerPose() }, { transform: shelfPose() }], 410),
        play(veil, [{ opacity: 1 }, { opacity: 0 }], 410)
      ];

      await finish(fly);
    } finally {
      reader.close();
      cancel([...shut, ...fly]);
      jacket.remove();
      source.style.visibility = '';
      source.focus({ preventScroll: true });
      busy = false;
    }
  }

  function retractNotes() {
    return [...notes.querySelectorAll('.reader-note-slot > *')].map(note => {
      const current = getComputedStyle(note);
      const x = current.getPropertyValue('--from-x').trim();
      const y = current.getPropertyValue('--from-y').trim();
      return play(note, [
        { translate: current.translate, scale: current.scale, opacity: current.opacity },
        { translate: `${x} ${y}`, scale: '.35', opacity: 0 }
      ], 300, 'cubic-bezier(.55,0,.8,.35)');
    });
  }

  async function turn(direction) {
    const step = active().phone ? 1 : 2;
    const target = page + step * direction;

    if (busy || !reader.open || detail.open || target < 0 || target >= active().pages.length) {
      return;
    }

    busy = true;
    const focusedControl = document.activeElement;
    const retract = reduced.matches ? [] : retractNotes();
    notes.inert = true;

    try {
      await finish(retract);

      if (!active().phone) {
        sound(true);
        if (!reduced.matches) await flipPaper(target, direction);
      }
    } finally {
      page = target;
      render();
      cancel(retract);
      notes.inert = false;
      if (focusedControl === prev && prev.disabled) next.focus({ preventScroll: true });
      if (focusedControl === next && next.disabled) prev.focus({ preventScroll: true });
      busy = false;
    }
  }

  async function flipPaper(target, direction) {
    const forward = direction > 0;
    const sheet = document.createElement('div');
    sheet.className = 'paper-turn';
    sheet.setAttribute('aria-hidden', 'true');
    sheet.style[forward ? 'left' : 'right'] = '0';
    sheet.style.transformOrigin = forward ? 'left center' : 'right center';

    const front = document.createElement('div');
    front.className = 'album-leaf ' + (forward ? 'sheet-right' : 'sheet-left');

    const back = document.createElement('div');
    back.className = 'album-leaf back ' + (forward ? 'sheet-left' : 'sheet-right');

    paintLeaf(front, page + (forward ? 1 : 0));
    paintLeaf(back, target + (forward ? 0 : 1));
    sheet.append(front, back);
    book.append(sheet);
    paintLeaf(forward ? right : left, target + (forward ? 1 : 0));

    const pageWidth = width();
    const frames = Array.from({ length: 41 }, (_, i) => {
      const progress = i / 40;
      const angle = 12 + 156 * progress;
      const lift = Math.sin(Math.PI * progress);
      const drift = direction * pageWidth * Math.cos(angle * Math.PI / 180) * lift;

      // 紙面陰影和投影先淡到透明，再移除翻動中的紙。
      const fade = i === 40 ? 0 : lift ** 1.6;
      return { angle, drift, fade };
    });

    const motions = [
      play(sheet, frames.map(({ angle, fade }) => ({
        transform: `rotateY(${-direction * angle}deg)`,
        '--paper-shade': String(.72 * fade)
      })), 1120),

      play(shadow, frames.map(({ drift, fade }) => ({
        transform: `translateX(${drift * .58}px)`,
        opacity: .88 * fade
      })), 1120)
    ];

    try {
      await finish(motions);
    } finally {
      sheet.remove();
      cancel(motions);
    }
  }

  function swipe(node, callback) {
    let start;

    node.addEventListener('touchstart', event => {
      const touch = event.touches[0];
      start = [touch.clientX, touch.clientY];
    }, { passive: true });

    node.addEventListener('touchcancel', () => {
      start = null;
    });

    node.addEventListener('touchend', event => {
      if (!start) return;

      const touch = event.changedTouches[0];
      const x = touch.clientX - start[0];
      const y = touch.clientY - start[1];
      start = null;

      if (Math.abs(x) > 32 && Math.abs(x) > Math.abs(y)) {
        callback(x < 0 ? 1 : -1);
      }
    });
  }

  async function openMemory(number, note, memory = true) {
    if (busy || detail.open) return;

    if (reduced.matches) {
      openDetail(number, memory);
      return;
    }

    busy = true;
    const press = play(note, [
      { scale: '1' },
      { scale: '.89 .82', offset: .78 },
      { scale: '.91 .87' }
    ], 145, 'ease-out');

    let origin;
    try {
      await press.finished;
      origin = note.getBoundingClientRect();
    } finally {
      press.cancel();
      busy = false;
    }
    openDetail(number, memory, origin);
  }

    function openDetail(number, memory = false, origin, playVideo = false) {
    if (busy || detail.open) return;
    if (!memory && !active().art?.[number]) return;

    const frame = detail.querySelector('.art-frame');
    find('#detail-title').textContent = active().pages[number];
    detail.classList.toggle('memory-detail', memory);
    if (memory) frame.replaceChildren(makeMemoryNote(number));
    else showArt(frame, number, playVideo);
    detail.showModal();

    if (!origin) return;
    const end = detail.getBoundingClientRect();
    const x = origin.left + (origin.width - end.width) / 2 - end.left;
    const y = origin.top + (origin.height - end.height) / 2 - end.top;
    const scale = clamp(origin.width / end.width, .2, .7);
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    const motion = play(detail, [
      { transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity: .4 },
      { transform: 'translate(0, -3px) scale(1.045)', opacity: 1, offset: .68 },
      { transform: 'translate(0, 1px) scale(.985)', opacity: 1, offset: .86 },
      { transform: 'none', opacity: 1 }
    ], isTouch ? 380 : 470, isTouch
  ? 'cubic-bezier(.35, 0, .4, 1)'
  : 'cubic-bezier(.18,.74,.3,1)');
    detail.addEventListener('close', () => motion.cancel(), { once: true });
  }

  let offset = 0;
  let spring = 0;
  let wheelTimer = 0;
  let wheelStart = 0;
  let themedIndex = -1;
  let drag;
  let ignoreClickUntil = 0;

  const slots = albums.map((item, id) => {
    const slot = document.createElement('figure');
    slot.className = 'album-slot';

    const cover = makeCover(item, true);
    const caption = document.createElement('figcaption');
    caption.textContent = item.name;

    cover.addEventListener('click', () => {
      if (performance.now() < ignoreClickUntil || spring || wheelTimer) return;

      const distance = relativeIndex(id);
      if (!distance) openBook(cover);
      else if (Math.abs(distance) === 1) settleShelf(-distance);
    });

    slot.append(cover, caption);
    track.append(slot);
    return { slot, cover };
  });

  function relativeIndex(id, movement = 0) {
    const half = albums.length / 2;
    return wrapped(id - index + movement + half) - half;
  }

  function stepWidth() {
    return Math.max(1, track.clientWidth * (compactShelf.matches ? .335 : .32));
  }

  function paintShelf() {
    const step = stepWidth();
    const nearest = wrapped(index - Math.round(offset));

    if (nearest !== themedIndex) {
      themedIndex = nearest;
      document.documentElement.dataset.notebookTheme = albums[nearest].theme;
    }

    slots.forEach(({ slot }, id) => {
      const position = relativeIndex(id, offset);
      const distance = Math.abs(position);
      const focus = clamp(1 - distance, 0, 1);
      const sideScale = compactShelf.matches ? .66 : .79;
      const scale = sideScale + (1 - sideScale) * focus;
      const visible = clamp((1.72 - distance) / .42, 0, 1);

      slot.style.transform =
        `translate3d(calc(-50% + ${position * step}px), 0, 0) scale(${scale})`;
      slot.style.opacity = String((.86 + .14 * focus) * visible);
      slot.style.zIndex = String(Math.round(focus * 10));
      slot.style.pointerEvents = visible > .55 ? '' : 'none';
    });
  }

  function syncShelf() {
    slots.forEach(({ slot, cover }, id) => {
      const visible = Math.abs(relativeIndex(id)) <= 1;

      if (!visible && document.activeElement === cover) {
        track.focus({ preventScroll: true });
      }

      slot.setAttribute('aria-hidden', String(!visible));
      cover.tabIndex = visible ? 0 : -1;

      if (id === index) cover.setAttribute('aria-current', 'true');
      else cover.removeAttribute('aria-current');
    });

    paintShelf();
    if (offset !== 0) return;
    try {
      const theme = active().theme;
      if (localStorage.getItem('wen-yuuka-notebook-theme') !== theme) {
        localStorage.setItem('wen-yuuka-notebook-theme', theme);
      }
    } catch {
      // The selected palette still applies to the current page.
    }
  }

  function settleShelf(target, releaseSpeed = 0) {
    cancelAnimationFrame(spring);
    spring = 0;

    const finishSettling = () => {
      index = wrapped(index - target);
      offset = 0;
      spring = 0;
      syncShelf();
    };

    if (reduced.matches) {
      finishSettling();
      return;
    }

    let velocity = clamp(releaseSpeed, -7, 7);
    let last = performance.now();

    function tick(now) {
      const dt = clamp((now - last) / 1000, .001, .025);
      last = now;

      velocity += ((target - offset) * 170 - velocity * 21) * dt;
      offset += velocity * dt;

      if (Math.abs(target - offset) < .002 && Math.abs(velocity) < .025) {
        finishSettling();
        return;
      }

      paintShelf();
      spring = requestAnimationFrame(tick);
    }

    spring = requestAnimationFrame(tick);
  }

  track.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || reader.open) return;

    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      speed: 0,
      moving: false
    };
  });

  track.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;

    const x = event.clientX - drag.x;
    const y = event.clientY - drag.y;

    if (!drag.moving) {
      if (Math.abs(y) > 9 && Math.abs(y) > Math.abs(x)) {
        drag = null;
        return;
      }

      if (Math.abs(x) < 8 || Math.abs(x) <= Math.abs(y)) return;

      cancelAnimationFrame(spring);
      spring = 0;
      clearTimeout(wheelTimer);
      wheelTimer = 0;

      drag.startOffset = offset;
      drag.moving = true;
      track.setPointerCapture(event.pointerId);
      track.classList.add('is-dragging');
    }

    const step = stepWidth();
    const dt = Math.max(8, event.timeStamp - drag.lastTime);
    const currentSpeed = (event.clientX - drag.lastX) * 1000 / (step * dt);

    drag.speed = .35 * drag.speed + .65 * currentSpeed;
    drag.lastX = event.clientX;
    drag.lastTime = event.timeStamp;
    offset = drag.startOffset + x / step;

    if (!reduced.matches) paintShelf();
  });

  function releaseDrag(event) {
    if (drag?.id !== event.pointerId) return;

    const { moving, speed, lastTime, startOffset } = drag;
    drag = null;
    if (!moving) return;

    track.classList.remove('is-dragging');
    ignoreClickUntil = performance.now() + 320;

    const velocity = event.timeStamp - lastTime > 85 ? 0 : speed;
    const projected = offset + clamp(velocity * .17, -1.4, 1.4);
    const base = Math.round(startOffset);
    const travel = projected - base;
    const steps = Math.abs(travel) < .33
      ? 0
      : Math.sign(travel) * Math.max(1, Math.round(Math.abs(travel)));

    const target = event.type === 'pointercancel'
      ? Math.round(offset)
      : base + steps;

    settleShelf(target, velocity);
  }

  track.addEventListener('pointerup', releaseDrag);
  track.addEventListener('pointercancel', releaseDrag);
  track.addEventListener('lostpointercapture', releaseDrag);

  track.addEventListener('wheel', event => {
    if (event.ctrlKey || drag?.moving || reader.open) return;

    const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    if (!horizontal && !event.target.closest('.album-cover')) return;

    const delta = horizontal ? event.deltaX : event.deltaY;
    if (!delta) return;

    event.preventDefault();
    cancelAnimationFrame(spring);
    spring = 0;

    const step = stepWidth();
    const unit = event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? step : 1;

    if (!wheelTimer) wheelStart = offset;
    offset -= delta * unit / step * .86;
    if (!reduced.matches) paintShelf();

    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => {
      const distance = offset - wheelStart;
      const target = Math.round(offset);
      wheelTimer = 0;

      settleShelf(target === Math.round(wheelStart) && Math.abs(distance) > .18
        ? target + Math.sign(distance)
        : target);
    }, 110);
  }, { passive: false });

  track.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;

    event.preventDefault();
    if (drag?.moving || wheelTimer) return;

    const step = event.key === 'ArrowRight' ? -1 : 1;
    settleShelf(Math.round(offset) + step);
    track.focus({ preventScroll: true });
  });

  new ResizeObserver(syncShelf).observe(track);
  compactShelf.addEventListener('change', syncShelf);

  swipe(book, turn);
    left.addEventListener('click', () => {
    const image = left.querySelector('.art-frame img');
    if (image) openMemory(page, image, false);
  });

  right.addEventListener('click', () => {
    const image = right.querySelector('.art-frame img');
    if (image) openMemory(page + (active().phone ? 0 : 1), image, false);
  });

  reader.addEventListener('cancel', event => {
    event.preventDefault();
    closeBook();
  });

  close.addEventListener('click', closeBook);
  prev.addEventListener('click', () => turn(-1));
  next.addEventListener('click', () => turn(1));

  syncShelf();
})();
