import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function AdminDivisi() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [divisiList, setDivisiList] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  
  // Deteksi Desktop
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1024);

  // State Modal Form
  const [showFormModal, setShowFormModal] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [formData, setFormData] = useState({ id: null, nama: '', deskripsi: '', kepala_divisi_id: '' });

  // State Modal Assign
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedDivisi, setSelectedDivisi] = useState(null);
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [assignLoading, setAssignLoading] = useState(false);

  useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    
    const { data: divisiRaw } = await supabase.from('divisi').select('*').order('nama');
    const { data: users } = await supabase.from('users').select('id, nama, nip, bagian, departemen, role, is_active').order('nama');

    if (divisiRaw && users) {
      const processed = divisiRaw.map(d => {
        const anggota = users.filter(u => (u.bagian === d.nama || u.departemen === d.nama) && u.is_active !== false);
        const kepala = users.find(u => u.id === d.kepala_divisi_id);
        return { ...d, jumlah_karyawan: anggota.length, nama_kepala_divisi: kepala ? kepala.nama : '-' };
      });
      setDivisiList(processed);
    }
    if (users) setAllUsers(users);
    setLoading(false);
  };

  const handleOpenForm = (divisi = null) => {
    if (divisi) {
      setFormData({ id: divisi.id, nama: divisi.nama, deskripsi: divisi.deskripsi || '', kepala_divisi_id: divisi.kepala_divisi_id || '' });
      setIsEdit(true);
    } else {
      setFormData({ id: null, nama: '', deskripsi: '', kepala_divisi_id: '' });
      setIsEdit(false);
    }
    setShowFormModal(true);
  };

  const handleSubmitDivisi = async (e) => {
    e.preventDefault();
    if (!formData.nama.trim()) return showToast('Nama divisi wajib diisi!', 'warning');

    const payload = {
      nama: formData.nama.trim(),
      deskripsi: formData.deskripsi.trim() || null,
      kepala_divisi_id: formData.kepala_divisi_id || null
    };

    const { error } = isEdit 
      ? await supabase.from('divisi').update(payload).eq('id', formData.id)
      : await supabase.from('divisi').insert(payload);

    if (error) {
      showToast(error.code === '23505' ? 'Nama divisi sudah ada!' : 'Gagal: ' + error.message, 'error');
    } else {
      showToast(`Divisi berhasil ${isEdit ? 'diperbarui' : 'ditambahkan'}`, 'success');
      setShowFormModal(false);
      fetchData();
    }
  };

  const handleDeleteDivisi = async (divisi) => {
    if (divisi.jumlah_karyawan > 0) return showToast(`Tidak bisa hapus! Masih ada ${divisi.jumlah_karyawan} karyawan.`, 'warning');
    if (!confirm(`Hapus divisi "${divisi.nama}"?`)) return;

    const { error } = await supabase.from('divisi').delete().eq('id', divisi.id);
    if (error) showToast('Gagal menghapus', 'error');
    else { showToast('Divisi dihapus', 'success'); fetchData(); }
  };

  const handleOpenAssign = (divisi) => {
    setSelectedDivisi(divisi);
    const alreadyIn = allUsers.filter(u => (u.bagian === divisi.nama || u.departemen === divisi.nama) && u.is_active !== false).map(u => u.id);
    setSelectedUserIds(alreadyIn);
    setShowAssignModal(true);
  };

  const handleSaveAssign = async () => {
    setAssignLoading(true);
    const previouslyIn = allUsers.filter(u => (u.bagian === selectedDivisi.nama || u.departemen === selectedDivisi.nama) && u.is_active !== false).map(u => u.id);
    const toRemove = previouslyIn.filter(id => !selectedUserIds.includes(id));
    
    if (toRemove.length > 0) await supabase.from('users').update({ bagian: null, departemen: null }).in('id', toRemove);
    if (selectedUserIds.length > 0) await supabase.from('users').update({ bagian: selectedDivisi.nama, departemen: selectedDivisi.nama }).in('id', selectedUserIds);

    setAssignLoading(false);
    showToast('Anggota diperbarui', 'success');
    setShowAssignModal(false);
    fetchData();
  };

  const activeUsers = allUsers.filter(u => u.is_active !== false);

  // ==========================================
  // KOMPONEN TABEL (KHUSUS DESKTOP)
  // ==========================================
  const renderDesktopTable = () => (
    <div style={{ backgroundColor: 'white', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
        <thead style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
          <tr>
            <th style={{ padding: '16px', fontWeight: '700', width: '60px', textAlign: 'center' }}>No</th>
            <th style={{ padding: '16px', fontWeight: '700' }}>Nama Divisi</th>
            <th style={{ padding: '16px', fontWeight: '700' }}>Kepala Divisi</th>
            <th style={{ padding: '16px', fontWeight: '700', textAlign: 'center' }}>Jumlah Anggota</th>
            <th style={{ padding: '16px', fontWeight: '700', textAlign: 'center', width: '180px' }}>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {divisiList.map((d, index) => (
            <tr key={d.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.2s' }} onMouseOver={e => e.currentTarget.style.backgroundColor = '#f8fafc'} onMouseOut={e => e.currentTarget.style.backgroundColor = 'transparent'}>
              <td style={{ padding: '16px', textAlign: 'center', color: '#64748b' }}>{index + 1}</td>
              <td style={{ padding: '16px' }}>
                <div style={{ fontWeight: '700', color: '#1e293b' }}>{d.nama}</div>
                {d.deskripsi && <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>{d.deskripsi}</div>}
              </td>
              <td style={{ padding: '16px', color: '#334155' }}>{d.nama_kepala_divisi || '-'}</td>
              <td style={{ padding: '16px', textAlign: 'center' }}>
                <span style={{ background: '#eff6ff', color: '#2563eb', padding: '4px 12px', borderRadius: '20px', fontWeight: '700', fontSize: '12px' }}>
                  {d.jumlah_karyawan} Orang
                </span>
              </td>
              <td style={{ padding: '16px', textAlign: 'center' }}>
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                  <button onClick={() => handleOpenAssign(d)} style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', background: 'white', color: '#475569', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}>👥 Anggota</button>
                  <button onClick={() => handleOpenForm(d)} style={{ padding: '6px 10px', borderRadius: '6px', border: 'none', background: '#eff6ff', color: '#2563eb', cursor: 'pointer' }}>✏️</button>
                  <button onClick={() => handleDeleteDivisi(d)} style={{ padding: '6px 10px', borderRadius: '6px', border: 'none', background: '#fef2f2', color: '#ef4444', cursor: 'pointer' }}>🗑️</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  // ==========================================
  // KOMPONEN KARTU (KHUSUS MOBILE)
  // ==========================================
  const renderMobileCards = () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
      {divisiList.map((d) => (
        <div key={d.id} style={{ 
          background: 'white', padding: '20px', borderRadius: '16px', 
          boxShadow: '0 4px 12px rgba(0,0,0,0.05)', display: 'flex', 
          flexDirection: 'column', justifyContent: 'space-between', height: '100%', border: '1px solid #f1f5f9'
        }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800', color: '#1e293b' }}>{d.nama}</h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ fontSize: '14px' }}>👤</span> {d.nama_kepala_divisi || '-'}
                </p>
              </div>
              <div style={{ background: '#eff6ff', color: '#2563eb', padding: '4px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '700', whiteSpace: 'nowrap' }}>
                {d.jumlah_karyawan} Anggota
              </div>
            </div>
            {d.deskripsi && (
              <p style={{ margin: '0 0 16px 0', fontSize: '11px', color: '#94a3b8', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                {d.deskripsi}
              </p>
            )}
          </div>
          <div style={{ display: 'flex', gap: '8px', marginTop: 'auto' }}>
            <button onClick={() => handleOpenAssign(d)} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: '#f1f5f9', color: '#475569', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>👥 Anggota</button>
            <button onClick={() => handleOpenForm(d)} style={{ padding: '10px 14px', borderRadius: '8px', border: 'none', background: '#eff6ff', color: '#2563eb', cursor: 'pointer' }}>✏️</button>
            <button onClick={() => handleDeleteDivisi(d)} style={{ padding: '10px 14px', borderRadius: '8px', border: 'none', background: '#fef2f2', color: '#ef4444', cursor: 'pointer' }}>🗑️</button>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', width: '100%', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER */}
      <div style={{ 
        background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', 
        padding: isDesktop ? '20px 32px' : '24px 20px', 
        color: 'white', 
        borderBottomLeftRadius: isDesktop ? '0' : '24px', 
        borderBottomRightRadius: isDesktop ? '0' : '24px', 
        display: 'flex', alignItems: 'center', gap: '12px' 
      }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: isDesktop ? '20px' : '18px', fontWeight: '900', margin: 0 }}>Manajemen Divisi</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Kelola departemen dan anggota perusahaan</p>
        </div>
        <button onClick={() => handleOpenForm()} style={{ background: '#10b981', border: 'none', color: 'white', padding: isDesktop ? '10px 20px' : '0', width: isDesktop ? 'auto' : '36px', height: '36px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: isDesktop ? '13px' : '20px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          {isDesktop ? '+ Tambah Divisi' : '+'}
        </button>
      </div>

      {/* KONTEN */}
      <div style={{ padding: isDesktop ? '32px' : '20px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>Memuat data...</div>
        ) : divisiList.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', background: 'white', borderRadius: '16px', color: '#94a3b8', fontSize: '13px' }}>Belum ada divisi.</div>
        ) : (
          isDesktop ? renderDesktopTable() : renderMobileCards()
        )}
      </div>

      {/* MODAL FORM (SIMPLE) */}
      {showFormModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 999, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: '400px', borderRadius: '16px', padding: '24px', boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>
            <h2 style={{ fontSize: '18px', fontWeight: '800', margin: '0 0 20px 0', color: '#1e293b' }}>{isEdit ? 'Edit Divisi' : 'Tambah Divisi Baru'}</h2>
            <form onSubmit={handleSubmitDivisi} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '6px' }}>Nama Divisi *</label>
                <input type="text" placeholder="Contoh: Produksi, HRD" value={formData.nama} onChange={e => setFormData({...formData, nama: e.target.value})} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box', fontSize: '13px', outline: 'none' }} required />
              </div>
              
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '6px' }}>Deskripsi Singkat (Opsional)</label>
                <input type="text" placeholder="Tugas atau keterangan divisi" value={formData.deskripsi} onChange={e => setFormData({...formData, deskripsi: e.target.value})} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box', fontSize: '13px', outline: 'none' }} />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '6px' }}>Kepala Divisi</label>
                <select value={formData.kepala_divisi_id} onChange={e => setFormData({...formData, kepala_divisi_id: e.target.value})} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box', fontSize: '13px', color: formData.kepala_divisi_id ? '#1e293b' : '#94a3b8', outline: 'none' }}>
                  <option value="">- Pilih Kepala Divisi (Opsional) -</option>
                  {activeUsers.map(u => <option key={u.id} value={u.id}>{u.nama}</option>)}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setShowFormModal(false)} style={{ flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: 'white', fontWeight: 'bold', fontSize: '13px', color: '#64748b', cursor: 'pointer' }}>Batal</button>
                <button type="submit" style={{ flex: 1, padding: '12px', borderRadius: '8px', border: 'none', background: '#2563eb', color: 'white', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' }}>Simpan</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL ASSIGN (SIMPLE) */}
      {showAssignModal && selectedDivisi && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 999, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: '420px', borderRadius: '16px', display: 'flex', flexDirection: 'column', maxHeight: '85vh', boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>
            <div style={{ padding: '20px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '16px', fontWeight: '800', margin: 0, color: '#1e293b' }}>Anggota Divisi {selectedDivisi.nama}</h2>
                <p style={{ fontSize: '12px', color: '#64748b', margin: '4px 0 0 0' }}>Centang karyawan untuk dimasukkan ke divisi ini.</p>
              </div>
              <button onClick={() => setShowAssignModal(false)} style={{ background: 'none', border: 'none', fontSize: '20px', color: '#94a3b8', cursor: 'pointer' }}>✕</button>
            </div>

            <div style={{ padding: '20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {activeUsers.map(u => (
                <label key={u.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px', cursor: 'pointer', borderBottom: '1px solid #f1f5f9', borderRadius: '8px', background: selectedUserIds.includes(u.id) ? '#eff6ff' : 'transparent' }}>
                  <input type="checkbox" checked={selectedUserIds.includes(u.id)} onChange={() => setSelectedUserIds(prev => prev.includes(u.id) ? prev.filter(i => i !== u.id) : [...prev, u.id])} style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
                  <div style={{ fontSize: '13px' }}>
                    <div style={{ fontWeight: '700', color: '#1e293b' }}>{u.nama}</div>
                    <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>{u.nip} · {u.role}</div>
                  </div>
                </label>
              ))}
            </div>

            <div style={{ padding: '20px', borderTop: '1px solid #f1f5f9' }}>
              <button onClick={handleSaveAssign} disabled={assignLoading} style={{ width: '100%', padding: '14px', borderRadius: '8px', border: 'none', background: '#2563eb', color: 'white', fontWeight: 'bold', fontSize: '14px', cursor: assignLoading ? 'not-allowed' : 'pointer' }}>
                {assignLoading ? 'Menyimpan...' : 'Simpan Anggota'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}