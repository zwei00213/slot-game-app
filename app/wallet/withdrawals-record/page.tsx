'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { supabase } from '@/lib/supabase'

function Amazon3DWithdrawalsRecordWatermark() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 overflow-hidden flex items-center justify-end pr-4 opacity-20"
    >
      <div
        className="flex flex-col items-center justify-center"
        style={{
          transform: 'perspective(500px) rotateX(12deg) rotateY(-14deg) scale(1.05)',
          filter: 'drop-shadow(0 6px 10px rgba(0, 0, 0, 0.35))',
        }}
      >
        <span className="text-white font-black tracking-tight text-lg leading-none">
          amazon
        </span>
        <svg
          viewBox="0 0 120 34"
          className="w-16 h-5 -mt-0.5"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M12 12C34 27 72 28 99 14"
            stroke="#ffffff"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M91 10L102 13L98 23"
            stroke="#ffffff"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  )
}

export default function WithdrawalsRecordPage() {
  const [records, setRecords] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchWithdrawals = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) {
        setLoading(false)
        return
      }

      const { data, error } = await supabase
        .from('withdrawals')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })

      if (!error && data) {
        setRecords(data)
      }
      setLoading(false)
    }
    fetchWithdrawals()
  }, [])

  return (
    <div className="min-h-screen bg-gray-50 max-w-md mx-auto relative font-sans pb-10 shadow-xl">
      {/* Top Amazon Orange Header with 3D Logo Watermark */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#ff6600] via-[#ff7700] to-[#ff9900] text-white px-4 py-3.5 flex items-center justify-between shadow-sm">
        <Amazon3DWithdrawalsRecordWatermark />
        <Link href="/wallet/withdraw" className="relative z-10 text-white hover:opacity-80 shrink-0">
          <ChevronLeft size={24} />
        </Link>
        <h1 className="relative z-10 text-base font-semibold tracking-wide">Withdrawal Record</h1>
        <div className="w-6" />
      </div>

      <div className="p-4 space-y-3">
        {loading ? (
          <p className="text-center text-xs text-gray-500 py-10">Loading records...</p>
        ) : records.length === 0 ? (
          <p className="text-center text-xs text-gray-400 py-10">No withdrawal records yet.</p>
        ) : (
          records.map((item) => (
            <Link key={item.id} href={`/wallet/withdrawals-record/${item.id}`} className="block">
              <div className="bg-white p-3.5 rounded-xl border border-gray-200 space-y-1.5 shadow-sm hover:border-[#ff6600] transition">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-gray-800">
                    -${Number(item.amount || 0).toFixed(2)} USDT
                  </span>
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-medium capitalize ${
                      item.status === 'approved'
                        ? 'bg-orange-100 text-[#e65c00]'
                        : item.status === 'rejected'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {item.status || 'pending'}
                  </span>
                </div>
                <div className="text-xs text-gray-500 break-all font-mono">To: {item.address || item.wallet_address || '-'}</div>
                <div className="text-[11px] text-gray-400">
                  {new Date(item.created_at).toLocaleString()}
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  )
}