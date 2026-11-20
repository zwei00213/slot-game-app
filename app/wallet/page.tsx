'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { useLanguage } from '@/lib/i18n'
import {
  ChevronLeft,
  ChevronRight,
  ArrowDownLeft,
  ArrowUpRight,
  FileText,
  History,
  CreditCard,
} from 'lucide-react'

function Amazon3DWalletWatermark() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 overflow-hidden flex items-center justify-end pr-4 opacity-20"
    >
      <div
        className="flex flex-col items-center justify-center"
        style={{
          transform: 'perspective(550px) rotateX(14deg) rotateY(-16deg) scale(1.12)',
          filter: 'drop-shadow(0 8px 14px rgba(0, 0, 0, 0.35))',
        }}
      >
        <span className="text-white font-black tracking-tight text-2xl leading-none">
          amazon
        </span>
        <svg
          viewBox="0 0 120 34"
          className="w-24 h-7 -mt-0.5"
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

export default function WalletPage() {
  const { t } = useLanguage()
  const [totalBalance, setTotalBalance] = useState('0.00')
  const [margin, setMargin] = useState('0.00')
  const [availableBalance, setAvailableBalance] = useState('0.00')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchWalletData() {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (session?.user) {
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
          setAvailableBalance(bal)
        }
      }
      setLoading(false)
    }
    fetchWalletData()
  }, [])

  return (
    <div className="min-h-screen bg-gray-100 max-w-md mx-auto relative font-sans pb-10 shadow-xl">
      {/* Top Amazon Orange Header with 3D Logo Watermark */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#ff6600] via-[#ff7700] to-[#ff9900] text-white px-4 pt-4 pb-6 shadow-md">
        <Amazon3DWalletWatermark />

        <div className="relative z-10 flex items-center justify-between mb-6">
          <Link href="/mine" className="text-white hover:text-orange-100">
            <ChevronLeft size={24} />
          </Link>
          <h1 className="text-base font-semibold tracking-wide">
            {t('wallet')}
          </h1>
          <div className="w-6"></div>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-1 text-center pt-2">
          <div>
            <div className="text-[10px] text-orange-100 mb-1">
              Total {t('balance')} ($)
            </div>
            <div className="text-sm font-bold truncate">
              {loading ? '...' : totalBalance}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-orange-100 mb-1">Margin ($)</div>
            <div className="text-sm font-bold truncate">
              {loading ? '...' : margin}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-orange-100 mb-1">
              Available {t('balance')} ($)
            </div>
            <div className="text-sm font-bold truncate">
              {loading ? '...' : availableBalance}
            </div>
          </div>
        </div>
      </div>

      {/* Wallet Options List */}
      <div className="bg-white mt-3 shadow-sm divide-y divide-gray-100">
        {/* Deposit */}
        <Link
          href="/wallet/deposit"
          className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 text-left"
        >
          <div className="flex items-center space-x-3">
            <span className="text-blue-500 bg-blue-50 p-2 rounded-lg">
              <ArrowDownLeft size={18} />
            </span>
            <span className="text-sm font-medium text-gray-800">
              {t('deposit')}
            </span>
          </div>
          <ChevronRight size={18} className="text-gray-400" />
        </Link>

        {/* Withdraw */}
        <Link
          href="/wallet/withdraw"
          className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 text-left"
        >
          <div className="flex items-center space-x-3">
            <span className="text-[#ff6600] bg-orange-50 p-2 rounded-lg">
              <ArrowUpRight size={18} />
            </span>
            <span className="text-sm font-medium text-gray-800">
              {t('withdraw')}
            </span>
          </div>
          <ChevronRight size={18} className="text-gray-400" />
        </Link>

        {/* Billing Details */}
        <Link
          href="/wallet/billing"
          className="flex items-center justify-between px-5 py-4 hover:bg-gray-50"
        >
          <div className="flex items-center space-x-3">
            <span className="text-amber-500 bg-amber-50 p-2 rounded-lg">
              <FileText size={18} />
            </span>
            <span className="text-sm font-medium text-gray-800">
              {t('transactionHistory')}
            </span>
          </div>
          <ChevronRight size={18} className="text-gray-400" />
        </Link>

        {/* Deposit History */}
        <Link
          href="/wallet/deposit-history"
          className="flex items-center justify-between px-5 py-4 hover:bg-gray-50"
        >
          <div className="flex items-center space-x-3">
            <span className="text-[#ff6600] bg-orange-50 p-2 rounded-lg">
              <History size={18} />
            </span>
            <span className="text-sm font-medium text-gray-800">
              {t('depositHistory')}
            </span>
          </div>
          <ChevronRight size={18} className="text-gray-400" />
        </Link>

        {/* Withdrawals Record */}
        <Link
          href="/wallet/withdrawals-record"
          className="flex items-center justify-between px-5 py-4 hover:bg-gray-50"
        >
          <div className="flex items-center space-x-3">
            <span className="text-purple-500 bg-purple-50 p-2 rounded-lg">
              <History size={18} />
            </span>
            <span className="text-sm font-medium text-gray-800">
              {t('withdraw')} ({t('transactionHistory')})
            </span>
          </div>
          <ChevronRight size={18} className="text-gray-400" />
        </Link>

        {/* USDT Wallet */}
        <Link
          href="/wallet/usdt"
          className="flex items-center justify-between px-5 py-4 hover:bg-gray-50"
        >
          <div className="flex items-center space-x-3">
            <span className="text-[#ff6600] bg-orange-50 p-2 rounded-lg">
              <CreditCard size={18} />
            </span>
            <span className="text-sm font-medium text-gray-800">
              USDT {t('wallet')}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-xs text-gray-400">{t('walletAddress')}</span>
            <ChevronRight size={18} className="text-gray-400" />
          </div>
        </Link>
      </div>
    </div>
  )
}