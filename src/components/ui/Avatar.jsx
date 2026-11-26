export default function Avatar({ src, name = 'U', size = 'md', className = '' }) {
  const sizes = { sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm', lg: 'w-14 h-14 text-lg', xl: 'w-20 h-20 text-2xl' };
  const initial = (name || 'U').trim().charAt(0).toUpperCase();

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${sizes[size]} rounded-full object-cover border border-gray-200 dark:border-gray-700 shrink-0 ${className}`}
      />
    );
  }
  return (
    <div className={`${sizes[size]} rounded-full bg-brand-600 text-white font-semibold flex items-center justify-center shrink-0 ${className}`}>
      {initial}
    </div>
  );
}
