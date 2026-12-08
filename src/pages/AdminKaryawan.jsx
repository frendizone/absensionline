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

  // State Modal Form (Tambah/Edit)
  const [showFormModal, setShowFormModal] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formData, setFormData] = useState({ id: null, nip: '', nama: '', bagian: '', role: 'staff', password: '' });

  // State Modal Kelola Divisi
  const [showDivisiModal, setShowDivisiModal] = useState(false);
  const [newDivisi, setNewDivisi] = useState('');

  useEffect(() => {
    fetchData();
    fetchDivisi();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    // PERHATIKAN: Kita menambahkan join ke master_shift di sini
    const { data } = await supabase
      .from('users')
      .select('*, master_shift(nama_shift, jam_masuk, jam_pulang)')
      .order('nama');
      
    if (data) setDataKaryawan(data);
    setLoading(false);
  };

  const fetchDivisi = async () => {
    const { data } = await supabase.from('divisi').select('*').order('nama');
    if (data) setDivisiList(data);
  };

  // --- FITUR HAPUS KARYAWAN ---
  const handleDeleteKaryawan = async (userId, nama) => {
    if (!confirm(`⚠️ PERINGATAN KERAS!\n\nApakah Anda yakin ingin MENGHAPUS karyawan ${nama} secara permanen?`)) return;
    const { error: dbError } = await supabase.from('users').delete().eq('id', userId);
    if (dbError) showToast('Gagal menghapus: ' + dbError.message, 'error');
    else { showToast(`Karyawan ${nama} berhasil dihapus!`, 'success'); fetchData(); }
  };

  // --- FITUR TAMBAH/EDIT KARYAWAN ---
  const handleOpenForm = (user = null) => {
    if (user) {
      setIsEdit(true);
      setFormData({ id: user.id, nip: user.nip, nama: user.nama, bagian: user.bagian || '', role: user.role, password: '' });
    } else {
      setIsEdit(false);
      setFormData({ id: null, nip: '', nama: '', bagian: divisiList[0]?.nama || '', role: 'staff', password: '' });
    }
    setShowFormModal(true);
  };

  const handleSaveKaryawan = async (e) => {
    e.preventDefault();
    if (!formData.nama || !formData.nip || !formData.bagian) return showToast('Lengkapi data wajib!', 'warning');
    setFormLoading(true);

    if (isEdit) {
      const { error } = await supabase.from('users').update({
        nama: formData.nama, nip: formData.nip, bagian: formData.bagian, role: formData.role
      }).eq('id', formData.id);
      if (error) showToast('Gagal update: ' + error.message, 'error');
      else { showToast('Data diperbarui!', 'success'); setShowFormModal(false); fetchData(); }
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
        else { showToast('Karyawan ditambahkan!', 'success'); setShowFormModal(false); fetchData(); }
      }
    }
    setFormLoading(false);
  };

  // --- FITUR KELOLA DIVISI ---
  const handleAddDivisi = async (e) => {
    e.preventDefault();
    if (!newDivisi.trim()) return;
    const { error } = await supabase.from('divisi').insert({ nama: newDivisi.trim() });
    if (error) showToast('Gagal menambah divisi: ' + error.message, 'error');
    else { showToast('Divisi berhasil ditambahkan!', 'success'); setNewDivisi(''); fetchDivisi(); }
  };

  const handleDeleteDivisi = async (id, nama) => {
    if (!confirm(`Hapus divisi "${nama}"? Pastikan tidak ada karyawan di divisi ini.`)) return;
    const { error } = await supabase.from('divisi').delete().eq('id', id);
    if (error) showToast('Gagal menghapus: ' + error.message, 'error');
    else { showToast('Divisi dihapus!', 'success'); fetchDivisi(); }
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
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Total {dataKaryawan.length} orang</p>
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button onClick={() => setShowDivisiModal(true)} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', padding: '8px 10px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '11px' }}>⚙️ Divisi</button>
          <button onClick={() => handleOpenForm()} style={{ background: '#10b981', border: 'none', color: 'white', padding: '8px 10px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '11px' }}>+ Karyawan</button>
        </div>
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
                <div onClick={() => setSelectedKaryawan(u)} style={{ cursor: 'pointer', width: '42px', height: '42px', borderRadius: '12px', background: 'linear-gradient(135deg, #3b82f6, #1e40af)', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'white', fontWeight: '800', fontSize: '16px', flexShrink: 0 }}>
                  {u.nama?.charAt(0).toUpperCase()}
                </div>
                
                {/* Info Karyawan */}
                <div onClick={() => setSelectedKaryawan(u)} style={{ flex: 1, minWidth: 0, cursor: 'pointer' }}>
                  <div style={{ fontWeight: '700', fontSize: '13px', color: '#1e293b' }}>{u.nama}</div>
                  
                  {/* Info Divisi & Shift */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                    <span style={{ fontSize: '10px', color: '#64748b', background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px' }}>
                      {u.nip} · {u.bagian || 'Umum'} · <span style={{ textTransform: 'capitalize' }}>{u.role}</span>
                    </span>
                    <span style={{ fontSize: '10px', color: u.master_shift ? '#0369a1' : '#94a3b8', background: u.master_shift ? '#e0f2fe' : '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontWeight: '600' }}>
                      {u.master_shift ? `🕒 ${u.master_shift.nama_shift} (${u.master_shift.jam_masuk.substring(0,5)}-${u.master_shift.jam_pulang.substring(0,5)})` : '🕒 Belum ada shift'}
                    </span>
                  </div>
                </div>
                
                {/* Tombol Aksi */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                  <button onClick={() => handleOpenForm(u)} style={{ background: '#eff6ff', border: 'none', color: '#2563eb', padding: '6px', borderRadius: '8px', fontSize: '12px', cursor: 'pointer' }}>✏️</button>
                  {u.role !== 'admin' && (
                    <button onClick={() => handleDeleteKaryawan(u.id, u.nama)} style={{ background: '#fef2f2', border: 'none', color: '#ef4444', padding: '6px', borderRadius: '8px', fontSize: '12px', cursor: 'pointer' }}>🗑️</button>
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
              
              {/* INFO SHIFT DETAIL */}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                <span style={{ color: '#64748b' }}>Shift Default</span>
                <span style={{ fontWeight: '700', color: selectedKaryawan.master_shift ? '#0369a1' : '#94a3b8' }}>
                  {selectedKaryawan.master_shift 
                    ? `${selectedKaryawan.master_shift.nama_shift}` 
                    : 'Belum diatur'}
                </span>
              </div>
              {selectedKaryawan.master_shift && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                  <span style={{ color: '#64748b' }}>Jam Kerja</span>
                  <span style={{ fontWeight: '700', color: '#1e293b' }}>
                    {selectedKaryawan.master_shift.jam_masuk.substring(0,5)} - {selectedKaryawan.master_shift.jam_pulang.substring(0,5)}
                  </span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                <span style={{ color: '#64748b' }}>Status Device</span>
                <span style={{ fontWeight: '700', color: selectedKaryawan.device_id ? '#10b981' : '#ef4444' }}>
                  {selectedKaryawan.device_id ? '🔒 Terkunci (HP)' : '🔓 Belum Login'}
                </span>
              </div>
            </div>

            <button onClick={() => setSelectedKaryawan(null)} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: 'none', background: '#1e293b', color: 'white', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>Tutup</button>
          </div>
        </div>
      )}

      {/* MODAL KELOLA DIVISI (Sama seperti sebelumnya) */}
      {showDivisiModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 999, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: '380px', borderRadius: '20px', padding: '24px', animation: 'slideUp 0.3s ease' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: '900', color: '#1e293b', margin: 0 }}>Kelola Divisi</h2>
              <button onClick={() => setShowDivisiModal(false)} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: '#64748b' }}>✕</button>
            </div>
            
            <form onSubmit={handleAddDivisi} style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <input type="text" value={newDivisi} onChange={(e) => setNewDivisi(e.target.value)} placeholder="Nama divisi baru..." style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', outline: 'none' }} />
              <button type="submit" style={{ background: '#10b981', border: 'none', color: 'white', padding: '0 16px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>Tambah</button>
            </form>

            <div style={{ maxHeight: '250px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {divisiList.map((d) => (
                <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <span style={{ fontSize: '13px', fontWeight: '600', color: '#334155' }}>{d.nama}</span>
                  <button onClick={() => handleDeleteDivisi(d.id, d.nama)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '14px' }}>🗑️</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL FORM TAMBAH/EDIT KARYAWAN (Sama seperti sebelumnya) */}
      {showFormModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 999, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: '380px', borderRadius: '20px', padding: '24px', animation: 'slideUp 0.3s ease' }}>
            <h2 style={{ fontSize: '18px', fontWeight: '900', color: '#1e293b', margin: '0 0 20px 0' }}>{isEdit ? 'Edit Karyawan' : 'Tambah Karyawan'}</h2>
            <form onSubmit={handleSaveKaryawan} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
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
              {!isEdit && (
                <div>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Password Akun</label>
                  <input type="password" value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} placeholder="Minimal 6 karakter" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} required />
                </div>
              )}
              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setShowFormModal(false)} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: 'white', color: '#64748b', fontWeight: 'bold', cursor: 'pointer' }}>Batal</button>
                <button type="submit" disabled={formLoading} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: '#2563eb', color: 'white', fontWeight: 'bold', cursor: formLoading ? 'not-allowed' : 'pointer' }}>{formLoading ? 'Menyimpan...' : 'Simpan'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}