'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { CheckCircle, XCircle, Clock } from 'lucide-react'

export default function AdminPage() {
  const [transactions, setTransactions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetchTransactions = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error(error)
    } else {
      setTransactions(data || [])
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchTransactions()
  }, [])

  const handleApprove = async (txId: string) => {
    try {
      const { error } = await supabase.rpc('approve_transaction', { tx_id: txId })
      if (error) throw error

      alert('Transaction approved successfully!')
      fetchTransactions() // စာရင်းကို Refresh လုပ်မည်
    } catch (err: any) {
      alert(err.message || 'Failed to approve transaction')
    }
  }

  const handleReject = async (txId: string) => {
    try {
      const { error } = await supabase
        .from('transactions')
        .update({ status: 'rejected' })
        .eq('id', txId)

      if (error) throw error

      alert('Transaction rejected.')
      fetchTransactions()
    } catch (err: any) {
      alert(err.message || 'Failed to reject transaction')
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between bg-white p-4 rounded-xl shadow-sm">
          <h1 className="text-xl font-bold text-gray-800">Admin Dashboard - Deposit & Withdrawal Requests</h1>
          <button
            onClick={fetchTransactions}
            className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded-lg text-xs font-medium"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="text-center text-gray-500 py-10">Loading requests...</p>
        ) : transactions.length === 0 ? (
          <p className="text-center text-gray-400 py-10">No transactions found.</p>
        ) : (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-200">
            <div className="divide-y divide-gray-200">
              {transactions.map((tx) => (
                <div key={tx.id} className="p-4 flex items-center justify-between hover:bg-gray-50">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-bold uppercase ${
                          tx.type === 'deposit' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {tx.type}
                      </span>
                      <span className="text-sm font-semibold text-gray-800">
                        {tx.amount} {tx.coin}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize flex items-center space-x-1 ${
                          tx.status === 'approved'
                            ? 'bg-green-100 text-green-700'
                            : tx.status === 'rejected'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {tx.status === 'pending' && <Clock size={12} className="mr-1" />}
                        {tx.status}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500">
                      Network: <span className="font-medium">{tx.network}</span> | Address:{' '}
                      <span className="font-mono">{tx.wallet_address}</span>
                    </div>
                    <div className="text-[11px] text-gray-400">{new Date(tx.created_at).toLocaleString()}</div>
                  </div>

                  {tx.status === 'pending' && (
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleApprove(tx.id)}
                        className="bg-[#3ba000] hover:bg-[#328800] text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center space-x-1 transition-colors"
                      >
                        <CheckCircle size={14} />
                        <span>Approve</span>
                      </button>
                      <button
                        onClick={() => handleReject(tx.id)}
                        className="bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center space-x-1 transition-colors"
                      >
                        <XCircle size={14} />
                        <span>Reject</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}