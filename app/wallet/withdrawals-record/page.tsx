'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { supabase } from '@/lib/supabase'

export default function WithdrawalsRecordPage() {
  const [records, setRecords] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchWithdrawals = async () => {
      try {
        // session သို့မဟုတ် user ကို သေချာစစ်ဆေးခြင်း
        const { data: { session } } = await supabase.auth.getSession()
        const userId = session?.user?.id

        if (!userId) {
          setLoading(false)
          return
        }

        // withdrawals table မှ user_id ဖြင့် တိုက်ရိုက်ဆွဲထုတ်ခြင်း
        const { data, error } = await supabase
          .from('withdrawals')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })

        if (error) {
          console.error('Error fetching withdrawals:', error)
        } else if (data) {
          setRecords(data)
        }
      } catch (err) {
        console.error('Unexpected error:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchWithdrawals()
  }, [])

  return (
    <div className="min-h-screen bg-gray-50 max-w-md mx-auto relative font-sans pb-10 shadow-xl">
      <div className="bg-[#3ba000] text-white px-4 py-3.5 flex items-center justify-between">
        <Link href="/wallet/withdraw" className="text-white hover:opacity-80 shrink-0">
          <ChevronLeft size={24} />
        </Link>
        <h1 className="text-base font-medium tracking-wide">Withdrawal Record</h1>
        <div className="w-6" />
      </div>

      <div className="p-4 space-y-3">
        {loading ? (
          <p className="text-center text-xs text-gray-500 py-10">Loading records...</p>
        ) : records.length === 0 ? (
          <p className="text-center text-xs text-gray-400 py-10">No withdrawal records yet.</p>
        ) : (
          records.map((item) => (
            <div key={item.id} className="bg-white p-3.5 rounded-xl border border-gray-200 space-y-1.5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-800">
                  -${Number(item.amount || 0).toFixed(2)}
                </span>
                <span
                  className={`text-xs px-2.5 py-0.5 rounded-full font-medium capitalize ${
                    item.status === 'approved'
                      ? 'bg-green-100 text-green-700'
                      : item.status === 'rejected'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {item.status || 'pending'}
                </span>
              </div>
              <div className="text-xs text-gray-500 break-all font-mono">To: {item.address || item.wallet_address || '-'}</div>
              <div className="text-[11px] text-gray-400">
                {new Date(item.created_at).toLocaleString()}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}