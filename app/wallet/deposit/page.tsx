'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, Check } from 'lucide-react'

export default function DepositPage() {
  const [selectedOption, setSelectedOption] = useState('USDT deposit')

  const options = [
    {
      name: 'USDT deposit',
      logo: (
        <div className="w-8 h-8 rounded-full bg-[#26A17B] flex items-center justify-center shrink-0">
          <svg className="w-5 h-5 text-white fill-current" viewBox="0 0 24 24">
            <path d="M13.5 11.2v-2.4h4.8V6H5.7v2.8h4.8v2.4c-3.7.2-6.5 1-6.5 2s2.8 1.8 6.5 2v4.8h3v-4.8c3.7-.2 6.5-1 6.5-2s-2.8-1.8-6.5-2zm-1.5 3.1c-3.3 0-5.5-.6-5.5-1.1s2.2-1.1 5.5-1.1 5.5.6 5.5 1.1-2.2 1.1-5.5 1.1z" />
          </svg>
        </div>
      ),
    },
    {
      name: 'ETH deposit',
      logo: (
        <div className="w-8 h-8 rounded-full bg-[#4169E1] flex items-center justify-center shrink-0">
          <svg className="w-4 h-4 text-white fill-current" viewBox="0 0 24 24">
            <path d="M12 2L5.5 12.2 12 16l6.5-3.8L12 2zm0 15.6l-6.5-3.8L12 22l6.5-8.2-6.5 3.8z" />
          </svg>
        </div>
      ),
    },
    {
      name: 'USDC deposit',
      logo: (
        <div className="w-8 h-8 rounded-full bg-[#2775CA] flex items-center justify-center shrink-0">
          <svg className="w-5 h-5 text-white fill-current" viewBox="0 0 24 24">
            <path d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 18a8 8 0 110-16 8 8 0 010 16zm.8-9.2c-1.2-.3-1.6-.6-1.6-1.2 0-.6.5-1 1.4-1 .8 0 1.3.3 1.5.9l1.3-.5c-.3-.9-1-1.5-2-1.7V6h-1.5v1.3c-1.3.2-2.2 1-2.2 2.2 0 1.3.9 2 2.5 2.4 1.3.3 1.7.7 1.7 1.3 0 .7-.6 1.1-1.5 1.1-.9 0-1.5-.4-1.8-1.1l-1.3.5c.3 1 1.1 1.7 2.3 1.9V17h1.5v-1.3c1.4-.2 2.3-1.1 2.3-2.3 0-1.4-.9-2.2-2.6-2.6z" />
          </svg>
        </div>
      ),
    },
    {
      name: 'BTC deposit',
      logo: (
        <div className="w-8 h-8 rounded-full bg-[#F7931A] flex items-center justify-center shrink-0">
          <svg className="w-4 h-4 text-white fill-current" viewBox="0 0 24 24">
            <path d="M16.6 10.6c.4-1.5-.9-2.3-2.5-2.8l.5-2-1.2-.3-.5 2c-.3-.1-.7-.2-1-.2l.5-2-1.2-.3-.5 2c-.3-.1-.5-.1-.8-.2l-1.7-.4-.3 1.3s.9.2.9.2c.5.1.6.4.6.7l-.6 2.4c0 .1.1.1.1.1h-.1l-.9 3.5c-.1.2-.2.4-.6.3 0 0-.9-.2-.9-.2l-.6 1.4 1.6.4c.3.1.6.2.9.2l-.5 2.1 1.2.3.5-2c.3.1.7.2 1 .2l-.5 2 1.2.3.5-2c2.1.4 3.7.2 4.4-1.7.5-1.5 0-2.4-1.1-2.9.8-.2 1.4-.8 1.6-2zm-2.8 3.9c-.4 1.5-2.9.7-3.7.5l.7-2.7c.8.2 3.4.6 3 2.2zm.4-4c-.3 1.4-2.4.7-3.1.5l.6-2.4c.7.2 2.9.5 2.5 1.9z" />
          </svg>
        </div>
      ),
    },
  ]

  const handleConfirm = () => {
    alert(`Selected: ${selectedOption}`)
  }

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto relative font-sans pb-10 shadow-xl">
      
      {/* Top Green Header */}
      <div className="bg-[#3ba000] text-white px-4 py-3.5 flex items-center justify-between">
        <Link href="/wallet" className="text-white hover:opacity-80 shrink-0">
          <ChevronLeft size={24} />
        </Link>
        <h1 className="text-base font-medium tracking-wide">Deposit</h1>
        <Link href="/wallet/deposit-history" className="text-xs text-white hover:underline shrink-0">
          Record
        </Link>
      </div>

      {/* Options List */}
      <div className="divide-y divide-gray-200 border-b border-gray-200 px-4">
        {options.map((opt) => {
          const isSelected = selectedOption === opt.name
          return (
            <div
              key={opt.name}
              onClick={() => setSelectedOption(opt.name)}
              className="flex items-center justify-between py-4 cursor-pointer"
            >
              <div className="flex items-center space-x-3.5">
                {opt.logo}
                <span className="text-sm text-gray-900 font-normal">{opt.name}</span>
              </div>
              <div>
                {isSelected ? (
                  <div className="w-6 h-6 rounded-full bg-[#3ba000] flex items-center justify-center">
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

      {/* Confirm Button */}
      <div className="px-4 mt-7">
        <button
          onClick={handleConfirm}
          className="w-full bg-[#3ba000] hover:bg-[#328800] text-white font-normal py-3 rounded-full text-sm transition-colors"
        >
          confirm
        </button>
      </div>

    </div>
  )
}