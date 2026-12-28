// GIAO DIỆN VÀ CHỨC NĂNG CHÍNH (Bản viết đơn giản, dễ đọc)

// Kiểm tra phiên đăng nhập
const user = load("sw_session", null);
$("#login-screen").hidden = (user !== null);
$("#app").hidden = (user === null);

// Dữ liệu riêng của từng người dùng
const KEY = "sw2_data_" + user;
const data = load(KEY, { liked: [], history: [], follows: [], playlists: [] });
if (!data.plays) {
  data.plays = []; // lưu lượt nghe để xếp hạng tuần
}

function persist() {
  save(KEY, data);
}

// Các biến trạng thái chính
const PREVIEW = 30;                 // số giây nghe thử bài NCS
let view = "home";                  // trang hiện tại
let tag = "";                       // thể loại hoặc tâm trạng đang lọc ("" = tất cả)
let queue = SONGS.map(function (s) { return s.id; }); // danh sách ID đang phát
let currentId = 1;                  // bài hát hiện tại
let mood = "vui";                   // ô tâm trạng đang chọn ở Home
let playing = false;
let seconds = 0;
const audio = new Audio();

// ---------- CÁC HÀM TIỆN ÍCH CƠ BẢN ----------

// Tìm bài hát trong mảng SONGS theo id
function song(id) {
  for (let i = 0; i < SONGS.length; i++) {
    if (SONGS[i].id === id) return SONGS[i];
  }
  return null;
}

// Chống chèn mã HTML (XSS) khi hiển thị chữ người dùng nhập
function safe(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return "&#" + c.charCodeAt(0) + ";";
  });
}

// Chuyển chữ thành thường và bỏ dấu tiếng Việt để dễ tìm kiếm
function plain(s) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
}

// Tạo link YouTube / SoundCloud
function ytLink(s) {
  if (s.yt) return "https://www.youtube.com/watch?v=" + s.yt;
  return "https://www.youtube.com/results?search_query=" + encodeURIComponent(s.title + " " + s.artist + " NCS");
}

function scLink(s) {
  if (s.sc) return s.sc;
  return "https://soundcloud.com/search?q=" + encodeURIComponent(s.title + " " + s.artist);
}

function ext(url, text) {
  return '<a href="' + url + '" target="_blank" rel="noopener">' + text + '</a>';
}

function links(s) {
  if (s.mine) return '<span class="tagline">Bài của bạn</span>';
  return ext(ytLink(s), "YouTube") + ext(scLink(s), "SoundCloud");
}

function cover(s) {
  return s.cover || "img/cover.jpg";
}

// ---------- PHÂN LOẠI VÀ TÌM KIẾM ----------

// Gom thể loại và tâm trạng của 1 bài thành 1 mảng
function tagsOf(s) {
  let result = [s.genre];
  for (let i = 0; i < s.moods.length; i++) {
    result.push(s.moods[i]);
  }
  return result;
}

// Lọc bài hát theo tag đang chọn
function filtered() {
  if (!tag) return SONGS;
  let result = [];
  for (let i = 0; i < SONGS.length; i++) {
    if (tagsOf(SONGS[i]).includes(tag)) {
      result.push(SONGS[i]);
    }
  }
  return result;
}

// Chuỗi tổng hợp để tìm kiếm (tên, nghệ sĩ, thể loại, tâm trạng Anh & Việt)
function searchText(s) {
  let parts = [s.title, s.artist, s.genre];
  for (let i = 0; i < s.moods.length; i++) {
    let m = s.moods[i];
    parts.push(m);
    if (VIETNAMESE[m]) {
      parts.push(VIETNAMESE[m]);
    }
  }
  return plain(parts.join(" | "));
}

function chip(value, label) {
  if (label === undefined) label = value;
  let activeClass = (tag === value) ? "on" : "";
  return '<button class="chip ' + activeClass + '" data-tag="' + value + '">' + label + '</button>';
}

// Tạo thanh lọc ngang tự động từ dữ liệu (dùng vòng lặp for cho dễ hiểu)
function filterBar() {
  let moods = [];
  let genres = [];

  for (let i = 0; i < SONGS.length; i++) {
    let bai = SONGS[i];
    if (!genres.includes(bai.genre)) {
      genres.push(bai.genre);
    }
    for (let j = 0; j < bai.moods.length; j++) {
      if (!moods.includes(bai.moods[j])) {
        moods.push(bai.moods[j]);
      }
    }
  }

  let html = '<div class="scroller"><button data-scroll="-1" aria-label="Cuộn trái">‹</button><div class="bar">';
  html += chip("", "Tất cả");
  for (let i = 0; i < moods.length; i++) {
    html += chip(moods[i]);
  }
  html += '<i class="sep"></i>';
  for (let i = 0; i < genres.length; i++) {
    html += chip(genres[i]);
  }
  html += '</div><button data-scroll="1" aria-label="Cuộn phải">›</button></div>';
  return html;
}

// ---------- CÁC THÀNH PHẦN HIỂN THỊ HTML ----------

function actions(s) {
  let liked = data.liked.includes(s.id);
  let options = "";
  for (let i = 0; i < data.playlists.length; i++) {
    options += '<option value="' + i + '">' + safe(data.playlists[i].name) + '</option>';
  }
  let deleteBtn = s.mine ? '<button data-drop="' + s.id + '">Xóa bài</button>' : '';
  return '<div class="actions">' +
    '<button data-like="' + s.id + '" class="' + (liked ? "on" : "") + '">' + (liked ? "♥" : "♡") + '</button>' +
    '<select data-add="' + s.id + '" aria-label="Thêm vào playlist"><option value="">＋</option>' + options + '<option value="new">Tạo playlist mới…</option></select>' +
    links(s) + deleteBtn +
    '</div>';
}

function playButton(id) {
  let icon = (id === currentId && playing) ? "■" : "▶";
  return '<button class="round" data-play="' + id + '">' + icon + '</button>';
}

function card(s) {
  return '<article class="card">' +
    '<div class="art"><img src="' + cover(s) + '" alt="">' + playButton(s.id) + '</div>' +
    '<b>' + safe(s.title) + '</b><small>' + safe(s.artist) + '</small>' +
    '<div>' + chip(s.genre) + '</div>' + actions(s) +
    '</article>';
}

function row(s) {
  return '<div class="row">' + playButton(s.id) + '<img src="' + cover(s) + '" alt="">' +
    '<div class="name"><b>' + safe(s.title) + '</b><small>' + safe(s.artist) + ' · ' + s.genre + '</small></div>' +
    actions(s) + '</div>';
}

function list(songs, templateFn, emptyText) {
  if (!songs.length) return '<p class="empty">' + emptyText + '</p>';
  let html = "";
  for (let i = 0; i < songs.length; i++) {
    if (songs[i]) html += templateFn(songs[i]);
  }
  return html;
}

// ---------- XẾP HẠNG ----------

function byRank(x, y) {
  let rx = (x.rank !== undefined) ? x.rank : 999;
  let ry = (y.rank !== undefined) ? y.rank : 999;
  return rx - ry;
}

const WEEK = 7 * 24 * 3600 * 1000;

function weekPlays(id) {
  let count = 0;
  let now = Date.now();
  for (let i = 0; i < data.plays.length; i++) {
    let p = data.plays[i];
    if (p.id === id && (now - p.t) < WEEK) {
      count++;
    }
  }
  return count;
}

function weekly() {
  let copy = SONGS.slice();
  copy.sort(function (x, y) {
    let diff = weekPlays(y.id) - weekPlays(x.id);
    if (diff !== 0) return diff;
    return byRank(x, y);
  });
  return copy.slice(0, 10);
}

function chartRow(s, i) {
  let count = weekPlays(s.id);
  let playText = count ? " · " + count + " lượt nghe" : "";
  return '<li><span class="pos">' + (i + 1) + '</span><img src="' + cover(s) + '" alt="">' +
    '<div class="name"><b>' + safe(s.title) + '</b><small>' + safe(s.artist) + playText + '</small></div>' +
    playButton(s.id) + '</li>';
}

function section(title, note, body, more) {
  if (more === undefined) more = "";
  let noteHtml = note ? '<p class="note">' + note + '</p>' : '';
  return '<section class="block"><div class="head"><h2>' + title + '</h2>' + more + '</div>' + noteHtml + body + '</section>';
}

function strip(songs) {
  let html = "";
  for (let i = 0; i < songs.length; i++) {
    if (songs[i]) html += card(songs[i]);
  }
  return '<div class="strip">' + html + '</div>';
}

function moodSection() {
  let pick = null;
  for (let i = 0; i < MOOD_PICKS.length; i++) {
    if (MOOD_PICKS[i].key === mood) pick = MOOD_PICKS[i];
  }
  let songs = SONGS.filter(function (s) {
    for (let i = 0; i < s.moods.length; i++) {
      if (pick.moods.includes(s.moods[i])) return true;
    }
    return false;
  }).sort(byRank).slice(0, 10);

  let btns = "";
  for (let i = 0; i < MOOD_PICKS.length; i++) {
    let p = MOOD_PICKS[i];
    let cls = (p.key === mood) ? "on" : "";
    btns += '<button data-mood="' + p.key + '" class="' + cls + '">' + p.label + '</button>';
  }
  let content = songs.length ? strip(songs) : '<p class="empty">Chưa có bài cho tâm trạng này.</p>';
  return section("Hôm nay bạn thấy thế nào?", "", '<div class="moods">' + btns + '</div>' + content);
}

// ---------- CÁC TRANG ----------

const pages = {
  home: function () {
    let mine = SONGS.filter(function (s) { return s.mine; });
    let recent = data.history.map(song);
    let trending = SONGS.filter(function (s) { return s.rank; }).sort(byRank).slice(0, 10);
    let newSongs = SONGS.filter(function (s) { return s.isNew; });
    let topWeekly = weekly();

    let chartHtml = '<ol class="chart">';
    for (let i = 0; i < topWeekly.length; i++) {
      chartHtml += chartRow(topWeekly[i], i);
    }
    chartHtml += '</ol>';

    let mineHtml = mine.length ? strip(mine) : '<p class="empty">Thêm file MP3 của bạn để nghe cùng danh sách.</p>';
    let recentHtml = recent.length ? section("Nghe gần đây", "", strip(recent)) : "";

    return section("Đang thịnh hành", "Theo thứ tự trong NCS Top 100, cập nhật ngày 28/12/2026.", strip(trending)) +
      section("Bảng xếp hạng tuần", "Xếp theo lượt nghe của bạn trên máy này trong 7 ngày qua. Bằng lượt thì theo NCS Top 100.", chartHtml) +
      moodSection() +
      section("Mới thêm", "", strip(newSongs)) +
      recentHtml +
      section("Nhạc của bạn", "", mineHtml, '<button class="primary" data-upload>＋ Thêm bài hát</button>') +
      section("Nhận xét từ người nghe", "", reviewList(3), '<button data-view="about">Viết nhận xét</button>');
  },

  about: function () {
    return aboutPage();
  },

  discover: function () {
    return '<h2>Danh sách bài hát</h2>' + list(filtered(), row, "Chưa có bài thuộc loại này.");
  },

  library: function () {
    let mine = SONGS.filter(function (s) { return s.mine; });
    let likedSongs = data.liked.map(song);
    let historySongs = data.history.map(song);
    return '<h2>Nhạc của bạn</h2><button class="primary" data-upload>＋ Thêm bài hát</button>' +
      list(mine, row, "Bạn chưa thêm bài nào.") +
      '<h2>Bài đã thích</h2>' + list(likedSongs, row, "Bấm ♡ để lưu bài hát.") +
      '<h2>Nghe thử gần đây</h2>' + list(historySongs, row, "Bạn chưa nghe bài nào.");
  },

  playlist: function () {
    let html = '<h2>Playlist</h2><button class="primary" data-new>＋ Tạo playlist</button>';
    for (let i = 0; i < data.playlists.length; i++) {
      let p = data.playlists[i];
      let pSongs = p.songs.map(song);
      html += '<h3>' + safe(p.name) +
        ' <button data-start="' + i + '">▶ Phát</button>' +
        ' <button data-delete="' + i + '">Xóa playlist</button></h3>';
      html += list(pSongs, function (s) {
        return '<div class="item">' + row(s) + '<button data-remove="' + i + ':' + s.id + '">✕</button></div>';
      }, "Playlist đang trống.");
    }
    return html;
  }
};

// Hàm vẽ lại giao diện chính
function render() {
  let keyword = plain($("#search").value.trim());
  $(".hero").classList.toggle("small", view !== "home");

  // Không vẽ lại trang Giới thiệu khi đang gõ form
  if (!keyword && view === "about" && $("#feedback")) {
    updatePlayer();
    return;
  }

  // Lưu lại vị trí thanh cuộn ngang
  let barEl = $(".bar");
  let barLeft = barEl ? barEl.scrollLeft : 0;
  let stripEls = document.querySelectorAll(".strip");
  let strips = [];
  for (let i = 0; i < stripEls.length; i++) {
    strips.push(stripEls[i].scrollLeft);
  }

  // Hiển thị kết quả tìm kiếm hoặc trang hiện tại
  if (keyword) {
    let baseList = filtered();
    let found = [];
    for (let i = 0; i < baseList.length; i++) {
      if (searchText(baseList[i]).includes(keyword)) {
        found.push(baseList[i]);
      }
    }
    $("#content").innerHTML = '<h2>Kết quả tìm kiếm (' + found.length + ')</h2>' +
      list(found, row, "Không tìm thấy bài hát phù hợp.");
  } else {
    $("#content").innerHTML = pages[view]();
  }

  // Hiện thanh lọc ở Home, Discover hoặc khi đang tìm kiếm
  if (keyword || view === "home" || view === "discover") {
    $("#filters").innerHTML = filterBar();
  } else {
    $("#filters").innerHTML = "";
  }

  // Khôi phục lại vị trí cuộn ngang
  if ($(".bar")) $(".bar").scrollLeft = barLeft;
  let newStrips = document.querySelectorAll(".strip");
  for (let i = 0; i < newStrips.length; i++) {
    newStrips[i].scrollLeft = strips[i] || 0;
  }

  // Đánh dấu nút menu đang chọn
  let menuBtns = document.querySelectorAll("#menu button");
  for (let i = 0; i < menuBtns.length; i++) {
    menuBtns[i].classList.toggle("on", menuBtns[i].dataset.view === view);
  }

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
  audio.play().catch(function (err) {
    if (err.name === "AbortError") return; // người dùng đã bấm sang bài khác
    playFailed();
  });

  // Lưu lịch sử tối đa 6 bài gần nhất
  let newHistory = [id];
  for (let i = 0; i < data.history.length; i++) {
    if (data.history[i] !== id) newHistory.push(data.history[i]);
  }
  data.history = newHistory.slice(0, 6);

  // Ghi nhận lượt nghe tuần
  let now = Date.now();
  let recentPlays = [];
  for (let i = 0; i < data.plays.length; i++) {
    if ((now - data.plays[i].t) < WEEK) recentPlays.push(data.plays[i]);
  }
  recentPlays.push({ id: id, t: now });
  data.plays = recentPlays;

  persist();
  render();
}

function playFailed() {
  stopPreview();
  let s = song(currentId);
  if (s.mine) {
    $("#notice").innerHTML = "Không phát được file này. Hãy thử file MP3 khác.";
  } else {
    $("#notice").innerHTML = "Chưa có file " + s.audio + ". Hãy chép file vào thư mục audio với đúng tên đó.";
  }
}

function finishPreview() {
  stopPreview();
  $("#notice").textContent = "Hết bản demo. Bấm link để nghe full.";
}

audio.onerror = playFailed;
audio.onended = finishPreview;
audio.ontimeupdate = function () {
  if (!playing) return;
  let current = song(currentId);
  if (!current.mine && audio.currentTime >= PREVIEW) {
    finishPreview();
    return;
  }
  seconds = Math.floor(audio.currentTime);
  updatePlayer();
};

function toggle(id) {
  if (id === currentId && playing) {
    stopPreview();
    render();
  } else {
    playSong(id);
  }
}

// Chuyển bài: step = 1 (bài sau), step = -1 (bài trước)
function move(step) {
  let i = queue.indexOf(currentId);
  let nextIndex = (i + step + queue.length) % queue.length;
  playSong(queue[nextIndex]);
}

function updatePlayer() {
  let s = song(currentId);
  $("#now-cover").src = cover(s);
  $("#now-title").textContent = s.title;
  $("#now-artist").textContent = s.artist;
  $("#now-links").innerHTML = links(s);
  $("#play").textContent = playing ? "■" : "▶";

  let total = PREVIEW;
  if (s.mine) {
    total = (s.id === currentId && audio.duration) ? Math.floor(audio.duration) : 0;
  }
  $("#bar").max = total || 1;
  $("#bar").value = seconds;
  $("#time").textContent = seconds + " / " + (total || "–") + "s";

  let playBtns = document.querySelectorAll("[data-play]");
  for (let i = 0; i < playBtns.length; i++) {
    let btnId = Number(playBtns[i].dataset.play);
    playBtns[i].textContent = (btnId === currentId && playing) ? "■" : "▶";
  }
}

// ---------- THÍCH & PLAYLIST ----------

function toggleLike(id) {
  let index = data.liked.indexOf(id);
  if (index === -1) {
    data.liked.push(id);
  } else {
    data.liked.splice(index, 1);
  }
  persist();
  render();
}

function createPlaylist(firstSong) {
  let input = prompt("Tên playlist mới:");
  let name = input ? input.trim() : "";
  if (name) {
    let songList = firstSong ? [firstSong] : [];
    data.playlists.push({ name: name, songs: songList });
  }
  persist();
  render();
}

function deletePlaylist(index) {
  if (confirm("Xóa playlist này?")) {
    data.playlists.splice(index, 1);
    persist();
    render();
  }
}

function removeFromPlaylist(removeStr) {
  let parts = removeStr.split(":");
  let i = Number(parts[0]);
  let id = Number(parts[1]);

  data.playlists[i].songs = data.playlists[i].songs.filter(function (x) { return x !== id; });
  queue = queue.filter(function (x) { return x !== id; });
  if (!queue.length) {
    queue = SONGS.map(function (s) { return s.id; });
  }
  persist();
  render();
}

// ---------- BẮT SỰ KIỆN CLICK TOÀN TRANG ----------
// Gom chung 1 hàm để sau khi render() vẽ lại HTML, các nút vẫn hoạt động bình thường
document.addEventListener("click", function (e) {
  let el = e.target.closest("[data-tag],[data-view],[data-play],[data-like],[data-new],[data-start],[data-delete],[data-remove],[data-mood],[data-scroll],[data-upload],[data-drop]");
  if (!el) return;
  let d = el.dataset;

  if ("tag" in d) {
    tag = d.tag;
    view = "discover";
    render();
  } else if (d.mood) {
    mood = d.mood;
    render();
  } else if (d.scroll) {
    $(".bar").scrollBy({ left: d.scroll * 300, behavior: "smooth" });
  } else if ("upload" in d) {
    $("#upload").showModal();
  } else if (d.drop) {
    removeMySong(Number(d.drop));
  } else if (d.view) {
    view = d.view;
    tag = "";
    $("#search").value = "";
    render();
    scrollTo(0, 0);
  } else if (d.play) {
    let playId = Number(d.play);
    if (!queue.includes(playId)) {
      queue = SONGS.map(function (s) { return s.id; });
    }
    toggle(playId);
  } else if (d.like) {
    toggleLike(Number(d.like));
  } else if ("new" in d) {
    createPlaylist();
  } else if (d.start) {
    let pSongs = data.playlists[d.start].songs;
    if (pSongs.length) {
      queue = pSongs.slice();
      playSong(queue[0]);
    }
  } else if (d.delete) {
    deletePlaylist(Number(d.delete));
  } else if (d.remove) {
    removeFromPlaylist(d.remove);
  }
});

// Thêm bài vào playlist khi chọn từ menu thả xuống <select>
document.addEventListener("change", function (e) {
  let addId = e.target.dataset.add;
  let choice = e.target.value;
  if (!addId || !choice) return;

  if (choice === "new") {
    createPlaylist(Number(addId));
    return;
  }
  let pSongs = data.playlists[choice].songs;
  if (!pSongs.includes(Number(addId))) {
    pSongs.push(Number(addId));
  }
  persist();
  render();
});

$("#search").oninput = render;
$("#play").onclick = function () { toggle(currentId); };
$("#prev").onclick = function () { move(-1); };
$("#next").onclick = function () { move(1); };

// Lăn chuột trên thanh lọc để cuộn ngang
document.addEventListener("wheel", function (e) {
  let bar = e.target.closest(".bar");
  if (bar && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
    bar.scrollLeft += e.deltaY;
    e.preventDefault();
  }
}, { passive: false });
