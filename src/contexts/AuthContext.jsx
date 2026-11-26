import { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, googleProvider } from '../config/firebase';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const skipSync = useRef(false); // রেজিস্ট্রেশনের সময় ডাবল প্রোফাইল তৈরি ঠেকাতে

  const loadProfile = async (firebaseUser, nameOverride) => {
    if (!firebaseUser) {
      setUserProfile(null);
      return;
    }
    const userRef = doc(db, 'users', firebaseUser.uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        userId: firebaseUser.uid,
        fullName: nameOverride || firebaseUser.displayName || 'ব্যবহারকারী',
        email: firebaseUser.email || '',
        photoURL: firebaseUser.photoURL || '',
        preferredCurrency: 'BDT',
        currentBalance: 0,
        totalIncome: 0,
        totalExpense: 0,
        totalSavings: 0,
        createdAt: serverTimestamp(),
        lastLogin: serverTimestamp(),
      });
      const fresh = await getDoc(userRef);
      setUserProfile({ id: fresh.id, ...fresh.data() });
    } else {
      updateDoc(userRef, { lastLogin: serverTimestamp() }).catch(() => {});
      setUserProfile({ id: snap.id, ...snap.data() });
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        if (!skipSync.current) {
          try {
            await loadProfile(currentUser);
          } catch (e) {
            console.error('প্রোফাইল লোড করা যায়নি', e);
          }
        }
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const loginWithGoogle = () => signInWithPopup(auth, googleProvider);
  const loginWithEmail = (email, password) => signInWithEmailAndPassword(auth, email, password);

  const registerWithEmail = async (fullName, email, password) => {
    skipSync.current = true;
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: fullName });
      await loadProfile(cred.user, fullName);
      return cred;
    } finally {
      skipSync.current = false;
    }
  };

  const resetPassword = (email) => sendPasswordResetEmail(auth, email);
  const logout = () => signOut(auth);

  // শুধু রিফ্রেশ (lastLogin আবার আপডেট করে না)
  const refreshProfile = async () => {
    if (!auth.currentUser) return;
    const snap = await getDoc(doc(db, 'users', auth.currentUser.uid));
    if (snap.exists()) setUserProfile({ id: snap.id, ...snap.data() });
  };

  return (
    <AuthContext.Provider
      value={{ user, userProfile, loading, loginWithGoogle, loginWithEmail, registerWithEmail, resetPassword, logout, refreshProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
