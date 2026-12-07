import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function AdminManajemenShift() {
  const navigate = useNavigate();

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
      
      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Manajemen Shift</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Pusat pengaturan jadwal</p>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        <div style={{ background: 'white', padding: '16px', borderRadius: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: '800', color: '#1e293b', margin: '0 0 8px 0' }}>Schedule & Shift Management</h3>
          <p style={{ fontSize: '12px', color: '#64748b', margin: 0, lineHeight: 1.5 }}>
            • Setiap karyawan mempunyai shift default.<br/>
            • HRD bisa membuat perubahan shift pada tanggal tertentu.<br/>
            • Sistem absensi otomatis membaca jadwal yang berlaku.<br/>
            • Riwayat perubahan shift tetap tersimpan untuk audit.
          </p>
        </div>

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