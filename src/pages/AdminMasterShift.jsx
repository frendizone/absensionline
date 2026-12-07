import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function AdminMasterShift() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [masterShift, setMasterShift] = useState([]);
  
  const [formShift, setFormShift] = useState({ id: null, nama_shift: '', jam_masuk: '', jam_pulang: '' });
  const [isEditShift, setIsEditShift] = useState(false);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    const { data } = await supabase.from('master_shift').select('*').order('jam_masuk');
    if (data) setMasterShift(data);
    setLoading(false);
  };

  const handleShiftSubmit = async (e) => {
    e.preventDefault();
    if (!formShift.nama_shift || !formShift.jam_masuk || !formShift.jam_pulang) return showToast('Lengkapi data shift!', 'warning');

    if (isEditShift) {
      const { error } = await supabase.from('master_shift').update({
        nama_shift: formShift.nama_shift, jam_masuk: formShift.jam_masuk, jam_pulang: formShift.jam_pulang
      }).eq('id', formShift.id);
      if (error) showToast('Gagal update: ' + error.message, 'error');
      else { showToast('Shift diperbarui!', 'success'); resetForm(); fetchData(); }
    } else {
      const { error } = await supabase.from('master_shift').insert({
        nama_shift: formShift.nama_shift, jam_masuk: formShift.jam_masuk, jam_pulang: formShift.jam_pulang
      });
      if (error) showToast('Gagal menambah: ' + error.message, 'error');
      else { showToast('Shift ditambahkan!', 'success'); resetForm(); fetchData(); }
    }
  };

  const handleEditClick = (shift) => {
    setFormShift({ id: shift.id, nama_shift: shift.nama_shift, jam_masuk: shift.jam_masuk, jam_pulang: shift.jam_pulang });
    setIsEditShift(true);
    window.scrollTo(0, 0);
  };

  const handleDelete = async (id, nama) => {
    if (!confirm(`Hapus shift "${nama}"?`)) return;
    const { error } = await supabase.from('master_shift').delete().eq('id', id);
    if (error) showToast('Gagal menghapus: ' + error.message, 'error');
    else { showToast('Shift dihapus!', 'success'); fetchData(); }
  };

  const resetForm = () => {
    setFormShift({ id: null, nama_shift: '', jam_masuk: '', jam_pulang: '' });
    setIsEditShift(false);
  };

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER - Kembali ke Manajemen Shift */}
      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/admin/shift')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Master Shift</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Atur jam kerja & shift</p>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        <div style={{ background: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: '700', color: '#1e293b', margin: 0 }}>
              {isEditShift ? 'Edit Shift' : 'Tambah Shift Baru'}
            </h3>
            {isEditShift && (
              <button onClick={resetForm} style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>Batal</button>
            )}
          </div>
          
          <form onSubmit={handleShiftSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Nama Shift</label>
              <input type="text" placeholder="Contoh: Shift Pagi, Sabtu Setengah Hari" value={formShift.nama_shift} onChange={(e) => setFormShift({...formShift, nama_shift: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} required />
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Jam Masuk</label>
                <input type="time" value={formShift.jam_masuk} onChange={(e) => setFormShift({...formShift, jam_masuk: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} required />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Jam Pulang</label>
                <input type="time" value={formShift.jam_pulang} onChange={(e) => setFormShift({...formShift, jam_pulang: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} required />
              </div>
            </div>
            <button type="submit" style={{ background: isEditShift ? '#f59e0b' : '#10b981', color: 'white', padding: '10px', borderRadius: '10px', border: 'none', fontWeight: 'bold', cursor: 'pointer', marginTop: '6px' }}>
              {isEditShift ? 'Update Shift' : '+ Tambah Shift'}
            </button>
          </form>
        </div>

        <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '12px', color: '#1e293b' }}>Daftar Shift</h3>
        {loading ? <p style={{ textAlign: 'center', color: '#64748b' }}>Memuat...</p> : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {masterShift.map((s) => (
              <div key={s.id} style={{ background: 'white', padding: '14px 16px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderLeft: '4px solid #3b82f6' }}>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: '#1e293b' }}>{s.nama_shift}</div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>{s.jam_masuk.substring(0,5)} - {s.jam_pulang.substring(0,5)}</div>
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button onClick={() => handleEditClick(s)} style={{ background: '#eff6ff', border: 'none', color: '#2563eb', padding: '6px', borderRadius: '8px', cursor: 'pointer' }}>✏️</button>
                  <button onClick={() => handleDelete(s.id, s.nama_shift)} style={{ background: '#fef2f2', border: 'none', color: '#ef4444', padding: '6px', borderRadius: '8px', cursor: 'pointer' }}>🗑️</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}