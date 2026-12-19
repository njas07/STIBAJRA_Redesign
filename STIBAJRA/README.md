# STIBAJRA • Frontend

Ekstrak ZIP dan buka folder STIBAJRA di VS Code. Buka index.html langsung atau gunakan Live Server agar preferensi tema konsisten antarhalaman. Tidak perlu npm.

- index.html memuat halaman publik. Klik Login untuk membuka demo. Di HP buka menu ☰ lalu Portal siswa.
- dashboard.html memuat data contoh dan dialog simulasi.
- style.css mengatur tema di :root dan [data-theme=dark]. Tata letak tablet mulai 700px dan desktop 920px.
- script.js mengatur navigasi, filter, simulasi, dan animasi. Ubah durasi di gsap.timeline. Intro berjalan saat membuka beranda tanpa hash. Preferensi reduced motion menonaktifkan animasi.
- assets berisi gambar sekolah, Poppins (OFL.txt) dan GSAP 3.13.0 (https://gsap.com/standard-license/).

Referensi Figma https://www.figma.com/design/OOk02I504b7Pj1ObrNANOn

## Sebelum publikasi

Periksa ulang alamat, tautan eksternal, informasi pendaftaran dan konten resmi. Tautan sejarah, visi dan akreditasi sementara mengarah ke situs utama. Tautan eksternal membutuhkan internet.

Login/Keluar hanya berpindah halaman. Dashboard dapat dibuka siapa saja. Seluruh data siswa fiktif. Jangan masukkan data asli. Formulir izin tidak dikirim atau disimpan. Tidak ada pengambilan GPS, penerbitan QR, transaksi poin, absensi atau validasi server. Hanya preferensi tema disimpan lokal. Tambahkan backend dengan autentikasi dan otorisasi per pengguna sebelum memproses data siswa.
