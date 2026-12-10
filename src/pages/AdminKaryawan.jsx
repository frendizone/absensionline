import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function AdminKaryawan() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [karyawan, setKaryawan] = useState([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('Semua'); // Semua | Aktif | Nonaktif
  const [filterDivisi, setFilterDivisi] = useState('Semua');
  const [filterKepegawaian, setFilterKepegawaian] = useState('Semua');

  // Modal detail
  const [selectedKaryawan, setSelectedKaryawan] = useState(null);
  const [showDetail, setShowDetail] = useState(false);

  // Modal nonaktif
  const [showNonaktifModal, setShowNonaktifModal] = useState(false);
  const [alasanNonaktif, setAlasanNonaktif] = useState('');

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('nama');
    if (!error && data) setKaryawan(data);
    setLoading(false);
  };

  // Daftar divisi unik
  const daftarDivisi = useMemo(() => {
    const d = karyawan.map(k => k.bagian || 'Umum');
    return ['Semua', ...new Set(d)];
  }, [karyawan]);

  const filteredKaryawan = useMemo(() => {
    return karyawan.filter(k => {
      const matchSearch = !search ||
        (k.nama || '').toLowerCase().includes(search.toLowerCase()) ||
        (k.nip || '').includes(search) ||
        (k.jabatan || '').toLowerCase().includes(search.toLowerCase());
      const matchStatus = filterStatus === 'Semua' ||
        (filterStatus === 'Aktif' && k.is_active !== false) ||
        (filterStatus === 'Nonaktif' && k.is_active === false);
      const matchDivisi = filterDivisi === 'Semua' || (k.bagian || 'Umum') === filterDivisi;
      const matchKepegawaian = filterKepegawaian === 'Semua' || k.status_kepegawaian === filterKepegawaian;
      return matchSearch && matchStatus && matchDivisi && matchKepegawaian;
    });
  }, [karyawan, search, filterStatus, filterDivisi, filterKepegawaian]);

  // Statistik ringkasan
  const stats = useMemo(() => {
    return {
      total: karyawan.length,
      aktif: karyawan.filter(k => k.is_active !== false).length,
      nonaktif: karyawan.filter(k => k.is_active === false).length,
      tetap: karyawan.filter(k => k.status_kepegawaian === 'Tetap').length,
    };
  }, [karyawan]);

  // --- NONAKTIFKAN KARYAWAN ---
  const handleNonaktifkan = async () => {
    if (!selectedKaryawan) return;
    if (!alasanNonaktif.trim()) return showToast('Alasan nonaktif wajib diisi!', 'warning');

    // Cek apakah masih punya jadwal aktif / SPL pending
    const today = new Date().toISOString().split('T')[0];
    const { count: jadwalAktif } = await supabase.from('jadwal')
      .select('*', { count: 'exact', head: true })
      .eq('uid', selectedKaryawan.id)
      .gte('tanggal', today);
    const { count: splPending } = await supabase.from('spl_karyawan')
      .select('spl!inner(status_manager, status_hrd)', { count: 'exact', head: true })
      .eq('uid', selectedKaryawan.id)
      .or('status_manager.eq.Pending,status_hrd.eq.Pending');

    if ((jadwalAktif || 0) > 0 || (splPending || 0) > 0) {
      const konfirmasi = confirm(
        `⚠️ Karyawan ini masih memiliki:\n` +
        `- ${jadwalAktif || 0} jadwal mendatang\n` +
        `- ${splPending || 0} SPL pending\n\n` +
        `Tetap nonaktifkan? Jadwal & SPL akan otomatis dibatalkan.`
      );
      if (!konfirmasi) return;

      // Batalkan jadwal mendatang
      await supabase.from('jadwal').delete()
        .eq('uid', selectedKaryawan.id).gte('tanggal', today);
    }

    const { data: { session } } = await supabase.auth.getSession();
    const { error } = await supabase.from('users').update({
      is_active: false,
      alasan_nonaktif: alasanNonaktif,
      tanggal_keluar: selectedKaryawan.tanggal_keluar || today,
      updated_by: session?.user?.id,
    }).eq('id', selectedKaryawan.id);

    if (error) return showToast('Gagal nonaktifkan: ' + error.message, 'error');

    // Log history
    await supabase.from('karyawan_history').insert({
      uid: selectedKaryawan.id,
      field_changed: 'is_active',
      old_value: 'true',
      new_value: 'false',
      changed_by: session?.user?.id,
      reason: alasanNonaktif,
    });

    showToast('Karyawan berhasil dinonaktifkan', 'success');
    setShowNonaktifModal(false);
    setAlasanNonaktif('');
    setSelectedKaryawan(null);
    fetchData();
  };

  // --- AKTIFKAN KEMBALI ---
  const handleAktifkan = async (k) => {
    if (!confirm(`Aktifkan kembali ${k.nama}?`)) return;
    const { data: { session } } = await supabase.auth.getSession();
    const { error } = await supabase.from('users').update({
      is_active: true,
      alasan_nonaktif: null,
      tanggal_keluar: null,
      updated_by: session?.user?.id,
    }).eq('id', k.id);
    if (error) return showToast('Gagal aktifkan: ' + error.message, 'error');
    showToast('Karyawan diaktifkan kembali', 'success');
    fetchData();
  };

  const openDetail = async (k) => {
    setSelectedKaryawan(k);
    setShowDetail(true);
  };

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER */}
      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Data Karyawan</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Data pribadi & kepegawaian</p>
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
  {/* Tambahkan tombol ini */}
  <button onClick={() => navigate('/admin/karyawan/import-export')} style={{ background: '#3b82f6', border: 'none', color: 'white', padding: '8px 12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px' }}>📥 Import</button>
  <button onClick={() => navigate('/admin/karyawan/tambah')} style={{ background: '#10b981', border: 'none', color: 'white', padding: '8px 12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px' }}>+ Tambah</button>
</div>
      </div>

      <div style={{ padding: '20px' }}>
        {/* STATISTIK */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginBottom: '16px' }}>
          <MiniStat label="Total" value={stats.total} color="#3b82f6" />
          <MiniStat label="Aktif" value={stats.aktif} color="#10b981" />
          <MiniStat label="Nonaktif" value={stats.nonaktif} color="#ef4444" />
          <MiniStat label="Tetap" value={stats.tetap} color="#f59e0b" />
        </div>

        {/* FILTER */}
        <div style={{ background: 'white', padding: '14px', borderRadius: '14px', marginBottom: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <input
            type="search" placeholder="🔍 Cari nama, NIP, atau jabatan..."
            value={search} onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', outline: 'none', marginBottom: '10px', boxSizing: 'border-box' }}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} style={selectStyle}>
              <option value="Semua">Status</option>
              <option value="Aktif">Aktif</option>
              <option value="Nonaktif">Nonaktif</option>
            </select>
            <select value={filterDivisi} onChange={(e) => setFilterDivisi(e.target.value)} style={selectStyle}>
              {daftarDivisi.map(d => <option key={d} value={d}>{d === 'Semua' ? 'Divisi' : d}</option>)}
            </select>
            <select value={filterKepegawaian} onChange={(e) => setFilterKepegawaian(e.target.value)} style={selectStyle}>
              <option value="Semua">Kepegawaian</option>
              <option value="Tetap">Tetap</option>
              <option value="Kontrak">Kontrak</option>
              <option value="Magang">Magang</option>
              <option value="Harian">Harian</option>
            </select>
          </div>
        </div>

        {/* LIST */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>Memuat data...</div>
        ) : filteredKaryawan.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', background: 'white', borderRadius: '16px', color: '#94a3b8', fontSize: '13px' }}>Tidak ada karyawan yang cocok.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {filteredKaryawan.map((k) => (
              <div key={k.id} onClick={() => openDetail(k)} style={{
                background: 'white', padding: '14px 16px', borderRadius: '14px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', gap: '12px',
                cursor: 'pointer', opacity: k.is_active === false ? 0.6 : 1,
                borderLeft: `4px solid ${k.is_active === false ? '#ef4444' : '#10b981'}`
              }}>
                <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: k.is_active === false ? 'linear-gradient(135deg, #94a3b8, #64748b)' : 'linear-gradient(135deg, #3b82f6, #1e40af)', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'white', fontWeight: '800', fontSize: '16px', flexShrink: 0 }}>
                  {k.nama?.charAt(0).toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: '700', fontSize: '13px', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {k.nama}
                    {k.is_active === false && <span style={{ fontSize: '9px', background: '#fee2e2', color: '#991b1b', padding: '2px 6px', borderRadius: '4px', fontWeight: '700' }}>NONAKTIF</span>}
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                    {k.nip} · {k.jabatan || k.bagian || 'Umum'} · <span style={{ textTransform: 'capitalize' }}>{k.role}</span>
                  </div>
                  <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>
                    {k.status_kepegawaian || '-'} · Masuk: {k.tanggal_masuk ? new Date(k.tanggal_masuk).toLocaleDateString('id-ID', { year: 'numeric', month: 'short' }) : '-'}
                  </div>
                </div>
                <div style={{ fontSize: '18px', color: '#cbd5e1' }}>›</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL DETAIL KARYAWAN */}
      {showDetail && selectedKaryawan && (
        <DetailKaryawanModal
          karyawan={selectedKaryawan}
          onClose={() => { setShowDetail(false); setSelectedKaryawan(null); }}
          onEdit={() => {
            setShowDetail(false);
            navigate(`/admin/karyawan/edit/${selectedKaryawan.id}`);
          }}
          onNonaktifkan={() => { setShowNonaktifModal(true); }}
          onAktifkan={() => { handleAktifkan(selectedKaryawan); setShowDetail(false); }}
        />
      )}

      {/* MODAL NONAKTIFKAN */}
      {showNonaktifModal && selectedKaryawan && (
        <div style={modalOverlay}>
          <div style={{ background: 'white', width: '100%', maxWidth: '380px', borderRadius: '20px', padding: '24px', animation: 'slideUp 0.3s ease' }}>
            <h2 style={{ fontSize: '18px', fontWeight: '900', color: '#1e293b', margin: '0 0 8px 0' }}>Nonaktifkan Karyawan</h2>
            <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '16px' }}>
              Karyawan: <b>{selectedKaryawan.nama}</b> ({selectedKaryawan.nip})
            </p>
            <div style={{ background: '#fef3c7', border: '1px solid #fde68a', padding: '12px', borderRadius: '10px', marginBottom: '14px' }}>
              <p style={{ fontSize: '11px', color: '#92400e', margin: 0, lineHeight: 1.5 }}>
                ⚠️ Karyawan tidak akan muncul di dropdown penjadwalan & SPL. Data absensi lama tetap tersimpan.
              </p>
            </div>
            <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Alasan Nonaktif *</label>
            <textarea
              value={alasanNonaktif} onChange={(e) => setAlasanNonaktif(e.target.value)}
              rows="3" placeholder="Contoh: Resign, Selesai kontrak, Mutasi..."
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px', resize: 'none', boxSizing: 'border-box', fontSize: '12px' }}
            />
            <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
              <button onClick={() => { setShowNonaktifModal(false); setAlasanNonaktif(''); }} style={btnSecondary}>Batal</button>
              <button onClick={handleNonaktifkan} style={{ ...btnPrimary, background: '#ef4444' }}>Nonaktifkan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============ KOMPONEN DETAIL ============
function DetailKaryawanModal({ karyawan, onClose, onEdit, onNonaktifkan, onAktifkan }) {
  const isNonaktif = karyawan.is_active === false;
  return (
    <div style={modalOverlay}>
      <div style={{ background: 'white', width: '100%', maxWidth: '420px', borderRadius: '20px', display: 'flex', flexDirection: 'column', maxHeight: '90vh', animation: 'slideUp 0.3s ease' }}>
        {/* Header */}
        <div style={{ padding: '20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: isNonaktif ? 'linear-gradient(135deg, #94a3b8, #64748b)' : 'linear-gradient(135deg, #3b82f6, #1e40af)', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'white', fontWeight: '800', fontSize: '18px' }}>
              {karyawan.nama?.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 style={{ fontSize: '16px', fontWeight: '900', color: '#1e293b', margin: 0 }}>{karyawan.nama}</h2>
              <p style={{ fontSize: '11px', color: '#64748b', margin: '2px 0 0 0' }}>{karyawan.nip} · {karyawan.jabatan || karyawan.bagian || 'Umum'}</p>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#64748b' }}>✕</button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px', overflowY: 'auto', flex: 1 }}>
          {isNonaktif && (
            <div style={{ background: '#fee2e2', border: '1px solid #fecaca', padding: '10px 12px', borderRadius: '10px', marginBottom: '16px' }}>
              <p style={{ fontSize: '11px', color: '#991b1b', margin: 0, fontWeight: '600' }}>Karyawan Nonaktif</p>
              {karyawan.alasan_nonaktif && <p style={{ fontSize: '11px', color: '#991b1b', margin: '4px 0 0 0' }}>Alasan: {karyawan.alasan_nonaktif}</p>}
            </div>
          )}

          <Section title="Data Pribadi">
            <Row label="Jenis Kelamin" value={karyawan.jenis_kelamin === 'L' ? 'Laki-laki' : karyawan.jenis_kelamin === 'P' ? 'Perempuan' : '-'} />
            <Row label="Tempat, Tanggal Lahir" value={karyawan.tanggal_lahir ? `${karyawan.tempat_lahir || '-'}, ${new Date(karyawan.tanggal_lahir).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}` : '-'} />
            <Row label="NIK KTP" value={karyawan.nik || '-'} />
            <Row label="NPWP" value={karyawan.npwp || '-'} />
            <Row label="Agama" value={karyawan.agama || '-'} />
            <Row label="Status Pernikahan" value={karyawan.status_pernikahan || '-'} />
            <Row label="Pendidikan" value={karyawan.pendidikan_terakhir || '-'} />
          </Section>

          <Section title="Kontak & Alamat">
            <Row label="No. HP" value={karyawan.no_hp || '-'} />
            <Row label="Email" value={karyawan.email || '-'} />
            <Row label="Alamat KTP" value={karyawan.alamat || '-'} multiline />
            <Row label="Alamat Domisili" value={karyawan.alamat_domisili || '-'} multiline />
          </Section>

          <Section title="Kontak Darurat">
            <Row label="Nama" value={karyawan.nama_kontak_darurat || '-'} />
            <Row label="No. HP" value={karyawan.no_hp_kontak_darurat || '-'} />
            <Row label="Hubungan" value={karyawan.hubungan_kontak_darurat || '-'} />
          </Section>

          <Section title="Data Kepegawaian">
            <Row label="Jabatan" value={karyawan.jabatan || '-'} />
            <Row label="Departemen" value={karyawan.departemen || karyawan.bagian || '-'} />
            <Row label="Status Kepegawaian" value={karyawan.status_kepegawaian || '-'} />
            <Row label="Tanggal Masuk" value={karyawan.tanggal_masuk ? new Date(karyawan.tanggal_masuk).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'} />
            {karyawan.tanggal_keluar && <Row label="Tanggal Keluar" value={new Date(karyawan.tanggal_keluar).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })} />}
            <Row label="Role Sistem" value={karyawan.role} />
          </Section>

          <Section title="Data Payroll">
            <Row label="Bank" value={karyawan.nama_bank || '-'} />
            <Row label="No. Rekening" value={karyawan.no_rekening || '-'} />
            <Row label="BPJS Kesehatan" value={karyawan.bpjs_kesehatan || '-'} />
            <Row label="BPJS Ketenagakerjaan" value={karyawan.bpjs_ketenagakerjaan || '-'} />
            <Row label="Gaji Pokok" value={karyawan.gaji_pokok ? `Rp ${Number(karyawan.gaji_pokok).toLocaleString('id-ID')}` : '-'} />
          </Section>
        </div>

        {/* Footer Actions */}
        <div style={{ padding: '16px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', gap: '8px' }}>
          <button onClick={onEdit} style={{ ...btnSecondary, flex: 1, color: '#2563eb', borderColor: '#bfdbfe', background: '#eff6ff' }}>✏️ Edit</button>
          {isNonaktif ? (
            <button onClick={onAktifkan} style={{ ...btnPrimary, flex: 1, background: '#10b981' }}>✓ Aktifkan</button>
          ) : (
            <button onClick={onNonaktifkan} style={{ ...btnPrimary, flex: 1, background: '#ef4444' }}>⛔ Nonaktifkan</button>
          )}
        </div>
      </div>
    </div>
  );
}

// ============ HELPER COMPONENTS ============
function Section({ title, children }) {
  return (
    <div style={{ marginBottom: '18px' }}>
      <h4 style={{ fontSize: '11px', fontWeight: '800', color: '#2563eb', textTransform: 'uppercase', letterSpacing: '0.5px', margin: '0 0 8px 0', paddingBottom: '6px', borderBottom: '1px dashed #e2e8f0' }}>{title}</h4>
      {children}
    </div>
  );
}

function Row({ label, value, multiline }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', alignItems: multiline ? 'flex-start' : 'center', gap: '12px' }}>
      <span style={{ fontSize: '11px', color: '#64748b', flexShrink: 0 }}>{label}</span>
      <span style={{ fontSize: '12px', color: '#1e293b', fontWeight: '600', textAlign: 'right', wordBreak: 'break-word' }}>{value}</span>
    </div>
  );
}

function MiniStat({ label, value, color }) {
  return (
    <div style={{ background: 'white', padding: '10px 6px', borderRadius: '10px', textAlign: 'center', borderBottom: `3px solid ${color}` }}>
      <div style={{ fontSize: '16px', fontWeight: '900', color }}>{value}</div>
      <div style={{ fontSize: '9px', color: '#64748b', fontWeight: '600' }}>{label}</div>
    </div>
  );
}

// ============ STYLES ============
const selectStyle = { padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '11px', outline: 'none', background: '#f8fafc', width: '100%' };
const modalOverlay = { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 999, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px' };
const btnPrimary = { width: '100%', padding: '12px', borderRadius: '10px', border: 'none', background: '#2563eb', color: 'white', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' };
const btnSecondary = { width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: 'white', color: '#64748b', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' };