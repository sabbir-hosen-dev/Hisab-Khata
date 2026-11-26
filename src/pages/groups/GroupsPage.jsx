import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, UserPlus, Users, ChevronRight } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import Modal from '../../components/ui/Modal';
import Avatar from '../../components/ui/Avatar';
import ImageUploader from '../../components/ui/ImageUploader';
import { createGroup, joinGroupByCode, fetchUserGroups } from '../../services/groups/groupService';

export default function GroupsPage() {
  const { userProfile } = useAuth();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadGroups = useCallback(async () => {
    if (!userProfile?.userId) return;
    setLoadError('');
    try {
      setGroups(await fetchUserGroups(userProfile.userId));
    } catch (e) {
      console.error(e);
      setLoadError('গ্রুপের তালিকা লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, [userProfile]);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await createGroup(userProfile, { name, description, photoURL });
      setName('');
      setDescription('');
      setPhotoURL('');
      setCreateOpen(false);
      await loadGroups();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await joinGroupByCode(userProfile, inviteCode);
      setInviteCode('');
      setJoinOpen(false);
      await loadGroups();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">যৌথ গ্রুপ হিসাব</h2>
          <p className="text-xs text-gray-500">বন্ধু, পরিবার বা মেসের যৌথ হিসাব</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { setError(''); setJoinOpen(true); }} className="btn-outline">
            <UserPlus className="w-4 h-4 text-brand-600" />
            <span>জয়েন</span>
          </button>
          <button onClick={() => { setError(''); setCreateOpen(true); }} className="btn-primary">
            <Plus className="w-4 h-4" />
            <span>নতুন গ্রুপ</span>
          </button>
        </div>
      </div>

      {loadError && <p className="text-xs text-red-500">{loadError}</p>}

      {loading ? (
        <div className="space-y-2.5 animate-pulse">
          {[1, 2].map((i) => (
            <div key={i} className="h-20 card" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="card p-10 text-center space-y-2">
          <Users className="w-8 h-8 text-gray-400 mx-auto" />
          <p className="text-sm font-semibold">আপনি এখনো কোনো গ্রুপে যুক্ত হননি</p>
          <p className="text-xs text-gray-500">নতুন গ্রুপ তৈরি করুন অথবা ইনভাইট কোড দিয়ে জয়েন করুন।</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {groups.map((grp) => (
            <Link
              key={grp.groupId}
              to={`/groups/${grp.groupId}`}
              className="card p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800/40 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Avatar src={grp.photoURL} name={grp.name} size="lg" />
                <div className="min-w-0">
                  <h3 className="text-sm font-bold truncate">{grp.name}</h3>
                  <p className="text-xs text-gray-500 truncate">{grp.description || 'যৌথ হিসাব খাতা'}</p>
                  <span className="inline-block mt-1 text-[10px] font-mono bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">
                    কোড: {grp.inviteCode}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 shrink-0" />
            </Link>
          ))}
        </div>
      )}

      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="নতুন গ্রুপ তৈরি করুন">
        <form onSubmit={handleCreate} className="space-y-3.5">
          {error && <p className="text-xs text-red-500">{error}</p>}
          <div>
            <label className="label">গ্রুপের নাম *</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="যেমন: মেস বাজার হিসাব / কক্সবাজার ট্যুর" className="input" />
          </div>
          <div>
            <label className="label">বিবরণ</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="সংক্ষিপ্ত বর্ণনা..." className="input" />
          </div>
          <ImageUploader value={photoURL} onChange={setPhotoURL} label="গ্রুপের ছবি (ঐচ্ছিক)" />
          <button type="submit" disabled={busy} className="btn-primary w-full py-2.5 text-sm">
            {busy ? 'তৈরি হচ্ছে...' : 'গ্রুপ তৈরি করুন'}
          </button>
        </form>
      </Modal>

      <Modal isOpen={joinOpen} onClose={() => setJoinOpen(false)} title="ইনভাইট কোড দিয়ে জয়েন করুন">
        <form onSubmit={handleJoin} className="space-y-3.5">
          {error && <p className="text-xs text-red-500">{error}</p>}
          <div>
            <label className="label">৬-অক্ষরের ইনভাইট কোড *</label>
            <input
              required maxLength={6} value={inviteCode} onChange={(e) => setInviteCode(e.target.value)}
              placeholder="যেমন: A8K92P" className="input text-center font-mono uppercase tracking-widest text-base"
            />
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full py-2.5 text-sm">
            {busy ? 'যুক্ত হচ্ছে...' : 'গ্রুপে যুক্ত হন'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
