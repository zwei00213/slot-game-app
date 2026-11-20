'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { ChevronLeft } from 'lucide-react'

function Amazon3DWithdrawWatermark() {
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

export default function WithdrawPage() {
  const router = useRouter()
  const [availableBalance, setAvailableBalance] = useState(0)
  const [selectedCurrency, setSelectedCurrency] = useState('USDT')
  const [network, setNetwork] = useState('Ethereum (ERC20)')
  const [address, setAddress] = useState('')
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    async function fetchBalance() {
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.user) {
        const { data, error } = await supabase
          .from('wallets')
          .select('balance')
          .eq('user_id', session.user.id)
          .single()

        if (data && !error) {
          setAvailableBalance(Number(data.balance || 0))
        }
      }
    }
    fetchBalance()
  }, [])

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault()
    const withdrawAmount = Number(amount)

    if (!address.trim()) {
      alert('Please enter your wallet address.')
      return
    }

    if (isNaN(withdrawAmount) || withdrawAmount <= 0) {
      alert('Please enter a valid withdrawal amount.')
      return
    }

    if (withdrawAmount > availableBalance) {
      alert('Insufficient balance.')
      return
    }

    setLoading(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) {
        alert('Please login first.')
        router.push('/login')
        return
      }

      const { error: wdError } = await supabase.from('withdrawals').insert([
        {
          user_id: session.user.id,
          amount: withdrawAmount,
          address: address,
          status: 'pending'
        }
      ])

      if (wdError) throw wdError

      alert('Withdrawal request successful. Please wait for admin approval.')
      router.push('/wallet/withdrawals-record')
    } catch (err: any) {
      alert('Error: ' + (err.message || 'Operation failed.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 max-w-md mx-auto relative font-sans pb-10 shadow-xl">
      {/* Header (Amazon Orange + 3D Logo Watermark) */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#ff6600] via-[#ff7700] to-[#ff9900] text-white px-4 py-4 flex items-center justify-between shadow-md">
        <Amazon3DWithdrawWatermark />
        <Link href="/wallet" className="relative z-10 text-white hover:text-orange-100">
          <ChevronLeft size={24} />
        </Link>
        <h1 className="relative z-10 text-base font-semibold tracking-wide">Withdraw</h1>
        <Link href="/wallet/withdrawals-record" className="relative z-10 text-xs font-medium text-white hover:underline">
          Record
        </Link>
      </div>

      <div className="p-4 space-y-4">
        {/* Available Balance Box */}
        <div className="bg-white p-4 rounded-xl border border-orange-100 shadow-sm flex justify-between items-center">
          <span className="text-sm text-gray-600 font-medium">Available Balance</span>
          <span className="text-xl font-bold text-[#ff6600]">${availableBalance.toFixed(2)}</span>
        </div>

        <form onSubmit={handleWithdraw} className="space-y-4">
          {/* Select Currency */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Select Currency</label>
            <div className="grid grid-cols-4 gap-2">
              {['USDT', 'ETH', 'USDC', 'BTC'].map((curr) => (
                <button
                  type="button"
                  key={curr}
                  onClick={() => setSelectedCurrency(curr)}
                  className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    selectedCurrency === curr
                      ? 'bg-[#ff6600] text-white border-[#ff6600] shadow'
                      : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  {curr}
                </button>
              ))}
            </div>
          </div>

          {/* Network */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Network</label>
            <select
              value={network}
              onChange={(e) => setNetwork(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-gray-800 focus:outline-none focus:border-[#ff6600]"
            >
              <option value="Ethereum (ERC20)">Ethereum (ERC20)</option>
              <option value="Tron (TRC20)">Tron (TRC20)</option>
              <option value="BNB Smart Chain (BEP20)">BNB Smart Chain (BEP20)</option>
            </select>
          </div>

          {/* Receiving Wallet Address */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Receiving Wallet Address</label>
            <input
              type="text"
              required
              placeholder={`Enter your ${selectedCurrency} wallet address`}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-gray-800 focus:outline-none focus:border-[#ff6600]"
            />
          </div>

          {/* Withdrawal Amount */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-semibold text-gray-600">Withdrawal Amount (USD)</label>
              <button
                type="button"
                onClick={() => setAmount(availableBalance.toString())}
                className="text-xs text-[#ff6600] font-bold hover:underline cursor-pointer"
              >
                All
              </button>
            </div>
            <input
              type="number"
              step="any"
              required
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-gray-800 focus:outline-none focus:border-[#ff6600]"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-[#ff6600] to-[#ff9900] hover:from-[#e65c00] hover:to-[#e68a00] text-white font-bold py-3 rounded-xl text-sm transition shadow-lg shadow-[#ff6600]/20 mt-4 disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Processing...' : 'Confirm Withdraw'}
          </button>
        </form>
      </div>
    </div>
  )
}