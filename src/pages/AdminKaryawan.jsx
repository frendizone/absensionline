import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function AdminKaryawan() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [dataKaryawan, setDataKaryawan] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const { data } = await supabase.from('users').select('*').order('nama');
    if (data) setDataKaryawan(data);
    setLoading(false);
  };

  const handleResetDevice = async (userId, nama) => {
    if (!confirm(`Reset perangkat untuk ${nama}?\n\nKaryawan akan bisa login di HP baru.`)) return;
    const { error } = await supabase.from('users').update({ device_id: null }).eq('id', userId);
    if (error) showToast('Gagal mereset perangkat: ' + error.message, 'error');
    else { showToast(`Perangkat ${nama} berhasil di-reset!`, 'success'); fetchData(); }
  };

  const filteredKaryawan = useMemo(() =>
    dataKaryawan.filter(u => !search || u.nama.toLowerCase().includes(search.toLowerCase()) || u.nip.includes(search)),
  [dataKaryawan, search]);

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
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Data Karyawan</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Kelola akun & perangkat</p>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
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
            {filteredKaryawan.map((u, i) => (
              <div key={i} style={{
                background: 'white', padding: '14px 16px', borderRadius: '14px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', gap: '12px'
              }}>
                <div style={{
                  width: '42px', height: '42px', borderRadius: '12px',
                  background: 'linear-gradient(135deg, #3b82f6, #1e40af)',
                  display: 'flex', justifyContent: 'center', alignItems: 'center',
                  color: 'white', fontWeight: '800', fontSize: '16px', flexShrink: 0
                }}>{u.nama?.charAt(0).toUpperCase()}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: '700', fontSize: '13px', color: '#1e293b' }}>{u.nama}</div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                    {u.nip} · {u.bagian || 'Umum'} · <span style={{ textTransform: 'capitalize' }}>{u.role}</span>
                  </div>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  <div style={{
                    padding: '4px 8px', borderRadius: '8px', fontSize: '10px', fontWeight: '700',
                    background: u.device_id ? '#d1fae5' : '#fee2e2',
                    color: u.device_id ? '#065f46' : '#991b1b'
                  }}>{u.device_id ? '🔒' : '🔓'}</div>
                  
                  {u.device_id && (
                    <button
                      onClick={() => handleResetDevice(u.id, u.nama)}
                      title="Reset Perangkat"
                      style={{
                        background: '#fee2e2', border: 'none', color: '#ef4444',
                        padding: '4px 8px', borderRadius: '8px', fontSize: '10px',
                        fontWeight: '700', cursor: 'pointer'
                      }}
                    >Reset</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}