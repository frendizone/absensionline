import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function Admin() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [role, setRole] = useState('');
  const [activeTab, setActiveTab] = useState('rekap');
  const [dataAbsensi, setDataAbsensi] = useState([]);
  const [dataKaryawan, setDataKaryawan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterTanggal, setFilterTanggal] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { showToast('Sesi habis', 'warning'); return navigate('/'); }

      const { data: profile } = await supabase.from('users')
        .select('role').eq('id', session.user.id).single();

      if (profile?.role !== 'admin' && profile?.role !== 'hr') {
        showToast('Akses ditolak', 'error');
        return navigate('/dashboard');
      }
      setRole(profile.role);
      fetchData();
    };
    checkSession();
  }, [navigate]);

  const fetchData = async () => {
    setLoading(true);
    const { data: absensi } = await supabase.from('absensi')
      .select('*, users(nama, nip, bagian)')
      .order('waktu', { ascending: false }).limit(200);
    const { data: karyawan } = await supabase.from('users').select('*').order('nama');
    if (absensi) setDataAbsensi(absensi);
    if (karyawan) setDataKaryawan(karyawan);
    setLoading(false);
  };

  const handleLogout = async () => {
    if (!confirm('Keluar dari akun admin?')) return;
    await supabase.auth.signOut();
    navigate('/');
  };

  // FUNGSI RESET DEVICE
  const handleResetDevice = async (userId, nama) => {
    if (!confirm(`Reset perangkat untuk ${nama}?\n\nKaryawan akan bisa login di HP baru, dan HP lama tidak akan bisa digunakan lagi.`)) return;
    
    const { error } = await supabase
      .from('users')
      .update({ device_id: null })
      .eq('id', userId);

    if (error) {
      showToast('Gagal mereset perangkat: ' + error.message, 'error');
    } else {
      showToast(`Perangkat ${nama} berhasil di-reset!`, 'success');
      fetchData(); // Refresh data tabel
    }
  };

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

  const filteredKaryawan = useMemo(() =>
    dataKaryawan.filter(u =>
      !search || u.nama.toLowerCase().includes(search.toLowerCase()) || u.nip.includes(search)
    ), [dataKaryawan, search]);

  const stats = useMemo(() => ({
    totalKaryawan: dataKaryawan.length,
    hadirHariIni: new Set(filteredAbsensi.filter(h => h.type === 'in').map(h => h.users?.nip)).size,
    terlambat: filteredAbsensi.filter(h => h.status_masuk === 'Terlambat').length,
    locked: dataKaryawan.filter(u => u.device_id).length,
  }), [dataKaryawan, filteredAbsensi]);

  return (
    <div style={{
      minHeight: '100dvh', backgroundColor: '#f4f7fb',
      fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px'
    }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER */}
      <div style={{
        background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)',
        padding: '24px 20px 24px 20px', color: 'white',
        borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px',
        position: 'relative', overflow: 'hidden'
      }}>
        <div style={{ position: 'absolute', top: '-30px', right: '-30px', width: '120px', height: '120px', borderRadius: '50%', background: 'rgba(255,255,255,0.08)' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
          <div>
            <h1 style={{ fontSize: '20px', fontWeight: '900', margin: 0 }}>Dashboard Admin</h1>
            <p style={{ fontSize: '12px', opacity: 0.8, marginTop: '4px', margin: 0 }}>
              Login sebagai <b>{role.toUpperCase()}</b>
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={() => navigate('/dashboard')} style={{
              background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white',
              padding: '8px 12px', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px'
            }}>🏠</button>
            <button onClick={handleLogout} style={{
              background: 'rgba(239,68,68,0.9)', border: 'none', color: 'white',
              padding: '8px 12px', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px'
            }}>Keluar</button>
          </div>
        </div>
      </div>

      {/* STATISTIK */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', padding: '16px 20px 0 20px' }}>
        <MiniStat label="Total Karyawan" value={stats.totalKaryawan} icon="👥" color="#3b82f6" />
        <MiniStat label="Hadir Hari Ini" value={stats.hadirHariIni} icon="✅" color="#10b981" />
        <MiniStat label="Terlambat" value={stats.terlambat} icon="⏰" color="#ef4444" />
        <MiniStat label="Device Terkunci" value={stats.locked} icon="🔒" color="#f59e0b" />
      </div>

      {/* TAB */}
      <div style={{ display: 'flex', gap: '8px', padding: '16px 20px 0 20px' }}>
        <button onClick={() => setActiveTab('rekap')} style={{
          flex: 1, padding: '12px', borderRadius: '12px', border: 'none',
          fontWeight: 'bold', cursor: 'pointer', fontSize: '13px',
          backgroundColor: activeTab === 'rekap' ? '#1e4a9e' : 'white',
          color: activeTab === 'rekap' ? 'white' : '#64748b',
          boxShadow: activeTab === 'rekap' ? '0 4px 12px rgba(30,74,158,0.3)' : 'none'
        }}>📋 Rekap Absensi</button>
        <button onClick={() => setActiveTab('karyawan')} style={{
          flex: 1, padding: '12px', borderRadius: '12px', border: 'none',
          fontWeight: 'bold', cursor: 'pointer', fontSize: '13px',
          backgroundColor: activeTab === 'karyawan' ? '#1e4a9e' : 'white',
          color: activeTab === 'karyawan' ? 'white' : '#64748b',
          boxShadow: activeTab === 'karyawan' ? '0 4px 12px rgba(30,74,158,0.3)' : 'none'
        }}>👥 Data Karyawan</button>
      </div>

      {/* SEARCH */}
      <div style={{ padding: '12px 20px 0 20px' }}>
        <input
          type="search" placeholder="🔍 Cari nama atau NIP..."
          value={search} onChange={(e) => setSearch(e.target.value)}
          style={{
            width: '100%', padding: '12px 16px', borderRadius: '12px',
            border: '1px solid #e2e8f0', outline: 'none', fontSize: '13px',
            backgroundColor: 'white', boxSizing: 'border-box'
          }}
        />
      </div>

      {/* KONTEN */}
      <div style={{ padding: '12px 20px 40px 20px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', color: '#64748b', padding: '40px 0' }}>
            <div style={{ width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTopColor: '#2563eb', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
            Memuat data...
          </div>
        ) : (
          <>
            {activeTab === 'rekap' && (
              <div>
                <div style={{ display: 'flex', gap: '10px', marginBottom: '12px', alignItems: 'center' }}>
                  <input
                    type="date" value={filterTanggal}
                    onChange={(e) => setFilterTanggal(e.target.value)}
                    style={{
                      flex: 1, padding: '10px 12px', borderRadius: '10px',
                      border: '1px solid #e2e8f0', fontSize: '12px',
                      backgroundColor: 'white', outline: 'none'
                    }}
                  />
                  <button onClick={exportCSV} style={{
                    padding: '10px 14px', borderRadius: '10px', border: 'none',
                    background: '#10b981', color: 'white', fontWeight: 'bold',
                    fontSize: '12px', cursor: 'pointer', whiteSpace: 'nowrap'
                  }}>⬇️ CSV</button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {filteredAbsensi.length === 0 ? (
                    <div style={{
                      textAlign: 'center', padding: '40px', color: '#94a3b8',
                      background: 'white', borderRadius: '16px', fontSize: '13px'
                    }}>Tidak ada data untuk filter ini</div>
                  ) : filteredAbsensi.map((h, i) => (
                    <div key={i} style={{
                      background: 'white', padding: '14px 16px', borderRadius: '14px',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                      borderLeft: `4px solid ${h.type === 'in' ? '#10b981' : '#ef4444'}`
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                        <span style={{ fontWeight: '700', fontSize: '13px', color: '#1e293b' }}>{h.users?.nama || '-'}</span>
                        <span style={{
                          padding: '3px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: '700',
                          background: h.type === 'in' ? '#d1fae5' : '#fee2e2',
                          color: h.type === 'in' ? '#065f46' : '#991b1b'
                        }}>{h.type === 'in' ? 'MASUK' : 'KELUAR'}</span>
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        {h.users?.nip} · {h.users?.bagian || 'Umum'} · {new Date(h.waktu).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </div>
                      {(h.status_masuk === 'Terlambat' || h.status_pulang === 'Pulang Cepat') && (
                        <div style={{ marginTop: '6px', fontSize: '11px', color: '#ef4444', fontWeight: '600' }}>
                          ⚠️ {h.status_masuk || h.status_pulang}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'karyawan' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {filteredKaryawan.length === 0 ? (
                  <div style={{
                    textAlign: 'center', padding: '40px', color: '#94a3b8',
                    background: 'white', borderRadius: '16px', fontSize: '13px'
                  }}>Tidak ada karyawan ditemukan</div>
                ) : filteredKaryawan.map((u, i) => (
                  <div key={i} style={{
                    background: 'white', padding: '14px 16px', borderRadius: '14px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                    display: 'flex', alignItems: 'center', gap: '12px'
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
                    
                    {/* AREA STATUS & TOMBOL RESET */}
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
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function MiniStat({ label, value, icon, color }) {
  return (
    <div style={{
      background: 'white', padding: '14px', borderRadius: '14px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
        <span style={{ fontSize: '16px' }}>{icon}</span>
        <span style={{ fontSize: '20px', fontWeight: '900', color }}>{value}</span>
      </div>
      <div style={{ fontSize: '10.5px', color: '#64748b', fontWeight: '600' }}>{label}</div>
    </div>
  );
}