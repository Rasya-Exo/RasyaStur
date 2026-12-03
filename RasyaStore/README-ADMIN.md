# RasyaStore Admin, Katalog, dan Supabase

Dokumen ini menjelaskan fitur yang ditambahkan pada source lokal. Fitur cloud belum aktif sampai migrasi SQL dan Edge Function diterapkan ke project Supabase yang benar.

## File yang ditambahkan

- `admin.html`, `admin.css`, `admin.js`: login Supabase Auth.
- `dashboard.html`, `dashboard.js`: dashboard dengan verifikasi peran, ringkasan, CRUD produk/testimoni/pengumuman/banner, dan pengelolaan status pesanan.
- `supabase-client.js`: satu client browser yang dipakai website dan halaman admin.
- `catalog.js`, `catalog.css`: katalog Free Fire dan Mobile Legends, filter, pencarian, urut harga, paginasi, detail, galeri, dan pembuatan pesanan.
- `testimonials.js`, `testimonials.css`: daftar Direct/Rekber yang hanya membaca transaksi berhasil dan terverifikasi.
- `store-content.js`, `store-content.css`: banner aktif dari Supabase.
- `supabase/migrations/202611290001_rasyastore_admin_catalog.sql`: tabel, role, RLS, bucket, dan fungsi database.
- `supabase/functions/create-order/index.ts`: validasi serta pencatatan pesanan melalui Edge Function.
- `supabase/config.toml`: konfigurasi autentikasi Edge Function yang menerima publishable key.

## Sebelum menerapkan migrasi

1. Pastikan project Supabase yang dipilih benar. Migrasi lokal belum dijalankan.
2. Periksa tabel, kebijakan RLS, bucket, dan fungsi yang sudah ada di project tersebut. Migrasi memakai nama `products`, `testimonials`, `orders`, `announcements`, `banners`, dan beberapa nama bucket yang umum; bila sudah ada, bandingkan skema dan kebijakan dulu.
3. Jalankan isi migrasi melalui lingkungan pengembangan/preview terlebih dahulu. Jangan jalankan langsung pada production sebelum memeriksa hasil dan backup data yang sudah ada.
4. Pastikan Realtime diaktifkan untuk `products`, `testimonials`, `orders`, `announcements`, dan `banners` agar dashboard dan halaman publik menerima pembaruan.

Migrasi sengaja tidak membuat akun admin. RLS tetap menjadi pengaman; halaman yang tersembunyi di browser bukan kontrol akses.

## Membuat akses admin

1. Di Supabase Dashboard, buat atau undang pengguna melalui **Authentication → Users**. Jangan memasukkan password ke file project atau chat.
2. Salin UUID pengguna dari daftar tersebut.
3. Setelah migrasi diterapkan, jalankan perintah SQL berikut di SQL Editor dengan UUID admin yang benar:

```sql
insert into public.admin_roles (user_id, role, is_active)
values ('UUID-PENGGUNA-AUTH', 'super_admin', true);
```

4. Buka `/admin.html`, login, lalu pastikan dashboard dapat membaca `admin_roles`.

Form admin menerima username alias. Atur `ADMIN_LOGIN_USERNAME` dan `ADMIN_AUTH_EMAIL` di Environment Variables Vercel agar API server memetakan username ke akun Supabase Auth. Isi juga `SUPABASE_URL` dan `SUPABASE_PUBLISHABLE_KEY`. Password tetap diverifikasi Supabase dan tidak disimpan dalam JSON atau source frontend. Untuk lokal, gunakan nilai yang sama di `.env.local` (file ini diabaikan Git).

Hanya pemilik database yang boleh menambah atau menonaktifkan admin melalui SQL. Dashboard tidak memberi admin kemampuan mengangkat admin lain.

## Menjalankan lokal

Website berupa file statis, tetapi fitur Supabase memerlukan HTTP dan internet. Dari root folder project, jalankan salah satu server file statis, misalnya:

```powershell
python -m http.server 8000
```

Buka `http://localhost:8000/`. Halaman admin berada di `http://localhost:8000/admin.html`. Untuk menguji pesanan lokal, jalankan Supabase CLI local stack dan serve Edge Function dengan konfigurasi lokal yang tidak disimpan ke Git.

## Pesanan dan Edge Function

- Form pemesanan mengirim ID produk, nama, dan kontak ke `create-order`.
- Harga selalu diambil dari database. Fungsi SQL mengunci produk saat membuat order, menahan stok, dan membatasi tiga pesanan per kontak dalam sepuluh menit.
- Pesanan baru berstatus `waiting`; produk berstatus `reserved`. Admin mengubah status melalui fungsi database yang memeriksa role admin dan mengubah stok secara bersamaan.
- Edge Function menggunakan `@supabase/server` serta secret project yang disediakan Supabase. Secret tidak dibutuhkan di browser atau Vercel dan tidak boleh ditempel ke source.
- Setelah perubahan config, Edge Function perlu di-deploy ke Supabase secara terpisah. Source repo tidak menjalankan deployment otomatis.

## Foto dan privasi

- Upload admin menerima JPG, PNG, atau WEBP hingga 12 MB per file dan maksimal 8 foto per form.
- `product-media`, `testimonial-media`, dan `banner-media` adalah bucket privat. Foto produk/banner hanya dapat diberi signed URL saat data aktif; foto testimoni hanya saat status verifikasi `verified` dan transaksi `success`.
- Testimoni pending atau ditolak tidak tampil di publik. URL foto testimoni publik bersifat sementara.
- Jangan mengisi ID akun dengan email, password, token, atau kredensial login. `attributes` hanya menerima properti game yang diizinkan seperti `level`, `skins_count`, `bundles_count`, `items_count`, `heroes_count`, `rank`, dan `achievements`.

## Vercel

Untuk website statis, root deployment harus berisi `index.html` beserta file yang dirujuk. Tidak perlu build command untuk halaman statis. Tidak ada deployment Vercel yang dijalankan dari pekerjaan ini.

Frontend memakai URL Supabase dan publishable key di `supabase-client.js`; publishable key memang digunakan browser dan harus dibatasi dengan RLS. Secret key tidak boleh diletakkan di Vercel frontend atau repository.

## Batasan yang perlu diuji

- Remote schema, RLS, Auth, Storage, Realtime, serta Edge Function belum diverifikasi karena belum diakses atau diubah.
- SQL belum dijalankan pada project Supabase.
- Login, upload, CRUD, pemesanan, realtime, responsivitas, dan browser belum diuji runtime.
- Migrasi perlu dibandingkan dengan skema production aktual sebelum diterapkan, terutama karena workspace lokal tidak menyertakan snapshot database.
