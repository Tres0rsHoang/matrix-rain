# Kiến trúc matrix-rain

## Luồng nạp plugin

```
claude plugin install
  └─ .claude-plugin/plugin.json          (khai báo plugin)
       └─ hooks/hooks.json               { "modules": ["./register.tsx"] }
            └─ hooks/register.tsx        export register(on)
                 ├─ on('session.start')  → $.theme.set(...)
                 └─ on('ui.render', Backdrop) → <Svg source={SCENE} />
```

## Các thành phần trong `register.tsx`

### 1. Bảng màu
`makeColors()` (từ `make-colors.js`) sinh theme chỉ có dark mode từ vài màu gốc: `roles` (accent, danger, success, warning, pro), các anchor `surface-0..3` và `text-*`, cùng màu git diff. Nếu helper báo vấn đề "Desktop won't paint", plugin hiện toast khi mở session.

### 2. Scene mưa code
Sinh một lần lúc nạp module (`SCENE = buildScene()`), là chuỗi SVG tĩnh 1600×1000, `preserveAspectRatio="xMidYMid slice"`.

- Chia thành các cột rộng `COL = 32`, chữ cách nhau `STEP = 26`.
- Mỗi cột có `depth` từ hàm `hash()`: cột xa thì nhỏ hơn, mờ hơn, rơi chậm hơn.
- Mỗi cột có 1–2 "vệt" (`trail`), dài 5–13 ký tự, đặt hoàn toàn trong màn hình để không lộ đuôi bị cắt khi nối vòng.
- Mỗi ký tự thuộc một class mờ: `h` (đầu vệt, sáng nhất), `n`, rồi `a`–`d` nhạt dần. `FADE` quy ra `fill-opacity`, nhân thêm theo `depth`.
- `emit()` gộp các ký tự cùng class thành một `<text>` với danh sách `x`/`y` để giảm số node.
- Animation: nhóm `.r` dùng `@keyframes fall` dịch xuống đúng `H` px mỗi vòng; một bản sao đặt cao hơn `H` lấp phần trên nên không thấy đường nối.
- Seed LCG cố định (`20261202`), nên mọi session có cùng một cơn mưa.
- Khi Reduce Motion bật, app bỏ animation và các cột đứng yên ở vị trí vẽ.

### 3. Style tin nhắn (`STYLE`)
Font code cho `Text`, `Heading`, `UserMessage`, `ToolUse`; khung viền xanh, bo góc nhỏ; tin nhắn người dùng có bóng phát sáng `#00ff6633`.

### 4. Âm thanh (`SOUND`)
- Ambience: drone sine `A1` và các nốt square cao rải rác.
- Cues: `send` (E5→A5), `tool` (A6 ngắn), `done` (hợp âm rải A5–C6–E6).
- Chỉ phát khi người dùng bật loa trên thanh tiêu đề session.

### 5. Handler
- **`session.start`**: gọi `$.theme.set({ ...BASE, style, sound })`. Nếu app từ chối, ghi log và lùi về `BASE` (màu + backdrop). Nếu theme không được vẽ, hiện lý do lên status.
- **`ui.render` cho `Backdrop`**: chỉ trên surface `desktop`/`mobile`; trả về `<Svg source={SCENE} />`. Surface khác (terminal) chuyển tiếp bình thường.

`BASE` ép `overrideColorScheme: 'dark'` và đặt `backdrop.glass` với `blur: 0`, tint `#020703`, opacity `0.3`.

## Quyết định thiết kế và lý do

| Quyết định | Lý do |
| --- | --- |
| CSS animation thay cho shader | Shader phải chờ GPU khởi động, nền đứng yên vài giây khi mở session. |
| `fill-opacity` thay cho `opacity` | `opacity` trên nhóm buộc vẽ offscreen rồi trộn mỗi khung: đo được 30 FPS so với 60. |
| Gộp chữ theo class vào một `<text>` | App bỏ scene nếu markup quá dài; ít node hơn cũng nhẹ hơn khi layout. |
| `glass.blur: 0` | Làm mờ lại nền động dưới mỗi panel mỗi khung hình rất tốn. |
| Seed cố định | Giao diện ổn định, giống nhau giữa các session. |
