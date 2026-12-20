/**
 * Mộc An Vũ – nhận form tư vấn từ trang web
 * Mỗi lần khách gửi form: ghi 1 dòng vào Google Sheet + gửi email báo cho xưởng.
 *
 * Cách cài: xem apps-script/HUONG-DAN.md
 * Script này phải được tạo từ trong Google Sheet (Tiện ích mở rộng > Apps Script).
 */

// ===== CẤU HÌNH =====
// Email nhận thông báo. Có thể ghi nhiều email, cách nhau bằng dấu phẩy.
const OWNER_EMAIL = 'dien-email-cua-xuong@gmail.com';
const SHEET_NAME = 'Khách tư vấn';
// Không nhận trùng cùng 1 số điện thoại trong khoảng này (giây)
const DUPLICATE_WINDOW_SEC = 60;

// ===== ĐIỂM VÀO =====
// Trang web gửi POST tới đây. Trường "action" chọn việc cần làm,
// nên sau này có thể thêm việc mới (ví dụ chat AI) mà không đổi đường dẫn.
function doPost(e) {
  const p = (e && e.parameter) || {};
  try {
    const action = p.action || 'lead';
    if (action === 'lead') return json_(handleLead_(p));
    // if (action === 'chat') return json_(handleChat_(p)); // để dành cho chat AI
    return json_({ ok: false, error: 'unknown_action' });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server_error' });
  }
}

// Mở đường dẫn Web app trên trình duyệt để kiểm tra script đang chạy
function doGet() {
  return json_({ ok: true, service: 'Mộc An Vũ' });
}

// ===== FORM TƯ VẤN =====
function handleLead_(p) {
  if (p.website) return { ok: true }; // ô bẫy spam có dữ liệu: bỏ qua, coi như thành công

  const name = clean_(p.name, 80);
  const phone = clean_(p.phone, 20);
  const product = clean_(p.product, 80);
  const message = clean_(p.message, 1000);
  const page = clean_(p.page, 200);

  if (!name) return { ok: false, error: 'missing_name' };
  if (!/^(\+?84|0)\d{9,10}$/.test(phone.replace(/[\s.\-()]/g, ''))) return { ok: false, error: 'bad_phone' };

  // Chặn gửi lặp (bấm nhiều lần) cùng số điện thoại
  const cache = CacheService.getScriptCache();
  const key = 'lead_' + phone.replace(/\D/g, '');
  if (cache.get(key)) return { ok: true, duplicate: true };
  cache.put(key, '1', DUPLICATE_WINDOW_SEC);

  const time = new Date();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSheet_();
    // Dấu ' ở đầu giữ số 0 của SĐT và chặn công thức lạ
    sheet.appendRow([time, safe_(name), "'" + phone, safe_(product), safe_(message), 'Mới', safe_(page)]);
  } finally {
    lock.releaseLock();
  }

  try {
    notifyOwner_({ time, name, phone, product, message });
  } catch (err) {
    console.error('Gửi email lỗi: ' + err); // vẫn đã lưu vào Sheet
  }
  return { ok: true };
}

function notifyOwner_(d) {
  const tz = Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh';
  const when = Utilities.formatDate(d.time, tz, 'HH:mm dd/MM/yyyy');
  const tel = d.phone.replace(/[^\d+]/g, '');
  const html =
    '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6">' +
    '<h2 style="color:#7a4a2a;margin:0 0 12px">Khách mới đăng ký tư vấn</h2>' +
    '<p><b>Họ tên:</b> ' + esc_(d.name) + '<br>' +
    '<b>SĐT:</b> <a href="tel:' + tel + '">' + esc_(d.phone) + '</a> · ' +
    '<a href="https://zalo.me/' + tel.replace(/^\+84/, '0') + '">Nhắn Zalo</a><br>' +
    '<b>Sản phẩm:</b> ' + esc_(d.product || 'Chưa chọn') + '<br>' +
    '<b>Lời nhắn:</b> ' + esc_(d.message || '(không có)').replace(/\n/g, '<br>') + '<br>' +
    '<b>Thời gian:</b> ' + when + '</p>' +
    '<p><a href="' + SpreadsheetApp.getActiveSpreadsheet().getUrl() + '">Mở danh sách khách</a></p></div>';
  MailApp.sendEmail({
    to: OWNER_EMAIL,
    subject: '[Mộc An Vũ] Khách mới: ' + d.name + ' – ' + d.phone,
    htmlBody: html,
    name: 'Website Mộc An Vũ'
  });
}

// ===== CHẠY THỬ (bấm Chạy trong trình soạn thảo, chọn hàm này) =====
// Lần đầu chạy Google sẽ hỏi quyền: chọn tài khoản > Nâng cao > Đi tới ... > Cho phép.
function chayThu() {
  const res = handleLead_({ name: 'Khách thử', phone: '0900000000', product: 'Sofa hoàng gia', message: 'Dòng thử, có thể xoá.' });
  CacheService.getScriptCache().remove('lead_0900000000');
  console.log(res);
}

// ===== TIỆN ÍCH =====
function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME, 0);
    sheet.appendRow(['Thời gian', 'Họ tên', 'Số điện thoại', 'Sản phẩm quan tâm', 'Lời nhắn', 'Trạng thái', 'Trang gửi']);
    sheet.getRange('1:1').setFontWeight('bold').setBackground('#2c1e14').setFontColor('#e6c48a');
    sheet.setFrozenRows(1);
    sheet.getRange('A:A').setNumberFormat('HH:mm dd/MM/yyyy');
    sheet.setColumnWidths(1, 7, 170);
    sheet.setColumnWidth(5, 360);
  }
  return sheet;
}

function clean_(v, max) {
  return String(v || '').replace(/[\u0000-\u0008\u000B-\u001F]/g, '').trim().slice(0, max);
}
function safe_(v) {
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}
function esc_(v) {
  return String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
