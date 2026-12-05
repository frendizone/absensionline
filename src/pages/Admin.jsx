import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';

export default function Admin() {
  const navigate = useNavigate();
  const [role, setRole] = useState('');
  const [activeTab, setActiveTab] = useState('rekap'); // 'rekap' atau 'karyawan'
  
  // State Data
  const [dataAbsensi, setDataAbsensi] = useState([]);
  const [dataKaryawan, setDataKaryawan] = useState([]);
  const [loading, setLoading] = useState(true);

    useEffect(() => {
    // 1. Cek sesi login terlebih dahulu (menunggu sampai siap)
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        alert("Sesi habis, silakan login ulang.");
        return navigate('/');
      }

      // 2. Jika ada sesi, ambil data profilnya
      const { data: profile } = await supabase
        .from('users')
        .select('role')
        .eq('id', session.user.id)
        .single();
      
      // 3. Validasi apakah dia Admin/HR
      if (profile?.role !== 'admin' && profile?.role !== 'hr') {
        alert("Akses Ditolak! Anda bukan Admin.");
        return navigate('/dashboard');
      }
      
      setRole(profile.role);
      fetchData();
    };

    checkSession();

    // Opsional: Pantau jika user tiba-tiba logout
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        navigate('/');
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [navigate]);

  const fetchData = async () => {
    setLoading(true);
    // Ambil data absensi (50 terakhir)
    const { data: absensi } = await supabase
      .from('absensi')
      .select('*, users(nama, nip, bagian)')
      .order('waktu', { ascending: false })
      .limit(50);
      
    // Ambil data karyawan
    const { data: karyawan } = await supabase
      .from('users')
      .select('*')
      .order('nama');

    if (absensi) setDataAbsensi(absensi);
    if (karyawan) setDataKaryawan(karyawan);
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif' }}>
      
      {/* HEADER BIRU */}
      <div style={{ 
        background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', 
        padding: '30px 20px 40px 20px', 
        borderBottomLeftRadius: '24px', 
        borderBottomRightRadius: '24px', 
        color: 'white',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: '900', margin: 0 }}>Dashboard Admin</h1>
          <p style={{ fontSize: '13px', opacity: 0.8, marginTop: '5px' }}>Login sebagai: {role.toUpperCase()}</p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', padding: '8px 12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
            🏠 Beranda
          </button>
          <button onClick={handleLogout} style={{ background: '#ef4444', border: 'none', color: 'white', padding: '8px 12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
            Keluar
          </button>
        </div>
      </div>

      {/* TAB NAVIGASI */}
      <div style={{ display: 'flex', gap: '10px', padding: '20px', marginTop: '-20px', position: 'relative', zIndex: 10 }}>
        <button 
          onClick={() => setActiveTab('rekap')} 
          style={{ flex: 1, padding: '12px', borderRadius: '12px', border: 'none', fontWeight: 'bold', cursor: 'pointer', backgroundColor: activeTab === 'rekap' ? 'white' : '#e2e8f0', color: activeTab === 'rekap' ? '#1e4a9e' : '#64748b', boxShadow: activeTab === 'rekap' ? '0 4px 10px rgba(0,0,0,0.1)' : 'none' }}
        >
          📋 Rekap Absensi
        </button>
        <button 
          onClick={() => setActiveTab('karyawan')} 
          style={{ flex: 1, padding: '12px', borderRadius: '12px', border: 'none', fontWeight: 'bold', cursor: 'pointer', backgroundColor: activeTab === 'karyawan' ? 'white' : '#e2e8f0', color: activeTab === 'karyawan' ? '#1e4a9e' : '#64748b', boxShadow: activeTab === 'karyawan' ? '0 4px 10px rgba(0,0,0,0.1)' : 'none' }}
        >
          👥 Data Karyawan
        </button>
      </div>

      {/* KONTEN */}
      <div style={{ padding: '0 20px 40px 20px' }}>
        {loading ? (
          <p style={{ textAlign: 'center', color: '#64748b' }}>Memuat data...</p>
        ) : (
          <>
            {/* TAB 1: REKAP ABSENSI */}
            {activeTab === 'rekap' && (
              <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '20px', boxShadow: '0 4px 10px rgba(0,0,0,0.05)', overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '600px' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#f8fafc', color: '#475569' }}>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>Waktu</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>Nama / NIP</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>Tipe</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dataAbsensi.length === 0 ? (
                      <tr><td colSpan="4" style={{ textAlign: 'center', padding: '20px', color: '#94a3b8' }}>Belum ada data absensi.</td></tr>
                    ) : (
                      dataAbsensi.map((h, i) => (
                        <tr key={i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '12px' }}>{new Date(h.waktu).toLocaleString("id-ID")}</td>
                          <td style={{ padding: '12px' }}>
                            <strong>{h.users?.nama || '-'}</strong><br/>
                            <span style={{ color: '#64748b', fontSize: '11px' }}>{h.users?.nip || '-'} ({h.users?.bagian || 'Umum'})</span>
                          </td>
                          <td style={{ padding: '12px' }}>
                            <span style={{ 
                              padding: '4px 8px', borderRadius: '20px', fontSize: '11px', fontWeight: 'bold',
                              backgroundColor: h.type === 'in' ? '#d1fae5' : '#fef3c7',
                              color: h.type === 'in' ? '#065f46' : '#92400e'
                            }}>
                              {h.type === 'in' ? 'MASUK' : 'KELUAR'}
                            </span>
                          </td>
                          <td style={{ padding: '12px' }}>
                            {h.status_masuk === 'Terlambat' && <span style={{ color: '#ef4444', fontSize: '11px', fontWeight: 'bold' }}>⚠️ Terlambat</span>}
                            {h.status_pulang === 'Pulang Cepat' && <span style={{ color: '#f59e0b', fontSize: '11px', fontWeight: 'bold' }}>⚠️ Pulang Cepat</span>}
                            {!h.status_masuk && !h.status_pulang && <span style={{ color: '#10b981', fontSize: '11px', fontWeight: 'bold' }}>Tepat Waktu</span>}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB 2: DATA KARYAWAN */}
            {activeTab === 'karyawan' && (
              <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '20px', boxShadow: '0 4px 10px rgba(0,0,0,0.05)', overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '500px' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#f8fafc', color: '#475569' }}>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>NIP</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>Nama</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>Jabatan</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>Bagian</th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>Status HP</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dataKaryawan.map((u, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '12px', fontWeight: 'bold' }}>{u.nip}</td>
                        <td style={{ padding: '12px' }}>{u.nama}</td>
                        <td style={{ padding: '12px', textTransform: 'capitalize' }}>{u.role}</td>
                        <td style={{ padding: '12px' }}>{u.bagian || 'Umum'}</td>
                        <td style={{ padding: '12px' }}>
                          {u.device_id ? (
                            <span style={{ color: '#10b981', fontSize: '11px', fontWeight: 'bold' }}>🔒 Terkunci</span>
                          ) : (
                            <span style={{ color: '#ef4444', fontSize: '11px', fontWeight: 'bold' }}>🔓 Belum Login</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}