# Portal STIBAJRA

Frontend memanggil Laravel melalui /portal-session dan /admin-api pada origin yang sama. Dashboard menggunakan sesi server dan token CSRF. Login untuk halaman dinamis membutuhkan backend aktif.

Di komputer pengembangan, nyalakan MySQL XAMPP lalu buka Mulai-Admin.cmd. Kunjungi http://127.0.0.1:8088/login.html. Petunjuk backend lokal ada di backend/README.md.

Folder backend, SQL, konfigurasi privat, log dan peluncur lokal dikecualikan dari Git. Periksa git status dan git diff --cached --name-only sebelum push. GitHub Pages memerlukan hosting HTTPS terpisah untuk portal dinamis.
