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
  const [filterStatus, setFilterStatus] = useState('Semua'); // 'Semua', 'Terlambat', 'Pulang Cepat', 'Tepat Waktu'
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
    const { data, error } = await supabase.from('absensi')
  .select('*, users(nama, nip, bagian, is_active, jabatan)')  // ⬅️ tambah field
  .order('waktu', { ascending: false })
  .limit(500);
    
    if (!error && data) setDataAbsensi(data);
    setLoading(false);
  };

  // --- LOGIKA FILTER ---
  const filteredAbsensi = useMemo(() => {
    return dataAbsensi.filter(h => {
      // 1. Filter Tanggal
      const tglAbsen = new Date(h.waktu).toISOString().split('T')[0];
      const matchDate = tglAbsen >= filterStart && tglAbsen <= filterEnd;

      // 2. Filter Divisi
      const matchDivisi = filterDivisi === 'Semua' || h.users?.bagian === filterDivisi;

      // 3. Filter Status (Terlambat / Pulang Cepat / Tepat Waktu)
      let matchStatus = true;
      if (filterStatus === 'Terlambat') matchStatus = h.status_masuk === 'Terlambat';
      else if (filterStatus === 'Pulang Cepat') matchStatus = h.status_pulang === 'Pulang Cepat';
      else if (filterStatus === 'Tepat Waktu') matchStatus = !h.status_masuk && !h.status_pulang;

      // 4. Pencarian Nama / NIP
      const matchSearch = !search || 
        (h.users?.nama || '').toLowerCase().includes(search.toLowerCase()) || 
        (h.users?.nip || '').includes(search);

      return matchDate && matchDivisi && matchStatus && matchSearch;
    });
  }, [dataAbsensi, filterStart, filterEnd, filterDivisi, filterStatus, search]);

  // --- GROUPING DATA BERDASARKAN TANGGAL ---
  const groupedData = useMemo(() => {
    const groups = {};
    filteredAbsensi.forEach(item => {
      const dateKey = new Date(item.waktu).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(item);
    });
    return groups;
  }, [filteredAbsensi]);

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
    if (filteredAbsensi.length === 0) return showToast('Tidak ada data', 'warning');
    const rows = [['Tanggal', 'Jam', 'Nama', 'NIP', 'Bagian', 'Tipe', 'Status', 'Jarak (m)']];
    filteredAbsensi.forEach(h => {
      const d = new Date(h.waktu);
      rows.push([
        d.toLocaleDateString('id-ID'), d.toLocaleTimeString('id-ID'),
        h.users?.nama || '-', h.users?.nip || '-', h.users?.bagian || 'Umum',
        h.type === 'in' ? 'Masuk' : 'Keluar',
        h.status_masuk || h.status_pulang || 'Tepat Waktu',
        h.jarak || '-'
      ]);
    });
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `rekap_${filterStart}_sd_${filterEnd}.csv`; a.click();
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
              <label style={{ fontSize: '11px', fontWeight: '600', color: '#64748b' }}>Dari</label>
              <input type="date" value={filterStart} onChange={(e) => setFilterStart(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '4px' }} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '11px', fontWeight: '600', color: '#64748b' }}>Sampai</label>
              <input type="date" value={filterEnd} onChange={(e) => setFilterEnd(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '4px' }} />
            </div>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
            <div>
              <label style={{ fontSize: '11px', fontWeight: '600', color: '#64748b' }}>Bagian</label>
              <select value={filterDivisi} onChange={(e) => setFilterDivisi(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '4px', backgroundColor: '#f8fafc' }}>
                <option value="Semua">Semua Bagian</option>
                {divisiList.map((d, i) => <option key={i} value={d.nama}>{d.nama}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '11px', fontWeight: '600', color: '#64748b' }}>Status Kehadiran</label>
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', marginTop: '4px', backgroundColor: '#f8fafc', fontWeight: '600', color: filterStatus === 'Terlambat' ? '#ef4444' : filterStatus === 'Pulang Cepat' ? '#f59e0b' : '#1e293b' }}>
                <option value="Semua">Semua Status</option>
                <option value="Terlambat">⚠️ Terlambat</option>
                <option value="Pulang Cepat">⚠️ Pulang Cepat</option>
                <option value="Tepat Waktu">✅ Tepat Waktu</option>
              </select>
            </div>
          </div>

          <input type="search" placeholder="🔍 Cari nama atau NIP..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', outline: 'none' }} />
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

        {/* LIST RIWAYAT (GRID TABEL PER TANGGAL) */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>Memuat data...</div>
        ) : Object.keys(groupedData).length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', background: 'white', borderRadius: '16px', color: '#94a3b8', fontSize: '13px' }}>Tidak ada data absensi pada filter ini.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {Object.entries(groupedData).map(([tanggal, items], groupIdx) => (
              <div key={groupIdx}>
                {/* Judul Tanggal */}
                <div style={{ fontSize: '13px', fontWeight: '800', color: '#1e293b', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#3b82f6' }}></span>
                  {tanggal}
                </div>
                
                {/* Tabel Grid dengan Scroll Horizontal */}
                <div style={{ background: 'white', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', minWidth: '500px', borderCollapse: 'collapse', fontSize: '12px' }}>
                      <thead>
                        <tr style={{ background: '#f8fafc', color: '#64748b', textAlign: 'left' }}>
                          <th style={{ padding: '10px 12px', fontWeight: '700', borderBottom: '1px solid #e2e8f0' }}>Nama / NIP</th>
                          <th style={{ padding: '10px 12px', fontWeight: '700', borderBottom: '1px solid #e2e8f0' }}>Bagian</th>
                          <th style={{ padding: '10px 12px', fontWeight: '700', borderBottom: '1px solid #e2e8f0' }}>Jam</th>
                          <th style={{ padding: '10px 12px', fontWeight: '700', borderBottom: '1px solid #e2e8f0' }}>Tipe</th>
                          <th style={{ padding: '10px 12px', fontWeight: '700', borderBottom: '1px solid #e2e8f0' }}>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((h, i) => (
                          <tr key={i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '10px 12px' }}>
  <div style={{ fontWeight: '700', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '4px' }}>
    {h.users?.nama || '-'}
    {h.users?.is_active === false && (
      <span style={{ fontSize: '8px', background: '#fee2e2', color: '#991b1b', padding: '1px 4px', borderRadius: '3px' }}>NONAKTIF</span>
    )}
  </div>
  <div style={{ fontSize: '10px', color: '#94a3b8' }}>{h.users?.nip}</div>
</td>
                            <td style={{ padding: '10px 12px', color: '#475569' }}>{h.users?.bagian || 'Umum'}</td>
                            <td style={{ padding: '10px 12px', color: '#475569', fontWeight: '600' }}>
                              {new Date(h.waktu).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                            </td>
                            <td style={{ padding: '10px 12px' }}>
                              <span style={{ padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: '700', background: h.type === 'in' ? '#d1fae5' : '#fee2e2', color: h.type === 'in' ? '#065f46' : '#991b1b' }}>
                                {h.type === 'in' ? 'MASUK' : 'KELUAR'}
                              </span>
                            </td>
                            <td style={{ padding: '10px 12px' }}>
                              {h.status_masuk === 'Terlambat' ? (
                                <span style={{ color: '#ef4444', fontWeight: '700', fontSize: '11px' }}>Terlambat</span>
                              ) : h.status_pulang === 'Pulang Cepat' ? (
                                <span style={{ color: '#f59e0b', fontWeight: '700', fontSize: '11px' }}>Pulang Cepat</span>
                              ) : (
                                <span style={{ color: '#10b981', fontWeight: '700', fontSize: '11px' }}>Tepat Waktu</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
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