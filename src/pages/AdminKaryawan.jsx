import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function AdminKaryawan() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [dataKaryawan, setDataKaryawan] = useState([]);
  const [search, setSearch] = useState('');
  
  // State Filter Divisi
  const [filterDivisi, setFilterDivisi] = useState('Semua');
  const [divisiList, setDivisiList] = useState([]);
  
  // State Modal Detail Karyawan
  const [selectedKaryawan, setSelectedKaryawan] = useState(null);

  // State Modal Tambah Karyawan
  const [showModal, setShowModal] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formData, setFormData] = useState({ nip: '', nama: '', bagian: '', role: 'staff', password: '' });

  useEffect(() => {
    fetchData();
    fetchDivisi();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const { data } = await supabase.from('users').select('*').order('nama');
    if (data) setDataKaryawan(data);
    setLoading(false);
  };

  const fetchDivisi = async () => {
    const { data } = await supabase.from('divisi').select('*').order('nama');
    if (data) setDivisiList(data);
  };

  const handleDeleteKaryawan = async (userId, nama) => {
    if (!confirm(`⚠️ PERINGATAN KERAS!\n\nApakah Anda yakin ingin MENGHAPUS karyawan ${nama} secara permanen?\nData absensi dan cuti mungkin akan ikut terhapus.`)) return;
    
    const { error: dbError } = await supabase.from('users').delete().eq('id', userId);
    
    if (dbError) showToast('Gagal menghapus data: ' + dbError.message, 'error');
    else { 
      showToast(`Karyawan ${nama} berhasil dihapus!`, 'success'); 
      fetchData(); 
      if (selectedKaryawan?.id === userId) setSelectedKaryawan(null); // Tutup modal jika sedang dibuka
    }
  };

  const handleTambahKaryawan = async (e) => {
    e.preventDefault();
    if (!formData.nama || !formData.nip || !formData.bagian) return showToast('Lengkapi data wajib!', 'warning');
    setFormLoading(true);

    if (!formData.password) { setFormLoading(false); return showToast('Password wajib diisi!', 'warning'); }
    
    const email = `${formData.nip.trim()}@agungtex.com`;
    const { data: authData, error: authError } = await supabase.auth.signUp({ email, password: formData.password });
    
    if (authError) { showToast('Gagal buat akun: ' + authError.message, 'error'); setFormLoading(false); return; }
    
    if (authData.user) {
      const { error: dbError } = await supabase.from('users').insert({
        id: authData.user.id, nip: formData.nip, nama: formData.nama, bagian: formData.bagian, role: formData.role
      });
      if (dbError) showToast('Gagal simpan: ' + dbError.message, 'error');
      else { 
        showToast('Karyawan ditambahkan!', 'success'); 
        setShowModal(false); 
        setFormData({ nip: '', nama: '', bagian: '', role: 'staff', password: '' });
        fetchData(); 
      }
    }
    setFormLoading(false);
  };

  const filteredKaryawan = useMemo(() => {
    return dataKaryawan.filter(u => {
      const matchSearch = !search || u.nama.toLowerCase().includes(search.toLowerCase()) || u.nip.includes(search);
      const matchDivisi = filterDivisi === 'Semua' || u.bagian === filterDivisi;
      return matchSearch && matchDivisi;
    });
  }, [dataKaryawan, search, filterDivisi]);

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER */}
      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Data Karyawan</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Total {dataKaryawan.length} karyawan</p>
        </div>
        <button onClick={() => setShowModal(true)} style={{ background: '#10b981', border: 'none', color: 'white', padding: '8px 12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px' }}>+ Karyawan</button>
      </div>

      <div style={{ padding: '20px' }}>
        
        {/* SEARCH & FILTER */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
          <input type="search" placeholder="🔍 Cari nama atau NIP..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ flex: 1, padding: '12px 16px', borderRadius: '12px', border: '1px solid #e2e8f0', outline: 'none', fontSize: '13px', backgroundColor: 'white' }} />
          <select value={filterDivisi} onChange={(e) => setFilterDivisi(e.target.value)} style={{ width: '110px', padding: '12px 8px', borderRadius: '12px', border: '1px solid #e2e8f0', outline: 'none', fontSize: '12px', backgroundColor: 'white', fontWeight: '600' }}>
            <option value="Semua">Semua</option>
            {divisiList.map((d, i) => <option key={i} value={d.nama}>{d.nama}</option>)}
          </select>
        </div>
        
        {loading ? (
           <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>Memuat data...</div>
        ) : filteredKaryawan.length === 0 ? (
           <div style={{ textAlign: 'center', padding: '40px', background: 'white', borderRadius: '16px', color: '#94a3b8', fontSize: '13px' }}>Karyawan tidak ditemukan.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {filteredKaryawan.map((u, i) => (
              <div key={i} style={{ background: 'white', padding: '14px 16px', borderRadius: '14px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', gap: '12px' }}>
                
                {/* Avatar */}
                <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'linear-gradient(135deg, #3b82f6, #1e40af)', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'white', fontWeight: '800', fontSize: '16px', flexShrink: 0 }}>
                  {u.nama?.charAt(0).toUpperCase()}
                </div>
                
                {/* Info Karyawan (Bisa diklik untuk detail) */}
                <div onClick={() => setSelectedKaryawan(u)} style={{ flex: 1, minWidth: 0, cursor: 'pointer' }}>
                  <div style={{ fontWeight: '700', fontSize: '13px', color: '#1e293b' }}>{u.nama}</div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>{u.nip} · {u.bagian || 'Umum'} · <span style={{ textTransform: 'capitalize' }}>{u.role}</span></div>
                </div>
                
                {/* HANYA TOMBOL HAPUS */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                  {u.role !== 'admin' ? (
                    <button onClick={() => handleDeleteKaryawan(u.id, u.nama)} style={{ background: '#fef2f2', border: 'none', color: '#ef4444', padding: '8px', borderRadius: '8px', fontSize: '14px', cursor: 'pointer' }} title="Hapus Karyawan">
                      🗑️
                    </button>
                  ) : (
                    <span style={{ fontSize: '10px', color: '#94a3b8', fontStyle: 'italic', paddingRight: '8px' }}>Admin</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL DETAIL KARYAWAN */}
      {selectedKaryawan && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 999, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: '380px', borderRadius: '20px', padding: '24px', animation: 'slideUp 0.3s ease' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'linear-gradient(135deg, #3b82f6, #1e40af)', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'white', fontWeight: '800', fontSize: '22px' }}>
                  {selectedKaryawan.nama?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: '900', color: '#1e293b', margin: 0 }}>{selectedKaryawan.nama}</h2>
                  <p style={{ fontSize: '12px', color: '#64748b', margin: '2px 0 0 0' }}>{selectedKaryawan.nip}</p>
                </div>
              </div>
              <button onClick={() => setSelectedKaryawan(null)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#64748b' }}>✕</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                <span style={{ color: '#64748b' }}>Bagian / Divisi</span>
                <span style={{ fontWeight: '700', color: '#1e293b' }}>{selectedKaryawan.bagian || 'Umum'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                <span style={{ color: '#64748b' }}>Jabatan / Role</span>
                <span style={{ fontWeight: '700', color: '#1e293b', textTransform: 'capitalize' }}>{selectedKaryawan.role}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                <span style={{ color: '#64748b' }}>Status Akun</span>
                <span style={{ fontWeight: '700', color: selectedKaryawan.device_id ? '#10b981' : '#ef4444' }}>
                  {selectedKaryawan.device_id ? '🔒 Terkunci (HP)' : '🔓 Belum Login'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                <span style={{ color: '#64748b' }}>Default Shift</span>
                <span style={{ fontWeight: '700', color: '#1e293b' }}>{selectedKaryawan.default_shift_id ? 'Sudah diatur' : 'Belum diatur'}</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => navigate('/admin/pengguna')} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #2563eb', background: 'white', color: '#2563eb', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>
                Ke Pengaturan Akun
              </button>
              <button onClick={() => setSelectedKaryawan(null)} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: '#1e293b', color: 'white', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH KARYAWAN */}
      {showModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 999, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: '380px', borderRadius: '20px', padding: '24px', animation: 'slideUp 0.3s ease' }}>
            <h2 style={{ fontSize: '18px', fontWeight: '900', color: '#1e293b', margin: '0 0 20px 0' }}>Tambah Karyawan</h2>
            <form onSubmit={handleTambahKaryawan} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>NIP</label>
                <input type="text" value={formData.nip} onChange={(e) => setFormData({...formData, nip: e.target.value})} placeholder="Contoh: 2024001" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} required />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Nama Lengkap</label>
                <input type="text" value={formData.nama} onChange={(e) => setFormData({...formData, nama: e.target.value})} placeholder="Nama Karyawan" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} required />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Bagian / Divisi</label>
                <select value={formData.bagian} onChange={(e) => setFormData({...formData, bagian: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px', backgroundColor: 'white' }} required>
                  <option value="" disabled>Pilih Divisi...</option>
                  {divisiList.map((d) => <option key={d.id} value={d.nama}>{d.nama}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Role Akses</label>
                <select value={formData.role} onChange={(e) => setFormData({...formData, role: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px', backgroundColor: 'white' }}>
                  <option value="staff">Karyawan (Staff)</option>
                  <option value="manager">Manager</option>
                  <option value="hr">HR</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Password Akun</label>
                <input type="password" value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} placeholder="Minimal 6 karakter" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} required />
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setShowModal(false)} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: 'white', color: '#64748b', fontWeight: 'bold', cursor: 'pointer' }}>Batal</button>
                <button type="submit" disabled={formLoading} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: '#2563eb', color: 'white', fontWeight: 'bold', cursor: formLoading ? 'not-allowed' : 'pointer' }}>{formLoading ? 'Menyimpan...' : 'Simpan'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}