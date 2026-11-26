import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { User, Mail, Lock } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const registerSchema = z.object({
  fullName: z.string().min(2, 'আপনার পূর্ণ নাম লিখুন'),
  email: z.string().email('সঠিক ইমেইল দিন'),
  password: z.string().min(6, 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে'),
});

export default function Register() {
  const { user, loading, registerWithEmail } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const {
    register, handleSubmit, formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(registerSchema) });

  if (!loading && user && !isSubmitting) return <Navigate to="/" replace />;

  const onSubmit = async (data) => {
    setError('');
    try {
      await registerWithEmail(data.fullName, data.email, data.password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(
        err.code === 'auth/email-already-in-use' ? 'এই ইমেইলটি ইতিমধ্যে ব্যবহৃত হয়েছে।' : 'রেজিস্ট্রেশন ব্যর্থ হয়েছে।'
      );
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md card shadow-sm p-6 space-y-5">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold text-brand-600">নতুন অ্যাকাউন্ট</h1>
          <p className="text-xs text-gray-500">হিসাব খাতায় আপনার ব্যক্তিগত ও অর্থ হিসাব শুরু করুন</p>
        </div>

        {error && <div className="p-3 rounded-xl bg-red-50 text-red-600 text-xs">{error}</div>}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">পূর্ণ নাম</label>
            <div className="relative">
              <User className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              <input type="text" {...register('fullName')} placeholder="আপনার নাম" className="input pl-9" />
            </div>
            {errors.fullName && <p className="text-xs text-red-500 mt-1">{errors.fullName.message}</p>}
          </div>
          <div>
            <label className="label">ইমেইল</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              <input type="email" {...register('email')} placeholder="example@email.com" className="input pl-9" />
            </div>
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <label className="label">পাসওয়ার্ড</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              <input type="password" {...register('password')} placeholder="কমপক্ষে ৬ অক্ষর" className="input pl-9" />
            </div>
            {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password.message}</p>}
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-2.5 text-sm">
            {isSubmitting ? 'অ্যাকাউন্ট তৈরি হচ্ছে...' : 'অ্যাকাউন্ট তৈরি করুন'}
          </button>
        </form>

        <p className="text-center text-xs text-gray-500">
          ইতিমধ্যে অ্যাকাউন্ট আছে?{' '}
          <Link to="/login" className="text-brand-600 font-semibold hover:underline">
            লগইন করুন
          </Link>
        </p>
      </div>
    </div>
  );
}
