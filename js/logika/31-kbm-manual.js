/* =====================================================================
 * SIMONIKA v1.3 — PRESENSI SISWA KBM MANUAL (siswa tanpa HP) +
 * MATRIKS REKAP BULANAN per kelas & mapel.
 * Satu input manual = 1 Jurnal_KBM + 1 Sesi_Absensi (mode 'manual', Selesai)
 * + baris Presensi_Mapel + Rekap_Hadir — sama dengan hasil sesi QR, sehingga
 * rekap siswa, laporan orang tua & notifikasi alpa tetap satu sumber.
 * ===================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.R_KBM_MANUAL = 'SA GR';

/* Pilihan kelas × mapel: Admin melihat semua penugasan (beserta gurunya), guru hanya miliknya */
CC.pilihanKbm = function (u) {
  var ta = CC.cfg('TA_AKTIF'), mp = CC.mPegawai();
  return CC.semua('Penugasan_Mengajar').filter(function (p) { return (u.role === 'SA' || p.NIP === u.ref) && (!p.tahun_ajaran || p.tahun_ajaran === ta); })
    .map(function (p) { return { NIP: p.NIP, guru: (mp[p.NIP] || {}).nama || p.NIP, id_kelas: p.id_kelas, kelas: CC.nKelas(p.id_kelas), id_mapel: p.id_mapel, mapel: CC.nMapel(p.id_mapel) }; })
    .sort(function (a, b) { return a.guru + a.kelas + a.mapel < b.guru + b.kelas + b.mapel ? -1 : 1; });
};
CC.jurnalSama = function (tgl, kelas, mapel, nip) {
  return CC.semua('Jurnal_KBM').filter(function (j) { return j.tanggal === tgl && j.id_kelas === kelas && j.id_mapel === mapel && j.NIP === nip; })
    .sort(function (a, b) { return String(a.dibuka) < String(b.dibuka) ? -1 : 1; });
};
CC.sesiJurnal = function (idJ) { return CC.semua('Sesi_Absensi').filter(function (s) { return s.id_jurnal === idJ; })[0] || null; };
CC.cekAksesManual = function (u, kelas, mapel, nip) {
  if (u.role === 'SA') {
    if (!nip) throw CC.galat('VALIDATION', 'Pilih guru pengampu terlebih dahulu.', { NIP: 'Wajib' });
    var ada = CC.semua('Penugasan_Mengajar').some(function (p) { return p.NIP === nip && p.id_kelas === kelas && p.id_mapel === mapel; });
    if (!ada) throw CC.galat('VALIDATION', CC.nPegawai(nip) + ' tidak terdaftar mengajar ' + CC.nMapel(mapel) + ' di kelas ' + CC.nKelas(kelas) + ' (Penugasan Mengajar).');
    return;
  }
  if (!CC.mengajar(u, kelas, mapel)) throw CC.galat('FORBIDDEN', 'Anda tidak terdaftar mengajar mapel ini di kelas tersebut (Penugasan Mengajar).');
};

CC.baca('kbm.manual', CC.R_KBM_MANUAL, function (ctx, p) {
  var u = ctx.u, w = CC.wib(), tgl = /^\d{4}-\d{2}-\d{2}$/.test(p.tanggal || '') ? p.tanggal : w.tgl;
  var nip = u.role === 'SA' ? CC.str(p.NIP) : u.ref, pil = CC.pilihanKbm(u);
  if (!p.id_kelas && !p.id_mapel) {                                   // pilihan awal otomatis: penugasan pertama (milik guru terpilih)
    var d0 = pil.filter(function (x) { return !nip || x.NIP === nip; })[0];
    if (d0) { nip = d0.NIP; p = { tanggal: p.tanggal, id_kelas: d0.id_kelas, id_mapel: d0.id_mapel }; }
  } else if (p.id_kelas && p.id_mapel && u.role === 'SA' && nip && !pil.some(function (x) { return x.NIP === nip && x.id_kelas === p.id_kelas && x.id_mapel === p.id_mapel; })) {
    var d1 = pil.filter(function (x) { return x.NIP === nip; })[0];          // guru diganti: pindah ke penugasan guru itu
    if (d1) p = { tanggal: p.tanggal, id_kelas: d1.id_kelas, id_mapel: d1.id_mapel };
  }
  var res = { pilihan: pil, tanggal: tgl, hariIni: w.tgl, hari: CC.NAMA_HARI[CC.dow(tgl)], info: CC.infoHari(tgl, 'kbm'), NIP: nip, guru: nip ? CC.nPegawai(nip) : '', roster: null, batasHari: u.role === 'SA' ? null : 7 };
  if (!p.id_kelas || !p.id_mapel || !nip) return res;
  CC.cekAksesManual(u, p.id_kelas, p.id_mapel, nip);
  var semua = CC.jurnalSama(tgl, p.id_kelas, p.id_mapel, nip), berl = semua.filter(function (j) { return j.status === 'Berlangsung'; })[0];
  var j = semua.filter(function (x) { return x.status !== 'Berlangsung'; }).pop() || null, lama = {};
  if (j) { var s = CC.sesiJurnal(j.id); if (s) CC.detailSesiTertutup(s).forEach(function (r) { lama[String(r.NIS)] = r; }); }
  res.id_kelas = p.id_kelas; res.id_mapel = p.id_mapel; res.kelas = CC.nKelas(p.id_kelas); res.mapel = CC.nMapel(p.id_mapel);
  res.roster = CC.rosterKelas(p.id_kelas).map(function (s) {
    var r = lama[String(s.NIS)] || {};
    return { NIS: s.NIS, nama: s.nama, jk: s.jenis_kelamin === 'P' || /perempuan/i.test(s.jenis_kelamin || '') ? 'P' : 'L', no_wa: s.no_wa || '', foto_id: s.foto_id || '', status: r.status || '', ket: r.alasan || '', metode: r.metode || '' };
  });
  res.jurnal = j ? { id: j.id, status: j.status, materi: j.materi, jam_ke: j.jam_ke, ringkasan_hadir: j.ringkasan_hadir, ditutup: j.ditutup } : null;
  res.berlangsung = berl ? { id: berl.id, jam_ke: berl.jam_ke } : null;
  return res;
});

CC.tulis('kbm.presensiManual', CC.R_KBM_MANUAL, function (ctx, p) {
  CC.wajib(p, ['tanggal', 'id_kelas', 'id_mapel']);
  var u = ctx.u, w = CC.wib(), tgl = CC.str(p.tanggal).slice(0, 10), nip = u.role === 'SA' ? CC.str(p.NIP) : u.ref;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl)) throw CC.galat('VALIDATION', 'Tanggal tidak valid.', { tanggal: 'Format YYYY-MM-DD' });
  if (tgl > w.tgl) throw CC.galat('VALIDATION', 'Presensi tidak dapat diisi untuk tanggal yang belum terjadi.', { tanggal: 'Maksimal hari ini' });
  if (u.role !== 'SA' && CC.selisihHari(tgl, w.tgl) > 7) throw CC.galat('VALIDATION', 'Guru dapat mengisi presensi manual paling lambat 7 hari setelah pertemuan. Hubungi Admin untuk tanggal yang lebih lama.', { tanggal: 'Lebih dari 7 hari' });
  CC.cekAksesManual(u, p.id_kelas, p.id_mapel, nip);
  var info = CC.infoHari(tgl, 'kbm');
  if (!info.kerja && !p.abaikanLibur) throw CC.galat('LIBUR', (info.nama || 'Hari libur') + ' — tanggal ini bukan hari efektif KBM. Pilih tanggal lain atau konfirmasi bila KBM tetap berlangsung.');
  var roster = CC.rosterKelas(p.id_kelas), peta = {}, kurang = [];
  (p.daftar || []).forEach(function (d) { peta[String(d.NIS)] = d; });
  roster.forEach(function (s) { var d = peta[String(s.NIS)]; if (!d || !CC.statusLabel[d.status]) kurang.push(s.nama); });
  if (!roster.length) throw CC.galat('VALIDATION', 'Kelas ini belum memiliki siswa aktif di menu Data Siswa.');
  if (kurang.length) throw CC.galat('VALIDATION', 'Status kehadiran belum dipilih untuk ' + kurang.length + ' siswa: ' + kurang.slice(0, 4).join(', ') + (kurang.length > 4 ? ', …' : '') + '.');
  var semua = CC.jurnalSama(tgl, p.id_kelas, p.id_mapel, nip);
  if (semua.some(function (j) { return j.status === 'Berlangsung'; })) throw CC.galat('VALIDATION', 'Sesi QR untuk kelas & mapel ini masih berlangsung. Tutup sesi tersebut, lalu koreksi status siswa dari layar sesi.');
  var j = semua.filter(function (x) { return x.id === p.id_jurnal; })[0] || semua.pop() || null;
  var hadir = 0, alpaBaru = [], ubah = 0, baru = 0, tambah = [], jumlah = { H: 0, I: 0, S: 0, A: 0 };
  var baris = function (idS, s, d) { return { id: CC.id('PMP'), id_sesi: idS, NIS: s.NIS, waktu: d.status === 'H' ? tgl + ' ' + w.jam : '', metode: 'Manual', lat: '', lng: '', jarak_m: '', status: d.status, alasan: CC.str(d.ket).slice(0, 200) }; };
  roster.forEach(function (s) { var st = peta[String(s.NIS)].status; jumlah[st]++; if (st === 'H') hadir++; });
  var ringkas = hadir + '/' + roster.length + ' (' + Math.round(hadir / roster.length * 100) + '%)';
  if (j) {
    var ses = CC.sesiJurnal(j.id), lama = {};
    if (ses) CC.detailSesiTertutup(ses).forEach(function (r) { lama[String(r.NIS)] = r; });
    else { ses = { id: CC.id('SES'), id_jurnal: j.id, token_aktif: '-', mulai: w.iso, akhir: w.iso, id_lokasi: '', mode_qr: 'manual', status: 'Selesai', baris_awal: '', jumlah_baris: '' }; CC.env.db.insert('Sesi_Absensi', [ses]); }
    roster.forEach(function (s) {
      var d = peta[String(s.NIS)], r = lama[String(s.NIS)], ket = CC.str(d.ket).slice(0, 200);
      if (r) {
        if (r.status === d.status && String(r.alasan || '') === ket) return;
        CC.env.db.ubahBaris('Presensi_Mapel', r._baris, { status: d.status, metode: 'Manual', alasan: ket, waktu: d.status === 'H' ? (r.waktu || tgl + ' ' + w.jam) : '' });
        if (r.status !== d.status) { CC.geserRekap(s.NIS, j, r.status, d.status); if (d.status === 'A') alpaBaru.push(s); }
        ubah++;
      } else { tambah.push(baris(ses.id, s, d)); CC.geserRekap(s.NIS, j, null, d.status); if (d.status === 'A') alpaBaru.push(s); baru++; }
    });
    if (tambah.length) { CC.env.db.append('Presensi_Mapel', tambah); CC.env.db.update('Sesi_Absensi', ses.id, { baris_awal: '', jumlah_baris: Object.keys(lama).length + tambah.length }); }
    var patch = { hadir: hadir, total: roster.length, ringkasan_hadir: ringkas };
    if (p.materi) patch.materi = CC.str(p.materi); if (p.jam_ke) patch.jam_ke = CC.str(p.jam_ke);
    if (j.status === 'Ditolak' && (ubah || baru)) patch.status = 'Diajukan';
    CC.env.db.update('Jurnal_KBM', j.id, patch);
    CC.audit(ctx, 'PRESENSI MANUAL KBM (UBAH)', j.id, null, { ubah: ubah, baru: baru, hadir: ringkas });
  } else {
    var idJ = CC.id('JRN'), idS = CC.id('SES');
    j = { id: idJ, tanggal: tgl, jam_ke: CC.str(p.jam_ke) || '-', NIP: nip, id_kelas: p.id_kelas, id_mapel: p.id_mapel, materi: CC.str(p.materi) || 'Presensi manual (tanpa sesi QR)', tujuan: '',
      lampiran: '[]', ringkasan_hadir: ringkas, hadir: hadir, total: roster.length, status: 'Diajukan', validator: '', catatan_validasi: '', dibuka: w.iso, ditutup: w.iso };
    CC.env.db.insert('Jurnal_KBM', [j]);
    roster.forEach(function (s) { var d = peta[String(s.NIS)]; tambah.push(baris(idS, s, d)); CC.geserRekap(s.NIS, j, null, d.status); if (d.status === 'A') alpaBaru.push(s); });
    var pos = CC.env.db.append('Presensi_Mapel', tambah);
    CC.env.db.insert('Sesi_Absensi', [{ id: idS, id_jurnal: idJ, token_aktif: '-', mulai: w.iso, akhir: w.iso, id_lokasi: '', mode_qr: 'manual', status: 'Selesai', baris_awal: pos.awal, jumlah_baris: tambah.length }]);
    baru = tambah.length;
    CC.audit(ctx, 'PRESENSI MANUAL KBM', idJ, null, { kelas: CC.nKelas(p.id_kelas), mapel: CC.nMapel(p.id_mapel), tanggal: tgl, hadir: ringkas });
  }
  if (CC.ya(CC.cfg('NOTIF_ALPA_ORTU')) && alpaBaru.length && CC.selisihHari(tgl, w.tgl) <= 3) {
    alpaBaru.forEach(function (s) {
      var k = 'alpa_' + tgl + '_' + s.NIS; if (CC.env.kv.get(k)) return; CC.env.kv.put(k, 1, 86400);
      CC.notif('SISWA_ALPA', { nama: s.nama_ortu || ('Wali ' + s.nama), hp: s.no_wa_ortu, email: s.email_ortu }, { siswa: s.nama, kelas: CC.nKelas(s.kelas), mapel: CC.nMapel(p.id_mapel), tanggal: CC.tglLabel(tgl), jam: j.jam_ke }, j.id);
    });
  }
  return { id_jurnal: j.id, ringkasan: ringkas, jumlah: jumlah, baru: baru, ubah: ubah,
    pesan: 'Presensi ' + CC.nKelas(p.id_kelas) + ' · ' + CC.nMapel(p.id_mapel) + ' tersimpan: Hadir ' + jumlah.H + ', Izin ' + jumlah.I + ', Sakit ' + jumlah.S + ', Alpa ' + jumlah.A + '.' };
});

/* Matriks rekap bulanan: baris = siswa, kolom = pertemuan (tanggal) kelas × mapel dalam satu bulan */
CC.baca('kbm.matriks', CC.R_KBM_LIHAT, function (ctx, p) {
  var u = ctx.u, w = CC.wib(), bulan = /^\d{4}-\d{2}$/.test(p.bulan || '') ? p.bulan : w.bulan;
  var pil = u.role === 'GR' ? CC.pilihanKbm(u) : CC.semua('Penugasan_Mengajar').filter(function (x) { return !x.tahun_ajaran || x.tahun_ajaran === CC.cfg('TA_AKTIF'); })
    .map(function (x) { return { NIP: x.NIP, guru: CC.nPegawai(x.NIP), id_kelas: x.id_kelas, kelas: CC.nKelas(x.id_kelas), id_mapel: x.id_mapel, mapel: CC.nMapel(x.id_mapel) }; });
  var res = { bulan: bulan, label: CC.bulanLabel(bulan), pilihan: pil, statBulan: CC.statBulan(bulan, 'kbm'), kolom: null };
  if (!p.id_kelas || !p.id_mapel) { if (!pil[0]) return res; p = { id_kelas: pil[0].id_kelas, id_mapel: pil[0].id_mapel }; }
  if (u.role === 'GR') {
    var wali = (CC.satu('Kelas', p.id_kelas) || {}).wali_kelas === u.ref;
    if (!wali && !CC.mengajar(u, p.id_kelas, p.id_mapel)) throw CC.galat('FORBIDDEN', 'Matriks hanya untuk kelas & mapel yang Anda ampu atau kelas perwalian Anda.');
  }
  var jur = CC.semua('Jurnal_KBM').filter(function (j) { return j.id_kelas === p.id_kelas && j.id_mapel === p.id_mapel && String(j.tanggal).slice(0, 7) === bulan && j.status !== 'Berlangsung'; })
    .sort(function (a, b) { return (a.tanggal + a.dibuka) < (b.tanggal + b.dibuka) ? -1 : 1; }).slice(0, 40);
  var sel = {}, kolom = jur.map(function (j, i) {
    var s = CC.sesiJurnal(j.id), k = 'k' + i;
    if (s) CC.detailSesiTertutup(s).forEach(function (r) { (sel[String(r.NIS)] = sel[String(r.NIS)] || {})[k] = r.status; });
    return { k: k, id: j.id, tanggal: j.tanggal, tgl: +String(j.tanggal).slice(8, 10), jam_ke: j.jam_ke, guru: CC.nPegawai(j.NIP), metode: s && s.mode_qr === 'manual' ? 'Manual' : 'QR' };
  });
  var ms = CC.mSiswa(), nisAda = {}, roster = CC.rosterKelas(p.id_kelas);
  roster.forEach(function (s) { nisAda[String(s.NIS)] = 1; });
  Object.keys(sel).forEach(function (n) { if (!nisAda[n] && ms[n]) { roster.push(ms[n]); nisAda[n] = 1; } });   // siswa pindah kelas tetap tampil
  var tot = { H: 0, I: 0, S: 0, A: 0 };
  var rows = roster.map(function (s) {
    var c = sel[String(s.NIS)] || {}, n = { H: 0, I: 0, S: 0, A: 0 }, o = { NIS: s.NIS, nama: s.nama, jk: s.jenis_kelamin === 'P' || /perempuan/i.test(s.jenis_kelamin || '') ? 'P' : 'L' };
    kolom.forEach(function (k) { var v = c[k.k] || ''; o[k.k] = v; if (n[v] !== undefined) { n[v]++; tot[v]++; } });
    var isi = n.H + n.I + n.S + n.A; o.H = n.H; o.I = n.I; o.S = n.S; o.A = n.A; o.persen = isi ? Math.round(n.H / isi * 1000) / 10 : 0;
    return o;
  });
  var isi = tot.H + tot.I + tot.S + tot.A;
  res.id_kelas = p.id_kelas; res.id_mapel = p.id_mapel; res.kelas = CC.nKelas(p.id_kelas); res.mapel = CC.nMapel(p.id_mapel);
  res.kolom = kolom; res.rows = rows; res.total = tot; res.rata = isi ? Math.round(tot.H / isi * 1000) / 10 : 0;
  return res;
});
