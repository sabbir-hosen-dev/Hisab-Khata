export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-8" style={{ paddingTop: 'calc(var(--safe-t) + 32px)' }}>
      <div className="card w-full max-w-md space-y-5 p-6">
        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-bold text-brand-600">{title}</h1>
          <p className="text-xs text-gray-500">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  )
}
