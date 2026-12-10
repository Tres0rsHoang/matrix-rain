# matrix-rain

Mod (plugin dạng hooks module) cho Claude Code / Claude desktop app: theme hacker xanh phosphor trên nền đen, có mưa code chạy sau khung chat.

## Cấu trúc

```
.claude-plugin/
├── plugin.json
└── marketplace.json        # repo này cũng là marketplace "matrix-rain"
hooks/
├── hooks.json              # trỏ tới register.tsx
├── register.tsx            # màu, style tin nhắn, âm thanh, Backdrop
└── make-colors.{js,d.ts}   # helper sinh bảng màu (copy từ skill plugin-authoring, không sửa tay)
```

## Ghi chú

- Chỉ dark mode; ép app sang dark khi plugin bật.
- Mưa code là CSS animation ngay trong SVG ở `register.tsx` (không dùng shader, vì shader phải chờ app khởi động GPU nên nền đứng yên vài giây khi mở session). Mỗi cột chữ trượt xuống với tốc độ riêng, có một bản sao phía trên để nối vòng. Giữ SVG gọn: mỗi cột một `<text>` cho mỗi class, đặt chữ bằng danh sách `x`/`y`. Làm mờ bằng `fill-opacity` trên `<text>`, **không dùng `opacity`** trên thẻ hay nhóm (mỗi nhóm có `opacity` bị vẽ riêng rồi trộn lại mỗi khung, làm tụt từ 60 xuống ~30 khung/giây).
- **Reduce Motion của macOS bật thì nền đứng yên** (System Settings → Accessibility → Motion → Reduce motion).
- Âm thanh chỉ phát khi bấm nút loa trên thanh tiêu đề session.
- Chỉ hiển thị trên desktop/mobile app; terminal không vẽ theme.

## Cài đặt

Từ GitHub:

```bash
claude plugin marketplace add Tres0rsHoang/matrix-rain
claude plugin install matrix-rain@matrix-rain --scope project
```

Hoặc từ bản clone cục bộ (sửa file xong chỉ cần `/reload-plugins`):

```bash
claude plugin marketplace add ~/matrix-rain
claude plugin install matrix-rain@matrix-rain --scope project
```

Gỡ: `claude plugin uninstall matrix-rain@matrix-rain --scope project`.

Kiểm tra: `claude plugin validate .`
