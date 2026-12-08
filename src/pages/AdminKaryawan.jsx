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
  
  const [divisiList, setDivisiList] = useState([]);
  const [showDivisiModal, setShowDivisiModal] = useState(false);
  const [newDivisi, setNewDivisi] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formData, setFormData] = useState({ id: null, nip: '', nama: '', bagian: '', role: 'staff', password: '' });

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
    if (!confirm(`⚠️ PERINGATAN KERAS!\n\nApakah Anda yakin ingin MENGHAPUS karyawan ${nama} secara permanen?`)) return;
    const { error: dbError } = await supabase.from('users').delete().eq('id', userId);
    if (dbError) showToast('Gagal menghapus data: ' + dbError.message, 'error');
    else { showToast(`Karyawan ${nama} berhasil dihapus!`, 'success'); fetchData(); }
  };

  const handleAddDivisi = async (e) => {
    e.preventDefault();
    if (!newDivisi.trim()) return;
    const { error } = await supabase.from('divisi').insert({ nama: newDivisi.trim() });
    if (error) showToast('Gagal menambah divisi: ' + error.message, 'error');
    else { showToast('Divisi berhasil ditambahkan!', 'success'); setNewDivisi(''); fetchDivisi(); }
  };

  const handleDeleteDivisi = async (id, nama) => {
    if (!confirm(`Hapus divisi "${nama}"?`)) return;
    const { error } = await supabase.from('divisi').delete().eq('id', id);
    if (error) showToast('Gagal menghapus: ' + error.message, 'error');
    else { showToast('Divisi dihapus!', 'success'); fetchDivisi(); }
  };

  const handleOpenModal = (user = null) => {
    if (user) {
      setIsEdit(true);
      setFormData({ id: user.id, nip: user.nip, nama: user.nama, bagian: user.bagian || '', role: user.role, password: '' });
    } else {
      setIsEdit(false);
      setFormData({ id: null, nip: '', nama: '', bagian: divisiList[0]?.nama || '', role: 'staff', password: '' });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nama || !formData.nip || !formData.bagian) return showToast('Lengkapi data wajib!', 'warning');
    setFormLoading(true);

    if (isEdit) {
      const { error } = await supabase.from('users').update({
        nama: formData.nama, nip: formData.nip, bagian: formData.bagian, role: formData.role
      }).eq('id', formData.id);
      if (error) showToast('Gagal update: ' + error.message, 'error');
      else { showToast('Data diperbarui!', 'success'); setShowModal(false); fetchData(); }
    } else {
      if (!formData.password) { setFormLoading(false); return showToast('Password wajib diisi!', 'warning'); }
      const email = `${formData.nip.trim()}@agungtex.com`;
      const { data: authData, error: authError } = await supabase.auth.signUp({ email, password: formData.password });
      if (authError) { showToast('Gagal buat akun: ' + authError.message, 'error'); setFormLoading(false); return; }
      if (authData.user) {
        const { error: dbError } = await supabase.from('users').insert({
          id: authData.user.id, nip: formData.nip, nama: formData.nama, bagian: formData.bagian, role: formData.role
        });
        if (dbError) showToast('Gagal simpan: ' + dbError.message, 'error');
        else { showToast('Karyawan ditambahkan!', 'success'); setShowModal(false); fetchData(); }
      }
    }
    setFormLoading(false);
  };

  const filteredKaryawan = useMemo(() =>
    dataKaryawan.filter(u => !search || u.nama.toLowerCase().includes(search.toLowerCase()) || u.nip.includes(search)),
  [dataKaryawan, search]);

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER */}
      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Data Karyawan</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Kelola profil & divisi</p>
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button onClick={() => setShowDivisiModal(true)} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', padding: '8px 10px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '11px' }}>⚙️ Divisi</button>
          <button onClick={() => handleOpenModal()} style={{ background: '#10b981', border: 'none', color: 'white', padding: '8px 10px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '11px' }}>+ Karyawan</button>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        <input type="search" placeholder="🔍 Cari nama atau NIP..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', marginBottom: '16px', border: '1px solid #e2e8f0', outline: 'none', fontSize: '13px', backgroundColor: 'white', boxSizing: 'border-box' }} />
        
        {loading ? (
           <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>Memuat data...</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {filteredKaryawan.map((u, i) => (
              <div key={i} style={{ background: 'white', padding: '14px 16px', borderRadius: '14px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'linear-gradient(135deg, #3b82f6, #1e40af)', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'white', fontWeight: '800', fontSize: '16px', flexShrink: 0 }}>{u.nama?.charAt(0).toUpperCase()}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: '700', fontSize: '13px', color: '#1e293b' }}>{u.nama}</div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>{u.nip} · {u.bagian || 'Umum'} · <span style={{ textTransform: 'capitalize' }}>{u.role}</span></div>
                </div>
                
                {/* HANYA TOMBOL EDIT & HAPUS */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                  <button onClick={() => handleOpenModal(u)} style={{ background: '#eff6ff', border: 'none', color: '#2563eb', padding: '6px', borderRadius: '8px', fontSize: '12px', cursor: 'pointer' }}>✏️</button>
                  {u.role !== 'admin' && (
                    <button onClick={() => handleDeleteKaryawan(u.id, u.nama)} style={{ background: '#fef2f2', border: 'none', color: '#ef4444', padding: '6px', borderRadius: '8px', fontSize: '12px', cursor: 'pointer' }}>🗑️</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL MODAL (Divisi & Form Tambah/Edit) sama seperti sebelumnya */}
      {/* ... (Silakan copy bagian Modal Kelola Divisi dan Modal Form Karyawan dari kode sebelumnya) ... */}
    </div>
  );
}