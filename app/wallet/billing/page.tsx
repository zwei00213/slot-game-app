'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { ChevronLeft, ArrowDownLeft, ArrowUpRight, FileText } from 'lucide-react'

interface Transaction {
  id: string
  type: 'deposit' | 'withdrawal' | 'order' | 'commission'
  amount: number
  currency: string
  status: string
  description: string
  created_at: string
}

function Amazon3DBillingWatermark() {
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

export default function BillingDetailsPage() {
  const [activeTab, setActiveTab] = useState<'all' | 'deposit' | 'withdrawal'>('all')
  const [records, setRecords] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchBillingRecords() {
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.user) {
        const { data, error } = await supabase
          .from('transactions')
          .select('*')
          .eq('user_id', session.user.id)
          .order('created_at', { ascending: false })

        if (data && !error) {
          setRecords(data)
        }
      }
      setLoading(false)
    }
    fetchBillingRecords()
  }, [])

  const filteredRecords = records.filter((item) => {
    if (activeTab === 'all') return true
    return item.type === activeTab
  })

  return (
    <div className="min-h-screen bg-gray-50 max-w-md mx-auto relative font-sans pb-10 shadow-xl">
      {/* Top Amazon Orange Header with 3D Logo Watermark */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#ff6600] via-[#ff7700] to-[#ff9900] text-white px-4 py-3.5 flex items-center justify-between sticky top-0 z-10 shadow-sm">
        <Amazon3DBillingWatermark />
        <Link href="/wallet" className="relative z-10 text-white hover:opacity-80 shrink-0">
          <ChevronLeft size={24} />
        </Link>
        <h1 className="relative z-10 text-base font-semibold tracking-wide">Billing Details</h1>
        <div className="w-6"></div>
      </div>

      {/* Filter Tabs (All / Deposit / Withdrawals) */}
      <div className="bg-white grid grid-cols-3 border-b border-gray-200 text-center text-xs font-medium">
        <button
          onClick={() => setActiveTab('all')}
          className={`py-3 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'all'
              ? 'border-[#ff6600] text-[#ff6600] font-semibold'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          All
        </button>
        <button
          onClick={() => setActiveTab('deposit')}
          className={`py-3 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'deposit'
              ? 'border-[#ff6600] text-[#ff6600] font-semibold'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Deposit
        </button>
        <button
          onClick={() => setActiveTab('withdrawal')}
          className={`py-3 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'withdrawal'
              ? 'border-[#ff6600] text-[#ff6600] font-semibold'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Withdrawals
        </button>
      </div>

      {/* Records List */}
      <div className="p-4 space-y-3">
        {loading ? (
          <div className="text-center py-12 text-sm text-gray-400">
            Loading billing details...
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="bg-white rounded-xl p-10 text-center shadow-sm border border-gray-100 mt-4">
            <div className="w-12 h-12 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mx-auto mb-3">
              <FileText size={22} />
            </div>
            <p className="text-sm font-medium text-gray-700">No billing records found</p>
            <p className="text-xs text-gray-400 mt-1">
              Your deposit, withdrawal, and order transactions will appear here.
            </p>
          </div>
        ) : (
          filteredRecords.map((item) => {
            const isPositive = item.type === 'deposit' || item.type === 'commission'
            return (
              <div
                key={item.id}
                className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between"
              >
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      isPositive
                        ? 'bg-orange-50 text-[#ff6600]'
                        : 'bg-red-50 text-red-500'
                    }`}
                  >
                    {isPositive ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-gray-800 capitalize">
                      {item.description || `${item.type} (${item.currency || 'USDT'})`}
                    </div>
                    <div className="text-[11px] text-gray-400 mt-0.5">
                      {new Date(item.created_at).toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div
                    className={`text-sm font-bold ${
                      isPositive ? 'text-[#e65c00]' : 'text-red-500'
                    }`}
                  >
                    {isPositive ? '+' : '-'}${Number(item.amount).toFixed(2)}
                  </div>
                  <div
                    className={`text-[10px] mt-0.5 capitalize font-medium ${
                      item.status === 'completed' || item.status === 'approved'
                        ? 'text-[#ff6600]'
                        : item.status === 'rejected'
                        ? 'text-red-500'
                        : 'text-amber-500'
                    }`}
                  >
                    {item.status || 'Completed'}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

    </div>
  )
}