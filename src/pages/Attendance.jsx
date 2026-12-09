import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

// Icon Sidik Jari (Fingerprint) SVG
const FingerIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"></path>
    <path d="M14 13.12c0 2.38 0 6.38-1 8.88"></path>
    <path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"></path>
    <path d="M2 12a10 10 0 0 1 18-6"></path>
    <path d="M2 16h.01"></path>
    <path d="M21.8 16c.2-2 .131-5.354 0-6"></path>
    <path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"></path>
    <path d="M8.65 22c.21-.66.45-1.32.57-2"></path>
    <path d="M9 6.8a6 6 0 0 1 9 5.2v2"></path>
  </svg>
);

export default function Attendance() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  
  const [waktu, setWaktu] = useState(new Date());
  const [coords, setCoords] = useState(null);
  const [jarak, setJarak] = useState(null);
  const [lokasiStatus, setLokasiStatus] = useState('Mencari sinyal GPS...');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [status, setStatus] = useState({ in: false, out: false });
  const [riwayatHariIni, setRiwayatHariIni] = useState([]);
  const [showMap, setShowMap] = useState(false);
  
  // State untuk Pengaturan Dinamis
  const [settings, setSettings] = useState({
    lat: -7.5448118,
    lng: 110.8914142,
    radius: 30,
    jamMasuk: '08:00',
    jamPulang: '16:00',
    toleransi: 0,
    nama_kantor: 'Kantor Pusat'
  });

  const initialized = useRef(false);

  useEffect(() => {
    const timer = setInterval(() => setWaktu(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const hitungJarak = (lat1, lon1, targetLat, targetLng) => {
    const R = 6371000;
    const dLat = (targetLat - lat1) * Math.PI / 180;
    const dLon = (targetLng - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) ** 2 + Math.cos(lat1 * Math.PI/180) * Math.cos(targetLat * Math.PI/180) * Math.sin(dLon/2) ** 2;
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)));
  };

  const fetchAbsen = async (uid) => {
    const today = new Date(); today.setHours(0,0,0,0);
    const { data: absen } = await supabase.from('absensi')
      .select('*').eq('uid', uid).gte('waktu', today.toISOString())
      .order('waktu', { ascending: true });
    if (absen) {
      setStatus({ in: absen.some(a => a.type === 'in'), out: absen.some(a => a.type === 'out') });
      setRiwayatHariIni(absen);
    }
  };

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return navigate('/');

      // 1. Ambil Pengaturan dari Database
      let currentSettings = { lat: -7.5448118, lng: 110.8914142, radius: 30, jamMasuk: '08:00', jamPulang: '16:00', toleransi: 0 };
      
      const { data: settingsData } = await supabase.from('app_settings').select('*');
if (settingsData) {
  const map = {};
  settingsData.forEach(item => {
    // SAFE PARSE
    let parsedValue = item.value;
    if (typeof item.value === 'string') {
      try {
        parsedValue = JSON.parse(item.value);
      } catch (e) {
        parsedValue = item.value;
      }
    }
    map[item.key] = parsedValue;
  });
  
  currentSettings = {
    lat: parseFloat(map.lat_kantor) || currentSettings.lat,
    lng: parseFloat(map.lng_kantor) || currentSettings.lng,
    radius: parseInt(map.radius_kantor) || currentSettings.radius,
    jamMasuk: map.jam_masuk_batas || currentSettings.jamMasuk,
    jamPulang: map.jam_pulang_batas || currentSettings.jamPulang,
    toleransi: parseInt(map.toleransi_terlambat) || currentSettings.toleransi,
  };
  setSettings(currentSettings);
}

      await fetchAbsen(session.user.id);

      // 2. Ambil Lokasi GPS
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const posisi = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            setCoords(posisi);
            setLokasiStatus('Lokasi ditemukan');
            setJarak(hitungJarak(posisi.lat, posisi.lng, currentSettings.lat, currentSettings.lng));
            setInitialLoading(false);
          },
          (err) => {
            const msg = err.code === 1 ? 'Izin lokasi ditolak. Aktifkan GPS.' : 'Gagal mendapatkan lokasi.';
            setLokasiStatus('❌ ' + msg);
            setInitialLoading(false);
            showToast(msg, 'error');
          },
          { enableHighAccuracy: true, timeout: 10000 }
        );
      } else {
        setLokasiStatus('❌ Browser tidak mendukung GPS');
        setInitialLoading(false);
      }
    };
    init();
  }, [navigate]);

  const refreshLocation = () => {
    setLokasiStatus('Memperbarui lokasi...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(p); setLokasiStatus('Lokasi ditemukan');
        setJarak(hitungJarak(p.lat, p.lng, settings.lat, settings.lng));
        showToast('Lokasi diperbarui', 'success', 1500);
      },
      () => { setLokasiStatus('❌ Gagal'); showToast('Gagal memperbarui lokasi', 'error'); },
      { enableHighAccuracy: true }
    );
  };

  const handleAbsen = async (type) => {
    if (!coords) return showToast('Lokasi belum ditemukan. Pastikan GPS aktif.', 'warning');
    if (jarak > settings.radius) return showToast(`Anda di luar radius kantor (${jarak} m)`, 'error');

    const now = new Date();
    
    // Parse jam dari settings (format "08:00")
    const [masukH, masukM] = settings.jamMasuk.split(':').map(Number);
    const [pulangH, pulangM] = settings.jamPulang.split(':').map(Number);

    // Validasi Pulang Cepat
    if (type === 'out') {
      const batasMenit = (pulangH * 60) + pulangM;
      const sekarangMenit = (now.getHours() * 60) + now.getMinutes();
      
      if (sekarangMenit < batasMenit) {
        const konfirmasi = confirm(`⚠️ PERINGATAN PULANG CEPAT\n\nSaat ini jam ${now.toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'})}. Jam pulang normal adalah ${settings.jamPulang}.\n\nApakah Anda yakin ingin melakukan Check-Out sekarang?`);
        if (!konfirmasi) return;
      }
    }

    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();

    let statusMasuk = null, statusPulang = null;
    
    if (type === 'in') {
      // Logika Terlambat + Toleransi
      const batasMenit = (masukH * 60) + masukM + settings.toleransi;
      const sekarangMenit = (now.getHours() * 60) + now.getMinutes();
      statusMasuk = sekarangMenit > batasMenit ? 'Terlambat' : 'Tepat Waktu';
    } else {
      // Logika Pulang Cepat
      const batasMenit = (pulangH * 60) + pulangM;
      const sekarangMenit = (now.getHours() * 60) + now.getMinutes();
      statusPulang = sekarangMenit < batasMenit ? 'Pulang Cepat' : 'Normal';
    }

    const { error } = await supabase.from('absensi').insert({
      uid: session.user.id, 
      type, 
      lat: coords.lat, 
      lng: coords.lng,
      jarak, 
      kantor: 'Kantor Pusat', // Bisa dinamis jika ada multi-lokasi
      input_by: 'Karyawan',
      status_masuk: statusMasuk, 
      status_pulang: statusPulang,
    });

    if (error) {
      setLoading(false);
      return showToast('Gagal absen: ' + error.message, 'error');
    }

    await fetchAbsen(session.user.id);
    setLoading(false);
    showToast(`✅ Berhasil ${type === 'in' ? 'Check-In' : 'Check-Out'}!`, 'success');
  };

  const jamStr = waktu.toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const tglStr = waktu.toLocaleDateString("id-ID", { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const inRadius = jarak !== null && jarak <= settings.radius;
  const canIn = !status.in && !loading;
  const canOut = status.in && !status.out && !loading;
  const isDone = status.in && status.out;

  return (
    <div style={{
      minHeight: '100dvh', backgroundColor: '#f8fafc',
      fontFamily: 'Inter, sans-serif', display: 'flex', flexDirection: 'column',
      maxWidth: '480px', margin: '0 auto', position: 'relative', paddingBottom: '24px'
    }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER */}
      <div style={{
        background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)',
        padding: '24px 20px 50px 20px', color: 'white',
        borderBottomLeftRadius: '28px', borderBottomRightRadius: '28px',
        position: 'relative', overflow: 'hidden'
      }}>
        <div style={{ position: 'absolute', top: '-40px', right: '-40px', width: '160px', height: '160px', borderRadius: '50%', background: 'rgba(255,255,255,0.08)' }} />

        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px', position: 'relative' }}>
          <button onClick={() => navigate('/dashboard')} style={{
            background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white',
            width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer',
            display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '18px'
          }}>←</button>
          <h1 style={{ margin: '0 0 0 14px', fontSize: '17px', fontWeight: '700' }}>Absensi Kehadiran</h1>
        </div>

        <p style={{ fontSize: '12px', opacity: 0.8, margin: '0 0 6px 0', position: 'relative' }}>{tglStr}</p>
        <h2 style={{ fontSize: '42px', fontWeight: '900', margin: 0, fontVariantNumeric: 'tabular-nums', letterSpacing: '1px', position: 'relative', lineHeight: 1 }}>
          {jamStr}
        </h2>
      </div>

      {/* STATUS CARD */}
      <div style={{
        backgroundColor: 'white', margin: '-30px 20px 16px 20px', padding: '18px 20px',
        borderRadius: '18px', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        zIndex: 10, position: 'relative'
      }}>
        <div>
          <p style={{ margin: 0, fontSize: '11px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Status Hari Ini</p>
          <p style={{ margin: '4px 0 0 0', fontSize: '17px', fontWeight: '800', color: isDone ? '#10b981' : status.in ? '#f59e0b' : '#ef4444' }}>
            {isDone ? 'Selesai Bekerja' : status.in ? 'Sedang Bekerja' : 'Belum Absen'}
          </p>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          {isDone ? (
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
          ) : status.in ? (
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
          ) : (
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="15" y1="9" x2="9" y2="15"></line>
              <line x1="9" y1="9" x2="15" y2="15"></line>
            </svg>
          )}
        </div>
      </div>

      {/* LOKASI */}
      <div style={{ padding: '0 20px', marginBottom: '16px' }}>
        <div style={{
          backgroundColor: 'white', padding: '16px', borderRadius: '16px',
          display: 'flex', alignItems: 'center', gap: '14px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
          border: `2px solid ${inRadius ? '#d1fae5' : jarak !== null ? '#fee2e2' : '#f1f5f9'}`
        }}>
          <div style={{
            width: '48px', height: '48px',
            backgroundColor: inRadius ? '#d1fae5' : jarak !== null ? '#fee2e2' : '#f1f5f9',
            borderRadius: '14px', display: 'flex', justifyContent: 'center',
            alignItems: 'center', fontSize: '22px', flexShrink: 0,
            animation: initialLoading ? 'pulse 1.5s ease infinite' : 'none'
          }}>
            {initialLoading ? '⏳' : inRadius ? '📍' : '🚫'}
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ margin: 0, fontSize: '13px', fontWeight: '700', color: '#1e293b' }}>{lokasiStatus}</p>
            <p style={{ margin: '3px 0 0 0', fontSize: '12px', color: '#64748b' }}>
              {jarak !== null ? (
                inRadius
                  ? <span style={{ color: '#10b981', fontWeight: '700' }}>Di dalam radius · {jarak} m</span>
                  : <span style={{ color: '#ef4444', fontWeight: '700' }}>Di luar radius · {jarak} m</span>
              ) : 'Menghitung jarak...'}
            </p>
          </div>
          <button onClick={refreshLocation} disabled={initialLoading} style={{
            background: '#eff6ff', border: 'none', color: '#2563eb',
            width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer',
            fontSize: '16px', flexShrink: 0, opacity: initialLoading ? 0.5 : 1
          }}>🔄</button>
        </div>
        <button onClick={() => setShowMap(!showMap)} style={{
          marginTop: '8px', background: 'none', border: 'none',
          color: '#3b82f6', fontSize: '12px', fontWeight: '600',
          cursor: 'pointer', padding: '6px 0', width: '100%'
        }}>{showMap ? '▼ Sembunyikan peta' : '▶ Lihat peta lokasi'}</button>
        {showMap && coords && (
          <div style={{ marginTop: '8px', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
            <iframe
              title="Lokasi" width="100%" height="220" style={{ border: 0, display: 'block' }}
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${settings.lng-0.003}%2C${settings.lat-0.003}%2C${settings.lng+0.003}%2C${settings.lat+0.003}&layer=mapnik&marker=${coords.lat}%2C${coords.lng}`}
            />
          </div>
        )}
      </div>

      {/* TOMBOL AKSI */}
      <div style={{ padding: '0 20px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        {!isDone && (
          <>
            {!status.in && (
              <AbsenButton
                onClick={() => handleAbsen('in')}
                disabled={!canIn || !inRadius}
                loading={loading}
                label="Check-In Sekarang"
                color="#10b981"
                shadow="0 10px 25px rgba(16,185,129,0.35)"
                icon={<FingerIcon />}
              />
            )}
            {status.in && !status.out && (
              <AbsenButton
                onClick={() => handleAbsen('out')}
                disabled={!canOut || !inRadius}
                loading={loading}
                label="Check-Out Sekarang"
                color="#ef4444"
                shadow="0 10px 25px rgba(239,68,68,0.35)"
                icon={<FingerIcon />}
              />
            )}
          </>
        )}
        
        {isDone && (
          <div style={{
            textAlign: 'center', color: '#64748b', padding: '24px',
            background: 'white', borderRadius: '18px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
            display: 'flex', flexDirection: 'column', alignItems: 'center'
          }}>
            <div style={{ 
              width: '64px', height: '64px', borderRadius: '50%', background: '#ecfdf5', 
              display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '16px' 
            }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            </div>
            <p style={{ fontWeight: '800', margin: 0, color: '#1e293b', fontSize: '16px' }}>Absensi selesai untuk hari ini</p>
            <p style={{ fontSize: '12px', marginTop: '6px', color: '#94a3b8' }}>Terima kasih atas kerja keras Anda!</p>
          </div>
        )}
        
        {!inRadius && jarak !== null && !isDone && (
          <p style={{
            textAlign: 'center', fontSize: '12px', color: '#ef4444',
            marginTop: '12px', fontWeight: '600'
          }}>⚠️ Tombol nonaktif — Anda berada di luar area kantor</p>
        )}
      </div>

      {/* RIWAYAT */}
      {riwayatHariIni.length > 0 && (
        <div style={{ padding: '16px 20px 0 20px' }}>
          <h3 style={{ fontSize: '13px', fontWeight: '700', color: '#475569', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Riwayat Hari Ini</h3>
          {riwayatHariIni.map((r, i) => (
            <div key={i} style={{
              backgroundColor: 'white', padding: '12px 16px', borderRadius: '14px',
              marginBottom: '8px', display: 'flex', justifyContent: 'space-between',
              alignItems: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
              border: `1px solid ${r.type === 'in' ? '#d1fae5' : '#fee2e2'}`
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '32px', height: '32px', borderRadius: '50%',
                  background: r.type === 'in' ? '#d1fae5' : '#fee2e2',
                  display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '14px'
                }}>{r.type === 'in' ? '✅' : '🏁'}</div>
                <div>
                  <span style={{ fontSize: '13px', fontWeight: '700', color: '#1e293b', display: 'block' }}>
                    {r.type === 'in' ? 'Check-In' : 'Check-Out'}
                  </span>
                  {(r.status_masuk === 'Terlambat' || r.status_pulang === 'Pulang Cepat') && (
                    <span style={{ fontSize: '10px', color: '#ef4444', fontWeight: '600' }}>⚠️ {r.status_masuk || r.status_pulang}</span>
                  )}
                </div>
              </div>
              <span style={{ fontSize: '13px', color: '#64748b', fontWeight: '600' }}>
                {new Date(r.waktu).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AbsenButton({ onClick, disabled, loading, label, color, shadow, icon }) {
  return (
    <button
      onClick={onClick} disabled={disabled}
      style={{
        width: '100%', padding: '20px', borderRadius: '20px', border: 'none',
        backgroundColor: disabled ? '#94a3b8' : color,
        color: 'white', fontSize: '17px', fontWeight: '800',
        cursor: disabled ? 'not-allowed' : 'pointer',
        boxShadow: disabled ? 'none' : shadow,
        display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px',
        transition: 'transform 0.1s',
        opacity: disabled ? 0.7 : 1
      }}
      onMouseDown={(e) => !disabled && (e.currentTarget.style.transform = 'scale(0.97)')}
      onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
      onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
    >
      {loading ? (
        <div style={{ width: '22px', height: '22px', border: '3px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      ) : icon}
      {loading ? 'Memproses...' : label}
    </button>
  );
}