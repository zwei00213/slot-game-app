'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ChevronLeft,
  Check,
  Copy,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useLanguage } from '@/lib/i18n'

interface DepositOptionItem {
  name: string
  symbol: string
  network: string
  address: string
  warning: string
  logo: React.ReactNode
}

function Amazon3DDepositWatermark() {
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

function getCoinLogo(symbol: string) {
  switch (symbol.toUpperCase()) {
    case 'USDT':
      return (
        <div className="w-8 h-8 rounded-full bg-[#26A17B] flex items-center justify-center shrink-0">
          <svg className="w-5 h-5 text-white fill-current" viewBox="0 0 24 24">
            <path d="M13.5 11.2v-2.4h4.8V6H5.7v2.8h4.8v2.4c-3.7.2-6.5 1-6.5 2s2.8 1.8 6.5 2v4.8h3v-4.8c3.7-.2 6.5-1 6.5-2s-2.8-1.8-6.5-2zm-1.5 3.1c-3.3 0-5.5-.6-5.5-1.1s2.2-1.1 5.5-1.1 5.5.6 5.5 1.1-2.2 1.1-5.5 1.1z" />
          </svg>
        </div>
      )
    case 'ETH':
      return (
        <div className="w-8 h-8 rounded-full bg-[#4169E1] flex items-center justify-center shrink-0">
          <svg className="w-4 h-4 text-white fill-current" viewBox="0 0 24 24">
            <path d="M12 2L5.5 12.2 12 16l6.5-3.8L12 2zm0 15.6l-6.5-3.8L12 22l6.5-8.2-6.5 3.8z" />
          </svg>
        </div>
      )
    case 'USDC':
      return (
        <div className="w-8 h-8 rounded-full bg-[#2775CA] flex items-center justify-center shrink-0">
          <svg className="w-5 h-5 text-white fill-current" viewBox="0 0 24 24">
            <path d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 18a8 8 0 110-16 8 8 0 010 16zm.8-9.2c-1.2-.3-1.6-.6-1.6-1.2 0-.6.5-1 1.4-1 .8 0 1.3.3 1.5.9l1.3-.5c-.3-.9-1-1.5-2-1.7V6h-1.5v1.3c-1.3.2-2.2 1-2.2 2.2 0 1.3.9 2 2.5 2.4 1.3.3 1.7.7 1.7 1.3 0 .7-.6 1.1-1.5 1.1-.9 0-1.5-.4-1.8-1.1l-1.3.5c.3 1 1.1 1.7 2.3 1.9V17h1.5v-1.3c1.4-.2 2.3-1.1 2.3-2.3 0-1.4-.9-2.2-2.6-2.6z" />
          </svg>
        </div>
      )
    case 'BTC':
      return (
        <div className="w-8 h-8 rounded-full bg-[#F7931A] flex items-center justify-center shrink-0">
          <svg className="w-4 h-4 text-white fill-current" viewBox="0 0 24 24">
            <path d="M16.6 10.6c.4-1.5-.9-2.3-2.5-2.8l.5-2-1.2-.3-.5 2c-.3-.1-.7-.2-1-.2l.5-2-1.2-.3-.5 2c-.3-.1-.5-.1-.8-.2l-1.7-.4-.3 1.3s.9.2.9.2c.5.1.6.4.6.7l-.6 2.4c0 .1.1.1.1.1h-.1l-.9 3.5c-.1.2-.2.4-.6.3 0 0-.9-.2-.9-.2l-.6 1.4 1.6.4c.3.1.6.2.9.2l-.5 2.1 1.2.3.5-2c.3.1.7.2 1 .2l-.5 2 1.2.3.5-2c2.1.4 3.7.2 4.4-1.7.5-1.5 0-2.4-1.1-2.9.8-.2 1.4-.8 1.6-2zm-2.8 3.9c-.4 1.5-2.9.7-3.7.5l.7-2.7c.8.2 3.4.6 3 2.2zm.4-4c-.3 1.4-2.4.7-3.1.5l.6-2.4c.7.2 2.9.5 2.5 1.9z" />
          </svg>
        </div>
      )
    default:
      return (
        <div className="w-8 h-8 rounded-full bg-[#ff6600] flex items-center justify-center shrink-0 text-white text-xs font-bold">
          {symbol.slice(0, 3)}
        </div>
      )
  }
}

const DEFAULT_OPTIONS: DepositOptionItem[] = [
  {
    name: 'USDT deposit',
    symbol: 'USDT',
    network: 'Ethereum (ERC20)',
    address: '0xE60B3C0d7D230761d844d5571075919b616e3169',
    warning:
      'Only send Ethereum (ERC20) assets to this address. Other assets will be lost forever.',
    logo: getCoinLogo('USDT'),
  },
  {
    name: 'ETH deposit',
    symbol: 'ETH',
    network: 'Ethereum (ERC20)',
    address: '0xE60B3C0d7D230761d844d5571075919b616e3169',
    warning:
      'Only send Ethereum (ERC20) assets to this address. Other assets will be lost forever.',
    logo: getCoinLogo('ETH'),
  },
  {
    name: 'USDC deposit',
    symbol: 'USDC',
    network: 'Ethereum (ERC20)',
    address: '0xE60B3C0d7D230761d844d5571075919b616e3169',
    warning:
      'Only send Ethereum (ERC20) assets to this address. Other assets will be lost forever.',
    logo: getCoinLogo('USDC'),
  },
  {
    name: 'BTC deposit',
    symbol: 'BTC',
    network: 'Bitcoin',
    address: 'bc1qhwa35jtuc5hf75649cqgrhr58av62dpqu0vyy7',
    warning:
      'Only send Bitcoin assets to this address. Other assets will be lost forever.',
    logo: getCoinLogo('BTC'),
  },
]

export default function DepositPage() {
  const router = useRouter()
  const { t } = useLanguage()
  const [options, setOptions] = useState<DepositOptionItem[]>(DEFAULT_OPTIONS)
  const [selectedOption, setSelectedOption] = useState('USDT deposit')
  const [showAddressModal, setShowAddressModal] = useState(false)
  const [copied, setCopied] = useState(false)
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    async function loadWallets() {
      const { data, error } = await supabase
        .from('deposit_wallets')
        .select('symbol, name, network, address, warning, is_active')
        .eq('is_active', true)

      if (!error && data && data.length > 0) {
        const mapped: DepositOptionItem[] = data.map((row: any) => ({
          name: row.name || `${row.symbol} deposit`,
          symbol: row.symbol,
          network: row.network,
          address: row.address,
          warning:
            row.warning ||
            `Only send ${row.network} assets to this address. Other assets will be lost forever.`,
          logo: getCoinLogo(row.symbol),
        }))
        setOptions(mapped)
        setSelectedOption(mapped[0].name)
      }
    }

    loadWallets()
  }, [])

  const currentCoin =
    options.find((opt) => opt.name === selectedOption) || options[0]

  const handleCopy = () => {
    navigator.clipboard.writeText(currentCoin.address)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleSubmitDeposit = async () => {
    if (!amount || Number(amount) <= 0) {
      alert(t('enterAmount'))
      return
    }
    setLoading(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) {
        alert('Please log in first')
        setLoading(false)
        return
      }

      const { error } = await supabase.from('transactions').insert({
        user_id: user.id,
        type: 'deposit',
        coin: currentCoin.symbol,
        network: currentCoin.network,
        amount: Number(amount),
        wallet_address: currentCoin.address,
        status: 'pending',
      })

      if (error) throw error

      alert(`${t('deposit')} - ${t('pending')}`)
      router.push('/wallet/deposit-history')
    } catch (err: any) {
      alert(err.message || 'Failed to submit deposit')
    } finally {
      setLoading(false)
    }
  }

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
    currentCoin.address
  )}`

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto relative font-sans pb-10 shadow-xl">
      <div className="relative overflow-hidden bg-gradient-to-r from-[#ff6600] via-[#ff7700] to-[#ff9900] text-white px-4 py-3.5 flex items-center justify-between shadow-sm">
        <Amazon3DDepositWatermark />
        <Link href="/wallet" className="relative z-10 text-white hover:opacity-80 shrink-0">
          <ChevronLeft size={24} />
        </Link>
        <h1 className="relative z-10 text-base font-semibold tracking-wide">
          {t('deposit')}
        </h1>
        <Link
          href="/wallet/deposit-history"
          className="relative z-10 text-xs text-white hover:underline shrink-0 font-medium"
        >
          {t('depositHistory')}
        </Link>
      </div>

      <div className="divide-y divide-gray-200 border-b border-gray-200 px-4">
        {options.map((opt) => {
          const isSelected = selectedOption === opt.name
          return (
            <div
              key={opt.name}
              onClick={() => {
                setSelectedOption(opt.name)
                setShowAddressModal(false)
              }}
              className="flex items-center justify-between py-4 cursor-pointer"
            >
              <div className="flex items-center space-x-3.5">
                {opt.logo}
                <div>
                  <span className="text-sm text-gray-900 font-normal block">
                    {opt.symbol} {t('deposit')}
                  </span>
                  <span className="text-xs text-gray-400">{opt.network}</span>
                </div>
              </div>
              <div>
                {isSelected ? (
                  <div className="w-6 h-6 rounded-full bg-[#ff6600] flex items-center justify-center shadow-xs">
                    <Check size={15} className="text-white stroke-[3]" />
                  </div>
                ) : (
                  <div className="w-6 h-6 rounded-full border border-gray-300 bg-white"></div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {!showAddressModal && (
        <div className="px-4 mt-7">
          <button
            type="button"
            onClick={() => {
              setShowAddressModal(true)
              setCopied(false)
            }}
            className="w-full bg-gradient-to-r from-[#ff6600] to-[#ff9900] hover:from-[#e65c00] hover:to-[#e68a00] text-white font-medium py-3 rounded-full text-sm transition-all cursor-pointer shadow-sm"
          >
            {t('confirmOrder')}
          </button>
        </div>
      )}

      {showAddressModal && (
        <div className="mx-4 mt-6 p-4 border border-orange-100 rounded-2xl bg-gray-50 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-gray-800">
              {currentCoin.symbol} {t('deposit')}
            </span>
            <span className="text-xs bg-orange-100 text-[#e65c00] px-2.5 py-1 rounded-full font-semibold">
              {currentCoin.network}
            </span>
          </div>

          <div className="flex flex-col items-center justify-center bg-white p-4 rounded-xl border border-gray-200">
            <img
              src={qrCodeUrl}
              alt={`${currentCoin.symbol} QR Code`}
              className="w-44 h-44 object-contain"
            />
            <span className="text-[11px] text-gray-400 mt-2">
              {t('deposit')} ({currentCoin.symbol})
            </span>
          </div>

          <div>
            <label className="text-xs text-gray-500 block mb-1">
              {t('walletAddress')}
            </label>
            <div className="flex items-center justify-between bg-white border border-gray-300 rounded-lg p-2.5">
              <span className="text-xs text-gray-800 break-all font-mono pr-2">
                {currentCoin.address}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="shrink-0 flex items-center space-x-1 bg-[#ff6600] text-white text-xs px-3 py-1.5 rounded-md hover:bg-[#e65c00] cursor-pointer"
              >
                {copied ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                <span>{copied ? t('copied') : t('copyAddress')}</span>
              </button>
            </div>
          </div>

          <div className="flex items-start space-x-2 bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-amber-800 text-xs">
            <AlertTriangle
              size={16}
              className="shrink-0 mt-0.5 text-amber-600"
            />
            <span>{currentCoin.warning}</span>
          </div>

          <div>
            <label className="text-xs text-gray-500 block mb-1">
              {t('depositAmount')} ({currentCoin.symbol})
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={`${t('enterAmount')} (${currentCoin.symbol})`}
              className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800 focus:outline-none focus:border-[#ff6600]"
            />
          </div>

          <button
            type="button"
            onClick={handleSubmitDeposit}
            disabled={loading}
            className="w-full bg-gradient-to-r from-[#ff6600] to-[#ff9900] hover:from-[#e65c00] hover:to-[#e68a00] disabled:opacity-50 text-white font-medium py-2.5 rounded-full text-sm transition-all cursor-pointer shadow-sm"
          >
            {loading ? '...' : t('submitDeposit')}
          </button>
        </div>
      )}
    </div>
  )
}