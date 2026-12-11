# Panduan Sinkronisasi Google AI Studio -> GitHub -> Cloudflare

Agar setiap pembaruan di Google AI Studio otomatis tersinkron ke GitHub dan ter-deploy ke Cloudflare Pages / Workers:

## 1. Sinkronkan Source Code ke GitHub
- Klik ikon **GitHub** (Export / Save to GitHub) di pojok kanan atas Google AI Studio, pilih repository Anda, lalu tekan **Push**.
- Atau ekstrak file `sf-pg2-source-github.zip` lalu upload/push seluruh isinya ke branch `main` repository GitHub Anda.

## 2. Hubungkan Repository GitHub ke Cloudflare Pages
1. Buka **Cloudflare Dashboard** -> menu **Workers & Pages** -> klik **Create** -> pilih tab **Pages** -> **Connect to Git**.
2. Pilih repository GitHub Anda (`main` branch).
3. Isi pengaturan build:
   - **Framework preset**: `Vite` (atau `None`)
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Klik **Save and Deploy**.

*(Catatan: File `public/_redirects`, `public/_headers`, dan `wrangler.jsonc` sudah disertakan agar routing SPA dan pembaruan cache PWA berjalan otomatis di Cloudflare.)*

## 3. Izinkan Domain Cloudflare di Firebase Authentication
Agar login Google di domain Cloudflare (`*.pages.dev` / custom domain) berjalan lancar:
1. Buka **Firebase Console** (`quiet-philosophy-bwpgt`) -> **Authentication** -> **Settings** -> **Authorized domains**.
2. Klik **Add domain**, lalu masukkan domain Cloudflare Anda (misal `nama-project.pages.dev`).

## 4. Alur Update Selanjutnya
Setiap kali ada perubahan baru di Google AI Studio:
1. Klik **Sync / Push to GitHub** di pojok kanan atas AI Studio.
2. Cloudflare otomatis mendeteksi commit baru di GitHub dan memperbarui website live Anda dalam ±1 menit.
