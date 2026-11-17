'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { supabase } from '@/lib/supabase'

export default function DepositHistoryPage() {
  const [records, setRecords] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchDeposits = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setLoading(false)
        return
      }
      const { data } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .eq('type', 'deposit')
        .order('created_at', { ascending: false })
      setRecords(data || [])
      setLoading(false)
    }
    fetchDeposits()
  }, [])

  return (
    <div className="min-h-screen bg-gray-50 max-w-md mx-auto relative font-sans pb-10 shadow-xl">
      <div className="bg-[#3ba000] text-white px-4 py-3.5 flex items-center justify-between">
        <Link href="/wallet/deposit" className="text-white hover:opacity-80 shrink-0">
          <ChevronLeft size={24} />
        </Link>
        <h1 className="text-base font-medium tracking-wide">Deposit Record</h1>
        <div className="w-6" />
      </div>

      <div className="p-4 space-y-3">
        {loading ? (
          <p className="text-center text-xs text-gray-500 py-10">Loading records...</p>
        ) : records.length === 0 ? (
          <p className="text-center text-xs text-gray-400 py-10">No deposit records yet.</p>
        ) : (
          records.map((item) => (
            <div key={item.id} className="bg-white p-3.5 rounded-xl border border-gray-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-800">
                  +{item.amount} {item.coin}
                </span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${
                    item.status === 'approved'
                      ? 'bg-green-100 text-green-700'
                      : item.status === 'rejected'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {item.status}
                </span>
              </div>
              <div className="text-xs text-gray-500">Network: {item.network}</div>
              <div className="text-[11px] text-gray-400">
                {new Date(item.created_at).toLocaleString()}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}