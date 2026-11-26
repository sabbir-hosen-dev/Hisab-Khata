import { useState, useRef } from 'react';
import { Camera, X, Loader2 } from 'lucide-react';
import { uploadImageToImgBB } from '../../services/imgbb/uploadImage';

export default function ImageUploader({ value, onChange, label = 'রিসিট / ছবি যুক্ত করুন (ঐচ্ছিক)' }) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    setProgress(10);
    try {
      const result = await uploadImageToImgBB(file, setProgress);
      onChange(result.url);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-1.5">
      <label className="label">{label}</label>
      {value ? (
        <div className="relative w-28 h-28 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700">
          <img src={value} alt="প্রিভিউ" className="w-full h-full object-cover" />
          <button
            type="button"
            onClick={() => onChange('')}
            className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-full shadow"
            aria-label="ছবি সরান"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="w-full py-3 px-4 border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl flex items-center justify-center gap-2 text-xs text-gray-600 dark:text-gray-400 hover:border-brand-500 transition disabled:opacity-70"
        >
          {uploading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
              <span>আপলোড হচ্ছে... {progress}%</span>
            </>
          ) : (
            <>
              <Camera className="w-4 h-4 text-brand-600" />
              <span>ছবি নির্বাচন করুন (JPG, PNG, WebP)</span>
            </>
          )}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
