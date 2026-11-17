'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { ChevronLeft, ArrowUpRight, History } from 'lucide-react'

interface WithdrawalRecord {
  id: string
  amount: number
  currency: string
  status: string
  wallet_address?: string
  created_at: string
}

export default function WithdrawalsRecordPage() {
  const [activeStatus, setActiveStatus] = useState<'all' | 'completed' | 'pending'>('all')
  const [withdrawals, setWithdrawals] = useState<WithdrawalRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchWithdrawalsRecord() {
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.user) {
        const { data, error } = await supabase
          .from('transactions')
          .select('*')
          .eq('user_id', session.user.id)
          .eq('type', 'withdrawal')
          .order('created_at', { ascending: false })

        if (data && !error) {
          setWithdrawals(data)
        }
      }
      setLoading(false)
    }
    fetchWithdrawalsRecord()
  }, [])

  const filteredWithdrawals = withdrawals.filter((item) => {
    if (activeStatus === 'all') return true
    return item.status?.toLowerCase() === activeStatus
  })

  return (
    <div className="min-h-screen bg-gray-50 max-w-md mx-auto relative font-sans pb-10 shadow-xl">
      
      {/* Top Green Header */}
      <div className="bg-[#3ba000] text-white px-4 py-3.5 flex items-center justify-between sticky top-0 z-10">
        <Link href="/wallet" className="text-white hover:opacity-80 shrink-0">
          <ChevronLeft size={24} />
        </Link>
        <h1 className="text-base font-medium tracking-wide">Withdrawals record</h1>
        <div className="w-6"></div>
      </div>

      {/* Filter Tabs (All / Completed / Pending) */}
      <div className="bg-white grid grid-cols-3 border-b border-gray-200 text-center text-xs font-medium">
        <button
          onClick={() => setActiveStatus('all')}
          className={`py-3 border-b-2 transition-colors ${
            activeStatus === 'all'
              ? 'border-[#3ba000] text-[#3ba000] font-semibold'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          All
        </button>
        <button
          onClick={() => setActiveStatus('completed')}
          className={`py-3 border-b-2 transition-colors ${
            activeStatus === 'completed'
              ? 'border-[#3ba000] text-[#3ba000] font-semibold'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Completed
        </button>
        <button
          onClick={() => setActiveStatus('pending')}
          className={`py-3 border-b-2 transition-colors ${
            activeStatus === 'pending'
              ? 'border-[#3ba000] text-[#3ba000] font-semibold'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Pending
        </button>
      </div>

      {/* Withdrawals List */}
      <div className="p-4 space-y-3">
        {loading ? (
          <div className="text-center py-12 text-sm text-gray-400">
            Loading withdrawals record...
          </div>
        ) : filteredWithdrawals.length === 0 ? (
          <div className="bg-white rounded-xl p-10 text-center shadow-sm border border-gray-100 mt-4">
            <div className="w-12 h-12 rounded-full bg-purple-50 text-purple-500 flex items-center justify-center mx-auto mb-3">
              <History size={22} />
            </div>
            <p className="text-sm font-medium text-gray-700">No withdrawal records yet</p>
            <p className="text-xs text-gray-400 mt-1">
              Your crypto withdrawal requests and status will appear here.
            </p>
            <Link
              href="/wallet/withdraw"
              className="inline-block mt-4 bg-[#3ba000] text-white text-xs px-5 py-2 rounded-full hover:bg-[#328800] transition-colors"
            >
              Withdraw Now
            </Link>
          </div>
        ) : (
          filteredWithdrawals.map((item) => (
            <div
              key={item.id}
              className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between"
            >
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-full bg-red-50 text-red-500 flex items-center justify-center shrink-0">
                  <ArrowUpRight size={18} />
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-800">
                    {item.currency || 'USDT'} Withdrawal
                  </div>
                  <div className="text-[11px] text-gray-400 mt-0.5">
                    {new Date(item.created_at).toLocaleString()}
                  </div>
                  {item.wallet_address && (
                    <div className="text-[10px] text-gray-400 mt-0.5 truncate max-w-[160px]">
                      To: {item.wallet_address}
                    </div>
                  )}
                </div>
              </div>

              <div className="text-right">
                <div className="text-sm font-bold text-red-500">
                  -${Number(item.amount).toFixed(2)}
                </div>
                <div
                  className={`text-[10px] mt-0.5 capitalize font-medium ${
                    item.status === 'completed' || item.status === 'approved'
                      ? 'text-emerald-600'
                      : item.status === 'rejected'
                      ? 'text-red-500'
                      : 'text-amber-500'
                  }`}
                >
                  {item.status || 'Pending'}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

    </div>
  )
}