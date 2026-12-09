import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function AdminSettings() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);

  const [form, setForm] = useState({
    jam_masuk_batas: '08:00',
    jam_pulang_batas: '16:00',
    radius_kantor: 30,
    toleransi_terlambat: 0,
    lat_kantor: '-7.5448118',
    lng_kantor: '110.8914142'
  });

  // 1. Ambil Data dari Supabase
  useEffect(() => {
    const fetchSettings = async () => {
      setLoading(true);
      const { data, error } = await supabase.from('app_settings').select('*');
      
      if (!error && data) {
        const settingsMap = {};
        data.forEach(item => {
          let parsedValue = item.value;
          if (typeof item.value === 'string') {
            try { parsedValue = JSON.parse(item.value); } catch (e) { parsedValue = item.value; }
          }
          settingsMap[item.key] = parsedValue;
        });
        
        setForm(prev => ({ ...prev, ...settingsMap }));
      }
      setLoading(false);
    };
    fetchSettings();
  }, []);

  // 2. Load Leaflet secara Dinamis & Inisialisasi Peta
  useEffect(() => {
    if (loading) return;

    const loadLeaflet = async () => {
      // Jika Leaflet belum ada di window, muat CSS & JS-nya
      if (!window.L) {
        // Load CSS
        if (!document.getElementById('leaflet-css')) {
          const link = document.createElement('link');
          link.id = 'leaflet-css';
          link.rel = 'stylesheet';
          link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
          document.head.appendChild(link);
        }

        // Load JS
        if (!document.getElementById('leaflet-js')) {
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.id = 'leaflet-js';
            script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
          });
        }
      }

      // Jeda sebentar agar div container selesai dirender oleh React
      setTimeout(() => {
        if (!mapContainerRef.current || !window.L) return;

        const lat = parseFloat(form.lat_kantor) || -7.5448118;
        const lng = parseFloat(form.lng_kantor) || 110.8914142;

        // Bersihkan instance lama jika ada
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
        }

        // Inisialisasi Peta
        mapInstanceRef.current = window.L.map(mapContainerRef.current).setView([lat, lng], 16);
        
        window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap'
        }).addTo(mapInstanceRef.current);

        // Tambah Pin
        markerRef.current = window.L.marker([lat, lng], { draggable: true }).addTo(mapInstanceRef.current);

        // Event Pin Digeser
        markerRef.current.on('dragend', function () {
          const position = markerRef.current.getLatLng();
          setForm(prev => ({
            ...prev,
            lat_kantor: position.lat.toString(),
            lng_kantor: position.lng.toString()
          }));
        });

        // Event Peta Diklik
        mapInstanceRef.current.on('click', function (e) {
          const { lat, lng } = e.latlng;
          markerRef.current.setLatLng([lat, lng]);
          setForm(prev => ({
            ...prev,
            lat_kantor: lat.toString(),
            lng_kantor: lng.toString()
          }));
        });

        // Paksa render ulang (kunci agar peta tidak kotak kosong)
        mapInstanceRef.current.invalidateSize();
      }, 300);
    };

    loadLeaflet();

    // Cleanup
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  const handleChange = (key, value) => {
    setForm(prev => ({ ...prev, [key]: value }));
  };

  const handleCoordinateChange = (key, value) => {
    handleChange(key, value);
    if (mapInstanceRef.current && markerRef.current) {
      const lat = key === 'lat_kantor' ? parseFloat(value) : parseFloat(form.lat_kantor);
      const lng = key === 'lng_kantor' ? parseFloat(value) : parseFloat(form.lng_kantor);
      if (!isNaN(lat) && !isNaN(lng)) {
        markerRef.current.setLatLng([lat, lng]);
        mapInstanceRef.current.panTo([lat, lng]);
      }
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);

    const payload = [
      { key: 'jam_masuk_batas', value: JSON.stringify(form.jam_masuk_batas) },
      { key: 'jam_pulang_batas', value: JSON.stringify(form.jam_pulang_batas) },
      { key: 'radius_kantor', value: JSON.stringify(Number(form.radius_kantor)) },
      { key: 'toleransi_terlambat', value: JSON.stringify(Number(form.toleransi_terlambat)) },
      { key: 'lat_kantor', value: JSON.stringify(form.lat_kantor) },
      { key: 'lng_kantor', value: JSON.stringify(form.lng_kantor) }
    ];

    const { error } = await supabase.from('app_settings').upsert(payload, { onConflict: 'key' });

    setSaving(false);
    if (error) showToast('Gagal menyimpan pengaturan: ' + error.message, 'error');
    else showToast('Pengaturan aplikasi berhasil disimpan!', 'success');
  };

  const handleBackup = async () => {
    if (!confirm('Download backup data aplikasi? (Hanya mengambil sampel 1000 data absensi terakhir)')) return;
    setSaving(true);
    try {
      const { data: users } = await supabase.from('users').select('*');
      const { data: shifts } = await supabase.from('master_shift').select('*');
      const { data: absensi } = await supabase.from('absensi').select('*').limit(1000).order('waktu', { ascending: false });
      
      const backupData = { exported_at: new Date().toISOString(), users, master_shift: shifts, absensi_sample: absensi };
      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `backup_absensi_${new Date().toISOString().split('T')[0]}.json`; a.click();
      URL.revokeObjectURL(url);
      showToast('Backup berhasil diunduh', 'success');
    } catch (err) {
      showToast('Gagal backup: ' + err.message, 'error');
    }
    setSaving(false);
  };

  if (loading) return <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>Memuat data...</div>;

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />

      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Pengaturan Aplikasi</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Konfigurasi absensi & sistem</p>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        <form onSubmit={handleSave} style={{ background: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', marginBottom: '20px' }}>
          <h3 style={{ fontSize: '13px', fontWeight: '800', color: '#1e293b', margin: '0 0 16px 0', borderBottom: '1px solid #f1f5f9', paddingBottom: '8px' }}>⏱️ Aturan Waktu</h3>
          
          <div style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Batas Jam Masuk</label>
              <input type="time" value={form.jam_masuk_batas} onChange={e => handleChange('jam_masuk_batas', e.target.value)} style={inputStyle} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Batas Jam Pulang</label>
              <input type="time" value={form.jam_pulang_batas} onChange={e => handleChange('jam_pulang_batas', e.target.value)} style={inputStyle} />
            </div>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label style={labelStyle}>Toleransi Keterlambatan (Menit)</label>
            <input type="number" min="0" value={form.toleransi_terlambat} onChange={e => handleChange('toleransi_terlambat', e.target.value)} style={inputStyle} />
          </div>

          <h3 style={{ fontSize: '13px', fontWeight: '800', color: '#1e293b', margin: '0 0 16px 0', borderBottom: '1px solid #f1f5f9', paddingBottom: '8px' }}>📍 Lokasi Kantor (Peta)</h3>
          
          <div style={{ marginBottom: '16px' }}>
            <label style={labelStyle}>Radius Maksimal (Meter)</label>
            <input type="number" value={form.radius_kantor} onChange={e => handleChange('radius_kantor', e.target.value)} style={inputStyle} />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={labelStyle}>Geser Pin atau Klik Peta untuk Set Lokasi:</label>
            {/* CONTAINER PETA */}
            <div 
              ref={mapContainerRef} 
              style={{ width: '100%', height: '250px', borderRadius: '12px', border: '1px solid #cbd5e1', zIndex: 0, position: 'relative' }} 
            />
          </div>

          <div style={{ display: 'flex', gap: '10px', marginBottom: '24px' }}>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Latitude</label>
              <input type="text" value={form.lat_kantor} onChange={e => handleCoordinateChange('lat_kantor', e.target.value)} style={inputStyle} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Longitude</label>
              <input type="text" value={form.lng_kantor} onChange={e => handleCoordinateChange('lng_kantor', e.target.value)} style={inputStyle} />
            </div>
          </div>

          <button type="submit" disabled={saving} style={{ width: '100%', padding: '14px', borderRadius: '10px', border: 'none', background: '#2563eb', color: 'white', fontWeight: 'bold', cursor: saving ? 'not-allowed' : 'pointer', fontSize: '14px' }}>
            {saving ? 'Menyimpan...' : '💾 Simpan Pengaturan'}
          </button>
        </form>

        <div style={{ background: '#fffbeb', padding: '20px', borderRadius: '16px', border: '1px solid #fde68a' }}>
          <h3 style={{ fontSize: '13px', fontWeight: '800', color: '#92400e', margin: '0 0 8px 0' }}>💾 Backup Data Manual</h3>
          <p style={{ fontSize: '11px', color: '#b45309', marginBottom: '16px', lineHeight: 1.5 }}>
            Unduh sampel data (Karyawan, Master Shift, & 1000 Absensi terakhir) dalam format JSON. Lakukan backup secara berkala.
          </p>
          <button type="button" onClick={handleBackup} disabled={saving} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: 'none', background: '#f59e0b', color: 'white', fontWeight: 'bold', fontSize: '12px', cursor: saving ? 'not-allowed' : 'pointer' }}>
            ⬇️ Unduh Backup Data
          </button>
        </div>
      </div>
    </div>
  );
}

const labelStyle = { fontSize: '11px', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '4px' };
const inputStyle = { width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none', boxSizing: 'border-box' };