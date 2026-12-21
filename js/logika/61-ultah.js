/* =====================================================================
 * SIMONIKA — KALENDER ULANG TAHUN (v1.3)
 * Daftar Guru & Tendik atau Peserta Didik, diurutkan dari milad terdekat:
 * usia (tahun-bulan, menuju ke-N), lama pengabdian dari TMT / lama belajar,
 * tempat lahir, status kepegawaian & peran akun. Ucapan dikirim lewat WA.
 * ===================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};

/* selisih dua tanggal dalam {th, bln} (penuh), null bila tanggal tidak valid / di masa depan */
CC.selisihBulan = function (dari, sampai) {
  var a = String(dari || '').match(/(\d{4})-(\d{2})-(\d{2})/), b = String(sampai || '').match(/(\d{4})-(\d{2})-(\d{2})/);
  if (!a || !b) return null;
  var n = (+b[1] - +a[1]) * 12 + (+b[2] - +a[2]) - (+b[3] < +a[3] ? 1 : 0);
  return n < 0 ? null : { th: Math.floor(n / 12), bln: n % 12 };
};
/* milad berikutnya (hari ini dihitung): {tanggal, hari, ke} — 29 Feb dirayakan 28 Feb pada tahun biasa */
CC.miladBerikut = function (tglLahir, hari) {
  var m = String(tglLahir || '').match(/(\d{4})-(\d{2})-(\d{2})/); if (!m) return null;
  var kabisat = function (y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; };
  var pada = function (y) { return y + '-' + (m[2] === '02' && m[3] === '29' && !kabisat(y) ? '02-28' : m[2] + '-' + m[3]); };
  var y = +hari.slice(0, 4), t = pada(y);
  if (t < hari) t = pada(y + 1);
  return { tanggal: t, hari: CC.selisihHari(hari, t), ke: +t.slice(0, 4) - (+m[1]) };
};

CC.baca('ultah.kalender', 'SA KS TU', function (ctx, p) {
  var jenis = p.jenis === 'Siswa' ? 'Siswa' : 'Pegawai', hari = CC.wib().tgl, bln = hari.slice(5, 7), out = [], tanpa = [];
  if (jenis === 'Pegawai') {
    CC.semua('Pegawai').filter(function (g) { return (g.status || 'aktif') === 'aktif'; }).forEach(function (g) {
      var mb = CC.miladBerikut(g.tgl_lahir, hari);
      if (!mb) { tanpa.push(g.nama); return; }
      out.push({ jenis: 'Pegawai', id: g.NIP, nama: g.nama, jk: g.jenis_kelamin || '', jabatan: g.jabatan || g.kategori || '', kategori: g.kategori || '',
        peran: CC.labelPeranPeg(g.NIP, g), status_kep: g.status_kepegawaian || '', tempat_lahir: g.tempat_lahir || '', tgl_lahir: String(g.tgl_lahir).slice(0, 10),
        tmt: String(g.tmt || '').slice(0, 10), foto: g.foto_id || '', hp: g.no_wa || '', milad: mb.tanggal, hari: mb.hari, ke: mb.ke,
        usia: CC.selisihBulan(g.tgl_lahir, hari), abdi: CC.selisihBulan(g.tmt, hari) });
    });
  } else {
    CC.siswaAktif().forEach(function (s) {
      var mb = CC.miladBerikut(s.tgl_lahir, hari);
      if (!mb) { tanpa.push(s.nama); return; }
      var masuk = /^\d{4}$/.test(String(s.tahun_masuk || '').trim()) ? String(s.tahun_masuk).trim() + '-07-13' : '';
      out.push({ jenis: 'Siswa', id: s.NIS, nama: s.nama, jk: s.jenis_kelamin || '', kelas: CC.nKelas(s.kelas), id_kelas: s.kelas, program: s.program || '', cita: s.cita_cita || '',
        tempat_lahir: s.tempat_lahir || '', tgl_lahir: String(s.tgl_lahir).slice(0, 10), tahun_masuk: s.tahun_masuk || '', foto: s.foto_id || '',
        ortu: s.nama_ortu || '', hp: s.no_wa_ortu || '', hp_siswa: s.no_wa || '', milad: mb.tanggal, hari: mb.hari, ke: mb.ke,
        usia: CC.selisihBulan(s.tgl_lahir, hari), abdi: masuk ? CC.selisihBulan(masuk, hari) : null });
    });
  }
  out.sort(function (a, b) { return a.hari - b.hari || (a.nama < b.nama ? -1 : 1); });
  return {
    jenis: jenis, hari: hari, list: out, tanpaTanggal: tanpa.length, tanpaNama: tanpa.slice(0, 20),
    stat: { total: out.length, hariIni: out.filter(function (x) { return x.hari === 0; }).length, n30: out.filter(function (x) { return x.hari <= 30; }).length,
      bulanIni: out.filter(function (x) { return x.tgl_lahir.slice(5, 7) === bln; }).length, terdekat: out[0] || null }
  };
});
