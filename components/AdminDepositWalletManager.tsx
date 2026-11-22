'use client'

import { useState, useEffect, useCallback } from 'react'
import { Wallet, Save, RefreshCw, Plus } from 'lucide-react'
import { supabase } from '@/lib/supabase'

interface DepositWalletRow {
  id?: string
  symbol: string
  name: string
  network: string
  address: string
  warning?: string | null
  is_active?: boolean
}

export default function AdminDepositWalletManager() {
  const [wallets, setWallets] = useState<DepositWalletRow[]>([])
  const [loading, setLoading] = useState(true)
  const [savingSymbol, setSavingSymbol] = useState<string | null>(null)

  const [newSymbol, setNewSymbol] = useState('')
  const [newNetwork, setNewNetwork] = useState('')
  const [newAddress, setNewAddress] = useState('')
  const [adding, setAdding] = useState(false)

  const loadWallets = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('deposit_wallets')
      .select('*')
      .order('symbol', { ascending: true })

    if (!error && data) {
      setWallets(data)
    } else if (error) {
      console.error('Load deposit_wallets error:', error)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    loadWallets()
  }, [loadWallets])

  const handleFieldChange = (
    symbol: string,
    field: 'network' | 'address' | 'warning' | 'is_active',
    value: string | boolean
  ) => {
    setWallets((prev) =>
      prev.map((w) => (w.symbol === symbol ? { ...w, [field]: value } : w))
    )
  }

  const handleSaveWallet = async (wallet: DepositWalletRow) => {
    if (!wallet.address.trim() || !wallet.network.trim()) {
      alert('Network နှင့် Wallet Address ကို ဖြည့်ပါ။')
      return
    }

    setSavingSymbol(wallet.symbol)
    const { error } = await supabase
      .from('deposit_wallets')
      .update({
        network: wallet.network.trim(),
        address: wallet.address.trim(),
        warning: (wallet.warning ?? '').trim(),
        is_active: wallet.is_active ?? true,
        updated_at: new Date().toISOString(),
      })
      .eq('symbol', wallet.symbol)

    setSavingSymbol(null)

    if (!error) {
      alert(`${wallet.symbol} Deposit Wallet ကို ပြင်ဆင်သိမ်းဆည်းပြီးပါပြီ။`)
    } else {
      alert(`သိမ်းဆည်းရာတွင် မှားယွင်းမှု ရှိပါသည်။ (${error.message})`)
    }
  }

  const handleAddWallet = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanSymbol = newSymbol.trim().toUpperCase()
    const cleanNetwork = newNetwork.trim()
    const cleanAddress = newAddress.trim()

    if (!cleanSymbol || !cleanNetwork || !cleanAddress) {
      alert('Coin Symbol၊ Network နှင့် Wallet Address အားလုံးကို ဖြည့်ပါ။')
      return
    }

    setAdding(true)
    const { error } = await supabase.from('deposit_wallets').upsert(
      {
        symbol: cleanSymbol,
        name: `${cleanSymbol} deposit`,
        network: cleanNetwork,
        address: cleanAddress,
        warning: `Only send ${cleanNetwork} assets to this address. Other assets will be lost forever.`,
        is_active: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'symbol' }
    )
    setAdding(false)

    if (!error) {
      setNewSymbol('')
      setNewNetwork('')
      setNewAddress('')
      alert(`${cleanSymbol} Wallet ထည့်သွင်းပြီးပါပြီ။`)
      await loadWallets()
    } else {
      alert(`ထည့်သွင်းရာတွင် မှားယွင်းမှု ရှိပါသည်။ (${error.message})`)
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-md p-5 space-y-5 font-sans">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-gray-800 flex items-center gap-2">
          <Wallet className="text-[#ff6600]" size={18} /> Deposit Wallet Control
        </h2>
        <button
          type="button"
          onClick={loadWallets}
          className="text-xs text-[#ff6600] hover:underline flex items-center gap-1 cursor-pointer"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {loading ? (
        <p className="text-xs text-gray-400 py-4 text-center">Loading wallets...</p>
      ) : (
        <div className="space-y-3">
          {wallets.map((wallet) => (
            <div
              key={wallet.symbol}
              className="border border-gray-200 rounded-lg p-3.5 space-y-2.5 bg-gray-50/50"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-900">
                  {wallet.symbol} ({wallet.name})
                </span>
                <label className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wallet.is_active ?? true}
                    onChange={(e) =>
                      handleFieldChange(wallet.symbol, 'is_active', e.target.checked)
                    }
                    className="accent-[#ff6600] cursor-pointer"
                  />
                  <span>Active</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-gray-500 mb-0.5">
                    Network
                  </label>
                  <input
                    type="text"
                    value={wallet.network}
                    onChange={(e) =>
                      handleFieldChange(wallet.symbol, 'network', e.target.value)
                    }
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-md text-xs bg-white focus:outline-none focus:border-[#ff6600]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-500 mb-0.5">
                    Wallet Address
                  </label>
                  <input
                    type="text"
                    value={wallet.address}
                    onChange={(e) =>
                      handleFieldChange(wallet.symbol, 'address', e.target.value)
                    }
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-md text-xs font-mono bg-white focus:outline-none focus:border-[#ff6600]"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => handleSaveWallet(wallet)}
                  disabled={savingSymbol === wallet.symbol}
                  className="px-3 py-1.5 bg-[#ff6600] hover:bg-[#e65c00] text-white text-xs font-semibold rounded-md flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Save size={13} />
                  {savingSymbol === wallet.symbol ? 'Saving...' : 'Save Wallet'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleAddWallet} className="pt-3 border-t border-gray-100 space-y-2.5">
        <p className="text-xs font-semibold text-gray-700 flex items-center gap-1">
          <Plus size={14} className="text-[#ff6600]" /> Add / Update Coin Wallet
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="text"
            value={newSymbol}
            onChange={(e) => setNewSymbol(e.target.value)}
            placeholder="Symbol (e.g. TRX)"
            className="px-2.5 py-1.5 border border-gray-300 rounded-md text-xs focus:outline-none focus:border-[#ff6600]"
          />
          <input
            type="text"
            value={newNetwork}
            onChange={(e) => setNewNetwork(e.target.value)}
            placeholder="Network (e.g. Tron TRC20)"
            className="px-2.5 py-1.5 border border-gray-300 rounded-md text-xs focus:outline-none focus:border-[#ff6600]"
          />
          <input
            type="text"
            value={newAddress}
            onChange={(e) => setNewAddress(e.target.value)}
            placeholder="Wallet Address"
            className="px-2.5 py-1.5 border border-gray-300 rounded-md text-xs font-mono focus:outline-none focus:border-[#ff6600]"
          />
        </div>
        <button
          type="submit"
          disabled={adding}
          className="px-3.5 py-1.5 bg-gray-800 hover:bg-gray-900 text-white text-xs font-semibold rounded-md cursor-pointer disabled:opacity-50"
        >
          {adding ? 'Adding...' : 'Save Coin'}
        </button>
      </form>
    </div>
  )
}