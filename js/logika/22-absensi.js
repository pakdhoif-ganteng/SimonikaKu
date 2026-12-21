/* =====================================================================
 * SIMONIKA — ABSENSI LANJUTAN (v1.3)
 *   • Kalender kerja efektif: libur rutin mingguan + tanggal merah
 *     (terpisah untuk pegawai & KBM)
 *   • Monitoring harian jam masuk/pulang + deteksi keterlambatan
 *   • Rekap persentase kehadiran & keterlambatan (standar minimal 75%)
 *     untuk rentang tanggal bebas / satu bulan penuh (dasar hitung gaji)
 *   • Pengaturan titik lokasi + batas jam masuk/pulang dalam satu form
 * ===================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
CC.JENIS_LIBUR = ['Libur Nasional', 'Libur Persyarikatan', 'Libur Akademik', 'Cuti Bersama'];
CC.R_MONITOR = 'SA KS WK KY PP TU';

CC.dow = function (tgl) { return new Date(String(tgl).slice(0, 10) + 'T00:00:00Z').getUTCDay(); };
/* untuk: 'pegawai' | 'kbm'. Nilai '-' = tidak ada libur rutin */
CC.liburRutin = function (untuk) {
  var v = CC.cfg(untuk === 'kbm' ? 'LIBUR_RUTIN_KBM' : 'LIBUR_RUTIN_PEGAWAI');
  if (v === '-') return [];
  return v.split(/[,;]+/).map(function (x) { return x.trim(); }).filter(function (x) { return CC.NAMA_HARI.indexOf(x) >= 0; });
};
CC.tanggalMerah = function (untuk) {
  return CC.memo('merah_' + untuk, function () {
    var m = {};
    CC.semua('Hari_Libur').forEach(function (r) {
      var b = r.berlaku || 'Semua', t = String(r.tanggal || '').slice(0, 10);
      if (t && (b === 'Semua' || (untuk === 'kbm' ? b === 'KBM' : b === 'Pegawai'))) m[t] = r;
    });
    return m;
  });
};
CC.infoHari = function (tgl, untuk) {
  var merah = CC.tanggalMerah(untuk)[tgl];
  if (merah) return { kerja: false, jenis: 'merah', nama: merah.nama, kategori: merah.jenis };
  var h = CC.NAMA_HARI[CC.dow(tgl)];
  if (CC.liburRutin(untuk).indexOf(h) >= 0) return { kerja: false, jenis: 'rutin', nama: 'Libur rutin hari ' + h };
  return { kerja: true };
};
CC.hariEfektif = function (dari, sampai, untuk) {
  var a = [], n = CC.selisihHari(dari, sampai);
  for (var i = 0; i <= n && i < 400; i++) { var t = CC.tambahHari(dari, i); if (CC.infoHari(t, untuk).kerja) a.push(t); }
  return a;
};
CC.akhirBulan = function (bulan) { var y = +bulan.slice(0, 4), m = +bulan.slice(5, 7); return bulan + '-' + ('0' + new Date(Date.UTC(y, m, 0)).getUTCDate()).slice(-2); };
CC.statBulan = function (bulan, untuk) {
  var awal = bulan + '-01', akhir = CC.akhirBulan(bulan);
  return { bulan: bulan, kalender: CC.selisihHari(awal, akhir) + 1, efektif: CC.hariEfektif(awal, akhir, untuk).length };
};
CC.telatMenit = function (jam) { var m = CC.keMenit(jam), b = CC.keMenit(CC.cfg('JAM_MASUK')); return m != null && b != null && m > b ? m - b : 0; };
CC.peranPegawai = function () {
  return CC.memo('peranPeg', function () {
    var m = {};
    CC.semua('Users').forEach(function (u) { if (u.ref_id && (u.status || 'aktif') === 'aktif' && !m[u.ref_id]) m[u.ref_id] = CC.daftar(u.role).filter(function (r) { return r !== 'SW' && r !== 'OT'; }); });
    return m;
  });
};
CC.labelPeranPeg = function (nip, g) {
  var r = CC.peranPegawai()[nip] || [];
  if (r.indexOf('SA') >= 0) return 'Admin Utama';
  if (r.length) return (CC.PERAN[r[0]] || {}).label || r[0];
  return (g && g.kategori) || 'Pegawai';
};
CC.pegawaiAktif = function () { return CC.semua('Pegawai').filter(function (g) { return (g.status || 'aktif') === 'aktif'; }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; }); };

/* ---------- Kalender kerja: baca & atur ---------- */
CC.baca('libur.data', CC.R_PEGAWAI, function (ctx, p) {
  var w = CC.wib(), bulan = /^\d{4}-\d{2}$/.test(p.bulan || '') ? p.bulan : w.bulan;
  return {
    rutinPegawai: CC.liburRutin('pegawai'), rutinKbm: CC.liburRutin('kbm'), jenis: CC.JENIS_LIBUR,
    daftar: CC.semua('Hari_Libur').slice().sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; }),
    pegawai: CC.statBulan(bulan, 'pegawai'), kbm: CC.statBulan(bulan, 'kbm'), hariIni: { tgl: w.tgl, pegawai: CC.infoHari(w.tgl, 'pegawai'), kbm: CC.infoHari(w.tgl, 'kbm') }
  };
});
CC.bolehAturLibur = function (ctx, untuk) {
  var r = ctx.u.role;
  if (r === 'SA') return;
  if (untuk === 'kbm' ? r === 'WK' : r === 'TU') return;
  throw CC.galat('FORBIDDEN', untuk === 'kbm' ? 'Kalender KBM hanya diatur Admin Utama / Wakasek Kurikulum.' : 'Kalender kerja pegawai hanya diatur Admin Utama / TU.');
};
CC.tulis('libur.rutin', 'SA TU WK', function (ctx, p) {
  var untuk = p.untuk === 'kbm' ? 'kbm' : 'pegawai'; CC.bolehAturLibur(ctx, untuk);
  var hari = [].concat(p.hari || []).filter(function (h) { return CC.NAMA_HARI.indexOf(h) >= 0; });
  if (hari.length > 4) throw CC.galat('VALIDATION', 'Libur rutin maksimal 4 hari per minggu.');
  var k = untuk === 'kbm' ? 'LIBUR_RUTIN_KBM' : 'LIBUR_RUTIN_PEGAWAI', lama = CC.cfg(k);
  CC.setCfg(k, hari.length ? CC.NAMA_HARI.slice(1).concat('Minggu').filter(function (h) { return hari.indexOf(h) >= 0; }).join(',') : '-');   // urut Senin → Minggu
  CC.audit(ctx, 'ATUR LIBUR RUTIN ' + untuk.toUpperCase(), k, { nilai: lama }, { nilai: CC.cfg(k) });
  return { hari: CC.liburRutin(untuk), pesan: 'Libur rutin ' + (untuk === 'kbm' ? 'KBM' : 'pegawai') + ': ' + (hari.length ? CC.liburRutin(untuk).join(', ') : 'tidak ada') + '.' };
});
CC.tulis('libur.tambah', 'SA TU WK', function (ctx, p) {
  CC.wajib(p, ['tanggal', 'nama']);
  var b = ['Semua', 'Pegawai', 'KBM'].indexOf(p.berlaku) >= 0 ? p.berlaku : 'Semua';
  CC.bolehAturLibur(ctx, b === 'KBM' ? 'kbm' : b === 'Pegawai' ? 'pegawai' : (ctx.u.role === 'WK' ? 'kbm' : 'pegawai'));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.tanggal)) throw CC.galat('VALIDATION', 'Tanggal tidak valid.', { tanggal: 'Format YYYY-MM-DD' });
  var sampai = p.sampai && /^\d{4}-\d{2}-\d{2}$/.test(p.sampai) ? p.sampai : p.tanggal, n = CC.selisihHari(p.tanggal, sampai);
  if (n < 0 || n > 30) throw CC.galat('VALIDATION', 'Rentang libur 1–31 hari.', { sampai: 'Periksa tanggal' });
  var ada = {}; CC.semua('Hari_Libur').forEach(function (r) { ada[String(r.tanggal).slice(0, 10) + '|' + (r.berlaku || 'Semua')] = 1; });
  var rows = [];
  for (var i = 0; i <= n; i++) {
    var t = CC.tambahHari(p.tanggal, i); if (ada[t + '|' + b]) continue;
    rows.push({ id: CC.id('LBR'), tanggal: t, nama: CC.str(p.nama).slice(0, 120), jenis: CC.JENIS_LIBUR.indexOf(p.jenis) >= 0 ? p.jenis : 'Libur Nasional', berlaku: b, oleh: ctx.u.nama });
  }
  if (!rows.length) throw CC.galat('VALIDATION', 'Tanggal tersebut sudah terdaftar sebagai hari libur.');
  CC.env.db.insert('Hari_Libur', rows); CC._memo = {};
  CC.audit(ctx, 'TAMBAH TANGGAL MERAH', rows[0].tanggal + (rows.length > 1 ? ' s.d. ' + rows[rows.length - 1].tanggal : ''), null, { nama: rows[0].nama, berlaku: b });
  return { rows: rows, pesan: rows.length + ' tanggal merah ditambahkan.' };
});
CC.tulis('libur.hapus', 'SA TU WK', function (ctx, p) {
  var r = CC.satu('Hari_Libur', p.id); if (!r) throw CC.galat('NOT_FOUND', 'Data libur tidak ditemukan.');
  CC.bolehAturLibur(ctx, r.berlaku === 'KBM' ? 'kbm' : r.berlaku === 'Pegawai' ? 'pegawai' : (ctx.u.role === 'WK' ? 'kbm' : 'pegawai'));
  CC.env.db.hapus('Hari_Libur', r.id); CC._memo = {};
  CC.audit(ctx, 'HAPUS TANGGAL MERAH', r.tanggal, r, null);
  return { ok: true, pesan: 'Tanggal merah ' + r.tanggal + ' dihapus.' };
});

/* ---------- Pengaturan titik lokasi + jam kerja (satu formulir) ---------- */
CC.tulis('absen.aturJam', 'SA TU', function (ctx, p) {
  var salah = {};
  ['JAM_MASUK', 'JAM_PULANG_MIN'].forEach(function (k) { if (p[k] !== undefined && !/^\d{2}:\d{2}$/.test(CC.str(p[k]))) salah[k] = 'Format HH:MM'; });
  if (p.JAM_MASUK && p.JAM_PULANG_MIN && CC.keMenit(p.JAM_PULANG_MIN) <= CC.keMenit(p.JAM_MASUK)) salah.JAM_PULANG_MIN = 'Harus setelah jam masuk';
  var lat = CC.num(p.lat), lng = CC.num(p.lng), rad = CC.num(p.radius_m) || CC.cfgNum('RADIUS_DEFAULT') || 100;
  if (p.lat !== undefined || p.lng !== undefined) {
    if (!lat || lat < -90 || lat > 90) salah.lat = 'Latitude tidak valid';
    if (!lng || lng < -180 || lng > 180) salah.lng = 'Longitude tidak valid';
    if (rad < 20 || rad > 2000) salah.radius_m = 'Radius 20–2000 m';
    if (!CC.str(p.nama)) salah.nama = 'Wajib';
  }
  if (Object.keys(salah).length) throw CC.galat('VALIDATION', 'Periksa isian lokasi & jam.', salah);
  var hasil = {};
  ['JAM_MASUK', 'JAM_PULANG_MIN'].forEach(function (k) { if (p[k]) { hasil[k] = { lama: CC.cfg(k), baru: p[k] }; CC.setCfg(k, p[k]); } });
  if (p.lat !== undefined) {
    var lok = p.id_lokasi ? CC.satu('Lokasi', p.id_lokasi) : null, data = { nama: CC.str(p.nama), lat: lat, lng: lng, radius_m: Math.round(rad), aktif: 'YA' };
    if (lok) CC.env.db.update('Lokasi', lok.id, data);
    else { lok = Object.assign({ id: CC.id('LOK'), qr_versi: 1 }, data); CC.env.db.insert('Lokasi', [lok]); }
    hasil.lokasi = Object.assign({}, lok, data);
  }
  CC.audit(ctx, 'ATUR LOKASI & JAM KERJA', p.id_lokasi || 'baru', null, { jam_masuk: p.JAM_MASUK, jam_pulang: p.JAM_PULANG_MIN, lat: lat, lng: lng, radius: rad });
  return Object.assign(hasil, { pesan: 'Lokasi & jam kerja tersimpan.' });
});

/* ---------- Monitoring harian (BARIS 1) ---------- */
CC.baca('absen.monitor', CC.R_MONITOR, function (ctx, p) {
  var w = CC.wib(), tgl = /^\d{4}-\d{2}-\d{2}$/.test(p.tanggal || '') ? p.tanggal : w.tgl, info = CC.infoHari(tgl, 'pegawai');
  var rek = {}; CC.semua('Presensi_Pegawai').forEach(function (r) { if (r.tanggal === tgl) rek[r.NIP] = r; });
  var lewatPulang = tgl < w.tgl || w.menit >= CC.keMenit(CC.cfg('JAM_PULANG_MIN')) + 60;
  var st = { total: 0, hadir: 0, tepat: 0, terlambat: 0, izin: 0, belum: 0, tanpaPulang: 0 };
  var rows = CC.pegawaiAktif().map(function (g) {
    var r = rek[g.NIP] || {}, status, telat = 0;
    if (r.jam_masuk) { telat = CC.telatMenit(r.jam_masuk); status = telat > 0 ? 'Terlambat' : 'Tepat'; }
    else if (/izin|sakit|dinas/i.test(r.status || '')) status = r.status;
    else if (r.status === 'Alpa') status = 'Alpa';
    else if (!info.kerja) status = 'Libur';
    else status = tgl < w.tgl ? 'Alpa' : 'Belum Absen';
    st.total++;
    if (r.jam_masuk) { st.hadir++; if (telat) st.terlambat++; else st.tepat++; if (!r.jam_pulang && lewatPulang) st.tanpaPulang++; }
    else if (/izin|sakit|dinas/i.test(status)) st.izin++;
    else if (status !== 'Libur') st.belum++;
    return { NIP: g.NIP, nama: g.nama, foto_id: g.foto_id, jabatan: g.jabatan, kategori: g.kategori, peran: CC.labelPeranPeg(g.NIP, g), no_wa: g.no_wa,
      id: r.id || '', jam_masuk: r.jam_masuk || '', jam_pulang: r.jam_pulang || '', status: status, telat: telat, jarak_m: r.jarak_m, metode: r.metode || '', anomali: r.anomali || '',
      keterangan: r.keterangan || '', jenis_izin: r.jenis_izin || '', kelas_ditinggal: r.kelas_ditinggal || '', tugas_link: r.tugas_link || '', tugas_file_id: r.tugas_file_id || '', lampiran_id: r.lampiran_id || '' };
  });
  return { tanggal: tgl, hari: CC.NAMA_HARI[CC.dow(tgl)], info: info, jamMasuk: CC.cfg('JAM_MASUK'), jamPulangMin: CC.cfg('JAM_PULANG_MIN'), rows: rows, stat: st };
});

/* ---------- Rekap persentase kehadiran (BARIS 2) — dasar hitung gaji ---------- */
CC.rekapPegawai = function (g, rekNip, efektif, w, dari, sampai) {
  /* hari ini baru dihitung bila pegawai sudah punya catatan (pagi hari belum absen ≠ alpa) */
  var adaHariIni = (rekNip || []).some(function (r) { return r.tanggal === w.tgl && (r.jam_masuk || r.status); });
  if (!adaHariIni) efektif = efektif.filter(function (t) { return t !== w.tgl; });
  var eSet = {}; efektif.forEach(function (t) { eSet[t] = 1; });
  var x = { hadir: 0, dinas: 0, telat: 0, telatMenit: 0, izin: 0, sakit: 0, alpa: 0, tanpaPulang: 0, diLuarHariKerja: 0 };
  (rekNip || []).forEach(function (r) {
    if (r.tanggal < dari || r.tanggal > sampai) return;
    if (!eSet[r.tanggal]) { if (r.jam_masuk && !CC.infoHari(r.tanggal, 'pegawai').kerja) x.diLuarHariKerja++; return; }
    if (r.jam_masuk) {
      x.hadir++; var t = CC.telatMenit(r.jam_masuk); if (t > 0) { x.telat++; x.telatMenit += t; }
      if (!r.jam_pulang && r.tanggal < w.tgl) x.tanpaPulang++;
    } else if (r.status === 'Dinas') { x.hadir++; x.dinas++; }
    else if (r.status === 'Izin') x.izin++;
    else if (r.status === 'Sakit') x.sakit++;
  });
  x.efektif = efektif.length;
  x.alpa = Math.max(0, x.efektif - x.hadir - x.izin - x.sakit);
  x.persen = x.efektif ? Math.round(x.hadir / x.efektif * 1000) / 10 : 0;
  return x;
};
CC.rentangRekap = function (p) {
  var w = CC.wib(), dari, sampai;
  if (/^\d{4}-\d{2}$/.test(p.bulan || '')) { dari = p.bulan + '-01'; sampai = CC.akhirBulan(p.bulan); }
  else { dari = /^\d{4}-\d{2}-\d{2}$/.test(p.dari || '') ? p.dari : w.bulan + '-01'; sampai = /^\d{4}-\d{2}-\d{2}$/.test(p.sampai || '') ? p.sampai : w.tgl; }
  if (sampai < dari) { var t = dari; dari = sampai; sampai = t; }
  if (CC.selisihHari(dari, sampai) > 366) throw CC.galat('VALIDATION', 'Rentang rekap maksimal 1 tahun.');
  var hitungSampai = sampai > w.tgl ? w.tgl : sampai;   // hari yang belum terjadi tidak dihitung alpa
  return { dari: dari, sampai: sampai, hitungSampai: hitungSampai, w: w };
};
CC.baca('absen.rekapPersen', CC.R_PEGAWAI, function (ctx, p) {
  var rg = CC.rentangRekap(p), w = rg.w, semua = CC.R_MONITOR.indexOf(ctx.u.role) >= 0;
  var efektif = rg.hitungSampai >= rg.dari ? CC.hariEfektif(rg.dari, rg.hitungSampai, 'pegawai') : [];
  var perNip = {}; CC.semua('Presensi_Pegawai').forEach(function (r) { if (r.tanggal >= rg.dari && r.tanggal <= rg.sampai) (perNip[r.NIP] = perNip[r.NIP] || []).push(r); });
  var standar = CC.cfgNum('STANDAR_HADIR') || 75, apr = CC.cfgNum('APRESIASI_HADIR') || 80;
  var peg = CC.pegawaiAktif().filter(function (g) { return semua || String(g.NIP) === ctx.u.ref; });
  var rows = peg.map(function (g) {
    var x = CC.rekapPegawai(g, perNip[g.NIP], efektif, w, rg.dari, rg.hitungSampai);
    return Object.assign({ NIP: g.NIP, nama: g.nama, foto_id: g.foto_id, jabatan: g.jabatan, kategori: g.kategori, peran: CC.labelPeranPeg(g.NIP, g), no_wa: g.no_wa,
      predikat: !x.efektif ? '-' : x.persen < standar ? 'Perlu Pembinaan' : x.persen >= apr ? 'Apresiasi' : 'Memenuhi Standar' }, x);
  });
  var st = { pegawai: rows.length, rata: rows.length ? Math.round(rows.reduce(function (a, r) { return a + r.persen; }, 0) / rows.length * 10) / 10 : 0,
    pembinaan: rows.filter(function (r) { return r.predikat === 'Perlu Pembinaan'; }).length, apresiasi: rows.filter(function (r) { return r.predikat === 'Apresiasi'; }).length,
    telat: rows.reduce(function (a, r) { return a + r.telat; }, 0), tanpaPulang: rows.reduce(function (a, r) { return a + r.tanpaPulang; }, 0) };
  return { dari: rg.dari, sampai: rg.sampai, hitungSampai: rg.hitungSampai, efektif: efektif.length, kalender: CC.selisihHari(rg.dari, rg.sampai) + 1,
    standar: standar, apresiasi: apr, liburRutin: CC.liburRutin('pegawai'), jamMasuk: CC.cfg('JAM_MASUK'), rows: rows, stat: st };
});
/* Rincian per hari (Cetak Rincian per pegawai) */
CC.baca('absen.rincian', CC.R_PEGAWAI, function (ctx, p) {
  var nip = String(p.NIP || ctx.u.ref);
  if (CC.R_MONITOR.indexOf(ctx.u.role) < 0 && nip !== ctx.u.ref) throw CC.galat('FORBIDDEN', 'Hanya rincian presensi Anda sendiri.');
  var g = CC.mPegawai()[nip]; if (!g) throw CC.galat('NOT_FOUND', 'Pegawai tidak ditemukan.');
  var rg = CC.rentangRekap(p), w = rg.w, rek = {}, list = [];
  CC.semua('Presensi_Pegawai').forEach(function (r) { if (String(r.NIP) === nip && r.tanggal >= rg.dari && r.tanggal <= rg.sampai) rek[r.tanggal] = r; });
  var n = CC.selisihHari(rg.dari, rg.sampai);
  for (var i = 0; i <= n && i < 400; i++) {
    var t = CC.tambahHari(rg.dari, i), info = CC.infoHari(t, 'pegawai'), r = rek[t] || {}, status, telat = 0;
    if (r.jam_masuk) { telat = CC.telatMenit(r.jam_masuk); status = telat ? 'Terlambat' : 'Tepat Waktu'; }
    else if (/izin|sakit|dinas/i.test(r.status || '')) status = r.status === 'Dinas' ? 'Dinas Luar' : r.status;
    else if (!info.kerja) status = 'Libur';
    else if (t > w.tgl) status = '';
    else status = t === w.tgl ? 'Belum Absen' : 'Alpa';
    list.push({ tanggal: t, hari: CC.NAMA_HARI[CC.dow(t)], kerja: info.kerja, libur: info.kerja ? '' : info.nama, jam_masuk: r.jam_masuk || '', jam_pulang: r.jam_pulang || '', status: status, telat: telat, keterangan: r.keterangan || '' });
  }
  var efektif = rg.hitungSampai >= rg.dari ? CC.hariEfektif(rg.dari, rg.hitungSampai, 'pegawai') : [];
  var x = CC.rekapPegawai(g, Object.keys(rek).map(function (k) { return rek[k]; }), efektif, w, rg.dari, rg.hitungSampai);
  return { pegawai: { NIP: g.NIP, nama: g.nama, jabatan: g.jabatan, kategori: g.kategori, peran: CC.labelPeranPeg(g.NIP, g) }, dari: rg.dari, sampai: rg.sampai, harian: list, ringkas: x,
    standar: CC.cfgNum('STANDAR_HADIR') || 75, jamMasuk: CC.cfg('JAM_MASUK'), jamPulangMin: CC.cfg('JAM_PULANG_MIN') };
});
