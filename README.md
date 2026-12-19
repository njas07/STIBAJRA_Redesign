<div align="center">

<img src="assets/logo-original.png" alt="Logo SMK TI Bali Global Jimbaran" width="120">

# STIBAJRA • Redesign

**Redesain website SMK TI Bali Global Jimbaran**
Bersih, cepat, dan nyaman dibuka di HP.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-2ea44f?style=for-the-badge&logo=github)](https://njas07.github.io/STIBAJRA_Redesign/)
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)](#)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)](#)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](#)
[![GSAP](https://img.shields.io/badge/GSAP-3.13.0-88CE02?style=for-the-badge&logo=greensock&logoColor=black)](https://gsap.com)

[Lihat Demo](https://njas07.github.io/STIBAJRA_Redesign/) · [Referensi Figma](https://www.figma.com/design/OOk02I504b7Pj1ObrNANOn)

</div>

---

## Tentang Proyek

STIBAJRA Redesign adalah proyek **frontend statis** untuk menampilkan ulang website SMK TI Bali Global Jimbaran dengan tampilan modern. Tidak memakai framework dan **tidak perlu npm**, cukup HTML, CSS, dan JavaScript.

## Fitur Utama

| | Fitur | Keterangan |
|---|---|---|
| 🌗 | **Mode terang & gelap** | Tema diatur lewat `:root` dan `[data-theme="dark"]`, pilihan tersimpan di perangkat |
| 📱 | **Responsif** | Tata letak tablet mulai 700px dan desktop mulai 920px, menu ☰ khusus HP |
| ✨ | **Animasi halus** | GSAP, SplitText, dan ScrambleText, plus intro saat membuka beranda |
| ♿ | **Ramah aksesibilitas** | Preferensi *reduced motion* otomatis menonaktifkan animasi |
| 🎓 | **Portal siswa (demo)** | Dashboard dengan data contoh dan dialog simulasi |
| 🗓️ | **Kalender & pengumuman** | Halaman khusus kalender akademik dan pengumuman |

## Halaman

| File | Isi |
|---|---|
| `index.html` | Halaman publik: profil, jurusan, dan navigasi utama |
| `kalender.html` | Kalender akademik |
| `pengumuman.html` | Daftar pengumuman |
| `dashboard.html` | Demo portal siswa dengan data fiktif |

## Struktur Folder

```text
STIBAJRA_Redesign/
├── assets/            # gambar sekolah, font Poppins (OFL.txt), GSAP 3.13.0
├── index.html
├── kalender.html
├── pengumuman.html
├── dashboard.html
├── style.css          # tema, layout, responsif
├── script.js          # navigasi, filter, simulasi, animasi
└── README.md
```

## Cara Menjalankan

```bash
git clone https://github.com/njas07/STIBAJRA_Redesign.git
cd STIBAJRA_Redesign
```

Lalu buka folder di VS Code dan jalankan `index.html` dengan **Live Server** agar preferensi tema konsisten antarhalaman. Membuka `index.html` langsung dari folder juga bisa.

## Kustomisasi Cepat

- **Durasi animasi**: ubah di `gsap.timeline` pada `script.js`
- **Warna tema**: ubah variabel di `:root` dan `[data-theme="dark"]` pada `style.css`
- **Breakpoint**: tablet `700px`, desktop `920px`

## Sebelum Dipublikasikan Resmi

- Periksa ulang alamat, tautan eksternal, informasi pendaftaran, dan konten resmi sekolah.
- Tautan sejarah, visi, dan akreditasi masih mengarah ke situs utama sekolah.
- Tautan eksternal membutuhkan koneksi internet.

> ⚠️ **Catatan penting**
> Ini adalah **demo frontend**. Tombol Login/Keluar hanya berpindah halaman dan dashboard bisa dibuka siapa saja. Seluruh data siswa **fiktif**, jadi jangan masukkan data asli.
> Formulir izin tidak dikirim atau disimpan. Tidak ada pengambilan GPS, penerbitan QR, transaksi poin, absensi, atau validasi server. Hanya preferensi tema yang disimpan secara lokal.
> Tambahkan backend dengan autentikasi dan otorisasi per pengguna sebelum memproses data siswa.

## Lisensi & Kredit

- Font **Poppins** dilisensikan di bawah SIL OFL (lihat `assets/OFL.txt`)
- **GSAP 3.13.0**: [gsap.com/standard-license](https://gsap.com/standard-license/)
- Desain dan pengembangan oleh **Jason Kevin Penicho**