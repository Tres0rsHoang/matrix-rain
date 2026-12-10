# matrix-rain — hướng dẫn cho Claude

Plugin (hooks module) đổi giao diện Claude desktop/mobile app: theme xanh phosphor, mưa code SVG sau khung chat, style tin nhắn kiểu terminal và âm thanh. Không có build step, không có test; app tự nạp `hooks/register.tsx`.

Tổng quan kiến trúc: [docs/architecture.md](docs/architecture.md).

## File quan trọng

- `hooks/register.tsx` — toàn bộ logic: màu, scene SVG, `STYLE`, `SOUND`, handler `session.start` và `ui.render` (Backdrop).
- `hooks/make-colors.{js,d.ts}` — copy từ skill `plugin-authoring`. **Không sửa tay**; muốn cập nhật thì copy lại bản mới từ skill.
- `.claude-plugin/plugin.json` — tăng `version` khi phát hành thay đổi.
- `.claude-plugin/marketplace.json` — repo đồng thời là marketplace `matrix-rain`.
- `.claude-plugin/types/` — type do app sinh ra, bị gitignore, không commit.

## Quy tắc khi sửa

- Làm mờ bằng `fill-opacity` trên `<text>`, không dùng `opacity` trên thẻ/nhóm (tụt FPS 60 → ~30).
- Giữ markup scene ngắn: mỗi cột một `<text>` cho mỗi class mờ; app bỏ scene nếu markup quá dài.
- `GLYPHS` không chứa `<`, `>`, `&` (SVG phải escape).
- Mưa là CSS animation, không dùng shader (shader chờ GPU nên nền đứng yên lúc mở session).
- Giữ `glass.blur: 0` để tránh làm mờ lại nền động mỗi khung hình.
- Seed ngẫu nhiên cố định để mọi session vẽ cùng một cơn mưa.
- Comment trong code viết bằng tiếng Anh; README và tài liệu viết bằng tiếng Việt.
- Muốn làm mod/theme/hook mới, dùng skill `plugin-authoring`.

## Kiểm tra

- `claude plugin validate .` để kiểm tra manifest.
- Trong app: `/reload-plugins`, rồi xem nền chạy mượt, tin nhắn đúng style, không có toast/log lỗi `matrix-rain:`.
