# 05 · Black Friday 2026 — Occasion giảm 30% ($33, giá gốc $48), 27/11 → 7/12

Giá, ngày, tên đợt sale nằm ở **một chỗ**: [`themeforest/sale.js`](../sale.js). Đổi ở đó rồi dựng lại:

```
node themeforest/preview/build.js --sale
```

→ `dist/themeforest-upload/sale-black-friday/`:

| File | Dùng ở đâu |
|---|---|
| `occasion-preview-v2.0.0-black-friday.zip` | ThemeForest → Edit → **Theme Preview** (ảnh 590×300 “BLACK FRIDAY 30% OFF” + 19 ảnh gallery như cũ) |
| `inline-preview-590x300.jpg` | Ảnh 590×300 trong zip trên, để xem trước |
| `00-black-friday.jpg` | Banner đầu Description (1180×400) — upload lên host |
| `00-black-friday-banner.html` | **Chỉ khối banner** (ảnh + 1 dòng chữ) — dán lên đầu Description đang chạy |
| `02-item-description-black-friday.html` | Toàn bộ Description (bản trong `content/`) + banner ở đầu |

`npm run release` dựng lại `dist/themeforest-upload/` từ đầu (mất thư mục sale): chạy lại `--sale` sau đó.

Vì sao $33: $48 giảm 30% = $33,60; ThemeForest chỉ nhận số nguyên. $34 chỉ giảm 29% nên **không** được ghi
“30% OFF”; $33 là giảm 31% — ghi “30%” là đúng (không nói quá). Đặt giá khác thì sửa `sale.js`.

---

## 1. Hôm nay 27/11 — bật sale trên ThemeForest

- [ ] **Giá**: Author dashboard → Occasion → **Manage discount** (Author driven discount) đặt 30%, từ 27/11 đến 7/12
      (giờ AEST — Envato dùng giờ Úc). Hoặc **Edit → Price** sao cho **giá người mua thấy là $33**: ô bạn nhập là phần của
      bạn, Envato cộng phí người mua (buyer fee) vào sau, nên xem dòng “price buyer pays” trước khi lưu.
      Mở trang item kiểm tra giá hiện $33 rồi mới làm các bước sau — không để banner ghi $33 khi trang vẫn $48.
- [ ] **Banner mô tả**: upload `00-black-friday.jpg` vào **cùng thư mục với 10 banner mô tả**
      (`https://iphoenixthemes.com/themes/occasion/themeforest/`). Mở thử
      `https://iphoenixthemes.com/themes/occasion/themeforest/00-black-friday.jpg`.
- [ ] **Description**: Edit → Description → dán nội dung `00-black-friday-banner.html` lên **dòng đầu tiên** của mô tả đang chạy
      (giữ nguyên phần còn lại — bản trên ThemeForest đã được bạn chỉnh tay, ví dụ link YouTube ở đầu).
      Hoặc thay toàn bộ bằng `02-item-description-black-friday.html` nếu muốn dùng bản trong `content/`.
- [ ] **Theme Preview**: Edit → Theme Preview = `occasion-preview-v2.0.0-black-friday.zip`.
      Đổi preview có thể phải chờ Envato duyệt (thường vài giờ – 1 ngày): gửi sớm.
- [ ] **Page intro**: upload lại `page-intro/index.html` và `page-intro/assets/intro.js` lên host. Dải cam
      “Black Friday · Occasion is 30% off: $33 instead of $48 until December 7 · Get the deal” tự hiện 27/11 → hết 7/12
      (theo ngày của người xem), tự ẩn từ 8/12.
- [ ] Ghim 1 bình luận ở tab **Comments**:

```
Black Friday: Occasion is 30% off, $33 instead of $48, until December 7.
All 3 store designs (supermarket and two fashion stores) are in one package, with free future updates.
Live demos: https://iphoenixthemes.com/themes/occasion/?utm_source=themeforest&utm_medium=comment&utm_campaign=black-friday-2026
Questions before you buy? Ask here, we reply within 24 hours.
```

## 2. Bài đăng

Link dùng trong đợt này (UTM `black-friday-2026`, GA4 tách riêng được):

| Kênh | Link |
|---|---|
| Facebook | `https://iphoenixthemes.com/themes/occasion/?utm_source=facebook&utm_medium=social&utm_campaign=black-friday-2026` |
| YouTube (sửa mô tả 2 video) | `https://iphoenixthemes.com/themes/occasion/?utm_source=youtube&utm_medium=video&utm_campaign=black-friday-2026` |
| X / LinkedIn | `https://iphoenixthemes.com/themes/occasion/?utm_source=x&utm_medium=social&utm_campaign=black-friday-2026` (đổi `x` → `linkedin`) |
| Email | `https://iphoenixthemes.com/themes/occasion/?utm_source=email&utm_medium=outreach&utm_campaign=black-friday-2026` |

Ảnh cho bài đăng: `00-black-friday.jpg` (ngang) hoặc `inline-preview-590x300.jpg`.

### Facebook / LinkedIn (27/11)

> **Black Friday: Occasion is 30% off.**
> $33 instead of $48, until December 7.
>
> One Shopify Online Store 2.0 theme, three ready-made store designs:
> • **Occasion**: a supermarket / multi-category store with a category mega menu and daily deals
> • **Home Fashion #1** and **#2**: two fashion stores
>
> Mega menus, quick view, wishlist, compare, bundles and popups are built in, so you need fewer apps.
> 31 languages, step-by-step docs, 6 months support.
>
> Live demos → {link}

### X (27/11, đăng lại 30/11 và 6/12)

> Black Friday: our Shopify theme Occasion is 30% off. $33 instead of $48, until Dec 7.
> 3 store designs in 1 package (supermarket + 2 fashion), mega menu, wishlist, compare, daily deals built in.
> Demos: {link}

### YouTube

Thêm dòng đầu vào mô tả 2 video (Studio → Details), bỏ đi sau 7/12:

> 🖤 Black Friday: Occasion is 30% off ($33 instead of $48) until December 7 → {link YouTube}

Bình luận ghim: cùng nội dung.

### Email — chỉ người đã liên hệ support / từng hỏi về Occasion

Tiêu đề: `Occasion is $33 until December 7`

> Hi {name},
>
> A quick heads-up since you asked about Occasion before: it’s on sale for Black Friday, $33 instead of $48 until December 7.
> Version 2.0 is a full rebuild for Online Store 2.0 with 3 store designs. Each client store needs its own license, so this
> is a good week to pick up the ones you’ll need.
>
> Demos and docs: {link Email}
>
> Thanks,
> {your name}, iPhoenix Themes

Không gửi hàng loạt cho danh sách lạ.

### Cộng đồng (chỉ nơi luật cho phép, ghi rõ mình là tác giả)

> Disclosure: I made this. Our Shopify 2.0 theme Occasion is 30% off for Black Friday ($33 instead of $48, until Dec 7).
> Three store designs (supermarket + two fashion) with mega menus, wishlist, compare and daily deals built in. Happy to answer questions.

## 3. Lịch

| Ngày | Việc |
|---|---|
| T6 27/11 | Mục 1 (giá, banner, description, preview, intro, comment) · Facebook · X · mô tả YouTube |
| T7 28/11 | Email cho người đã trao đổi · trả lời comment |
| T2 30/11 | X + Facebook “Cyber Monday: still $33” |
| T5 3/12 | Facebook / LinkedIn nhắc “Ends December 7” |
| CN 6/12 | X “Last 2 days” |
| T2 7/12 | Bài “Ends tonight” |
| T3 8/12 | **Kết thúc** (mục 4) |

## 4. Ngày 8/12 — tắt sale

> **15/12: đã làm trong code cùng bản 2.1.0.** Intro `enabled: false` (cache `?v=20261215`), preview thường
> `occasion-preview-v2.1.0.zip` (badge "2.1 UPDATE"), description không còn banner sale. Gói upload và lời nhắn
> reviewer: `dist/themeforest-upload/` và `themeforest/content/05-message-to-reviewer.md` mục "Update 2.1.0".

- [ ] ThemeForest: giá về **$48** (hoặc discount tự hết); Theme Preview = `dist/themeforest-upload/3-theme-preview/occasion-preview-v2.1.0.zip`
      (bản thường, `npm run release`); xoá khối banner Black Friday ở đầu Description; bỏ ghim comment.
- [x] Page intro: `enabled: false` trong `page-intro/assets/intro.js` (15/12) — **upload lại `index.html` + `assets/intro.js` + `assets/intro.css`**.
- [ ] YouTube: xoá dòng Black Friday trong mô tả và bình luận ghim.
- [ ] GA4 › Traffic acquisition › campaign `black-friday-2026`: lượt vào, `buy_click`; Envato: số sale 27/11 → 7/12 so với 2 tuần trước.
