'use client'

import { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { ChevronLeft, Package, CreditCard } from 'lucide-react'

interface OrderItem {
  id: string
  order_number?: string
  product_name: string
  product_image?: string
  price: number
  quantity: number
  total_amount: number
  status: 'payment' | 'shipment' | 'delivery' | 'review' | 'refund'
  created_at: string
}

function OrdersContent() {
  const searchParams = useSearchParams()
  const initialTab = (searchParams.get('tab') as any) || 'payment'
  const [activeTab, setActiveTab] = useState<'all' | 'payment' | 'shipment' | 'delivery' | 'review' | 'refund'>(initialTab)
  const [orders, setOrders] = useState<OrderItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const tabParam = searchParams.get('tab') as any
    if (tabParam) {
      setActiveTab(tabParam)
    }
  }, [searchParams])

  useEffect(() => {
    async function fetchOrders() {
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.user) {
        const { data, error } = await supabase
          .from('orders')
          .select('*')
          .eq('user_id', session.user.id)
          .order('created_at', { ascending: false })

        if (data && !error) {
          setOrders(data)
        }
      }
      setLoading(false)
    }
    fetchOrders()
  }, [])

  const tabs = [
    { id: 'all', label: 'All' },
    { id: 'payment', label: 'Payment' },
    { id: 'shipment', label: 'Shipment' },
    { id: 'delivery', label: 'Delivery' },
    { id: 'review', label: 'Review' },
    { id: 'refund', label: 'Refund' },
  ] as const

  const filteredOrders = orders.filter((order) => {
    if (activeTab === 'all') return true
    return order.status?.toLowerCase() === activeTab
  })

  const handlePayNow = (order: OrderItem) => {
    alert(`Proceeding to payment for Order #${order.order_number || order.id.slice(0, 8)} ($${Number(order.total_amount).toFixed(2)})`)
  }

  return (
    <div className="min-h-screen bg-gray-100 max-w-md mx-auto relative font-sans pb-10 shadow-xl">
      
      {/* Top Green Header */}
      <div className="bg-[#3ba000] text-white px-4 py-3.5 flex items-center justify-between sticky top-0 z-10">
        <Link href="/mine" className="text-white hover:opacity-80 shrink-0">
          <ChevronLeft size={24} />
        </Link>
        <h1 className="text-base font-medium tracking-wide">My Order</h1>
        <div className="w-6"></div>
      </div>

      {/* Order Status Tabs */}
      <div className="bg-white flex items-center justify-between border-b border-gray-200 px-2 overflow-x-auto no-scrollbar">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-3 px-2.5 text-xs whitespace-nowrap border-b-2 transition-colors ${
                isActive
                  ? 'border-[#3ba000] text-[#3ba000] font-semibold'
                  : 'border-transparent text-gray-500 hover:text-gray-700 font-medium'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Orders List */}
      <div className="p-3.5 space-y-3">
        {loading ? (
          <div className="text-center py-12 text-sm text-gray-400">
            Loading orders...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white rounded-xl p-10 text-center shadow-sm border border-gray-100 mt-4">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-[#3ba000] flex items-center justify-center mx-auto mb-3">
              <Package size={24} />
            </div>
            <p className="text-sm font-medium text-gray-700">
              No {activeTab === 'all' ? '' : activeTab} orders yet
            </p>
            <p className="text-xs text-gray-400 mt-1">
              {activeTab === 'payment'
                ? 'You have no pending orders waiting for payment.'
                : 'Your order records will appear here.'}
            </p>
            <Link
              href="/"
              className="inline-block mt-4 bg-[#3ba000] text-white text-xs px-5 py-2 rounded-full hover:bg-[#328800] transition-colors"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          filteredOrders.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 space-y-3"
            >
              {/* Order Top Bar */}
              <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                <span className="text-[11px] text-gray-400">
                  Order No: {order.order_number || order.id.slice(0, 10).toUpperCase()}
                </span>
                <span className="text-xs font-medium text-[#3ba000] capitalize">
                  {order.status === 'payment' ? 'Pending Payment' : order.status}
                </span>
              </div>

              {/* Product Details */}
              <div className="flex items-center space-x-3">
                <div className="w-16 h-16 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 overflow-hidden border border-gray-200">
                  {order.product_image ? (
                    <img
                      src={order.product_image}
                      alt={order.product_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Package size={24} className="text-gray-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium text-gray-800 truncate">
                    {order.product_name}
                  </h3>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-sm font-bold text-gray-900">
                      ${Number(order.price).toFixed(2)}
                    </span>
                    <span className="text-xs text-gray-400">x{order.quantity || 1}</span>
                  </div>
                </div>
              </div>

              {/* Order Bottom Total & Action Button */}
              <div className="border-t border-gray-100 pt-2.5 flex items-center justify-between">
                <div className="text-xs text-gray-500">
                  Total:{' '}
                  <span className="text-sm font-bold text-gray-900">
                    ${Number(order.total_amount || order.price * (order.quantity || 1)).toFixed(2)}
                  </span>
                </div>

                {order.status === 'payment' && (
                  <button
                    onClick={() => handlePayNow(order)}
                    className="bg-[#3ba000] hover:bg-[#328800] text-white text-xs font-medium px-4 py-1.5 rounded-full flex items-center space-x-1 transition-colors"
                  >
                    <CreditCard size={13} />
                    <span>Pay Now</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

    </div>
  )
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-100 flex items-center justify-center text-sm text-gray-400">Loading...</div>}>
      <OrdersContent />
    </Suspense>
  )
}