import { useState } from 'react';
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, Lock, LogIn } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const loginSchema = z.object({
  email: z.string().email('সঠিক ইমেইল ঠিকানা দিন'),
  password: z.string().min(6, 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে'),
});

export default function Login() {
  const { user, loading, loginWithEmail, loginWithGoogle, resetPassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';
  const [authError, setAuthError] = useState('');
  const [resetMsg, setResetMsg] = useState('');

  const {
    register, handleSubmit, getValues, formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema) });

  if (!loading && user) return <Navigate to={from} replace />;

  const onSubmit = async (data) => {
    setAuthError('');
    setResetMsg('');
    try {
      await loginWithEmail(data.email, data.password);
      navigate(from, { replace: true });
    } catch {
      setAuthError('ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।');
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError('');
    try {
      await loginWithGoogle();
      navigate(from, { replace: true });
    } catch {
      setAuthError('Google সাইন-ইন সম্পন্ন করা যায়নি।');
    }
  };

  const handleForgotPassword = async () => {
    const email = getValues('email');
    if (!email) {
      setAuthError('পাসওয়ার্ড রিসেট করতে উপরে আপনার ইমেইল লিখুন।');
      return;
    }
    try {
      await resetPassword(email);
      setResetMsg('আপনার ইমেইলে পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে।');
      setAuthError('');
    } catch {
      setAuthError('রিসেট লিংক পাঠানো যায়নি। ইমেইলটি যাচাই করুন।');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md card shadow-sm p-6 space-y-5">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold text-brand-600">হিসাব খাতা</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">প্রতিটি টাকার হিসাব থাকুক আপনার হাতেই</p>
        </div>

        {authError && <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-xs">{authError}</div>}
        {resetMsg && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 text-xs">{resetMsg}</div>}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">ইমেইল</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              <input type="email" {...register('email')} placeholder="example@email.com" className="input pl-9" />
            </div>
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-medium">পাসওয়ার্ড</label>
              <button type="button" onClick={handleForgotPassword} className="text-xs text-brand-600 hover:underline">
                পাসওয়ার্ড ভুলে গেছেন?
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              <input type="password" {...register('password')} placeholder="••••••••" className="input pl-9" />
            </div>
            {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password.message}</p>}
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-2.5 text-sm">
            <LogIn className="w-4 h-4" />
            <span>{isSubmitting ? 'লগইন হচ্ছে...' : 'লগইন করুন'}</span>
          </button>
        </form>

        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-gray-200 dark:border-gray-800" />
          <span className="shrink mx-3 text-xs text-gray-400">অথবা</span>
          <div className="flex-grow border-t border-gray-200 dark:border-gray-800" />
        </div>

        <button type="button" onClick={handleGoogleLogin} className="btn-outline w-full py-2.5 text-sm">
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" className="w-4 h-4" />
          <span>Google দিয়ে চালিয়ে যান</span>
        </button>

        <p className="text-center text-xs text-gray-500">
          নতুন অ্যাকাউন্ট প্রয়োজন?{' '}
          <Link to="/register" className="text-brand-600 font-semibold hover:underline">
            রেজিস্ট্রেশন করুন
          </Link>
        </p>
      </div>
    </div>
  );
}
