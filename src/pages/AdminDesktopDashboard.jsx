import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function AdminDesktopDashboard() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState({ nama: 'Admin', nip: '-' });
  
  // States Data
  const [stats, setStats] = useState({
    totalKaryawan: 0,
    hadirHariIni: 0,
    terlambat: 0,
    pendingIzin: 0,
    pendingLembur: 0
  });
  
  const [recentAbsensi, setRecentAbsensi] = useState([]);
  const [pendingApprovals, setPendingApprovals] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return navigate('/');

      // 1. Profil Admin
      const { data: profile } = await supabase.from('users').select('nama, nip').eq('id', session.user.id).single();
      if (profile) setUser(profile);

      const todayStr = new Date().toISOString().split('T')[0];

      // 2. Statistik Utama
      const { count: cKaryawan } = await supabase.from('users').select('*', { count: 'exact', head: true }).eq('is_active', true);
      
      const { data: absenToday } = await supabase.from('absensi')
        .select('*, users(nama, nip, bagian, jabatan)')
        .gte('waktu', `${todayStr}T00:00:00.000Z`)
        .order('waktu', { ascending: false });

      const hadirSet = new Set();
      let terlambat = 0;
      
      (absenToday || []).forEach(h => {
        if (h.type === 'in') hadirSet.add(h.users?.nip);
        if (h.status_masuk === 'Terlambat') terlambat++;
      });

      // 3. Pending Approvals (Izin & Lembur)
      const { count: cIzin } = await supabase.from('izin_cuti').select('*', { count: 'exact', head: true }).or('status_manager.eq.Pending,status_hrd.eq.Pending');
      const { count: cLembur } = await supabase.from('lembur').select('*', { count: 'exact', head: true }).or('status_manager.eq.Pending,status_hrd.eq.Pending');

      setStats({
        totalKaryawan: cKaryawan || 0,
        hadirHariIni: hadirSet.size,
        terlambat: terlambat,
        pendingIzin: cIzin || 0,
        pendingLembur: cLembur || 0
      });

      // 4. Recent Absensi (5 terakhir)
      setRecentAbsensi((absenToday || []).slice(0, 5));

      // 5. Recent Pending Approvals
      const { data: izinData } = await supabase.from('izin_cuti').select('*, users(nama)').eq('status_manager', 'Pending').limit(3);
      const { data: splData } = await supabase.from('spl').select('*, users!spl_created_by_fkey(nama)').eq('status_manager', 'Pending').limit(3);
      
      const combined = [
        ...(izinData || []).map(i => ({ id: i.id, type: 'Izin', user: i.users?.nama, detail: i.jenis, time: i.tanggal_mulai })),
        ...(splData || []).map(s => ({ id: s.id, type: 'Lembur', user: s.users?.nama, detail: 'SPL Lembur', time: s.tanggal }))
      ].sort((a, b) => new Date(b.time) - new Date(a.time));

      setPendingApprovals(combined.slice(0, 5));
      setLoading(false);
    };

    fetchData();
  }, [navigate]);

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: '#64748b' }}>Memuat Dashboard...</div>;

  return (
    <div style={{ padding: '32px', width: '100%', maxWidth: '1200px', margin: '0 auto' }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER SAPAAN */}
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: '0 0 8px 0' }}>
          Selamat Datang, {user.nama}
        </h1>
        <p style={{ fontSize: '14px', color: '#64748b', margin: 0 }}>
          Berikut adalah ringkasan aktivitas perusahaan hari ini.
        </p>
      </div>

      {/* KARTU STATISTIK UTAMA */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px', marginBottom: '32px' }}>
        <StatBox title="Total Karyawan" value={stats.totalKaryawan} icon="👥" color="#3b82f6" desc="Karyawan aktif" />
        <StatBox title="Hadir Hari Ini" value={stats.hadirHariIni} icon="✅" color="#10b981" desc="Sudah Check-In" />
        <StatBox title="Terlambat" value={stats.terlambat} icon="⏰" color="#ef4444" desc="Melewati batas masuk" />
        <StatBox title="Pending Approval" value={stats.pendingIzin + stats.pendingLembur} icon="⏳" color="#f59e0b" desc={`${stats.pendingIzin} Izin, ${stats.pendingLembur} Lembur`} onClick={() => navigate('/admin/approval')} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
        
        {/* KOLOM KIRI: AKTIVITAS ABSENSI TERBARU */}
        <div style={{ background: 'white', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: '800', color: '#1e293b', margin: 0 }}>Aktivitas Absensi Terbaru</h2>
            <button onClick={() => navigate('/admin/rekap')} style={{ background: 'none', border: 'none', color: '#3b82f6', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}>Lihat Semua →</button>
          </div>
          
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b' }}>
              <tr>
                <th style={{ padding: '12px 0', fontWeight: '600' }}>Karyawan</th>
                <th style={{ padding: '12px 0', fontWeight: '600' }}>Jam</th>
                <th style={{ padding: '12px 0', fontWeight: '600' }}>Tipe</th>
                <th style={{ padding: '12px 0', fontWeight: '600' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentAbsensi.length === 0 ? (
                <tr><td colSpan="4" style={{ padding: '20px 0', textAlign: 'center', color: '#94a3b8' }}>Belum ada aktivitas hari ini.</td></tr>
              ) : recentAbsensi.map((a, i) => (
                <tr key={i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '12px 0' }}>
                    <div style={{ fontWeight: '700', color: '#1e293b' }}>{a.users?.nama}</div>
                    <div style={{ fontSize: '11px', color: '#94a3b8' }}>{a.users?.jabatan || a.users?.bagian}</div>
                  </td>
                  <td style={{ padding: '12px 0', fontWeight: '600', color: '#475569' }}>
                    {new Date(a.waktu).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td style={{ padding: '12px 0' }}>
                    <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '700', background: a.type === 'in' ? '#d1fae5' : '#fee2e2', color: a.type === 'in' ? '#065f46' : '#991b1b' }}>
                      {a.type === 'in' ? 'MASUK' : 'KELUAR'}
                    </span>
                  </td>
                  <td style={{ padding: '12px 0' }}>
                    {a.status_masuk === 'Terlambat' ? <span style={{color: '#ef4444', fontWeight: 'bold'}}>Terlambat</span> : <span style={{color: '#10b981'}}>Normal</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* KOLOM KANAN: QUICK ACTIONS & PENDING LIST */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Aksi Cepat */}
          <div style={{ background: 'white', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
            <h2 style={{ fontSize: '16px', fontWeight: '800', color: '#1e293b', margin: '0 0 16px 0' }}>Aksi Cepat</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <QuickButton label="Buat SPL" icon="📝" onClick={() => navigate('/admin/buat-spl')} />
              <QuickButton label="Tambah Karyawan" icon="👤" onClick={() => navigate('/admin/karyawan/tambah')} />
              <QuickButton label="Atur Shift" icon="📅" onClick={() => navigate('/admin/shift')} />
              <QuickButton label="Import Data" icon="📥" onClick={() => navigate('/admin/karyawan/import-export')} />
            </div>
          </div>

          {/* Menunggu Persetujuan */}
          <div style={{ background: 'white', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
            <h2 style={{ fontSize: '16px', fontWeight: '800', color: '#1e293b', margin: '0 0 16px 0' }}>Menunggu Persetujuan</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {pendingApprovals.length === 0 ? (
                <div style={{ fontSize: '13px', color: '#94a3b8', textAlign: 'center', padding: '10px 0' }}>Semua pengajuan sudah diproses.</div>
              ) : pendingApprovals.map((p, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #f1f5f9' }}>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#1e293b' }}>{p.user}</div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>{p.type} - {p.detail}</div>
                  </div>
                  <button onClick={() => navigate('/admin/approval')} style={{ background: '#eff6ff', border: 'none', color: '#2563eb', padding: '6px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}>Review</button>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

// --- KOMPONEN BANTUAN ---
function StatBox({ title, value, icon, color, desc, onClick }) {
  return (
    <div onClick={onClick} style={{ background: 'white', padding: '24px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', cursor: onClick ? 'pointer' : 'default', borderTop: `4px solid ${color}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: '13px', color: '#64748b', fontWeight: '600', marginBottom: '8px' }}>{title}</div>
          <div style={{ fontSize: '32px', fontWeight: '900', color: '#0f172a', lineHeight: 1 }}>{value}</div>
        </div>
        <div style={{ fontSize: '24px', background: `${color}15`, padding: '12px', borderRadius: '12px' }}>{icon}</div>
      </div>
      <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '16px' }}>{desc}</div>
    </div>
  );
}

function QuickButton({ label, icon, onClick }) {
  return (
    <button onClick={onClick} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '16px 8px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', cursor: 'pointer', transition: '0.2s' }} onMouseOver={e => e.currentTarget.style.background = '#f1f5f9'} onMouseOut={e => e.currentTarget.style.background = '#f8fafc'}>
      <span style={{ fontSize: '20px' }}>{icon}</span>
      <span style={{ fontSize: '12px', fontWeight: '700', color: '#475569' }}>{label}</span>
    </button>
  );
}