'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'
import { supabase } from '@/lib/supabase'

export default function WithdrawPage() {
  const router = useRouter()
  const [coin, setCoin] = useState('USDT')
  const [network, setNetwork] = useState('Ethereum (ERC20)')
  const [walletAddress, setWalletAddress] = useState('')
  const [amount, setAmount] = useState('')
  const [availableBalance, setAvailableBalance] = useState<number>(0)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const fetchBalance = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase
        .from('wallets')
        .select('available_balance, balance')
        .eq('user_id', user.id)
        .single()
      if (data) {
        setAvailableBalance(Number(data.available_balance ?? data.balance ?? 0))
      }
    }
    fetchBalance()
  }, [])

  const handleCoinChange = (selected: string) => {
    setCoin(selected)
    if (selected === 'BTC') {
      setNetwork('Bitcoin')
    } else {
      setNetwork('Ethereum (ERC20)')
    }
  }

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault()
    const numAmount = Number(amount)
    if (!walletAddress.trim()) {
      alert('Please enter your receiving wallet address')
      return
    }
    if (!numAmount || numAmount <= 0) {
      alert('Please enter a valid withdrawal amount')
      return
    }
    if (numAmount > availableBalance) {
      alert('Insufficient available balance')
      return
    }

    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        alert('Please log in first')
        setLoading(false)
        return
      }

      const { error } = await supabase.from('transactions').insert({
        user_id: user.id,
        type: 'withdraw',
        coin,
        network,
        amount: numAmount,
        wallet_address: walletAddress.trim(),
        status: 'pending',
      })

      if (error) throw error

      alert('Withdrawal request submitted successfully!')
      router.push('/wallet/withdrawals-record')
    } catch (err: any) {
      alert(err.message || 'Failed to submit withdrawal')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto relative font-sans pb-10 shadow-xl">
      <div className="bg-[#3ba000] text-white px-4 py-3.5 flex items-center justify-between">
        <Link href="/wallet" className="text-white hover:opacity-80 shrink-0">
          <ChevronLeft size={24} />
        </Link>
        <h1 className="text-base font-medium tracking-wide">Withdraw</h1>
        <Link href="/wallet/withdrawals-record" className="text-xs text-white hover:underline shrink-0">
          Record
        </Link>
      </div>

      <form onSubmit={handleWithdraw} className="p-4 space-y-5">
        {/* Available Balance Card */}
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center justify-between">
          <span className="text-xs text-gray-600">Available Balance</span>
          <span className="text-lg font-bold text-[#3ba000]">${availableBalance.toFixed(2)}</span>
        </div>

        {/* Select Coin */}
        <div>
          <label className="text-xs font-medium text-gray-600 block mb-1.5">Select Currency</label>
          <div className="grid grid-cols-4 gap-2">
            {['USDT', 'ETH', 'USDC', 'BTC'].map((item) => (
              <button
                type="button"
                key={item}
                onClick={() => handleCoinChange(item)}
                className={`py-2 rounded-lg text-xs font-medium border transition-colors ${
                  coin === item
                    ? 'bg-[#3ba000] text-white border-[#3ba000]'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {/* Network */}
        <div>
          <label className="text-xs font-medium text-gray-600 block mb-1">Network</label>
          <input
            type="text"
            value={network}
            onChange={(e) => setNetwork(e.target.value)}
            className="w-full bg-gray-50 border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-800"
          />
        </div>

        {/* Receiving Wallet Address */}
        <div>
          <label className="text-xs font-medium text-gray-600 block mb-1">
            Receiving Wallet Address
          </label>
          <input
            type="text"
            value={walletAddress}
            onChange={(e) => setWalletAddress(e.target.value)}
            placeholder={`Enter your ${coin} wallet address`}
            className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-800 font-mono focus:outline-none focus:border-[#3ba000]"
          />
        </div>

        {/* Withdrawal Amount */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-medium text-gray-600">Withdrawal Amount (USD)</label>
            <button
              type="button"
              onClick={() => setAmount(String(availableBalance))}
              className="text-xs text-[#3ba000] font-medium hover:underline"
            >
              All
            </button>
          </div>
          <input
            type="number"
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-800 focus:outline-none focus:border-[#3ba000]"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#3ba000] hover:bg-[#328800] disabled:opacity-50 text-white font-medium py-3 rounded-full text-sm transition-colors mt-4"
        >
          {loading ? 'Processing...' : 'Confirm Withdraw'}
        </button>
      </form>
    </div>
  )
}