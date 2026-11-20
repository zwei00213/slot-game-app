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
  MessageSquare,
  Check,
} from 'lucide-react'

const TABS = ['All', 'Payment', 'Shipment', 'Delivery', 'Review', 'Refund'] as const
type TabType = (typeof TABS)[number]

interface OrderRow {
  id: string
  user_id?: string | null
  buyer_id?: string | null
  merchant_id?: string | null
  product_id?: string | number | null
  product_name?: string | null
  product_image?: string | null
  color?: string | null
  size?: string | null
  quantity?: number | null
  price?: number | null
  cost_price?: number | null
  wholesale_price?: number | null
  cost?: number | null
  total_amount?: number | null
  total_price?: number | null
  shipping_address?: string | null
  status?: string | null
  created_at?: string | null
}

interface BalanceSource {
  table: string
  idColumn: string
  idValue: string
  colName: string
}

function Amazon3DOrdersWatermark() {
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
  const [merchantIdSet, setMerchantIdSet] = useState<Set<string>>(new Set())
  const [ownedProductIdSet, setOwnedProductIdSet] = useState<Set<string>>(
    new Set()
  )
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [costByIdMap, setCostByIdMap] = useState<Record<string, number>>({})
  const [costByNameMap, setCostByNameMap] = useState<Record<string, number>>({})
  const [productMap, setProductMap] = useState<
    Record<string, { name?: string; image?: string }>
  >({})
  const [balance, setBalance] = useState<number>(0)
  const [balanceSource, setBalanceSource] = useState<BalanceSource | null>(null)
  const [loading, setLoading] = useState(true)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const [receivingId, setReceivingId] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(
    null
  )

  useEffect(() => {
    setActiveTab(resolveInitialTab(initialTabParam))
  }, [initialTabParam])

  const markOrderHandled = (uid: string, orderId: string | number) => {
    if (!uid || !orderId) return
    const handledKey = `handled_orders_${uid}`
    try {
      const existing: string[] = JSON.parse(
        localStorage.getItem(handledKey) || '[]'
      )
      const next = Array.from(new Set([...existing, String(orderId)]))
      localStorage.setItem(handledKey, JSON.stringify(next))
    } catch {
      // ignore storage error
    }
  }

  const normalizeName = (name?: string | null): string =>
    String(name || '')
      .trim()
      .toLowerCase()

  const extractExplicitCost = (row: any): number => {
    if (!row) return 0
    const candidates = [
      row.cost_price,
      row.wholesale_price,
      row.cost,
      row.purchase_price,
      row.base_price,
      row.supply_price,
      row.factory_price,
    ]
    for (const c of candidates) {
      const n = Number(c)
      if (!Number.isNaN(n) && n > 0) return Number(n.toFixed(2))
    }
    return 0
  }

  const deriveCostFromSellPrice = (sellPrice: number): number => {
    const p = Number(sellPrice || 0)
    if (p <= 0) return 0
    return Number((p * 0.75).toFixed(2))
  }

  const resolveProductCost = (row: any): number => {
    const explicit = extractExplicitCost(row)
    if (explicit > 0) return explicit

    const sellPrice = Number(row?.price ?? row?.sell_price ?? 0)
    return deriveCostFromSellPrice(sellPrice)
  }

  const loadBalanceForOwner = async (
    ownerId: string,
    updateState = false
  ): Promise<{ balNum: number; src: BalanceSource | null }> => {
    const sources = [
      { table: 'wallets', idColumn: 'user_id', colName: 'balance' },
      { table: 'profiles', idColumn: 'id', colName: 'balance' },
      { table: 'profiles', idColumn: 'user_id', colName: 'balance' },
      { table: 'merchant_applications', idColumn: 'user_id', colName: 'balance' },
    ]

    for (const s of sources) {
      const { data, error } = await supabase
        .from(s.table)
        .select('*')
        .eq(s.idColumn, ownerId)
        .limit(1)
        .maybeSingle()

      if (
        !error &&
        data &&
        data[s.colName] !== undefined &&
        data[s.colName] !== null
      ) {
        const balNum = Number(data[s.colName] || 0)
        const src: BalanceSource = {
          table: s.table,
          idColumn: s.idColumn,
          idValue: String(data[s.idColumn]),
          colName: s.colName,
        }
        if (updateState) {
          setBalance(balNum)
          setBalanceSource(src)
        }
        return { balNum, src }
      }
    }
    return { balNum: 0, src: null }
  }

  const getBuyerPaidTotal = (order: OrderRow): number => {
    const directTotal = Number(order.total_amount ?? order.total_price ?? 0)
    if (directTotal > 0) return Number(directTotal.toFixed(2))
    const qty = Math.max(1, Number(order.quantity || 1))
    const unitPrice = Number(order.price ?? 0)
    return Number((unitPrice * qty).toFixed(2))
  }

  const getMerchantUnitCostWithMaps = (
    order: OrderRow,
    idMap: Record<string, number>,
    nameMap: Record<string, number>,
    prodMap: Record<string, { name?: string; image?: string }>
  ): number => {
    const directOrderCost = extractExplicitCost(order)
    if (directOrderCost > 0) return directOrderCost

    const pid = String(order.product_id ?? '').trim()
    if (pid && idMap[pid] && idMap[pid] > 0) {
      return idMap[pid]
    }

    const metaName = pid ? prodMap[pid]?.name : ''
    const titleKey = normalizeName(order.product_name || metaName)
    if (titleKey && nameMap[titleKey] && nameMap[titleKey] > 0) {
      return nameMap[titleKey]
    }

    const qty = Math.max(1, Number(order.quantity || 1))
    const buyerTotal = getBuyerPaidTotal(order)
    const unitSell = buyerTotal / qty
    return deriveCostFromSellPrice(unitSell)
  }

  const calculateCostPlusProfit = (
    order: OrderRow,
    idMap: Record<string, number>,
    nameMap: Record<string, number>,
    prodMap: Record<string, { name?: string; image?: string }>
  ): { costTotal: number; profitTotal: number; costPlusProfit: number } => {
    const qty = Math.max(1, Number(order.quantity || 1))
    const unitCost = getMerchantUnitCostWithMaps(order, idMap, nameMap, prodMap)
    const costTotal = Number((unitCost * qty).toFixed(2))
    const buyerPaid = getBuyerPaidTotal(order)

    let profitTotal = Number((buyerPaid - costTotal).toFixed(2))
    if (profitTotal <= 0) {
      profitTotal = Number((costTotal * 0.25).toFixed(2))
    }

    const costPlusProfit = Number((costTotal + profitTotal).toFixed(2))
    return { costTotal, profitTotal, costPlusProfit }
  }

  const creditReceivedCostPlusProfit = async (
    order: OrderRow,
    idMap: Record<string, number>,
    nameMap: Record<string, number>,
    prodMap: Record<string, { name?: string; image?: string }>,
    currentUid: string,
    currentUserBal: number,
    currentUserBalSrc: BalanceSource | null
  ): Promise<{ addedAmount: number; updatedCurrentBal: number }> => {
    const targetOwnerId = String(order.merchant_id || currentUid).trim()
    if (!targetOwnerId) {
      return { addedAmount: 0, updatedCurrentBal: currentUserBal }
    }

    const creditStorageKey = `received_cost_profit_credited_${targetOwnerId}`
    let creditedIds: string[] = []
    try {
      creditedIds = JSON.parse(localStorage.getItem(creditStorageKey) || '[]')
    } catch {
      creditedIds = []
    }

    if (creditedIds.includes(String(order.id))) {
      return { addedAmount: 0, updatedCurrentBal: currentUserBal }
    }

    const { costPlusProfit } = calculateCostPlusProfit(
      order,
      idMap,
      nameMap,
      prodMap
    )
    if (costPlusProfit <= 0) {
      return { addedAmount: 0, updatedCurrentBal: currentUserBal }
    }

    const isTargetCurrentUser = targetOwnerId === currentUid
    let targetBal = currentUserBal
    let targetSrc = currentUserBalSrc

    if (!isTargetCurrentUser || !targetSrc) {
      const loaded = await loadBalanceForOwner(targetOwnerId, false)
      targetBal = loaded.balNum
      targetSrc = loaded.src
    }

    const nextTargetBal = Number((targetBal + costPlusProfit).toFixed(2))

    if (targetSrc) {
      const { error } = await supabase
        .from(targetSrc.table)
        .update({ [targetSrc.colName]: nextTargetBal })
        .eq(targetSrc.idColumn, targetSrc.idValue)

      if (error) {
        return { addedAmount: 0, updatedCurrentBal: currentUserBal }
      }
    }

    const nextCredited = Array.from(new Set([...creditedIds, String(order.id)]))
    try {
      localStorage.setItem(creditStorageKey, JSON.stringify(nextCredited))
    } catch {
      // ignore storage error
    }

    if (isTargetCurrentUser) {
      setBalance(nextTargetBal)
      return { addedAmount: costPlusProfit, updatedCurrentBal: nextTargetBal }
    }

    return { addedAmount: costPlusProfit, updatedCurrentBal: currentUserBal }
  }

  const fetchOrdersData = useCallback(async () => {
    setLoading(true)
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      const uid = String(session?.user?.id || '').trim()

      if (!uid) {
        router.push('/login')
        return
      }

      setCurrentUserId(uid)
      let { balNum: currentBal, src: balSrc } = await loadBalanceForOwner(
        uid,
        true
      )

      const merchantIds = new Set<string>([uid])
      const { data: appRows } = await supabase
        .from('merchant_applications')
        .select('id, user_id')
        .or(`user_id.eq.${uid},id.eq.${uid}`)
      ;(appRows || []).forEach((row: any) => {
        if (row?.id) merchantIds.add(String(row.id).trim())
        if (row?.user_id) merchantIds.add(String(row.user_id).trim())
      })

      const newCostById: Record<string, number> = {}
      const newCostByName: Record<string, number> = {}
      const newProductMap: Record<string, { name?: string; image?: string }> = {}
      const ownedProductIds = new Set<string>()

      const { data: allUserProds } = await supabase
        .from('user_products')
        .select('*')

      ;(allUserProds || []).forEach((up: any) => {
        const pid = String(up.product_id ?? up.id ?? '').trim()
        const pName = String(up.product_name || up.name || up.title || '').trim()
        const cost = resolveProductCost(up)
        const upOwner = String(up.user_id ?? up.merchant_id ?? '').trim()

        if (upOwner && merchantIds.has(upOwner) && pid) {
          ownedProductIds.add(pid)
        }

        if (pid && cost > 0) {
          newCostById[pid] = cost
        }
        if (pName && cost > 0) {
          newCostByName[normalizeName(pName)] = cost
        }
        if (pid) {
          newProductMap[pid] = {
            name: pName || newProductMap[pid]?.name,
            image: up.image_url || up.image || newProductMap[pid]?.image || '',
          }
        }
      })

      const { data: allProducts } = await supabase.from('products').select('*')
      ;(allProducts || []).forEach((p: any) => {
        const pid = String(p.id ?? '').trim()
        if (!pid) return
        const pName = String(p.name || p.title || '').trim()
        const ownerRef = String(p.merchant_id ?? p.user_id ?? '').trim()
        if (ownerRef && merchantIds.has(ownerRef)) {
          ownedProductIds.add(pid)
        }

        const prodCost = resolveProductCost(p)
        if (!newCostById[pid] && prodCost > 0) {
          newCostById[pid] = prodCost
        }
        if (pName && !newCostByName[normalizeName(pName)] && prodCost > 0) {
          newCostByName[normalizeName(pName)] = prodCost
        }

        newProductMap[pid] = {
          name: pName || newProductMap[pid]?.name,
          image:
            p.image_url ||
            p.image ||
            (Array.isArray(p.images) ? p.images[0] : '') ||
            newProductMap[pid]?.image ||
            '',
        }
      })

      setMerchantIdSet(merchantIds)
      setOwnedProductIdSet(ownedProductIds)
      setCostByIdMap(newCostById)
      setCostByNameMap(newCostByName)
      setProductMap(newProductMap)

      const { data: allOrders, error: ordersError } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })

      if (!ordersError && allOrders) {
        // Strict per-user isolation: show orders where user is buyer OR merchant
        const relevantOrders: OrderRow[] = allOrders.filter((o: any) => {
          const buyerId = String(o.user_id ?? o.buyer_id ?? '').trim()
          const mid = String(o.merchant_id ?? '').trim()
          const pid = String(o.product_id ?? '').trim()

          if (buyerId && buyerId === uid) return true
          if (mid && merchantIds.has(mid)) return true
          if (pid && ownedProductIds.has(pid)) return true
          return false
        })

        const deductStorageKey = `deducted_buyer_paid_orders_${uid}`
        let alreadyDeducted: string[] = []
        try {
          alreadyDeducted = JSON.parse(
            localStorage.getItem(deductStorageKey) || '[]'
          )
        } catch {
          alreadyDeducted = []
        }

        const newlyDeductedIds: string[] = []

        for (const ord of relevantOrders) {
          const buyerId = String(ord.user_id ?? ord.buyer_id ?? '').trim()
          const isBuyerOrder = buyerId === uid
          const st = String(ord.status || '').toLowerCase()
          const isPendingOrUnpaid =
            st === 'pending' || st === 'unpaid' || st === 'payment'

          if (
            isBuyerOrder &&
            isPendingOrUnpaid &&
            !alreadyDeducted.includes(String(ord.id))
          ) {
            const buyerCost = getBuyerPaidTotal(ord)
            if (buyerCost > 0 && currentBal >= buyerCost) {
              currentBal = Number((currentBal - buyerCost).toFixed(2))
              newlyDeductedIds.push(String(ord.id))
            }
          }
        }

        if (newlyDeductedIds.length > 0 && balSrc) {
          const { error: balUpdateErr } = await supabase
            .from(balSrc.table)
            .update({ [balSrc.colName]: currentBal })
            .eq(balSrc.idColumn, balSrc.idValue)

          if (!balUpdateErr) {
            setBalance(currentBal)
            const updatedList = Array.from(
              new Set([...alreadyDeducted, ...newlyDeductedIds])
            )
            try {
              localStorage.setItem(deductStorageKey, JSON.stringify(updatedList))
            } catch {
              // ignore storage error
            }
          }
        }

        let totalCreditedNow = 0
        for (const ord of relevantOrders) {
          const st = String(ord.status || '').toLowerCase()
          const mid = String(ord.merchant_id ?? '').trim()
          const isMerchantOwned =
            (mid && merchantIds.has(mid)) ||
            (!mid &&
              String(ord.user_id ?? ord.buyer_id ?? '').trim() !== uid &&
              ownedProductIds.has(String(ord.product_id ?? '').trim()))
          if (
            isMerchantOwned &&
            (st === 'received' || st === 'delivered' || st === 'completed')
          ) {
            const res = await creditReceivedCostPlusProfit(
              ord,
              newCostById,
              newCostByName,
              newProductMap,
              uid,
              currentBal,
              balSrc
            )
            currentBal = res.updatedCurrentBal
            totalCreditedNow = Number(
              (totalCreditedNow + res.addedAmount).toFixed(2)
            )
          }
        }

        if (totalCreditedNow > 0) {
          setNotice({
            text: `+$${totalCreditedNow.toFixed(2)} (Cost + Profit) added to wallet balance for received order(s).`,
            error: false,
          })
        }

        setOrders(relevantOrders)
      }
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => {
    fetchOrdersData()
  }, [fetchOrdersData])

  const getMerchantUnitCost = (order: OrderRow): number => {
    return getMerchantUnitCostWithMaps(
      order,
      costByIdMap,
      costByNameMap,
      productMap
    )
  }

  const isMerchantOrderRow = (order: OrderRow): boolean => {
    const buyerId = String(order.user_id ?? order.buyer_id ?? '').trim()
    const merchantId = String(order.merchant_id ?? '').trim()
    const pid = String(order.product_id ?? '').trim()

    if (merchantId && merchantIdSet.has(merchantId)) return true
    if (buyerId && buyerId === currentUserId) return false
    if (pid && ownedProductIdSet.has(pid)) return true
    return false
  }

  const isOrderConfirmedByMerchant = (order: OrderRow): boolean => {
    const statusLower = String(order.status || '').toLowerCase()
    return (
      statusLower === 'confirmed' ||
      statusLower === 'approved' ||
      statusLower === 'completed' ||
      statusLower === 'received' ||
      statusLower === 'delivered'
    )
  }

  const handleDirectChat = (
    order: OrderRow,
    title: string,
    contactRole: 'merchant' | 'buyer'
  ) => {
    const mid = String(order.merchant_id || '').trim()
    const bid = String(order.user_id || order.buyer_id || '').trim()
    const params = new URLSearchParams()
    params.set('chatWith', contactRole)
    params.set('senderRole', contactRole === 'merchant' ? 'buyer' : 'merchant')
    if (mid) params.set('merchantId', mid)
    if (bid) params.set('buyerId', bid)
    if (order.id) params.set('orderId', String(order.id))
    if (title) params.set('product', title)
    router.push(`/messages?${params.toString()}`)
  }

  const handleConfirmOrder = async (order: OrderRow) => {
    if (isOrderConfirmedByMerchant(order)) {
      markOrderHandled(currentUserId, order.id)
      return
    }

    const qty = Math.max(1, Number(order.quantity || 1))
    const unitCost = getMerchantUnitCost(order)
    const deductionAmount = Number((unitCost * qty).toFixed(2))

    if (balance < deductionAmount) {
      setNotice({
        text: `Insufficient balance ($${balance.toFixed(2)}) for cost ($${deductionAmount.toFixed(2)}).`,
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

      markOrderHandled(currentUserId, order.id)
      setBalance(nextBalance)
      setOrders((prev) =>
        prev.map((item) =>
          item.id === order.id ? { ...item, status: 'confirmed' } : item
        )
      )
      setNotice({
        text: `Order confirmed! $${deductionAmount.toFixed(2)} cost deducted from balance.`,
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

  const handleMarkReceived = async (order: OrderRow) => {
    // Merchant must confirm order before Buyer can mark it as Received
    if (!isOrderConfirmedByMerchant(order)) {
      setNotice({
        text: 'Merchant must confirm this order before you can click Received.',
        error: true,
      })
      return
    }

    const statusLower = String(order.status || '').toLowerCase()
    if (
      statusLower === 'received' ||
      statusLower === 'delivered' ||
      statusLower === 'completed'
    ) {
      markOrderHandled(currentUserId, order.id)
      return
    }

    setReceivingId(order.id)
    setNotice(null)

    try {
      const { error: ordErr } = await supabase
        .from('orders')
        .update({ status: 'received' })
        .eq('id', order.id)

      if (ordErr) throw ordErr

      markOrderHandled(currentUserId, order.id)

      const receivedOrder: OrderRow = { ...order, status: 'received' }
      const { addedAmount } = await creditReceivedCostPlusProfit(
        receivedOrder,
        costByIdMap,
        costByNameMap,
        productMap,
        currentUserId,
        balance,
        balanceSource
      )

      setOrders((prev) =>
        prev.map((item) =>
          item.id === order.id ? { ...item, status: 'received' } : item
        )
      )

      setNotice({
        text:
          addedAmount > 0
            ? `Order received! Shipment badge cleared and +$${addedAmount.toFixed(2)} (Cost + Profit) added to wallet balance.`
            : 'Order received! Shipment badge cleared.',
        error: false,
      })
    } catch (err: any) {
      setNotice({
        text: err?.message || 'Failed to mark order as received.',
        error: true,
      })
    } finally {
      setReceivingId(null)
    }
  }

  const filteredOrders = orders.filter((order) => {
    if (activeTab === 'All') return true
    const st = String(order.status || 'shipment').toLowerCase()
    if (activeTab === 'Payment') return st.includes('pay') || st.includes('pending')
    if (activeTab === 'Shipment')
      return st.includes('ship') || st.includes('confirm') || st.includes('process')
    if (activeTab === 'Delivery')
      return (
        st.includes('deliver') ||
        st.includes('complete') ||
        st.includes('receiv')
      )
    if (activeTab === 'Review') return st.includes('review')
    if (activeTab === 'Refund') return st.includes('refund') || st.includes('cancel')
    return true
  })

  return (
    <div className="min-h-screen bg-[#f5f5f5] max-w-md mx-auto font-sans shadow-xl flex flex-col pb-10">
      {/* Top Amazon Orange Header with 3D Logo Watermark */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#ff6600] via-[#ff7700] to-[#ff9900] text-white px-4 py-3.5 flex items-center justify-between sticky top-0 z-20 shadow-sm">
        <Amazon3DOrdersWatermark />
        <button
          type="button"
          onClick={() => router.back()}
          className="relative z-10 p-1 hover:bg-white/15 rounded-full transition cursor-pointer"
          aria-label="Back"
        >
          <ChevronLeft size={22} />
        </button>
        <h1 className="relative z-10 text-base font-bold">My Order</h1>
        <span className="relative z-10 text-xs font-semibold bg-white/20 px-2.5 py-1 rounded-full">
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
                  ? 'border-[#ff6600] text-[#ff6600] font-bold'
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
                : 'bg-orange-50 text-[#e65c00] border border-orange-100'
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
            <Loader2 size={22} className="animate-spin text-[#ff6600] mb-2" />
            <span>Loading orders...</span>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center shadow-sm border border-gray-100 my-2">
            <div className="w-12 h-12 rounded-full bg-orange-50 text-[#ff6600] flex items-center justify-center mx-auto mb-3">
              <Package size={24} />
            </div>
            <h2 className="text-sm font-bold text-gray-800">No orders yet</h2>
            <p className="text-xs text-gray-400 mt-1">
              Your order records will appear here.
            </p>
            <button
              type="button"
              onClick={() => router.push('/')}
              className="mt-4 bg-gradient-to-r from-[#ff6600] to-[#ff9900] hover:from-[#e65c00] hover:to-[#e68a00] text-white text-xs font-bold px-6 py-2.5 rounded-full transition cursor-pointer shadow-sm"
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
              const buyerPaid = getBuyerPaidTotal(order)
              const showMerchantFields = isMerchantOrderRow(order)
              const contactRole: 'merchant' | 'buyer' = showMerchantFields
                ? 'buyer'
                : 'merchant'
              const contactButtonLabel =
                contactRole === 'buyer' ? 'Contact Buyer' : 'Contact Merchant'
              const { costTotal, profitTotal, costPlusProfit } =
                calculateCostPlusProfit(
                  order,
                  costByIdMap,
                  costByNameMap,
                  productMap
                )
              const statusLower = String(
                order.status || 'shipment'
              ).toLowerCase()
              const isConfirmed = isOrderConfirmedByMerchant(order)
              const isReceived =
                statusLower === 'received' ||
                statusLower === 'delivered' ||
                statusLower === 'completed'
              const canBuyerReceive = isConfirmed && !isReceived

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
                            isReceived
                              ? 'bg-blue-100 text-blue-700'
                              : isConfirmed
                              ? 'bg-orange-100 text-[#e65c00]'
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

                      <div className="text-xs mt-1.5 flex items-center justify-between flex-wrap gap-1">
                        <span className="text-gray-600">
                          Buyer Paid:{' '}
                          <strong className="text-gray-900">
                            ${buyerPaid.toFixed(2)}
                          </strong>
                        </span>
                        {showMerchantFields && (
                          <span className="text-[#e65c00] font-bold">
                            Cost+Profit: ${costPlusProfit.toFixed(2)} (Profit: +$
                            {profitTotal.toFixed(2)})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {order.shipping_address && (
                    <div className="text-[11px] text-gray-500 bg-gray-50 rounded-xl px-3 py-1.5 break-words">
                      {order.shipping_address}
                    </div>
                  )}

                  <div className="pt-1 flex items-center justify-end gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleDirectChat(order, title, contactRole)}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold border border-[#ff6600] text-[#ff6600] hover:bg-orange-50 transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquare size={14} />
                      <span>{contactButtonLabel}</span>
                    </button>

                    {!showMerchantFields && (
                      <button
                        type="button"
                        disabled={!canBuyerReceive || receivingId === order.id}
                        onClick={() => handleMarkReceived(order)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                          isReceived
                            ? 'bg-gray-100 text-gray-400 cursor-default'
                            : !isConfirmed
                            ? 'bg-orange-100 text-[#ff6600] opacity-40 cursor-not-allowed'
                            : 'bg-gradient-to-r from-[#ff6600] to-[#ff9900] hover:from-[#e65c00] hover:to-[#e68a00] text-white cursor-pointer shadow-sm'
                        }`}
                      >
                        {receivingId === order.id ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Check size={14} />
                        )}
                        <span>Received</span>
                      </button>
                    )}

                    {showMerchantFields && (
                      <button
                        type="button"
                        disabled={isConfirmed || confirmingId === order.id}
                        onClick={() => handleConfirmOrder(order)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                          isConfirmed
                            ? 'bg-gray-100 text-gray-400 cursor-default'
                            : 'bg-gradient-to-r from-[#ff6600] to-[#ff9900] hover:from-[#e65c00] hover:to-[#e68a00] text-white cursor-pointer shadow-sm'
                        }`}
                      >
                        {confirmingId === order.id && (
                          <Loader2 size={14} className="animate-spin" />
                        )}
                        <span>
                          {isConfirmed
                            ? 'Confirmed'
                            : `Confirm ($${costTotal.toFixed(2)})`}
                        </span>
                      </button>
                    )}
                  </div>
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
        <div className="min-h-screen bg-[#f5f5f5] max-w-md mx-auto flex items-center justify-center text-xs text-gray-500">
          Loading...
        </div>
      }
    >
      <OrdersContent />
    </Suspense>
  )
}