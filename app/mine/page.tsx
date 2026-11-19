'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { 
  Wallet, Package, MapPin, Star, MessageSquare, Globe, 
  ChevronRight, LogOut, Download, ShieldCheck, 
  Truck, RotateCcw, FileText, Store, Compass, ShoppingCart, Home, User, Grid,
  FileCheck2, BadgeCheck
} from 'lucide-react'

export default function MinePage() {
  const router = useRouter()
  const [userId, setUserId] = useState('')
  const [balance, setBalance] = useState('0.00')
  const [loading, setLoading] = useState(true)
  const [isMerchantVerified, setIsMerchantVerified] = useState(false)
  const [orderCounts, setOrderCounts] = useState({
    shipment: 0,
    refund: 0,
    total: 0,
  })

  useEffect(() => {
    let isMounted = true
    let statsChannel: ReturnType<typeof supabase.channel> | null = null
    let merchantChannel: ReturnType<typeof supabase.channel> | null = null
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

      const kicked = await checkAndKickIfRemoved(currentUid)
      if (kicked) return

      if (!isMounted) return
      setUserId(session.user.id.slice(0, 8).toUpperCase())

      await checkMerchantVerification(currentUid)
      
      const { data: walletData, error } = await supabase
        .from('wallets')
        .select('balance')
        .eq('user_id', session.user.id)
        .single()

      if (walletData && !error && isMounted) {
        setBalance(walletData.balance.toString())
      } 

      const { data: ordersData, error: ordersError } = await supabase
        .from('orders')
        .select('status')
        .eq('user_id', session.user.id)

      if (ordersData && !ordersError && isMounted) {
        setOrderCounts({
          shipment: ordersData.filter((o) => o.status?.toLowerCase() === 'shipment').length,
          refund: ordersData.filter((o) => o.status?.toLowerCase() === 'refund').length,
          total: ordersData.length,
        })
      }

      if (isMounted) setLoading(false)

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
    }

    const handleVisibilityOrFocus = async () => {
      if (document.visibilityState === 'visible' && currentUid) {
        const kicked = await checkAndKickIfRemoved(currentUid)
        if (!kicked) {
          await checkMerchantVerification(currentUid)
        }
      }
    }

    getUserData()
    document.addEventListener('visibilitychange', handleVisibilityOrFocus)
    window.addEventListener('focus', handleVisibilityOrFocus)

    return () => {
      isMounted = false
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus)
      window.removeEventListener('focus', handleVisibilityOrFocus)
      if (statsChannel) {
        supabase.removeChannel(statsChannel)
      }
      if (merchantChannel) {
        supabase.removeChannel(merchantChannel)
      }
    }
  }, [router])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.replace('/login')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center max-w-md mx-auto">
        <div className="text-emerald-600 font-semibold text-sm">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100 pb-20 max-w-md mx-auto relative font-sans shadow-xl">
      <div className="bg-emerald-600 text-white px-5 pt-6 pb-8 rounded-b-[2.5rem] relative shadow-md">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-3">
            <div className="w-14 h-14 bg-white rounded-full flex items-center justify-center shadow-inner border-2 border-emerald-400 overflow-hidden">
              <span className="text-2xl">🛒</span>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-base tracking-wide">ID: {userId}</span>
                <span className="text-xs bg-emerald-700 p-0.5 rounded cursor-pointer">✏️</span>
              </div>
              <div className="inline-flex items-center bg-amber-400 text-amber-950 text-[11px] font-semibold px-2 py-0.5 rounded-full mt-1 shadow-sm">
                👑 Ordinary member
              </div>
              <div className="flex items-center space-x-1 text-amber-300 text-xs mt-1">
                <span>0.0</span>
                <div className="flex">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={12} fill="currentColor" className="text-amber-300" />
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="text-white cursor-pointer">
            <MessageSquare size={22} />
          </div>
        </div>

        <div className="grid grid-cols-4 text-center text-xs pt-2">
          <div>
            <div className="font-bold text-sm">0</div>
            <div className="text-emerald-100 text-[11px]">Collection</div>
          </div>
          <div>
            <div className="font-bold text-sm">0</div>
            <div className="text-emerald-100 text-[11px]">Coupon</div>
          </div>
          <div>
            <div className="font-bold text-sm">0</div>
            <div className="text-emerald-100 text-[11px]">Shop Collection</div>
          </div>
          <div>
            <div className="font-bold text-sm">0</div>
            <div className="text-emerald-100 text-[11px]">Browse</div>
          </div>
        </div>
      </div>

      <div className="px-4 -mt-4 space-y-4">
        <div className="bg-white rounded-xl p-4 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <span className="font-bold text-gray-800 text-sm">My Order</span>
            <Link href="/orders" className="text-xs text-gray-400 flex items-center hover:text-gray-600">
              Order <ChevronRight size={14} />
            </Link>
          </div>
          <div className="grid grid-cols-5 text-center text-xs text-gray-600">
            <Link href="/orders?tab=payment" className="flex flex-col items-center cursor-pointer">
              <div className="text-emerald-600 mb-1 relative"><Wallet size={22} /></div>
              <span>Payment</span>
            </Link>
            <Link href="/orders?tab=shipment" className="flex flex-col items-center cursor-pointer relative">
              <div className="text-emerald-600 mb-1"><Truck size={22} /></div>
              {orderCounts.shipment > 0 && (
                <span className="absolute -top-1 right-3 bg-red-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                  {orderCounts.shipment}
                </span>
              )}
              <span>Shipment</span>
            </Link>
            <Link href="/orders?tab=delivery" className="flex flex-col items-center cursor-pointer">
              <div className="text-emerald-600 mb-1"><Package size={22} /></div>
              <span>Delivery</span>
            </Link>
            <Link href="/orders?tab=review" className="flex flex-col items-center cursor-pointer">
              <div className="text-emerald-600 mb-1"><FileText size={22} /></div>
              <span>Review</span>
            </Link>
            <Link href="/orders?tab=refund" className="flex flex-col items-center cursor-pointer relative">
              <div className="text-emerald-600 mb-1"><RotateCcw size={22} /></div>
              {orderCounts.refund > 0 && (
                <span className="absolute -top-1 right-3 bg-red-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                  {orderCounts.refund}
                </span>
              )}
              <span>Refund</span>
            </Link>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-sm">
          <div className="flex justify-between items-center mb-3">
            <span className="font-bold text-gray-800 text-sm">My Wallet</span>
            <Link href="/wallet" className="text-xs text-gray-400 flex items-center hover:text-gray-600">
              Wallet <ChevronRight size={14} />
            </Link>
          </div>
          <div className="text-center py-2">
            <div className="text-2xl font-bold text-gray-900">${balance}</div>
            <div className="text-xs text-gray-400 mt-1">balance</div>
          </div>
        </div>

        <div className="relative rounded-xl overflow-hidden shadow-sm bg-gray-900 text-white h-24 flex items-center px-5">
          <div className="absolute inset-0 opacity-40 bg-cover bg-center" style={{ backgroundImage: `url('https://images.unsplash.com/photo-1512436991641-6745cdb1723f?q=80&w=600&auto=format&fit=crop')` }}></div>
          <div className="relative z-10">
            <h3 className="font-bold text-base">Discover Great Finds</h3>
            <p className="text-[11px] text-gray-200 mt-0.5">Shop quality essentials. Bring more joy to everyday life.</p>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <span className="font-bold text-gray-800 text-sm">Essential tools</span>
            <span className="text-xs text-gray-400 flex items-center cursor-pointer">More <ChevronRight size={14} /></span>
          </div>
          <div className="grid grid-cols-4 gap-y-5 text-center text-xs text-gray-700">
            <Link href="/address" className="flex flex-col items-center hover:text-emerald-600"><MapPin size={22} className="text-emerald-600 mb-1.5" /><span>Address</span></Link>
            <Link href="/apply-merchant" className="flex flex-col items-center hover:text-emerald-600">
              {isMerchantVerified ? (
                <>
                  <BadgeCheck size={22} className="text-emerald-600 mb-1.5" />
                  <span className="text-emerald-700 font-semibold">Verified</span>
                </>
              ) : (
                <>
                  <FileCheck2 size={22} className="text-emerald-600 mb-1.5" />
                  <span>Apply</span>
                </>
              )}
            </Link>
            <Link href="/support" className="flex flex-col items-center hover:text-emerald-600"><MessageSquare size={22} className="text-emerald-600 mb-1.5" /><span>Customer Service</span></Link>
            <Link href="/wholesale" className="flex flex-col items-center hover:text-emerald-600"><Globe size={22} className="text-emerald-600 mb-1.5" /><span>Wholesale</span></Link>
            <Link href="/store-details" className="flex flex-col items-center hover:text-emerald-600"><Store size={22} className="text-emerald-600 mb-1.5" /><span>Store details</span></Link>
            <Link href="/goods" className="flex flex-col items-center hover:text-emerald-600"><Package size={22} className="text-emerald-600 mb-1.5" /><span>Goods</span></Link>
            <Link href="/orders" className="flex flex-col items-center hover:text-emerald-600 relative">
              <FileText size={22} className="text-emerald-600 mb-1.5" />
              {orderCounts.total > 0 && (
                <span className="absolute -top-1 right-4 bg-red-500 text-white text-[9px] px-1 rounded-full">{orderCounts.total}</span>
              )}
              <span>Order</span>
            </Link>
            <Link href="/store-news" className="flex flex-col items-center hover:text-emerald-600"><MessageSquare size={22} className="text-emerald-600 mb-1.5" /><span>Store news</span></Link>
            <Link href="/settings/password" className="flex flex-col items-center hover:text-emerald-600"><ShieldCheck size={22} className="text-emerald-600 mb-1.5" /><span>Login password</span></Link>
            <Link href="/settings/payment-password" className="flex flex-col items-center hover:text-emerald-600"><Wallet size={22} className="text-emerald-600 mb-1.5" /><span>Payment password</span></Link>
            <button type="button" onClick={() => alert('Downloading APP...')} className="flex flex-col items-center hover:text-emerald-600"><Download size={22} className="text-emerald-600 mb-1.5" /></button>
            <button type="button" onClick={handleSignOut} className="flex flex-col items-center hover:text-red-500 text-gray-700"><LogOut size={22} className="text-red-500 mb-1.5" /><span>Sign out</span></button>
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-gray-200 flex justify-around py-2.5 text-xs text-gray-500 z-50 shadow-lg">
        <Link href="/" className="flex flex-col items-center"><Home size={20} /><span className="mt-0.5">Home</span></Link>
        <Link href="/classification" className="flex flex-col items-center"><Grid size={20} /><span className="mt-0.5">Classification</span></Link>
        <Link href="/cart" className="flex flex-col items-center"><ShoppingCart size={20} /><span className="mt-0.5">Cart</span></Link>
        <Link href="/street" className="flex flex-col items-center"><Compass size={20} /><span className="mt-0.5">Street</span></Link>
        <Link href="/mine" className="flex flex-col items-center text-emerald-600 font-semibold"><User size={20} /><span className="mt-0.5">Mine</span></Link>
      </div>
    </div>
  )
}