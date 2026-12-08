import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import BottomNav from '../components/BottomNav';
import { SkeletonCard, SkeletonStat } from '../components/Skeleton';
import { useToast, ToastContainer } from '../components/Toast';

export default function Dashboard() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [user, setUser] = useState({ nama: 'Karyawan', nip: '-', role: 'staff', bagian: 'Umum' });
  const [waktu, setWaktu] = useState(new Date());
  const [isDark, setIsDark] = useState(localStorage.getItem('theme') === 'dark');
  const [loading, setLoading] = useState(true);

  // State Absensi Karyawan
  const [statusAbsen, setStatusAbsen] = useState({ in: false, out: false });
  const [jamMasuk, setJamMasuk] = useState(null);
  const [jamPulang, setJamPulang] = useState(null);
  const [totalHadir, setTotalHadir] = useState(0);

  // State Statistik Admin
  const [adminStats, setAdminStats] = useState({ totalKaryawan: 0, hadirHariIni: 0, terlambat: 0, locked: 0, pendingApproval: 0 });

  useEffect(() => {
    const timer = setInterval(() => setWaktu(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    document.body.style.backgroundColor = isDark ? '#0f172a' : '#f8fafc';
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    const fetchData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return navigate('/');

      // 1. Ambil Profil User
      const { data: profile } = await supabase.from('users')
        .select('nama, nip, role, bagian').eq('id', session.user.id).single();
      
      if (!profile) return;
      setUser(profile);

      // 2. Jika Karyawan / HR (Non-Admin), ambil data absensi pribadi
      if (profile.role !== 'admin') {
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const { data: absen } = await supabase.from('absensi')
          .select('type, waktu').eq('uid', session.user.id)
          .gte('waktu', today.toISOString())
          .order('waktu', { ascending: true });

        if (absen) {
          const inRec = absen.find(a => a.type === 'in');
          const outRec = absen.find(a => a.type === 'out');
          setStatusAbsen({ in: !!inRec, out: !!outRec });
          setJamMasuk(inRec?.waktu);
          setJamPulang(outRec?.waktu);
        }

        const startMonth = new Date(); startMonth.setDate(1); startMonth.setHours(0, 0, 0, 0);
        const { data: monthly } = await supabase.from('absensi')
          .select('waktu').eq('uid', session.user.id).eq('type', 'in')
          .gte('waktu', startMonth.toISOString());
        const uniqDays = new Set((monthly || []).map(m => new Date(m.waktu).toDateString()));
        setTotalHadir(uniqDays.size);
      } 
      // 3. Jika Admin, ambil data statistik keseluruhan & Pending Approval
      else {
        const todayStr = new Date().toISOString().split('T')[0];
        
        // Total Karyawan
        const { count: countKaryawan } = await supabase.from('users').select('*', { count: 'exact', head: true });
        
        // Data Absensi Hari Ini
        const { data: absensiHariIni } = await supabase.from('absensi')
          .select('*, users(nip)')
          .gte('waktu', `${todayStr}T00:00:00.000Z`);
        
        // Data Terkunci
        const { count: countLocked } = await supabase.from('users').select('*', { count: 'exact', head: true }).not('device_id', 'is', null);

        // Data Pending Approval (Izin + Lembur)
        const { count: countIzin } = await supabase.from('izin_cuti').select('*', { count: 'exact', head: true }).eq('status', 'Pending');
        const { count: countLembur } = await supabase.from('lembur').select('*', { count: 'exact', head: true }).eq('status', 'Pending');

        const hadirSet = new Set();
        let terlambat = 0;
        
        (absensiHariIni || []).forEach(h => {
          if (h.type === 'in') hadirSet.add(h.users?.nip);
          if (h.status_masuk === 'Terlambat') terlambat++;
        });

        setAdminStats({
          totalKaryawan: countKaryawan || 0,
          hadirHariIni: hadirSet.size,
          terlambat: terlambat,
          locked: countLocked || 0,
          pendingApproval: (countIzin || 0) + (countLembur || 0)
        });
      }

      setLoading(false);
    };
    fetchData();
  }, [navigate]);

  const handleLogout = async () => {
    if (!confirm('Yakin ingin keluar?')) return;
    await supabase.auth.signOut();
    navigate('/');
  };

  // --- LOGIKA WAKTU & SAPAAN ---
  const jam = waktu.getHours();
  let sapaan = "Malam";
  if (jam >= 4 && jam < 11) sapaan = "Pagi";
  else if (jam >= 11 && jam < 15) sapaan = "Siang";
  else if (jam >= 15 && jam < 18) sapaan = "Sore";

  const tanggalStr = waktu.toLocaleDateString("id-ID", { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const jamStr = waktu.toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  // --- TEMA WARNA ---
  const isAdmin = user.role === 'admin';
  const isManager = user.role === 'manager' || user.role === 'hr';
  
  const headerGradient = isAdmin 
    ? 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)' 
    : isManager 
      ? 'linear-gradient(135deg, #065f46 0%, #10b981 100%)'
      : 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)';

  const bgApp = isDark ? '#0f172a' : '#f8fafc';
  const bgCard = isDark ? '#1e293b' : '#ffffff';
  const textMain = isDark ? '#f8fafc' : '#1e293b';
  const textMuted = isDark ? '#94a3b8' : '#64748b';
  const shadow = isDark ? '0 4px 6px -1px rgba(0,0,0,0.5)' : '0 4px 12px -2px rgba(0,0,0,0.06)';
  const borderColor = isDark ? '#334155' : '#f1f5f9';

  const statusText = statusAbsen.in && statusAbsen.out ? 'Selesai' : statusAbsen.in ? 'Bekerja' : 'Belum Absen';
  const statusColor = statusAbsen.in && statusAbsen.out ? '#10b981' : statusAbsen.in ? '#f59e0b' : '#ef4444';

  // ==========================================
  // KONFIGURASI MENU BERDASARKAN ROLE
  // ==========================================
  const getMenusForRole = () => {
    if (isAdmin) {
      return [
        { icon: "📋", label: "Rekap", onClick: () => navigate('/admin/rekap') },
        { icon: "👥", label: "Karyawan", onClick: () => navigate('/admin/karyawan') },
        { icon: "🔐", label: "Pengguna", onClick: () => navigate('/admin/pengguna') }, // <-- MENU BARU
        { icon: "✅", label: "Approval", onClick: () => navigate('/admin/approval') },
        { icon: "🗓️", label: "Jadwal", onClick: () => navigate('/admin/shift') },
      ];
    }
    
    if (isManager) {
      return [
        { icon: "⏱️", label: "Absensi", onClick: () => navigate('/attendance') },
        { icon: "📅", label: "Jadwal", onClick: () => navigate('/jadwal') },
        { icon: "✈️", label: "Izin/Cuti", onClick: () => navigate('/izin-cuti') },
        { icon: "🕒", label: "Lembur", onClick: () => navigate('/lembur') },
      ];
    }

    // Default Staff
    return [
      { icon: "⏱️", label: "Absensi", onClick: () => navigate('/attendance') },
      { icon: "📅", label: "Jadwal", onClick: () => navigate('/jadwal') },
      { icon: "✈️", label: "Izin/Cuti", onClick: () => navigate('/izin-cuti') },
      { icon: "🕒", label: "Lembur", onClick: () => navigate('/lembur') },
    ];
  };

  return (
    <div style={{
      maxWidth: '480px', margin: '0 auto', minHeight: '100dvh',
      display: 'flex', flexDirection: 'column',
      backgroundColor: bgApp, fontFamily: 'Inter, sans-serif',
      position: 'relative', paddingBottom: '80px'
    }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER DINAMIS */}
      <div style={{
        background: headerGradient,
        padding: '24px 20px 50px 20px',
        borderBottomLeftRadius: '28px', borderBottomRightRadius: '28px',
        color: 'white', position: 'relative', overflow: 'hidden'
      }}>
        <div style={{ position: 'absolute', top: '-30px', right: '-30px', width: '140px', height: '140px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)' }} />
        <div style={{ position: 'absolute', bottom: '-40px', left: '-20px', width: '100px', height: '100px', borderRadius: '50%', background: 'rgba(255,255,255,0.08)' }} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative' }}>
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: '12px', fontWeight: '600', margin: 0, letterSpacing: '0.5px', opacity: 0.85, textTransform: 'uppercase' }}>
              Selamat {sapaan}
            </p>
            <h1 style={{ fontSize: '22px', fontWeight: '800', margin: '4px 0 0 0', lineHeight: 1.2 }}>
              {user.nama}
            </h1>
            <p style={{ fontSize: '12px', margin: '4px 0 0 0', opacity: 0.85 }}>
              NIP {user.nip} • <span style={{ textTransform: 'capitalize', fontWeight: 'bold' }}>{user.role}</span>
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={() => setIsDark(!isDark)} style={{
              background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white',
              width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer',
              display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '15px'
            }}>{isDark ? '☀️' : '🌙'}</button>
          </div>
        </div>
      </div>

      {/* KARTU JAM */}
      <div style={{
        backgroundColor: bgCard, margin: '-35px 20px 20px 20px', padding: '20px',
        borderRadius: '20px', boxShadow: shadow, position: 'relative', zIndex: 10,
        border: `1px solid ${borderColor}`
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <p style={{ fontSize: '12px', color: textMuted, margin: 0, fontWeight: '600' }}>{tanggalStr}</p>
            <p style={{ fontSize: '26px', color: textMain, fontWeight: '900', margin: '4px 0 0 0', fontVariantNumeric: 'tabular-nums' }}>
              {jamStr}
            </p>
          </div>
          {!isAdmin && (
            <div style={{
              padding: '8px 14px', borderRadius: '20px',
              background: `${statusColor}15`, color: statusColor,
              fontSize: '12px', fontWeight: '700'
            }}>{statusText}</div>
          )}
          {isAdmin && (
            <div style={{
              padding: '8px 14px', borderRadius: '20px',
              background: '#eff6ff', color: '#2563eb',
              fontSize: '12px', fontWeight: '700'
            }}>Mode Admin</div>
          )}
        </div>
      </div>

      {/* ========================================== */}
      {/* STATISTIK DINAMIS                          */}
      {/* ========================================== */}
      <div style={{ padding: '0 20px', marginBottom: '20px' }}>
        {loading ? (
          <div style={{ display: 'flex', gap: '10px' }}>
            <SkeletonStat isDark={isDark} /><SkeletonStat isDark={isDark} /><SkeletonStat isDark={isDark} />
          </div>
        ) : isAdmin ? (
          // STATISTIK ADMIN (Termasuk Pending Approval)
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
            <MiniStat label="Total Karyawan" value={adminStats.totalKaryawan} icon="👥" color="#3b82f6" bgCard={bgCard} />
            <MiniStat label="Hadir Hari Ini" value={adminStats.hadirHariIni} icon="✅" color="#10b981" bgCard={bgCard} />
            <MiniStat label="Menunggu Approval" value={adminStats.pendingApproval} icon="⏳" color="#f59e0b" bgCard={bgCard} />
            <MiniStat label="Terlambat" value={adminStats.terlambat} icon="⏰" color="#ef4444" bgCard={bgCard} />
          </div>
        ) : (
          // STATISTIK KARYAWAN
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
            <StatCard label="Hadir Bulan Ini" value={totalHadir} unit="hari" color="#3b82f6" isDark={isDark} />
            <StatCard label="Jam Masuk" value={jamMasuk ? new Date(jamMasuk).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'} unit="" color="#10b981" isDark={isDark} />
            <StatCard label="Jam Pulang" value={jamPulang ? new Date(jamPulang).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'} unit="" color="#f59e0b" isDark={isDark} />
          </div>
        )}
      </div>

      {/* QUICK ACTION ABSEN (Hanya untuk selain admin) */}
      {!isAdmin && (
        <div style={{ padding: '0 20px', marginBottom: '20px' }}>
          <button onClick={() => navigate('/attendance')} style={{
            width: '100%', padding: '18px', borderRadius: '18px', border: 'none',
            background: statusAbsen.in && statusAbsen.out
              ? 'linear-gradient(135deg, #10b981, #059669)'
              : statusAbsen.in
                ? 'linear-gradient(135deg, #ef4444, #dc2626)'
                : 'linear-gradient(135deg, #2563eb, #1e40af)',
            color: 'white', fontSize: '15px', fontWeight: '700', cursor: 'pointer',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            boxShadow: '0 10px 25px rgba(37,99,235,0.3)'
          }}>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '12px', opacity: 0.9, marginBottom: '2px', fontWeight: '500' }}>
                {statusAbsen.in && statusAbsen.out ? 'Selesai untuk hari ini' : statusAbsen.in ? 'Waktunya Check-Out' : 'Belum Check-In'}
              </div>
              <div style={{ fontSize: '16px' }}>
                {statusAbsen.in && statusAbsen.out ? 'Lihat Riwayat' : statusAbsen.in ? 'Check-Out Sekarang' : 'Check-In Sekarang'}
              </div>
            </div>
            <span style={{ fontSize: '28px' }}>→</span>
          </button>
        </div>
      )}

      {/* MENU GRID DINAMIS */}
      <div style={{ padding: '0 20px', marginBottom: '20px' }}>
        <h3 style={{ fontSize: '14px', fontWeight: '700', color: textMain, margin: '0 0 12px 0' }}>
          Menu {isAdmin ? 'Administrator' : isManager ? 'Manager / HR' : 'Karyawan'}
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
          {getMenusForRole().map((menu, idx) => (
            <MenuCard key={idx} icon={menu.icon} label={menu.label} onClick={menu.onClick} isDark={isDark} />
          ))}
        </div>
      </div>

      {/* RIWAYAT HARI INI (Hanya untuk selain admin) */}
      {!isAdmin && (
        <div style={{ padding: '0 20px', marginBottom: '20px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: '700', color: textMain, margin: '0 0 12px 0' }}>Aktivitas Hari Ini</h3>
          {loading ? (
            <SkeletonCard isDark={isDark} />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <TimelineItem label="Check-In" time={jamMasuk ? new Date(jamMasuk).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : 'Belum'} done={!!jamMasuk} color="#10b981" isDark={isDark} />
              <TimelineItem label="Check-Out" time={jamPulang ? new Date(jamPulang).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : 'Belum'} done={!!jamPulang} color="#ef4444" isDark={isDark} />
            </div>
          )}
        </div>
      )}

      {/* LOGOUT */}
      <div style={{ padding: '0 20px', marginBottom: '20px' }}>
        <button onClick={handleLogout} style={{
          width: '100%', padding: '14px', borderRadius: '14px',
          border: `1px solid ${isDark ? '#7f1d1d' : '#fecaca'}`,
          background: isDark ? '#451a1a' : '#fef2f2',
          color: '#ef4444', fontWeight: '700', fontSize: '14px', cursor: 'pointer',
          display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px'
        }}>
          🚪 Keluar dari Akun
        </button>
      </div>

      <BottomNav isDark={isDark} />
    </div>
  );
}

// KOMPONEN PENDUKUNG
function StatCard({ label, value, unit, color, isDark }) {
  return (
    <div style={{
      background: isDark ? '#1e293b' : 'white', padding: '14px 12px',
      borderRadius: '16px', border: `1px solid ${isDark ? '#334155' : '#f1f5f9'}`,
      boxShadow: isDark ? '0 4px 6px rgba(0,0,0,0.3)' : '0 4px 12px rgba(0,0,0,0.05)'
    }}>
      <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: color, marginBottom: '8px' }} />
      <div style={{ fontSize: '18px', fontWeight: '800', color: isDark ? '#f8fafc' : '#1e293b', lineHeight: 1.2 }}>
        {value}<span style={{ fontSize: '10px', fontWeight: '600', color: '#94a3b8', marginLeft: '2px' }}>{unit}</span>
      </div>
      <div style={{ fontSize: '10px', color: '#94a3b8', fontWeight: '600', marginTop: '4px' }}>{label}</div>
    </div>
  );
}

function MiniStat({ label, value, icon, color, bgCard }) {
  return (
    <div style={{
      background: bgCard, padding: '14px', borderRadius: '14px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
        <span style={{ fontSize: '16px' }}>{icon}</span>
        <span style={{ fontSize: '20px', fontWeight: '900', color }}>{value}</span>
      </div>
      <div style={{ fontSize: '10.5px', color: '#64748b', fontWeight: '600' }}>{label}</div>
    </div>
  );
}

function MenuCard({ icon, label, onClick, isDark }) {
  return (
    <button onClick={onClick} style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px',
      background: 'none', border: 'none', cursor: 'pointer', padding: 0
    }}>
      <div style={{
        width: '52px', height: '52px', borderRadius: '16px',
        background: isDark ? '#1e293b' : 'white',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: isDark ? '0 4px 6px rgba(0,0,0,0.3)' : '0 4px 12px rgba(0,0,0,0.06)',
        border: `1px solid ${isDark ? '#334155' : '#f1f5f9'}`
      }}>
        <span style={{ fontSize: '22px' }}>{icon}</span>
      </div>
      <span style={{ fontSize: '11px', fontWeight: '600', color: isDark ? '#cbd5e1' : '#475569', textAlign: 'center' }}>{label}</span>
    </button>
  );
}

function TimelineItem({ label, time, done, color, isDark }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '12px',
      background: isDark ? '#1e293b' : 'white', padding: '12px 16px',
      borderRadius: '14px', border: `1px solid ${isDark ? '#334155' : '#f1f5f9'}`,
      boxShadow: isDark ? '0 2px 4px rgba(0,0,0,0.2)' : '0 2px 6px rgba(0,0,0,0.04)'
    }}>
      <div style={{
        width: '32px', height: '32px', borderRadius: '50%',
        background: done ? `${color}20` : (isDark ? '#334155' : '#f1f5f9'),
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: done ? color : '#94a3b8', fontWeight: '700', fontSize: '14px'
      }}>{done ? '✓' : '○'}</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '13px', fontWeight: '700', color: isDark ? '#f8fafc' : '#1e293b' }}>{label}</div>
        <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '1px' }}>{done ? 'Selesai' : 'Menunggu'}</div>
      </div>
      <div style={{ fontSize: '13px', fontWeight: '700', color: done ? color : '#94a3b8' }}>{time}</div>
    </div>
  );
}