'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'
import { supabase } from '@/lib/supabase'

export default function DepositDetailPage() {
  const params = useParams()
  const id = params?.id

  const [record, setRecord] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return

    const fetchDetail = async () => {
      const { data, error } = await supabase
        .from('transactions')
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

  return (
    <div className="min-h-screen bg-gray-100 max-w-md mx-auto relative font-sans pb-10 shadow-xl">
      {/* Header */}
      <div className="bg-[#3ba000] text-white px-4 py-3.5 flex items-center justify-between shadow-md">
        <Link href="/wallet/deposit-history" className="text-white hover:opacity-80 shrink-0">
          <ChevronLeft size={24} />
        </Link>
        <h1 className="text-base font-medium tracking-wide">Deposit Details</h1>
        <div className="w-6" />
      </div>

      <div className="p-4 space-y-4">
        {/* Top Amount Box */}
        <div className="bg-white rounded-2xl p-6 text-center shadow-sm border border-gray-200">
          <div className="text-xs text-gray-500 mb-1">{record.coin || 'USDT'} Deposit</div>
          <div className="text-2xl font-bold text-emerald-600">
            +{Number(record.amount || record.total_amount || 0).toFixed(0)} <span className="text-sm font-normal text-gray-600">{record.coin || 'USDT'}</span>
          </div>
        </div>

        {/* Current State Timeline Box */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-200 space-y-3">
          <div className="text-xs font-semibold text-gray-700">current state</div>
          <div className="relative pl-6 space-y-6 border-l-2 border-emerald-500 ml-2 py-1">
            <div className="relative">
              <span className="absolute -left-[31px] top-1 w-3.5 h-3.5 bg-emerald-600 rounded-full ring-4 ring-white" />
              <div className="text-xs font-semibold text-gray-800">
                {record.status === 'approved' ? 'Deposit successful' : record.status === 'rejected' ? 'Deposit rejected' : 'Deposit under review'}
              </div>
              <div className="text-[11px] text-gray-400 mt-0.5">
                {new Date(record.created_at).toLocaleString()}
              </div>
            </div>
            <div className="relative">
              <span className="absolute -left-[31px] top-1 w-3.5 h-3.5 bg-emerald-500 rounded-full ring-4 ring-white" />
              <div className="text-xs font-semibold text-gray-800">Account successfully credited</div>
            </div>
          </div>
        </div>

        {/* Details List Box */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-200 space-y-3.5 text-xs">
          <div className="flex justify-between py-1 border-b border-gray-50">
            <span className="text-gray-400">Deposit Amount</span>
            <span className="font-semibold text-gray-800">{Number(record.amount || record.total_amount || 0).toFixed(0)} {record.coin || 'USDT'}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-gray-50">
            <span className="text-gray-400">application time</span>
            <span className="font-medium text-gray-800">{new Date(record.created_at).toLocaleString()}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-gray-50">
            <span className="text-gray-400">Arrival time</span>
            <span className="font-medium text-gray-800">Credited after network confirmation</span>
          </div>
          <div className="flex justify-between py-1 border-b border-gray-50">
            <span className="text-gray-400">network</span>
            <span className="font-medium text-gray-800">{record.network || 'TRC20'}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-gray-400">order number</span>
            <span className="font-mono font-medium text-gray-800">{record.id ? record.id.slice(0, 8) : '-'}</span>
          </div>
        </div>
      </div>
    </div>
  )
}