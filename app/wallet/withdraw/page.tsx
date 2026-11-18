'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { ChevronLeft } from 'lucide-react'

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
        // wallets table မှ balance ကို တိုက်ရိုက်ဆွဲထုတ်ခြင်း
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
      alert('ကျေးဇူးပြု၍ Wallet လိပ်စာ ထည့်သွင်းပါ။')
      return
    }

    if (isNaN(withdrawAmount) || withdrawAmount <= 0) {
      alert('ကျေးဇူးပြု၍ မှန်ကန်သော ငွေထုတ်ပမာဏ ထည့်သွင်းပါ။')
      return
    }

    if (withdrawAmount > availableBalance) {
      alert('ငွေလက်ကျန် မလုံလောက်ပါ။')
      return
    }

    setLoading(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) {
        alert('ကျေးဇူးပြု၍ အရင် Login ဝင်ပါ။')
        router.push('/login')
        return
      }

      // Withdrawals ဇယားထဲသို့ ထည့်သွင်းခြင်း
      const { error: wdError } = await supabase.from('withdrawals').insert([
        {
          user_id: session.user.id,
          amount: withdrawAmount,
          coin: selectedCurrency,
          network: network,
          address: address,
          status: 'pending'
        }
      ])

      if (wdError) throw wdError

      alert('ငွေထုတ်ယူရန် လျှောက်ထားမှု အောင်မြင်ပါသည်။ Admin အတည်ပြုချက်ကို စောင့်ဆိုင်းပါ။')
      router.push('/wallet/withdrawals-record')
    } catch (err: any) {
      alert('အမှားအယွင်းရှိနေပါသည်: ' + (err.message || 'မအောင်မြင်ပါ။'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 max-w-md mx-auto relative font-sans pb-10 shadow-xl">
      {/* Header */}
      <div className="bg-[#3ba000] text-white px-4 py-4 flex items-center justify-between shadow-md">
        <Link href="/wallet" className="text-white hover:text-gray-100">
          <ChevronLeft size={24} />
        </Link>
        <h1 className="text-base font-semibold tracking-wide">Withdraw</h1>
        <Link href="/wallet/withdrawals-record" className="text-xs font-medium text-white hover:underline">
          Record
        </Link>
      </div>

      <div className="p-4 space-y-4">
        {/* Available Balance Box */}
        <div className="bg-white p-4 rounded-xl border border-emerald-100 shadow-sm flex justify-between items-center">
          <span className="text-sm text-gray-600 font-medium">Available Balance</span>
          <span className="text-xl font-bold text-emerald-600">${availableBalance.toFixed(2)}</span>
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
                  className={`py-2 rounded-xl text-xs font-bold border transition ${
                    selectedCurrency === curr
                      ? 'bg-[#3ba000] text-white border-[#3ba000] shadow'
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
              className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-gray-800 focus:outline-none focus:border-[#3ba000]"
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
              className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-gray-800 focus:outline-none focus:border-[#3ba000]"
            />
          </div>

          {/* Withdrawal Amount */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-semibold text-gray-600">Withdrawal Amount (USD)</label>
              <button
                type="button"
                onClick={() => setAmount(availableBalance.toString())}
                className="text-xs text-[#3ba000] font-bold hover:underline"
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
              className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-gray-800 focus:outline-none focus:border-[#3ba000]"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#3ba000] hover:bg-[#348c00] text-white font-bold py-3 rounded-xl text-sm transition shadow-lg shadow-[#3ba000]/20 mt-4 disabled:opacity-50"
          >
            {loading ? 'Processing...' : 'Confirm Withdraw'}
          </button>
        </form>
      </div>
    </div>
  )
}