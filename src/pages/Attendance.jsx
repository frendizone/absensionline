import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';

export default function Attendance() {
  const navigate = useNavigate();
  const [locationStatus, setLocationStatus] = useState('Mengambil lokasi...');
  const [coords, setCoords] = useState(null);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setLocationStatus('✅ Lokasi ditemukan');
        },
        (err) => {
          setLocationStatus('❌ Gagal mengambil lokasi. Izinkan GPS.');
        }
      );
    } else {
      setLocationStatus('❌ Browser tidak mendukung GPS');
    }
  }, []);

  const handleAbsen = async (type) => {
    if (!coords) return alert("Tunggu lokasi terdeteksi!");
    
    // Simpan ke Supabase (Contoh Sederhana)
    const { error } = await supabase.from('absensi').insert({
      uid: (await supabase.auth.getUser()).data.user.id,
      type: type,
      lat: coords.lat,
      lng: coords.lng,
      jarak: 0, // Nanti dihitung dengan rumus Haversine
      kantor: "Kantor Pusat"
    });

    if (error) alert("Gagal absen: " + error.message);
    else alert(`✅ Berhasil ${type === 'in' ? 'Check-In' : 'Check-Out'}!`);
  };

  return (
    <div style={{ padding: '20px', backgroundColor: '#f3f4f6', minHeight: '100vh' }}>
      <button onClick={() => navigate('/dashboard')} style={{ background: 'none', border: 'none', color: '#3b82f6', fontWeight: 'bold', marginBottom: '20px', cursor: 'pointer' }}>
        ⬅️ Kembali ke Menu
      </button>

      <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '16px', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '10px' }}>Status Lokasi</h2>
        <p>{locationStatus}</p>
        {coords && <p style={{ fontSize: '12px', color: 'gray' }}>Lat: {coords.lat}, Lng: {coords.lng}</p>}
      </div>

      <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '16px' }}>
        <button onClick={() => handleAbsen('in')} style={{ width: '100%', padding: '15px', backgroundColor: '#10b981', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold', marginBottom: '10px', cursor: 'pointer' }}>
          ✅ Check-In
        </button>
        <button onClick={() => handleAbsen('out')} style={{ width: '100%', padding: '15px', backgroundColor: '#ef4444', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer' }}>
          🚪 Check-Out
        </button>
      </div>
    </div>
  );
}