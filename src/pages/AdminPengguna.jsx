import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function AdminPengguna() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');

  // State Modal Ubah Password
  const [showPassModal, setShowPassModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [passLoading, setPassLoading] = useState(false);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    // Ambil data user lengkap dengan info jabatan dan status aktif
    const { data } = await supabase
      .from('users')
      .select('id, nip, nama, role, device_id, is_active, jabatan, bagian')
      .order('nama');
    
    if (data) setUsers(data);
    setLoading(false);
  };

  const handleResetDevice = async (userId, nama) => {
    if (!confirm(`Reset perangkat untuk ${nama}?\n\nKaryawan akan bisa login di HP baru.`)) return;
    const { error } = await supabase.from('users').update({ device_id: null }).eq('id', userId);
    if (error) showToast('Gagal reset: ' + error.message, 'error');
    else { showToast(`Perangkat ${nama} berhasil di-reset!`, 'success'); fetchData(); }
  };

  // --- FUNGSI UBAH PASSWORD (DIPERBAIKI) ---
  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      return showToast('Password minimal 6 karakter!', 'warning');
    }
    setPassLoading(true);

    try {
      // 1. Ambil session admin secara eksplisit
      const { data: { session }, error: sessionErr } = await supabase.auth.getSession();
      
      if (sessionErr || !session) {
        showToast('Session habis. Silakan login ulang.', 'error');
        setPassLoading(false);
        return;
      }

      console.log('[DEBUG] Session OK. Token:', session.access_token.substring(0, 20) + '...');

      // 2. Panggil Edge Function (BUKAN auth.admin.updateUserById)
      const { data: fnResult, error: fnErr } = await supabase.functions.invoke(
        'admin-update-password',
        {
          body: { user_id: selectedUser.id, password: newPassword },
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        }
      );

      console.log('[DEBUG] Function response:', { fnResult, fnErr });

      setPassLoading(false);

      if (fnErr) {
        showToast('Gagal ubah password: ' + fnErr.message, 'error');
        return;
      }
      if (fnResult?.error) {
        showToast('Gagal ubah password: ' + fnResult.error, 'error');
        return;
      }

      showToast('Password berhasil diubah!', 'success');
      setShowPassModal(false);
      setNewPassword('');
      
    } catch (err) {
      setPassLoading(false);
      console.error('[ERROR]', err);
      showToast('Error: ' + err.message, 'error');
    }
  };

  const filteredUsers = useMemo(() =>
    users.filter(u => !search || u.nama.toLowerCase().includes(search.toLowerCase()) || u.nip.includes(search)),
  [users, search]);

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER */}
      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Akun & Perangkat</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Keamanan login & device</p>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        <input type="search" placeholder="🔍 Cari nama atau NIP..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', marginBottom: '16px', border: '1px solid #e2e8f0', outline: 'none', fontSize: '13px', backgroundColor: 'white', boxSizing: 'border-box' }} />
        
        {loading ? (
           <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>Memuat data...</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {filteredUsers.map((u) => (
              <div key={u.id} style={{ background: 'white', padding: '14px 16px', borderRadius: '14px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', gap: '12px', opacity: u.is_active === false ? 0.7 : 1 }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: u.is_active === false ? 'linear-gradient(135deg, #94a3b8, #64748b)' : 'linear-gradient(135deg, #3b82f6, #1e40af)', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'white', fontWeight: '800', fontSize: '16px', flexShrink: 0 }}>{u.nama?.charAt(0).toUpperCase()}</div>
                
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: '700', fontSize: '13px', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {u.nama}
                    {u.is_active === false && <span style={{ fontSize: '9px', background: '#fee2e2', color: '#991b1b', padding: '2px 6px', borderRadius: '4px', fontWeight: '700' }}>NONAKTIF</span>}
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                    {u.nip} · {u.jabatan || u.bagian || '-'} · <span style={{ textTransform: 'capitalize' }}>{u.role}</span>
                  </div>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                  {/* Tombol Ubah Password */}
                  <button onClick={() => { setSelectedUser(u); setShowPassModal(true); }} title="Ubah Password" style={{ background: '#eff6ff', border: 'none', color: '#2563eb', padding: '6px', borderRadius: '8px', fontSize: '14px', cursor: 'pointer' }}>🔑</button>

                  {/* Status Device & Reset (Sembunyikan tombol reset jika nonaktif) */}
                  <div style={{ padding: '4px 8px', borderRadius: '8px', fontSize: '10px', fontWeight: '700', background: u.device_id ? '#d1fae5' : '#fee2e2', color: u.device_id ? '#065f46' : '#991b1b' }}>{u.device_id ? '🔒' : '🔓'}</div>
                  {u.device_id && u.is_active !== false && (
                    <button onClick={() => handleResetDevice(u.id, u.nama)} style={{ background: '#fee2e2', border: 'none', color: '#ef4444', padding: '4px 8px', borderRadius: '8px', fontSize: '10px', fontWeight: '700', cursor: 'pointer' }}>Reset</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL UBAH PASSWORD */}
      {showPassModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 999, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: '380px', borderRadius: '20px', padding: '24px', animation: 'slideUp 0.3s ease' }}>
            <h2 style={{ fontSize: '18px', fontWeight: '900', color: '#1e293b', margin: '0 0 8px 0' }}>Ubah Password</h2>
            <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '16px' }}>Akun: <b>{selectedUser?.nama}</b> ({selectedUser?.nip})</p>
            
            <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Password Baru</label>
                <input type="text" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Minimal 6 karakter" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px', boxSizing: 'border-box' }} required />
                <p style={{ fontSize: '10px', color: '#94a3b8', marginTop: '4px' }}>*Berikan password baru ini ke karyawan.</p>
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => { setShowPassModal(false); setNewPassword(''); }} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: 'white', color: '#64748b', fontWeight: 'bold', cursor: 'pointer' }}>Batal</button>
                <button type="submit" disabled={passLoading} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: '#2563eb', color: 'white', fontWeight: 'bold', cursor: passLoading ? 'not-allowed' : 'pointer' }}>{passLoading ? 'Menyimpan...' : 'Simpan'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}