import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

// Daftar Bagian / Divisi yang tersedia
const BAGIAN_LIST = [
  "Umum",
  "Produksi",
  "IT Support",
  "HRD",
  "Finance",
  "Marketing",
  "Gudang",
  "Security",
  "Maintenance"
];

export default function AdminKaryawan() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [dataKaryawan, setDataKaryawan] = useState([]);
  const [search, setSearch] = useState('');

  // State untuk Form Modal
  const [showModal, setShowModal] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  
  // State Data Form
  const [formData, setFormData] = useState({
    id: null,
    nip: '',
    nama: '',
    bagian: 'Umum',
    role: 'staff',
    password: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const { data } = await supabase.from('users').select('*').order('nama');
    if (data) setDataKaryawan(data);
    setLoading(false);
  };

  const handleResetDevice = async (userId, nama) => {
    if (!confirm(`Reset perangkat untuk ${nama}?\n\nKaryawan akan bisa login di HP baru.`)) return;
    const { error } = await supabase.from('users').update({ device_id: null }).eq('id', userId);
    if (error) showToast('Gagal mereset perangkat: ' + error.message, 'error');
    else { showToast(`Perangkat ${nama} berhasil di-reset!`, 'success'); fetchData(); }
  };

  const handleOpenModal = (user = null) => {
    if (user) {
      setIsEdit(true);
      setFormData({
        id: user.id,
        nip: user.nip,
        nama: user.nama,
        bagian: user.bagian || 'Umum',
        role: user.role,
        password: '' // Kosongkan password saat edit
      });
    } else {
      setIsEdit(false);
      setFormData({ id: null, nip: '', nama: '', bagian: 'Umum', role: 'staff', password: '' });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nama || !formData.nip) return showToast('Nama dan NIP wajib diisi!', 'warning');
    setFormLoading(true);

    if (isEdit) {
      // --- PROSES EDIT ---
      const { error } = await supabase.from('users').update({
        nama: formData.nama,
        nip: formData.nip,
        bagian: formData.bagian,
        role: formData.role
      }).eq('id', formData.id);

      if (error) {
        showToast('Gagal update: ' + error.message, 'error');
      } else {
        showToast('Data karyawan berhasil diperbarui!', 'success');
        setShowModal(false);
        fetchData();
      }
    } else {
      // --- PROSES TAMBAH BARU ---
      if (!formData.password) {
        setFormLoading(false);
        return showToast('Password wajib diisi untuk karyawan baru!', 'warning');
      }

      // 1. Buat akun di Supabase Auth
      const email = `${formData.nip.trim()}@agungtex.com`;
      
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password: formData.password,
      });

      if (authError) {
        showToast('Gagal membuat akun: ' + authError.message, 'error');
        setFormLoading(false);
        return;
      }

      // 2. Simpan detail ke tabel users
      if (authData.user) {
        const { error: dbError } = await supabase.from('users').insert({
          id: authData.user.id,
          nip: formData.nip,
          nama: formData.nama,
          bagian: formData.bagian,
          role: formData.role
        });

        if (dbError) {
          showToast('Gagal menyimpan data: ' + dbError.message, 'error');
        } else {
          showToast('Karyawan baru berhasil ditambahkan!', 'success');
          setShowModal(false);
          fetchData();
        }
      }
    }
    setFormLoading(false);
  };

  const filteredKaryawan = useMemo(() =>
    dataKaryawan.filter(u => !search || u.nama.toLowerCase().includes(search.toLowerCase()) || u.nip.includes(search)),
  [dataKaryawan, search]);

  return (
    <div style={{
      minHeight: '100dvh', backgroundColor: '#f4f7fb',
      fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px'
    }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER */}
      <div style={{
        background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)',
        padding: '24px 20px', color: 'white',
        borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px',
        display: 'flex', alignItems: 'center', gap: '12px'
      }}>
        <button onClick={() => navigate('/dashboard')} style={{
          background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white',
          width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer',
          display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '16px'
        }}>←</button>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Data Karyawan</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Kelola akun & perangkat</p>
        </div>
        <button onClick={() => handleOpenModal()} style={{
          background: '#10b981', border: 'none', color: 'white', padding: '8px 12px',
          borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px'
        }}>+ Tambah</button>
      </div>

      <div style={{ padding: '20px' }}>
        <input
          type="search" placeholder="🔍 Cari nama atau NIP..." value={search} onChange={(e) => setSearch(e.target.value)}
          style={{
            width: '100%', padding: '12px 16px', borderRadius: '12px', marginBottom: '16px',
            border: '1px solid #e2e8f0', outline: 'none', fontSize: '13px', backgroundColor: 'white', boxSizing: 'border-box'
          }}
        />
        
        {loading ? (
           <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>Memuat data...</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {filteredKaryawan.map((u, i) => (
              <div key={i} style={{
                background: 'white', padding: '14px 16px', borderRadius: '14px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', gap: '12px'
              }}>
                <div style={{
                  width: '42px', height: '42px', borderRadius: '12px',
                  background: 'linear-gradient(135deg, #3b82f6, #1e40af)',
                  display: 'flex', justifyContent: 'center', alignItems: 'center',
                  color: 'white', fontWeight: '800', fontSize: '16px', flexShrink: 0
                }}>{u.nama?.charAt(0).toUpperCase()}</div>
                
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: '700', fontSize: '13px', color: '#1e293b' }}>{u.nama}</div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                    {u.nip} · {u.bagian || 'Umum'} · <span style={{ textTransform: 'capitalize' }}>{u.role}</span>
                  </div>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                  {/* Tombol Edit */}
                  <button onClick={() => handleOpenModal(u)} style={{
                    background: '#eff6ff', border: 'none', color: '#2563eb',
                    padding: '6px', borderRadius: '8px', fontSize: '12px', cursor: 'pointer'
                  }}>✏️</button>

                  {/* Status Device & Reset */}
                  <div style={{
                    padding: '4px 8px', borderRadius: '8px', fontSize: '10px', fontWeight: '700',
                    background: u.device_id ? '#d1fae5' : '#fee2e2',
                    color: u.device_id ? '#065f46' : '#991b1b'
                  }}>{u.device_id ? '🔒' : '🔓'}</div>
                  
                  {u.device_id && (
                    <button onClick={() => handleResetDevice(u.id, u.nama)} style={{
                      background: '#fee2e2', border: 'none', color: '#ef4444',
                      padding: '4px 8px', borderRadius: '8px', fontSize: '10px',
                      fontWeight: '700', cursor: 'pointer'
                    }}>Reset</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL FORM TAMBAH / EDIT */}
      {showModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 999,
          display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px'
        }}>
          <div style={{
            background: 'white', width: '100%', maxWidth: '380px',
            borderRadius: '20px', padding: '24px', position: 'relative',
            animation: 'slideUp 0.3s ease'
          }}>
            <h2 style={{ fontSize: '18px', fontWeight: '900', color: '#1e293b', margin: '0 0 20px 0' }}>
              {isEdit ? 'Edit Karyawan' : 'Tambah Karyawan'}
            </h2>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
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
                {/* DROPDOWN BAGIAN */}
                <select 
                  value={formData.bagian} 
                  onChange={(e) => setFormData({...formData, bagian: e.target.value})} 
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px', backgroundColor: 'white' }}
                >
                  {BAGIAN_LIST.map((bagian, idx) => (
                    <option key={idx} value={bagian}>{bagian}</option>
                  ))}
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

              {!isEdit && (
                <div>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Password Akun</label>
                  <input type="password" value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} placeholder="Minimal 6 karakter" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} required />
                  <p style={{ fontSize: '10px', color: '#94a3b8', marginTop: '4px' }}>*Berikan password ini ke karyawan agar bisa login.</p>
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setShowModal(false)} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: 'white', color: '#64748b', fontWeight: 'bold', cursor: 'pointer' }}>Batal</button>
                <button type="submit" disabled={formLoading} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: '#2563eb', color: 'white', fontWeight: 'bold', cursor: formLoading ? 'not-allowed' : 'pointer' }}>
                  {formLoading ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}