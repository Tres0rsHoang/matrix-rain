# matrix-rain

Mod (plugin dạng hooks module) cho Claude Code / Claude desktop app: theme hacker xanh phosphor trên nền đen, có mưa code chạy sau khung chat.

Phiên bản hiện tại: **0.2.1**

## Tính năng

- **Bảng màu xanh phosphor**: accent `#00ff66`, chữ xanh nhạt trên nền gần đen; màu git diff (thêm/xoá/sửa) đồng bộ theo theme.
- **Mưa code động**: các cột ký tự katakana nửa độ rộng, chữ số và ký hiệu rơi xuống sau khung chat, mỗi cột có độ sâu (kích thước, độ sáng, tốc độ) riêng.
- **Tin nhắn kiểu terminal**: font code, khung viền xanh, tin nhắn người dùng có viền phát sáng nhẹ.
- **Âm thanh**: tiếng hum nền và tiếng beep ngắn khi gửi tin, khi gọi tool và khi hoàn tất.
- **Tự hạ cấp an toàn**: nếu app từ chối style/âm thanh, plugin chỉ áp dụng màu và nền.

## Yêu cầu

- Claude desktop app hoặc mobile app (terminal không vẽ theme).
- Claude Code CLI có lệnh `claude plugin` để cài đặt.

## Cài đặt

Từ GitHub:

```bash
claude plugin marketplace add Tres0rsHoang/matrix-rain
```

```bash
claude plugin install matrix-rain@matrix-rain --scope project
```

Hoặc từ bản clone cục bộ (sửa file xong chỉ cần `/reload-plugins`):

```bash
claude plugin marketplace add ~/matrix-rain
```

```bash
claude plugin install matrix-rain@matrix-rain --scope project
```

Gỡ cài đặt:

```bash
claude plugin uninstall matrix-rain@matrix-rain --scope project
```

Kiểm tra cấu hình plugin:

```bash
claude plugin validate .
```

## Cấu trúc

```
.claude/
├── CLAUDE.md               # hướng dẫn cho Claude khi làm việc trong repo
└── docs/
    └── architecture.md     # tài liệu tổng quan kiến trúc
.claude-plugin/
├── plugin.json             # tên, phiên bản, mô tả plugin
├── marketplace.json        # repo này cũng là marketplace "matrix-rain"
└── types/                  # type định nghĩa do app sinh ra (bị gitignore)
hooks/
├── hooks.json              # trỏ tới register.tsx
├── register.tsx            # màu, style tin nhắn, âm thanh, Backdrop
└── make-colors.{js,d.ts}   # helper sinh bảng màu (copy từ skill plugin-authoring, không sửa tay)
tsconfig.json
```

## Tuỳ biến

Mọi thứ nằm trong [hooks/register.tsx](hooks/register.tsx):

| Muốn đổi | Sửa ở đâu |
| --- | --- |
| Màu accent, nền, chữ | `makeColors({ roles, dark: { gray: { anchors } } })` |
| Ký tự rơi | hằng `GLYPHS` (không dùng `<`, `>`, `&`) |
| Mật độ / khoảng cách chữ | `COL` (độ rộng cột), `STEP` (khoảng cách chữ) |
| Tốc độ rơi | công thức `secs` trong `buildScene()` |
| Màu chữ mưa | các class `.h`, `.n`, `.a`–`.d` trong `<style>` của SVG |
| Style tin nhắn | hằng `STYLE` |
| Âm thanh | hằng `SOUND` |

Sau khi sửa, chạy `/reload-plugins` trong app để xem thay đổi.

## Ghi chú

- Chỉ dark mode; ép app sang dark khi plugin bật.
- Mưa code là CSS animation ngay trong SVG ở `register.tsx` (không dùng shader, vì shader phải chờ app khởi động GPU nên nền đứng yên vài giây khi mở session). Mỗi cột chữ trượt xuống với tốc độ riêng, có một bản sao phía trên để nối vòng. Giữ SVG gọn: mỗi cột một `<text>` cho mỗi class, đặt chữ bằng danh sách `x`/`y`. Làm mờ bằng `fill-opacity` trên `<text>`, **không dùng `opacity`** trên thẻ hay nhóm (mỗi nhóm có `opacity` bị vẽ riêng rồi trộn lại mỗi khung, làm tụt từ 60 xuống ~30 khung/giây).
- Kính mờ (glass) dưới các panel để `blur: 0`: làm mờ lại nền đang chuyển động dưới mỗi panel ở mọi khung hình rất tốn.
- **Reduce Motion của macOS bật thì nền đứng yên** (System Settings → Accessibility → Motion → Reduce motion).
- Âm thanh chỉ phát khi bấm nút loa trên thanh tiêu đề session.
- Chỉ hiển thị trên desktop/mobile app; terminal không vẽ theme.

## Giấy phép

Phát hành theo giấy phép [MIT](LICENSE). Riêng `hooks/make-colors.js` và `hooks/make-colors.d.ts` được sao chép từ skill `plugin-authoring` của Claude Code và thuộc về tác giả gốc.
