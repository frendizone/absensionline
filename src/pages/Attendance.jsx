import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Attendance() {
  const [locationStatus, setLocationStatus] = useState('Mengambil lokasi...');
  const navigate = useNavigate();

  useEffect(() => {
    // Logika GPS diletakkan di sini saat komponen dimuat
    navigator.geolocation.getCurrentPosition(
      (pos) => setLocationStatus(`Lat: ${pos.coords.latitude}, Lng: ${pos.coords.longitude}`),
      (err) => setLocationStatus('Gagal ambil lokasi')
    );
  }, []);

  const handleAbsen = async (type) => {
    // Logika simpan ke Supabase (sama seperti app.js sebelumnya)
    // ...
    alert(`Berhasil ${type}`);
  };

  return (
    <div className="p-4 bg-gray-50 min-h-screen">
      <button onClick={() => navigate('/dashboard')} className="flex items-center text-blue-600 mb-4 font-semibold">
        <ArrowLeft size={16} className="mr-2" /> Kembali ke Menu
      </button>

      <div className="bg-white p-5 rounded-2xl shadow-sm mb-4">
        <h2 className="font-bold mb-2">Status Lokasi</h2>
        <p className="text-sm">{locationStatus}</p>
      </div>

      <div className="bg-white p-5 rounded-2xl shadow-sm space-y-3">
        <button onClick={() => handleAbsen('in')} className="w-full bg-green-500 text-white p-4 rounded-xl font-bold">
          ✅ Check-In
        </button>
        <button onClick={() => handleAbsen('out')} className="w-full bg-red-500 text-white p-4 rounded-xl font-bold">
          🚪 Check-Out
        </button>
      </div>
    </div>
  );
}