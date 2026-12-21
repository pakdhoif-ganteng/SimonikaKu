/* =====================================================================
 * SIMONIKA — Kesiswaan: Data Siswa, Kedisiplinan & SP, Anti-Bullying,
 * Konseling BK, Al-Qur'anku
 * ===================================================================== */
var KATEGORI_BULLY = ['Verbal (ejekan/hinaan)', 'Fisik', 'Sosial (pengucilan)', 'Siber (media sosial/chat)', 'Seksual', 'Pemalakan', 'Lainnya'];

/* NIS milik akun siswa / anak terpilih (orang tua) */
function nisSaya(q) {
  var me = Sesi.me || {};
  if (me.role === 'SW') return String(me.nis || me.ref || '');
  if (me.role === 'OT') return String((q && q.NIS) || ((me.anak || [])[0] || {}).nis || '');
  return String((q && q.NIS) || '');
}
/* chip pilih anak untuk orang tua dengan > 1 anak; klik → Router.ke(id, {NIS}) */
function chipAnak(ctx) {
  var a = (Sesi.me || {}).anak || [], nis = nisSaya(ctx.q);
  if (Sesi.me.role !== 'OT' || a.length < 2) return '';
  ctx.aksi('anak', function (d) { Router.ke(ctx.id, { NIS: d.nis }); });
  return '<div class="baris" style="margin-bottom:14px">' + a.map(function (x) { return '<button class="chip' + (String(x.nis) === nis ? ' on' : '') + '" data-aksi="anak" data-nis="' + esc(x.nis) + '">' + esc(x.nama) + ' · ' + esc(x.kelas || '') + '</button>'; }).join('') + '</div>';
}
/* tulis + baca ulang data halaman + data tambahan (mis. detail di modal) dalam 1 panggilan */
function TSplus(aksi, p, ctx, extra) {
  var def = ctx && Halaman[ctx.id], s = (def && def.muat ? def.muat(ctx.q) : []).concat(extra || []).slice(0, 6);
  return T(aksi, p, s.length ? { sesudah: s } : {});
}
/* event klik terdelegasi untuk elemen modal (ctx.on hanya untuk isi halaman) */
function klikDi(akar, sel, fn) { akar.addEventListener('click', function (e) { var b = e.target.closest(sel); if (b && akar.contains(b)) fn(e, b); }); }
function opsiSiswa(rows) { return (rows || []).filter(function (s) { return !s.status || s.status === 'aktif'; }).map(function (s) { return [s.NIS, s.nama + ' · ' + (s._kelas || s.kelas) + ' · ' + s.NIS]; }); }
function selSiswa(v, r) { return '<div class="sel-orang">' + avatar(v || r._nama || r.nama, r.foto || r.foto_id) + '<div><b>' + esc(v || r._nama || r.nama) + '</b><small>' + esc((r._kelas || r.kelas || '') + ' · ' + (r.NIS || '')) + '</small></div></div>'; }
function tglExcel(v) { if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Date.UTC(1899, 11, 30) + v * 864e5).toISOString().slice(0, 10); var m = String(v || '').match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/); return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : String(v || '').trim(); }

/* =====================================================================
 * DATA SISWA
 * ===================================================================== */
var DataSiswa = {
  ALIAS: { nis: 'NIS', nisn: 'NISN', nama: 'nama', nama_lengkap: 'nama', nama_siswa: 'nama', jenis_kelamin: 'jenis_kelamin', jk: 'jenis_kelamin', l_p: 'jenis_kelamin', lp: 'jenis_kelamin', kelas: 'kelas', rombel: 'kelas',
    tempat_lahir: 'tempat_lahir', tanggal_lahir: 'tgl_lahir', tgl_lahir: 'tgl_lahir', nama_ortu: 'nama_ortu', nama_orang_tua: 'nama_ortu', nama_wali: 'nama_ortu', orang_tua: 'nama_ortu',
    no_wa_ortu: 'no_wa_ortu', wa_ortu: 'no_wa_ortu', no_hp_ortu: 'no_wa_ortu', hp_ortu: 'no_wa_ortu', no_wa: 'no_wa_ortu', email_ortu: 'email_ortu', email: 'email_ortu', alamat: 'alamat',
    program: 'program', peminatan: 'program', program_peminatan: 'program', cita_cita: 'cita_cita', cita: 'cita_cita', no_wa_siswa: 'no_wa', wa_siswa: 'no_wa', no_hp_siswa: 'no_wa', hp_siswa: 'no_wa' },
  KEPALA: ['NIS', 'NISN', 'Nama', 'Jenis Kelamin', 'Kelas', 'Program', 'Tempat Lahir', 'Tanggal Lahir', 'Nama Ortu', 'No WA Ortu', 'Email Ortu', 'No WA Siswa', 'Cita-cita', 'Alamat'],
  normal: function (obj) {
    var o = {}, A = this.ALIAS;
    Object.keys(obj).forEach(function (k) { var kk = A[String(k).toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')]; if (kk) o[kk] = kk === 'tgl_lahir' ? tglExcel(obj[k]) : String(obj[k] == null ? '' : obj[k]).trim(); });
    return o;
  },
  templat: function (kelas) {
    XLSX.unduh('Templat Impor Siswa', [{ nama: 'Siswa', baris: [this.KEPALA, ['2610099', '0081234567', 'Contoh Nama Siswa', 'L', (kelas[0] || {}).nama || 'X-1', 'IPA', 'Pangandaran', '2010-05-17', 'Bpk. Contoh', '081234567890', '', '085712345678', 'Dokter', 'Kec. Pangandaran']] },
      { nama: 'Petunjuk', baris: [['Kolom wajib: NIS, Nama, Kelas (nama kelas persis seperti di aplikasi).'], ['Jenis Kelamin: L atau P. Tanggal: yyyy-mm-dd atau dd/mm/yyyy.'], ['Program: IPA / IPS / Bahasa (kosongkan bila mengikuti jurusan kelas). No WA Siswa & Cita-cita boleh kosong.'], ['NIS yang sudah ada akan DIPERBARUI (bukan dobel). Impor aman diulang.'], ['Kelas tersedia: ' + kelas.map(function (k) { return k.nama; }).join(', ')]] }]);
  },
  impor: function (ctx) {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,.xls,.csv';
    inp.onchange = function () {
      if (!inp.files[0]) return;
      UI.toast('Membaca berkas…');
      XLSX.baca(inp.files[0]).then(function (baris) {
        var rows = XLSX.keObjek(baris).map(function (r) { return DataSiswa.normal(r); }).filter(function (r) { return r.NIS || r.nama; });
        if (!rows.length) throw new ApiError('VALIDATION', 'Tidak ada baris data. Gunakan templat impor.');
        return T('siswa.impor', { rows: rows, dryRun: true }).then(function (h) { DataSiswa.pratinjau(ctx, rows, h); });
      }).catch(UI.galat);
    };
    inp.click();
  },
  pratinjau: function (ctx, rows, h) {
    var m = UI.modal({ judul: 'Pratinjau Impor (' + rows.length + ' baris)', lebar: 'lebar',
      isi: '<div class="info" style="margin-bottom:14px">' + ik('info') + '<span>Mode pindai — belum ada data yang ditulis. Periksa ringkasan lalu klik <b>Terapkan</b>.</span></div>' +
        '<div class="grid g3" style="margin-bottom:14px">' + kpi({ t: 'Akan ditambah', n: h.tambah, ikon: 'plus' }) + kpi({ t: 'Akan diperbarui', n: h.ubah, ikon: 'edit', warna: 'biru' }) + kpi({ t: 'Dilewati / sama', n: h.lewati, ikon: 'check', warna: 'emas' }) + '</div>' +
        (h.galat.length ? kartu('Baris bermasalah (' + h.galat.length + ')', '<div class="mini" style="max-height:200px;overflow:auto;color:var(--merah)">' + h.galat.map(esc).join('<br>') + '</div>', { ikon: 'alert' }) : '') +
        '<div class="tabel-bungkus" style="max-height:260px;overflow:auto;margin-top:12px"><table class="t"><thead><tr><th>NIS</th><th>Nama</th><th>Kelas</th><th>L/P</th><th>WA Ortu</th></tr></thead><tbody>' + rows.slice(0, 50).map(function (r) { return '<tr><td>' + esc(r.NIS) + '</td><td>' + esc(r.nama) + '</td><td>' + esc(r.kelas) + '</td><td>' + esc(r.jenis_kelamin || '') + '</td><td>' + esc(r.no_wa_ortu || '') + '</td></tr>'; }).join('') + '</tbody></table></div>' + (rows.length > 50 ? '<div class="mini redup">… dan ' + (rows.length - 50) + ' baris lainnya</div>' : ''),
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn emas" id="imp-ok"' + (h.tambah + h.ubah ? '' : ' disabled') + '>' + ik('check') + ' Terapkan ' + (h.tambah + h.ubah) + ' perubahan</button>' });
    $('#imp-ok', m.el).onclick = function () {
      UI.sibuk(this, TS('siswa.impor', { rows: rows }, ctx)).then(function (r) { m.tutup(); UI.toast('Impor selesai: ' + r.tambah + ' ditambah, ' + r.ubah + ' diperbarui.', 'sukses'); Router.muatUlang(); }, UI.galat);
    };
  },
  /* kartu (gambar 2): pelajar ber-QR presensi atau kartu orang tua/wali — per siswa atau massal per kelas */
  kartu: function (kelas, nis, jenis, tombol, o) {
    o = o || {};
    if (nis) return KartuID.cetakDari({ jenis: jenis || 'siswa', NIS: nis }, (jenis === 'ortu' ? 'Kartu Orang Tua ' : 'Kartu Pelajar ') + nis, tombol);
    var opsi = [['siswa', 'Kartu Tanda Pelajar & Presensi'], ['ortu', 'Kartu Orang Tua / Wali']];
    if (o.induk) opsi.unshift(['induk', 'Buku Induk Data Siswa (tabel sesuai filter)']);
    UI.formModal({ judul: o.induk ? 'Cetak' : 'Cetak Kartu Identitas', tombol: 'Cetak', sukses: false, setelah: function () { },
      nilai: { jenis: opsi[0][0], kelas: o.kelas || '' },
      atas: '<div class="info" style="margin-bottom:12px">' + ik('idcard') + '<span>' + (o.induk ? 'Buku Induk dicetak lanskap A4 lengkap dengan kop & tanda tangan Kepala Sekolah. ' : '') + 'Kartu berukuran ID-1 (85,6 × 54 mm), 8 kartu per A4 dengan garis potong. Kartu pelajar memuat QR presensi; kartu orang tua memuat QR verifikasi keaslian.</span></div>',
      bidang: [{ k: 'jenis', label: 'Yang dicetak', tipe: 'pilih', kosong: false, opsi: opsi },
        { k: 'kelas', label: 'Kelas (untuk kartu)', tipe: 'pilih', kosong: 'Semua kelas', opsi: opsiDari(kelas, 'id', 'nama') }],
      simpan: function (d) { if (d.jenis === 'induk') { o.induk(); return Promise.resolve(); } return Q('kartu.data', { jenis: d.jenis, kelas: d.kelas }, { paksa: true }).then(function (k) { if (!k.length) throw new ApiError('NOT_FOUND', 'Tidak ada data untuk dicetak.'); KartuID.cetak(k, (d.jenis === 'ortu' ? 'Kartu Orang Tua' : 'Kartu Pelajar') + (d.kelas ? ' ' + d.kelas : '')); }); } });
  },
  mutasi: function (ctx, r) {
    UI.formModal({ judul: 'Mutasi / Kelulusan · ' + r.nama, sukses: 'Status siswa diperbarui.',
      atas: '<div class="info" style="margin-bottom:12px">' + ik('info') + '<span>Siswa yang dimutasi/lulus tidak lagi muncul di presensi & tagihan, dan akun siswanya dinonaktifkan. Data riwayat tetap tersimpan.</span></div>',
      nilai: { jenis: r.status === 'aktif' || !r.status ? 'Mutasi Keluar' : 'Aktif Kembali', tanggal: F.hariIni() },
      bidang: [{ k: 'jenis', label: 'Jenis', tipe: 'pilih', kosong: false, opsi: ['Mutasi Keluar', 'Lulus', 'Aktif Kembali'] }, { k: 'tanggal', label: 'Tanggal', tipe: 'tanggal', wajib: true }, { k: 'keterangan', label: 'Keterangan (sekolah tujuan, no. surat, dsb.)', tipe: 'area', baris: 2 }],
      simpan: function (d) { return TS('siswa.mutasi', Object.assign({ NIS: r.NIS }, d), ctx); } });
  },
  akunMassal: function (ctx, kelas) {
    UI.formModal({ judul: 'Buat Akun Massal', tombol: 'Buat Akun', sukses: false,
      atas: '<div class="info" style="margin-bottom:12px">' + ik('key') + '<span>Akun dibuat untuk siswa aktif yang belum punya akun. Username siswa = NIS, orang tua = <span class="mono">ortu</span>+NIS. Sandi acak hanya ditampilkan sekali — unduh/cetak setelah dibuat. Pengguna wajib mengganti sandi saat login pertama.</span></div>',
      bidang: [{ k: 'jenis', label: 'Jenis akun', tipe: 'pilih', kosong: false, opsi: [['siswa', 'Siswa'], ['ortu', 'Orang tua / wali']] }, { k: 'kelas', label: 'Kelas', tipe: 'pilih', kosong: 'Semua kelas', opsi: opsiDari(kelas, 'id', 'nama') }],
      simpan: function (d) { return TS('akun.buatMassal', d, ctx); },
      setelah: function (h) {
        Router.muatUlang();
        if (!h.dibuat) return UI.toast('Semua siswa pada pilihan ini sudah memiliki akun.', 'info');
        var baris = h.akun.map(function (a) { return [a.nama, a.username, a.sandi, a.peran]; });
        var m = UI.modal({ judul: h.dibuat + ' akun dibuat', lebar: 'lebar', isi: '<div class="info" style="margin-bottom:12px;border-color:var(--emas)">' + ik('alert') + '<span>Sandi berikut <b>tidak dapat dilihat lagi</b> setelah jendela ini ditutup.</span></div><div class="tabel-bungkus" style="max-height:340px;overflow:auto"><table class="t"><thead><tr><th>Nama</th><th>Username</th><th>Sandi awal</th></tr></thead><tbody>' + baris.map(function (b) { return '<tr><td>' + esc(b[0]) + '</td><td class="mono">' + esc(b[1]) + '</td><td class="mono">' + esc(b[2]) + '</td></tr>'; }).join('') + '</tbody></table></div>',
          kaki: '<button class="btn" id="ak-xl">' + ik('excel') + ' Unduh Excel</button><button class="btn" id="ak-cetak">' + ik('print') + ' Cetak</button><button class="btn emas" data-tutup>Selesai</button>' });
        $('#ak-xl', m.el).onclick = function () { XLSX.unduh('Akun Baru ' + F.hariIni(), [{ nama: 'Akun', baris: [['Nama', 'Username', 'Sandi Awal', 'Peran']].concat(baris) }]); };
        $('#ak-cetak', m.el).onclick = function () { Cetak.tabel('Daftar Akun Baru', ['Nama', 'Username', 'Sandi Awal'], baris.map(function (b) { return b.slice(0, 3); }), 'Rahasia — bagikan ke masing-masing pengguna.'); };
      } });
  },
  detail: function (ctx, r, kelola) {
    var u = BukuInduk.umur(r.tgl_lahir);
    var baris = [['NIS / NISN', r.NIS + (r.NISN ? ' / ' + r.NISN : '')], ['Kelas', r._kelas + (r._program ? ' • ' + r._program : '')], ['Jenis kelamin', r.jenis_kelamin === 'P' ? 'Perempuan' : 'Laki-laki'], ['Tempat, tgl lahir', [r.tempat_lahir, r.tgl_lahir ? F.tgl(r.tgl_lahir, true) : ''].filter(Boolean).join(', ') + (u ? ' (' + u + ')' : '')], ['Tahun masuk', r.tahun_masuk], ['Cita-cita', r.cita_cita], ['WA siswa', r.no_wa], ['Orang tua / wali', r.nama_ortu], ['WA orang tua', r.no_wa_ortu], ['Email orang tua', r.email_ortu], ['Alamat', r.alamat], ['Status', r.status || 'aktif'], ['Keterangan', r.keterangan]];
    var m = UI.modal({ judul: r.nama, lebar: 'lebar',
      isi: '<div class="baris" style="gap:16px;align-items:flex-start">' + avatar(r.nama, r.foto_id, 'besar') + '<table class="t" style="flex:1;min-width:260px">' + baris.map(function (x) { return '<tr><td class="redup" style="width:34%">' + x[0] + '</td><td>' + esc(x[1] || '–') + '</td></tr>'; }).join('') + '</table></div>',
      kaki: '<button class="btn" id="ds-hadir">' + ik('calendar') + ' Presensi</button><button class="btn" id="ds-dis">' + ik('alert') + ' Kedisiplinan</button>' + (r.no_wa_ortu ? '<a class="btn" target="_blank" rel="noopener" href="' + esc(waLink(r.no_wa_ortu, 'Assalamu\'alaikum Bapak/Ibu ' + (r.nama_ortu || '') + ', ')) + '">' + ik('whatsapp') + ' WA Ortu</a>' : '') + (kelola ? '<button class="btn" id="ds-kartu">' + ik('idcard') + ' Kartu Pelajar</button><button class="btn" id="ds-kartu-ot">' + ik('users') + ' Kartu Ortu</button><button class="btn" id="ds-mutasi">' + ik('swap') + ' Mutasi / Lulus</button><button class="btn" id="ds-qr">' + ik('refresh') + ' Ganti QR Kartu</button>' : '') });
    if (kelola) {
      $('#ds-kartu', m.el).onclick = function () { DataSiswa.kartu(null, r.NIS, 'siswa', this); };
      $('#ds-kartu-ot', m.el).onclick = function () { DataSiswa.kartu(null, r.NIS, 'ortu', this); };
      $('#ds-mutasi', m.el).onclick = function () { m.tutup(); DataSiswa.mutasi(ctx, r); };
    }
    $('#ds-hadir', m.el).onclick = function () { m.tutup(); PresensiSiswa.detail(r.NIS, r.nama); };
    $('#ds-dis', m.el).onclick = function () { m.tutup(); Disiplin.detail(r.NIS, ctx); };
    if (kelola) $('#ds-qr', m.el).onclick = function () {
      var b = this; UI.konfirmasi('QR kartu lama <b>' + esc(r.nama) + '</b> tidak berlaku lagi setelah diganti (mis. kartu hilang). Lanjutkan?', { ok: 'Ganti QR' }).then(function (y) {
        if (y) UI.sibuk(b, T('siswa.gantiQr', { NIS: r.NIS })).then(function () { UI.toast('QR diganti. Cetak ulang kartu siswa.', 'sukses'); }, UI.galat);
      });
    };
  }
};

/* ---------- Buku Induk Data Siswa (gambar 3): tabel bertema hijau-emas, toolbar di luar tabel ---------- */
var BukuInduk = {
  umur: function (tgl) {
    var m = String(tgl || '').match(/^(\d{4})-(\d{2})-(\d{2})/); if (!m) return '';
    var h = F.hariIni().split('-').map(Number), th = h[0] - +m[1], bl = h[1] - +m[2];
    if (h[2] < +m[3]) bl--;
    if (bl < 0) { th--; bl += 12; }
    return th < 0 ? '' : th + ' Tahun ' + bl + ' Bulan';
  },
  wa62: function (hp) { return String(hp || '').replace(/\D/g, '').replace(/^0/, '62'); },
  jk: function (v) { return v === 'P' ? 'Perempuan' : 'Laki-laki'; },
  kelas: function (r) { return 'Kelas ' + String(r._kelas || r.kelas || '').replace(/[-_]+/g, ' ') + (r._program ? ' • ' + r._program : ''); },
  ttl: function (r) { return [r.tempat_lahir, r.tgl_lahir].filter(Boolean).join(', '); },
  wa: function (r) { return r.no_wa ? { no: r.no_wa, ortu: false } : r.no_wa_ortu ? { no: r.no_wa_ortu, ortu: true } : null; },
  aktif: function (r) { return !r.status || r.status === 'aktif'; },
  /* kolom tabel layar */
  kolom: function (kelola) {
    var B = this;
    return [
      { k: 'nama', label: 'Foto & Nama Lengkap', kelas: 'bi-k-nama', lebar: '240px', fmt: function (v, r) {
        return '<div class="bi-siswa"><span class="bi-foto">' + (r.foto_id ? '<img src="' + esc(Drive.gambar(r.foto_id, 120)) + '" alt="" loading="lazy">' : ik('graduation')) + '</span>' +
          '<div class="bi-tumpuk"><b class="bi-nama">' + esc(v) + '</b><span class="bi-pil hijau">' + esc(B.kelas(r)) + '</span>' + (B.aktif(r) ? '' : '<span class="bi-pil merah">' + esc(r.status) + '</span>') + '</div></div>'; } },
      { k: 'jenis_kelamin', label: 'JK & Program', lebar: '125px', fmt: function (v, r) { return '<div class="bi-tumpuk"><b>' + B.jk(v) + '</b><span class="bi-pil emas">Program: ' + esc(r._program || '–') + '</span></div>'; } },
      { k: 'NIS', label: 'NIS & NISN', lebar: '160px', fmt: function (v, r) { return '<div class="bi-tumpuk bi-mono"><b>NIS: ' + esc(v) + '</b><span class="redup">NISN: ' + esc(r.NISN || '–') + '</span></div>'; } },
      { k: 'tgl_lahir', label: 'TTL & Umur', lebar: '180px', kelas: 'bi-k-ttl', fmt: function (v, r) { var u = B.umur(v); return '<div class="bi-tumpuk"><b>' + esc(B.ttl(r) || '–') + '</b>' + (u ? '<span class="bi-umur">Umur: ' + u + '</span>' : '') + '</div>'; } },
      { k: 'nama_ortu', label: 'Orang Tua / Wali', lebar: '145px', fmt: function (v) { return '<b class="bi-ortu">' + esc(v || '–') + '</b>'; } },
      { k: 'cita_cita', label: 'Cita-cita', lebar: '115px', fmt: function (v) { return v ? '<span class="bi-pil cita">' + esc(v) + '</span>' : '<span class="redup">–</span>'; } },
      { k: 'alamat', label: 'Alamat & No. WA', lebar: '205px', fmt: function (v, r) {
        var w = B.wa(r);
        return '<div class="bi-tumpuk"><span class="bi-alamat">' + esc(v || '–') + '</span>' + (w ? '<a class="bi-wa" target="_blank" rel="noopener" href="' + esc(waLink(w.no)) + '" title="' + (w.ortu ? 'WA orang tua' : 'WA siswa') + '">' + ik('whatsapp') + B.wa62(w.no) + (w.ortu ? '<small>ortu</small>' : '') + '</a>' : '<span class="bi-wa bi-kosong">WA belum diisi</span>') + '</div>'; } },
      kelola ? { k: '_akun', label: 'Akun Login (User & Pass)', lebar: '195px', urut: false, cari: false, fmt: function (a, r) { return B.akun(a, r); } } : null
    ];
  },
  /* sandi tersimpan sebagai hash (tidak bisa ditampilkan) → tampil tersamar; Super Admin bisa reset (sandi baru tampil sekali) */
  akun: function (a, r) {
    var sa = Sesi.punya('SA');
    if (!a) return '<div class="bi-akun bi-kosong"><div><span>User:</span> <b>–</b></div><div><span>Pass:</span> <b>belum dibuat</b></div>' + (sa && this.aktif(r) ? '<button class="bi-akun-btn" data-buat-akun="' + esc(r.NIS) + '" title="Buat akun login siswa ini">' + ik('plus') + '</button>' : '') + '</div>';
    var tag = a.status !== 'aktif' ? '<i class="bi-tag merah">nonaktif</i>' : a.baru ? '<i class="bi-tag">awal</i>' : '';
    return '<div class="bi-akun"><div><span>User:</span> <b>' + esc(a.username) + '</b></div><div><span>Pass:</span> <b class="pw">••••••</b>' + tag + '</div>' + (sa ? '<button class="bi-akun-btn" data-reset-akun="' + esc(r.NIS) + '" title="Reset sandi (sandi baru tampil sekali)">' + ik('key') + '</button>' : '') + '</div>';
  },
  aksi: function (r) {
    var sa = Sesi.punya('SA'), a = r._akun, bisaMasuk = sa && a && a.status === 'aktif' && !Sesi.me.imp;
    return '<div class="bi-aksi"><button class="bi-edit" data-ubah-siswa="' + esc(r.id) + '">' + ik('edit') + ' Edit</button>' +
      (sa ? '<button class="bi-ik bi-masuk" data-masuk-siswa="' + esc(r.NIS) + '"' + (bisaMasuk ? ' title="Akses akun siswa ini (impersonate)"' : ' disabled title="' + (a ? 'Akun nonaktif / sedang mode akses akun' : 'Siswa belum punya akun login') + '"') + '>' + ik('masuk') + '</button>' +
        '<button class="bi-ik bi-hapus" data-hapus-siswa="' + esc(r.id) + '" title="Hapus data siswa">' + ik('trash') + '</button>' : '') + '</div>';
  },
  /* cetak / simpan PDF Buku Induk: kop, tabel ringkas, tanda tangan Kepala Sekolah */
  cetak: function (rows, sub) {
    var B = this, s = Cetak.sekolah();
    var isi = '<table class="bi-cetak"><thead><tr><th style="width:7mm">No</th><th>Nama Lengkap</th><th style="width:10mm">L/P</th><th>NIS / NISN</th><th>Tempat, Tgl Lahir</th><th>Orang Tua / Wali</th><th>Cita-cita</th><th>Alamat &amp; No. WA</th></tr></thead><tbody>' +
      rows.map(function (r, i) {
        var w = B.wa(r), u = B.umur(r.tgl_lahir);
        return '<tr><td class="tengah">' + (i + 1) + '</td><td><b>' + esc(r.nama) + '</b><div class="mini">' + esc(B.kelas(r)) + '</div></td><td class="tengah">' + esc(r.jenis_kelamin || 'L') + '</td>' +
          '<td class="mono">' + esc(r.NIS) + '<div class="mini">' + esc(r.NISN || '–') + '</div></td><td>' + esc(B.ttl(r) || '–') + (u ? '<div class="mini">' + u + '</div>' : '') + '</td>' +
          '<td>' + esc(r.nama_ortu || '–') + '</td><td>' + esc(r.cita_cita || '–') + '</td><td>' + esc(r.alamat || '–') + (w ? '<div class="mini">WA ' + (w.ortu ? 'ortu ' : '') + B.wa62(w.no) + '</div>' : '') + '</td></tr>';
      }).join('') + '</tbody></table>';
    Cetak.buka('Buku Induk Data Siswa', Cetak.kop() + Cetak.judul('BUKU INDUK DATA PESERTA DIDIK', '', sub) + isi +
      Cetak.ttd({ baris: [{ blok: [{ jabatan: 'Kepala ' + s.nama, nama: s.kepala_sekolah, nip: s.nip_kepala }], rata: 'kanan' }] }) + Cetak.kaki(),
      { lanskap: true, gaya: '.bi-cetak{font-size:8.6pt}.bi-cetak th{font-size:7.8pt;padding:5px 6px}.bi-cetak td{padding:4px 6px;vertical-align:top}.bi-cetak .mini{font-size:7.4pt;color:#52665e}.bi-cetak .mono{font-family:Consolas,monospace;font-size:8pt}.bi-cetak tr{break-inside:avoid;page-break-inside:avoid}' });
  },
  excel: function (rows, nama) {
    var B = this;
    XLSX.unduh(nama + ' ' + F.hariIni() + '.xlsx', [{ nama: 'Siswa', baris: [['NIS', 'NISN', 'Nama', 'Jenis Kelamin', 'Kelas', 'Program', 'Tempat Lahir', 'Tanggal Lahir', 'Umur', 'Nama Ortu', 'No WA Ortu', 'Email Ortu', 'No WA Siswa', 'Cita-cita', 'Alamat', 'Status', 'Username Akun']].concat(rows.map(function (r) {
      return [r.NIS, r.NISN || '', r.nama, r.jenis_kelamin || '', r._kelas || r.kelas, r._program || '', r.tempat_lahir || '', r.tgl_lahir || '', B.umur(r.tgl_lahir), r.nama_ortu || '', r.no_wa_ortu || '', r.email_ortu || '', r.no_wa || '', r.cita_cita || '', r.alamat || '', r.status || 'aktif', (r._akun || {}).username || ''];
    })) }]);
  }
};

Router.daftar('data-siswa', {
  judul: 'Data Siswa', kerangka: 'tabel',
  sub: function () { return 'Buku induk peserta didik · kartu pelajar ber-QR · impor Excel'; },
  muat: function () { return [['res.list', { r: 'siswa' }], ['res.list', { r: 'kelas' }]]; },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var rows = h[0], kelas = h[1], kelola = Sesi.punya('SA TU'), sa = Sesi.punya('SA'), B = BukuInduk;
      var st = ctx.st.bi = ctx.st.bi || { kelas: '' }, ts = ctx.st.siswa = ctx.st.siswa || {};
      var aktif = rows.filter(B.aktif), arsip = rows.length - aktif.length, hit = {};
      aktif.forEach(function (r) { hit[r.kelas] = (hit[r.kelas] || 0) + 1; });
      var opsiKelas = '<option value="">Semua Kelas (' + aktif.length + ')</option>' + kelas.map(function (k) { return '<option value="' + esc(k.id) + '"' + (st.kelas === k.id ? ' selected' : '') + '>' + esc(k.nama) + ' (' + (hit[k.id] || 0) + ')</option>'; }).join('') +
        (arsip ? '<optgroup label="Arsip"><option value="__arsip"' + (st.kelas === '__arsip' ? ' selected' : '') + '>Mutasi / Lulus (' + arsip + ')</option></optgroup>' : '');
      ctx.el.innerHTML = '<section class="bi-hal"><div class="bi-kepala"><span class="bi-badge">Database Utuh Peserta Didik</span><h2 class="bi-judul">Tabel Buku Induk Data Siswa' + (kelola ? ' (Kelola, Edit &amp; Hapus)' : '') + '</h2></div>' +
        '<div class="bi-alat"><label class="bi-cari">' + ik('search') + '<input type="search" placeholder="Cari nama, NIS, NISN..." value="' + esc(ts.q || '') + '" aria-label="Cari siswa"></label>' +
        '<select class="bi-pilih" aria-label="Filter kelas">' + opsiKelas + '</select>' +
        '<button class="bi-btn pdf" data-aksi="pdf" title="Simpan Buku Induk sebagai PDF">' + ik('pdf') + ' Save PDF</button>' +
        '<button class="bi-btn cetak" data-aksi="cetak" title="' + (kelola ? 'Cetak Buku Induk / kartu pelajar / kartu orang tua' : 'Cetak Buku Induk') + '">' + ik('print') + ' Cetak</button>' +
        (kelola ? '<button class="bi-btn tambah" data-aksi="tambah">' + ik('userPlus') + ' + Siswa</button><button class="bi-btn templat" data-aksi="templat" title="Unduh templat Excel impor">' + ik('excel') + ' Template</button><button class="bi-btn impor" data-aksi="impor" title="Impor data siswa dari Excel">' + ik('file') + ' Impor</button>' : '') +
        '<button class="bi-btn lain" data-aksi="lain" title="Alat lainnya" aria-label="Alat lainnya">' + ik('more') + '</button></div>' +
        '<div id="t-siswa"></div></section>';
      var cfg = { r: 'siswa', satuan: 'Siswa', labelHapus: 'nama', lebarForm: 'lebar', nilaiBaru: { jenis_kelamin: 'L', tahun_masuk: new Date().getFullYear(), kelas: st.kelas && st.kelas !== '__arsip' ? st.kelas : '' },
        bidang: function (r) {
          return [{ k: 'NIS', label: 'NIS', wajib: true, baca: !!r.id, bantu: r.id ? 'NIS tidak dapat diubah' : '' }, { k: 'NISN', label: 'NISN' }, { k: 'nama', label: 'Nama lengkap', wajib: true, penuh: true },
            { k: 'jenis_kelamin', label: 'Jenis kelamin', tipe: 'pilih', kosong: false, opsi: [['L', 'Laki-laki'], ['P', 'Perempuan']] }, { k: 'kelas', label: 'Kelas', tipe: 'pilih', wajib: true, opsi: opsiDari(kelas, 'id', 'nama') },
            { k: 'program', label: 'Program / peminatan', daftar: ['IPA', 'IPS', 'Bahasa', 'Keagamaan'], ph: 'Kosong = ikuti jurusan kelas' }, { k: 'cita_cita', label: 'Cita-cita', daftar: ['Dokter', 'Guru', 'Polisi', 'TNI', 'Perawat', 'Insinyur', 'Pengusaha', 'Ustadz/Ustadzah', 'Programmer', 'Bidan'] },
            { k: 'tempat_lahir', label: 'Tempat lahir' }, { k: 'tgl_lahir', label: 'Tanggal lahir', tipe: 'tanggal' }, { k: 'tahun_masuk', label: 'Tahun masuk', tipe: 'angka' }, { k: 'no_wa', label: 'No. WA siswa', tipe: 'hp', ph: '08xxxxxxxxxx' },
            { k: 'nama_ortu', label: 'Nama orang tua / wali' }, { k: 'no_wa_ortu', label: 'No. WA orang tua', tipe: 'hp', ph: '08xxxxxxxxxx', bantu: 'Dipakai untuk notifikasi presensi, SP & infak' }, { k: 'email_ortu', label: 'Email orang tua', tipe: 'email' },
            { k: 'alamat', label: 'Alamat', tipe: 'area', baris: 2 }, { k: 'keterangan', label: 'Keterangan', penuh: true }];
        },
        berkas: { label: 'Foto siswa (opsional)', terima: 'image/*', kolom: 'foto_id', opsi: { maksPx: 600 } } };
      var t = Tabel.buat($('#t-siswa', ctx.el), {
        kelasK: 'tabel-induk' + (kelola ? ' bi-kelola' : ''), tanpaAlat: true, nomor: true, labelAksi: kelola ? 'Aksi Admin' : '', perHalaman: 20,
        kolom: B.kolom(kelola), data: rows, st: ts, urutAwal: ['nama', 1], cariJuga: ['NISN', 'nama_ortu', '_kelas'],
        saring: function (r) { return st.kelas === '__arsip' ? !B.aktif(r) : B.aktif(r) && (!st.kelas || r.kelas === st.kelas); },
        kosong: 'Belum ada data siswa. Tambahkan lewat tombol + Siswa atau Impor Excel.', ikonKosong: 'graduation',
        aksi: kelola ? function (r) { return B.aksi(r); } : null,
        klik: function (r) { DataSiswa.detail(ctx, r, kelola, kelas); }
      });
      var cari = function (k, v) { return rows.find(function (x) { return String(x[k]) === String(v); }); };
      var tampil = function () { return t.tersaring(); };
      var labelSaring = function () { var k = kelas.find(function (x) { return x.id === st.kelas; }); return st.kelas === '__arsip' ? 'Arsip mutasi / lulus' : k ? 'Kelas ' + k.nama : 'Semua kelas'; };
      var inp = $('.bi-cari input', ctx.el), cariT = debounce(function () { t.cari(inp.value); }, 160);
      inp.addEventListener('input', cariT);
      $('.bi-pilih', ctx.el).addEventListener('change', function (e) { st.kelas = e.target.value; cfg.nilaiBaru.kelas = st.kelas && st.kelas !== '__arsip' ? st.kelas : ''; t.ulang(); });
      ctx.aksi('pdf', function () { var r = tampil(); if (!r.length) return UI.toast('Tidak ada data pada pilihan ini.', 'info'); UI.toast('Pilih tujuan "Simpan sebagai PDF" pada jendela cetak.', 'info'); B.cetak(r, labelSaring() + ' · TA ' + Sesi.setting('TA_AKTIF', '')); });
      ctx.aksi('cetak', function () { if (!kelola) return B.cetak(tampil(), labelSaring() + ' · TA ' + Sesi.setting('TA_AKTIF', '')); DataSiswa.kartu(kelas, null, null, null, { induk: function () { B.cetak(tampil(), labelSaring() + ' · TA ' + Sesi.setting('TA_AKTIF', '')); }, kelas: st.kelas === '__arsip' ? '' : st.kelas }); });
      ctx.aksi('tambah', function () { Sumber.form(ctx, cfg, null); });
      ctx.aksi('impor', function () { DataSiswa.impor(ctx); });
      ctx.aksi('templat', function () { DataSiswa.templat(kelas); });
      ctx.aksi('lain', function () {
        var m = UI.modal({ judul: 'Alat Data Siswa', lebar: 'sempit', isi: '<div class="bi-menu">' +
          '<button data-m="xlsx">' + ik('excel') + '<span><b>Unduh Excel</b><small>' + esc(labelSaring()) + ' · ' + tampil().length + ' siswa</small></span></button>' +
          (sa ? '<button data-m="akun">' + ik('key') + '<span><b>Buat akun massal</b><small>Siswa / orang tua yang belum punya akun</small></span></button>' : '') +
          (kelola ? '<button data-m="kartu">' + ik('idcard') + '<span><b>Cetak kartu</b><small>Kartu pelajar ber-QR atau kartu orang tua</small></span></button>' : '') + '</div>' });
        klikDi(m.el, '[data-m]', function (e, b) {
          m.tutup();
          if (b.dataset.m === 'xlsx') B.excel(tampil(), 'Data Siswa');
          else if (b.dataset.m === 'akun') DataSiswa.akunMassal(ctx, kelas);
          else DataSiswa.kartu(kelas, null, null, null, { kelas: st.kelas === '__arsip' ? '' : st.kelas });
        });
      });
      ctx.on('click', '[data-ubah-siswa]', function (e, b) { Sumber.form(ctx, cfg, cari('id', b.dataset.ubahSiswa)); });
      ctx.on('click', '[data-hapus-siswa]', function (e, b) { Sumber.hapus(ctx, cfg, cari('id', b.dataset.hapusSiswa)); });
      ctx.on('click', '[data-masuk-siswa]', function (e, b) {
        var r = cari('NIS', b.dataset.masukSiswa); if (!r || !r._akun) return;
        UI.konfirmasi('Masuk sebagai <b>' + esc(r.nama) + '</b> (' + esc(r._akun.username) + ') untuk membantu/menguji tampilannya? Semua tindakan tercatat di audit atas nama Anda.', { ok: 'Akses Akun' }).then(function (y) {
          if (y) UI.sibuk(b, T('auth.impersonate', { userId: r._akun.id, role: 'SW' })).then(function (x) { return Sesi.gantiToken(x.token, 'Akses akun: ' + r.nama); }, UI.galat);
        });
      });
      ctx.on('click', '[data-reset-akun]', function (e, b) {
        var r = cari('NIS', b.dataset.resetAkun); if (!r || !r._akun) return;
        UI.konfirmasi('Sandi tersimpan terenkripsi sehingga tidak dapat ditampilkan. Buat sandi baru untuk <b>' + esc(r.nama) + '</b> (' + esc(r._akun.username) + ')? Sesi login aktif akun ini dicabut.', { ok: 'Reset Sandi', bahaya: true }).then(function (y) {
          if (y) UI.sibuk(b, TS('akun.resetSandi', { id: r._akun.id }, ctx)).then(function (s) { Router.muatUlang(); tampilSandi('Sandi baru · ' + r.nama, s.username, s.sandi); }, UI.galat);
        });
      });
      ctx.on('click', '[data-buat-akun]', function (e, b) {
        var r = cari('NIS', b.dataset.buatAkun); if (!r) return;
        UI.sibuk(b, TS('akun.buatMassal', { jenis: 'siswa', NIS: r.NIS }, ctx)).then(function (x) {
          Router.muatUlang();
          var a = (x.akun || [])[0]; if (a) tampilSandi('Akun dibuat · ' + r.nama, a.username, a.sandi); else UI.toast('Username ' + String(r.NIS).toLowerCase() + ' sudah dipakai akun lain.', 'info');
        }, UI.galat);
      });
    });
  }
});

/* =====================================================================
 * KEDISIPLINAN & SURAT PERJANJIAN (SP)
 * ===================================================================== */
var Disiplin = {
  kesiswaan: function () { return Sesi.punya('SA') || Sesi.sub('KESISWAAN') || Sesi.sub('BK'); },
  bolehHapus: function () { return Sesi.punya('SA') || Sesi.sub('KESISWAAN'); },
  bar: function (poin, batas) { var p = Math.min(100, Math.round(poin / (batas || 25) * 100)); return '<div class="progres ' + (p >= 100 ? 'merah' : p >= 60 ? 'emas' : '') + '" style="min-width:90px"><i style="width:' + p + '%"></i></div>'; },
  warnaKat: function (k) { return k === 'Berat' ? 'merah' : k === 'Sedang' ? 'emas' : ''; },
  isi: function (d, staf) {
    var s = d.siswa, batas = d.batas || 25, p = Math.round(d.poin / batas * 100), lv = p >= 100 ? ['Melewati batas', 'merah'] : p >= 60 ? ['Mendekati batas', 'emas'] : ['Aman', 'hijau'];
    var sp = (d.sp || []).map(function (x) {
      var akt = '';
      if (staf && Disiplin.kesiswaan() && ['Usulan', 'Dikembalikan'].indexOf(x.status) >= 0) akt += '<button class="btn kecil emas" data-sp-ajukan="' + x.tingkat + '">' + ik('send', 'k') + ' Ajukan ke Kepsek</button>';
      if (staf && Sesi.punya('SA KS') && x.status === 'Diajukan') akt += '<button class="btn kecil hijau" data-sp-putus="' + esc(x.id) + '">' + ik('checkCircle', 'k') + ' Putuskan</button>';
      if (x.status === 'Terbit' || (staf && Disiplin.kesiswaan())) akt += '<button class="btn kecil" data-sp-cetak="' + esc(x.id) + '">' + ik('print', 'k') + (x.status === 'Terbit' ? ' Cetak SP' : ' Draf') + '</button>';
      return '<div class="item-daftar"><span class="ik-kotak ' + (x.tingkat >= 3 ? 'merah' : 'emas') + '"><b>SP' + esc(x.tingkat) + '</b></span><div class="isi-lebar"><b>Surat Perjanjian ' + esc(x.tingkat) + '</b> ' + lencana(x.status) +
        '<div class="mini redup">' + (x.nomor ? 'No. ' + esc(x.nomor) + ' · ' : '') + F.tgl(x.tgl_setuju || x.tanggal) + ' · ' + esc(x.total_poin) + ' poin · diusulkan ' + esc(x.pengusul || '-') + (x.penyetuju ? ' · disetujui ' + esc(x.penyetuju) : '') + '</div>' +
        '<div class="mini">' + esc(x.alasan || '') + '</div>' + (x.catatan ? '<div class="mini" style="color:var(--emas-teks)">' + ik('chat', 'k') + ' ' + esc(x.catatan) + '</div>' : '') + '</div><div class="baris">' + akt + '</div></div>';
    }).join('');
    var riw = (d.riwayat || []).map(function (x) {
      return '<div class="item-daftar"><span class="ik-kotak ' + Disiplin.warnaKat(x.kategori) + '">' + ik('alert') + '</span><div class="isi-lebar"><b>' + esc(x.nama) + '</b> <span class="lencana ' + Disiplin.warnaKat(x.kategori) + '">' + esc(x.kategori || '-') + '</span>' +
        '<div class="mini redup">' + F.hari(x.tanggal) + ', ' + F.tgl(x.tanggal) + ' · dicatat ' + esc(x.pencatat || '-') + '</div>' + (x.catatan ? '<div class="mini">' + esc(x.catatan) + '</div>' : '') + '</div>' +
        '<div class="baris nowrap"><b style="color:var(--merah)">+' + esc(x.poin) + '</b>' + (x.bukti_id ? '<button class="tbl-ikon" title="Bukti" data-bukti="' + esc(x.bukti_id) + '">' + ik('image') + '</button>' : '') + (staf && Disiplin.bolehHapus() ? '<button class="tbl-ikon" title="Hapus" style="color:var(--merah)" data-plg-hapus="' + esc(x.id) + '">' + ik('trash') + '</button>' : '') + '</div></div>';
    }).join('');
    return '<div class="kartu" style="margin-bottom:16px"><div class="baris antara" style="gap:16px"><div class="sel-orang">' + avatar(s.nama, s.foto, 'sedang') + '<div><b style="font-size:17px">' + esc(s.nama) + '</b><small>NIS ' + esc(s.NIS) + ' · ' + esc(s.kelas) + (s.ortu ? ' · Wali: ' + esc(s.ortu) : '') + '</small></div></div>' +
      '<div style="min-width:220px;flex:1;max-width:340px"><div class="baris antara"><span class="mini redup">Akumulasi poin</span><span class="lencana ' + lv[1] + '">' + lv[0] + '</span></div><div style="font:700 28px/1.2 var(--f-judul)">' + esc(d.poin) + ' <span class="kecil redup">/ ' + batas + ' poin</span></div>' + Disiplin.bar(d.poin, batas) + '</div></div>' +
      (staf ? '<div class="baris" style="margin-top:14px">' + (Sesi.punya('SA GR') ? '<button class="btn emas kecil" data-catat-ini>' + ik('plus', 'k') + ' Catat Pelanggaran</button>' : '') + (Disiplin.kesiswaan() ? '<button class="btn kecil" data-sp-ajukan="">' + ik('send', 'k') + ' Ajukan SP</button>' : '') + '</div>' : '') + '</div>' +
      kartu('Surat Perjanjian (SP)', sp || kosong('Belum ada Surat Perjanjian.', 'shieldCheck'), { ikon: 'file' }) +
      '<div style="margin-top:16px">' + kartu('Riwayat Pelanggaran (' + (d.riwayat || []).length + ')', riw || kosong('Tidak ada catatan pelanggaran. Alhamdulillah!', 'checkCircle'), { ikon: 'clock' }) + '</div>';
  },
  /* pasang aksi pada isi detail; on(sel, fn) = pemasang event (halaman/modal) */
  pasang: function (on, d, ctx, selesai) {
    var nis = d.siswa.NIS, ekstra = [['disiplin.detail', { NIS: nis }]];
    var lanjut = function (pesan) { return function () { UI.toast(pesan, 'sukses'); selesai(); }; };
    on('[data-bukti]', function (e, b) { Berkas.lihat(b.dataset.bukti, 'Bukti pelanggaran'); });
    on('[data-sp-cetak]', function (e, b) { Disiplin.cetak(b.dataset.spCetak); });
    on('[data-catat-ini]', function () { Disiplin.formCatat(ctx, [nis], ekstra, selesai); });
    on('[data-plg-hapus]', function (e, b) {
      UI.konfirmasi('Hapus catatan pelanggaran ini? Poin siswa dihitung ulang dan tindakan tercatat di audit.', { judul: 'Hapus Pelanggaran', bahaya: true, ok: 'Hapus', input: { label: 'Alasan penghapusan', wajib: true } }).then(function (v) {
        if (v) TSplus('disiplin.hapus', { id: b.dataset.plgHapus, alasan: v }, ctx, ekstra).then(lanjut('Catatan dihapus.'), UI.galat);
      });
    });
    on('[data-sp-ajukan]', function (e, b) {
      var lvl = +b.dataset.spAjukan || Math.max(1, Math.min(3, d.poin >= (d.batas || 25) * 3 ? 3 : d.poin >= (d.batas || 25) * 2 ? 2 : 1));
      UI.formModal({ judul: 'Ajukan Surat Perjanjian · ' + d.siswa.nama, tombol: 'Ajukan', sukses: false, nilai: { tingkat: String(lvl) },
        atas: '<div class="info" style="margin-bottom:12px">' + ik('info') + '<span>SP diajukan ke Kepala Sekolah untuk disetujui. Setelah terbit, orang tua menerima notifikasi WA berisi tautan verifikasi.</span></div>',
        bidang: [{ k: 'tingkat', label: 'Tingkat', tipe: 'pilih', kosong: false, opsi: [['1', 'SP 1'], ['2', 'SP 2'], ['3', 'SP 3']] }, { k: 'alasan', label: 'Alasan / pertimbangan', tipe: 'area', baris: 3, ph: 'Akumulasi poin ' + d.poin + '. …' }],
        simpan: function (f) { return TSplus('sp.ajukan', { NIS: nis, tingkat: +f.tingkat, alasan: f.alasan }, ctx, ekstra); },
        setelah: function (h) { UI.toast(h.pesan, 'sukses'); selesai(); } });
    });
    on('[data-sp-putus]', function (e, b) {
      var sp = d.sp.find(function (x) { return x.id === b.dataset.spPutus; });
      UI.formModal({ judul: 'Keputusan SP ' + sp.tingkat + ' · ' + d.siswa.nama, tombol: 'Simpan Keputusan', sukses: false, nilai: { keputusan: 'Terbit' },
        atas: '<table class="t" style="margin-bottom:12px"><tr><td class="redup">Total poin</td><td><b>' + esc(sp.total_poin) + '</b></td></tr><tr><td class="redup">Alasan</td><td>' + esc(sp.alasan) + '</td></tr><tr><td class="redup">Diusulkan</td><td>' + esc(sp.pengusul) + ' · ' + F.tgl(sp.tanggal) + '</td></tr></table>',
        bidang: [{ k: 'keputusan', label: 'Keputusan', tipe: 'pilih', kosong: false, opsi: [['Terbit', 'Setujui & terbitkan SP (nomor + QR verifikasi)'], ['Dikembalikan', 'Kembalikan ke Kesiswaan']] }, { k: 'catatan', label: 'Catatan', tipe: 'area', baris: 2, bantu: 'Wajib diisi bila dikembalikan' }],
        simpan: function (f) { return TSplus('sp.putuskan', { id: sp.id, keputusan: f.keputusan, catatan: f.catatan }, ctx, ekstra); },
        setelah: function (h) { UI.toast(h.status === 'Terbit' ? 'SP terbit: ' + h.nomor + '. Notifikasi orang tua masuk antrean.' : 'SP dikembalikan.', 'sukses'); selesai(); } });
    });
  },
  detail: function (nis, ctx) {
    Q('disiplin.detail', { NIS: nis }).then(function (d) {
      var m = UI.modal({ judul: 'Kedisiplinan · ' + d.siswa.nama, lebar: 'lebar', isi: Disiplin.isi(d, true) });
      Disiplin.pasang(function (sel, fn) { klikDi(m.el, sel, fn); }, d, ctx, function () { m.tutup(); Router.muatUlang(); Disiplin.detail(nis, ctx); });
    }, UI.galat);
  },
  formCatat: function (ctx, nisAwal, ekstra, selesai) {
    Promise.all([Q('res.list', { r: 'siswa' }), Q('res.list', { r: 'jenis-pelanggaran' })]).then(function (h) {
      var siswa = h[0].filter(function (s) { return !s.status || s.status === 'aktif'; }), jenis = h[1].filter(function (j) { return !/^(tidak|n|no)$/i.test(j.aktif); }), pilih = {}, kelasL = {};
      (nisAwal || []).forEach(function (n) { pilih[n] = 1; });
      siswa.forEach(function (s) { kelasL[s._kelas || s.kelas] = 1; });
      var urutKat = { Ringan: 1, Sedang: 2, Berat: 3 };
      jenis.sort(function (a, b) { return (urutKat[a.kategori] || 9) - (urutKat[b.kategori] || 9) || CC_urutNama(a, b); });
      var html = '<label class="lbl-bidang">Siswa <span class="wajib">*</span> <span class="mini redup">(boleh lebih dari satu, mis. pelanggaran bersama)</span></label>' +
        '<div class="baris" style="margin:6px 0"><select id="cs-kelas" class="masukan" style="max-width:150px"><option value="">Semua kelas</option>' + Object.keys(kelasL).sort().map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('') + '</select><input id="cs-cari" class="masukan" placeholder="Cari nama / NIS…" style="flex:1;min-width:140px"></div>' +
        '<div id="cs-dipilih" class="baris" style="margin-bottom:6px;min-height:8px"></div><div id="cs-daftar" style="max-height:210px;overflow:auto;border:1px solid var(--garis);border-radius:10px;padding:2px 12px"></div>';
      UI.formModal({ judul: 'Catat Pelanggaran', tombol: 'Simpan & Hitung Poin', sukses: false, lebar: 'lebar', nilai: { tanggal: F.hariIni() },
        bidang: [{ k: '_siswa', tipe: 'html', html: html },
          { k: 'id_jenis', label: 'Jenis pelanggaran', tipe: 'pilih', wajib: true, penuh: true, opsi: jenis.map(function (j) { return [j.id, '[' + j.kategori + '] ' + j.nama + ' (+' + j.poin + ' poin)']; }) },
          { k: 'tanggal', label: 'Tanggal kejadian', tipe: 'tanggal', wajib: true }, { k: 'catatan', label: 'Kronologi singkat', tipe: 'area', baris: 2 },
          { k: '_berkas', label: 'Foto bukti (opsional)', tipe: 'berkas', terima: 'image/*,application/pdf', ph: 'Foto/PDF bukti, maks. 8 MB' }],
        saatBuka: function (m) {
          var daftar = $('#cs-daftar', m.el), dipilih = $('#cs-dipilih', m.el), fK = $('#cs-kelas', m.el), fC = $('#cs-cari', m.el);
          var gambar = function () {
            var k = fK.value, c = fC.value.trim().toLowerCase(), cocok = siswa.filter(function (s) { return (!k || (s._kelas || s.kelas) === k) && (!c || (s.nama + ' ' + s.NIS).toLowerCase().indexOf(c) >= 0); });
            daftar.innerHTML = cocok.slice(0, 80).map(function (s) { return '<label class="centang" style="display:flex;padding:7px 0;border-bottom:1px solid var(--garis)"><input type="checkbox" data-pilih-nis="' + esc(s.NIS) + '"' + (pilih[s.NIS] ? ' checked' : '') + '> <span><b>' + esc(s.nama) + '</b> <span class="mini redup">' + esc((s._kelas || s.kelas) + ' · ' + s.NIS) + '</span></span></label>'; }).join('') + (cocok.length > 80 ? '<div class="mini redup" style="padding:6px 0">… persempit dengan filter kelas/cari</div>' : '') + (cocok.length ? '' : '<div class="mini redup" style="padding:8px 0">Tidak ada siswa cocok.</div>');
            var ps = Object.keys(pilih).filter(function (n) { return pilih[n]; });
            dipilih.innerHTML = ps.map(function (n) { var s = siswa.find(function (x) { return x.NIS === n; }) || { nama: n }; return '<span class="chip on" data-lepas="' + esc(n) + '">' + esc(s.nama) + ' ' + ik('x', 'k') + '</span>'; }).join('');
          };
          daftar.addEventListener('change', function (e) { var c = e.target.closest('[data-pilih-nis]'); if (c) { pilih[c.dataset.pilihNis] = c.checked ? 1 : 0; gambar(); } });
          dipilih.addEventListener('click', function (e) { var c = e.target.closest('[data-lepas]'); if (c) { pilih[c.dataset.lepas] = 0; gambar(); } });
          fK.onchange = gambar; fC.oninput = debounce(gambar, 150); gambar();
        },
        simpan: function (f) {
          var nis = Object.keys(pilih).filter(function (n) { return pilih[n]; });
          if (!nis.length) throw new ApiError('VALIDATION', 'Pilih minimal satu siswa.');
          f.NIS = nis;
          return ekstra ? TSplus('disiplin.catat', f, ctx, ekstra) : TS('disiplin.catat', f, ctx);
        },
        setelah: function (h) {
          UI.toast(h.pesan, 'sukses');
          var lewat = (h.hasil || []).filter(function (x) { return x.total >= +Sesi.setting('POIN_SP1', 25); });
          if (lewat.length) UI.toast(lewat.map(function (x) { return x.nama + ' (' + x.total + ' poin)'; }).join(', ') + ' mencapai ambang SP — usulan SP dibuat otomatis.', 'info');
          if (selesai) selesai(); else Router.muatUlang();
        } });
    }, UI.galat);
  },
  jenisModal: function (jenis) {
    var g = {}; jenis.forEach(function (j) { (g[j.kategori] = g[j.kategori] || []).push(j); });
    UI.modal({ judul: 'Daftar Poin Pelanggaran', lebar: 'lebar', isi: '<div class="info" style="margin-bottom:12px">' + ik('info') + '<span>Ambang SP: SP1 ' + esc(Sesi.setting('POIN_SP1', 25)) + ' · SP2 ' + esc(Sesi.setting('POIN_SP2', 50)) + ' · SP3 ' + esc(Sesi.setting('POIN_SP3', 75)) + ' poin. Daftar dikelola Super Admin di Konfigurasi Sistem.</span></div>' +
      ['Ringan', 'Sedang', 'Berat'].concat(Object.keys(g).filter(function (k) { return ['Ringan', 'Sedang', 'Berat'].indexOf(k) < 0; })).filter(function (k) { return g[k]; }).map(function (k) {
        return '<h4 style="margin:12px 0 6px">' + lencana(k, Disiplin.warnaKat(k)) + '</h4>' + g[k].map(function (j) { return '<div class="baris antara" style="padding:6px 0;border-bottom:1px solid var(--garis)"><span>' + esc(j.nama) + '</span><b>' + esc(j.poin) + ' poin</b></div>'; }).join('');
      }).join('') });
  },
  cetak: function (id) {
    Q('sp.cetak', { id: id }).then(function (c) {
      var sp = c.sp, s = c.siswa, p = c.profil || {}, url = c.verifikasi ? appUrl() + '#/verifikasi?sp=' + c.verifikasi : '';
      var lbl = ['', 'PERTAMA (SP-1)', 'KEDUA (SP-2)', 'KETIGA (SP-3)'][+sp.tingkat] || '';
      var info = function (k, v) { return '<div>' + k + '</div><div>:</div><div>' + v + '</div>'; }, kosong = '';
      var sk = Cetak.sekolah(p);
      var html = Cetak.kop(p) + Cetak.judul('SURAT PERJANJIAN ' + lbl, sp.nomor || '— (draf, belum terbit)') +
        '<p>Yang bertanda tangan di bawah ini:</p>' +
        '<div class="dok-isian">' + info('Nama siswa', '<b>' + esc(s.nama) + '</b>') + info('NIS', esc(s.NIS)) + info('Kelas', esc(s.kelas)) + info('Orang tua / wali', esc(s.ortu || '-')) + info('Alamat', esc(s.alamat || '-')) + '</div>' +
        '<p style="text-align:justify">Berdasarkan catatan kedisiplinan, saya telah mengumpulkan <b>' + esc(sp.total_poin) + ' poin</b> pelanggaran tata tertib sekolah. ' + esc(sp.alasan || '') + ' dengan rincian:</p>' +
        '<table><thead><tr><th style="width:28px">No</th><th style="width:110px">Tanggal</th><th>Pelanggaran</th><th style="width:56px" class="kanan">Poin</th></tr></thead><tbody>' + (c.pelanggaran || []).map(function (x, i) { return '<tr><td class="tengah">' + (i + 1) + '</td><td>' + esc(F.tgl(x.tanggal)) + '</td><td>' + esc(x.nama || '-') + '</td><td class="kanan">' + esc(x.poin) + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<p style="text-align:justify">Dengan ini saya <b>berjanji</b> tidak akan mengulangi pelanggaran tersebut dan akan menaati tata tertib ' + esc(sk.nama) + '. Apabila saya melanggar perjanjian ini, saya bersedia menerima pembinaan dan sanksi sesuai ketentuan yang berlaku' + (+sp.tingkat >= 3 ? ', termasuk dikembalikan kepada orang tua/wali' : '') + '.</p>' +
        '<p style="text-align:justify">Orang tua/wali turut menyetujui dan berkomitmen membina putra/putrinya bersama sekolah. Surat perjanjian ini dibuat dengan sadar tanpa paksaan dari pihak mana pun.</p>' +
        (sp.catatan ? '<p><i>Catatan Kepala Sekolah: ' + esc(sp.catatan) + '</i></p>' : '') +
        Cetak.ttd({ tanggal: sp.tgl_setuju || sp.tanggal, tempat: sk.kota, baris: [
          [{ atas: 'Mengetahui,', jabatan: 'Orang Tua / Wali', nama: s.ortu || kosong }, { jabatan: 'Siswa yang berjanji,', nama: s.nama, nip: 'NIS ' + s.NIS, nipLabel: '', cap: '<span class="mini" style="border:1px dashed #9ca3af;padding:2px 6px;border-radius:4px">materai bila perlu</span>' }],
          [{ jabatan: 'Wali Kelas', nama: c.wali || kosong, nip: c.wali_nip }, { atas: 'Mengetahui,', jabatan: 'Kepala ' + sk.nama, nama: sp.penyetuju || sk.kepala_sekolah || kosong, nip: sk.nip_kepala }]
        ] }) +
        (url ? Cetak.verif(url, '<b>Surat elektronik SIMONIKA Terpadu</b><br>Diterbitkan setelah disetujui Kepala Sekolah. Pindai QR untuk memeriksa keaslian surat.<br><span style="font-family:monospace;font-size:8pt;word-break:break-all">' + esc(url) + '</span>') : '<p class="mini" style="margin-top:20px;color:#c5221f"><b>DRAF</b> — belum disetujui Kepala Sekolah, tidak berlaku sebagai surat resmi.</p>');
      Cetak.buka('SP ' + sp.tingkat + ' - ' + s.nama, html);
    }, UI.galat);
  }
};
function CC_urutNama(a, b) { return String(a.nama) < String(b.nama) ? -1 : 1; }

Router.daftar('disiplin', {
  judul: 'Kedisiplinan & SP', kerangka: 'tabel',
  sub: function () { return 'Poin pelanggaran · Surat Perjanjian (SP) 1–3 berjenjang · notifikasi orang tua'; },
  muat: function (q) {
    var r = Sesi.me ? Sesi.me.role : '';
    if (r === 'SW' || r === 'OT') { var n = nisSaya(q); return n ? [['disiplin.detail', { NIS: n }]] : []; }
    return [['disiplin.list', q.status ? { status: q.status } : {}], ['res.list', { r: 'jenis-pelanggaran' }]];
  },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      if (Sesi.punya('SW OT')) {
        if (!h[0]) { ctx.el.innerHTML = kosong('Akun belum terhubung dengan data siswa.', 'users'); return; }
        ctx.el.innerHTML = chipAnak(ctx) + '<div class="info" style="margin-bottom:16px">' + ik('heart') + '<span>Catatan ini untuk pembinaan, bukan hukuman. Batas poin ' + esc(h[0].batas || 25) + '; Surat Perjanjian terbit bila poin mencapai ambang dan disetujui Kepala Sekolah.</span></div>' + Disiplin.isi(h[0], false);
        Disiplin.pasang(function (sel, fn) { ctx.on('click', sel, fn); }, h[0], ctx, Router.muatUlang);
        return;
      }
      var d = h[0], jenis = h[1], st = d.stat, status = ctx.q.status || '';
      var antre = d.rows.filter(function (r) { return (r.sp_status === 'Usulan' && Disiplin.kesiswaan()) || (r.sp_status === 'Diajukan' && Sesi.punya('SA KS')); });
      ctx.el.innerHTML = '<div class="grid g4" style="margin-bottom:18px">' + kpi({ t: 'Pelanggaran Bulan Ini', n: st.bulanIni, ikon: 'alert' }) + kpi({ t: 'Mendekati Batas', n: st.mendekati, k: '≥ 60% dari ' + d.batas + ' poin', ikon: 'target', warna: 'emas' }) +
        kpi({ t: 'Menunggu Persetujuan', n: st.menunggu, k: st.usulan + ' usulan otomatis', ikon: 'clock', warna: 'biru' }) + kpi({ t: 'SP Terbit (tahun ini)', n: st.terbit, ikon: 'file', warna: 'merah' }) + '</div>' +
        (antre.length ? kartu(Sesi.punya('SA KS') ? 'Antrean Keputusan SP' : 'Usulan SP Otomatis', antre.map(function (r) {
          return '<div class="item-daftar">' + avatar(r.nama, r.foto) + '<div class="isi-lebar"><b>' + esc(r.nama) + '</b> <span class="lencana merah">' + esc(r.sp) + '</span> ' + lencana(r.sp_status) + '<div class="mini redup">' + esc(r.kelas) + ' · ' + r.poin + ' poin</div></div><button class="btn kecil ' + (r.sp_status === 'Diajukan' ? 'hijau' : 'emas') + '" data-nis="' + esc(r.NIS) + '">' + (r.sp_status === 'Diajukan' ? 'Putuskan' : 'Tinjau & ajukan') + '</button></div>';
        }).join(''), { ikon: 'send', kelas: 'mb' }) : '') +
        '<div class="baris" style="margin:4px 0 12px">' + [['', 'Tercatat'], ['dekat', 'Mendekati batas'], ['sp', 'Memiliki SP']].map(function (x) { return '<button class="chip' + (status === x[0] ? ' on' : '') + '" data-aksi="status" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div><div id="t-dis"></div>';
      Tabel.buat($('#t-dis', ctx.el), {
        judul: 'Poin Kedisiplinan Siswa', ikon: 'alert', data: d.rows, kunci: 'NIS', st: ctx.st.dis = ctx.st.dis || {}, cari: 'Cari nama / NIS…', cariJuga: ['NIS'],
        ekspor: { nama: 'Poin Kedisiplinan', sub: 'Batas ' + d.batas + ' poin' }, urutAwal: ['poin', -1],
        kolom: [{ k: 'nama', label: 'Siswa', fmt: function (v, r) { return selSiswa(v, r); } }, { k: 'kelas', label: 'Kelas' },
          { k: 'poin', label: 'Poin', angka: true, fmt: function (v) { return '<div style="min-width:120px"><b>' + v + '</b> <span class="mini redup">/ ' + d.batas + '</span>' + Disiplin.bar(v, d.batas) + '</div>'; } },
          { k: 'sp', label: 'SP', fmt: function (v, r) { return v ? '<span class="lencana merah">' + esc(v) + '</span> ' + lencana(r.sp_status) : '<span class="redup">–</span>'; } }],
        filter: [{ k: 'kelas', label: 'Kelas' }, { k: 'sp_status', label: 'Status SP' }],
        alat: '<button class="btn kecil hantu" data-aksi="jenis">' + ik('list', 'k') + ' Daftar Poin</button>' + (Sesi.punya('SA GR') ? '<button class="btn emas kecil" data-aksi="catat">' + ik('plus', 'k') + ' Catat Pelanggaran</button>' : ''),
        aksi: Sesi.punya('SA GR') ? function (r) { return '<button class="tbl-ikon" title="Catat pelanggaran" data-catat="' + esc(r.NIS) + '">' + ik('plus') + '</button>'; } : null,
        klik: function (r) { Disiplin.detail(r.NIS, ctx); },
        kosong: status ? 'Tidak ada siswa pada kategori ini.' : 'Belum ada catatan pelanggaran. Alhamdulillah!', ikonKosong: 'checkCircle'
      });
      ctx.aksi('status', function (x) { Router.ke('disiplin', x.v ? { status: x.v } : {}); });
      ctx.aksi('catat', function () { Disiplin.formCatat(ctx, []); });
      ctx.aksi('jenis', function () { Disiplin.jenisModal(jenis); });
      ctx.on('click', '[data-catat]', function (e, b) { e.stopPropagation(); Disiplin.formCatat(ctx, [b.dataset.catat]); });
      ctx.on('click', '[data-nis]', function (e, b) { Disiplin.detail(b.dataset.nis, ctx); });
      if (ctx.q.NIS) Disiplin.detail(ctx.q.NIS, ctx);
    });
  }
});

/* =====================================================================
 * ANTI-BULLYING (pelapor anonim tidak pernah disimpan)
 * ===================================================================== */
var Bully = {
  STATUS: ['Investigasi', 'Diproses', 'Ditangani', 'Selesai'],
  warna: function (s) { return s === 'Baru' ? 'merah' : s === 'Selesai' ? 'hijau' : s === 'Menunggu Persetujuan KS' ? 'ungu' : 'emas'; },
  lapor: function (ctx) {
    UI.formModal({ judul: 'Laporkan Perundungan', tombol: 'Kirim Laporan', sukses: false, lebar: 'lebar', nilai: { anonim: 'Y', waktu_kejadian: F.hariIni() },
      atas: '<div class="info" style="margin-bottom:12px;border-color:var(--hijau)">' + ik('shield') + '<span><b>Kamu aman.</b> Bila "Kirim secara anonim" dicentang, identitasmu <b>tidak disimpan sama sekali</b> — bahkan admin tidak dapat melihatnya. Simpan kode tiket untuk memantau laporan.</span></div>',
      bidang: [{ k: 'kategori', label: 'Jenis perundungan', tipe: 'pilih', wajib: true, opsi: KATEGORI_BULLY }, { k: 'lokasi_kejadian', label: 'Lokasi kejadian', wajib: true, daftar: ['Kelas', 'Kantin', 'Toilet', 'Lapangan', 'Masjid/Mushola', 'Gerbang sekolah', 'Grup WhatsApp', 'Media sosial', 'Luar sekolah'] },
        { k: 'waktu_kejadian', label: 'Tanggal kejadian', tipe: 'tanggal' }, { k: 'terlapor', label: 'Terlapor (opsional)', ph: 'Nama/kelas bila tahu' },
        { k: 'kronologi', label: 'Ceritakan kejadiannya', tipe: 'area', baris: 5, wajib: true, ph: 'Apa yang terjadi, siapa saja yang terlibat, sudah berapa kali…', bantu: 'Minimal 20 karakter' },
        { k: '_berkas', label: 'Bukti (opsional)', tipe: 'berkas', terima: 'image/*,application/pdf', ph: 'Tangkapan layar/foto, maks. 8 MB' },
        { k: 'anonim', label: 'Privasi', tipe: 'centang', teks: 'Kirim secara anonim (disarankan)', penuh: true }],
      simpan: function (d) { d.anonim = d.anonim === 'Y'; return TS('bully.lapor', d, ctx); },
      setelah: function (h) {
        Router.muatUlang();
        var m = UI.modal({ judul: 'Laporan Terkirim', lebar: 'sempit', isi: '<div class="tengah"><div style="color:var(--hijau-naik);transform:scale(2.2);margin:14px 0 20px">' + ik('checkCircle') + '</div><p>Terima kasih sudah berani melapor. Tim BK akan menindaklanjuti maksimal 3 hari kerja.</p><div class="mini redup">Kode tiket kamu</div><div class="mono" style="font-size:26px;font-weight:700;letter-spacing:.08em;margin:6px 0 12px">' + esc(h.kode_tiket) + '</div><p class="mini redup">Catat/simpan kode ini. Kode tidak dapat ditampilkan ulang untuk laporan anonim.</p></div>',
          kaki: '<button class="btn" id="tk-salin">' + ik('clipboard') + ' Salin Kode</button><button class="btn emas" data-tutup>Selesai</button>' });
        $('#tk-salin', m.el).onclick = function () { salinTeks(h.kode_tiket); };
      } });
  },
  cek: function (kode) {
    kode = String(kode || '').trim().toUpperCase(); if (!kode) return;
    API.panggil('bully.cek', { kode: kode }).then(function (r) {
      var langkah = ['Baru', 'Investigasi', 'Ditangani', 'Selesai'], i = Math.max(0, langkah.indexOf(r.status === 'Diproses' ? 'Investigasi' : r.status === 'Menunggu Persetujuan KS' ? 'Ditangani' : r.status));
      UI.modal({ judul: 'Status Tiket ' + r.kode_tiket, isi: '<table class="t" style="margin-bottom:14px"><tr><td class="redup">Kategori</td><td>' + esc(r.kategori) + '</td></tr><tr><td class="redup">Dilaporkan</td><td>' + F.tgl(r.tanggal, true) + '</td></tr><tr><td class="redup">Status</td><td>' + lencana(r.status, Bully.warna(r.status)) + '</td></tr><tr><td class="redup">Tindak lanjut</td><td>' + r.tindakLanjut + ' kali · diperbarui ' + F.relatif(r.diperbarui) + '</td></tr></table>' +
        '<div class="garis-waktu">' + langkah.map(function (l, j) { return '<div style="opacity:' + (j <= i ? 1 : .4) + '"><b>' + (j <= i ? '✓ ' : '') + esc(l) + '</b></div>'; }).join('') + '</div>' });
    }, UI.galat);
  },
  detail: function (kode, ctx) {
    Q('bully.detail', { kode: kode }).then(function (d) {
      var l = d.laporan, ekstra = [['bully.detail', { kode: kode }]], selesai = function (pesan) { return function () { m.tutup(); UI.toast(pesan, 'sukses'); Router.muatUlang(); Bully.detail(kode, ctx); }; };
      var info = [['Kategori', l.kategori], ['Tanggal lapor', F.tgl(l.tanggal, true)], ['Kejadian', (l.waktu_kejadian ? F.tgl(l.waktu_kejadian, true) : '-') + ' · ' + (l.lokasi_kejadian || '-')], ['Terlapor', l.terlapor || '-'], ['Pelapor', l.pelapor], ['Tingkat', l.tingkat || 'belum dinilai'], ['Penanggung jawab', l.penanggung_jawab || '-']];
      var m = UI.modal({ judul: 'Laporan ' + l.kode_tiket, lebar: 'lebar',
        isi: '<div class="baris antara" style="margin-bottom:12px">' + lencana(l.status, Bully.warna(l.status)) + (l.anonim === 'Y' ? '<span class="lencana">' + ik('lock', 'k') + ' Anonim — identitas tidak disimpan</span>' : '') + '</div>' +
          '<div class="grid g2 tumpuk"><table class="t">' + info.map(function (x) { return '<tr><td class="redup" style="width:38%">' + x[0] + '</td><td>' + esc(x[1]) + '</td></tr>'; }).join('') + '</table>' +
          '<div><div class="mini redup" style="margin-bottom:4px">Kronologi</div><div style="white-space:pre-wrap;background:var(--latar-2,#f6f8f7);padding:12px;border-radius:10px">' + esc(l.kronologi) + '</div>' + (l.bukti_id ? '<button class="btn kecil" style="margin-top:10px" id="bl-bukti">' + ik('image', 'k') + ' Lihat bukti</button>' : '') + '</div></div>' +
          '<h4 style="margin:18px 0 8px">Tindak Lanjut</h4>' + (d.tindak.length ? '<div class="garis-waktu">' + d.tindak.map(function (t) { return '<div><b>' + esc(t.tindakan) + '</b>' + (t.hasil ? '<div class="kecil">Hasil: ' + esc(t.hasil) + '</div>' : '') + '<div class="mini redup">' + esc(t.penanggung_jawab) + ' · ' + F.tglJam(t.tanggal) + '</div></div>'; }).join('') + '</div>' : kosong('Belum ada tindak lanjut.', 'clock')) +
          (d.persetujuan.length ? '<h4 style="margin:18px 0 8px">Persetujuan Kepala Sekolah</h4>' + d.persetujuan.map(function (p) { return '<div class="item-daftar">' + lencana(p.keputusan) + '<div class="isi-lebar">' + esc(p.catatan || '-') + '<div class="mini redup">' + F.tglJam(p.tanggal) + '</div></div></div>'; }).join('') : ''),
        kaki: (l.anonim !== 'Y' ? '<button class="btn hantu" id="bl-ungkap">' + ik('eye') + ' Buka identitas pelapor</button>' : '') + (l.status === 'Menunggu Persetujuan KS' && Sesi.punya('SA KS') ? '<button class="btn hijau" id="bl-setuju">' + ik('checkCircle') + ' Persetujuan</button>' : '') + (l.status !== 'Selesai' ? '<button class="btn emas" id="bl-tindak">' + ik('edit') + ' Tindak Lanjut</button>' : '<button class="btn" data-tutup>Tutup</button>') });
      if (l.bukti_id) $('#bl-bukti', m.el).onclick = function () { Berkas.lihat(l.bukti_id, 'Bukti laporan'); };
      var bt = $('#bl-tindak', m.el); if (bt) bt.onclick = function () {
        UI.formModal({ judul: 'Tindak Lanjut ' + l.kode_tiket, tombol: 'Simpan', sukses: false, nilai: { tingkat: l.tingkat || 'Sedang', status: l.status === 'Baru' ? 'Investigasi' : l.status === 'Menunggu Persetujuan KS' ? 'Ditangani' : l.status },
          atas: '<div class="info" style="margin-bottom:12px">' + ik('info') + '<span>Kasus <b>Berat</b> yang ditandai Selesai oleh BK/Kesiswaan menunggu persetujuan Kepala Sekolah. Semua akses tercatat di audit.</span></div>',
          bidang: [{ k: 'tingkat', label: 'Tingkat', tipe: 'pilih', kosong: false, opsi: ['Ringan', 'Sedang', 'Berat'] }, { k: 'status', label: 'Status', tipe: 'pilih', kosong: false, opsi: Bully.STATUS }, { k: 'tindakan', label: 'Tindakan yang dilakukan', tipe: 'area', baris: 3, wajib: true }, { k: 'hasil', label: 'Hasil / perkembangan', tipe: 'area', baris: 2 }],
          simpan: function (f) { return TSplus('bully.tindak', Object.assign({ kode: l.kode_tiket }, f), ctx, ekstra); },
          setelah: function (h) { selesai(h.status === 'Menunggu Persetujuan KS' ? 'Tersimpan — menunggu persetujuan Kepala Sekolah.' : 'Tindak lanjut tersimpan.')(); } });
      };
      var bs = $('#bl-setuju', m.el); if (bs) bs.onclick = function () {
        UI.formModal({ judul: 'Persetujuan Penyelesaian ' + l.kode_tiket, tombol: 'Simpan', sukses: false, nilai: { keputusan: 'Disetujui' },
          bidang: [{ k: 'keputusan', label: 'Keputusan', tipe: 'pilih', kosong: false, opsi: [['Disetujui', 'Setujui — kasus selesai'], ['Ditolak', 'Tolak — lanjutkan investigasi']] }, { k: 'catatan', label: 'Catatan', tipe: 'area', baris: 2 }],
          simpan: function (f) { return TSplus('bully.setujui', Object.assign({ kode: l.kode_tiket }, f), ctx, ekstra); },
          setelah: function () { selesai('Keputusan tersimpan.')(); } });
      };
      var bu = $('#bl-ungkap', m.el); if (bu) bu.onclick = function () {
        UI.konfirmasi('Identitas pelapor dibuka hanya untuk keperluan penanganan & perlindungan. Tindakan ini <b>tercatat di audit</b> beserta alasannya.', { judul: 'Buka Identitas Pelapor', ok: 'Buka', bahaya: true, input: { label: 'Alasan', wajib: true, area: true } }).then(function (v) {
          if (v) T('bully.ungkap', { kode: l.kode_tiket, alasan: v }).then(function (s) { UI.modal({ judul: 'Identitas Pelapor', lebar: 'sempit', isi: '<table class="t"><tr><td class="redup">Nama</td><td><b>' + esc(s.nama) + '</b></td></tr><tr><td class="redup">Kelas</td><td>' + esc(s.kelas) + '</td></tr><tr><td class="redup">NIS</td><td>' + esc(s.NIS) + '</td></tr></table><p class="mini redup" style="margin-top:10px">Jaga kerahasiaan pelapor.</p>' }); }, UI.galat);
        });
      };
    }, UI.galat);
  }
};

Router.daftar('bullying', {
  judul: 'Anti-Bullying', kerangka: 'tabel',
  sub: function () { return Sesi.punya('SW') ? 'Ruang aman melapor · anonim & rahasia' : 'Penanganan laporan perundungan · akses tercatat di audit'; },
  muat: function (q) { if (Sesi.me && Sesi.me.role === 'SW') return [['bully.saya', {}]]; return [['bully.list', q.status ? { status: q.status } : {}]]; },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      if (Sesi.punya('SW')) {
        var saya = h[0];
        ctx.el.innerHTML = '<div class="hero" style="margin-bottom:18px"><div class="isi-lebar"><div class="lencana-peran">' + ik('shield', 'k') + ' Ruang Aman</div><h2 style="margin:10px 0 6px">Kamu tidak sendiri.</h2><p style="max-width:560px;opacity:.9">Laporkan perundungan yang kamu alami atau lihat. Laporan anonim <b>tidak menyimpan identitasmu</b> sama sekali. Tim BK menindaklanjuti dengan rahasia.</p>' +
          '<div class="hero-aksi"><button class="btn emas" data-aksi="lapor">' + ik('megaphone', 'k') + ' Laporkan Sekarang</button></div></div></div>' +
          '<div class="grid g2 tumpuk">' + kartu('Cek Status Tiket', '<p class="kecil redup">Masukkan kode tiket yang kamu terima saat melapor.</p><form id="f-cek" class="baris nowrap"><input id="kode-tiket" placeholder="TKT-XXXXXXXX" class="masukan mono" style="flex:1;min-width:0;text-transform:uppercase" autocomplete="off"><button class="btn emas">' + ik('search', 'k') + ' Cek</button></form>', { ikon: 'search' }) +
          kartu('Laporan Saya (tidak anonim)', saya.length ? saya.map(function (r) { return '<div class="item-daftar klik" data-aksi="cek" data-kode="' + esc(r.kode_tiket) + '" style="cursor:pointer"><span class="ik-kotak">' + ik('shield') + '</span><div class="isi-lebar"><b class="mono">' + esc(r.kode_tiket) + '</b><div class="mini redup">' + esc(r.kategori) + ' · ' + F.tgl(r.tanggal) + '</div></div>' + lencana(r.status, Bully.warna(r.status)) + '</div>'; }).join('') : kosong('Laporan anonim tidak tampil di sini — gunakan kode tiket.', 'lock'), { ikon: 'list' }) + '</div>' +
          '<div class="kartu" style="margin-top:18px"><div class="kartu-kepala"><h3>' + ik('heart') + ' Butuh bicara sekarang?</h3></div><p class="kecil">Datangi ruang BK pada jam sekolah, atau sampaikan ke wali kelas/guru yang kamu percaya. Dalam keadaan darurat, segera hubungi orang dewasa terdekat.</p></div>';
        ctx.aksi('lapor', function () { Bully.lapor(ctx); });
        ctx.aksi('cek', function (d) { Bully.cek(d.kode); });
        $('#f-cek', ctx.el).addEventListener('submit', function (e) { e.preventDefault(); Bully.cek($('#kode-tiket', ctx.el).value); });
        return;
      }
      var d = h[0], st = d.stat, status = ctx.q.status || '';
      ctx.el.innerHTML = (st.lewat3 ? '<div class="info" style="margin-bottom:16px;border-color:var(--merah)">' + ik('alert') + '<span><b>' + st.lewat3 + ' laporan baru</b> belum ditindaklanjuti lebih dari 3 hari. Segera tangani.</span></div>' : '') +
        '<div class="grid g4" style="margin-bottom:18px">' + kpi({ t: 'Laporan Baru', n: st.baru, ikon: 'bell', warna: st.baru ? 'merah' : '' }) + kpi({ t: 'Dalam Proses', n: st.proses, ikon: 'refresh', warna: 'emas' }) + kpi({ t: 'Menunggu Kepsek', n: st.menunggu, ikon: 'clock', warna: 'ungu' }) + kpi({ t: 'Selesai', n: st.selesai, ikon: 'checkCircle', warna: 'biru' }) + '</div>' +
        '<div class="baris" style="margin-bottom:12px">' + [['', 'Semua'], ['Baru', 'Baru'], ['Investigasi', 'Investigasi'], ['Ditangani', 'Ditangani'], ['Menunggu Persetujuan KS', 'Menunggu Kepsek'], ['Selesai', 'Selesai']].map(function (x) { return '<button class="chip' + (status === x[0] ? ' on' : '') + '" data-aksi="status" data-v="' + esc(x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div><div id="t-bully"></div>';
      Tabel.buat($('#t-bully', ctx.el), {
        judul: 'Laporan Perundungan', ikon: 'shield', data: d.rows, kunci: 'kode_tiket', st: ctx.st.bl = ctx.st.bl || {}, cari: 'Cari kode, kategori, lokasi…', cariJuga: ['kronologi', 'lokasi_kejadian'], urutAwal: ['tanggal', -1],
        ekspor: { nama: 'Laporan Bullying', sub: 'RAHASIA' },
        kolom: [{ k: 'kode_tiket', label: 'Tiket', fmt: function (v) { return '<b class="mono">' + esc(v) + '</b>'; } }, { k: 'tanggal', label: 'Tanggal', fmt: function (v) { return F.tgl(v); } },
          { k: 'kategori', label: 'Kategori' }, { k: 'lokasi_kejadian', label: 'Lokasi' }, { k: 'tingkat', label: 'Tingkat', fmt: function (v) { return v ? lencana(v, v === 'Berat' ? 'merah' : v === 'Sedang' ? 'emas' : '') : '<span class="redup">–</span>'; } },
          { k: 'pelapor', label: 'Pelapor', fmt: function (v) { return v === 'Anonim' ? '<span class="lencana">' + ik('lock', 'k') + ' Anonim</span>' : '<span class="mini">Teridentifikasi</span>'; } },
          { k: 'status', label: 'Status', fmt: function (v) { return lencana(v, Bully.warna(v)); } }, { k: 'penanggung_jawab', label: 'PJ', fmt: function (v) { return esc(v || '–'); } }],
        filter: [{ k: 'kategori', label: 'Kategori' }, { k: 'tingkat', label: 'Tingkat' }],
        klik: function (r) { Bully.detail(r.kode_tiket, ctx); }, kosong: 'Tidak ada laporan.', ikonKosong: 'shieldCheck'
      });
      ctx.aksi('status', function (x) { Router.ke('bullying', x.v ? { status: x.v } : {}); });
    });
  }
});

/* =====================================================================
 * KONSELING BK & CATATAN SOSIAL
 * ===================================================================== */
Router.daftar('konseling', {
  judul: 'Konseling BK', kerangka: 'tabel',
  sub: function () { return Sesi.punya('OT') ? 'Catatan pendampingan dari Guru BK' : 'Sesi konseling & catatan perkembangan siswa'; },
  muat: function (q) {
    if (Sesi.me && Sesi.me.role === 'OT') return [['res.list', { r: 'catatan-bk' }]];
    return [['res.list', { r: q.tab === 'catatan' ? 'catatan-bk' : 'konseling' }], ['res.list', { r: 'siswa' }]];
  },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      if (Sesi.punya('OT')) {
        var nis = nisSaya(ctx.q), rows = h[0].filter(function (r) { return !nis || String(r.NIS) === nis; });
        ctx.el.innerHTML = chipAnak(ctx) + '<div class="info" style="margin-bottom:16px">' + ik('heart') + '<span>Catatan berikut dibagikan Guru BK untuk mendukung pendampingan Ananda di rumah. Hubungi wali kelas/BK bila ingin berdiskusi.</span></div>' +
          kartu('Catatan Pendampingan', rows.length ? rows.map(function (r) { return '<div class="item-daftar" style="align-items:flex-start"><span class="ik-kotak">' + ik('heart') + '</span><div class="isi-lebar"><b>' + esc(r.kategori) + '</b> <span class="mini redup">· ' + F.tgl(r.tanggal, true) + '</span><div class="kecil" style="margin-top:4px;white-space:pre-wrap">' + esc(r.catatan) + '</div><div class="mini redup" style="margin-top:4px">' + esc(r.BK || 'Guru BK') + '</div></div></div>'; }).join('') : kosong('Belum ada catatan dari Guru BK.', 'heart'), { ikon: 'heart' });
        return;
      }
      var tab = ctx.q.tab || 'konseling', rows = h[0], siswa = h[1], tulis = bolehTulis('SA GR', ['BK']), bln = F.hariIni().slice(0, 7);
      var head = UI.tab([['konseling', 'Sesi Konseling', 'chat'], ['catatan', 'Catatan Perkembangan', 'heart']], tab);
      var bidangNIS = { k: 'NIS', label: 'Siswa', tipe: 'pilih', wajib: true, penuh: true, opsi: opsiSiswa(siswa) };
      var kolSiswa = { k: '_nama', label: 'Siswa', fmt: function (v, r) { return selSiswa(v, r); } };
      if (tab === 'konseling') {
        var unik = {}; rows.forEach(function (r) { unik[r.NIS] = 1; });
        ctx.el.innerHTML = head + '<div class="grid g4" style="margin:16px 0 18px">' + kpi({ t: 'Sesi Bulan Ini', n: rows.filter(function (r) { return String(r.tanggal).slice(0, 7) === bln; }).length, ikon: 'chat' }) +
          kpi({ t: 'Sedang Berjalan', n: rows.filter(function (r) { return r.status !== 'Selesai'; }).length, ikon: 'refresh', warna: 'emas' }) + kpi({ t: 'Selesai', n: rows.filter(function (r) { return r.status === 'Selesai'; }).length, ikon: 'checkCircle', warna: 'biru' }) +
          kpi({ t: 'Siswa Didampingi', n: Object.keys(unik).length, ikon: 'users', warna: 'ungu' }) + '</div><div id="t-ksl"></div>';
        Sumber.tabel($('#t-ksl', ctx.el), ctx, rows, {
          r: 'konseling', judul: 'Sesi Konseling', ikon: 'chat', tulis: tulis, satuan: 'Sesi Konseling', labelHapus: 'topik', tombolTambah: 'Catat Sesi', urutAwal: ['tanggal', -1], cariJuga: ['uraian', 'NIS'],
          kolom: [{ k: 'tanggal', label: 'Tanggal', fmt: function (v) { return F.tgl(v); } }, kolSiswa, { k: 'topik', label: 'Topik', fmt: function (v, r) { return '<b>' + esc(v) + '</b><div class="mini redup potong" style="max-width:280px">' + esc(r.uraian || '') + '</div>'; } },
            { k: 'tindak_lanjut', label: 'Tindak Lanjut' }, { k: 'status', label: 'Status', fmt: function (v) { return lencana(v || 'Berjalan', v === 'Selesai' ? 'hijau' : 'emas'); } }, { k: 'BK', label: 'Konselor' }],
          filter: [{ k: 'status', label: 'Status' }, { k: '_kelas', label: 'Kelas' }],
          nilaiBaru: { tanggal: F.hariIni(), status: 'Berjalan' },
          bidang: [bidangNIS, { k: 'tanggal', label: 'Tanggal', tipe: 'tanggal', wajib: true }, { k: 'status', label: 'Status', tipe: 'pilih', kosong: false, opsi: ['Berjalan', 'Proses', 'Selesai'] },
            { k: 'topik', label: 'Topik', wajib: true, penuh: true, daftar: ['Motivasi belajar', 'Konflik teman sebaya', 'Manajemen waktu', 'Masalah keluarga', 'Perencanaan karier/studi lanjut', 'Kedisiplinan', 'Kesehatan mental'] },
            { k: 'uraian', label: 'Uraian sesi', tipe: 'area', baris: 4 }, { k: 'tindak_lanjut', label: 'Rencana tindak lanjut', tipe: 'area', baris: 2 }],
          klik: function (r) { UI.modal({ judul: 'Konseling · ' + r._nama, isi: '<table class="t">' + [['Tanggal', F.tgl(r.tanggal, true)], ['Kelas', r._kelas], ['Topik', r.topik], ['Uraian', r.uraian], ['Tindak lanjut', r.tindak_lanjut], ['Status', r.status], ['Konselor', r.BK]].map(function (x) { return '<tr><td class="redup" style="width:28%">' + x[0] + '</td><td style="white-space:pre-wrap">' + esc(x[1] || '–') + '</td></tr>'; }).join('') + '</table>' }); }
        });
      } else {
        ctx.el.innerHTML = head + '<div class="info" style="margin:16px 0">' + ik('info') + '<span>Catatan bertanda <b>Tampil ke orang tua</b> dapat dibaca orang tua di aplikasi. Catatan lain hanya untuk BK, Kepala Sekolah, dan admin.</span></div><div id="t-cbk"></div>';
        Sumber.tabel($('#t-cbk', ctx.el), ctx, rows, {
          r: 'catatan-bk', judul: 'Catatan Perkembangan Siswa', ikon: 'heart', tulis: tulis, satuan: 'Catatan', labelHapus: 'kategori', tombolTambah: 'Tambah Catatan', urutAwal: ['tanggal', -1], cariJuga: ['catatan', 'NIS'],
          kolom: [{ k: 'tanggal', label: 'Tanggal', fmt: function (v) { return F.tgl(v); } }, kolSiswa, { k: 'kategori', label: 'Kategori' }, { k: 'catatan', label: 'Catatan', fmt: function (v) { return '<div class="potong" style="max-width:340px">' + esc(v) + '</div>'; } },
            { k: 'tampil_ke_ortu', label: 'Orang Tua', fmt: function (v) { return v === 'Y' ? '<span class="lencana hijau">' + ik('eye', 'k') + ' Tampil</span>' : '<span class="lencana">' + ik('lock', 'k') + ' Internal</span>'; } }, { k: 'BK', label: 'BK' }],
          filter: [{ k: 'kategori', label: 'Kategori' }, { k: '_kelas', label: 'Kelas' }],
          nilaiBaru: { tanggal: F.hariIni(), tampil_ke_ortu: 'N' },
          bidang: [bidangNIS, { k: 'tanggal', label: 'Tanggal', tipe: 'tanggal', wajib: true }, { k: 'kategori', label: 'Kategori', tipe: 'pilih', wajib: true, opsi: ['Belajar', 'Sosial', 'Pribadi', 'Karier', 'Keluarga', 'Ibadah & Akhlak'] },
            { k: 'catatan', label: 'Catatan', tipe: 'area', baris: 4, wajib: true }, { k: 'tampil_ke_ortu', label: 'Visibilitas', tipe: 'centang', teks: 'Tampilkan ke orang tua', penuh: true }]
        });
      }
      ctx.aksi('tab', function (d) { Router.ke('konseling', d.v === 'konseling' ? {} : { tab: d.v }); });
    });
  }
});
