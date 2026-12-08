import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function AdminRekap() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [dataAbsensi, setDataAbsensi] = useState([]);
  const [divisiList, setDivisiList] = useState([]);

  // State untuk Filter
  const [filterStart, setFilterStart] = useState(new Date().toISOString().split('T')[0]);
  const [filterEnd, setFilterEnd] = useState(new Date().toISOString().split('T')[0]);
  const [filterDivisi, setFilterDivisi] = useState('Semua');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchDivisi();
    fetchData();
  }, []);

  const fetchDivisi = async () => {
    const { data } = await supabase.from('divisi').select('nama');
    if (data) setDivisiList(data);
  };

  const fetchData = async () => {
    setLoading(true);
    // Ambil data absensi dengan join ke tabel users
    const { data, error } = await supabase.from('absensi')
      .select('*, users(nama, nip, bagian)')
      .order('waktu', { ascending: false })
      .limit(500); // Batasi 500 data terbaru agar tidak berat
    
    if (!error && data) setDataAbsensi(data);
    setLoading(false);
  };

  // --- LOGIKA FILTER & PENCARIAN ---
  const filteredAbsensi = useMemo(() => {
    return dataAbsensi.filter(h => {
      // 1. Filter Tanggal (Start & End)
      const tglAbsen = new Date(h.waktu).toISOString().split('T')[0];
      const matchDate = tglAbsen >= filterStart && tglAbsen <= filterEnd;

      // 2. Filter Divisi
      const matchDivisi = filterDivisi === 'Semua' || h.users?.bagian === filterDivisi;

      // 3. Pencarian Nama / NIP
      const matchSearch = !search || 
        (h.users?.nama || '').toLowerCase().includes(search.toLowerCase()) || 
        (h.users?.nip || '').includes(search);

      return matchDate && matchDivisi && matchSearch;
    });
  }, [dataAbsensi, filterStart, filterEnd, filterDivisi, search]);

  // --- STATISTIK RINGKASAN ---
  const stats = useMemo(() => {
    let hadir = new Set();
    let terlambat = 0;
    let pulangCepat = 0;

    filteredAbsensi.forEach(h => {
      if (h.type === 'in') hadir.add(`${h.uid}-${new Date(h.waktu).toDateString()}`);
      if (h.status_masuk === 'Terlambat') terlambat++;
      if (h.status_pulang === 'Pulang Cepat') pulangCepat++;
    });

    return { totalHadir: hadir.size, terlambat, pulangCepat };
  }, [filteredAbsensi]);

  // --- EXPORT CSV ---
  const exportCSV = () => {
    if (filteredAbsensi.length === 0) return showToast('Tidak ada data untuk di-export', 'warning');

    const rows = [['Tanggal', 'Jam', 'Nama', 'NIP', 'Bagian', 'Tipe', 'Status', 'Jarak (m)', 'Koordinat']];
    filteredAbsensi.forEach(h => {
      const d = new Date(h.waktu);
      rows.push([
        d.toLocaleDateString('id-ID'),
        d.toLocaleTimeString('id-ID'),
        h.users?.nama || '-',
        h.users?.nip || '-',
        h.users?.bagian || 'Umum',
        h.type === 'in' ? 'Masuk' : 'Keluar',
        h.status_masuk || h.status_pulang || 'Tepat Waktu',
        h.jarak || '-',
        h.lat && h.lng ? `${h.lat}, ${h.lng}` : '-'
      ]);
    });

    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; 
    a.download = `rekap_absensi_${filterStart}_sd_${filterEnd}.csv`; 
    a.click();
    URL.revokeObjectURL(url);
    showToast('CSV berhasil diunduh', 'success');
  };

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER */}
      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Rekap Absensi</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Laporan kehadiran karyawan</p>
        </div>
        <button onClick={exportCSV} style={{ background: '#10b981', border: 'none', color: 'white', padding: '8px 12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px' }}>⬇️ CSV</button>
      </div>

      <div style={{ padding: '20px' }}>
        
        {/* FILTER SECTION */}
        <div style={{ background: 'white', padding: '16px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', marginBottom: '20px' }}>
          <div style={{ display: 'flex', gap: '10px', marginBottom: '12px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '11px', fontWeight: '600', color: '#64748b' }}>Dari Tanggal</label>
              <input type="date" value={filterStart} onChange={(e) => setFilterStart(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '4px' }} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '11px', fontWeight: '600', color: '#64748b' }}>Sampai Tanggal</label>
              <input type="date" value={filterEnd} onChange={(e) => setFilterEnd(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '4px' }} />
            </div>
          </div>
          
          <div style={{ display: 'flex', gap: '10px', marginBottom: '12px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '11px', fontWeight: '600', color: '#64748b' }}>Bagian / Divisi</label>
              <select value={filterDivisi} onChange={(e) => setFilterDivisi(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '4px', backgroundColor: '#f8fafc' }}>
                <option value="Semua">Semua Bagian</option>
                {divisiList.map((d, i) => <option key={i} value={d.nama}>{d.nama}</option>)}
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '11px', fontWeight: '600', color: '#64748b' }}>Cari Karyawan</label>
              <input type="search" placeholder="Nama / NIP..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '4px' }} />
            </div>
          </div>
        </div>

        {/* STATISTIK RINGKASAN */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '20px' }}>
          <div style={{ background: 'white', padding: '12px 10px', borderRadius: '12px', textAlign: 'center', borderBottom: '3px solid #3b82f6' }}>
            <div style={{ fontSize: '18px', fontWeight: '900', color: '#1e293b' }}>{stats.totalHadir}</div>
            <div style={{ fontSize: '10px', color: '#64748b', fontWeight: '600' }}>Total Hadir</div>
          </div>
          <div style={{ background: 'white', padding: '12px 10px', borderRadius: '12px', textAlign: 'center', borderBottom: '3px solid #ef4444' }}>
            <div style={{ fontSize: '18px', fontWeight: '900', color: '#ef4444' }}>{stats.terlambat}</div>
            <div style={{ fontSize: '10px', color: '#64748b', fontWeight: '600' }}>Terlambat</div>
          </div>
          <div style={{ background: 'white', padding: '12px 10px', borderRadius: '12px', textAlign: 'center', borderBottom: '3px solid #f59e0b' }}>
            <div style={{ fontSize: '18px', fontWeight: '900', color: '#f59e0b' }}>{stats.pulangCepat}</div>
            <div style={{ fontSize: '10px', color: '#64748b', fontWeight: '600' }}>Pulang Cepat</div>
          </div>
        </div>

        {/* LIST RIWAYAT */}
        <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '12px', color: '#1e293b' }}>Detail Kehadiran ({filteredAbsensi.length} data)</h3>
        
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>Memuat data...</div>
        ) : filteredAbsensi.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', background: 'white', borderRadius: '16px', color: '#94a3b8', fontSize: '13px' }}>Tidak ada data absensi pada filter ini.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {filteredAbsensi.map((h, i) => (
              <div key={i} style={{
                background: 'white', padding: '14px 16px', borderRadius: '14px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.04)', borderLeft: `4px solid ${h.type === 'in' ? '#10b981' : '#ef4444'}`
              }}>
                {/* Baris 1: Nama & Tipe */}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span style={{ fontWeight: '700', fontSize: '13px', color: '#1e293b' }}>{h.users?.nama || '-'}</span>
                  <span style={{
                    padding: '3px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: '700',
                    background: h.type === 'in' ? '#d1fae5' : '#fee2e2', color: h.type === 'in' ? '#065f46' : '#991b1b'
                  }}>{h.type === 'in' ? 'MASUK' : 'KELUAR'}</span>
                </div>

                {/* Baris 2: Info Detail */}
                <div style={{ fontSize: '11px', color: '#64748b', display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '6px' }}>
                  <span>🆔 {h.users?.nip}</span>
                  <span>🏢 {h.users?.bagian || 'Umum'}</span>
                  <span>🕒 {new Date(h.waktu).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                </div>

                {/* Baris 3: Status & GPS */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px', borderTop: '1px dashed #e2e8f0', paddingTop: '8px' }}>
                  <div>
                    {h.status_masuk === 'Terlambat' && <span style={{ fontSize: '10px', color: '#ef4444', fontWeight: '700' }}>⚠️ Terlambat</span>}
                    {h.status_pulang === 'Pulang Cepat' && <span style={{ fontSize: '10px', color: '#f59e0b', fontWeight: '700' }}>⚠️ Pulang Cepat</span>}
                    {!h.status_masuk && !h.status_pulang && <span style={{ fontSize: '10px', color: '#10b981', fontWeight: '700' }}>✅ Tepat Waktu</span>}
                  </div>
                  <div style={{ fontSize: '10px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    📍 {h.jarak ? `${h.jarak} m` : 'No GPS'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}