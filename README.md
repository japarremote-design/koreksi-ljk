# Koreksi LJK

Aplikasi koreksi lembar jawaban pilihan ganda (50 soal, A–D) dari foto.
Foto diproses langsung di HP/laptop (tidak di-upload). Yang disimpan hanya jawaban + nilai, ke `data.json` di repo GitHub.

## Isi
- `index.html` — aplikasi (Koreksi, Kunci, Rekap, unduh Excel)
- `api/data.js` — fungsi Vercel untuk baca/tulis `data.json` di GitHub

## Deploy (gratis)
1. **Repo kode** (publik): buat repo `koreksi-ljk`, upload `index.html`, folder `api/`, dan `README.md`.
2. **Repo data** (privat): buat repo `koreksi-ljk-data`, centang *Add a README* supaya branch `main` ada. `data.json` dibuat otomatis saat simpan pertama.
3. **Token GitHub**: Settings → Developer settings → Fine-grained tokens → Generate.
   Repository access: hanya `koreksi-ljk-data`. Permissions → Contents: **Read and write**.
4. **Vercel**: Add New → Project → import `koreksi-ljk` → Framework: *Other* → Environment Variables:
   | Nama | Isi |
   |---|---|
   | `GITHUB_TOKEN` | token dari langkah 3 |
   | `GITHUB_REPO` | `namaakun/koreksi-ljk-data` |
   | `APP_PIN` | **wajib**, minimal 8 karakter campuran huruf + angka. Dipakai semua guru. |
   | `ADMIN_PIN` | **wajib** untuk hapus ujian, hapus daftar kelas, dan pulihkan backup. Minimal 8 karakter, beda dari `APP_PIN`, hanya untuk admin. |
   | `GITHUB_BRANCH` | (opsional) default `main` |
   Lalu **Deploy**. Kalau `APP_PIN` kosong atau kurang dari 8 karakter, server menolak bekerja (aman secara bawaan).

Tanpa variabel di atas aplikasi tetap jalan dalam *mode lokal* (data hanya di browser itu).

## Keamanan
- PIN salah 10 kali dari satu alamat IP → dikunci 15 menit. Pakai PIN panjang, jangan tanggal lahir / 1234.
- PIN tersimpan di HP 30 hari, lalu diminta lagi. Tombol **Keluar** menghapus PIN & data dari HP itu.
- Ganti `APP_PIN` (lalu Redeploy) kalau ada HP hilang atau guru berhenti.
- Header keamanan (CSP, anti-iframe, dll.) ada di `vercel.json`. SheetJS disimpan sendiri di `vendor/` (paket resmi npm `xlsx@0.18.5`, hanya dipakai untuk *menulis* Excel).
- **Data pribadi siswa (UU PDP):** repo data wajib **privat**. Setiap simpan menjadi commit, jadi data lama tetap ada di riwayat git repo data walau sudah "dihapus" di aplikasi — sekaligus berguna sebagai cadangan. Untuk menghapus permanen, hapus/buat ulang repo data.

## Cara pakai
1. Tab **Kunci**: cek kunci & bonus (sudah terisi AAS Ganjil 2026/2027, 40 soal, bonus no. 25 & 40). Bisa juga *Ambil kunci dari foto*.
   Ujian/mapel lain: tombol **+ Ujian**.
2. Tab **Siswa** (sekali saja): isi kelas, tempel daftar nama urut absen.
3. Tab **Koreksi**: isi kelas & no. absen awal (nama terisi otomatis; foto tulisan nama di lembar juga ditampilkan) → foto/upload LJK → cek → **Simpan ke rekap**. Bisa pilih banyak foto sekaligus.
   Salah baca? Ketuk bulatan di gambar atau kotak nomornya.
4. Tab **Rekap**: filter per kelas, daftar siswa yang belum dikoreksi, rata-rata, analisis butir soal, **Unduh Excel**.

Nilai = (benar + bonus) ÷ jumlah soal × 100. Jawaban ganda dihitung salah.

## Tips foto
Foto dari atas, terang, tanpa bayangan; seluruh kotak nomor 1–50 masuk (boleh miring/menyamping).
Kalau gagal terbaca, geser 4 titik biru ke bulatan 1-A, 41-D, 10-A, 50-D.
