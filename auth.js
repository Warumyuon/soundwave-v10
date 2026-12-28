// ĐĂNG NHẬP DEMO: tài khoản lưu trong localStorage của trình duyệt.
// Lưu ý: web thật phải kiểm tra mật khẩu ở máy chủ (backend).

// Hàm viết tắt chọn thẻ HTML cho nhanh
function $(selector) {
  return document.querySelector(selector);
}

// Hàm đọc dữ liệu từ localStorage (nếu chưa có thì trả về giá trị mặc định)
function load(key, fallback) {
  try {
    let raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    return fallback;
  }
}

// Hàm lưu dữ liệu vào localStorage
function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// false = đang ở chế độ Đăng nhập, true = đang ở chế độ Đăng ký
let registerMode = false;

// Bấm nút chuyển đổi giữa Đăng nhập và Đăng ký
$("#toggle-mode").onclick = function () {
  registerMode = !registerMode;
  if (registerMode) {
    $("#login-title").textContent = "Đăng ký";
    $("#login-submit").textContent = "Đăng ký";
    $("#toggle-mode").textContent = "Đã có tài khoản? Đăng nhập";
  } else {
    $("#login-title").textContent = "Đăng nhập";
    $("#login-submit").textContent = "Đăng nhập";
    $("#toggle-mode").textContent = "Chưa có tài khoản? Đăng ký";
  }
  $("#login-error").textContent = "";
};

// Xử lý khi bấm nút Đăng nhập / Đăng ký
$("#login-form").onsubmit = function (event) {
  event.preventDefault();

  let name = $("#username").value.trim().toLowerCase();
  let password = $("#password").value;

  // Lấy danh sách tài khoản đã lưu, nếu chưa có demo thì tạo sẵn
  let users = load("sw_users", {});
  if (users["demo"] === undefined) {
    users["demo"] = "123456";
  }

  if (name.length < 3) {
    $("#login-error").textContent = "Tên đăng nhập từ 3 ký tự.";
    return;
  }

  if (registerMode) {
    // Kiểm tra trùng tên tài khoản khi đăng ký
    if (users[name] !== undefined) {
      $("#login-error").textContent = "Tên này đã tồn tại.";
      return;
    }
    users[name] = password;
  } else {
    // Kiểm tra đúng tên và mật khẩu khi đăng nhập
    if (users[name] === undefined || users[name] !== password) {
      $("#login-error").textContent = "Sai tên đăng nhập hoặc mật khẩu.";
      return;
    }
  }

  save("sw_users", users);
  save("sw_session", name);
  location.reload();
};

// Xử lý Đăng xuất
$("#logout").onclick = function () {
  localStorage.removeItem("sw_session");
  location.reload();
};
