'use client'

import { useState, useEffect, useCallback, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import {
  ChevronLeft,
  Package,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react'

const TABS = ['All', 'Payment', 'Shipment', 'Delivery', 'Review', 'Refund'] as const
type TabType = (typeof TABS)[number]

interface OrderRow {
  id: string
  user_id?: string | null
  merchant_id?: string | null
  product_id?: string | number | null
  product_name?: string | null
  product_image?: string | null
  color?: string | null
  size?: string | null
  quantity?: number | null
  price?: number | null
  total_amount?: number | null
  total_price?: number | null
  shipping_address?: string | null
  status?: string | null
  created_at?: string | null
}

function OrdersContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialTabParam = searchParams.get('tab') || 'All'

  const resolveInitialTab = (val: string): TabType => {
    const found = TABS.find((t) => t.toLowerCase() === val.toLowerCase())
    return found || 'All'
  }

  const [activeTab, setActiveTab] = useState<TabType>(
    resolveInitialTab(initialTabParam)
  )
  const [currentUserId, setCurrentUserId] = useState<string>('')
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [costMap, setCostMap] = useState<Record<string, number>>({})
  const [productMap, setProductMap] = useState<
    Record<string, { name?: string; image?: string }>
  >({})
  const [balance, setBalance] = useState<number>(0)
  const [balanceSource, setBalanceSource] = useState<{
    table: string
    idColumn: string
    idValue: string
    colName: string
  } | null>(null)
  const [loading, setLoading] = useState(true)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(
    null
  )

  useEffect(() => {
    setActiveTab(resolveInitialTab(initialTabParam))
  }, [initialTabParam])

  const extractCostPrice = (row: any, fallbackRetailPrice = 0): number => {
    const candidates = [
      row?.cost_price,
      row?.wholesale_price,
      row?.purchase_price,
      row?.base_price,
      row?.supply_price,
      row?.factory_price,
    ]
    for (const c of candidates) {
      const n = Number(c)
      if (!Number.isNaN(n) && n > 0) return n
    }
    return Number(fallbackRetailPrice || 0)
  }

  const loadBalance = async (uid: string) => {
    const sources = [
      { table: 'profiles', idColumn: 'id', colName: 'balance' },
      { table: 'profiles', idColumn: 'user_id', colName: 'balance' },
      { table: 'wallets', idColumn: 'user_id', colName: 'balance' },
      { table: 'merchant_applications', idColumn: 'user_id', colName: 'balance' },
    ]

    for (const s of sources) {
      const { data, error } = await supabase
        .from(s.table)
        .select('*')
        .eq(s.idColumn, uid)
        .limit(1)
        .maybeSingle()

      if (
        !error &&
        data &&
        data[s.colName] !== undefined &&
        data[s.colName] !== null
      ) {
        setBalance(Number(data[s.colName] || 0))
        setBalanceSource({
          table: s.table,
          idColumn: s.idColumn,
          idValue: String(data[s.idColumn]),
          colName: s.colName,
        })
        return
      }
    }
  }

  const fetchOrdersData = useCallback(async () => {
    setLoading(true)
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      const uid = session?.user?.id || ''

      if (!uid) {
        router.push('/login')
        return
      }

      setCurrentUserId(uid)
      await loadBalance(uid)

      const merchantIds = new Set<string>([uid])
      const { data: appRows } = await supabase
        .from('merchant_applications')
        .select('id, user_id')
        .or(`user_id.eq.${uid},id.eq.${uid}`)
      ;(appRows || []).forEach((row: any) => {
        if (row?.id) merchantIds.add(String(row.id).trim())
        if (row?.user_id) merchantIds.add(String(row.user_id).trim())
      })

      const newCostMap: Record<string, number> = {}
      const newProductMap: Record<string, { name?: string; image?: string }> = {}
      const ownedProductIds = new Set<string>()

      for (const idCandidate of Array.from(merchantIds)) {
        const { data: userProds } = await supabase
          .from('user_products')
          .select('*')
          .eq('user_id', idCandidate)

        ;(userProds || []).forEach((up: any) => {
          const pid = String(up.product_id ?? up.id ?? '').trim()
          if (pid) ownedProductIds.add(pid)
          const cost = extractCostPrice(up, Number(up.price ?? 0))
          if (pid) {
            newCostMap[pid] = cost
            newProductMap[pid] = {
              name: up.product_name || up.name || up.title,
              image: up.image_url || up.image || '',
            }
          }
        })
      }

      const { data: allProducts } = await supabase.from('products').select('*')
      ;(allProducts || []).forEach((p: any) => {
        const pid = String(p.id ?? '').trim()
        if (!pid) return
        const ownerRef = String(p.merchant_id ?? p.user_id ?? '').trim()
        if (ownerRef && merchantIds.has(ownerRef)) {
          ownedProductIds.add(pid)
        }
        const existingCost = newCostMap[pid]
        const prodCost = extractCostPrice(p, Number(p.price ?? 0))
        newCostMap[pid] = existingCost && existingCost > 0 ? existingCost : prodCost
        newProductMap[pid] = {
          name: p.name || p.title || newProductMap[pid]?.name,
          image:
            p.image_url ||
            p.image ||
            (Array.isArray(p.images) ? p.images[0] : '') ||
            newProductMap[pid]?.image ||
            '',
        }
      })

      setCostMap(newCostMap)
      setProductMap(newProductMap)

      const { data: allOrders, error: ordersError } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })

      if (!ordersError && allOrders) {
        const relevantOrders = allOrders.filter((o: any) => {
          const buyerId = String(o.user_id ?? '').trim()
          const mid = String(o.merchant_id ?? '').trim()
          const pid = String(o.product_id ?? '').trim()

          if (buyerId === uid) return true
          if (mid && merchantIds.has(mid)) return true
          if (pid && ownedProductIds.has(pid)) return true
          return false
        })

        setOrders(
          relevantOrders.length > 0 ? relevantOrders : allOrders
        )
      }
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => {
    fetchOrdersData()
  }, [fetchOrdersData])

  const getOrderUnitCost = (order: OrderRow): number => {
    const pid = String(order.product_id ?? '').trim()
    if (pid && costMap[pid] !== undefined && costMap[pid] > 0) {
      return costMap[pid]
    }
    const qty = Math.max(1, Number(order.quantity || 1))
    const buyerTotal = Number(
      order.total_amount ?? order.total_price ?? order.price ?? 0
    )
    return Number((buyerTotal / qty).toFixed(2))
  }

  const isMerchantOrder = (order: OrderRow): boolean => {
    if (!order.merchant_id) return true
    return String(order.merchant_id).trim() === currentUserId || String(order.user_id).trim() !== currentUserId
  }

  const handleConfirmOrder = async (order: OrderRow) => {
    const statusLower = String(order.status || '').toLowerCase()
    if (
      statusLower === 'confirmed' ||
      statusLower === 'approved' ||
      statusLower === 'completed'
    ) {
      return
    }

    const qty = Math.max(1, Number(order.quantity || 1))
    const unitCost = getOrderUnitCost(order)
    const deductionAmount = Number((unitCost * qty).toFixed(2))

    if (balance < deductionAmount) {
      setNotice({
        text: `Insufficient balance ($${balance.toFixed(2)}) for wholesale cost ($${deductionAmount.toFixed(2)}).`,
        error: true,
      })
      return
    }

    setConfirmingId(order.id)
    setNotice(null)

    try {
      const nextBalance = Number((balance - deductionAmount).toFixed(2))

      if (balanceSource) {
        const { error: balErr } = await supabase
          .from(balanceSource.table)
          .update({ [balanceSource.colName]: nextBalance })
          .eq(balanceSource.idColumn, balanceSource.idValue)
        if (balErr) throw balErr
      }

      const { error: ordErr } = await supabase
        .from('orders')
        .update({ status: 'confirmed' })
        .eq('id', order.id)

      if (ordErr) throw ordErr

      setBalance(nextBalance)
      setOrders((prev) =>
        prev.map((item) =>
          item.id === order.id ? { ...item, status: 'confirmed' } : item
        )
      )
      setNotice({
        text: `Order confirmed! $${deductionAmount.toFixed(2)} wholesale cost deducted from balance.`,
        error: false,
      })
    } catch (err: any) {
      setNotice({
        text: err?.message || 'Failed to confirm order.',
        error: true,
      })
    } finally {
      setConfirmingId(null)
    }
  }

  const filteredOrders = orders.filter((order) => {
    if (activeTab === 'All') return true
    const st = String(order.status || 'shipment').toLowerCase()
    if (activeTab === 'Payment') return st.includes('pay') || st.includes('pending')
    if (activeTab === 'Shipment')
      return st.includes('ship') || st.includes('confirm') || st.includes('process')
    if (activeTab === 'Delivery') return st.includes('deliver') || st.includes('complete')
    if (activeTab === 'Review') return st.includes('review')
    if (activeTab === 'Refund') return st.includes('refund') || st.includes('cancel')
    return true
  })

  return (
    <div className="min-h-screen bg-[#f5f5f5] max-w-md mx-auto font-sans shadow-xl flex flex-col pb-10">
      {/* Top Green Header */}
      <div className="bg-[#4ca600] text-white px-4 py-3.5 flex items-center justify-between sticky top-0 z-20 shadow-sm">
        <button
          type="button"
          onClick={() => router.back()}
          className="p-1 hover:bg-white/15 rounded-full transition cursor-pointer"
          aria-label="Back"
        >
          <ChevronLeft size={22} />
        </button>
        <h1 className="text-base font-bold">My Order</h1>
        <span className="text-xs font-semibold bg-white/20 px-2.5 py-1 rounded-full">
          ${balance.toFixed(2)}
        </span>
      </div>

      {/* Tabs Bar */}
      <div className="bg-white border-b border-gray-100 flex items-center justify-between px-2 overflow-x-auto sticky top-[52px] z-10">
        {TABS.map((tab) => {
          const isActive = activeTab === tab
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-3 text-xs whitespace-nowrap border-b-2 transition cursor-pointer ${
                isActive
                  ? 'border-[#4ca600] text-[#4ca600] font-bold'
                  : 'border-transparent text-gray-600 font-medium hover:text-gray-900'
              }`}
            >
              {tab}
            </button>
          )
        })}
      </div>

      {/* Notice Banner */}
      {notice && (
        <div className="px-3 pt-3">
          <div
            className={`text-xs font-semibold px-3.5 py-2.5 rounded-xl flex items-center gap-2 ${
              notice.error
                ? 'bg-red-50 text-red-700 border border-red-100'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
            }`}
          >
            {notice.error ? (
              <AlertCircle size={15} />
            ) : (
              <CheckCircle2 size={15} />
            )}
            <span>{notice.text}</span>
          </div>
        </div>
      )}

      {/* Orders Body */}
      <div className="p-3 flex-1">
        {loading ? (
          <div className="bg-white rounded-2xl p-10 flex flex-col items-center justify-center text-xs text-gray-500 shadow-sm">
            <Loader2 size={22} className="animate-spin text-[#4ca600] mb-2" />
            <span>Loading orders...</span>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center shadow-sm border border-gray-100 my-2">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-[#4ca600] flex items-center justify-center mx-auto mb-3">
              <Package size={24} />
            </div>
            <h2 className="text-sm font-bold text-gray-800">No orders yet</h2>
            <p className="text-xs text-gray-400 mt-1">
              Your order records will appear here.
            </p>
            <button
              type="button"
              onClick={() => router.push('/')}
              className="mt-4 bg-[#4ca600] hover:bg-[#3f8a00] text-white text-xs font-bold px-6 py-2.5 rounded-full transition cursor-pointer"
            >
              Browse Products
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredOrders.map((order) => {
              const pid = String(order.product_id ?? '').trim()
              const meta = productMap[pid] || {}
              const title = order.product_name || meta.name || 'Product'
              const imgSrc =
                order.product_image ||
                meta.image ||
                'https://images.unsplash.com/photo-1523275335684-37898b6baf30'
              const qty = Math.max(1, Number(order.quantity || 1))
              const buyerPaid = Number(
                order.total_amount ?? order.total_price ?? order.price ?? 0
              )
              const wholesaleTotal = Number(
                (getOrderUnitCost(order) * qty).toFixed(2)
              )
              const statusLower = String(
                order.status || 'shipment'
              ).toLowerCase()
              const isConfirmed =
                statusLower === 'confirmed' ||
                statusLower === 'approved' ||
                statusLower === 'completed'

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl p-3.5 shadow-sm border border-gray-100 space-y-2.5"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={imgSrc}
                      alt={title}
                      className="w-16 h-16 rounded-xl object-contain bg-gray-100 border border-gray-200 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-bold text-gray-900 truncate">
                          {title}
                        </h3>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                            isConfirmed
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {order.status || 'shipment'}
                        </span>
                      </div>

                      <div className="text-[11px] text-gray-500 mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                        {order.color && <span>Color: {order.color}</span>}
                        {order.size && <span>Size: {order.size}</span>}
                        <span>Qty: {qty}</span>
                      </div>

                      <div className="text-xs mt-1.5 flex items-center justify-between">
                        <span className="text-gray-600">
                          Buyer Paid:{' '}
                          <strong className="text-gray-900">
                            ${buyerPaid.toFixed(2)}
                          </strong>
                        </span>
                        <span className="text-[#4ca600] font-bold">
                          Cost: ${wholesaleTotal.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {order.shipping_address && (
                    <div className="text-[11px] text-gray-500 bg-gray-50 rounded-xl px-3 py-1.5 break-words">
                      {order.shipping_address}
                    </div>
                  )}

                  {isMerchantOrder(order) && (
                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        disabled={isConfirmed || confirmingId === order.id}
                        onClick={() => handleConfirmOrder(order)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                          isConfirmed
                            ? 'bg-gray-100 text-gray-400 cursor-default'
                            : 'bg-[#4ca600] hover:bg-[#3f8a00] text-white cursor-pointer'
                        }`}
                      >
                        {confirmingId === order.id && (
                          <Loader2 size={14} className="animate-spin" />
                        )}
                        <span>
                          {isConfirmed
                            ? 'Confirmed'
                            : `Confirm Order (-$${wholesaleTotal.toFixed(2)})`}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f5f5f5] flex items-center justify-center text-xs text-gray-500">
          Loading orders...
        </div>
      }
    >
      <OrdersContent />
    </Suspense>
  )
}