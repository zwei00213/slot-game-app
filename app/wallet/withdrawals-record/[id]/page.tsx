'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'
import { supabase } from '@/lib/supabase'

export default function WithdrawalDetailPage() {
  const params = useParams()
  const id = params?.id

  const [record, setRecord] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return

    const fetchDetail = async () => {
      const { data, error } = await supabase
        .from('withdrawals')
        .select('*')
        .eq('id', id)
        .single()

      if (!error && data) {
        setRecord(data)
      }
      setLoading(false)
    }

    fetchDetail()
  }, [id])

  if (loading) {
    return <div className="min-h-screen bg-gray-50 max-w-md mx-auto p-10 text-center text-xs text-gray-500">Loading details...</div>
  }

  if (!record) {
    return <div className="min-h-screen bg-gray-50 max-w-md mx-auto p-10 text-center text-xs text-gray-500">Record not found.</div>
  }

  // လိပ်စာကို ပုံစံတူ အစအဆုံးမပေါ်စေဘဲ ဖြတ်ပြလိုပါက (ဥပမာ - TB6J3Q******2xv6MZ)
  const formatAddress = (addr: string) => {
    if (!addr) return '-'
    if (addr.length <= 12) return addr
    return `${addr.slice(0, 6)}******${addr.slice(-6)}`
  }

  return (
    <div className="min-h-screen bg-gray-100 max-w-md mx-auto relative font-sans pb-10 shadow-xl">
      {/* Header */}
      <div className="bg-[#3ba000] text-white px-4 py-3.5 flex items-center justify-between shadow-md">
        <Link href="/wallet/withdrawals-record" className="text-white hover:opacity-80 shrink-0">
          <ChevronLeft size={24} />
        </Link>
        <h1 className="text-base font-medium tracking-wide">Withdrawal Details</h1>
        <div className="w-6" />
      </div>

      <div className="p-4 space-y-4">
        {/* Top Amount Box */}
        <div className="bg-white rounded-2xl p-6 text-center shadow-sm border border-gray-200">
          <div className="text-xs text-gray-500 mb-1">USDT Withdrawal</div>
          <div className="text-2xl font-bold text-gray-900">
            -{Number(record.amount || 0).toFixed(0)} <span className="text-sm font-normal text-gray-600">USDT</span>
          </div>
        </div>

        {/* Current State Timeline Box */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-200 space-y-3">
          <div className="text-xs font-semibold text-gray-700">current state</div>
          <div className="relative pl-6 space-y-6 border-l-2 border-emerald-500 ml-2 py-1">
            <div className="relative">
              <span className="absolute -left-[31px] top-1 w-3.5 h-3.5 bg-emerald-600 rounded-full ring-4 ring-white" />
              <div className="text-xs font-semibold text-gray-800">
                {record.status === 'approved' ? 'Withdrawal successful' : record.status === 'rejected' ? 'Withdrawal rejected' : 'Withdrawal under review'}
              </div>
              <div className="text-[11px] text-gray-400 mt-0.5">
                {new Date(record.created_at).toLocaleString()}
              </div>
            </div>
            <div className="relative">
              <span className="absolute -left-[31px] top-1 w-3.5 h-3.5 bg-emerald-500 rounded-full ring-4 ring-white" />
              <div className="text-xs font-semibold text-gray-800">Account successfully</div>
            </div>
          </div>
        </div>

        {/* Details List Box */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-200 space-y-3.5 text-xs">
          <div className="flex justify-between py-1 border-b border-gray-50">
            <span className="text-gray-400">Withdrawal Amount</span>
            <span className="font-semibold text-gray-800">{Number(record.amount || 0).toFixed(0)} USDT</span>
          </div>
          <div className="flex justify-between py-1 border-b border-gray-50">
            <span className="text-gray-400">application time</span>
            <span className="font-medium text-gray-800">{new Date(record.created_at).toLocaleString()}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-gray-50">
            <span className="text-gray-400">Arrival time</span>
            <span className="font-medium text-gray-800">Expected to arrive within two working days</span>
          </div>
          <div className="flex justify-between py-1 border-b border-gray-50">
            <span className="text-gray-400">Withdrawal address</span>
            <span className="font-mono font-medium text-gray-800">{formatAddress(record.address || record.wallet_address)}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-gray-50">
            <span className="text-gray-400">chain name</span>
            <span className="font-medium text-gray-800">TRC-20</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-gray-400">order number</span>
            <span className="font-mono font-medium text-gray-800">{record.id ? record.id.slice(0, 8) : '31671390'}</span>
          </div>
        </div>
      </div>
    </div>
  )
}