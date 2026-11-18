'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { ChevronLeft, ChevronRight, ArrowDownLeft, ArrowUpRight, FileText, History, CreditCard } from 'lucide-react'

export default function WalletPage() {
  const [totalBalance, setTotalBalance] = useState('0.00')
  const [margin, setMargin] = useState('0.00')
  const [availableBalance, setAvailableBalance] = useState('0.00')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchWalletData() {
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.user) {
        // available_balance အစား balance ကိုသာ တိုက်ရိုက်ဆွဲထုတ်သုံးစွဲမည်
        const { data: walletData, error } = await supabase
          .from('wallets')
          .select('balance, margin')
          .eq('user_id', session.user.id)
          .single()

        if (walletData && !error) {
          const bal = walletData.balance ? walletData.balance.toString() : '0.00'
          const mag = walletData.margin ? walletData.margin.toString() : '0.00'
          
          setTotalBalance(bal)
          setMargin(mag)
          setAvailableBalance(bal) // ဆိုင်၏ balance တိုင်းသည် available balance ဖြစ်စေရန်
        }
      }
      setLoading(false)
    }
    fetchWalletData()
  }, [])

  return (
    <div className="min-h-screen bg-gray-100 max-w-md mx-auto relative font-sans pb-10 shadow-xl">
      
      {/* Top Vibrant Green Header */}
      <div className="bg-[#3ba000] text-white px-4 pt-4 pb-6 shadow-md">
        <div className="flex items-center justify-between mb-6">
          <Link href="/mine" className="text-white hover:text-gray-100">
            <ChevronLeft size={24} />
          </Link>
          <h1 className="text-base font-semibold tracking-wide">wallet</h1>
          <div className="w-6"></div>
        </div>

        <div className="grid grid-cols-3 gap-1 text-center pt-2">
          <div>
            <div className="text-[10px] text-emerald-100 mb-1">Total balance ($)</div>
            <div className="text-sm font-bold truncate">
              {loading ? '...' : totalBalance}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-emerald-100 mb-1">Margin ($)</div>
            <div className="text-sm font-bold truncate">
              {loading ? '...' : margin}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-emerald-100 mb-1">Available Balance ($)</div>
            <div className="text-sm font-bold truncate">
              {loading ? '...' : availableBalance}
            </div>
          </div>
        </div>
      </div>

      {/* Wallet Options List */}
      <div className="bg-white mt-3 shadow-sm divide-y divide-gray-100">
        
        {/* Deposit */}
        <Link href="/wallet/deposit" className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 text-left">
          <div className="flex items-center space-x-3">
            <span className="text-blue-500 bg-blue-50 p-2 rounded-lg"><ArrowDownLeft size={18} /></span>
            <span className="text-sm font-medium text-gray-800">Deposit</span>
          </div>
          <ChevronRight size={18} className="text-gray-400" />
        </Link>

        {/* Withdraw */}
        <Link href="/wallet/withdraw" className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 text-left">
          <div className="flex items-center space-x-3">
            <span className="text-emerald-600 bg-emerald-50 p-2 rounded-lg"><ArrowUpRight size={18} /></span>
            <span className="text-sm font-medium text-gray-800">withdraw</span>
          </div>
          <ChevronRight size={18} className="text-gray-400" />
        </Link>

        {/* Billing Details */}
        <Link href="/wallet/billing" className="flex items-center justify-between px-5 py-4 hover:bg-gray-50">
          <div className="flex items-center space-x-3">
            <span className="text-amber-500 bg-amber-50 p-2 rounded-lg"><FileText size={18} /></span>
            <span className="text-sm font-medium text-gray-800">Billing Details</span>
          </div>
          <ChevronRight size={18} className="text-gray-400" />
        </Link>

        {/* Deposit History */}
        <Link href="/wallet/deposit-history" className="flex items-center justify-between px-5 py-4 hover:bg-gray-50">
          <div className="flex items-center space-x-3">
            <span className="text-emerald-500 bg-emerald-50 p-2 rounded-lg"><History size={18} /></span>
            <span className="text-sm font-medium text-gray-800">Deposit History</span>
          </div>
          <ChevronRight size={18} className="text-gray-400" />
        </Link>

        {/* Withdrawals Record */}
        <Link href="/wallet/withdrawals-record" className="flex items-center justify-between px-5 py-4 hover:bg-gray-50">
          <div className="flex items-center space-x-3">
            <span className="text-purple-500 bg-purple-50 p-2 rounded-lg"><History size={18} /></span>
            <span className="text-sm font-medium text-gray-800">Withdrawals record</span>
          </div>
          <ChevronRight size={18} className="text-gray-400" />
        </Link>

        {/* USDT Wallet */}
        <Link href="/wallet/usdt" className="flex items-center justify-between px-5 py-4 hover:bg-gray-50">
          <div className="flex items-center space-x-3">
            <span className="text-emerald-600 bg-emerald-50 p-2 rounded-lg"><CreditCard size={18} /></span>
            <span className="text-sm font-medium text-gray-800">USDT wallet</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-xs text-gray-400">For currency wallet withdrawals</span>
            <ChevronRight size={18} className="text-gray-400" />
          </div>
        </Link>

      </div>

    </div>
  )
}