import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useNavigate } from 'react-router-dom';
import { useToast, ToastContainer } from '../components/Toast';
import { getDeviceId } from '../lib/deviceId';

export default function Login() {
  const [nip, setNip] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState('');
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();

  useEffect(() => {
    const savedNip = localStorage.getItem('remembered_nip');
    if (savedNip) { setNip(savedNip); setRemember(true); }
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!nip || !password) return showToast('NIP dan password wajib diisi', 'warning');
    setLoading(true);

    const email = `${nip.trim()}@agungtex.com`;
    
    // 1. PROSES AUTENTIKASI SUPABASE
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email, password });

    if (authError) {
      setLoading(false);
      return showToast('NIP atau password salah', 'error');
    }

    // 2. AMBIL DATA PROFIL UNTUK CEK ROLE DAN DEVICE ID
    const { data: userProfile, error: profileError } = await supabase
      .from('users')
      .select('role, device_id')
      .eq('id', authData.user.id)
      .single();

    if (profileError) {
      await supabase.auth.signOut();
      setLoading(false);
      return showToast('Gagal memverifikasi data pengguna.', 'error');
    }

    // 3. VALIDASI DEVICE ID (1 AKUN 1 DEVICE & 1 DEVICE 1 AKUN)
    const isAdmin = userProfile.role === 'admin';

    if (!isAdmin) {
      const currentDeviceId = getDeviceId();

      // --- CEK ARAH 1: Apakah AKUN INI sudah terikat di DEVICE LAIN? ---
      if (userProfile.device_id) {
        if (userProfile.device_id !== currentDeviceId) {
          await supabase.auth.signOut();
          setLoading(false);
          return showToast('❌ Akun ini sudah terikat di perangkat lain. Hubungi Admin.', 'error', 5000);
        }
      } 
      // --- CEK ARAH 2: Apakah DEVICE INI sudah terikat ke AKUN LAIN? ---
      else {
        // Cari apakah ada user lain di database yang menggunakan device_id ini
        const { data: existingDevice, error: deviceError } = await supabase
          .from('users')
          .select('nama, nip')
          .eq('device_id', currentDeviceId)
          .neq('id', authData.user.id) // Kecualikan user yang sedang login
          .maybeSingle();

        if (deviceError) {
          await supabase.auth.signOut();
          setLoading(false);
          return showToast('Gagal memverifikasi perangkat.', 'error');
        }

        if (existingDevice) {
          // Jika device ini ternyata milik user lain, tolak login
          await supabase.auth.signOut();
          setLoading(false);
          return showToast(`❌ Perangkat ini sudah terdaftar untuk akun lain (${existingDevice.nama}). Gunakan perangkat Anda sendiri.`, 'error', 6000);
        }

        // Jika aman, ikat device ini ke akun user B
        const { error: updateError } = await supabase
          .from('users')
          .update({ device_id: currentDeviceId })
          .eq('id', authData.user.id);
          
        if (updateError) {
          await supabase.auth.signOut();
          setLoading(false);
          return showToast('Gagal mengikat perangkat.', 'error');
        }
      }
    }

    // 4. LOGIN BERHASIL
    if (remember) localStorage.setItem('remembered_nip', nip.trim());
    else localStorage.removeItem('remembered_nip');

    setLoading(false);
    showToast('Login berhasil!', 'success', 1500);
    setTimeout(() => navigate('/dashboard'), 500);
  };

  const inputStyle = (field) => ({
    width: '100%', padding: '15px 16px', borderRadius: '14px',
    border: `2px solid ${focused === field ? '#2563eb' : '#e2e8f0'}`,
    outline: 'none', fontSize: '15px', backgroundColor: '#fff',
    boxSizing: 'border-box', transition: 'all 0.2s ease',
    boxShadow: focused === field ? '0 0 0 4px rgba(37,99,235,0.1)' : 'none',
  });

  return (
    <div style={{
      minHeight: '100dvh', width: '100%', background: 'linear-gradient(180deg, #eff6ff 0%, #f8fafc 100%)',
      display: 'flex', flexDirection: 'column', justifyContent: 'center',
      alignItems: 'center', padding: '24px', fontFamily: 'Inter, sans-serif',
      boxSizing: 'border-box', position: 'relative', overflow: 'hidden'
    }}>
      <ToastContainer toasts={toasts} />

      {/* Dekorasi blur */}
      <div style={{ position: 'absolute', top: '-80px', right: '-80px', width: '250px', height: '250px', borderRadius: '50%', background: 'rgba(37,99,235,0.15)', filter: 'blur(60px)' }} />
      <div style={{ position: 'absolute', bottom: '-80px', left: '-80px', width: '250px', height: '250px', borderRadius: '50%', background: 'rgba(16,185,129,0.15)', filter: 'blur(60px)' }} />

      <div className="slide-up" style={{
        width: '100%', maxWidth: '380px', backgroundColor: 'rgba(255,255,255,0.95)',
        padding: '32px 24px', borderRadius: '28px',
        boxShadow: '0 20px 50px -12px rgba(0,0,0,0.15)',
        backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.8)',
        position: 'relative', zIndex: 1
      }}>
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            display: 'inline-flex', background: 'linear-gradient(135deg, #2563eb, #1e40af)',
            padding: '18px', borderRadius: '20px', marginBottom: '16px',
            boxShadow: '0 10px 25px rgba(37,99,235,0.35)'
          }}>
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
          </div>
          <h1 style={{ fontSize: '24px', fontWeight: '900', color: '#0f172a', margin: 0, letterSpacing: '-0.5px' }}>
            Absensi Online
          </h1>
          <p style={{ fontSize: '14px', color: '#64748b', marginTop: '6px' }}>
            PT Agung Tex — Absensi Presisi
          </p>
        </div>

        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#475569', marginBottom: '8px' }}>
              NIP Karyawan
            </label>
            <input
              type="text" inputMode="numeric" placeholder="Contoh: 2024001"
              value={nip} onChange={(e) => setNip(e.target.value)}
              onFocus={() => setFocused('nip')} onBlur={() => setFocused('')}
              style={inputStyle('nip')}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#475569', marginBottom: '8px' }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPass ? 'text' : 'password'} placeholder="Masukkan password"
                value={password} onChange={(e) => setPassword(e.target.value)}
                onFocus={() => setFocused('pass')} onBlur={() => setFocused('')}
                style={{ ...inputStyle('pass'), paddingRight: '48px' }}
              />
              <button
                type="button" onClick={() => setShowPass(!showPass)}
                style={{
                  position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', cursor: 'pointer', padding: '6px',
                  color: '#64748b', fontSize: '16px'
                }}
              >
                {showPass ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#475569', cursor: 'pointer' }}>
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}
              style={{ width: '16px', height: '16px', accentColor: '#2563eb', cursor: 'pointer' }} />
            Ingat NIP saya
          </label>

          <button
            type="submit" disabled={loading}
            style={{
              background: loading ? '#94a3b8' : 'linear-gradient(135deg, #2563eb, #1e40af)',
              color: 'white', padding: '16px', borderRadius: '14px', border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer', fontWeight: '700',
              fontSize: '16px', marginTop: '4px',
              boxShadow: loading ? 'none' : '0 10px 25px rgba(37,99,235,0.35)',
              transition: 'transform 0.1s',
              display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px'
            }}
            onMouseDown={(e) => !loading && (e.currentTarget.style.transform = 'scale(0.97)')}
            onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
            onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
          >
            {loading && <div style={{ width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.4)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />}
            {loading ? 'Memproses...' : 'Masuk Sistem'}
          </button>
        </form>

        <div style={{ marginTop: '20px', padding: '12px', background: '#f0f9ff', borderRadius: '12px', border: '1px solid #bae6fd' }}>
          <p style={{ fontSize: '11.5px', color: '#0369a1', margin: 0, textAlign: 'center', lineHeight: 1.5 }}>
            📍 Pastikan GPS aktif & berada di area kantor saat absen
          </p>
        </div>
      </div>

      <p style={{ marginTop: '24px', fontSize: '12px', color: '#94a3b8', position: 'relative', zIndex: 1 }}>
        © {new Date().getFullYear()} PT Agung Tex
      </p>
    </div>
  );
}