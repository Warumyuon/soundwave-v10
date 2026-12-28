// BÀI HÁT TỰ THÊM (lưu trong IndexedDB) VÀ TRANG GIỚI THIỆU, NHẬN XÉT

// ---------- KHO LƯU FILE ----------
const openDB = () => new Promise((ok, fail) => {
  const req = indexedDB.open("soundwave", 1);
  req.onupgradeneeded = () => req.result.createObjectStore("songs", { keyPath: "id" });
  req.onsuccess = () => ok(req.result);
  req.onerror = () => fail(req.error);
});
async function store(mode, action) {
  const db = await openDB();
  return new Promise((ok, fail) => {
    const tx = db.transaction("songs", mode);
    const req = action(tx.objectStore("songs"));
    tx.oncomplete = () => ok(req.result);
    tx.onerror = tx.onabort = () => fail(tx.error);
  });
}

// Đổi bản ghi đã lưu thành một bài hát giống các bài trong data.js
const toSong = (r) => ({ id: r.id, title: r.title, artist: r.artist, genre: "Của tôi", moods: [r.mood], mine: true,
  audio: URL.createObjectURL(r.file), cover: r.cover ? URL.createObjectURL(r.cover) : "img/cover.jpg" });

$("#upload-cancel").onclick = () => $("#upload").close();
$("#upload-form").onsubmit = async (event) => {
  event.preventDefault();
  const form = event.target, f = form.elements;
  const record = { id: Date.now(), owner: user, title: f.title.value.trim(), artist: f.artist.value.trim(),
    mood: f.mood.value, file: f.file.files[0], cover: f.cover.files[0] || null };
  try {
    await store("readwrite", s => s.add(record));
  } catch {
    return alert("Không lưu được. Có thể file quá lớn hoặc trình duyệt đang ở chế độ ẩn danh.");
  }
  SONGS.push(toSong(record));
  queue = SONGS.map(s => s.id);
  form.reset();
  $("#upload").close();
  render();
};

async function removeMySong(id) {
  if (!confirm("Xóa bài này khỏi máy?")) return;
  await store("readwrite", s => s.delete(id));
  if (currentId === id) { stopPreview(); currentId = 1; }
  SONGS.splice(SONGS.findIndex(s => s.id === id), 1);
  cleanData();
  render();
}

// Bỏ mã bài không còn tồn tại khỏi yêu thích, lịch sử, playlist
function cleanData() {
  const exists = (id) => !!song(id);
  data.liked = data.liked.filter(exists);
  data.history = data.history.filter(exists);
  data.plays = data.plays.filter(p => exists(p.id));
  data.playlists.forEach(p => p.songs = p.songs.filter(exists));
  queue = SONGS.map(s => s.id);
  persist();
}

// ---------- NHẬN XÉT ----------
// Dán link web app Google Apps Script (kết thúc bằng /exec) để gom nhận xét vào Google Sheet.
// Để trống thì nhận xét chỉ lưu trên trình duyệt. Cách làm: xem HUONG-DAN-NHAN-XET.md
const FEEDBACK_URL = "";

async function sendReview(fields) {
  const res = await fetch(FEEDBACK_URL, { method: "POST", body: new URLSearchParams(fields) });
  if (!res.ok || (await res.text()) !== "ok") throw new Error("send failed");
}
const reviews = () => load("sw_reviews", []);
const reviewList = (limit) => reviews().length
  ? `<div class="reviews">${reviews().slice(0, limit).map(r => `<blockquote><span aria-label="${r.stars} trên 5 sao">${"★".repeat(r.stars)}${"☆".repeat(5 - r.stars)}</span>
      <p>${safe(r.message)}</p><small>${safe(r.name)}, ${safe(r.topic)}, ${new Date(r.t).toLocaleDateString("vi-VN")}</small></blockquote>`).join("")}</div>`
  : `<p class="empty">Chưa có nhận xét nào. Hãy là người đầu tiên.</p>`;

// ---------- TRANG GIỚI THIỆU ----------
// Thay các chỗ trong [ngoặc vuông] bằng thông tin của nhóm
const aboutPage = () => `<div class="about">
  <div>
    <div class="panel"><h2>Dự án website Soundwave</h2>
      <p><b>Soundwave</b> là đồ án môn [Tên môn học] tại [Tên trường], viết bằng HTML, CSS và JavaScript thuần, xem được trên máy tính và điện thoại.</p>
      <p><b>Giảng viên hướng dẫn:</b> [Học vị, họ và tên]<br><b>Nhóm thực hiện:</b> [Họ tên, MSV từng thành viên]<br><b>Email liên hệ:</b> [email nhóm]</p></div>
    <div class="panel"><h2>Câu hỏi thường gặp</h2>
      <details><summary>Website có chạy khi không có Internet không?</summary><p>Giao diện, ảnh bìa, bài bạn tự thêm và các file MP3 đã nằm trong thư mục audio đều chạy được. Link YouTube và SoundCloud thì cần mạng.</p></details>
      <details><summary>Playlist, yêu thích và nhạc tự thêm được lưu ở đâu?</summary><p>Trong trình duyệt của máy này. Xóa dữ liệu trình duyệt thì sẽ mất.</p></details>
      <details><summary>Sao bài NCS chỉ nghe 30 giây?</summary><p>Đây là bản nghe thử. Bấm link ở mỗi bài để nghe trọn trên YouTube hoặc SoundCloud.</p></details></div>
  </div>
  <form class="panel" id="feedback"><h2>Góp ý và đề xuất bài hát</h2>
    <label>Họ và tên <input name="name" required maxlength="60"></label>
    <label>Email liên hệ <input name="email" type="email" required></label>
    <label>Chủ đề <select name="topic"><option>Đề xuất bài hát</option><option>Nhận xét giao diện</option><option>Báo lỗi</option></select></label>
    <label>Đánh giá <select name="stars"><option value="5">5 sao</option><option value="4">4 sao</option><option value="3">3 sao</option><option value="2">2 sao</option><option value="1">1 sao</option></select></label>
    <label>Nội dung <textarea name="message" rows="4" required minlength="10" placeholder="Ít nhất 10 ký tự"></textarea></label>
    <button class="primary">Gửi nhận xét</button>
    <p id="sent" role="status"></p><small>${FEEDBACK_URL ? "Nhận xét và email được gửi cho nhóm thực hiện." : "Nhận xét chỉ lưu trên trình duyệt này."}</small></form>
</div>
<h2>Nhận xét đã gửi</h2><div id="all-reviews">${reviewList(20)}</div>`;

document.addEventListener("submit", async (event) => {
  if (event.target.id !== "feedback") return;
  event.preventDefault();
  const form = event.target, f = form.elements;
  const fields = { name: f.name.value.trim(), email: f.email.value.trim(), topic: f.topic.value,
    stars: f.stars.value, message: f.message.value.trim() };
  const button = form.querySelector("button");
  let status = "Đã gửi nhận xét. Cảm ơn bạn!";
  if (FEEDBACK_URL) {
    button.disabled = true;
    $("#sent").textContent = "Đang gửi...";
    try { await sendReview(fields); }
    catch {
      button.disabled = false;
      $("#sent").textContent = "Chưa gửi được. Kiểm tra mạng rồi bấm gửi lại.";
      return;
    }
    button.disabled = false;
  }
  // Không lưu email để tránh hiện thông tin cá nhân trên máy dùng chung
  save("sw_reviews", [{ name: f.name.value.trim(), topic: f.topic.value, stars: Number(f.stars.value),
    message: f.message.value.trim(), t: Date.now() }, ...reviews()].slice(0, 50));
  form.reset();
  $("#sent").textContent = status;
  $("#all-reviews").innerHTML = reviewList(20);
});

// ---------- KHỞI ĐỘNG ----------
(async () => {
  if (!user) return;
  $("#user-name").textContent = user;
  try {
    const records = await store("readonly", s => s.getAll());
    SONGS.push(...records.filter(r => r.owner === user).map(toSong));
    cleanData();
  } catch { /* trình duyệt chặn IndexedDB: vẫn chạy với bài có sẵn */ }
  queue = SONGS.map(s => s.id);
  render();
})();
