'use client'
import { useState, useEffect, useRef } from 'react'
import { createClient } from '@supabase/supabase-js'
import {
  Users, Wallet, ShoppingBag, ArrowDownCircle, ArrowUpCircle,
  MessageSquare, CheckCircle, XCircle, Search, RefreshCw,
  ShieldCheck, DollarSign, LogOut, Edit3, Lock, UserCheck, Send, Settings, Image as ImageIcon, Loader2, Store, Trash2
} from 'lucide-react'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
const supabase = createClient(supabaseUrl, supabaseKey)

const ADMIN_CREDENTIALS = {
  username: 'zhangwei',
  password: 'Aa188188',
}

const REMOVED_SHOPS_STORAGE_KEY = 'admin_removed_shop_user_ids_v1'

export default function MasterAdminControlPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [usernameInput, setUsernameInput] = useState('')
  const [passwordInput, setPasswordInput] = useState('')
  const [loginError, setLoginError] = useState('')

  const [activeTab, setActiveTab] = useState('overview')
  const [loading, setLoading] = useState(false)

  const [wallets, setWallets] = useState<any[]>([])
  const [profiles, setProfiles] = useState<any[]>([])
  const [userProducts, setUserProducts] = useState<any[]>([])
  const [sellerProducts, setSellerProducts] = useState<any[]>([])
  const [storeStats, setStoreStats] = useState<any[]>([])
  const [deposits, setDeposits] = useState<any[]>([])
  const [withdrawals, setWithdrawals] = useState<any[]>([])
  const [orders, setOrders] = useState<any[]>([])
  const [messages, setMessages] = useState<any[]>([])
  const [shops, setShops] = useState<any[]>([])
  const [removedUserIds, setRemovedUserIds] = useState<string[]>([])

  const [shopSearch, setShopSearch] = useState('')
  const [removingShopKey, setRemovingShopKey] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const [editingWallet, setEditingWallet] = useState<any>(null)
  const [newBalance, setNewBalance] = useState('')
  const [addAmount, setAddAmount] = useState('')

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null)
  const [replyText, setReplyText] = useState('')
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const chatBottomRef = useRef<HTMLDivElement | null>(null)

  const [depositAddress, setDepositAddress] = useState('TRC20: Txxxxxxxxxxxxxxxxxxxxxxxxxxxxx')
  const [minDeposit, setMinDeposit] = useState('10')

  useEffect(() => {
    try {
      const savedRemoved = localStorage.getItem(REMOVED_SHOPS_STORAGE_KEY)
      if (savedRemoved) {
        const parsed = JSON.parse(savedRemoved)
        if (Array.isArray(parsed)) {
          setRemovedUserIds(parsed.map((id) => String(id).trim().toLowerCase()))
        }
      }
    } catch (e) {
      console.error('Error reading removed shops storage:', e)
    }

    const savedAuth = sessionStorage.getItem('admin_logged_in')
    if (savedAuth === 'true') {
      setIsAuthenticated(true)
      fetchAllData()
    }
  }, [])

  useEffect(() => {
    if (!isAuthenticated) return

    const realtimeTables = [
      'support_messages',
      'transactions',
      'withdrawals',
      'wallets',
      'store_stats',
      'profiles',
      'user_products',
      'seller_products',
      'orders',
    ]

    const channel = supabase.channel('admin-realtime-auto-sync')

    realtimeTables.forEach((tbl) => {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: tbl },
        () => {
          fetchAllData()
        }
      )
    })

    channel.subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [isAuthenticated])

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, selectedUserId])

  const isRemovedUser = (uid: any, excludedList: string[] = removedUserIds) => {
    if (!uid) return false
    return excludedList.includes(String(uid).trim().toLowerCase())
  }

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault()
    if (
      usernameInput.trim() === ADMIN_CREDENTIALS.username &&
      passwordInput === ADMIN_CREDENTIALS.password
    ) {
      sessionStorage.setItem('admin_logged_in', 'true')
      setIsAuthenticated(true)
      setLoginError('')
      fetchAllData()
    } else {
      setLoginError('အသုံးပြုသူအမည် သို့မဟုတ် စကားဝှက် မှားယွင်းနေပါသည်။')
    }
  }

  const handleAdminLogout = () => {
    sessionStorage.removeItem('admin_logged_in')
    setIsAuthenticated(false)
    setUsernameInput('')
    setPasswordInput('')
  }

  const buildShopsFromSources = (
    pData: any[],
    sData: any[],
    upData: any[],
    spData: any[],
    wData: any[],
    txData: any[],
    wdData: any[],
    oData: any[],
    mData: any[],
    excludedIds: string[]
  ) => {
    const shopMap = new Map<string, any>()

    const upsertShopRecord = (
      uid: any,
      shopName: any,
      sourceTable: string,
      rowId?: any,
      createdAt?: any,
      extraNote?: string
    ) => {
      if (!uid) return
      const cleanUid = String(uid).trim()
      if (!cleanUid) return
      const key = cleanUid.toLowerCase()
      if (excludedIds.includes(key)) return

      const derivedName =
        shopName && String(shopName).trim() !== ''
          ? String(shopName).trim()
          : `Shop (${cleanUid.slice(0, 8)})`

      if (!shopMap.has(key)) {
        shopMap.set(key, {
          key,
          id: rowId || null,
          user_id: cleanUid,
          shop_name: derivedName,
          source_table: sourceTable,
          created_at: createdAt || null,
          note: extraNote || '',
        })
      } else {
        const existing = shopMap.get(key)
        if (shopName && String(shopName).trim() !== '') {
          existing.shop_name = String(shopName).trim()
        }
        if (rowId && !existing.id) {
          existing.id = rowId
        }
        if (sourceTable === 'store_stats') {
          existing.source_table = 'store_stats'
        }
        if (extraNote) {
          existing.note = existing.note ? `${existing.note} • ${extraNote}` : extraNote
        }
      }
    }

    pData.forEach((p: any) => {
      const uid = p.user_id || p.id
      const sName = p.shop_name || p.store_name || p.business_name || p.full_name || p.email
      upsertShopRecord(uid, sName, 'profiles', p.id, p.created_at, 'profile')
    })

    sData.forEach((s: any) => {
      const uid = s.user_id || s.owner_id || s.id
      const sName = s.shop_name || s.store_name || s.name
      upsertShopRecord(uid, sName, 'store_stats', s.id, s.created_at, 'store_stats')
    })

    upData.forEach((row: any) => {
      const uid = row.user_id || row.owner_id
      const sName = row.shop_name || row.store_name
      upsertShopRecord(uid, sName, 'user_products', row.id, row.created_at, 'products')
    })

    spData.forEach((row: any) => {
      const uid = row.user_id || row.owner_id || row.seller_id
      const sName = row.shop_name || row.store_name
      upsertShopRecord(uid, sName, 'seller_products', row.id, row.created_at, 'seller')
    })

    wData.forEach((w: any) => upsertShopRecord(w.user_id, w.shop_name || w.store_name, 'wallets', w.id, w.created_at))
    txData.forEach((d: any) => upsertShopRecord(d.user_id, d.shop_name, 'transactions', d.id, d.created_at))
    wdData.forEach((wd: any) => upsertShopRecord(wd.user_id, wd.shop_name, 'withdrawals', wd.id, wd.created_at))
    oData.forEach((o: any) => upsertShopRecord(o.user_id, o.shop_name, 'orders', o.id, o.created_at))
    mData.forEach((m: any) => upsertShopRecord(m.user_id, m.shop_name, 'support_messages', m.id, m.created_at))

    return Array.from(shopMap.values())
  }

  const fetchAllData = async (overrideRemovedIds?: string[]) => {
    const activeRemoved = overrideRemovedIds ?? removedUserIds
    setLoading(true)
    try {
      const [
        { data: wData },
        { data: txData },
        { data: wdData },
        { data: oData },
        { data: mData },
        { data: pData },
        { data: sData },
        { data: upData },
        { data: spData },
      ] = await Promise.all([
        supabase.from('wallets').select('*'),
        supabase.from('transactions').select('*').order('created_at', { ascending: false }),
        supabase.from('withdrawals').select('*').order('created_at', { ascending: false }),
        supabase.from('orders').select('*').order('created_at', { ascending: false }),
        supabase.from('support_messages').select('*').order('created_at', { ascending: true }),
        supabase.from('profiles').select('*'),
        supabase.from('store_stats').select('*'),
        supabase.from('user_products').select('*'),
        supabase.from('seller_products').select('*'),
      ])

      const safeWallets = wData || []
      const safeTx = txData || []
      const safeWd = wdData || []
      const safeOrders = oData || []
      const safeMsgs = mData || []
      const safeProfiles = pData || []
      const safeStoreStats = sData || []
      const safeUserProducts = upData || []
      const safeSellerProducts = spData || []

      setWallets(safeWallets)
      setDeposits(safeTx as any)
      setWithdrawals(safeWd as any)
      setOrders(safeOrders as any)
      setMessages(safeMsgs as any)
      setProfiles(safeProfiles)
      setStoreStats(safeStoreStats)
      setUserProducts(safeUserProducts)
      setSellerProducts(safeSellerProducts)

      if (!selectedUserId && safeMsgs.length > 0) {
        const userMsgs = safeMsgs.filter((m: any) => m.sender === 'user')
        if (userMsgs.length > 0) {
          setSelectedUserId(userMsgs[userMsgs.length - 1].user_id)
        } else {
          setSelectedUserId(safeMsgs[0].user_id)
        }
      }

      setShops(
        buildShopsFromSources(
          safeProfiles,
          safeStoreStats,
          safeUserProducts,
          safeSellerProducts,
          safeWallets,
          safeTx,
          safeWd,
          safeOrders,
          safeMsgs,
          activeRemoved
        )
      )
    } catch (err) {
      console.error('Error fetching data:', err)
    } finally {
      setLoading(false)
    }
  }

  // ဆိုင်ဖယ်ရှားခြင်း:
  // ၁။ သက်ဆိုင်ရာ User ၏ store_stats / user_products / seller_products / profiles ဆိုင်အချက်အလက်ကို ရှင်းလင်းခြင်း
  // ၂။ Remove ဆိုင်စာရင်းရော User စာရင်းထဲမှပါ ပြန်ပေါ်မလာအောင် ဖယ်ရှားခြင်း
  const handleRemoveShop = async (shop: any) => {
    const uid = shop.user_id
    const shopLabel = shop.shop_name || `Shop (${String(uid).slice(0, 8)})`
    const confirmed = window.confirm(
      `"${shopLabel}" ဆိုင်ကို ဖယ်ရှားမှာ သေချာပါသလား?\nဖယ်ရှားပြီးပါက Remove စာရင်းနှင့် User စာရင်းနှစ်ခုလုံးမှ ပျောက်သွားမည်ဖြစ်ပြီး သက်ဆိုင်ရာ User ဘက်တွင်လည်း ဆိုင်ရှိတော့မည် မဟုတ်ပါ။`
    )
    if (!confirmed) return

    const rowKey = String(shop.key || shop.id || uid)
    setRemovingShopKey(rowKey)

    try {
      if (uid) {
        await supabase.from('user_products').delete().eq('user_id', uid)
        await supabase.from('seller_products').delete().eq('user_id', uid)
        await supabase.from('store_stats').delete().eq('user_id', uid)
        await supabase
          .from('profiles')
          .update({ shop_name: null, store_name: null })
          .eq('id', uid)
      }

      if (shop.id && shop.source_table === 'store_stats') {
        await supabase.from('store_stats').delete().eq('id', shop.id)
      }

      const cleanUid = String(uid || '').trim().toLowerCase()
      const updatedRemoved = cleanUid && !removedUserIds.includes(cleanUid)
        ? [...removedUserIds, cleanUid]
        : removedUserIds

      setRemovedUserIds(updatedRemoved)
      try {
        localStorage.setItem(REMOVED_SHOPS_STORAGE_KEY, JSON.stringify(updatedRemoved))
      } catch (e) {
        console.error('Error saving removed shops storage:', e)
      }

      setShops((prev: any[]) =>
        prev.filter((item: any) => {
          const itemUid = String(item.user_id || '').trim().toLowerCase()
          return !updatedRemoved.includes(itemUid)
        })
      )

      alert(`"${shopLabel}" ဆိုင်ကို ဖယ်ရှားပြီးပါပြီ။`)
      await fetchAllData(updatedRemoved)
    } catch (err: any) {
      alert('ဆိုင်ဖယ်ရှားရာတွင် အမှားရှိနေပါသည်: ' + (err.message || 'Unknown error'))
    } finally {
      setRemovingShopKey(null)
    }
  }

  const handleSelectChatUser = async (uid: string) => {
    setSelectedUserId(uid)
    await supabase
      .from('support_messages')
      .update({ is_read: true })
      .eq('user_id', uid)
      .eq('sender', 'user')
      .eq('is_read', false)

    setMessages((prev: any[]) =>
      prev.map((m: any) => (m.user_id === uid && m.sender === 'user' ? { ...m, is_read: true } : m))
    )
  }

  const findExistingWallet = (uid: string) => {
    const cleanUid = String(uid || '').trim().toLowerCase()
    return wallets.find((w: any) => String(w.user_id || '').trim().toLowerCase() === cleanUid)
  }

  const handleSaveBalance = async () => {
    if (!editingWallet) return
    const currentBal = Number(editingWallet.balance || 0)
    const hasAddAmount = addAmount.trim() !== ''
    const finalBalance = hasAddAmount
      ? currentBal + Number(addAmount)
      : Number(newBalance)

    if (isNaN(finalBalance)) {
      alert('မှန်ကန်သော ဂဏန်းထည့်သွင်းပါ။')
      return
    }

    const existing = findExistingWallet(editingWallet.user_id)
    const targetUserId = existing ? existing.user_id : String(editingWallet.user_id).trim()

    let opError: any = null

    if (existing) {
      const updateQuery = existing.id
        ? supabase.from('wallets').update({ balance: finalBalance }).eq('id', existing.id).select()
        : supabase.from('wallets').update({ balance: finalBalance }).eq('user_id', targetUserId).select()

      const { data: updatedData, error: updErr } = await updateQuery
      if (updErr) {
        opError = updErr
      } else if (!updatedData || updatedData.length === 0) {
        opError = {
          message: 'wallets table RLS policy ကြောင့် သိမ်းဆည်းခွင့် မရသေးပါ။ Supabase SQL Editor တွင် policy ဖွင့်ပေးပါ။',
        }
      }
    } else {
      const { data: insertedData, error: insErr } = await supabase
        .from('wallets')
        .insert([{ user_id: targetUserId, balance: finalBalance }])
        .select()

      if (insErr) {
        opError = insErr
      } else if (!insertedData || insertedData.length === 0) {
        opError = {
          message: 'wallets table RLS policy ကြောင့် အသစ်ထည့်သွင်းခွင့် မရသေးပါ။ Supabase SQL Editor တွင် policy ဖွင့်ပေးပါ။',
        }
      }
    }

    if (!opError) {
      alert(`User Balance ကို $${finalBalance.toFixed(2)} သို့ ပြင်ဆင်ပြီးပါပြီ။`)
      setEditingWallet(null)
      setNewBalance('')
      setAddAmount('')
      await fetchAllData()
    } else {
      alert('Error saving balance: ' + opError.message)
    }
  }

  const handleDepositAction = async (dep: any, status: 'approved' | 'rejected') => {
    const { error } = await supabase.from('transactions').update({ status }).eq('id', dep.id)
    if (error) {
      alert('Error updating transaction: ' + error.message)
      return
    }

    if (status === 'approved') {
      const depositAmount = Number(dep.amount || dep.total_amount || 0)
      const existing = findExistingWallet(dep.user_id)
      const targetUserId = existing ? existing.user_id : String(dep.user_id).trim()

      const { data: latestWalletRows, error: fetchErr } = await supabase
        .from('wallets')
        .select('id, user_id, balance')
        .eq('user_id', targetUserId)

      if (fetchErr) {
        alert('Error checking wallet: ' + fetchErr.message)
        return
      }

      if (latestWalletRows && latestWalletRows.length > 0) {
        const currentBal = Number(latestWalletRows[0].balance || 0)
        const updatedBal = currentBal + depositAmount

        const updateQuery = latestWalletRows[0].id
          ? supabase.from('wallets').update({ balance: updatedBal }).eq('id', latestWalletRows[0].id)
          : supabase.from('wallets').update({ balance: updatedBal }).eq('user_id', targetUserId)

        const { error: updErr } = await updateQuery
        if (updErr) {
          alert('Error updating wallet balance: ' + updErr.message)
          return
        }
      } else {
        const { error: insErr } = await supabase
          .from('wallets')
          .insert([{ user_id: targetUserId, balance: depositAmount }])

        if (insErr) {
          alert('Error creating wallet: ' + insErr.message)
          return
        }
      }
    }

    alert(`Deposit ကို ${status.toUpperCase()} လုပ်ပြီးပါပြီ။`)
    await fetchAllData()
  }

  const handleWithdrawalAction = async (wd: any, status: 'approved' | 'rejected') => {
    const { error } = await supabase.from('withdrawals').update({ status }).eq('id', wd.id)
    if (error) {
      alert('Error updating withdrawal: ' + error.message)
      return
    }

    const existing = findExistingWallet(wd.user_id)
    const targetUserId = existing ? existing.user_id : String(wd.user_id).trim()

    const { data: latestWalletRows } = await supabase
      .from('wallets')
      .select('id, user_id, balance')
      .eq('user_id', targetUserId)

    if (latestWalletRows && latestWalletRows.length > 0) {
      const currentBal = Number(latestWalletRows[0].balance || 0)
      const wdAmount = Number(wd.amount || 0)

      const nextBal = status === 'approved'
        ? Math.max(0, currentBal - wdAmount)
        : status === 'rejected'
        ? currentBal + wdAmount
        : currentBal

      const updateQuery = latestWalletRows[0].id
        ? supabase.from('wallets').update({ balance: nextBal }).eq('id', latestWalletRows[0].id)
        : supabase.from('wallets').update({ balance: nextBal }).eq('user_id', targetUserId)

      await updateQuery
    }

    alert(`Withdrawal ကို ${status.toUpperCase()} လုပ်ပြီးပါပြီ။`)
    await fetchAllData()
  }

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!replyText.trim() || !selectedUserId) return

    const text = replyText.trim()
    setReplyText('')

    const targetMsg = messages.find((m: any) => m.user_id === selectedUserId)

    const { data, error }: any = await supabase
      .from('support_messages')
      .insert([
        {
          user_id: selectedUserId,
          user_email: targetMsg?.user_email || 'customer@wholesale.com',
          sender: 'admin',
          message: text,
          is_read: false,
        },
      ])
      .select()
      .single()

    if (!error && data) {
      setMessages((prev: any[]) => {
        if (prev.some((m: any) => m.id === data.id)) return prev
        return [...prev, data]
      })
    }
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !selectedUserId) return

    setIsUploadingImage(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `admin_${Date.now()}.${fileExt}`
      const filePath = `chat/${fileName}`

      let bucketName = 'chat-images'
      let { error: uploadError } = await supabase.storage
        .from(bucketName)
        .upload(filePath, file)

      if (uploadError) {
        bucketName = 'products'
        const retry = await supabase.storage
          .from(bucketName)
          .upload(filePath, file)
        if (retry.error) throw retry.error
      }

      const { data: publicUrlData } = supabase.storage
        .from(bucketName)
        .getPublicUrl(filePath)

      const imageUrl = publicUrlData.publicUrl
      const targetMsg = messages.find((m: any) => m.user_id === selectedUserId)

      const { data, error }: any = await supabase
        .from('support_messages')
        .insert([
          {
            user_id: selectedUserId,
            user_email: targetMsg?.user_email || 'customer@wholesale.com',
            sender: 'admin',
            message: '[Image]',
            image_url: imageUrl,
            is_read: false,
          },
        ])
        .select()
        .single()

      if (error) throw error

      if (data) {
        setMessages((prev: any[]) => {
          if (prev.some((m: any) => m.id === data.id)) return prev
          return [...prev, data]
        })
      }
    } catch (err: any) {
      alert('ပုံပို့ရာတွင် အခက်အခဲရှိနေပါသည်: ' + (err.message || 'Storage bucket စစ်ဆေးပါ'))
    } finally {
      setIsUploadingImage(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleOrderStatusChange = async (orderId: string, newStatus: string) => {
    const { error } = await supabase.from('orders').update({ status: newStatus }).eq('id', orderId)
    if (!error) fetchAllData()
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4 font-sans">
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 max-w-md w-full shadow-2xl">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex items-center justify-center text-emerald-400 mb-3">
              <ShieldCheck size={30} />
            </div>
            <h1 className="text-xl font-bold text-white tracking-wide">Admin Control Login</h1>
            <p className="text-xs text-gray-400 mt-1">စီမံခန့်ခွဲမှုစနစ်သို့ ဝင်ရောက်ရန် အသုံးပြုသူအမည်နှင့် စကားဝှက်ထည့်ပါ</p>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1.5">Admin Username</label>
              <div className="relative">
                <UserCheck size={16} className="absolute left-3.5 top-3 text-gray-500" />
                <input
                  type="text"
                  required
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="Username"
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-800 border border-gray-700 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1.5">Admin Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-3 text-gray-500" />
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-800 border border-gray-700 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {loginError && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs p-3 rounded-xl">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl text-sm transition shadow-lg shadow-emerald-600/20"
            >
              Log In to Control Panel
            </button>
          </form>
        </div>
      </div>
    )
  }

  // ဖယ်ရှားထားသော user_id များကို User စာရင်းထဲမှလည်း ဖယ်ရှားခြင်း
  const userMap = new Map<string, { user_id: string; balance: number }>()

  const registerUser = (uid: any, bal: number) => {
    if (!uid) return
    const rawId = String(uid).trim()
    const key = rawId.toLowerCase()
    if (isRemovedUser(key)) return

    const numBal = Number(bal ?? 0)
    if (!userMap.has(key)) {
      userMap.set(key, { user_id: rawId, balance: numBal })
    } else if (numBal > 0) {
      userMap.set(key, { user_id: userMap.get(key)!.user_id, balance: numBal })
    }
  }

  wallets.forEach((w: any) => {
    registerUser(w.user_id, Number(w.balance ?? w.total_balance ?? w.available_balance ?? 0))
  })
  profiles.forEach((p: any) => registerUser(p.user_id || p.id, 0))
  storeStats.forEach((s: any) => registerUser(s.user_id || s.owner_id, 0))
  userProducts.forEach((up: any) => registerUser(up.user_id || up.owner_id, 0))
  sellerProducts.forEach((sp: any) => registerUser(sp.user_id || sp.owner_id || sp.seller_id, 0))
  deposits.forEach((d: any) => registerUser(d.user_id, 0))
  withdrawals.forEach((wd: any) => registerUser(wd.user_id, 0))
  orders.forEach((o: any) => registerUser(o.user_id, 0))
  messages.forEach((m: any) => registerUser(m.user_id, 0))

  const userBalancesList = Array.from(userMap.values())
  const totalUsersCount = userBalancesList.length
  const totalBalance = userBalancesList.reduce((sum, item) => sum + Number(item.balance || 0), 0)

  const pendingDeposits = deposits.filter((d: any) => (d.status || 'pending') === 'pending')
  const pendingWithdrawals = withdrawals.filter((w: any) => (w.status || 'pending') === 'pending')
  const unreadMessagesCount = messages.filter((m: any) => m.sender === 'user' && !m.is_read).length
  const chatUserIds = Array.from(new Set(messages.map((m: any) => m.user_id).filter(Boolean)))

  const filteredUserBalances = userBalancesList.filter((item) =>
    String(item.user_id || '').toLowerCase().includes(searchQuery.trim().toLowerCase())
  )

  const activeShopsList = shops.filter((s: any) => !isRemovedUser(s.user_id))
  const filteredShops = activeShopsList.filter((s: any) => {
    const q = shopSearch.trim().toLowerCase()
    if (!q) return true
    const nameMatch = String(s.shop_name || '').toLowerCase().includes(q)
    const userMatch = String(s.user_id || '').toLowerCase().includes(q)
    return nameMatch || userMatch
  })

  return (
    <div className="min-h-screen bg-gray-100 font-sans pb-12">
      <header className="bg-gray-900 text-white px-5 py-3.5 flex justify-between items-center sticky top-0 z-40 shadow-md">
        <div className="flex items-center space-x-2.5">
          <span className="bg-emerald-500 text-gray-950 font-extrabold px-2 py-0.5 rounded text-xs">MASTER ADMIN</span>
          <h1 className="font-bold text-sm md:text-base">Global Product Wholesale</h1>
        </div>
        <div className="flex items-center space-x-2">
          <button onClick={() => fetchAllData()} className="bg-gray-800 hover:bg-gray-700 p-2 rounded-lg text-gray-300 flex items-center space-x-1 text-xs">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button onClick={handleAdminLogout} className="bg-red-600 hover:bg-red-700 px-3 py-2 rounded-lg text-xs font-semibold flex items-center space-x-1">
            <LogOut size={14} />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-4 space-y-5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div onClick={() => setActiveTab('users')} className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-emerald-500 cursor-pointer hover:bg-emerald-50/40 transition">
            <div className="text-xs text-gray-500 flex justify-between"><span>စုစုပေါင်း User များ</span><Users size={16} className="text-emerald-600" /></div>
            <div className="text-2xl font-bold text-gray-900 mt-1">{totalUsersCount}</div>
          </div>
          <div
            onClick={() => setActiveTab('users')}
            title="နှိပ်၍ User အိုင်ဒီများနှင့် လက်ကျန်ငွေများကို ကြည့်ရန်"
            className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-blue-500 cursor-pointer hover:bg-blue-50/60 transition"
          >
            <div className="text-xs text-gray-500 flex justify-between"><span>User ငွေလက်ကျန်စုစုပေါင်း</span><DollarSign size={16} className="text-blue-600" /></div>
            <div className="text-2xl font-bold text-blue-700 mt-1">${totalBalance.toFixed(2)}</div>
          </div>
          <div onClick={() => setActiveTab('deposits')} className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-amber-500 cursor-pointer hover:bg-amber-50 transition">
            <div className="text-xs text-gray-500 flex justify-between"><span>ငွေသွင်း စောင့်ဆိုင်းဆဲ</span><ArrowDownCircle size={16} className="text-amber-600" /></div>
            <div className="flex items-center justify-between mt-1">
              <div className="text-2xl font-bold text-amber-600">{pendingDeposits.length}</div>
              {pendingDeposits.length > 0 && (
                <span className="bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-bounce">New!</span>
              )}
            </div>
          </div>
          <div onClick={() => setActiveTab('withdrawals')} className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-purple-500 cursor-pointer hover:bg-purple-50 transition">
            <div className="text-xs text-gray-500 flex justify-between"><span>ငွေထုတ် စောင့်ဆိုင်းဆဲ</span><ArrowUpCircle size={16} className="text-purple-600" /></div>
            <div className="flex items-center justify-between mt-1">
              <div className="text-2xl font-bold text-purple-600">{pendingWithdrawals.length}</div>
              {pendingWithdrawals.length > 0 && (
                <span className="bg-purple-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-bounce">New!</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex space-x-2 overflow-x-auto bg-white p-2 rounded-xl shadow-sm">
          {[
            { id: 'overview', label: 'အားလုံးကြည့်ရန်', icon: ShieldCheck },
            { id: 'deposits', label: `ငွေသွင်း အတည်ပြု (${pendingDeposits.length})`, icon: ArrowDownCircle, alert: pendingDeposits.length > 0 },
            { id: 'withdrawals', label: `ငွေထုတ် အတည်ပြု (${pendingWithdrawals.length})`, icon: ArrowUpCircle, alert: pendingWithdrawals.length > 0 },
            { id: 'chat', label: `ဖောက်သည်ဝန်ဆောင်မှု Chat (${unreadMessagesCount})`, icon: MessageSquare, alert: unreadMessagesCount > 0 },
            { id: 'users', label: 'Balance / Deposit ပြင်ရန်', icon: Wallet },
            { id: 'shops', label: `ဆိုင်များ ဖယ်ရှားရန် (${activeShopsList.length})`, icon: Store },
            { id: 'orders', label: 'အော်ဒါများ ထိန်းချုပ်ရန်', icon: ShoppingBag },
            { id: 'settings', label: 'Admin ဆက်တင်များ', icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  activeTab === tab.id ? 'bg-emerald-600 text-white shadow' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
                {tab.alert && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full ring-2 ring-white"></span>}
              </button>
            )
          })}
        </div>

        {/* SHOPS MANAGEMENT (REMOVE INACTIVE SHOPS) */}
        {activeTab === 'shops' && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 bg-red-50/40 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
              <div>
                <h2 className="font-bold text-gray-800 text-sm flex items-center gap-2">
                  <Store size={16} className="text-red-600" /> ဆိုင်များ စီမံခန့်ခွဲရန် / ဖယ်ရှားရန် (Remove Shops)
                </h2>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  စုစုပေါင်း {filteredShops.length} ခု • ဖယ်ရှားလိုက်ပါက Remove စာရင်းနှင့် User စာရင်းနှစ်ခုလုံးမှ ပျောက်သွားမည်ဖြစ်ပြီး User ဘက်တွင်လည်း ဆိုင်ရှိတော့မည် မဟုတ်ပါ။
                </p>
              </div>
              <div className="relative">
                <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  value={shopSearch}
                  onChange={(e) => setShopSearch(e.target.value)}
                  placeholder="ဆိုင်အမည် / User ID ရှာရန်..."
                  className="pl-8 pr-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500">
                  <tr>
                    <th className="px-5 py-3">ဆိုင်အမည် (Shop)</th>
                    <th className="px-5 py-3">အသုံးပြုသူ User ID</th>
                    <th className="px-5 py-3">မှတ်တမ်း</th>
                    <th className="px-5 py-3 text-right">လုပ်ဆောင်ချက်</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredShops.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-6 text-center text-gray-400">
                        ဆိုင်မှတ်တမ်း မရှိပါ။
                      </td>
                    </tr>
                  ) : (
                    filteredShops.map((shop: any) => {
                      const uid = shop.user_id || '-'
                      const rowKey = String(shop.key || uid)
                      const isRemoving = removingShopKey === rowKey
                      return (
                        <tr key={rowKey} className="hover:bg-gray-50">
                          <td className="px-5 py-3 font-bold text-gray-800">
                            {shop.shop_name}
                          </td>
                          <td className="px-5 py-3 font-mono text-gray-600">
                            {uid !== '-' ? `${String(uid).slice(0, 8).toUpperCase()} (${uid})` : '-'}
                          </td>
                          <td className="px-5 py-3 text-gray-500">
                            {shop.note || shop.source_table || '-'}
                          </td>
                          <td className="px-5 py-3 text-right">
                            <button
                              type="button"
                              disabled={isRemoving}
                              onClick={() => handleRemoveShop(shop)}
                              className="inline-flex items-center space-x-1 bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-50 transition"
                            >
                              {isRemoving ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                              <span>ဖယ်ရှားမည် (Remove)</span>
                            </button>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* DEPOSITS */}
        {(activeTab === 'deposits' || activeTab === 'overview') && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 bg-amber-50/50 flex justify-between items-center">
              <h2 className="font-bold text-gray-800 text-sm flex items-center gap-2">
                <ArrowDownCircle size={16} className="text-amber-600" /> ငွေသွင်းခြင်း အတည်ပြုရန် (Deposit Approvals)
              </h2>
              <span className="text-xs bg-amber-100 text-amber-800 font-bold px-2.5 py-0.5 rounded-full">Pending: {pendingDeposits.length}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500">
                  <tr>
                    <th className="px-5 py-3">User ID</th>
                    <th className="px-5 py-3">ပမာဏ (Amount)</th>
                    <th className="px-5 py-3">အမျိုးအစား / Coin</th>
                    <th className="px-5 py-3">အချိန်</th>
                    <th className="px-5 py-3">အခြေအနေ</th>
                    <th className="px-5 py-3 text-right">လုပ်ဆောင်ချက်</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {deposits.length === 0 ? (
                    <tr><td colSpan={6} className="px-5 py-6 text-center text-gray-400">ငွေသွင်းမှတ်တမ်း မရှိသေးပါ။</td></tr>
                  ) : (
                    deposits.map((dep: any) => (
                      <tr key={dep.id} className="hover:bg-gray-50">
                        <td className="px-5 py-3 font-bold">{dep.user_id?.slice(0, 8).toUpperCase()}</td>
                        <td className="px-5 py-3 font-bold text-emerald-600 text-sm">${Number(dep.amount || dep.total_amount || 0).toFixed(2)}</td>
                        <td className="px-5 py-3 text-gray-600">{dep.coin || 'USDT'} ({dep.network || 'TRC20'})</td>
                        <td className="px-5 py-3 text-gray-500">{new Date(dep.created_at).toLocaleString()}</td>
                        <td className="px-5 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${dep.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : dep.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                            {(dep.status || 'pending').toUpperCase()}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right space-x-2">
                          {(!dep.status || dep.status === 'pending') && (
                            <>
                              <button onClick={() => handleDepositAction(dep, 'approved')} className="inline-flex items-center space-x-1 bg-emerald-600 text-white px-3 py-1.5 rounded-lg hover:bg-emerald-700 font-medium shadow-sm"><CheckCircle size={13} /><span>အတည်ပြုမည်</span></button>
                              <button onClick={() => handleDepositAction(dep, 'rejected')} className="inline-flex items-center space-x-1 bg-red-600 text-white px-3 py-1.5 rounded-lg hover:bg-red-700 font-medium shadow-sm"><XCircle size={13} /><span>ပယ်ဖျက်မည်</span></button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* WITHDRAWALS */}
        {(activeTab === 'withdrawals' || activeTab === 'overview') && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 bg-purple-50/50 flex justify-between items-center">
              <h2 className="font-bold text-gray-800 text-sm flex items-center gap-2">
                <ArrowUpCircle size={16} className="text-purple-600" /> ငွေထုတ်ခြင်း အတည်ပြုရန် (Withdrawal Approvals)
              </h2>
              <span className="text-xs bg-purple-100 text-purple-800 font-bold px-2.5 py-0.5 rounded-full">Pending: {pendingWithdrawals.length}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500">
                  <tr>
                    <th className="px-5 py-3">User ID</th>
                    <th className="px-5 py-3">ထုတ်ယူမည့်ပမာဏ</th>
                    <th className="px-5 py-3">Wallet လိပ်စာ</th>
                    <th className="px-5 py-3">အချိန်</th>
                    <th className="px-5 py-3">အခြေအနေ</th>
                    <th className="px-5 py-3 text-right">လုပ်ဆောင်ချက်</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {withdrawals.length === 0 ? (
                    <tr><td colSpan={6} className="px-5 py-6 text-center text-gray-400">ငွေထုတ်မှတ်တမ်း မရှိသေးပါ။</td></tr>
                  ) : (
                    withdrawals.map((wd: any) => (
                      <tr key={wd.id} className="hover:bg-gray-50">
                        <td className="px-5 py-3 font-bold">{wd.user_id?.slice(0, 8).toUpperCase()}</td>
                        <td className="px-5 py-3 font-bold text-red-600 text-sm">${Number(wd.amount).toFixed(2)}</td>
                        <td className="px-5 py-3 font-mono text-gray-600">{wd.address || wd.wallet_address || '-'}</td>
                        <td className="px-5 py-3 text-gray-500">{new Date(wd.created_at).toLocaleString()}</td>
                        <td className="px-5 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${wd.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : wd.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                            {(wd.status || 'pending').toUpperCase()}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right space-x-2">
                          {(!wd.status || wd.status === 'pending') && (
                            <>
                              <button onClick={() => handleWithdrawalAction(wd, 'approved')} className="inline-flex items-center space-x-1 bg-emerald-600 text-white px-3 py-1.5 rounded-lg hover:bg-emerald-700 font-medium shadow-sm"><CheckCircle size={13} /><span>အတည်ပြုမည်</span></button>
                              <button onClick={() => handleWithdrawalAction(wd, 'rejected')} className="inline-flex items-center space-x-1 bg-red-600 text-white px-3 py-1.5 rounded-lg hover:bg-red-700 font-medium shadow-sm"><XCircle size={13} /><span>ငွေပြန်အမ်းမည်</span></button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CHAT */}
        {(activeTab === 'chat' || activeTab === 'overview') && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 flex justify-between items-center">
              <h2 className="font-bold text-gray-800 text-sm">ဖောက်သည်ဝန်ဆောင်မှု (Customer Service Live Chat)</h2>
              <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Real-time Connected
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 min-h-[400px]">
              <div className="border-r border-gray-100 p-3 space-y-1.5 bg-gray-50 overflow-y-auto max-h-[450px]">
                <div className="text-[11px] font-semibold text-gray-400 px-2 mb-2">မက်ဆေ့ချ်ပို့ထားသော ကုန်သည်များ</div>
                {chatUserIds.length === 0 ? (
                  <p className="text-xs text-gray-400 px-2 py-4 text-center">မက်ဆေ့ချ် မရှိသေးပါ။</p>
                ) : (
                  chatUserIds.map((uid: any) => {
                    const unreadCount = messages.filter((m: any) => m.user_id === uid && m.sender === 'user' && !m.is_read).length
                    return (
                      <button
                        key={uid}
                        onClick={() => handleSelectChatUser(uid)}
                        className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-semibold transition flex justify-between items-center ${
                          selectedUserId === uid ? 'bg-emerald-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-100'
                        }`}
                      >
                        <div><div>ID: {uid?.slice(0, 8).toUpperCase()}</div></div>
                        {unreadCount > 0 && <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">{unreadCount}</span>}
                      </button>
                    )
                  })
                )}
              </div>

              <div className="md:col-span-2 flex flex-col justify-between p-4 bg-gray-50/30">
                <div className="space-y-3 max-h-[350px] overflow-y-auto mb-3 pr-2">
                  {!selectedUserId ? (
                    <div className="flex items-center justify-center h-48 text-gray-400 text-xs">ဘယ်ဘက်မှ ကုန်သည်တစ်ဦးကို ရွေးချယ်ပါ</div>
                  ) : (
                    messages
                      .filter((m: any) => m.user_id === selectedUserId)
                      .map((msg: any) => (
                        <div key={msg.id} className={`flex flex-col ${msg.sender === 'admin' ? 'items-end' : 'items-start'}`}>
                          <span className="text-[10px] text-gray-400 mb-0.5 px-1 font-medium">
                            {msg.sender === 'admin' ? 'Admin (You)' : `Customer (${msg.user_id?.slice(0, 8).toUpperCase()})`}
                          </span>
                          <div className={`px-4 py-2.5 rounded-2xl text-xs max-w-sm shadow-sm ${msg.sender === 'admin' ? 'bg-emerald-600 text-white rounded-br-none' : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none'}`}>
                            {msg.image_url ? (
                              <a href={msg.image_url} target="_blank" rel="noopener noreferrer">
                                <img src={msg.image_url} alt="Attachment" className="max-w-[200px] rounded-lg object-cover" />
                              </a>
                            ) : (
                              <span className="whitespace-pre-wrap break-words">{msg.message}</span>
                            )}
                          </div>
                          <span className="text-[9px] text-gray-400 mt-1 px-1">
                            {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))
                  )}
                  <div ref={chatBottomRef} />
                </div>

                <form onSubmit={handleSendReply} className="flex items-center space-x-2 border-t pt-3 bg-white p-2 rounded-xl shadow-sm">
                  <input
                    type="file"
                    accept="image/*"
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={!selectedUserId || isUploadingImage}
                    onClick={() => fileInputRef.current?.click()}
                    title="ပုံပို့မည်"
                    className="p-2 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition disabled:opacity-40"
                  >
                    {isUploadingImage ? <Loader2 size={16} className="animate-spin text-emerald-600" /> : <ImageIcon size={16} />}
                  </button>
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="မက်ဆေ့ချ် ရိုက်ထည့်ပါ..."
                    className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-800 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={!replyText.trim() || !selectedUserId}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-xs font-semibold flex items-center space-x-1 disabled:opacity-40 transition"
                  >
                    <Send size={14} />
                    <span>ပို့မည်</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* USERS / WALLETS */}
        {activeTab === 'users' && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
              <div>
                <h2 className="font-bold text-gray-800 text-sm flex items-center gap-2">
                  <Wallet size={16} className="text-blue-600" /> User ID များနှင့် လက်ကျန်ငွေစာရင်း (User Balances)
                </h2>
                <p className="text-[11px] text-gray-400 mt-0.5">စုစုပေါင်း လက်ကျန်ငွေ: <span className="font-bold text-blue-600">${totalBalance.toFixed(2)}</span></p>
              </div>
              <div className="relative">
                <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="User ID ရှာရန်..."
                  className="pl-8 pr-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500">
                  <tr>
                    <th className="px-5 py-3">User ID</th>
                    <th className="px-5 py-3">လက်ကျန်ငွေ (Balance)</th>
                    <th className="px-5 py-3 text-right">လုပ်ဆောင်ချက်</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredUserBalances.length === 0 ? (
                    <tr><td colSpan={3} className="px-5 py-6 text-center text-gray-400">User မှတ်တမ်း မရှိသေးပါ။</td></tr>
                  ) : (
                    filteredUserBalances.map((item) => (
                      <tr key={item.user_id} className="hover:bg-gray-50">
                        <td className="px-5 py-3 font-mono font-bold text-gray-800">
                          {item.user_id} <span className="text-[10px] text-gray-400 ml-1">({String(item.user_id).slice(0, 8).toUpperCase()})</span>
                        </td>
                        <td className="px-5 py-3 font-bold text-emerald-600 text-sm">${Number(item.balance || 0).toFixed(2)}</td>
                        <td className="px-5 py-3 text-right">
                          <button
                            onClick={() => {
                              setEditingWallet({ user_id: item.user_id, balance: item.balance })
                              setNewBalance(String(item.balance || 0))
                              setAddAmount('')
                            }}
                            className="inline-flex items-center space-x-1 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-xs font-medium"
                          >
                            <Edit3 size={13} />
                            <span>Balance ပြင်ရန်</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ORDERS */}
        {activeTab === 'orders' && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100">
              <h2 className="font-bold text-gray-800 text-sm">အော်ဒါများ ထိန်းချုပ်ရန် (Orders)</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500">
                  <tr>
                    <th className="px-5 py-3">Order ID</th>
                    <th className="px-5 py-3">User ID</th>
                    <th className="px-5 py-3">ပမာဏ</th>
                    <th className="px-5 py-3">အခြေအနေ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {orders.length === 0 ? (
                    <tr><td colSpan={4} className="px-5 py-6 text-center text-gray-400">အော်ဒါ မရှိသေးပါ။</td></tr>
                  ) : (
                    orders.map((ord: any) => (
                      <tr key={ord.id} className="hover:bg-gray-50">
                        <td className="px-5 py-3 font-mono">{String(ord.id).slice(0, 8)}</td>
                        <td className="px-5 py-3 font-bold">{ord.user_id?.slice(0, 8).toUpperCase()}</td>
                        <td className="px-5 py-3 font-bold text-emerald-600">${Number(ord.total_amount || ord.amount || 0).toFixed(2)}</td>
                        <td className="px-5 py-3">
                          <select
                            value={ord.status || 'pending'}
                            onChange={(e) => handleOrderStatusChange(ord.id, e.target.value)}
                            className="border border-gray-200 rounded-lg px-2.5 py-1 text-xs bg-white"
                          >
                            <option value="pending">Pending</option>
                            <option value="processing">Processing</option>
                            <option value="shipped">Shipped</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {activeTab === 'settings' && (
          <div className="bg-white rounded-xl shadow-sm p-5 space-y-4 max-w-lg">
            <h2 className="font-bold text-gray-800 text-sm">Admin ဆက်တင်များ</h2>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Default Deposit Address</label>
              <input
                type="text"
                value={depositAddress}
                onChange={(e) => setDepositAddress(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Minimum Deposit ($)</label>
              <input
                type="number"
                value={minDeposit}
                onChange={(e) => setMinDeposit(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => alert('ဆက်တင်များကို သိမ်းဆည်းပြီးပါပြီ။')}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-xs font-bold"
            >
              သိမ်းဆည်းမည်
            </button>
          </div>
        )}
      </div>

      {/* EDIT BALANCE MODAL */}
      {editingWallet && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl space-y-4">
            <h3 className="font-bold text-gray-800 text-sm">Balance ပြင်ဆင်ရန် ({editingWallet.user_id?.slice(0, 8)})</h3>
            <div className="text-xs text-gray-500">လက်ရှိ Balance: <span className="font-bold text-emerald-600">${Number(editingWallet.balance || 0).toFixed(2)}</span></div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">ထပ်ပေါင်းမည့်ပမာဏ (+ Add)</label>
              <input
                type="number"
                step="any"
                value={addAmount}
                onChange={(e) => setAddAmount(e.target.value)}
                placeholder="0.00"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Balance အသစ်သတ်မှတ်ရန် (Set Exact)</label>
              <input
                type="number"
                step="any"
                value={newBalance}
                onChange={(e) => setNewBalance(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingWallet(null)}
                className="px-3.5 py-2 rounded-lg text-xs bg-gray-100 text-gray-700 font-semibold"
              >
                ပယ်ဖျက်မည်
              </button>
              <button
                type="button"
                onClick={handleSaveBalance}
                className="px-4 py-2 rounded-lg text-xs bg-emerald-600 text-white font-bold"
              >
                သိမ်းဆည်းမည်
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}