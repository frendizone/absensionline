import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function AdminManajemenShift() {
  const navigate = useNavigate();

  const menuItems = [
    {
      title: 'Master Shift',
      desc: 'Membuat shift pagi, sore, malam, jam masuk dan pulang (termasuk lintas hari).',
      icon: '📅',
      color: '#eff6ff',
      iconColor: '#2563eb',
      path: '/admin/shift/master' // Mengarah ke halaman yang sudah kita buat sebelumnya
    },
    {
      title: 'Group / Tim Shift',
      desc: 'Membuat kelompok A, B, C berdasarkan departemen atau bagian produksi.',
      icon: '👥',
      color: '#ecfdf5',
      iconColor: '#10b981',
      path: '/admin/shift/group'
    },
    {
      title: 'Shift Scheduling',
      desc: 'Menentukan jadwal kerja setiap karyawan berdasarkan tanggal.',
      icon: '🗓️',
      color: '#fffbeb',
      iconColor: '#f59e0b',
      path: '/admin/shift/scheduling' // Sementara diarahkan ke sini, atau buat file baru
    },
    {
      title: 'Rotasi Shift',
      desc: 'Mengatur perpindahan shift otomatis mingguan atau bulanan.',
      icon: '🔄',
      color: '#f5f3ff',
      iconColor: '#8b5cf6',
      path: '#'
    },
    {
      title: 'Monitoring Absensi',
      desc: 'Memantau kehadiran berdasarkan shift yang sudah ditentukan.',
      icon: '📋',
      color: '#f0f9ff',
      iconColor: '#0ea5e9',
      path: '/admin/rekap'
    },
    {
      title: 'Hari Libur',
      desc: 'Pengaturan libur mingguan dan hari libur nasional.',
      icon: '🏖️',
      color: '#fef2f2',
      iconColor: '#ef4444',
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
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Pusat pengaturan jadwal & tim</p>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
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