export function ticketFor(movie, index, openMovie) {
  const ticket = document.createElement("article");
  const categories = movie.category || [];

  ticket.className = "ticket";
  ticket.tabIndex = 0;
  ticket.setAttribute("role", "button");
  ticket.setAttribute("aria-label", "Open " + movie.title);

  ticket.dataset.categories = categories.join(" ");
  ticket.dataset.search = [
    movie.title,
    movie.originalTitle,
    movie.year,
    movie.director,
    movie.country,
    ...(movie.genre || []),
  ]
    .join(" ")
    .toLowerCase();

  const metaText = [
    movie.originalTitle
      ? movie.originalTitle + " · " + (movie.year || "")
      : movie.year,
    movie.country,
  ].filter(Boolean);

  const genreList = movie.genre || [];

  const dateText = categories.includes("wishlist")
    ? "MOVIE WISHLIST"
    : movie.watchedDate || "";

  const poster = document.createElement("div");
  poster.className = "poster";

  if (movie.poster) {
    const img = document.createElement("img");
    img.src = movie.poster;
    img.alt = movie.title + " poster";

    img.onerror = () => {
      poster.innerHTML = "";
      const placeholder = document.createElement("div");
      placeholder.className = "poster-placeholder";
      placeholder.textContent = movie.title;
      poster.appendChild(placeholder);
    };

    poster.appendChild(img);
  } else {
    const placeholder = document.createElement("div");
    placeholder.className = "poster-placeholder";
    placeholder.textContent = movie.title;
    poster.appendChild(placeholder);
  }

  ticket.innerHTML = `
            <div class="ticket-main">
                <div class="ticket-top">W & Y · CINEMA</div>
                <div class="movie-title"></div>
                <div class="movie-meta"></div>
                <div class="movie-genre"></div>
                <div class="ticket-bottom">
                    <span class="ticket-date"></span>
                    <span class="ticket-number"></span>
                </div>
            </div>

            <div class="ticket-stub">
                <span class="stub-label">ADMIT TWO</span>
                <span class="stub-heart">♡</span>
                <div class="stub-barcode"></div>
                <span class="stub-label">
                    W <span class="rotated-heart">♡</span> Y
                </span>
            </div>
        `;

  ticket.querySelector(".movie-title").textContent = movie.title;
  for (const line of metaText) {
    const div = document.createElement("div");
    div.textContent = line;
    ticket.querySelector(".movie-meta").append(div);
  }
  const genreElement = ticket.querySelector(".movie-genre");

  const genreColors = {
    アニメーション: "animation",
    ドラマ: "drama",
    ロマンス: "romance",
    コメディ: "comedy",
    アドベンチャー: "adventure",
    ファンタジー: "fantasy",
    ホラー: "horror",
    SF: "scifi",
    ミステリー: "mystery",
    サスペンス: "suspense",
    ドキュメンタリー: "documentary",
    アクション: "action",
    スリラー: "thriller",
    ファミリー: "family",
  };

  // Set ticket stub color by the first movie genre
  const primaryGenre = genreList[0];
  const stubColor = genreColors[primaryGenre] || "default";

  ticket.querySelector(".ticket-stub").classList.add("stub-" + stubColor);

  genreList.forEach((genre) => {
    const tag = document.createElement("span");
    tag.className = "genre-tag genre-" + (genreColors[genre] || "default");
    tag.textContent = genre;
    genreElement.appendChild(tag);
  });
  ticket.querySelector(".ticket-date").innerHTML = `
    <span class="date-stamp-label">♡ DATE WATCHED ♡</span>
    <span class="date-stamp-main"></span>
    <span class="date-stamp-footer">— W & Y CINEMA —</span>
`;
  ticket.querySelector(".ticket-number").textContent =
    "No." + String(index + 1).padStart(3, "0");

  ticket.insertBefore(poster, ticket.firstChild);

  ticket.addEventListener("click", () => openMovie(movie));

  ticket.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openMovie(movie);
    }
  });

  ticket.querySelector(".date-stamp-main").textContent = dateText;
  return ticket;
}
