import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { fetchPersonalTransactions, fetchArchivedTransactions } from '../services/transactions/personalTransactionService';

export function usePersonalFinance() {
  const { user, refreshProfile } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [archives, setArchives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    if (!user) return;
    setError('');
    try {
      const [txList, archList] = await Promise.all([
        fetchPersonalTransactions(user.uid),
        fetchArchivedTransactions(user.uid),
      ]);
      setTransactions(txList);
      setArchives(archList);
    } catch (e) {
      console.error(e);
      setError('লেনদেনের তথ্য লোড করতে সমস্যা হয়েছে।');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const reloadAll = useCallback(async () => {
    await Promise.all([loadData(), refreshProfile()]);
  }, [loadData, refreshProfile]);

  return { transactions, archives, loading, error, reloadAll };
}
