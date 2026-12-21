/* =====================================================================
 * AL-QUR'ANKU DIGITAL — penanda tadarus harian siswa, guru & tendik (v1.3)
 * Teks, audio & tafsir dimuat peramban langsung dari sumber publik (equran.id,
 * jsDelivr); server hanya mencatat ayat yang ditandai sudah dibaca.
 * Jumlah ayat & nama surah: quran-meta (MIT), riwayat Hafs.
 * ===================================================================== */
CC.QURAN_JML = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
CC.QURAN_NAMA = 'Al-Fatihah|Al-Baqarah|Ali \'Imran|An-Nisa|Al-Ma\'idah|Al-An\'am|Al-A\'raf|Al-Anfal|At-Tawbah|Yunus|Hud|Yusuf|Ar-Ra\'d|Ibrahim|Al-Hijr|An-Nahl|Al-Isra|Al-Kahf|Maryam|Taha|Al-Anbya|Al-Hajj|Al-Mu\'minun|An-Nur|Al-Furqan|Ash-Shu\'ara|An-Naml|Al-Qasas|Al-\'Ankabut|Ar-Rum|Luqman|As-Sajdah|Al-Ahzab|Saba|Fatir|Ya-Sin|As-Saffat|Sad|Az-Zumar|Ghafir|Fussilat|Ash-Shuraa|Az-Zukhruf|Ad-Dukhan|Al-Jathiyah|Al-Ahqaf|Muhammad|Al-Fath|Al-Hujurat|Qaf|Adh-Dhariyat|At-Tur|An-Najm|Al-Qamar|Ar-Rahman|Al-Waqi\'ah|Al-Hadid|Al-Mujadila|Al-Hashr|Al-Mumtahanah|As-Saf|Al-Jumu\'ah|Al-Munafiqun|At-Taghabun|At-Talaq|At-Tahrim|Al-Mulk|Al-Qalam|Al-Haqqah|Al-Ma\'arij|Nuh|Al-Jinn|Al-Muzzammil|Al-Muddaththir|Al-Qiyamah|Al-Insan|Al-Mursalat|An-Naba|An-Nazi\'at|\'Abasa|At-Takwir|Al-Infitar|Al-Mutaffifin|Al-Inshiqaq|Al-Buruj|At-Tariq|Al-A\'la|Al-Ghashiyah|Al-Fajr|Al-Balad|Ash-Shams|Al-Layl|Ad-Duhaa|Ash-Sharh|At-Tin|Al-\'Alaq|Al-Qadr|Al-Bayyinah|Az-Zalzalah|Al-\'Adiyat|Al-Qari\'ah|At-Takathur|Al-\'Asr|Al-Humazah|Al-Fil|Quraysh|Al-Ma\'un|Al-Kawthar|Al-Kafirun|An-Nasr|Al-Masad|Al-Ikhlas|Al-Falaq|An-Nas'.split('|');
CC.R_TADARUS = 'SA KS WK KY PP GR TU SW';
CC.R_PANTAU_TADARUS = 'SA KS WK KY PP';

/* siapa yang dicatat: siswa (AlquranKU) atau pegawai (Tadarus) */
CC.subjekQuran = function (u) {
  if (!u) return null;
  if (u.role === 'SW') return CC.mSiswa()[u.ref] ? { jenis: 'Siswa', id: String(u.ref) } : null;
  if (CC.PEGAWAI_ROLES.indexOf(u.role) >= 0 && u.ref && CC.mPegawai()[u.ref]) return { jenis: 'Pegawai', id: String(u.ref) };
  return null;
};
/* tilawah dicatat dalam halaman; catatan mushaf digital memakai ayat (±10 ayat = 1 halaman mushaf) */
CC.halQuran = function (r) { var n = CC.num(r.jumlah), s = String(r.satuan || ''); return s === 'Ayat' ? n / 10 : s === 'Juz' ? n * 20 : n; };
CC.namaSurah = function (n, kirim) {
  var k = CC.str(kirim); return k && k.length <= 40 && /^[A-Za-z' -]+$/.test(k) ? k : (CC.QURAN_NAMA[n - 1] || 'Surah ' + n);
};
/* baris AlquranKU → { surah, dari, sampai } bila dapat diurai (catatan "Mushaf digital (QS n)" atau "Nama a-b") */
CC.uraiAlquranKU = function (r) {
  var m = String(r.surah_ayat || '').match(/^(.*?)\s+(\d+)\s*-\s*(\d+)$/), q = String(r.catatan || '').match(/\(QS (\d+)\)/), s = q ? +q[1] : 0;
  if (!s && m) { var bersih = function (x) { return String(x).toLowerCase().replace(/[^a-z]/g, ''); }, t = bersih(m[1]); CC.QURAN_NAMA.some(function (nm, i) { if (bersih(nm) === t) { s = i + 1; return true; } return false; }); }
  return m ? { surah: s, nama: m[1], dari: +m[2], sampai: +m[3] } : null;
};
CC.barisTadarus = function (sj) {
  if (sj.jenis === 'Pegawai') return CC.semua('Tadarus').filter(function (r) { return String(r.NIP) === sj.id; }).map(function (r) {
    return { tanggal: String(r.tanggal), surah: CC.num(r.surah), nama: r.nama_surah, dari: CC.num(r.dari), sampai: CC.num(r.sampai), ayat: CC.num(r.jumlah), mode: r.mode, waktu: r.waktu || '' };
  });
  return CC.semua('AlquranKU').filter(function (r) { return String(r.NIS) === sj.id && r.kegiatan !== 'Ibadah'; }).map(function (r) {
    var u = CC.uraiAlquranKU(r) || {};
    return { tanggal: String(r.tanggal), surah: u.surah || 0, nama: u.nama || r.surah_ayat, dari: u.dari || 0, sampai: u.sampai || 0, ayat: r.satuan === 'Ayat' ? CC.num(r.jumlah) : 0, mode: r.kegiatan, waktu: '' };
  });
};
CC.runtunHari = function (tglSet, hari) {
  var n = 0, t = tglSet[hari] ? hari : CC.tambahHari(hari, -1);
  while (tglSet[t] && n < 400) { n++; t = CC.tambahHari(t, -1); }
  return n;
};
CC.ringkasTadarus = function (rows, hari) {
  var set = {}, hariIni = [], pekan = [], bulan = 0, aktifBulan = {};
  rows.forEach(function (r) { set[r.tanggal] = 1; if (r.tanggal === hari) hariIni.push(r); if (r.tanggal.slice(0, 7) === hari.slice(0, 7)) { bulan += r.ayat; aktifBulan[r.tanggal] = 1; } });
  for (var i = 6; i >= 0; i--) { var t = CC.tambahHari(hari, -i); pekan.push({ tgl: t, ayat: rows.filter(function (r) { return r.tanggal === t; }).reduce(function (a, r) { return a + r.ayat; }, 0), ada: !!set[t] }); }
  var akhir = rows.filter(function (r) { return r.surah && r.sampai; }).sort(function (a, b) { return a.tanggal + a.waktu < b.tanggal + b.waktu ? 1 : -1; })[0] || null;
  return { sudah: hariIni.length > 0, ayatHariIni: hariIni.reduce(function (a, r) { return a + r.ayat; }, 0), runtun: CC.runtunHari(set, hari), pekan: pekan, ayatBulan: bulan, hariAktifBulan: Object.keys(aktifBulan).length,
    terakhir: akhir && { surah: akhir.surah, nama: akhir.nama, ayat: akhir.sampai, tanggal: akhir.tanggal },
    dibaca: hariIni.filter(function (r) { return r.surah && r.dari; }).map(function (r) { return { surah: r.surah, dari: r.dari, sampai: r.sampai }; }) };
};

/* ---------- tandai ayat sudah dibaca (rentang bersambung digabung, 1 baris per surah per hari) ---------- */
CC.tulis('quran.tandai', CC.R_TADARUS, function (ctx, p) {
  var sj = CC.subjekQuran(ctx.u);
  if (!sj) throw CC.galat('VALIDATION', 'Akun ini belum terhubung ke data pegawai/siswa, jadi tadarus tidak dapat dicatat.');
  var s = Math.floor(CC.num(p.surah)), maks = CC.QURAN_JML[s - 1], dari = Math.floor(CC.num(p.dari)), sampai = Math.floor(CC.num(p.sampai || p.dari));
  if (!maks) throw CC.galat('VALIDATION', 'Nomor surah tidak valid.', { surah: '1–114' });
  if (dari < 1 || sampai < dari || sampai > maks) throw CC.galat('VALIDATION', 'Rentang ayat tidak valid (1–' + maks + ').', { dari: 'Periksa ayat' });
  var w = CC.wib(), nama = CC.namaSurah(s, p.nama), mode = ['Tilawah', 'Murojaah', 'Hafalan'].indexOf(p.mode) >= 0 ? p.mode : 'Tilawah', baris;
  var nyambung = function (a, b) { return dari <= b + 1 && sampai >= a - 1; };
  if (sj.jenis === 'Pegawai') {
    var ada = CC.semua('Tadarus').filter(function (r) { return String(r.NIP) === sj.id && String(r.tanggal) === w.tgl && CC.num(r.surah) === s && r.mode === mode && nyambung(CC.num(r.dari), CC.num(r.sampai)); })[0];
    if (ada) { var d2 = Math.min(dari, CC.num(ada.dari)), s2 = Math.max(sampai, CC.num(ada.sampai)); CC.env.db.update('Tadarus', ada.id, { dari: d2, sampai: s2, jumlah: s2 - d2 + 1, waktu: w.iso }); baris = ada.id; }
    else { baris = CC.id('TDR'); CC.env.db.insert('Tadarus', [{ id: baris, tanggal: w.tgl, NIP: sj.id, surah: s, nama_surah: nama, dari: dari, sampai: sampai, jumlah: sampai - dari + 1, mode: mode, waktu: w.iso }]); }
  } else {
    var keg = mode === 'Hafalan' ? 'Hafalan' : 'Tilawah', cat = 'Mushaf digital (QS ' + s + ')';
    var lama = CC.semua('AlquranKU').filter(function (r) { var u = CC.uraiAlquranKU(r); return String(r.NIS) === sj.id && String(r.tanggal) === w.tgl && r.kegiatan === keg && r.status === 'Menunggu' && r.catatan === cat && u && nyambung(u.dari, u.sampai); })[0];
    if (lama) { var u0 = CC.uraiAlquranKU(lama), d3 = Math.min(dari, u0.dari), s3 = Math.max(sampai, u0.sampai); CC.env.db.update('AlquranKU', lama.id, { surah_ayat: nama + ' ' + d3 + '-' + s3, jumlah: s3 - d3 + 1 }); baris = lama.id; }
    else { baris = CC.id('QRN'); CC.env.db.insert('AlquranKU', [{ id: baris, tanggal: w.tgl, NIS: sj.id, kegiatan: keg, surah_ayat: nama + ' ' + dari + '-' + sampai, jumlah: sampai - dari + 1, satuan: 'Ayat', paraf_guru: '', status: 'Menunggu', catatan: cat }]); }
  }
  return Object.assign({ id: baris, subjek: sj.jenis, hari: w.tgl }, CC.ringkasTadarus(CC.barisTadarus(sj), w.tgl));
});

/* ---------- status tadarus akun sendiri ---------- */
CC.baca('quran.saya', CC.R_TADARUS + ' OT', function (ctx) {
  var w = CC.wib(), sj = CC.subjekQuran(ctx.u);
  if (!sj) return { subjek: null, hari: w.tgl };
  return Object.assign({ subjek: sj.jenis, hari: w.tgl }, CC.ringkasTadarus(CC.barisTadarus(sj), w.tgl));
});

/* ---------- pantauan tadarus guru & tendik ---------- */
CC.baca('quran.tadarus', CC.R_PANTAU_TADARUS, function (ctx, p) {
  var w = CC.wib(), re = /^\d{4}-\d{2}-\d{2}$/;
  var sampai = re.test(p.sampai || '') && p.sampai <= w.tgl ? p.sampai : w.tgl, dari = re.test(p.dari || '') ? p.dari : w.tgl.slice(0, 8) + '01';
  if (dari > sampai) dari = sampai;
  if (CC.selisihHari(dari, sampai) > 92) dari = CC.tambahHari(sampai, -92);
  var hari = []; for (var t = dari; t <= sampai; t = CC.tambahHari(t, 1)) hari.push(t);
  var per = {}; CC.semua('Tadarus').forEach(function (r) { (per[r.NIP] = per[r.NIP] || []).push(r); });
  var pegawai = CC.pegawaiAktif().map(function (g) {
    var rows = per[g.NIP] || [], set = {}, perHari = {}, total = 0;
    rows.forEach(function (r) { var tg = String(r.tanggal); set[tg] = 1; if (tg >= dari && tg <= sampai) { perHari[tg] = (perHari[tg] || 0) + CC.num(r.jumlah); total += CC.num(r.jumlah); } });
    var akhir = rows.slice().sort(function (a, b) { return String(a.tanggal) + (a.waktu || '') < String(b.tanggal) + (b.waktu || '') ? 1 : -1; })[0];
    return { NIP: g.NIP, nama: g.nama, jabatan: g.jabatan, kategori: g.kategori, peran: CC.labelPeranPeg(g.NIP, g), foto: g.foto_id || '', hp: g.no_wa || '', jk: g.jenis_kelamin || '',
      perHari: perHari, total: total, hariAktif: Object.keys(perHari).length, hariIni: perHari[w.tgl] || 0, sudah: !!set[w.tgl], runtun: CC.runtunHari(set, w.tgl),
      terakhir: akhir ? { nama: akhir.nama_surah, surah: CC.num(akhir.surah), ayat: CC.num(akhir.sampai), tanggal: String(akhir.tanggal) } : null };
  });
  var n = pegawai.length, sudah = pegawai.filter(function (x) { return x.sudah; }).length, totalAyat = pegawai.reduce(function (a, x) { return a + x.total; }, 0);
  return { dari: dari, sampai: sampai, hariIni: w.tgl, hari: hari, pegawai: pegawai,
    stat: { pegawai: n, sudahHariIni: sudah, belumHariIni: n - sudah, totalAyat: totalAyat, rataAyat: n ? Math.round(totalAyat / n) : 0,
      partisipasi: n && hari.length ? Math.round(pegawai.reduce(function (a, x) { return a + x.hariAktif; }, 0) / (n * hari.length) * 100) : 0 } };
});
