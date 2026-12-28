// GIAO DIỆN VÀ CHỨC NĂNG CHÍNH
const user = load("sw_session", null);
$("#login-screen").hidden = !!user;
$("#app").hidden = !user;

// Dữ liệu riêng của từng người dùng
const KEY = "sw2_data_" + user;
const data = load(KEY, { liked: [], history: [], follows: [], playlists: [] });
data.plays ??= [];                  // lượt nghe để xếp hạng tuần
const persist = () => save(KEY, data);

const PREVIEW = 30;                 // số giây nghe thử bài NCS (bài của bạn nghe trọn)
let view = "home";
let tag = "";                       // thể loại hoặc tâm trạng đang lọc ("" = tất cả)
let queue = SONGS.map(s => s.id);   // danh sách đang phát
let currentId = 1;
let mood = "vui";                   // ô tâm trạng đang chọn ở Home
let playing = false, seconds = 0;
const audio = new Audio();

const song = (id) => SONGS.find(s => s.id === id);
// Chống chèn mã HTML khi hiển thị chữ do người dùng nhập
const safe = (s) => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Bỏ dấu để gõ "pho" vẫn tìm được "Phố"
const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
const ytLink = (s) => s.yt ? `https://www.youtube.com/watch?v=${s.yt}`
  : `https://www.youtube.com/results?search_query=${encodeURIComponent(s.title + " " + s.artist + " NCS")}`;
// Bài chưa có link SoundCloud riêng thì mở trang tìm kiếm
const scLink = (s) => s.sc || `https://soundcloud.com/search?q=${encodeURIComponent(s.title + " " + s.artist)}`;
const ext = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;
const links = (s) => s.mine ? `<span class="tagline">Bài của bạn</span>`
  : ext(ytLink(s), "YouTube") + ext(scLink(s), "SoundCloud");
// Muốn đổi ảnh bìa từng bài: thêm cover: "img/ten.jpg" trong data.js
const cover = (s) => s.cover || "img/cover.jpg";

// ---------- PHÂN LOẠI ----------
const tagsOf = (s) => [s.genre, ...s.moods];
const filtered = () => SONGS.filter(s => !tag || tagsOf(s).includes(tag));
// Chuỗi dùng để tìm: tên, nghệ sĩ, thể loại, tâm trạng (cả tiếng Việt)
const searchText = (s) => plain([s.title, s.artist, ...tagsOf(s), ...s.moods.map(m => VIETNAMESE[m] || "")].join(" | "));
const chip = (value, label = value) =>
  `<button class="chip ${tag === value ? "on" : ""}" data-tag="${value}">${label}</button>`;
// Một thanh cuộn ngang duy nhất chứa cả tâm trạng và thể loại
function filterBar() {
  const moods = [...new Set(SONGS.flatMap(s => s.moods))];
  const genres = [...new Set(SONGS.map(s => s.genre))];
  return `<div class="scroller"><button data-scroll="-1" aria-label="Cuộn trái">‹</button>
    <div class="bar">${chip("", "Tất cả")}${moods.map(m => chip(m)).join("")}<i class="sep"></i>${genres.map(g => chip(g)).join("")}</div>
    <button data-scroll="1" aria-label="Cuộn phải">›</button></div>`;
}

// ---------- CÁC THÀNH PHẦN HIỂN THỊ ----------
function actions(s) {
  const liked = data.liked.includes(s.id);
  const options = data.playlists.map((p, i) => `<option value="${i}">${safe(p.name)}</option>`).join("");
  return `<div class="actions">
    <button data-like="${s.id}" class="${liked ? "on" : ""}">${liked ? "♥" : "♡"}</button>
    <select data-add="${s.id}" aria-label="Thêm vào playlist"><option value="">＋</option>${options}<option value="new">Tạo playlist mới…</option></select>
    ${links(s)}${s.mine ? `<button data-drop="${s.id}">Xóa bài</button>` : ""}
  </div>`;
}

const playButton = (id) => `<button class="round" data-play="${id}">${id === currentId && playing ? "■" : "▶"}</button>`;

const card = (s) => `<article class="card">
  <div class="art"><img src="${cover(s)}" alt="">${playButton(s.id)}</div>
  <b>${safe(s.title)}</b><small>${safe(s.artist)}</small><div>${chip(s.genre)}</div>${actions(s)}</article>`;

const row = (s) => `<div class="row">${playButton(s.id)}<img src="${cover(s)}" alt="">
  <div class="name"><b>${safe(s.title)}</b><small>${safe(s.artist)} · ${s.genre}</small></div>${actions(s)}</div>`;

const list = (songs, template, empty) =>
  songs.length ? songs.map(template).join("") : `<p class="empty">${empty}</p>`;

// ---------- XẾP HẠNG ----------
const byRank = (x, y) => (x.rank ?? 999) - (y.rank ?? 999);
const WEEK = 7 * 24 * 3600 * 1000;
const weekPlays = (id) => data.plays.filter(p => p.id === id && Date.now() - p.t < WEEK).length;
const weekly = () => [...SONGS].sort((x, y) => weekPlays(y.id) - weekPlays(x.id) || byRank(x, y)).slice(0, 10);
const chartRow = (s, i) => `<li><span class="pos">${i + 1}</span><img src="${cover(s)}" alt="">
  <div class="name"><b>${safe(s.title)}</b><small>${safe(s.artist)}${weekPlays(s.id) ? ` · ${weekPlays(s.id)} lượt nghe` : ""}</small></div>
  ${playButton(s.id)}</li>`;
const section = (title, note, body, more = "") => `<section class="block"><div class="head"><h2>${title}</h2>${more}</div>
  ${note ? `<p class="note">${note}</p>` : ""}${body}</section>`;
const strip = (songs) => `<div class="strip">${songs.map(card).join("")}</div>`;

function moodSection() {
  const pick = MOOD_PICKS.find(p => p.key === mood);
  const songs = SONGS.filter(s => s.moods.some(m => pick.moods.includes(m))).sort(byRank).slice(0, 10);
  return section("Hôm nay bạn thấy thế nào?", "",
    `<div class="moods">${MOOD_PICKS.map(p => `<button data-mood="${p.key}" class="${p.key === mood ? "on" : ""}">${p.label}</button>`).join("")}</div>
     ${songs.length ? strip(songs) : `<p class="empty">Chưa có bài cho tâm trạng này.</p>`}`);
}

// ---------- CÁC TRANG ----------
const pages = {
  home: () => {
    const mine = SONGS.filter(s => s.mine);
    const recent = data.history.map(song);
    return section("Đang thịnh hành", "Theo thứ tự trong NCS Top 100, cập nhật ngày 28/12/2026.",
        strip(SONGS.filter(s => s.rank).sort(byRank).slice(0, 10)))
      + section("Bảng xếp hạng tuần", "Xếp theo lượt nghe của bạn trên máy này trong 7 ngày qua. Bằng lượt thì theo NCS Top 100.",
        `<ol class="chart">${weekly().map(chartRow).join("")}</ol>`)
      + moodSection()
      + section("Mới thêm", "", strip(SONGS.filter(s => s.isNew)))
      + (recent.length ? section("Nghe gần đây", "", strip(recent)) : "")
      + section("Nhạc của bạn", "", mine.length ? strip(mine) : `<p class="empty">Thêm file MP3 của bạn để nghe cùng danh sách.</p>`,
        `<button class="primary" data-upload>＋ Thêm bài hát</button>`)
      + section("Nhận xét từ người nghe", "", reviewList(3), `<button data-view="about">Viết nhận xét</button>`);
  },
  about: () => aboutPage(),
  discover: () => `<h2>Danh sách bài hát</h2>${list(filtered(), row, "Chưa có bài thuộc loại này.")}`,
  library: () => `<h2>Nhạc của bạn</h2><button class="primary" data-upload>＋ Thêm bài hát</button>
    ${list(SONGS.filter(s => s.mine), row, "Bạn chưa thêm bài nào.")}
    <h2>Bài đã thích</h2>${list(data.liked.map(song), row, "Bấm ♡ để lưu bài hát.")}
    <h2>Nghe thử gần đây</h2>${list(data.history.map(song), row, "Bạn chưa nghe bài nào.")}`,
  playlist: () => `<h2>Playlist</h2><button class="primary" data-new>＋ Tạo playlist</button>
    ${data.playlists.map((p, i) => `<h3>${safe(p.name)}
        <button data-start="${i}">▶ Phát</button> <button data-delete="${i}">Xóa playlist</button></h3>
      ${list(p.songs.map(song), s => `<div class="item">${row(s)}<button data-remove="${i}:${s.id}">✕</button></div>`, "Playlist đang trống.")}`).join("")}`
};

function render() {
  const keyword = plain($("#search").value.trim());
  $(".hero").classList.toggle("small", view !== "home");
  // Không vẽ lại trang Giới thiệu khi đang gõ form (ví dụ lúc bấm phát nhạc)
  if (!keyword && view === "about" && $("#feedback")) return updatePlayer();
  const barLeft = $(".bar")?.scrollLeft || 0;
  const strips = [...document.querySelectorAll(".strip")].map(el => el.scrollLeft);
  if (keyword) {
    // Kết hợp ô tìm kiếm với nút lọc đang chọn
    const found = filtered().filter(s => searchText(s).includes(keyword));
    $("#content").innerHTML = `<h2>Kết quả tìm kiếm (${found.length})</h2>${list(found, row, "Không tìm thấy bài hát phù hợp.")}`;
  } else {
    $("#content").innerHTML = pages[view]();
  }
  $("#filters").innerHTML = keyword || view === "home" || view === "discover" ? filterBar() : "";
  if ($(".bar")) $(".bar").scrollLeft = barLeft;
  document.querySelectorAll(".strip").forEach((el, i) => el.scrollLeft = strips[i] || 0);
  document.querySelectorAll("#menu button").forEach(b => b.classList.toggle("on", b.dataset.view === view));
  updatePlayer();
}

// ---------- NGHE THỬ 30 GIÂY ----------
function stopPreview() {
  audio.pause();
  playing = false;
  seconds = 0;
  updatePlayer();
}

function playSong(id) {
  stopPreview();
  currentId = id;
  $("#notice").textContent = "";
  audio.src = song(id).audio;
  playing = true;
  audio.play().catch(err => {
    if (err.name === "AbortError") return;   // người dùng đã chuyển bài
    playFailed();
  });
  data.history = [id, ...data.history.filter(x => x !== id)].slice(0, 6);
  data.plays = [...data.plays.filter(p => Date.now() - p.t < WEEK), { id, t: Date.now() }];
  persist();
  render();
}

function playFailed() {
  stopPreview();
  const s = song(currentId);
  $("#notice").innerHTML = s.mine ? "Không phát được file này. Hãy thử file MP3 khác."
    : `Chưa có file ${s.audio}. Hãy chép file vào thư mục audio với đúng tên đó.`;
}

function finishPreview() {
  stopPreview();
  $("#notice").textContent = "Hết bản demo. Bấm link để nghe full.";
}

audio.onerror = playFailed;
audio.onended = finishPreview;
audio.ontimeupdate = () => {
  if (!playing) return;
  if (!song(currentId).mine && audio.currentTime >= PREVIEW) return finishPreview();
  seconds = Math.floor(audio.currentTime);
  updatePlayer();
};

function toggle(id) {
  if (id === currentId && playing) { stopPreview(); render(); }
  else playSong(id);
}

// step = 1: bài sau, step = -1: bài trước
function move(step) {
  const i = queue.indexOf(currentId);
  playSong(queue[(i + step + queue.length) % queue.length]);
}

function updatePlayer() {
  const s = song(currentId);
  $("#now-cover").src = cover(s);
  $("#now-title").textContent = s.title;
  $("#now-artist").textContent = s.artist;
  $("#now-links").innerHTML = links(s);
  $("#play").textContent = playing ? "■" : "▶";
  const total = s.mine ? Math.floor((s.id === currentId && audio.duration) || 0) : PREVIEW;
  $("#bar").max = total || 1;
  $("#bar").value = seconds;
  $("#time").textContent = `${seconds} / ${total || "–"}s`;
  document.querySelectorAll("[data-play]").forEach(b =>
    b.textContent = Number(b.dataset.play) === currentId && playing ? "■" : "▶");
}

function toggleLike(id) {
  data.liked = data.liked.includes(id) ? data.liked.filter(x => x !== id) : [...data.liked, id];
  persist();
  render();
}

function createPlaylist(firstSong) {
  const name = (prompt("Tên playlist mới:") || "").trim();
  if (name) data.playlists.push({ name, songs: firstSong ? [firstSong] : [] });
  persist();
  render();
}

// ---------- SỰ KIỆN (event delegation: một hàm xử lý mọi nút) ----------
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-tag],[data-view],[data-play],[data-like],[data-new],[data-start],[data-delete],[data-remove],[data-mood],[data-scroll],[data-upload],[data-drop]");
  if (!el) return;
  const d = el.dataset;

  if ("tag" in d) {
    tag = d.tag;
    view = "discover";
    render();
  }
  else if (d.mood) { mood = d.mood; render(); }
  else if (d.scroll) $(".bar").scrollBy({ left: d.scroll * 300, behavior: "smooth" });
  else if ("upload" in d) $("#upload").showModal();
  else if (d.drop) removeMySong(Number(d.drop));
  else if (d.view) { view = d.view; tag = ""; $("#search").value = ""; render(); scrollTo(0, 0); }
  else if (d.play) {
    // Bài không thuộc danh sách đang phát thì quay về danh sách đầy đủ
    if (!queue.includes(Number(d.play))) queue = SONGS.map(s => s.id);
    toggle(Number(d.play));
  }
  else if (d.like) toggleLike(Number(d.like));
  else if ("new" in d) createPlaylist();
  else if (d.start) {
    const songs = data.playlists[d.start].songs;
    if (songs.length) { queue = [...songs]; playSong(queue[0]); }
  }
  else if (d.delete) {
    if (confirm("Xóa playlist này?")) { data.playlists.splice(d.delete, 1); persist(); render(); }
  }
  else if (d.remove) {
    const [i, id] = d.remove.split(":").map(Number);
    data.playlists[i].songs = data.playlists[i].songs.filter(x => x !== id);
    queue = queue.filter(x => x !== id);
    if (!queue.length) queue = SONGS.map(s => s.id);
    persist(); render();
  }
});

document.addEventListener("change", (e) => {
  const { add } = e.target.dataset;
  const choice = e.target.value;
  if (!add || !choice) return;
  if (choice === "new") return createPlaylist(Number(add));
  const songs = data.playlists[choice].songs;
  if (!songs.includes(Number(add))) songs.push(Number(add));
  persist();
  render();
});

$("#search").oninput = render;
$("#play").onclick = () => toggle(currentId);
$("#prev").onclick = () => move(-1);
$("#next").onclick = () => move(1);

// Lăn chuột trên thanh lọc để cuộn ngang
document.addEventListener("wheel", (e) => {
  const bar = e.target.closest(".bar");
  if (bar && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { bar.scrollLeft += e.deltaY; e.preventDefault(); }
}, { passive: false });
