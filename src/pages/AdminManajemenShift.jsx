import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';

export default function AdminManajemenShift() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [shiftStats, setShiftStats] = useState([]);

  useEffect(() => {
    fetchShiftStats();
  }, []);

  const fetchShiftStats = async () => {
    setLoading(true);
    // Ambil semua master shift
    const { data: shifts } = await supabase.from('master_shift').select('id, nama_shift');
    // Ambil semua user beserta default_shift_id nya
    const { data: users } = await supabase.from('users').select('default_shift_id');

    if (shifts && users) {
      // Hitung jumlah karyawan per shift
      const stats = shifts.map(shift => {
        const count = users.filter(u => u.default_shift_id === shift.id).length;
        return { ...shift, count };
      });

      // Hitung juga karyawan yang belum punya shift default
      const unassignedCount = users.filter(u => !u.default_shift_id).length;
      if (unassignedCount > 0) {
        stats.push({ id: 'none', nama_shift: 'Belum Diatur', count: unassignedCount });
      }

      // Urutkan dari yang terbanyak
      stats.sort((a, b) => b.count - a.count);
      setShiftStats(stats);
    }
    setLoading(false);
  };

  const menuItems = [
    {
      title: '1. Master Shift',
      desc: 'Definisi shift pagi, sore, malam, jam masuk, pulang, dan istirahat.',
      icon: '⏱️',
      color: '#eff6ff',
      path: '/admin/shift/master'
    },
    {
      title: '2. Employee Fixed Shift',
      desc: 'Penentuan shift tetap berdasarkan karyawan, departemen, atau kelompok.',
      icon: '👥',
      color: '#ecfdf5',
      path: '/admin/shift/fixed'
    },
    {
      title: '3. Shift Scheduling',
      desc: 'Jadwal khusus berdasarkan tanggal, termasuk pertukaran dan perubahan shift.',
      icon: '📅',
      color: '#fffbeb',
      path: '/admin/shift/scheduling'
    },
    {
      title: '4. Shift Rotation',
      desc: 'Pengaturan rotasi shift otomatis berdasarkan periode.',
      icon: '🔄',
      color: '#f5f3ff',
      path: '#'
    }
  ];

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      
      {/* HEADER */}
      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Manajemen Shift</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Pusat pengaturan jadwal</p>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        
        {/* CARD STATISTIK SHIFT (Rekomendasi Penempatan) */}
        <div style={{ marginBottom: '24px' }}>
          <h3 style={{ fontSize: '13px', fontWeight: '700', color: '#475569', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Sebaran Karyawan per Shift</h3>
          
          {loading ? (
            <div style={{ fontSize: '12px', color: '#94a3b8' }}>Memuat data...</div>
          ) : (
            <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '8px', scrollbarWidth: 'none' }}>
              {shiftStats.length === 0 ? (
                <div style={{ fontSize: '12px', color: '#94a3b8' }}>Belum ada data shift.</div>
              ) : shiftStats.map((s, idx) => (
                <div key={idx} style={{ 
                  flex: '0 0 auto', minWidth: '120px', background: 'white', padding: '16px', 
                  borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', 
                  borderLeft: `4px solid ${s.id === 'none' ? '#94a3b8' : '#3b82f6'}` 
                }}>
                  <div style={{ fontSize: '24px', fontWeight: '900', color: '#1e293b' }}>{s.count}</div>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '600', marginTop: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {s.nama_shift}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* MENU LIST */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {menuItems.map((item, idx) => (
            <div 
              key={idx} 
              onClick={() => item.path !== '#' && navigate(item.path)}
              style={{ 
                background: 'white', padding: '16px', borderRadius: '16px', 
                boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', gap: '16px',
                cursor: item.path !== '#' ? 'pointer' : 'not-allowed', opacity: item.path !== '#' ? 1 : 0.6
              }}
            >
              <div style={{ 
                width: '48px', height: '48px', borderRadius: '12px', 
                background: item.color, display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '24px' 
              }}>
                {item.icon}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '14px', fontWeight: '800', color: '#1e293b' }}>{item.title}</div>
                <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px', lineHeight: 1.4 }}>{item.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}