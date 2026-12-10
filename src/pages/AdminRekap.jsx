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

  // Deteksi Desktop
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1024);

  // State untuk Filter
  const [filterStart, setFilterStart] = useState(new Date().toISOString().split('T')[0]);
  const [filterEnd, setFilterEnd] = useState(new Date().toISOString().split('T')[0]);
  const [filterDivisi, setFilterDivisi] = useState('Semua');
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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
      .select('*, users(nama, nip, bagian, is_active, jabatan)')
      .order('waktu', { ascending: false })
      .limit(500);
    
    if (!error && data) setDataAbsensi(data);
    setLoading(false);
  };

  // --- LOGIKA FILTER ---
  const filteredAbsensi = useMemo(() => {
    return dataAbsensi.filter(h => {
      const tglAbsen = new Date(h.waktu).toISOString().split('T')[0];
      const matchDate = tglAbsen >= filterStart && tglAbsen <= filterEnd;
      const matchDivisi = filterDivisi === 'Semua' || h.users?.bagian === filterDivisi;

      let matchStatus = true;
      if (filterStatus === 'Terlambat') matchStatus = h.status_masuk === 'Terlambat';
      else if (filterStatus === 'Pulang Cepat') matchStatus = h.status_pulang === 'Pulang Cepat';
      else if (filterStatus === 'Tepat Waktu') matchStatus = !h.status_masuk && !h.status_pulang;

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
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', width: '100%', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER */}
      <div style={{ 
        background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', 
        padding: isDesktop ? '20px 32px' : '24px 20px', 
        color: 'white', 
        borderBottomLeftRadius: isDesktop ? '0' : '24px', 
        borderBottomRightRadius: isDesktop ? '0' : '24px', 
        display: 'flex', alignItems: 'center', gap: '12px' 
      }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: isDesktop ? '20px' : '18px', fontWeight: '900', margin: 0 }}>Rekap Absensi</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Laporan kehadiran karyawan</p>
        </div>
        <button onClick={exportCSV} style={{ background: '#10b981', border: 'none', color: 'white', padding: isDesktop ? '10px 20px' : '8px 12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: isDesktop ? '13px' : '12px' }}>
          ⬇️ Export CSV
        </button>
      </div>

      <div style={{ padding: isDesktop ? '32px' : '20px' }}>
        
        {/* FILTER SECTION */}
        <div style={{ background: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', marginBottom: '20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: isDesktop ? 'repeat(4, 1fr) 2fr' : '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <div>
              <label style={{ fontSize: '11px', fontWeight: '600', color: '#64748b', display: 'block', marginBottom: '6px' }}>Dari Tanggal</label>
              <input type="date" value={filterStart} onChange={(e) => setFilterStart(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', outline: 'none' }} />
            </div>
            <div>
              <label style={{ fontSize: '11px', fontWeight: '600', color: '#64748b', display: 'block', marginBottom: '6px' }}>Sampai Tanggal</label>
              <input type="date" value={filterEnd} onChange={(e) => setFilterEnd(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', outline: 'none' }} />
            </div>
            <div>
              <label style={{ fontSize: '11px', fontWeight: '600', color: '#64748b', display: 'block', marginBottom: '6px' }}>Bagian</label>
              <select value={filterDivisi} onChange={(e) => setFilterDivisi(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', outline: 'none', backgroundColor: '#f8fafc' }}>
                <option value="Semua">Semua Bagian</option>
                {divisiList.map((d, i) => <option key={i} value={d.nama}>{d.nama}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '11px', fontWeight: '600', color: '#64748b', display: 'block', marginBottom: '6px' }}>Status Kehadiran</label>
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', outline: 'none', backgroundColor: '#f8fafc', fontWeight: '600', color: filterStatus === 'Terlambat' ? '#ef4444' : filterStatus === 'Pulang Cepat' ? '#f59e0b' : '#1e293b' }}>
                <option value="Semua">Semua Status</option>
                <option value="Terlambat">⚠️ Terlambat</option>
                <option value="Pulang Cepat">⚠️ Pulang Cepat</option>
                <option value="Tepat Waktu">✅ Tepat Waktu</option>
              </select>
            </div>
            <div style={{ gridColumn: isDesktop ? 'auto' : 'span 2' }}>
              <label style={{ fontSize: '11px', fontWeight: '600', color: '#64748b', display: 'block', marginBottom: '6px' }}>Pencarian</label>
              <input type="search" placeholder="🔍 Cari nama atau NIP..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', outline: 'none', boxSizing: 'border-box' }} />
            </div>
          </div>
        </div>

        {/* STATISTIK RINGKASAN */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '20px' }}>
          <div style={{ background: 'white', padding: '16px', borderRadius: '12px', textAlign: 'center', borderBottom: '3px solid #3b82f6' }}>
            <div style={{ fontSize: '24px', fontWeight: '900', color: '#1e293b' }}>{stats.totalHadir}</div>
            <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '600', marginTop: '4px' }}>Total Hadir</div>
          </div>
          <div style={{ background: 'white', padding: '16px', borderRadius: '12px', textAlign: 'center', borderBottom: '3px solid #ef4444' }}>
            <div style={{ fontSize: '24px', fontWeight: '900', color: '#ef4444' }}>{stats.terlambat}</div>
            <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '600', marginTop: '4px' }}>Terlambat</div>
          </div>
          <div style={{ background: 'white', padding: '16px', borderRadius: '12px', textAlign: 'center', borderBottom: '3px solid #f59e0b' }}>
            <div style={{ fontSize: '24px', fontWeight: '900', color: '#f59e0b' }}>{stats.pulangCepat}</div>
            <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '600', marginTop: '4px' }}>Pulang Cepat</div>
          </div>
        </div>

        {/* LIST RIWAYAT */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>Memuat data...</div>
        ) : Object.keys(groupedData).length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', background: 'white', borderRadius: '16px', color: '#94a3b8', fontSize: '13px' }}>Tidak ada data absensi pada filter ini.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {Object.entries(groupedData).map(([tanggal, items], groupIdx) => (
              <div key={groupIdx}>
                {/* Judul Tanggal */}
                <div style={{ fontSize: '14px', fontWeight: '800', color: '#1e293b', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#3b82f6' }}></span>
                  {tanggal}
                </div>
                
                {isDesktop ? (
                  /* TAMPILAN DESKTOP (TABEL) */
                  <div style={{ background: 'white', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
                      <thead style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                        <tr>
                          <th style={{ padding: '14px 16px', fontWeight: '700' }}>Nama / NIP</th>
                          <th style={{ padding: '14px 16px', fontWeight: '700' }}>Jabatan / Bagian</th>
                          <th style={{ padding: '14px 16px', fontWeight: '700' }}>Jam</th>
                          <th style={{ padding: '14px 16px', fontWeight: '700' }}>Tipe</th>
                          <th style={{ padding: '14px 16px', fontWeight: '700' }}>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((h, i) => (
                          <tr key={i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '14px 16px' }}>
                              <div style={{ fontWeight: '700', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                {h.users?.nama || '-'}
                                {h.users?.is_active === false && <span style={{ fontSize: '9px', background: '#fee2e2', color: '#991b1b', padding: '2px 6px', borderRadius: '4px' }}>NONAKTIF</span>}
                              </div>
                              <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>{h.users?.nip}</div>
                            </td>
                            <td style={{ padding: '14px 16px' }}>
                              <div style={{ color: '#334155', fontWeight: '600' }}>{h.users?.jabatan || '-'}</div>
                              <div style={{ fontSize: '11px', color: '#94a3b8' }}>{h.users?.bagian || 'Umum'}</div>
                            </td>
                            <td style={{ padding: '14px 16px', color: '#475569', fontWeight: '600' }}>
                              {new Date(h.waktu).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                            </td>
                            <td style={{ padding: '14px 16px' }}>
                              <span style={{ padding: '4px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '700', background: h.type === 'in' ? '#d1fae5' : '#fee2e2', color: h.type === 'in' ? '#065f46' : '#991b1b' }}>
                                {h.type === 'in' ? 'MASUK' : 'KELUAR'}
                              </span>
                            </td>
                            <td style={{ padding: '14px 16px' }}>
                              {h.status_masuk === 'Terlambat' ? (
                                <span style={{ color: '#ef4444', fontWeight: '700', fontSize: '12px' }}>Terlambat</span>
                              ) : h.status_pulang === 'Pulang Cepat' ? (
                                <span style={{ color: '#f59e0b', fontWeight: '700', fontSize: '12px' }}>Pulang Cepat</span>
                              ) : (
                                <span style={{ color: '#10b981', fontWeight: '700', fontSize: '12px' }}>Tepat Waktu</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  /* TAMPILAN MOBILE (KARTU) */
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {items.map((h, i) => (
                      <div key={i} style={{ background: 'white', padding: '16px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontWeight: '700', color: '#1e293b', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            {h.users?.nama || '-'}
                            {h.users?.is_active === false && <span style={{ fontSize: '8px', background: '#fee2e2', color: '#991b1b', padding: '1px 4px', borderRadius: '3px' }}>NONAKTIF</span>}
                          </div>
                          <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>{h.users?.nip} · {h.users?.bagian}</div>
                          <div style={{ marginTop: '8px' }}>
                            <span style={{ padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: '700', background: h.type === 'in' ? '#d1fae5' : '#fee2e2', color: h.type === 'in' ? '#065f46' : '#991b1b' }}>
                              {h.type === 'in' ? 'MASUK' : 'KELUAR'}
                            </span>
                            {h.status_masuk === 'Terlambat' && <span style={{ marginLeft: '6px', fontSize: '10px', fontWeight: '700', color: '#ef4444' }}>Terlambat</span>}
                            {h.status_pulang === 'Pulang Cepat' && <span style={{ marginLeft: '6px', fontSize: '10px', fontWeight: '700', color: '#f59e0b' }}>Pulang Cepat</span>}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '14px', fontWeight: '800', color: '#1e293b' }}>
                            {new Date(h.waktu).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                          </div>
                          <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>Waktu</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}