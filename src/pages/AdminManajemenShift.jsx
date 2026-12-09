import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';

export default function AdminManajemenShift() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  
  // State Data Statistik & Karyawan
  const [shiftStats, setShiftStats] = useState([]);
  const [allUsers, setAllUsers] = useState([]);

  // State untuk Modal Detail Karyawan per Shift
  const [selectedShift, setSelectedShift] = useState(null); // { id, nama_shift, count }
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    fetchShiftStats();
  }, []);

  const fetchShiftStats = async () => {
    setLoading(true);
    // Ambil master shift
    const { data: shifts } = await supabase.from('master_shift').select('id, nama_shift');
    // Ambil data user lengkap dengan nama, nip, dan bagian
    const { data: users } = await supabase.from('users').select('id, nama, nip, bagian, jabatan, default_shift_id').eq('is_active', true);
    if (shifts && users) {
      setAllUsers(users);

      // Hitung jumlah karyawan per shift
      const stats = shifts.map(shift => {
        const count = users.filter(u => u.default_shift_id === shift.id).length;
        return { ...shift, count };
      });

      // Hitung yang belum diatur
      const unassignedCount = users.filter(u => !u.default_shift_id).length;
      if (unassignedCount > 0) {
        stats.push({ id: 'none', nama_shift: 'Belum Diatur', count: unassignedCount });
      }

      // Urutkan: yang paling banyak di depan, "Belum Diatur" selalu di urutan kedua (biar gampang dilihat)
      stats.sort((a, b) => {
        if (a.id === 'none') return 1;
        if (b.id === 'none') return -1;
        return b.count - a.count;
      });

      setShiftStats(stats);
    }
    setLoading(false);
  };

  // --- FUNGSI KLIK CARD ---
  const handleCardClick = (shift) => {
    setSelectedShift(shift);
    setShowModal(true);
  };

  // Filter karyawan yang sesuai dengan shift yang diklik
  const karyawanDiShift = useMemo(() => {
    if (!selectedShift) return [];
    if (selectedShift.id === 'none') {
      return allUsers.filter(u => !u.default_shift_id);
    }
    return allUsers.filter(u => u.default_shift_id === selectedShift.id);
  }, [selectedShift, allUsers]);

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
        
        {/* CARD STATISTIK SHIFT */}
        <div style={{ marginBottom: '24px' }}>
          <h3 style={{ fontSize: '13px', fontWeight: '700', color: '#475569', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Sebaran Karyawan per Shift</h3>
          
          {loading ? (
            <div style={{ fontSize: '12px', color: '#94a3b8' }}>Memuat data...</div>
          ) : (
            <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '8px', scrollbarWidth: 'none' }}>
              {shiftStats.length === 0 ? (
                <div style={{ fontSize: '12px', color: '#94a3b8' }}>Belum ada data shift.</div>
              ) : shiftStats.map((s, idx) => (
                <div 
                  key={idx} 
                  onClick={() => handleCardClick(s)}
                  style={{ 
                    flex: '0 0 auto', minWidth: '120px', background: 'white', padding: '16px', 
                    borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', 
                    borderLeft: `4px solid ${s.id === 'none' ? '#94a3b8' : '#3b82f6'}`,
                    cursor: 'pointer', transition: 'transform 0.1s'
                  }}
                  onMouseDown={(e) => e.currentTarget.style.transform = 'scale(0.96)'}
                  onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                >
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

      {/* MODAL DAFTAR KARYAWAN PER SHIFT */}
      {showModal && selectedShift && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 999, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: '380px', borderRadius: '20px', display: 'flex', flexDirection: 'column', maxHeight: '80vh', animation: 'slideUp 0.3s ease' }}>
            
            {/* Modal Header */}
            <div style={{ padding: '20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '16px', fontWeight: '900', color: '#1e293b', margin: 0 }}>
                  {selectedShift.nama_shift}
                </h2>
                <p style={{ fontSize: '12px', color: '#64748b', margin: '2px 0 0 0' }}>
                  {selectedShift.count} Karyawan terdaftar
                </p>
              </div>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#64748b' }}>✕</button>
            </div>

            {/* Modal Body (Scrollable) */}
            <div style={{ padding: '20px', overflowY: 'auto', flex: 1 }}>
              {karyawanDiShift.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: '13px', padding: '20px 0' }}>
                  Tidak ada karyawan di shift ini.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {karyawanDiShift.map((u, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '8px 0', borderBottom: '1px dashed #f1f5f9' }}>
                      <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#eff6ff', color: '#2563eb', display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: '800', fontSize: '14px' }}>
                        {u.nama.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: '700', color: '#1e293b' }}>{u.nama}</div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>{u.nip} · {u.jabatan || u.bagian || 'Umum'}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div style={{ padding: '16px 20px', borderTop: '1px solid #e2e8f0' }}>
              <button onClick={() => setShowModal(false)} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: 'none', background: '#1e293b', color: 'white', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' }}>
                Tutup
              </button>
            </div>
            
          </div>
        </div>
      )}

    </div>
  );
}