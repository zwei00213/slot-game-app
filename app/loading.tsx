export default function Loading() {
  return (
    <div className="min-h-screen bg-gray-100 max-w-md mx-auto flex flex-col items-center justify-center gap-3 font-sans">
      <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      <p className="text-xs font-semibold text-emerald-700 tracking-wide">
        Loading...
      </p>
    </div>
  )
}