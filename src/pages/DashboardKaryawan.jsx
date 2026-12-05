import { useNavigate } from 'react-router-dom';
import { Clock, Calendar, Wallet } from 'lucide-react'; // Menggunakan ikon profesional

export default function DashboardKaryawan() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Biru */}
      <div className="bg-gradient-to-r from-blue-900 to-blue-500 p-6 pb-16 rounded-b-3xl text-white">
        <p className="text-sm opacity-80">HELLO, BUDI!</p>
        <h1 className="text-2xl font-bold">NIP: 2024001</h1>
      </div>

      {/* Grid Menu */}
      <div className="px-6 -mt-8">
        <div className="bg-white p-4 rounded-2xl shadow-md mb-6 flex justify-between items-center">
          <div>
            <p className="font-bold">31 Dec, 2024</p>
            <p className="text-xs text-gray-500">Jangan lupa absen hari ini!</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {/* Tombol Menu */}
          <div onClick={() => navigate('/attendance')} className="flex flex-col items-center cursor-pointer">
            <div className="bg-white p-4 rounded-2xl shadow-sm mb-2 text-blue-600">
              <Clock size={28} />
            </div>
            <span className="text-xs font-semibold text-center">Attendance</span>
          </div>
          
          <div className="flex flex-col items-center cursor-pointer opacity-50">
            <div className="bg-white p-4 rounded-2xl shadow-sm mb-2 text-gray-600">
              <Calendar size={28} />
            </div>
            <span className="text-xs font-semibold text-center">Leave</span>
          </div>

          <div className="flex flex-col items-center cursor-pointer opacity-50">
            <div className="bg-white p-4 rounded-2xl shadow-sm mb-2 text-gray-600">
              <Wallet size={28} />
            </div>
            <span className="text-xs font-semibold text-center">Payslip</span>
          </div>
        </div>
      </div>
    </div>
  );
}