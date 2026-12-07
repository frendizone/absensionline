import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function AdminRekap() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [dataAbsensi, setDataAbsensi] = useState([]);
  const [search, setSearch] = useState('');
  const [filterTanggal, setFilterTanggal] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const { data, error } = await supabase.from('absensi')
        .select('*, users(nama, nip, bagian)')
        .order('waktu', { ascending: false }).limit(200);
      
      if (!error && data) setDataAbsensi(data);
      setLoading(false);
    };
    fetchData();
  }, []);

  const exportCSV = () => {
    const rows = [['Waktu', 'Nama', 'NIP', 'Bagian', 'Tipe', 'Status']];
    filteredAbsensi.forEach(h => {
      rows.push([
        new Date(h.waktu).toLocaleString('id-ID'), h.users?.nama || '-',
        h.users?.nip || '-', h.users?.bagian || 'Umum',
        h.type === 'in' ? 'Masuk' : 'Keluar',
        h.status_masuk || h.status_pulang || 'Tepat Waktu'
      ]);
    });
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `rekap_absensi_${filterTanggal}.csv`; a.click();
    URL.revokeObjectURL(url);
    showToast('CSV berhasil diunduh', 'success');
  };

  const filteredAbsensi = useMemo(() => {
    return dataAbsensi.filter(h => {
      const matchDate = new Date(h.waktu).toISOString().startsWith(filterTanggal);
      const matchSearch = !search || 
        (h.users?.nama || '').toLowerCase().includes(search.toLowerCase()) || 
        (h.users?.nip || '').includes(search);
      return matchDate && matchSearch;
    });
  }, [dataAbsensi, search, filterTanggal]);

  return (
    <div style={{
      minHeight: '100dvh', backgroundColor: '#f4f7fb',
      fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px'
    }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER */}
      <div style={{
        background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)',
        padding: '24px 20px', color: 'white',
        borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px',
        display: 'flex', alignItems: 'center', gap: '12px'
      }}>
        <button onClick={() => navigate('/dashboard')} style={{
          background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white',
          width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer',
          display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '16px'
        }}>←</button>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Rekap Absensi</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Log kehadiran karyawan</p>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        <div style={{ display: 'flex', gap: '10px', marginBottom: '12px', alignItems: 'center' }}>
          <input
            type="date" value={filterTanggal} onChange={(e) => setFilterTanggal(e.target.value)}
            style={{
              flex: 1, padding: '10px 12px', borderRadius: '10px',
              border: '1px solid #e2e8f0', fontSize: '12px', backgroundColor: 'white', outline: 'none'
            }}
          />
          <button onClick={exportCSV} style={{
            padding: '10px 14px', borderRadius: '10px', border: 'none',
            background: '#10b981', color: 'white', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer'
          }}>⬇️ CSV</button>
        </div>
        <input
          type="search" placeholder="🔍 Cari nama atau NIP..." value={search} onChange={(e) => setSearch(e.target.value)}
          style={{
            width: '100%', padding: '12px 16px', borderRadius: '12px', marginBottom: '16px',
            border: '1px solid #e2e8f0', outline: 'none', fontSize: '13px', backgroundColor: 'white', boxSizing: 'border-box'
          }}
        />
        
        {loading ? (
           <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>Memuat data...</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {filteredAbsensi.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8', background: 'white', borderRadius: '16px' }}>Tidak ada data</div>
            ) : filteredAbsensi.map((h, i) => (
              <div key={i} style={{
                background: 'white', padding: '14px 16px', borderRadius: '14px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.04)', borderLeft: `4px solid ${h.type === 'in' ? '#10b981' : '#ef4444'}`
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span style={{ fontWeight: '700', fontSize: '13px', color: '#1e293b' }}>{h.users?.nama || '-'}</span>
                  <span style={{
                    padding: '3px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: '700',
                    background: h.type === 'in' ? '#d1fae5' : '#fee2e2', color: h.type === 'in' ? '#065f46' : '#991b1b'
                  }}>{h.type === 'in' ? 'MASUK' : 'KELUAR'}</span>
                </div>
                <div style={{ fontSize: '11px', color: '#64748b' }}>
                  {h.users?.nip} · {h.users?.bagian || 'Umum'} · {new Date(h.waktu).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}