# RasyaStore WEB 1.0.5

> Dokumentasi ini mencerminkan source code yang tersedia. Konfigurasi akun Supabase dan Vercel belum diperiksa melalui dashboard.

> **Pembaruan 29 November 2026:** Source lokal kini memiliki halaman admin, katalog akun, testimoni Direct/Rekber, migrasi SQL, serta Edge Function pesanan. Lihat [README-ADMIN.md](README-ADMIN.md) untuk dokumentasi terbaru dan langkah aktivasi. Bagian A–G di bawah merekam audit sebelum penambahan tersebut; database remote belum diperiksa atau diubah.

## Daftar Isi

- [A. Gambaran Proyek](#a-gambaran-proyek)
- [B. Arsitektur Proyek](#b-arsitektur-proyek)
- [C. Dokumentasi Fitur](#c-dokumentasi-fitur)
- [D. Integrasi Supabase](#d-integrasi-supabase)
- [E. Alur Data](#e-alur-data)
- [F. Keamanan](#f-keamanan)
- [G. Masalah yang Diketahui dan Utang Teknis](#g-masalah-yang-diketahui-dan-utang-teknis)
- [H. Panduan Instalasi dan Pengembangan](#h-panduan-instalasi-dan-pengembangan)
- [I. Deployment](#i-deployment)
- [AI CODING AGENT GUIDELINES](#ai-coding-agent-guidelines)
- [K. Riwayat Versi](#k-riwayat-versi)
- [Dokumentasi fitur admin terbaru](README-ADMIN.md)

## A. Gambaran Proyek

**Nama:** RasyaStore WEB
**Versi terdeteksi:** 1.0.5 (dari judul dan komentar source)
**Tujuan:** Website informasi dan layanan Rasya Stur, meliputi komunitas WhatsApp, informasi pembayaran, konfirmasi manual, COD, profil lokal buyer, FAQ, pengumuman, dan testimoni.

Website menggunakan satu halaman HTML dengan aset CSS dan JavaScript yang dipisah ke file masing-masing. Sebagian data disimpan di perangkat. Klien Supabase mendefinisikan beberapa operasi cloud, tetapi banyak di antaranya belum tersambung ke UI.

**Teknologi:** HTML5, CSS, JavaScript native, localStorage/sessionStorage, Supabase JS SDK v2 via CDN, WhatsApp, Google Maps. Beberapa gambar tertanam sebagai data URI/Base64 di JavaScript.

## B. Arsitektur Proyek

| File | Kegunaan |
| --- | --- |
| index.html | Struktur halaman dan konfigurasi tautan aset. Memuat styles.css dan script.js. |
| styles.css | Seluruh blok CSS website, termasuk gaya yang sebelumnya ditulis sebagai atribut style. |
| script.js | Logika website, konfigurasi konten, aset Base64, dan integrasi client Supabase. |
| testimony-editor.js / testimony-editor.css | Editor template testimoni, pengolahan canvas lokal, ekspor, draft, dan styling terisolasi. |
| scroll-effects.css | Gaya untuk scroll reveal, progress bar, tombol kembali ke atas, dan parallax ringan. |
| scroll-effects.js | Intersection Observer, reveal bertahap, progress scroll, state navbar, tombol kembali ke atas, dan parallax hero. |
| RasyaStore WEB 1.0.5.html | File referensi satu-file. Identik dengan backup sebelum perbaikan bug, bukan dengan struktur terpisah saat ini. |
| README.md | Dokumentasi proyek. |
| debug.log | Log lokal yang belum dilacak Git saat pemeriksaan; tidak menjadi bagian dari fitur website. |

Tidak ditemukan package.json, bundler, atau test runner. Halaman prank admin statis berada di `prank/login.admin.html`; website tetap tidak memerlukan build command.

Website menggunakan beberapa section sebagai halaman. Fungsi navigate(page) mengatur section mana yang memiliki kelas hidden; atribut data-page dan data-go menghubungkan kontrol navigasi. Gaya utama dimuat dari styles.css, tambahan animasi scroll dari scroll-effects.css, dan logika aplikasi dari script.js. SDK Supabase dimuat lebih dahulu dari jsDelivr; script.js lalu scroll-effects.js dijalankan di akhir body.

Data lokal menggunakan kunci rs_buyer_profile_v1, rs_transactions_v1, rs_testimonials_v1, dan rs_read_announcements_v1, serta preferensi zona waktu dan sesi perayaan. Data ini bukan akun tersinkron. Klien cloud terpisah mendefinisikan fungsi Supabase; definisi tersebut tidak membuktikan UI memakainya.

## C. Dokumentasi Fitur

Status berikut berdasarkan source, bukan pengujian layanan eksternal.

| Fitur | Implementasi dan elemen terkait | Status |
| --- | --- | --- |
| Welcome dan login pengunjung | #loginScreen, #thanksScreen, #rsLoginName, #loginBtn, #exploreBtn. Nama disimpan lokal dan dipakai dalam sapaan. | Alur UI lokal aktif; bukan autentikasi. Filter nama hanya di browser. |
| Beranda dan navigasi | #homePage, navigate(page), data-go, data-page. | Aktif sebagai navigasi satu halaman. |
| Profil owner | #profilePage, identitas statis, tautan lokasi Maps. | Aktif sebagai halaman informasi statis. |
| Grup dan channel | CONFIG.groups dirender oleh renderCommunityCards() ke #groupCards dan #channelCards. | Aktif menggunakan konfigurasi tautan WhatsApp statis. |
| DANA | CONFIG mengisi nomor/inisial; #copyDana menyalin dengan Clipboard API dan fallback. | Informasi dan tombol salin aktif; bukan pemrosesan pembayaran. |
| QRIS | CONFIG.qris ditampilkan di #qrisImage; openQris() dan closeQris() mengatur #qrisModal. | Tampilan gambar aktif; tidak memverifikasi pembayaran. |
| Konfirmasi pembayaran | #confirmForm memeriksa nama, 4 digit nomor, metode, nominal, tipe dan ukuran foto; #adminSubmit menyiapkan pesan WhatsApp. | Membuka WhatsApp. Foto harus dilampirkan manual; tidak ada upload atau createOrder dari formulir. |
| COD | #rsCodLocation, #rsCodMotor, #rsCodMap, #rsCodMapLink, #rsCodContact. Script membentuk query peta dan pesan WhatsApp. | Alur UI tersedia; lokasi tertentu perlu diverifikasi. Maps dan WhatsApp eksternal. |
| Profil buyer | rsGetBuyer(), rsSaveBuyer(), rsRenderBuyer(), #rsSaveBuyer. | Aktif di localStorage; tidak tersinkron dan bukan akun terautentikasi. |
| Riwayat transaksi | rsSaveTransaction(), rsRenderTransactions(), #rsTransactionList, #rsClearHistory. | Catatan lokal dibuat setelah WhatsApp terbuka; bukan bukti pembayaran/order terverifikasi. |
| Testimoni | RS_TESTIMONIALS kosong; rsRenderEntries() menampilkan empty state. rsGetTestimonials() membaca localStorage. | Belum ada data awal maupun alur UI yang terlihat untuk mengisi data. |
| Pengumuman dan badge | RS_ANNOUNCEMENTS kosong; rsGetUnread(), rsMarkAnnouncementsRead(), #rsAnnouncementsList. | Kerangka lokal ada; data cloud belum dipasang ke tampilan. |
| FAQ | #rsHelpList berisi details statis; pencarian menyaring jawaban; #rsHelpAdmin mengarah ke WhatsApp. | Aktif sebagai konten statis. |
| Zona waktu | rsUpdateIndonesiaClocks() dan script header untuk WIB/WITA/WIT. Preferensi disimpan lokal. | Aktif berdasarkan zona waktu browser. |
| Efek visual dan scrolling | Animasi/transisi lama, loader, ripple, tilt, IntersectionObserver, reveal bertahap untuk kartu dan section, variasi fade/zoom/blur/rotate/clip, progress bar, tombol kembali ke atas, header shadow, dan parallax halus pada hero. Sistem tambahan berada di scroll-effects.css dan scroll-effects.js. | Aktif dengan IntersectionObserver dan requestAnimationFrame; fallback langsung menampilkan konten bila observer tidak tersedia. Menghormati prefers-reduced-motion. |
| Perayaan kalender | Script rs-v101-holiday-celebration memakai tanggal statis dan sessionStorage. | Muncul pada tanggal yang ditentukan source, satu kali per sesi. |
| Halaman prank admin | `/prank/login.admin.html` menampilkan halaman statis tanpa form login dan tombol kembali ke halaman awal. | Bukan autentikasi; halaman dibuat untuk prank. |
| Login admin | `admin.html` menggunakan Supabase Auth dan pemeriksaan peran admin. | Memerlukan migrasi database serta peran admin yang dikonfigurasi. |
| Status cloud | #rsCloudStatus menampilkan hasil query pemeriksaan store_settings. | Pemeriksaan dasar satu query, bukan verifikasi seluruh integrasi. |

## D. Integrasi Supabase

### Konfigurasi

SDK Supabase v2 dimuat dari jsDelivr. Source membuat client dengan URL proyek dan publishable key yang tertanam di JavaScript browser. Nilai tersebut tidak dicantumkan di dokumentasi ini. Publishable key bukan secret server, tetapi juga bukan pengganti RLS, grants, dan validasi backend.

Klien mengatur persistensi sesi, refresh token, dan deteksi sesi dari URL. Tidak ditemukan penggunaan Supabase Storage.

### API client yang didefinisikan

Objek window.RasyaSupabase menyediakan API berikut:

| Metode | Operasi | Keterhubungan ke UI |
| --- | --- | --- |
| getProducts() | Membaca products aktif dan mengurutkannya. | Pemanggil dan render katalog tidak ditemukan. |
| getTestimonials() | Membaca testimonials yang disetujui. | Tidak terlihat terhubung ke daftar testimoni. |
| getAnnouncements() | Membaca announcements yang terbit dalam rentang waktu. | Tidak terlihat terhubung ke papan pengumuman/badge. |
| getBanners() | Membaca banners aktif. | UI/pemanggil tidak ditemukan. |
| createOrder(order) | Menyisipkan order dengan status awal dan memilih beberapa kolom hasil. | Tidak ditemukan pemanggil dari alur UI; skema aktual tidak tersedia untuk diverifikasi. |
| getSession() | Membaca sesi Supabase Auth. | Penggunaan UI tidak ditemukan. |
| subscribe(onChange) | Berlangganan perubahan products, testimonials, announcements, banners; menyediakan fungsi pelepas channel. | Channel dibuat dan event rasyastore:cloud-change dikirim, tetapi listener UI tidak ditemukan. |

Status cloud menjalankan query ke store_settings saat awal dan saat browser online. Label "Cloud terhubung" hanya berarti query tersebut tidak melempar error. Skema tabel lain dan status Realtime tetap tidak dapat diverifikasi dari source saja.

## E. Alur Data

| Fitur | Alur yang tampak dalam source | Kekurangan |
| --- | --- | --- |
| Pembayaran/konfirmasi | Browser memvalidasi input, menyiapkan teks WhatsApp, membuka chat admin, lalu menyimpan ringkasan ke localStorage jika tab berhasil dibuka. | Foto tidak diunggah; createOrder tidak dipanggil; pembayaran tidak diverifikasi. |
| Riwayat | rsGetTransactions() membaca localStorage; rsRenderTransactions() menampilkan data. Event storage, focus, dan visibility menyegarkan tampilan. | Hanya perangkat/browser yang sama; bisa diubah atau dihapus pengguna. |
| Testimoni | Array lokal kosong dirender sebagai empty state; pembaca lokal tersedia. Supabase getter ada. | Tidak ada alur admin/input yang ditemukan dan getter cloud tidak dipanggil UI. |
| Pengumuman | Array kosong; badge dan penanda baca memakai localStorage. Getter serta subscription cloud tersedia. | Data cloud dan event realtime tidak memperbarui UI. |
| Produk | Getter Supabase membaca produk aktif. | Tidak ada katalog/pemanggil yang ditemukan. |
| Banner | Getter Supabase membaca banner aktif. | Tidak ada komponen dinamis/pemanggil yang ditemukan. |
| Autentikasi owner lokal | Form login lokal sudah dihapus dari website. | File JSON lokal tidak lagi dibaca oleh website. |

## F. Keamanan

### Temuan aktual

- Form owner lokal dan pembacaan `owner-credentials.local.json` telah dihapus dari website. File kredensial lokal yang diabaikan Git tidak lagi dipakai oleh source website.
- Filter nama dan validasi formulir berjalan di client; pemeriksaan browser dapat dilewati dan bukan kontrol keamanan server.
- Profil serta transaksi disimpan lokal, dapat dimanipulasi atau dihapus, dan tidak terikat ke identitas terverifikasi.
- Konfigurasi publishable Supabase berada di client. Keamanan akses data bergantung pada kebijakan backend yang belum diperiksa.
- Aset dan SDK eksternal menjadi ketergantungan ketersediaan serta integritas pihak ketiga.

### Rekomendasi

1. Terapkan dan audit RLS serta grants minimum untuk setiap tabel sebelum mengaktifkan akses publik.
2. Gunakan backend/fungsi server tepercaya untuk operasi admin, otorisasi, dan validasi transaksi.
3. Validasi ulang identitas, nominal, status, tipe, ukuran, dan kepemilikan data di server.
4. Jangan menaruh service-role key, password, PIN, token privat, atau secret lain di HTML, README, atau riwayat Git.
5. Jika bukti transfer diunggah, atur validasi server dan kebijakan akses bucket dengan ketat.
6. Tinjau error cloud serta perubahan akses database sebelum rilis.

## G. Masalah yang Diketahui dan Utang Teknis

Temuan berikut dari pembacaan source, bukan pengujian runtime:

- API cloud produk, testimoni, pengumuman, banner, order, dan Auth belum tampak terhubung ke UI.
- Array awal testimoni dan pengumuman kosong. Kunci testimoni lokal dibaca, tetapi alur untuk mengisinya tidak ditemukan.
- Status transaksi lokal “menunggu” dibuat setelah WhatsApp dibuka, bukan setelah order tersimpan atau pembayaran diverifikasi.
- Panel simulasi tetap tidak menjalankan atau mengirim gangguan; akses owner lokal membaca file JSON development yang diabaikan Git.
- Beberapa area COD menggunakan query Maps sama untuk lokasi berbeda. Ciawitali dan Alun-Alun Pusakanagara berbagi query; tautan Masjid Sarmaja terlihat menggunakan pencarian Kantor Desa Rancadaka. Perlu konfirmasi pemilik.
- Fallback peta memakai event load iframe; status pemuatan konten lintas-origin tetap tidak dapat diverifikasi secara penuh.
- Beberapa area COD menggunakan query Maps sama untuk lokasi berbeda; titik temu benar perlu dikonfirmasi pemilik.
- File referensi masih berupa versi satu-file sebelum perbaikan dan pemisahan aset.
- Tidak ditemukan test otomatis, skrip build, atau konfigurasi package.
- README sebelumnya hanya berisi judul singkat.

## H. Panduan Instalasi dan Pengembangan

### Membuka dan menjalankan

1. Buka folder repository di Cursor atau VS Code.
2. Baca README dan bagian index.html terkait tugas.
3. index.html dapat dibuka di browser untuk melihat website. Pastikan styles.css, script.js, scroll-effects.css, dan scroll-effects.js berada di folder yang sama. Fitur CDN, Supabase, WhatsApp, dan Maps memerlukan internet serta konfigurasi eksternal.
4. Jika pembatasan browser mengganggu fitur pada file lokal, gunakan ekstensi server lokal editor atau server statis yang telah disetujui. Repository tidak menentukan perintah development server.

### Mengubah dan memeriksa

- Struktur halaman berada di index.html, gaya utama di styles.css, sistem animasi scroll di scroll-effects.css dan scroll-effects.js, serta logika/konfigurasi client di script.js. Cari ID dan nama fungsi terkait sebelum mengubah agar urutan pemuatan dan dependensi dipahami.
- Pertahankan desain serta pastikan tampilan desktop dan mobile.
- Periksa Console dan Network DevTools untuk error JavaScript, CDN, browser, dan Supabase. Jangan menyalin secret atau data pribadi ke log.
- Uji alur yang berubah secara manual. Tidak ada test otomatis atau perintah build yang ditemukan.
- Tinjau status dan diff Git sebelum menyiapkan perubahan. Jangan commit, push, atau deploy tanpa persetujuan pengguna.

### Supabase

Nama tabel/kolom dalam client bukan bukti bahwa skema tersebut tersedia. Cocokkan source dengan skema aktual, RLS, grants, Auth, dan publikasi Realtime pada proyek sebelum mengaktifkan integrasi. Jangan menambahkan secret privat ke frontend.

### GitHub dan Vercel

Branch lokal yang terdeteksi adalah main dan status pemeriksaan menunjukkan pelacakan origin/main. Repository yang dinyatakan pemilik adalah Rasya-Exo/RasyaStore; konfigurasi remote aktual tidak diverifikasi lewat dashboard. Secara umum Git menyimpan perubahan, GitHub meng-host repository, dan Vercel dapat deploy berdasarkan konfigurasi proyek. Trigger, build, domain, dan deployment aktual belum diverifikasi.

## I. Deployment

Arsitektur yang dinyatakan: GitHub (Rasya-Exo/RasyaStore), branch main, Vercel sebagai hosting frontend, dan Supabase sebagai backend. Source utama berupa satu HTML; langkah build khusus tidak ditemukan.

Alur yang diharapkan adalah perubahan ditinjau, dikirim ke repository mengikuti proses yang disetujui, kemudian Vercel dapat mengambil perubahan sesuai konfigurasi akun. Akses akun, konfigurasi build/output, domain, environment variables, trigger branch, dan status deployment belum diverifikasi. Jangan memasukkan secret ke file frontend publik.

## AI CODING AGENT GUIDELINES

1. Selalu baca README.md sebelum mulai mengerjakan tugas.
2. Baca bagian index.html yang berkaitan dengan tugas.
3. Pertahankan desain dan identitas visual RasyaStore.
4. Jangan menghapus fitur yang sudah ada tanpa izin.
5. Jangan merusak integrasi Supabase.
6. Jangan mengganti konfigurasi atau kredensial secara sembarangan.
7. Hindari membuat duplikasi fungsi dan event listener.
8. Pastikan perubahan responsif di desktop dan mobile.
9. Periksa console error dan lakukan pengujian setelah perubahan.
10. Dokumentasikan fitur baru atau perubahan arsitektur di README.
11. Jangan commit, push, atau deploy tanpa persetujuan pengguna.
12. Jika ada risiko perubahan besar, jelaskan dan minta persetujuan terlebih dahulu.

## K. Riwayat Versi

| Versi | Informasi yang dapat dipastikan |
| --- | --- |
| 1.0.5 | Versi tercantum pada judul/komentar source. File referensi identik dengan file utama saat diperiksa. Riwayat versi sebelumnya tidak tersedia dalam dokumentasi yang diperiksa. |
