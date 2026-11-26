import { useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, updateDoc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { Moon, Sun, LogOut, BarChart3, Save, Eye, EyeOff } from 'lucide-react';
import { auth, db } from '../../config/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import Avatar from '../../components/ui/Avatar';
import ImageUploader from '../../components/ui/ImageUploader';

export default function SettingsPage() {
  const { user, userProfile, logout, refreshProfile } = useAuth();
  const { theme, toggleTheme, hideBalance, toggleHideBalance } = useTheme();
  const [fullName, setFullName] = useState(userProfile?.fullName || '');
  const [photoURL, setPhotoURL] = useState(userProfile?.photoURL || '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      await updateProfile(auth.currentUser, { displayName: fullName, photoURL });
      await updateDoc(doc(db, 'users', user.uid), { fullName: fullName.trim(), photoURL });
      await refreshProfile();
      setMsg({ type: 'ok', text: 'প্রোফাইল সফলভাবে আপডেট হয়েছে।' });
    } catch (err) {
      setMsg({ type: 'err', text: err.message || 'প্রোফাইল আপডেট করা যায়নি।' });
    } finally {
      setSaving(false);
    }
  };

  const rowCls = 'w-full p-4 flex items-center justify-between text-sm';

  return (
    <div className="space-y-5">
      <h2 className="text-lg font-bold">সেটিংস ও প্রোফাইল</h2>

      <form onSubmit={handleSaveProfile} className="card p-4 space-y-4">
        <div className="flex items-center gap-3.5">
          <Avatar src={photoURL || userProfile?.photoURL} name={fullName} size="lg" />
          <div className="min-w-0">
            <p className="text-sm font-bold truncate">{userProfile?.fullName}</p>
            <p className="text-xs text-gray-500 truncate">{userProfile?.email}</p>
            <span className="inline-block mt-1 text-[10px] px-2 py-0.5 bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-400 rounded-full">
              কারেন্সি: BDT (৳)
            </span>
          </div>
        </div>

        {msg.text && (
          <p className={`text-xs font-medium ${msg.type === 'ok' ? 'text-brand-600' : 'text-red-500'}`}>{msg.text}</p>
        )}

        <div>
          <label className="label">পূর্ণ নাম</label>
          <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="input" />
        </div>

        <ImageUploader value={photoURL} onChange={setPhotoURL} label="প্রোফাইল ছবি পরিবর্তন করুন" />

        <button type="submit" disabled={saving} className="btn-primary w-full py-2.5">
          <Save className="w-4 h-4" />
          <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'প্রোফাইল সেভ করুন'}</span>
        </button>
      </form>

      <div className="card divide-y divide-gray-100 dark:divide-gray-800 overflow-hidden">
        <button onClick={toggleTheme} className={rowCls}>
          <span className="font-medium">অ্যাপ থিম ({theme === 'dark' ? 'ডার্ক মোড' : 'লাইট মোড'})</span>
          {theme === 'dark' ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-gray-500" />}
        </button>
        <button onClick={toggleHideBalance} className={rowCls}>
          <span className="font-medium">ব্যালেন্স লুকিয়ে রাখুন ({hideBalance ? 'চালু' : 'বন্ধ'})</span>
          {hideBalance ? <EyeOff className="w-5 h-5 text-gray-500" /> : <Eye className="w-5 h-5 text-gray-500" />}
        </button>
        <Link to="/reports" className={rowCls}>
          <span className="font-medium">স্মার্ট আর্থিক রিপোর্ট ও এক্সপোর্ট</span>
          <BarChart3 className="w-5 h-5 text-brand-600" />
        </Link>
        <button onClick={logout} className={`${rowCls} text-rose-600 font-semibold`}>
          <span>লগআউট করুন</span>
          <LogOut className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
