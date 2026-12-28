# Soundwave
Đồ án nghe thử nhạc, phi thương mại. HTML, CSS, JavaScript thuần.

## Chạy
- Chép file demo do NCS cung cấp vào `audio/`, đặt tên đúng như trong `data.js`.
- Mở thẳng `index.html` hoặc chạy trên GitHub Pages.
- Tài khoản: `demo` / `123456`.

## GitHub Pages
Upload toàn bộ file lên repository Public, rồi vào Settings > Pages > Deploy from a branch > main > / (root).

## File
index.html (khung), style.css (giao diện), data.js (bài hát), auth.js (đăng nhập), app.js (tìm kiếm, playlist, nghe thử, trang Home), extra.js (nhạc tự thêm, giới thiệu, nhận xét), img/ (ảnh bìa), audio/ (nhạc demo).

## Câu hỏi khi bảo vệ
- **Nghe thử hoạt động thế nào?** Phát file MP3 bằng `Audio`, dừng khi đến giây 30.
- **Bản quyền?** Nhạc và ảnh dùng với sự cho phép của NCS. Nên lưu lại văn bản cho phép.
- **Nghe full?** Mở link YouTube hoặc SoundCloud.

## Phân loại và tìm kiếm
Mỗi bài trong `data.js` có `genre` và `moods`. Nút lọc được tạo tự động từ dữ liệu bằng `Set`. `searchText()` gộp tên, nghệ sĩ, thể loại, tâm trạng rồi bỏ dấu, nên gõ "vui" hay "trap" đều ra kết quả. Ô tìm kiếm và nút lọc được áp dụng cùng lúc.


## Tên file MP3
Chép file vào `audio/`, đặt tên như cột cuối.

| Bài | Tên file |
|---|---|
| As U are - Whos Fault | `audio/asuare.mp3` |
| The Fall - ROY KNOX, Ellen Louise | `audio/thefall.mp3` |
| Heroes Tonight - Janji, Johnning | `audio/ht.mp3` |
| Feel Good - Syn Cole | `audio/feelgood.mp3` |
| Fearless Pt. II - Lost Sky, Chris Linton | `audio/fearless2.mp3` |
| Invisible - Zeus X Crona, Julius Dreisig | `audio/invisible.mp3` |
| Deep In Paris - LXNDER | `audio/deepinparis.mp3` |
| Cradles - Sub Urban | `audio/cradles.mp3` |
| liar - SAY3AM, CXSMPX | `audio/liar.mp3` |
| Mortals (Funk Remix) - LXNGVX, Warriyo, Laura Brehm | `audio/mortalsfunk.mp3` |
| why couldn't you stay - vinter | `audio/whycouldntyoustay.mp3` |
| GIVE ME A SIGN - tonytonychopper999 | `audio/givemeasign.mp3` |
| Royalty - Egzod, Maestro Chives, Neoni | `audio/royalty.mp3` |
| On & On - Cartoon, Jéja, Daniel Levi | `audio/onandon.mp3` |
| Mortals - Warriyo, Laura Brehm | `audio/mortals.mp3` |
| Why We Lose - Cartoon, Jéja, Coleman Trapp | `audio/whywelose.mp3` |
| Dreams pt. II - Lost Sky, Sara Skinner | `audio/dreams2.mp3` |
| Invincible - DEAF KEV | `audio/invincible.mp3` |
| Sky High - Elektronomia | `audio/skyhigh.mp3` |
| Where We Started - Lost Sky, Jex | `audio/wherewestarted.mp3` |
| Blank - Disfigure | `audio/blank.mp3` |
| Why Do I? - Unknown Brain, Bri Tolani | `audio/whydoi.mp3` |
| Shine - Spektrem | `audio/shine.mp3` |
| Light It Up - Robin Hustin, Tobimorrow, Jex | `audio/lightitup.mp3` |
| Superhero - Unknown Brain, Chris Linton | `audio/superhero.mp3` |
| Ark - Star Party, Zookeepers | `audio/ark.mp3` |
| My Heart - Different Heaven, EH!DE | `audio/myheart.mp3` |
| Let's Go! - Lensko | `audio/letsgo.mp3` |
| Savannah - Diviners, Philly K | `audio/savannah.mp3` |
| Nekozilla - Different Heaven | `audio/nekozilla.mp3` |
| Energy - Elektronomia | `audio/energy.mp3` |
| Link - Jim Yosef | `audio/link.mp3` |

## Lưu ý
Bảng xếp hạng tuần tính theo lượt nghe trên trình duyệt đang dùng (không có máy chủ). Mục thịnh hành lấy thứ tự NCS Top 100 ngày 28/12/2026. Ảnh bìa của 20 bài mới là các bản đổi màu từ một ảnh mẫu, không phải ảnh bìa riêng của từng bài.
