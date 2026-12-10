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

  // Deteksi Layar (1024px ke atas dianggap Desktop)
  const [isDesktop, setIsDesktop] = useState(window.innerWidth > 1024);

  // State Absensi Karyawan
  const [statusAbsen, setStatusAbsen] = useState({ in: false, out: false });
  const [jamMasuk, setJamMasuk] = useState(null);
  const [jamPulang, setJamPulang] = useState(null);
  const [totalHadir, setTotalHadir] = useState(0);

  // State Notifikasi SPL
  const [splList, setSplList] = useState([]);

  // State Statistik Admin/Manager/HRD
  const [stats, setStats] = useState({ 
    totalKaryawan: 0, 
    hadirHariIni: 0, 
    terlambat: 0, 
    locked: 0, 
    pendingApproval: 0 
  });
  
  // State Detail List Admin (Modal)
  const [detailList, setDetailList] = useState({ title: '', data: [], type: '' });
  const [showDetailModal, setShowDetailModal] = useState(false);

  useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth > 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setWaktu(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    document.body.style.backgroundColor = isDesktop ? '#f8fafc' : (isDark ? '#0f172a' : '#f8fafc');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  }, [isDark, isDesktop]);

  useEffect(() => {
    const fetchData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return navigate('/');

      // 1. Ambil Profil User
      const { data: profile } = await supabase.from('users')
        .select('nama, nip, role, bagian').eq('id', session.user.id).single();
      
      if (!profile) return;
      setUser(profile);

      // 2. Data Karyawan / HR / Manager (Absensi Pribadi & SPL)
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

        const { data: mySPL } = await supabase.from('spl_karyawan')
          .select('spl_id, spl(*, users!spl_created_by_fkey(nama))')
          .eq('uid', session.user.id);
        if (mySPL) {
          const activeSPL = mySPL.map(item => item.spl).filter(spl => spl && spl.status_hrd === 'Disetujui');
          setSplList(activeSPL);
        }
      } 

      // 3. Data Khusus Admin
      if (profile.role === 'admin') {
        const todayStr = new Date().toISOString().split('T')[0];
        const { count: countKaryawan } = await supabase.from('users').select('*', { count: 'exact', head: true }).eq('is_active', true);
        const { data: absensiHariIni } = await supabase.from('absensi').select('*, users(nip)').gte('waktu', `${todayStr}T00:00:00.000Z`);
        const { count: countIzin } = await supabase.from('izin_cuti').select('*', { count: 'exact', head: true }).or('status_manager.eq.Pending,status_hrd.eq.Pending');
        const { count: countLembur } = await supabase.from('lembur').select('*', { count: 'exact', head: true }).or('status_manager.eq.Pending,status_hrd.eq.Pending');

        const hadirSet = new Set();
        let terlambat = 0;
        (absensiHariIni || []).forEach(h => {
          if (h.type === 'in') hadirSet.add(h.users?.nip);
          if (h.status_masuk === 'Terlambat') terlambat++;
        });

        setStats(prev => ({
          ...prev,
          totalKaryawan: countKaryawan || 0,
          hadirHariIni: hadirSet.size,
          terlambat: terlambat,
          pendingApproval: (countIzin || 0) + (countLembur || 0)
        }));
      }

      // 4. Data Khusus Manager / HRD
      if (profile.role === 'manager' || profile.role === 'hr') {
        const { count: countIzin } = await supabase.from('izin_cuti').select('*', { count: 'exact', head: true }).or(`status_manager.eq.Pending,status_hrd.eq.Pending`);
        const { count: countLembur } = await supabase.from('spl').select('*', { count: 'exact', head: true }).or(`status_manager.eq.Pending,status_hrd.eq.Pending`);
        setStats(prev => ({ ...prev, pendingApproval: (countIzin || 0) + (countLembur || 0) }));
      }

      setLoading(false);
    };
    fetchData();
  }, [navigate]);

  // --- FUNGSI KLIK CARD STATISTIK ---
  const handleDetailClick = async (type) => {
    if (type === 'approval') {
      const { data: izin } = await supabase.from('izin_cuti').select('*, users(nama, nip)').eq('status_manager', 'Pending');
      const { data: spl } = await supabase.from('spl').select('*, users!spl_created_by_fkey(nama)').eq('status_manager', 'Pending');
      const combined = [
        ...(izin || []).map(i => ({ ...i, tipe_pengajuan: 'Izin/Cuti', detail: `${i.jenis} (${i.tanggal_mulai} s/d ${i.tanggal_selesai})` })),
        ...(spl || []).map(s => ({ ...s, tipe_pengajuan: 'SPL Lembur', detail: `${s.tanggal} (${s.jam_mulai.substring(0,5)}-${s.jam_selesai.substring(0,5)})` }))
      ];
      setDetailList({ title: 'Menunggu Approval', data: combined, type: 'approval' });
    } else if (type === 'terlambat') {
      const todayStr = new Date().toISOString().split('T')[0];
      const { data: absensi } = await supabase.from('absensi').select('*, users(nama, nip, bagian)').gte('waktu', `${todayStr}T00:00:00.000Z`).eq('status_masuk', 'Terlambat');
      setDetailList({ title: 'Karyawan Terlambat Hari Ini', data: absensi || [], type: 'terlambat' });
    }
    setShowDetailModal(true);
  };

  const handleLogout = async () => {
    if (!confirm('Yakin ingin keluar?')) return;
    await supabase.auth.signOut();
    navigate('/');
  };

  // --- LOGIKA WAKTU ---
  const jam = waktu.getHours();
  let sapaan = "Malam";
  if (jam >= 4 && jam < 11) sapaan = "Pagi";
  else if (jam >= 11 && jam < 15) sapaan = "Siang";
  else if (jam >= 15 && jam < 18) sapaan = "Sore";

  const tanggalStr = waktu.toLocaleDateString("id-ID", { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const jamStr = waktu.toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  // --- TEMA WARNA ---
  const isAdmin = user.role === 'admin';
  const isManager = user.role === 'manager';
  const isHR = user.role === 'hr';
  
  const headerGradient = isAdmin ? 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)' : isManager ? 'linear-gradient(135deg, #065f46 0%, #10b981 100%)' : isHR ? 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)' : 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)'; 
  const bgApp = isDark ? '#0f172a' : '#f8fafc';
  const bgCard = isDark ? '#1e293b' : '#ffffff';
  const textMain = isDark ? '#f8fafc' : '#1e293b';
  const textMuted = isDark ? '#94a3b8' : '#64748b';
  const shadow = isDark ? '0 4px 6px -1px rgba(0,0,0,0.5)' : '0 4px 12px -2px rgba(0,0,0,0.06)';
  const borderColor = isDark ? '#334155' : '#f1f5f9';

  const statusText = statusAbsen.in && statusAbsen.out ? 'Selesai' : statusAbsen.in ? 'Bekerja' : 'Belum Absen';
  const statusColor = statusAbsen.in && statusAbsen.out ? '#10b981' : statusAbsen.in ? '#f59e0b' : '#ef4444';

  const getMenusForRole = () => {
    if (isAdmin) {
      return [
        { icon: "📋", label: "Rekap", onClick: () => navigate('/admin/rekap') },
        { icon: "👥", label: "Karyawan", onClick: () => navigate('/admin/karyawan') },
        { icon: "🏢", label: "Divisi", onClick: () => navigate('/admin/divisi') },
        { icon: "📝", label: "Buat SPL", onClick: () => navigate('/admin/buat-spl') },
        { icon: "🔐", label: "Pengguna", onClick: () => navigate('/admin/pengguna') }, 
        { icon: "✅", label: "Approval", onClick: () => navigate('/admin/approval') },
        { icon: "🗓️", label: "Jadwal", onClick: () => navigate('/admin/shift') },
        { icon: "⚙️", label: "Pengaturan", onClick: () => navigate('/admin/settings') },
      ];
    }
    if (isManager) {
      return [
        { icon: "⏱️", label: "Absensi", onClick: () => navigate('/attendance') },
        { icon: "✅", label: "Approval", onClick: () => navigate('/manager/approval') },
        { icon: "📅", label: "Jadwal", onClick: () => navigate('/jadwal') },
        { icon: "📝", label: "Izin/Cuti", onClick: () => navigate('/izin-cuti') },
      ];
    }
    if (isHR) {
      return [
        { icon: "⏱️", label: "Absensi", onClick: () => navigate('/attendance') },
        { icon: "🔍", label: "Verifikasi", onClick: () => navigate('/hrd/approval') },
        { icon: "📅", label: "Jadwal", onClick: () => navigate('/jadwal') },
        { icon: "📝", label: "Izin/Cuti", onClick: () => navigate('/izin-cuti') },
      ];
    }
    return [
      { icon: "⏱️", label: "Absensi", onClick: () => navigate('/attendance') },
      { icon: "📅", label: "Jadwal", onClick: () => navigate('/jadwal') },
      { icon: "📝", label: "Izin/Cuti", onClick: () => navigate('/izin-cuti') },
      { icon: "🕒", label: "Lembur", onClick: () => navigate('/lembur') },
    ];
  };

  const menus = getMenusForRole();

  // ==========================================
  // LAYOUT DESKTOP (PC/LAPTOP)
  // ==========================================
  if (isDesktop) {
    return (
      <div style={{ display: 'flex', minHeight: '100dvh', backgroundColor: bgApp, fontFamily: 'Inter, sans-serif' }}>
        <ToastContainer toasts={toasts} />
        
        {/* SIDEBAR KIRI */}
        <div style={{ width: '260px', backgroundColor: bgCard, borderRight: `1px solid ${borderColor}`, display: 'flex', flexDirection: 'column', padding: '24px 0' }}>
          <div style={{ padding: '0 24px', marginBottom: '32px' }}>
            <h1 style={{ fontSize: '20px', fontWeight: '900', color: textMain, margin: 0 }}>AbsensiKu</h1>
            <p style={{ fontSize: '12px', color: textMuted, margin: '4px 0 0 0' }}>Panel {user.role}</p>
          </div>
          
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {menus.map((m, i) => (
              <div 
                key={i} onClick={m.onClick}
                style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 24px', cursor: 'pointer', color: textMain, fontWeight: '600', fontSize: '14px', transition: 'background 0.2s' }}
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = isDark ? '#334155' : '#f1f5f9'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                <span style={{ fontSize: '18px' }}>{m.icon}</span> {m.label}
              </div>
            ))}
          </div>

          <div style={{ padding: '24px', borderTop: `1px solid ${borderColor}` }}>
             <button onClick={handleLogout} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ef4444', background: 'transparent', color: '#ef4444', fontWeight: 'bold', cursor: 'pointer', marginBottom: '16px' }}>Logout</button>
             <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: headerGradient, color: 'white', display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: 'bold' }}>{user.nama.charAt(0)}</div>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 'bold', color: textMain }}>{user.nama}</div>
                  <div style={{ fontSize: '11px', color: textMuted }}>{user.nip}</div>
                </div>
             </div>
          </div>
        </div>

        {/* KONTEN KANAN */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ height: '70px', backgroundColor: bgCard, borderBottom: `1px solid ${borderColor}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 32px' }}>
             <h2 style={{ fontSize: '18px', fontWeight: '700', color: textMain, margin: 0 }}>Dashboard</h2>
             <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
               <button onClick={() => setIsDark(!isDark)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer' }}>{isDark ? '☀️' : '🌙'}</button>
               <span style={{ fontSize: '14px', fontWeight: '600', color: textMain }}>{jamStr}</span>
             </div>
          </div>

          <div style={{ padding: '32px', overflowY: 'auto', flex: 1 }}>
            <div style={{ background: headerGradient, padding: '32px', borderRadius: '24px', color: 'white', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h1 style={{ fontSize: '28px', fontWeight: '900', margin: '0 0 8px 0' }}>Selamat {sapaan}, {user.nama}!</h1>
                <p style={{ fontSize: '14px', opacity: 0.9, margin: 0 }}>{tanggalStr}</p>
              </div>
              <div style={{ fontSize: '36px', fontWeight: '900', fontVariantNumeric: 'tabular-nums' }}>{jamStr}</div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '32px' }}>
               {loading ? <SkeletonStat isDark={isDark} /> : isAdmin ? (
                 <>
                   <MiniStatDesktop label="Total Karyawan" value={stats.totalKaryawan} icon="👥" color="#3b82f6" bgCard={bgCard} />
                   <MiniStatDesktop label="Hadir Hari Ini" value={stats.hadirHariIni} icon="✅" color="#10b981" bgCard={bgCard} />
                   <MiniStatDesktop label="Pending Approval" value={stats.pendingApproval} icon="⏳" color="#f59e0b" bgCard={bgCard} />
                   <MiniStatDesktop label="Terlambat" value={stats.terlambat} icon="⏰" color="#ef4444" bgCard={bgCard} />
                 </>
               ) : (
                 <>
                   <MiniStatDesktop label="Hadir Bulan Ini" value={totalHadir} icon="📅" color="#3b82f6" bgCard={bgCard} />
                   <MiniStatDesktop label="Jam Masuk" value={jamMasuk ? new Date(jamMasuk).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'} icon="✅" color="#10b981" bgCard={bgCard} />
                   <MiniStatDesktop label="Jam Pulang" value={jamPulang ? new Date(jamPulang).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'} icon="🏁" color="#f59e0b" bgCard={bgCard} />
                   <MiniStatDesktop label="Pending Approval" value={stats.pendingApproval} icon="⏳" color="#ef4444" bgCard={bgCard} />
                 </>
               )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // LAYOUT MOBILE (HP)
  // ==========================================
  return (
    <div style={{ backgroundColor: bgApp, minHeight: '100dvh', display: 'flex', justifyContent: 'center', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ width: '100%', maxWidth: '480px', minHeight: '100dvh', display: 'flex', flexDirection: 'column', backgroundColor: bgApp, position: 'relative', paddingBottom: '80px' }}>
        <ToastContainer toasts={toasts} />

        <div style={{ background: headerGradient, padding: '24px 20px 50px 20px', borderBottomLeftRadius: '28px', borderBottomRightRadius: '28px', color: 'white', position: 'relative', overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative' }}>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: '12px', fontWeight: '600', margin: 0, letterSpacing: '0.5px', opacity: 0.85, textTransform: 'uppercase' }}>Selamat {sapaan}</p>
              <h1 style={{ fontSize: '22px', fontWeight: '800', margin: '4px 0 0 0', lineHeight: 1.2 }}>{user.nama}</h1>
              <p style={{ fontSize: '12px', margin: '4px 0 0 0', opacity: 0.85 }}>NIP {user.nip} • <span style={{ textTransform: 'capitalize', fontWeight: 'bold' }}>{user.role}</span></p>
            </div>
            <button onClick={() => setIsDark(!isDark)} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '15px' }}>{isDark ? '☀️' : '🌙'}</button>
          </div>
        </div>

        <div style={{ backgroundColor: bgCard, margin: '-35px 20px 20px 20px', padding: '20px', borderRadius: '20px', boxShadow: shadow, position: 'relative', zIndex: 10, border: `1px solid ${borderColor}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ fontSize: '12px', color: textMuted, margin: 0, fontWeight: '600' }}>{tanggalStr}</p>
              <p style={{ fontSize: '26px', color: textMain, fontWeight: '900', margin: '4px 0 0 0', fontVariantNumeric: 'tabular-nums' }}>{jamStr}</p>
            </div>
            {!isAdmin ? (
              <div style={{ padding: '8px 14px', borderRadius: '20px', background: `${statusColor}15`, color: statusColor, fontSize: '12px', fontWeight: '700' }}>{statusText}</div>
            ) : (
              <div style={{ padding: '8px 14px', borderRadius: '20px', background: '#eff6ff', color: '#2563eb', fontSize: '12px', fontWeight: '700' }}>Mode Admin</div>
            )}
          </div>
        </div>

        <div style={{ padding: '0 20px', marginBottom: '20px' }}>
          {loading ? (
            <div style={{ display: 'flex', gap: '10px' }}><SkeletonStat isDark={isDark} /><SkeletonStat isDark={isDark} /><SkeletonStat isDark={isDark} /></div>
          ) : isAdmin ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
              <MiniStat label="Total Karyawan" value={stats.totalKaryawan} icon="👥" color="#3b82f6" bgCard={bgCard} onClick={() => navigate('/admin/karyawan')} />
              <MiniStat label="Hadir Hari Ini" value={stats.hadirHariIni} icon="✅" color="#10b981" bgCard={bgCard} onClick={() => navigate('/admin/rekap')} />
              <MiniStat label="Menunggu Approval" value={stats.pendingApproval} icon="⏳" color="#f59e0b" bgCard={bgCard} onClick={() => handleDetailClick('approval')} isClickable={true} />
              <MiniStat label="Terlambat" value={stats.terlambat} icon="⏰" color="#ef4444" bgCard={bgCard} onClick={() => handleDetailClick('terlambat')} isClickable={true} />
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
              <StatCard label="Hadir Bulan Ini" value={totalHadir} unit="hari" color="#3b82f6" isDark={isDark} />
              <StatCard label="Jam Masuk" value={jamMasuk ? new Date(jamMasuk).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'} unit="" color="#10b981" isDark={isDark} />
              <StatCard label="Jam Pulang" value={jamPulang ? new Date(jamPulang).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'} unit="" color="#f59e0b" isDark={isDark} />
            </div>
          )}
        </div>

        {!isAdmin && (
          <div style={{ padding: '0 20px', marginBottom: '20px' }}>
            <button onClick={() => navigate('/attendance')} style={{ width: '100%', padding: '18px', borderRadius: '18px', border: 'none', background: statusAbsen.in && statusAbsen.out ? 'linear-gradient(135deg, #10b981, #059669)' : statusAbsen.in ? 'linear-gradient(135deg, #ef4444, #dc2626)' : 'linear-gradient(135deg, #2563eb, #1d4ed8)', color: 'white', fontSize: '15px', fontWeight: '800', boxShadow: '0 10px 25px rgba(37,99,235,0.3)', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '20px' }}>⏱️</span>
              {statusAbsen.in && statusAbsen.out ? 'Lihat Rekap Absensi' : statusAbsen.in ? 'Waktunya Check-Out' : 'Absen Masuk Sekarang'}
            </button>
          </div>
        )}

        <div style={{ padding: '0 20px' }}>
          <h3 style={{ fontSize: '12px', fontWeight: '700', color: textMuted, marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Menu Utama</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
            {menus.map((menu, idx) => (
              <button key={idx} onClick={menu.onClick} style={{ background: bgCard, border: `1px solid ${borderColor}`, padding: '12px 6px', borderRadius: '14px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', cursor: 'pointer', boxShadow: shadow }}>
                <div style={{ fontSize: '22px' }}>{menu.icon}</div>
                <div style={{ fontSize: '10px', fontWeight: '600', color: textMain, textAlign: 'center', lineHeight: 1.2 }}>{menu.label}</div>
              </button>
            ))}
          </div>
        </div>

        {/* LOGOUT BUTTON MOBILE */}
        <div style={{ padding: '20px' }}>
          <button onClick={handleLogout} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #ef4444', background: 'transparent', color: '#ef4444', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' }}>
            Keluar dari Akun
          </button>
        </div>

        {!isDesktop && <BottomNav role={user.role} />}
      </div>

      {/* MODAL DETAIL LIST ADMIN (Bisa dipanggil di Desktop & Mobile) */}
      {showDetailModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
          <div style={{ background: bgCard, width: '100%', maxWidth: '400px', borderRadius: '20px', display: 'flex', flexDirection: 'column', maxHeight: '80vh' }}>
            <div style={{ padding: '20px', borderBottom: `1px solid ${borderColor}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '16px', fontWeight: '900', color: textMain, margin: 0 }}>{detailList.title}</h2>
              <button onClick={() => setShowDetailModal(false)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: textMuted }}>✕</button>
            </div>
            <div style={{ padding: '20px', overflowY: 'auto', flex: 1 }}>
              {detailList.data.length === 0 ? (
                <div style={{ textAlign: 'center', color: textMuted, fontSize: '13px', padding: '20px 0' }}>Tidak ada data.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {detailList.data.map((item, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '8px 0', borderBottom: `1px dashed ${borderColor}` }}>
                      <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: isDark ? '#334155' : '#eff6ff', color: isDark ? '#93c5fd' : '#2563eb', display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: '800', fontSize: '14px' }}>
                        {item.users?.nama?.charAt(0).toUpperCase() || '?'}
                      </div>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: '700', color: textMain }}>{item.users?.nama || '-'}</div>
                        <div style={{ fontSize: '11px', color: textMuted }}>{item.tipe_pengajuan ? item.tipe_pengajuan : `${item.users?.nip} · ${item.users?.bagian}`}</div>
                        {item.detail && <div style={{ fontSize: '10px', color: '#ef4444' }}>{item.detail}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div style={{ padding: '16px 20px', borderTop: `1px solid ${borderColor}` }}>
              <button onClick={() => setShowDetailModal(false)} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: 'none', background: '#1e293b', color: 'white', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' }}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- KOMPONEN BANTUAN ---

function MiniStatDesktop({ label, value, icon, color, bgCard }) {
  return (
    <div style={{ background: bgCard, padding: '24px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
      <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: `${color}15`, display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '24px' }}>
        {icon}
      </div>
      <div>
        <div style={{ fontSize: '28px', fontWeight: '900', color: '#1e293b', lineHeight: 1 }}>{value}</div>
        <div style={{ fontSize: '13px', color: '#64748b', fontWeight: '600', marginTop: '4px' }}>{label}</div>
      </div>
    </div>
  );
}

function MiniStat({ label, value, icon, color, bgCard, onClick, isClickable }) {
  return (
    <div 
      onClick={onClick} 
      style={{ 
        background: bgCard, padding: '14px', borderRadius: '16px', 
        display: 'flex', alignItems: 'center', gap: '12px', 
        cursor: isClickable ? 'pointer' : 'default', 
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        position: 'relative',
        zIndex: 10
      }}
    >
      <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: `${color}15`, display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '18px' }}>{icon}</div>
      <div>
        <div style={{ fontSize: '18px', fontWeight: '900', color: '#1e293b' }}>{value}</div>
        <div style={{ fontSize: '10px', color: '#64748b', fontWeight: '600' }}>{label}</div>
      </div>
    </div>
  );
}

function StatCard({ label, value, unit, color, isDark }) {
  return (
    <div style={{ background: isDark ? '#1e293b' : 'white', padding: '12px 8px', borderRadius: '12px', textAlign: 'center', boxShadow: isDark ? '0 2px 8px rgba(0,0,0,0.4)' : '0 2px 8px rgba(0,0,0,0.04)', borderBottom: `3px solid ${color}` }}>
      <div style={{ fontSize: '16px', fontWeight: '900', color: isDark ? '#f8fafc' : '#1e293b' }}>{value} <span style={{ fontSize: '9px', fontWeight: 'normal', color: '#64748b' }}>{unit}</span></div>
      <div style={{ fontSize: '9px', color: '#64748b', fontWeight: '600', marginTop: '2px' }}>{label}</div>
    </div>
  );
}