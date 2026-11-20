'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ChevronLeft, Store, Ban } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useLanguage } from '@/lib/i18n'

interface StoreStatsSummary {
  shopName: string
  shopLogoUrl: string
  accountBalance: string
  followQuantity: number
  orderToday: number
  cumulativeOrderVolume: number
  productsCount: number
  totalSalesToday: string
  totalSales: string
  todayProfit: string
  salesProfit: string
}

function Amazon3DHeaderWatermark() {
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

function StoreContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { t } = useLanguage()
  const sharedShortId = searchParams.get('s') || searchParams.get('id')

  const [loading, setLoading] = useState(true)
  const [isRemovedStore, setIsRemovedStore] = useState(false)
  const [summary, setSummary] = useState<StoreStatsSummary>({
    shopName: 'My Online Store',
    shopLogoUrl: '',
    accountBalance: '0.00',
    followQuantity: 0,
    orderToday: 0,
    cumulativeOrderVolume: 0,
    productsCount: 0,
    totalSalesToday: '0.00',
    totalSales: '0.00',
    todayProfit: '0.00',
    salesProfit: '0.00',
  })

  useEffect(() => {
    let isMounted = true

    async function loadStoreCenterData() {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      const currentUid = session?.user?.id

      let targetUid = currentUid

      if (sharedShortId) {
        const { data: statsList } = await supabase
          .from('store_stats')
          .select('user_id, browse_count, is_removed')
        const matched = statsList?.find((s: any) =>
          String(s.user_id || '').startsWith(sharedShortId)
        )
        if (matched) {
          targetUid = matched.user_id
        }
      }

      if (!targetUid) {
        if (isMounted) router.push('/login')
        return
      }

      const [statsRes, userProdsRes, merchantAppRes, walletRes, ordersRes] =
        await Promise.all([
          supabase
            .from('store_stats')
            .select('*')
            .eq('user_id', targetUid)
            .maybeSingle(),
          supabase
            .from('user_products')
            .select('product_id')
            .eq('user_id', targetUid),
          supabase
            .from('merchant_applications')
            .select('business_name, shop_logo_url')
            .eq('user_id', targetUid)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle(),
          supabase
            .from('wallets')
            .select('balance')
            .eq('user_id', targetUid)
            .maybeSingle(),
          supabase
            .from('orders')
            .select(
              'id, merchant_id, product_id, total_price, price, amount, cost, status, created_at'
            ),
        ])

      if (!isMounted) return

      const stats = statsRes.data
      const userProds = userProdsRes.data || []

      if (stats?.is_removed) {
        setIsRemovedStore(true)
        setLoading(false)
        return
      }

      if (!stats && userProds.length === 0) {
        setIsRemovedStore(true)
        setLoading(false)
        return
      }

      const prodIds = userProds.map((up: any) => up.product_id).filter(Boolean)
      const productCostMap = new Map<string, number>()

      if (prodIds.length > 0) {
        const { data: prodsData } = await supabase
          .from('products')
          .select('id, cost, price')
          .in('id', prodIds)

        if (prodsData) {
          prodsData.forEach((p: any) => {
            const c =
              p.cost !== undefined && p.cost !== null
                ? Number(p.cost)
                : p.price
                ? Number((Number(p.price) * 0.75).toFixed(2))
                : 0
            productCostMap.set(String(p.id), Number.isNaN(c) ? 0 : c)
          })
        }
      }

      const relevantOrders = (ordersRes.data || []).filter((o: any) => {
        const mid = String(o.merchant_id ?? '').trim()
        const pid = String(o.product_id ?? '').trim()
        return mid === targetUid || (pid && prodIds.includes(pid))
      })

      const todayKey = new Date().toISOString().slice(0, 10)

      let orderTodayCount = 0
      let totalSalesSum = 0
      let totalSalesTodaySum = 0
      let totalProfitSum = 0
      let todayProfitSum = 0

      relevantOrders.forEach((o: any) => {
        const st = String(o.status || '').toLowerCase()
        if (st === 'cancelled') return

        const saleAmt = Number(o.total_price ?? o.price ?? o.amount ?? 0) || 0
        const pid = String(o.product_id ?? '')
        const costAmt =
          o.cost !== undefined && o.cost !== null
            ? Number(o.cost) || 0
            : productCostMap.get(pid) || saleAmt * 0.75

        const profitAmt = Math.max(0, saleAmt - costAmt)
        const createdDateStr = String(o.created_at || '').slice(0, 10)
        const isToday = createdDateStr === todayKey

        totalSalesSum += saleAmt
        totalProfitSum += profitAmt

        if (isToday) {
          orderTodayCount += 1
          totalSalesTodaySum += saleAmt
          todayProfitSum += profitAmt
        }
      })

      const balNum = Number(walletRes.data?.balance ?? 0)
      const followNum = Number(
        stats?.follow_count ?? stats?.followers ?? stats?.browse_count ?? 0
      )

      setSummary({
        shopName:
          merchantAppRes.data?.business_name?.trim() ||
          `Store #${targetUid.slice(0, 6)}`,
        shopLogoUrl: merchantAppRes.data?.shop_logo_url || '',
        accountBalance: Number.isNaN(balNum) ? '0.00' : balNum.toFixed(2),
        followQuantity: Number.isNaN(followNum) ? 0 : followNum,
        orderToday: orderTodayCount,
        cumulativeOrderVolume: relevantOrders.length,
        productsCount: prodIds.length,
        totalSalesToday: totalSalesTodaySum.toFixed(2),
        totalSales: totalSalesSum.toFixed(2),
        todayProfit: todayProfitSum.toFixed(2),
        salesProfit: totalProfitSum.toFixed(2),
      })

      setLoading(false)
    }

    loadStoreCenterData()

    return () => {
      isMounted = false
    }
  }, [sharedShortId, router])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f5f7] max-w-md mx-auto font-sans shadow-xl p-4 space-y-4">
        <div className="h-12 bg-gradient-to-r from-[#ff6600] via-[#ff7700] to-[#ff9900] rounded-lg animate-pulse" />
        <div className="h-28 bg-white rounded-xl animate-pulse" />
        <div className="h-24 bg-white rounded-xl animate-pulse" />
        <div className="h-24 bg-white rounded-xl animate-pulse" />
      </div>
    )
  }

  if (isRemovedStore) {
    return (
      <div className="min-h-screen bg-[#f4f5f7] max-w-md mx-auto font-sans shadow-xl flex flex-col">
        <header className="relative overflow-hidden bg-gradient-to-r from-[#ff6600] via-[#ff7700] to-[#ff9900] text-white px-4 py-3.5 flex items-center justify-between shadow-sm">
          <Amazon3DHeaderWatermark />
          <button
            type="button"
            onClick={() => router.back()}
            className="relative z-10 p-1 hover:bg-white/15 rounded-full transition cursor-pointer"
          >
            <ChevronLeft size={22} />
          </button>
          <h1 className="relative z-10 text-sm font-bold tracking-wide">
            {t('merchantSalesCenter')}
          </h1>
          <div className="w-7" />
        </header>

        <div className="flex-1 flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl p-8 text-center border border-gray-100 shadow-sm max-w-xs w-full">
            <Ban size={40} className="mx-auto text-red-400 mb-3" />
            <h2 className="text-sm font-bold text-gray-800">
              Store Unavailable
            </h2>
            <p className="text-xs text-gray-500 mt-1.5">
              This store is currently inactive or has been removed.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f4f5f7] max-w-md mx-auto font-sans shadow-xl pb-10">
      {/* Top Header (Amazon Orange + 3D Logo Watermark) */}
      <header className="relative overflow-hidden bg-gradient-to-r from-[#ff6600] via-[#ff7700] to-[#ff9900] text-white px-4 py-3.5 flex items-center justify-between sticky top-0 z-20 shadow-sm">
        <Amazon3DHeaderWatermark />
        <button
          type="button"
          onClick={() => router.back()}
          className="relative z-10 p-1 hover:bg-white/15 rounded-full transition cursor-pointer"
        >
          <ChevronLeft size={22} />
        </button>
        <h1 className="relative z-10 text-sm font-bold tracking-wide">
          {t('merchantSalesCenter')}
        </h1>
        <div className="w-7" />
      </header>

      <div className="p-3.5 space-y-3.5">
        {/* Shop Profile & Account Balance Card */}
        <div className="bg-white rounded-xl p-4 shadow-xs border border-gray-100 flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-orange-50 border border-orange-200 flex items-center justify-center overflow-hidden shrink-0">
            {summary.shopLogoUrl ? (
              <img
                src={summary.shopLogoUrl}
                alt={summary.shopName}
                className="w-full h-full object-cover"
              />
            ) : (
              <Store size={30} className="text-[#ff6600]" />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="text-xs text-gray-400 flex items-baseline gap-1.5">
              <span className="shrink-0">{t('shopNameLabel')}</span>
              <span className="text-sm font-bold text-gray-900 truncate">
                {summary.shopName}
              </span>
            </div>
            <div className="text-xs text-gray-400 flex items-baseline gap-1.5">
              <span className="shrink-0">{t('accountBalanceLabel')}</span>
              <span className="text-sm font-bold text-gray-900">
                {summary.accountBalance}
              </span>
            </div>
          </div>
        </div>

        {/* Row 1: Follow quantity | Order today | Cumulative order volume */}
        <div className="bg-white rounded-xl py-4 shadow-xs border border-gray-100 grid grid-cols-3 divide-x divide-gray-100 text-center">
          <div className="px-2">
            <div className="text-sm font-bold text-gray-900">
              {summary.followQuantity}
            </div>
            <div className="text-[11px] text-gray-400 mt-1">
              {t('followQuantity')}
            </div>
          </div>
          <div className="px-2">
            <div className="text-sm font-bold text-gray-900">
              {summary.orderToday}
            </div>
            <div className="text-[11px] text-gray-400 mt-1">
              {t('orderToday')}
            </div>
          </div>
          <div className="px-2">
            <div className="text-sm font-bold text-gray-900">
              {summary.cumulativeOrderVolume}
            </div>
            <div className="text-[11px] text-gray-400 mt-1">
              {t('cumulativeOrderVolume')}
            </div>
          </div>
        </div>

        {/* Row 2: Products | Total sales today | Total sales */}
        <div className="bg-white rounded-xl py-4 shadow-xs border border-gray-100 grid grid-cols-3 divide-x divide-gray-100 text-center">
          <div className="px-2">
            <div className="text-sm font-bold text-gray-900">
              {summary.productsCount}
            </div>
            <div className="text-[11px] text-gray-400 mt-1">
              {t('productsLabel')}
            </div>
          </div>
          <div className="px-2">
            <div className="text-sm font-bold text-gray-900">
              {summary.totalSalesToday}
            </div>
            <div className="text-[11px] text-gray-400 mt-1">
              {t('totalSalesToday')}
            </div>
          </div>
          <div className="px-2">
            <div className="text-sm font-bold text-gray-900">
              {summary.totalSales}
            </div>
            <div className="text-[11px] text-gray-400 mt-1">
              {t('totalSales')}
            </div>
          </div>
        </div>

        {/* Row 3: Today's Profit | sales profit */}
        <div className="bg-white rounded-xl py-4 shadow-xs border border-gray-100 grid grid-cols-3 divide-x divide-gray-100 text-center">
          <div className="px-2" />
          <div className="px-2">
            <div className="text-sm font-bold text-gray-900">
              {summary.todayProfit}
            </div>
            <div className="text-[11px] text-gray-400 mt-1">
              {t('todaysProfit')}
            </div>
          </div>
          <div className="px-2">
            <div className="text-sm font-bold text-gray-900">
              {summary.salesProfit}
            </div>
            <div className="text-[11px] text-gray-400 mt-1">
              {t('salesProfit')}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function StoreDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f4f5f7] flex items-center justify-center text-xs text-gray-500">
          Loading...
        </div>
      }
    >
      <StoreContent />
    </Suspense>
  )
}