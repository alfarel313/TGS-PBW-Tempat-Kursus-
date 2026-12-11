# 🌙 LUNA Color Palette

Palet **LUNA** terdiri dari lima warna biru-teal yang bergradasi dari terang ke gelap. Kesan yang dibangun: **tenang, profesional, modern, dan terpercaya**, seperti langit malam yang jernih atau air laut yang dalam.

---

## 🎨 Ringkasan Warna

| Nama | Hex | Peran di Web |
|------|-----|--------------|
| Luna Mist | `#A7EBF2` | Aksen terang, highlight, background lembut |
| Luna Aqua | `#54ACBF` | Warna aksen / interaktif (link, ikon, hover) |
| Luna Ocean | `#26658C` | Warna utama (primary) untuk tombol & elemen penting |
| Luna Deep | `#023859` | Warna sekunder, header, footer, navbar |
| Luna Night | `#011C40` | Background gelap, teks utama pada tema terang |

---

## 🔍 Penjelasan Tiap Warna

### 1. Luna Mist: `#A7EBF2`
Biru muda kehijauan yang segar dan lembut.
- **Kesan:** bersih, ringan, ramah.
- **Pemakaian:** background kartu, badge, highlight teks, efek hover halus, atau teks di atas background gelap.
- **Catatan:** jangan dipakai sebagai warna teks di atas background putih karena kontrasnya rendah.

### 2. Luna Aqua: `#54ACBF`
Teal sedang yang hidup tetapi tetap kalem.
- **Kesan:** segar, aktif, dan mengundang.
- **Pemakaian:** link, ikon, garis pemisah, progress bar, tombol sekunder, dan status hover.
- **Catatan:** cocok sebagai aksen di atas background gelap (`#023859` / `#011C40`).

### 3. Luna Ocean: `#26658C`
Biru laut yang seimbang, tidak terlalu terang dan tidak terlalu gelap.
- **Kesan:** stabil, profesional, dapat dipercaya.
- **Pemakaian:** **warna utama (primary)** seperti tombol CTA, tab aktif, judul section, dan elemen navigasi.
- **Catatan:** teks di atasnya sebaiknya putih atau `#A7EBF2`.

### 4. Luna Deep: `#023859`
Biru tua yang pekat dan elegan.
- **Kesan:** serius, kokoh, berkelas.
- **Pemakaian:** navbar, header, footer, sidebar, dan section dengan background gelap.
- **Catatan:** pasangkan dengan teks `#A7EBF2` atau putih agar mudah dibaca.

### 5. Luna Night: `#011C40`
Biru malam yang hampir hitam, warna paling gelap di palet.
- **Kesan:** dalam, mewah, fokus.
- **Pemakaian:** background utama dark mode, teks utama (pada tema terang), dan bayangan atau overlay.
- **Catatan:** sebagai pengganti hitam murni agar tampilan terasa lebih hangat dan konsisten.

---

## 🌗 Gradasi

Palet ini juga bisa dipakai sebagai gradient agar tampilan lebih hidup:

```css
/* Background hero / header */
background: linear-gradient(135deg, #54ACBF 0%, #26658C 50%, #011C40 100%);

/* Tombol dengan efek gradien */
background: linear-gradient(135deg, #A7EBF2 0%, #54ACBF 100%);
```

---

## 💻 CSS Variables (siap pakai)

```css
:root {
  --luna-mist:  #A7EBF2;
  --luna-aqua:  #54ACBF;
  --luna-ocean: #26658C;
  --luna-deep:  #023859;
  --luna-night: #011C40;

  /* Peran */
  --color-primary:    var(--luna-ocean);
  --color-secondary:  var(--luna-deep);
  --color-accent:     var(--luna-aqua);
  --color-highlight:  var(--luna-mist);
  --color-bg-dark:    var(--luna-night);
  --color-text-light: var(--luna-mist);
}
```

---

## 🧩 Contoh Penerapan di Web

| Elemen | Warna |
|--------|-------|
| Background halaman (dark) | `#011C40` |
| Navbar / Footer | `#023859` |
| Tombol utama (CTA) | `#26658C` dengan teks putih |
| Tombol hover / link | `#54ACBF` |
| Teks di background gelap | `#A7EBF2` |
| Kartu / highlight | `#A7EBF2` dengan teks `#011C40` |

---

## ✅ Tips Penggunaan

- Gunakan komposisi **60 – 30 – 10**: 60% warna gelap (`#011C40` / `#023859`), 30% warna utama (`#26658C`), 10% aksen (`#54ACBF` / `#A7EBF2`).
- Pastikan **kontras teks** cukup: teks terang di background gelap, teks gelap di background terang.
- Hindari memakai terlalu banyak warna terang sekaligus agar tampilan tetap tenang.
- Gunakan `#A7EBF2` secukupnya sebagai "cahaya" yang menarik perhatian pada elemen penting.
