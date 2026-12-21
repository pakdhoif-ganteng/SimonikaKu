/* =====================================================================
 * KARTU IDENTITAS (gambar 2) — siswa (QR presensi), guru/pegawai, admin/pengguna, orang tua/wali.
 * Server hanya menyiapkan isi kartu (label + nilai); tata letak & cetak di klien (KartuID).
 * QR kartu non-siswa = tautan verifikasi publik ber-HMAC: KID.<P|O|U>.<id>.<tanda10>
 * ===================================================================== */
CC.kodeKartu = function (jenis, id) { return 'KID.' + jenis + '.' + id + '.' + CC.env.hmac('KID|' + jenis + '|' + id, 'QR').slice(0, 10); };
CC.ttlLengkap = function (tempat, tgl) {
  var m = String(tgl || '').match(/(\d{4})-(\d{2})-(\d{2})/), t = m ? (+m[3]) + ' ' + CC.BULAN[+m[2] - 1] + ' ' + m[1] : CC.str(tgl);
  return [CC.str(tempat), t].filter(Boolean).join(', ');
};
CC.programSiswa = function (s) {
  var p = CC.str(s.program); if (p) return p;
  var j = CC.str((CC.mKelas()[s.kelas] || {}).jurusan);
  return !j || /\/|umum/i.test(j) ? '' : j;                                  // "MIPA/IPS" atau "Umum" = belum ditentukan
};
CC.kelasProgram = function (s) { var p = CC.programSiswa(s); return CC.nKelas(s.kelas) + (p ? ' • ' + p : ''); };
CC.labelNip = function (n) { return /^\d{18}$/.test(String(n || '').replace(/\s/g, '')) ? 'NIP' : 'NBM/NIY'; };
CC.KARTU_KAKI = 'Fastabiqul Khairat';

CC.kartuSiswa = function (s) {
  var wa = s.no_wa ? ['No. WA', CC.hp62(s.no_wa), 'wa'] : s.no_wa_ortu ? ['WA Ortu', CC.hp62(s.no_wa_ortu), 'wa'] : ['No. WA', '-'];
  return { jenis: 'siswa', id: s.NIS, judul: 'Kartu Tanda Pelajar & Presensi Digital', nama: s.nama, foto: s.foto_id || '', badge: CC.kelasProgram(s),
    baris: [['NIS', s.NIS], ['NISN', s.NISN || '-'], ['TTL', CC.ttlLengkap(s.tempat_lahir, s.tgl_lahir) || '-'], wa, ['Alamat', s.alamat || '-']],
    qr: CC.qrSiswa(s), qrLabel: 'Scan Presensi', kakiKiri: 'Berlaku Selama Menjadi Siswa Aktif', kakiKanan: CC.KARTU_KAKI };
};
CC.kartuPegawai = function (g, user) {
  var roles = user ? CC.daftar(user.role) : [], kat = CC.str(g.kategori);
  var badge = roles.length ? roles.slice(0, 2).map(function (r) { return String((CC.PERAN[r] || {}).label || r).toUpperCase(); }).join(' • ') : (kat || 'PEGAWAI').toUpperCase();
  var judul = roles.indexOf('SA') >= 0 && !kat ? 'Kartu Identitas Administrator' : /guru|bk/i.test(kat) ? 'Kartu Identitas Guru' : /tendik|tata usaha/i.test(kat) ? 'Kartu Identitas Tenaga Kependidikan' : /pimpin/i.test(kat) ? 'Kartu Identitas Pimpinan Sekolah' : 'Kartu Identitas Pegawai';
  return { jenis: 'pegawai', id: g.NIP, judul: judul, nama: g.nama, foto: g.foto_id || '', badge: badge,
    baris: [[CC.labelNip(g.NIP), g.NIP || '-'], ['NUPTK', g.NUPTK || '-'], ['Jabatan', g.jabatan || kat || '-'], ['No. WA', g.no_wa ? CC.hp62(g.no_wa) : '-', g.no_wa ? 'wa' : ''], ['Email', g.email || '-']],
    kode: CC.kodeKartu('P', g.NIP), qrLabel: 'Scan Verifikasi', kakiKiri: 'Berlaku Selama Aktif Bertugas', kakiKanan: CC.KARTU_KAKI };
};
CC.kartuOrtu = function (user) {
  var ms = CC.mSiswa(), rel = CC.semua('OrangTua_Siswa').filter(function (r) { return r.id_user_ortu === user.id; });
  var anak = rel.map(function (r) { return ms[r.NIS]; }).filter(Boolean), a0 = anak[0] || {}, hub = CC.str((rel[0] || {}).hubungan);
  return { jenis: 'ortu', id: user.id, judul: 'Kartu Orang Tua / Wali Siswa', nama: user.nama, foto: '', badge: (hub || 'Orang Tua / Wali').toUpperCase(),
    baris: [['Anak', anak.map(function (s) { return s.nama; }).join(', ') || '-'], ['NIS Anak', anak.map(function (s) { return s.NIS; }).join(', ') || '-'],
      ['Kelas', anak.map(function (s) { return CC.kelasProgram(s); }).join(', ') || '-'], ['No. WA', a0.no_wa_ortu ? CC.hp62(a0.no_wa_ortu) : '-', a0.no_wa_ortu ? 'wa' : ''], ['Alamat', a0.alamat || '-']],
    kode: CC.kodeKartu('O', user.id), qrLabel: 'Scan Verifikasi', kakiKiri: 'Berlaku Selama Putra/Putri Aktif', kakiKanan: CC.KARTU_KAKI };
};
CC.kartuPengguna = function (user) {
  var roles = CC.daftar(user.role);
  return { jenis: 'pengguna', id: user.id, judul: roles.indexOf('SA') >= 0 ? 'Kartu Identitas Administrator' : 'Kartu Identitas Pengguna', nama: user.nama || user.username, foto: '',
    badge: roles.slice(0, 2).map(function (r) { return String((CC.PERAN[r] || {}).label || r).toUpperCase(); }).join(' • ') || 'PENGGUNA',
    baris: [['Username', user.username], ['Peran', roles.map(function (r) { return (CC.PERAN[r] || {}).label || r; }).join(', ')], ['Status', user.status || 'aktif'], ['Terdaftar', user.dibuat ? CC.tglLabel(String(user.dibuat).slice(0, 10)) : '-']],
    kode: CC.kodeKartu('U', user.id), qrLabel: 'Scan Verifikasi', kakiKiri: 'Berlaku Selama Akun Aktif', kakiKanan: CC.KARTU_KAKI };
};
/* kartu untuk satu akun: siswa → kartu pelajar, ortu → kartu wali, pegawai → kartu pegawai, lainnya → kartu pengguna */
CC.kartuAkun = function (user) {
  var roles = CC.daftar(user.role);
  if (roles.indexOf('SW') >= 0 && CC.mSiswa()[user.ref_id]) return CC.kartuSiswa(CC.mSiswa()[user.ref_id]);
  if (roles.indexOf('OT') >= 0) return CC.kartuOrtu(user);
  var g = CC.mPegawai()[user.ref_id]; if (g) return CC.kartuPegawai(g, user);
  return CC.kartuPengguna(user);
};

CC.baca('kartu.data', '*', function (ctx, p) {
  var u = ctx.u, jenis = p.jenis || 'saya', staf = ['SA', 'TU'].indexOf(u.role) >= 0, urut = function (a, b) { return String(a.nama) < String(b.nama) ? -1 : 1; };
  if (jenis === 'saya') { var me = CC.satu('Users', u.id) || { id: u.id, username: u.id, role: u.role, ref_id: u.ref, nama: u.nama }; return [CC.kartuAkun(me)]; }
  if (jenis === 'siswa' || jenis === 'ortu') {
    if (!staf) throw CC.galat('FORBIDDEN', 'Hanya Super Admin / Tata Usaha yang dapat mencetak kartu massal.');
    var sis = CC.siswaAktif().filter(function (s) { return (!p.kelas || s.kelas === p.kelas) && (!p.NIS || s.NIS === String(p.NIS)); }).sort(urut);
    if (jenis === 'siswa') return sis.map(CC.kartuSiswa);
    var nis = {}; sis.forEach(function (s) { nis[s.NIS] = 1; });
    var ids = {}; CC.semua('OrangTua_Siswa').forEach(function (r) { if (nis[r.NIS]) ids[r.id_user_ortu] = 1; });
    return CC.semua('Users').filter(function (x) { return ids[x.id] && (x.status || 'aktif') === 'aktif'; }).sort(urut).map(CC.kartuOrtu);
  }
  if (jenis === 'pegawai') {
    if (['SA', 'TU', 'KS'].indexOf(u.role) < 0) throw CC.galat('FORBIDDEN', 'Tidak berhak mencetak kartu pegawai.');
    var akun = {}; CC.semua('Users').forEach(function (x) { if (x.ref_id && CC.daftar(x.role).some(function (r) { return CC.PEGAWAI_ROLES.indexOf(r) >= 0; })) akun[x.ref_id] = x; });
    return CC.semua('Pegawai').filter(function (g) { return (g.status || 'aktif') === 'aktif' && (!p.NIP || String(g.NIP) === String(p.NIP)); }).sort(urut).map(function (g) { return CC.kartuPegawai(g, akun[g.NIP]); });
  }
  if (jenis === 'akun') {
    if (u.role !== 'SA') throw CC.galat('FORBIDDEN', 'Hanya Super Admin.');
    var x = CC.satu('Users', p.id); if (!x) throw CC.galat('NOT_FOUND', 'Akun tidak ditemukan.');
    return [CC.kartuAkun(x)];
  }
  throw CC.galat('VALIDATION', 'Jenis kartu tidak dikenal.');
});

/* verifikasi publik kartu (QR kartu pegawai / orang tua / pengguna) */
CC.baca('kartu.verifikasi', null, function (ctx, p) {
  var m = String(p.kode || '').match(/^KID\.([POU])\.(.+)\.([\w-]{10})$/);
  if (!m || !CC.samaAman(CC.kodeKartu(m[1], m[2]), String(p.kode))) return { valid: false };
  var sekolah = CC.cfg('NAMA_SEKOLAH');
  if (m[1] === 'P') { var g = CC.mPegawai()[m[2]]; if (!g) return { valid: false }; return { valid: true, jenis: 'Pegawai', nama: CC.samarNama(g.nama), peran: g.jabatan || g.kategori || '', aktif: (g.status || 'aktif') === 'aktif', sekolah: sekolah }; }
  var x = CC.satu('Users', m[2]); if (!x) return { valid: false };
  return { valid: true, jenis: m[1] === 'O' ? 'Orang Tua / Wali' : 'Pengguna', nama: CC.samarNama(x.nama), peran: CC.daftar(x.role).map(function (r) { return (CC.PERAN[r] || {}).label || r; }).join(', '), aktif: (x.status || 'aktif') === 'aktif', sekolah: sekolah };
}, { publik: true });
