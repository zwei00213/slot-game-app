'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { useLanguage } from '@/lib/i18n'
import {
  Wallet, Package, MapPin, Star, MessageSquare, Globe,
  ChevronRight, LogOut, Download, ShieldCheck,
  Truck, RotateCcw, FileText, Store, Compass, ShoppingCart, Home, User, Grid,
  FileCheck2, BadgeCheck
} from 'lucide-react'

const CHAT_TABLES = ['chat_messages', 'messages'] as const

function Amazon3DBannerWatermark() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 overflow-hidden flex items-center justify-end pr-4 opacity-20"
    >
      <div
        className="flex flex-col items-center justify-center"
        style={{
          transform: 'perspective(550px) rotateX(14deg) rotateY(-16deg) scale(1.15)',
          filter: 'drop-shadow(0 8px 14px rgba(0, 0, 0, 0.35))',
        }}
      >
        <span className="text-white font-black tracking-tight text-2xl leading-none">
          amazon
        </span>
        <svg
          viewBox="0 0 120 34"
          className="w-24 h-7 -mt-0.5"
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

export default function MinePage() {
  const router = useRouter()
  const { t } = useLanguage()
  const [userId, setUserId] = useState('')
  const [fullUserId, setFullUserId] = useState('')
  const [balance, setBalance] = useState('0.00')
  const [loading, setLoading] = useState(true)
  const [isMerchantVerified, setIsMerchantVerified] = useState(false)
  const [chatUnreadCount, setChatUnreadCount] = useState(0)
  const [orderCounts, setOrderCounts] = useState({
    shipment: 0,
    refund: 0,
    total: 0,
    unreadNoti: 0,
  })

  const refreshChatUnreadCount = useCallback(async (uid: string) => {
    if (!uid) return
    let lastSeen = ''
    try {
      lastSeen = localStorage.getItem(`chat_last_seen_${uid}`) || ''
    } catch {
      lastSeen = ''
    }

    let readIds = new Set<string>()
    try {
      const parsedRead = JSON.parse(
        localStorage.getItem(`read_chat_msg_ids_${uid}`) || '[]'
      )
      if (Array.isArray(parsedRead)) {
        readIds = new Set(parsedRead.map((x) => String(x)))
      }
    } catch {
      readIds = new Set()
    }

    const incomingIds = new Set<string>()

    for (const tbl of CHAT_TABLES) {
      const { data, error } = await supabase
        .from(tbl)
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200)

      if (!error && Array.isArray(data)) {
        data.forEach((row: any) => {
          const senderId = String(row?.sender_id ?? row?.user_id ?? '').trim()
          if (!senderId || senderId === uid) return

          const merchantId = String(row?.merchant_id ?? '').trim()
          const receiverId = String(row?.receiver_id ?? '').trim()
          const buyerId = String(row?.buyer_id ?? '').trim()

          const isForCurrentUser =
            merchantId === uid || receiverId === uid || buyerId === uid

          if (!isForCurrentUser) return

          const msgId = row?.id ? String(row.id) : ''
          if (msgId && readIds.has(msgId)) return

          const createdAt = String(row?.created_at || '')
          if (lastSeen && createdAt && createdAt <= lastSeen) return

          if (msgId) incomingIds.add(msgId)
          else incomingIds.add(`${senderId}_${createdAt}_${String(row?.message || '')}`)
        })
        break
      }
    }

    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)
        if (k && k.startsWith('peer_chat_')) {
          const parsed = JSON.parse(localStorage.getItem(k) || '[]')
          if (Array.isArray(parsed)) {
            parsed.forEach((m: any) => {
              const senderId = String(m?.sender_id ?? '').trim()
              if (!senderId || senderId === uid) return
              const mId = String(m?.merchant_id ?? '').trim()
              const bId = String(m?.buyer_id ?? '').trim()
              if (mId !== uid && bId !== uid) return

              const msgId = m?.id ? String(m.id) : ''
              if (msgId && readIds.has(msgId)) return

              const createdAt = String(m?.created_at || '')
              if (lastSeen && createdAt && createdAt <= lastSeen) return

              if (msgId) incomingIds.add(msgId)
            })
          }
        }
      }
    } catch {
      // ignore storage errors
    }

    setChatUnreadCount(incomingIds.size)
  }, [])

  const loadWalletBalance = useCallback(async (uid: string) => {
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
        .eq(s.idColumn, uid)
        .limit(1)
        .maybeSingle()

      if (
        !error &&
        data &&
        data[s.colName] !== undefined &&
        data[s.colName] !== null
      ) {
        const num = Number(data[s.colName])
        setBalance(Number.isNaN(num) ? String(data[s.colName]) : num.toFixed(2))
        return
      }
    }
  }, [])

  const refreshOrdersAndWallet = useCallback(
    async (uid: string) => {
      const [, appRes, userProdsRes, allOrdersRes] = await Promise.all([
        loadWalletBalance(uid),
        supabase
          .from('merchant_applications')
          .select('id, user_id')
          .or(`user_id.eq.${uid},id.eq.${uid}`),
        supabase
          .from('user_products')
          .select('product_id')
          .eq('user_id', uid),
        supabase
          .from('orders')
          .select('id, user_id, merchant_id, product_id, status'),
      ])

      const merchantIds = new Set<string>([uid])
      ;(appRes.data || []).forEach((row: any) => {
        if (row?.id) merchantIds.add(String(row.id).trim())
        if (row?.user_id) merchantIds.add(String(row.user_id).trim())
      })

      const ownedProductIds = new Set<string>()
      ;(userProdsRes.data || []).forEach((up: any) => {
        const pid = String(up?.product_id ?? '').trim()
        if (pid) ownedProductIds.add(pid)
      })

      let handledOrderIds = new Set<string>()
      try {
        const rawHandled = JSON.parse(
          localStorage.getItem(`handled_orders_${uid}`) || '[]'
        )
        if (Array.isArray(rawHandled)) {
          handledOrderIds = new Set(rawHandled.map((x) => String(x)))
        }
      } catch {
        handledOrderIds = new Set()
      }

      if (allOrdersRes.data && !allOrdersRes.error) {
        const relevantOrders = allOrdersRes.data.filter((o: any) => {
          const buyerId = String(o.user_id ?? '').trim()
          const mid = String(o.merchant_id ?? '').trim()
          const pid = String(o.product_id ?? '').trim()

          if (buyerId === uid) return true
          if (mid && merchantIds.has(mid)) return true
          if (pid && ownedProductIds.has(pid)) return true
          return false
        })

        // Strictly use only orders belonging to this user (never fall back to all orders)
        const activeList = relevantOrders

        const unhandledOrderCount = activeList.filter((o: any) => {
          const orderIdStr = String(o.id ?? '').trim()
          if (orderIdStr && handledOrderIds.has(orderIdStr)) {
            return false
          }

          const st = String(o.status || 'shipment').toLowerCase()
          return (
            st !== 'confirmed' &&
            st !== 'approved' &&
            st !== 'completed' &&
            st !== 'received' &&
            st !== 'delivered' &&
            st !== 'cancelled' &&
            st !== 'refund'
          )
        }).length

        const shipmentCount = activeList.filter((o: any) => {
          const st = String(o.status || '').toLowerCase()
          if (
            st === 'received' ||
            st === 'delivered' ||
            st === 'completed' ||
            st === 'refund' ||
            st === 'cancelled'
          ) {
            return false
          }
          return st === 'shipment' || st === 'confirmed'
        }).length

        setOrderCounts({
          shipment: shipmentCount,
          refund: activeList.filter(
            (o: any) => String(o.status || '').toLowerCase() === 'refund'
          ).length,
          total: activeList.length,
          unreadNoti: unhandledOrderCount,
        })
      }

      await refreshChatUnreadCount(uid)
    },
    [loadWalletBalance, refreshChatUnreadCount]
  )

  useEffect(() => {
    let isMounted = true
    let statsChannel: ReturnType<typeof supabase.channel> | null = null
    let merchantChannel: ReturnType<typeof supabase.channel> | null = null
    let ordersChannel: ReturnType<typeof supabase.channel> | null = null
    let walletChannel: ReturnType<typeof supabase.channel> | null = null
    const chatChannels: ReturnType<typeof supabase.channel>[] = []
    let pollTimer: ReturnType<typeof setInterval> | null = null
    let currentUid: string | null = null

    const checkAndKickIfRemoved = async (uid: string) => {
      const { data: stats } = await supabase
        .from('store_stats')
        .select('is_removed')
        .eq('user_id', uid)
        .maybeSingle()

      if (stats?.is_removed && isMounted) {
        await supabase.auth.signOut()
        router.replace('/login')
        return true
      }
      return false
    }

    const checkMerchantVerification = async (uid: string) => {
      const { data: merchantApp, error: merchantErr } = await supabase
        .from('merchant_applications')
        .select('status')
        .eq('user_id', uid)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (!merchantErr && isMounted) {
        setIsMerchantVerified(merchantApp?.status === 'approved')
      }
    }

    async function getUserData() {
      const { data: { session } } = await supabase.auth.getSession()

      if (!session?.user) {
        if (isMounted) router.replace('/login')
        return
      }

      currentUid = session.user.id
      if (!isMounted) return

      setFullUserId(currentUid)
      setUserId(currentUid.slice(0, 8).toUpperCase())

      const [statsRes, merchantRes] = await Promise.all([
        supabase
          .from('store_stats')
          .select('is_removed')
          .eq('user_id', currentUid)
          .maybeSingle(),
        supabase
          .from('merchant_applications')
          .select('status')
          .eq('user_id', currentUid)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ])

      if (!isMounted) return

      if (statsRes.data?.is_removed) {
        await supabase.auth.signOut()
        router.replace('/login')
        return
      }

      if (!merchantRes.error) {
        setIsMerchantVerified(merchantRes.data?.status === 'approved')
      }

      await refreshOrdersAndWallet(currentUid)

      if (!isMounted) return
      setLoading(false)

      statsChannel = supabase
        .channel(`mine-removed-watch-${currentUid}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'store_stats',
            filter: `user_id=eq.${currentUid}`,
          },
          async () => {
            if (currentUid) await checkAndKickIfRemoved(currentUid)
          }
        )
        .subscribe()

      merchantChannel = supabase
        .channel(`mine-merchant-watch-${currentUid}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'merchant_applications',
            filter: `user_id=eq.${currentUid}`,
          },
          async () => {
            if (currentUid) await checkMerchantVerification(currentUid)
          }
        )
        .subscribe()

      ordersChannel = supabase
        .channel(`mine-orders-watch-${currentUid}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'orders',
          },
          async () => {
            if (currentUid && isMounted) {
              await refreshOrdersAndWallet(currentUid)
            }
          }
        )
        .subscribe()

      walletChannel = supabase
        .channel(`mine-wallet-watch-${currentUid}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'wallets',
          },
          async () => {
            if (currentUid && isMounted) {
              await loadWalletBalance(currentUid)
            }
          }
        )
        .subscribe()

      for (const tbl of CHAT_TABLES) {
        const ch = supabase
          .channel(`mine-chat-watch-${tbl}-${currentUid}`)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: tbl,
            },
            async () => {
              if (currentUid && isMounted) {
                await refreshChatUnreadCount(currentUid)
              }
            }
          )
          .subscribe()
        chatChannels.push(ch)
      }

      pollTimer = setInterval(() => {
        if (currentUid && isMounted) {
          refreshChatUnreadCount(currentUid)
          loadWalletBalance(currentUid)
          refreshOrdersAndWallet(currentUid)
        }
      }, 3000)
    }

    const handleVisibilityOrFocus = async () => {
      if (document.visibilityState === 'visible' && currentUid) {
        const kicked = await checkAndKickIfRemoved(currentUid)
        if (!kicked) {
          await checkMerchantVerification(currentUid)
          await refreshOrdersAndWallet(currentUid)
        }
      }
    }

    getUserData()
    document.addEventListener('visibilitychange', handleVisibilityOrFocus)
    window.addEventListener('focus', handleVisibilityOrFocus)

    return () => {
      isMounted = false
      if (pollTimer) clearInterval(pollTimer)
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus)
      window.removeEventListener('focus', handleVisibilityOrFocus)
      if (statsChannel) supabase.removeChannel(statsChannel)
      if (merchantChannel) supabase.removeChannel(merchantChannel)
      if (ordersChannel) supabase.removeChannel(ordersChannel)
      if (walletChannel) supabase.removeChannel(walletChannel)
      chatChannels.forEach((ch) => supabase.removeChannel(ch))
    }
  }, [router, refreshOrdersAndWallet, refreshChatUnreadCount, loadWalletBalance])

  const handleOpenMessageBox = () => {
    const uidKey = fullUserId || userId
    if (uidKey) {
      try {
        localStorage.setItem(
          `chat_last_seen_${uidKey}`,
          new Date().toISOString()
        )
      } catch {
        // ignore storage error
      }
    }
    setChatUnreadCount(0)
    router.push('/messages')
  }

  const handleSignOut = useCallback(async () => {
    await supabase.auth.signOut()
    router.replace('/login')
  }, [router])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 pb-20 max-w-md mx-auto font-sans shadow-xl animate-pulse">
        <div className="bg-gradient-to-r from-[#ff6600] via-[#ff7700] to-[#ff9900] px-5 pt-6 pb-8 rounded-b-[2.5rem] h-48" />
        <div className="px-4 -mt-4 space-y-4">
          <div className="bg-white rounded-xl p-4 h-28" />
          <div className="bg-white rounded-xl p-4 h-24" />
          <div className="bg-white rounded-xl p-4 h-44" />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100 pb-20 max-w-md mx-auto relative font-sans shadow-xl">
      <div className="relative overflow-hidden bg-gradient-to-r from-[#ff6600] via-[#ff7700] to-[#ff9900] text-white px-5 pt-6 pb-8 rounded-b-[2.5rem] shadow-md">
        <Amazon3DBannerWatermark />

        <div className="relative z-10 flex justify-between items-center mb-6">
          <div className="flex items-center space-x-3">
            <div className="w-14 h-14 bg-white rounded-full flex items-center justify-center shadow-lg border-2 border-amber-200 overflow-hidden">
              <span className="text-2xl">🛒</span>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-base tracking-wide">ID: {userId}</span>
                <span className="text-xs bg-black/20 px-1.5 py-0.5 rounded cursor-pointer">✏️</span>
              </div>
              <div className="inline-flex items-center bg-amber-300 text-gray-900 text-[11px] font-bold px-2.5 py-0.5 rounded-full mt-1 shadow-sm">
                👑 {t('ordinaryMember')}
              </div>
              <div className="flex items-center space-x-1 text-amber-200 text-xs mt-1">
                <span>0.0</span>
                <div className="flex">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={12} fill="currentColor" className="text-amber-200" />
                  ))}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenMessageBox}
            className="text-white cursor-pointer relative p-2 hover:bg-white/15 rounded-full transition"
            aria-label="Message notifications"
          >
            <MessageSquare size={22} />
            {chatUnreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-red-600 text-white text-[10px] font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center shadow">
                {chatUnreadCount}
              </span>
            )}
          </button>
        </div>

        <div className="relative z-10 grid grid-cols-4 text-center text-xs pt-2">
          <div>
            <div className="font-bold text-sm">0</div>
            <div className="text-orange-100 text-[11px]">{t('collection')}</div>
          </div>
          <div>
            <div className="font-bold text-sm">0</div>
            <div className="text-orange-100 text-[11px]">{t('coupon')}</div>
          </div>
          <div>
            <div className="font-bold text-sm">0</div>
            <div className="text-orange-100 text-[11px]">{t('shopCollection')}</div>
          </div>
          <div>
            <div className="font-bold text-sm">0</div>
            <div className="text-orange-100 text-[11px]">{t('browse')}</div>
          </div>
        </div>
      </div>

      <div className="px-4 -mt-4 space-y-4">
        <div className="bg-white rounded-xl p-4 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <span className="font-bold text-gray-800 text-sm">{t('myOrder')}</span>
            <Link href="/orders" prefetch={true} className="text-xs text-gray-400 flex items-center hover:text-gray-600">
              {t('order')} <ChevronRight size={14} />
            </Link>
          </div>
          <div className="grid grid-cols-5 text-center text-xs text-gray-600">
            <Link href="/orders?tab=payment" prefetch={true} className="flex flex-col items-center cursor-pointer">
              <div className="text-[#ff6600] mb-1 relative"><Wallet size={22} /></div>
              <span>{t('payment')}</span>
            </Link>
            <Link href="/orders?tab=shipment" prefetch={true} className="flex flex-col items-center cursor-pointer relative">
              <div className="text-[#ff6600] mb-1"><Truck size={22} /></div>
              {orderCounts.shipment > 0 && (
                <span className="absolute -top-1 right-3 bg-red-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                  {orderCounts.shipment}
                </span>
              )}
              <span>{t('shipment')}</span>
            </Link>
            <Link href="/orders?tab=delivery" prefetch={true} className="flex flex-col items-center cursor-pointer">
              <div className="text-[#ff6600] mb-1"><Package size={22} /></div>
              <span>{t('delivery')}</span>
            </Link>
            <Link href="/orders?tab=review" prefetch={true} className="flex flex-col items-center cursor-pointer">
              <div className="text-[#ff6600] mb-1"><FileText size={22} /></div>
              <span>{t('review')}</span>
            </Link>
            <Link href="/orders?tab=refund" prefetch={true} className="flex flex-col items-center cursor-pointer relative">
              <div className="text-[#ff6600] mb-1"><RotateCcw size={22} /></div>
              {orderCounts.refund > 0 && (
                <span className="absolute -top-1 right-3 bg-red-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                  {orderCounts.refund}
                </span>
              )}
              <span>{t('refund')}</span>
            </Link>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-sm">
          <div className="flex justify-between items-center mb-3">
            <span className="font-bold text-gray-800 text-sm">{t('myWallet')}</span>
            <Link href="/wallet" prefetch={true} className="text-xs text-gray-400 flex items-center hover:text-gray-600">
              {t('wallet')} <ChevronRight size={14} />
            </Link>
          </div>
          <div className="text-center py-2">
            <div className="text-2xl font-bold text-gray-900">${balance}</div>
            <div className="text-xs text-gray-400 mt-1">{t('balance')}</div>
          </div>
        </div>

        <div className="relative rounded-xl overflow-hidden shadow-sm bg-gray-900 text-white h-24 flex items-center px-5">
          <div
            className="absolute inset-0 opacity-40 bg-cover bg-center"
            style={{ backgroundImage: `url('https://images.unsplash.com/photo-1512436991641-6745cdb1723f?q=80&w=600&auto=format&fit=crop')` }}
          />
          <div className="relative z-10">
            <h3 className="font-bold text-base">Discover Great Finds</h3>
            <p className="text-[11px] text-gray-200 mt-0.5">Shop quality essentials. Bring more joy to everyday life.</p>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <span className="font-bold text-gray-800 text-sm">{t('essentialTools')}</span>
            <span className="text-xs text-gray-400 flex items-center cursor-pointer">{t('more')} <ChevronRight size={14} /></span>
          </div>
          <div className="grid grid-cols-4 gap-y-5 text-center text-xs text-gray-700">
            <Link href="/address" prefetch={true} className="flex flex-col items-center hover:text-[#ff6600]"><MapPin size={22} className="text-[#ff6600] mb-1.5" /><span>{t('address')}</span></Link>
            <Link href="/apply-merchant" prefetch={true} className="flex flex-col items-center hover:text-[#ff6600]">
              {isMerchantVerified ? (
                <>
                  <BadgeCheck size={22} className="text-[#ff6600] mb-1.5" />
                  <span className="text-[#e65c00] font-semibold">{t('verified')}</span>
                </>
              ) : (
                <>
                  <FileCheck2 size={22} className="text-[#ff6600] mb-1.5" />
                  <span>{t('apply')}</span>
                </>
              )}
            </Link>
            <Link href="/support" prefetch={true} className="flex flex-col items-center hover:text-[#ff6600]"><MessageSquare size={22} className="text-[#ff6600] mb-1.5" /><span>{t('customerService')}</span></Link>
            <Link href="/wholesale" prefetch={true} className="flex flex-col items-center hover:text-[#ff6600]"><Globe size={22} className="text-[#ff6600] mb-1.5" /><span>{t('wholesale')}</span></Link>
            <Link href="/store-details" prefetch={true} className="flex flex-col items-center hover:text-[#ff6600]"><Store size={22} className="text-[#ff6600] mb-1.5" /><span>{t('storeDetails')}</span></Link>
            <Link href="/goods" prefetch={true} className="flex flex-col items-center hover:text-[#ff6600]"><Package size={22} className="text-[#ff6600] mb-1.5" /><span>{t('goods')}</span></Link>
            <Link href="/orders" prefetch={true} className="flex flex-col items-center hover:text-[#ff6600] relative">
              <FileText size={22} className="text-[#ff6600] mb-1.5" />
              {orderCounts.unreadNoti > 0 && (
                <span className="absolute -top-1 right-4 bg-red-500 text-white text-[9px] px-1 rounded-full">{orderCounts.unreadNoti}</span>
              )}
              <span>{t('order')}</span>
            </Link>
            <Link href="/store-news" prefetch={true} className="flex flex-col items-center hover:text-[#ff6600]"><MessageSquare size={22} className="text-[#ff6600] mb-1.5" /><span>{t('storeNews')}</span></Link>
            <Link href="/settings/password" prefetch={true} className="flex flex-col items-center hover:text-[#ff6600]"><ShieldCheck size={22} className="text-[#ff6600] mb-1.5" /><span>{t('loginPassword')}</span></Link>
            <Link href="/settings/payment-password" prefetch={true} className="flex flex-col items-center hover:text-[#ff6600]"><Wallet size={22} className="text-[#ff6600] mb-1.5" /><span>{t('paymentPassword')}</span></Link>
            <button type="button" onClick={() => alert('Downloading APP...')} className="flex flex-col items-center hover:text-[#ff6600]"><Download size={22} className="text-[#ff6600] mb-1.5" /></button>
            <button type="button" onClick={handleSignOut} className="flex flex-col items-center hover:text-red-500 text-gray-700"><LogOut size={22} className="text-red-500 mb-1.5" /><span>{t('signOut')}</span></button>
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-gray-200 flex justify-around py-2.5 text-xs text-gray-500 z-50 shadow-lg">
        <Link href="/" prefetch={true} className="flex flex-col items-center"><Home size={20} /><span className="mt-0.5">{t('home')}</span></Link>
        <Link href="/classification" prefetch={true} className="flex flex-col items-center"><Grid size={20} /><span className="mt-0.5">{t('classification')}</span></Link>
        <Link href="/cart" prefetch={true} className="flex flex-col items-center"><ShoppingCart size={20} /><span className="mt-0.5">{t('cart')}</span></Link>
        <Link href="/street" prefetch={true} className="flex flex-col items-center"><Compass size={20} /><span className="mt-0.5">{t('street')}</span></Link>
        <Link href="/mine" prefetch={true} className="flex flex-col items-center text-[#ff6600] font-semibold"><User size={20} /><span className="mt-0.5">{t('mine')}</span></Link>
      </div>
    </div>
  )
}