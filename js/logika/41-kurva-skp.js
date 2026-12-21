/* =====================================================================
 * SIMONIKA — KURVA CAPAIAN SKP (v1.3)
 * Pemantauan E-Kinerja seluruh Guru & Tendik/TU per indikator:
 * tahap tiap indikator per pegawai (Belum → Draft → Diajukan → Dinilai → Valid),
 * dipakai halaman E-Kinerja untuk kurva sinusoidal & matriks sudah/belum.
 * ===================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};

/* Indikator baku per kelompok (urutan = urutan warna di grafik) */
CC.INDIKATOR_SKP = {
  Guru: ['Menyusun perangkat pembelajaran', 'Melaksanakan pembelajaran', 'Melaksanakan penilaian', 'Membimbing kegiatan ekstrakurikuler', 'Pengembangan keprofesian berkelanjutan', 'Tugas tambahan'],
  TU: ['Administrasi persuratan & kearsipan', 'Administrasi kepegawaian', 'Administrasi keuangan', 'Administrasi kesiswaan & Dapodik', 'Pengelolaan sarana prasarana', 'Layanan umum & humas']
};
/* Kata kunci agar indikator yang diketik bebas tetap masuk ke kolom yang tepat */
CC.KATA_SKP = {
  Guru: [['perangkat', 'rpp', 'modul ajar', 'prota', 'promes', 'atp'], ['melaksanakan pembelajaran', 'pelaksanaan pembelajaran', 'mengajar', 'kbm'], ['penilaian', 'asesmen', 'evaluasi'],
    ['ekstrakurikuler', 'ekskul', 'membimbing'], ['keprofesian', 'pkb', 'pengembangan diri', 'pelatihan', 'diklat'], ['tugas tambahan', 'wali kelas', 'wakasek', 'koordinator', 'pembina']],
  TU: [['surat', 'arsip'], ['kepegawaian'], ['keuangan', 'bendahara', 'spj', 'bos'], ['kesiswaan', 'dapodik', 'emis', 'mutasi siswa'], ['sarana', 'sarpras', 'inventaris', 'aset'], ['layanan', 'humas', 'umum']]
};
/* Tahap = posisi kurva (0–100) */
CC.TAHAP_SKP = { Valid: 100, Dinilai: 75, Diajukan: 50, Ditolak: 25, Draft: 25 };

CC.grupPegawai = function (p) {
  return /^(tendik|tu|tata usaha|staf|staff|karyawan|operator|bendahara|pustakawan|laboran|satpam|kebersihan)\b/i.test(String((p && p.kategori) || '').trim()) ? 'TU' : 'Guru';
};
CC.cocokIndikator = function (grup, teks) {
  var t = String(teks || '').toLowerCase().trim(), daftar = CC.INDIKATOR_SKP[grup] || [], kata = CC.KATA_SKP[grup] || [];
  for (var i = 0; i < daftar.length; i++) if (daftar[i].toLowerCase() === t) return i;
  for (var j = 0; j < kata.length; j++) for (var k = 0; k < kata[j].length; k++) if (t.indexOf(kata[j][k]) >= 0) return j;
  return -1;
};
CC.periodeKini = function () { var t = CC.wib().tgl; return t.slice(0, 4) + '-S' + (+t.slice(5, 7) >= 7 ? 1 : 2); };
CC.labelPeriode = function (p) { return String(p || '').replace('-S1', ' Semester Ganjil').replace('-S2', ' Semester Genap'); };

CC.baca('skp.kurva', 'SA KS WK KY PP', function (ctx, p) {
  var kini = CC.periodeKini(), per = CC.str(p.periode) || kini, semua = CC.semua('SKP'), adaPer = {}, perNIP = {};
  adaPer[kini] = 1;
  semua.forEach(function (r) { if (r.periode) adaPer[r.periode] = 1; if (r.periode === per) (perNIP[r.NIP] = perNIP[r.NIP] || []).push(r); });
  var tahap = function (s) { return CC.TAHAP_SKP[s] || 0; };
  var grup = {}, ringkas = { pegawai: 0, sel: 0, valid: 0, proses: 0, draft: 0, belum: 0 };
  ['Guru', 'TU'].forEach(function (g) { grup[g] = { indikator: CC.INDIKATOR_SKP[g].slice(), pegawai: [] }; });

  CC.semua('Pegawai').filter(function (g) { return (g.status || 'aktif') === 'aktif'; }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; }).forEach(function (pg) {
    var rows = perNIP[pg.NIP] || [];
    if (pg.kategori === 'Pimpinan' && !rows.length) return;                 // Kepala Sekolah (penilai) tanpa SKP tidak ikut dihitung
    var g = CC.grupPegawai(pg), n = CC.INDIKATOR_SKP[g].length, sel = [], lain = null;
    for (var i = 0; i < n; i++) sel.push(null);
    rows.forEach(function (r) {
      var c = { id: r.id, s: r.status || 'Draft', n: r.nilai === '' || r.nilai == null ? '' : +r.nilai, ind: r.indikator, ur: r.uraian, tg: r.target, re: r.realisasi, t: String(r.diperbarui || '').slice(0, 10), cat: r.catatan || '', j: 1 };
      var ix = CC.cocokIndikator(g, r.indikator), lama = ix < 0 ? lain : sel[ix];
      if (lama) { c.j = lama.j + 1; if (tahap(c.s) <= tahap(lama.s)) { lama.j = c.j; return; } }
      if (ix < 0) lain = c; else sel[ix] = c;
    });
    grup[g].pegawai.push({ NIP: pg.NIP, nama: pg.nama, jabatan: pg.jabatan || '', kategori: pg.kategori || '', foto_id: pg.foto_id || '', no_wa: pg.no_wa || '', sel: sel, lain: lain });
  });

  ['Guru', 'TU'].forEach(function (g) {
    var G = grup[g], adaLain = G.pegawai.some(function (x) { return x.lain; });
    if (adaLain) G.indikator.push('Lainnya (di luar daftar)');
    G.statInd = G.indikator.map(function () { return { valid: 0, proses: 0, draft: 0, belum: 0 }; });
    G.pegawai.forEach(function (x) {
      if (adaLain) x.sel.push(x.lain);
      delete x.lain;
      var jml = 0, valid = 0, kerja = 0, dihitung = adaLain && !x.sel[x.sel.length - 1] ? x.sel.length - 1 : x.sel.length;   // kolom Lainnya yang kosong tidak menurunkan progres
      x.sel.forEach(function (c, i) {
        var st = G.statInd[i], s = c ? c.s : '';
        if (i < dihitung) jml += tahap(s);
        if (s === 'Valid') { st.valid++; valid++; kerja++; } else if (s === 'Diajukan' || s === 'Dinilai') { st.proses++; kerja++; } else if (s) st.draft++; else if (i < dihitung) st.belum++;
      });
      x.progres = dihitung ? Math.round(jml / dihitung) : 0; x.valid = valid; x.dikerjakan = kerja; x.belum = dihitung - kerja; x.jumlah = dihitung;
      ringkas.pegawai++; ringkas.sel += dihitung; ringkas.valid += valid; ringkas.proses += kerja - valid; ringkas.belum += x.sel.filter(function (c, i) { return i < dihitung && !c; }).length;
      ringkas.draft += x.sel.filter(function (c, i) { return i < dihitung && c && (c.s === 'Draft' || c.s === 'Ditolak'); }).length;
    });
    G.rata = G.pegawai.length ? Math.round(G.pegawai.reduce(function (a, x) { return a + x.progres; }, 0) / G.pegawai.length) : 0;
  });
  ringkas.persenValid = ringkas.sel ? Math.round(ringkas.valid / ringkas.sel * 100) : 0;
  ringkas.persenKerja = ringkas.sel ? Math.round((ringkas.valid + ringkas.proses) / ringkas.sel * 100) : 0;
  return {
    periode: per, label: CC.labelPeriode(per), kini: kini,
    periodeAda: Object.keys(adaPer).sort().reverse().map(function (k) { return [k, CC.labelPeriode(k)]; }),
    tahap: CC.TAHAP_SKP, grup: grup, ringkas: ringkas
  };
});
