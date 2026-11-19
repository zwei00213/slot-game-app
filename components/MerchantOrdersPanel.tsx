'use client'

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { CheckCircle2, AlertCircle, Package, Loader2 } from 'lucide-react'

interface OrderRow {
  id: string
  user_id?: string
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

export default function MerchantOrdersPanel({
  merchantIdProp,
}: {
  merchantIdProp?: string
}) {
  const [merchantId, setMerchantId] = useState<string>(merchantIdProp || '')
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [costMap, setCostMap] = useState<Record<string, number>>({})
  const [productMap, setProductMap] = useState<
    Record<string, { name?: string; image?: string; cost?: number }>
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

  const loadMerchantBalance = async (uid: string) => {
    const sources = [
      { table: 'profiles', idColumn: 'id', colName: 'balance' },
      { table: 'profiles', idColumn: 'user_id', colName: 'balance' },
      { table: 'merchant_applications', idColumn: 'user_id', colName: 'balance' },
      { table: 'wallets', idColumn: 'user_id', colName: 'balance' },
    ]

    for (const s of sources) {
      const { data, error } = await supabase
        .from(s.table)
        .select('*')
        .eq(s.idColumn, uid)
        .limit(1)
        .maybeSingle()

      if (!error && data && data[s.colName] !== undefined && data[s.colName] !== null) {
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

  const fetchOrdersAndCosts = useCallback(async () => {
    setLoading(true)
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      const sessionUid = session?.user?.id || ''
      const uid = merchantIdProp || merchantId || sessionUid
      if (uid) setMerchantId(uid)

      if (!uid && !sessionUid) {
        setLoading(false)
        return
      }

      const merchantIds = new Set<string>(
        [uid, sessionUid].map((v) => String(v || '').trim()).filter(Boolean)
      )

      for (const idCandidate of Array.from(merchantIds)) {
        const { data: appRows } = await supabase
          .from('merchant_applications')
          .select('id, user_id')
          .or(`user_id.eq.${idCandidate},id.eq.${idCandidate}`)
        ;(appRows || []).forEach((row: any) => {
          if (row?.id) merchantIds.add(String(row.id).trim())
          if (row?.user_id) merchantIds.add(String(row.user_id).trim())
        })
      }

      await loadMerchantBalance(uid || sessionUid)

      const newCostMap: Record<string, number> = {}
      const newProductMap: Record<
        string,
        { name?: string; image?: string; cost?: number }
      > = {}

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
              cost,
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
          cost: newCostMap[pid],
        }
      })

      setCostMap(newCostMap)
      setProductMap(newProductMap)

      const { data: allOrders } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })

      const matchedOrders = (allOrders || []).filter((o: any) => {
        const mid = String(o.merchant_id ?? '').trim()
        const pid = String(o.product_id ?? '').trim()
        if (mid && merchantIds.has(mid)) return true
        if (pid && ownedProductIds.has(pid)) return true
        return false
      })

      setOrders(matchedOrders.length > 0 ? matchedOrders : allOrders || [])
    } finally {
      setLoading(false)
    }
  }, [merchantIdProp, merchantId])

  useEffect(() => {
    fetchOrdersAndCosts()
  }, [fetchOrdersAndCosts])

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
        text: `Insufficient balance ($${balance.toFixed(2)}) to cover wholesale cost ($${deductionAmount.toFixed(2)}).`,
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

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center text-xs text-gray-500">
        <Loader2 size={18} className="animate-spin mr-2" />
        <span>Loading orders...</span>
      </div>
    )
  }

  return (
    <div className="space-y-3 p-3">
      <div className="bg-white rounded-xl p-3.5 border border-gray-100 shadow-sm flex items-center justify-between">
        <div>
          <p className="text-[11px] text-gray-400">Merchant Balance</p>
          <p className="text-base font-extrabold text-[#16a34a]">
            ${balance.toFixed(2)}
          </p>
        </div>
        <button
          type="button"
          onClick={fetchOrdersAndCosts}
          className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 cursor-pointer"
        >
          Refresh
        </button>
      </div>

      {notice && (
        <div
          className={`text-xs font-semibold px-3.5 py-2.5 rounded-xl flex items-center gap-2 ${
            notice.error
              ? 'bg-red-50 text-red-700 border border-red-100'
              : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
          }`}
        >
          {notice.error ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
          <span>{notice.text}</span>
        </div>
      )}

      {orders.length === 0 ? (
        <div className="bg-white rounded-xl p-8 text-center text-xs text-gray-400 border border-gray-100">
          No orders received yet.
        </div>
      ) : (
        orders.map((order) => {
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
          const statusLower = String(order.status || 'shipment').toLowerCase()
          const isConfirmed =
            statusLower === 'confirmed' ||
            statusLower === 'approved' ||
            statusLower === 'completed'

          return (
            <div
              key={order.id}
              className="bg-white rounded-xl p-3.5 border border-gray-100 shadow-sm space-y-2.5"
            >
              <div className="flex items-start gap-3">
                <img
                  src={imgSrc}
                  alt={title}
                  className="w-16 h-16 rounded-lg object-contain bg-gray-100 border border-gray-200 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-gray-900 truncate">
                      {title}
                    </h4>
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
                    <span className="text-[#16a34a] font-bold">
                      Cost Deduction: ${wholesaleTotal.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {order.shipping_address && (
                <div className="text-[11px] text-gray-500 bg-gray-50 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5">
                  <Package size={13} className="shrink-0 mt-0.5 text-gray-400" />
                  <span className="break-words">{order.shipping_address}</span>
                </div>
              )}

              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  disabled={isConfirmed || confirmingId === order.id}
                  onClick={() => handleConfirmOrder(order)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                    isConfirmed
                      ? 'bg-gray-100 text-gray-400 cursor-default'
                      : 'bg-[#16a34a] hover:bg-[#15803d] text-white cursor-pointer'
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
            </div>
          )
        })
      )}
    </div>
  )
}