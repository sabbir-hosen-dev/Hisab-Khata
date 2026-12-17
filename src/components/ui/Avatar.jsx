import { initials } from '../../utils/format'
const SIZES = { xs: 'h-6 w-6 text-[10px]', sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-14 w-14 text-lg', xl: 'h-20 w-20 text-2xl' }
export default function Avatar({ src, name, size = 'md' }) {
  if (src) return <img src={src} alt={name || ''} referrerPolicy="no-referrer" loading="lazy" className={`${SIZES[size]} shrink-0 rounded-full border border-gray-200 object-cover dark:border-gray-700`} />
  return <div className={`${SIZES[size]} flex shrink-0 items-center justify-center rounded-full bg-brand-600 font-semibold text-white`} aria-label={name}>{initials(name)}</div>
}
