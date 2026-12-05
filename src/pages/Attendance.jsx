import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';

// Konfigurasi Kantor (Bisa dipindah ke database nanti)
const KANTOR = {
  lat: -7.5448118, // Ganti dengan koordinat kantor Anda
  lng: 110.8914142,
  radius: 30,    // Dalam meter
  nama: "Kantor Pusat"
};

export default function Attendance() {
  const navigate = useNavigate();
  const [waktu, setWaktu] = useState(new Date());
  const [coords, setCoords] = useState(null);
  const [jarak, setJarak] = useState(null);
  const [lokasiStatus, setLokasiStatus] = useState('Mencari sinyal GPS...');
  const [loading, setLoading] = useState(false);
  
  // Status Absen
  const [status, setStatus] = useState({ in: false, out: false });
  const [riwayatHariIni, setRiwayatHariIni] = useState([]);

  // --- EFEK JAM REALTIME ---
  useEffect(() => {
    const timer = setInterval(() => setWaktu(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // --- EFEK AMBIL DATA & GPS ---
  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return navigate('/');

      // 1. Ambil data absen hari ini
      const today = new Date(); today.setHours(0,0,0,0);
      const { data: absen } = await supabase.from('absensi')
        .select('*')
        .eq('uid', session.user.id)
        .gte('waktu', today.toISOString())
        .order('waktu', { ascending: true });

      if (absen) {
        setStatus({
          in: absen.some(a => a.type === 'in'),
          out: absen.some(a => a.type === 'out')
        });
        setRiwayatHariIni(absen);
      }

      // 2. Ambil GPS
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const posisi = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            setCoords(posisi);
            setLokasiStatus('Lokasi ditemukan');
            hitungJarak(posisi.lat, posisi.lng);
          },
          (err) => setLokasiStatus('❌ Gagal mendapatkan lokasi. Izinkan GPS.'),
          { enableHighAccuracy: true }
        );
      } else {
        setLokasiStatus('❌ Browser tidak mendukung GPS');
      }
    };
    init();
  }, [navigate]);

  // --- FUNGSI HAVERSINE (Hitung Jarak) ---
  const hitungJarak = (lat1, lon1) => {
    const R = 6371000; // Radius bumi dalam meter
    const dLat = (KANTOR.lat - lat1) * Math.PI / 180;
    const dLon = (KANTOR.lng - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(KANTOR.lat * Math.PI / 180) * 
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const jarakMeter = Math.round(R * c);
    setJarak(jarakMeter);
  };

  // --- FUNGSI ABSEN ---
  const handleAbsen = async (type) => {
    if (!coords) return alert("Lokasi belum ditemukan. Pastikan GPS menyala.");
    if (jarak > KANTOR.radius) return alert(`❌ Anda berada di luar radius kantor (${jarak} meter).`);

    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();

    const { error } = await supabase.from('absensi').insert({
      uid: session.user.id,
      type: type,
      lat: coords.lat,
      lng: coords.lng,
      jarak: jarak,
      kantor: KANTOR.nama,
      input_by: 'Karyawan'
    });

    setLoading(false);

    if (error) {
      alert("Gagal absen: " + error.message);
    } else {
      alert(`✅ Berhasil ${type === 'in' ? 'Check-In' : 'Check-Out'}!`);
      // Refresh halaman untuk update status
      window.location.reload(); 
    }
  };

  // Format Tanggal & Jam
  const jamStr = waktu.toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const tglStr = waktu.toLocaleDateString("id-ID", { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div style={{ 
      minHeight: '100dvh', backgroundColor: '#f8fafc', 
      fontFamily: 'Inter, sans-serif', display: 'flex', flexDirection: 'column',
      maxWidth: '480px', margin: '0 auto', position: 'relative'
    }}>
      
      {/* ========================================== */}
      {/* HEADER STATUS                              */}
      {/* ========================================== */}
      <div style={{ 
        background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', 
        padding: '30px 20px', color: 'white', borderBottomLeftRadius: '30px', borderBottomRightRadius: '30px' 
      }}>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px' }}>
          <button onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }}>
            ⬅️ Kembali
          </button>
          <h1 style={{ margin: '0 0 0 15px', fontSize: '18px', fontWeight: 'bold' }}>Absensi Kehadiran</h1>
        </div>

        <p style={{ fontSize: '13px', opacity: 0.8, margin: '0 0 5px 0' }}>{tglStr}</p>
        <h2 style={{ fontSize: '38px', fontWeight: '900', margin: 0, fontVariantNumeric: 'tabular-nums', letterSpacing: '1px' }}>
          {jamStr}
        </h2>
      </div>

      {/* ========================================== */}
      {/* KARTU STATUS                               */}
      {/* ========================================== */}
      <div style={{ 
        backgroundColor: 'white', margin: '-20px 20px 20px 20px', padding: '20px', 
        borderRadius: '20px', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 10
      }}>
        <div>
          <p style={{ margin: 0, fontSize: '12px', color: '#64748b', fontWeight: '600' }}>Status Hari Ini</p>
          <p style={{ margin: '4px 0 0 0', fontSize: '16px', fontWeight: '800', color: status.in && status.out ? '#10b981' : status.in ? '#f59e0b' : '#ef4444' }}>
            {status.in && status.out ? 'Selesai Bekerja' : status.in ? 'Sedang Bekerja' : 'Belum Absen'}
          </p>
        </div>
        <div style={{ fontSize: '32px' }}>
          {status.in && status.out ? '✅' : status.in ? '⏳' : '❌'}
        </div>
      </div>

      {/* ========================================== */}
      {/* INFORMASI LOKASI                           */}
      {/* ========================================== */}
      <div style={{ padding: '0 20px', marginBottom: '20px' }}>
        <div style={{ 
          backgroundColor: 'white', padding: '16px', borderRadius: '16px', 
          display: 'flex', alignItems: 'center', gap: '15px', boxShadow: '0 4px 10px rgba(0,0,0,0.03)' 
        }}>
          <div style={{ 
            width: '45px', height: '45px', backgroundColor: jarak <= KANTOR.radius ? '#d1fae5' : '#fee2e2', 
            borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '20px'
          }}>
            📍
          </div>
          <div>
            <p style={{ margin: 0, fontSize: '13px', fontWeight: '700', color: '#1e293b' }}>{lokasiStatus}</p>
            <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
              {jarak !== null ? (
                jarak <= KANTOR.radius ? (
                  <span style={{ color: '#10b981', fontWeight: 'bold' }}>Di dalam radius ({jarak} m)</span>
                ) : (
                  <span style={{ color: '#ef4444', fontWeight: 'bold' }}>Di luar radius ({jarak} m)</span>
                )
              ) : 'Menghitung jarak...'}
            </p>
          </div>
        </div>
      </div>

      {/* ========================================== */}
      {/* TOMBOL AKSI (CHECK IN / OUT)               */}
      {/* ========================================== */}
      <div style={{ padding: '0 20px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingBottom: '80px' }}>
        {!status.in && (
          <button 
            onClick={() => handleAbsen('in')} 
            disabled={loading || jarak > KANTOR.radius}
            style={{ 
              width: '100%', padding: '20px', borderRadius: '20px', border: 'none', 
              backgroundColor: loading || jarak > KANTOR.radius ? '#94a3b8' : '#10b981', 
              color: 'white', fontSize: '18px', fontWeight: '800', cursor: loading || jarak > KANTOR.radius ? 'not-allowed' : 'pointer',
              boxShadow: '0 10px 20px rgba(16, 185, 129, 0.3)', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px'
            }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
            {loading ? 'Memproses...' : 'Check-In Sekarang'}
          </button>
        )}

        {status.in && !status.out && (
          <button 
            onClick={() => handleAbsen('out')} 
            disabled={loading || jarak > KANTOR.radius}
            style={{ 
              width: '100%', padding: '20px', borderRadius: '20px', border: 'none', 
              backgroundColor: loading || jarak > KANTOR.radius ? '#94a3b8' : '#ef4444', 
              color: 'white', fontSize: '18px', fontWeight: '800', cursor: loading || jarak > KANTOR.radius ? 'not-allowed' : 'pointer',
              boxShadow: '0 10px 20px rgba(239, 68, 68, 0.3)', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px'
            }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
            {loading ? 'Memproses...' : 'Check-Out Sekarang'}
          </button>
        )}

        {status.in && status.out && (
          <div style={{ textAlign: 'center', color: '#64748b', padding: '20px' }}>
            <span style={{ fontSize: '40px' }}>🎉</span>
            <p style={{ fontWeight: 'bold', marginTop: '10px' }}>Anda sudah menyelesaikan absensi hari ini.</p>
          </div>
        )}
      </div>

      {/* ========================================== */}
      {/* RIWAYAT HARI INI                           */}
      {/* ========================================== */}
      {riwayatHariIni.length > 0 && (
        <div style={{ padding: '0 20px 20px 20px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 'bold', color: '#475569', marginBottom: '10px' }}>Riwayat Hari Ini</h3>
          {riwayatHariIni.map((r, i) => (
            <div key={i} style={{ 
              backgroundColor: 'white', padding: '12px 16px', borderRadius: '12px', marginBottom: '8px',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 2px 5px rgba(0,0,0,0.02)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: r.type === 'in' ? '#10b981' : '#ef4444' }}></div>
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#1e293b' }}>{r.type === 'in' ? 'Check-In' : 'Check-Out'}</span>
              </div>
              <span style={{ fontSize: '13px', color: '#64748b', fontWeight: '500' }}>
                {new Date(r.waktu).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
              </span>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}