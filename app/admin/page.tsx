'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@supabase/supabase-js'
import {
  Users,
  Wallet,
  ShoppingBag,
  ArrowDownCircle,
  ArrowUpCircle,
  MessageSquare,
  CheckCircle,
  XCircle,
  Search,
  RefreshCw,
  ShieldCheck,
  DollarSign,
  LogOut,
  Edit3,
  Lock,
  UserCheck,
  Send,
  Settings,
  Image as ImageIcon,
  Loader2,
  Store,
  Trash2,
  BadgeCheck,
  ChevronLeft,
} from 'lucide-react'
import AdminDepositWalletManager from '@/components/AdminDepositWalletManager'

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
  const [merchantApps, setMerchantApps] = useState<any[]>([])
  const [processingMerchantId, setProcessingMerchantId] = useState<string | null>(null)
  const [removedUserIds, setRemovedUserIds] = useState<string[]>([])
  const [hiddenChatUserIds, setHiddenChatUserIds] = useState<string[]>([])

  const [shopSearch, setShopSearch] = useState('')
  const [removingShopKey, setRemovingShopKey] = useState<string | null>(null)
  const [restoringShopId, setRestoringShopId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const [editingWallet, setEditingWallet] = useState<any>(null)
  const [newBalance, setNewBalance] = useState('')
  const [addAmount, setAddAmount] = useState('')

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null)
  const selectedUserIdRef = useRef<string | null>(null)
  const manualSelectionLockedRef = useRef<boolean>(false)

  const [replyText, setReplyText] = useState('')
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [deletingMsgId, setDeletingMsgId] = useState<string | null>(null)
  const [clearingUserChat, setClearingUserChat] = useState(false)
  const [viewerImage, setViewerImage] = useState<{ url: string; caption?: string } | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const chatBottomRef = useRef<HTMLDivElement | null>(null)

  const [depositAddress, setDepositAddress] = useState('TRC20: Txxxxxxxxxxxxxxxxxxxxxxxxxxxxx')
  const [minDeposit, setMinDeposit] = useState('10')

  const normalizeId = (val: any): string => String(val || '').trim().toLowerCase()

  const getMessagePartnerId = (m: any): string => {
    return normalizeId(
      m?.user_id || m?.sender_id || m?.merchant_id || m?.customer_id || ''
    )
  }

  const updateSelectedUser = (uid: string | null, isManual = false) => {
    const clean = uid ? normalizeId(uid) : null
    selectedUserIdRef.current = clean
    if (isManual) {
      manualSelectionLockedRef.current = true
    }
    setSelectedUserId(clean)
  }

  useEffect(() => {
    if (!viewerImage) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setViewerImage(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [viewerImage])

  useEffect(() => {
    try {
      const savedRemoved = localStorage.getItem(REMOVED_SHOPS_STORAGE_KEY)
      if (savedRemoved) {
        const parsed = JSON.parse(savedRemoved)
        if (Array.isArray(parsed)) {
          setRemovedUserIds(parsed.map((id) => normalizeId(id)))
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

  // Realtime INSERT & table changes subscription
  useEffect(() => {
    if (!isAuthenticated) return

    const channel = supabase
      .channel('admin-realtime-auto-sync')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'support_messages' },
        (payload: any) => {
          const newRow = payload?.new
          if (!newRow) return

          const partnerId = getMessagePartnerId(newRow)
          const isIncomingFromUser = partnerId && normalizeId(newRow.sender) !== 'admin'
          const isCurrentlyViewingThisUser =
            isIncomingFromUser && selectedUserIdRef.current === partnerId

          const normalizedRow = {
            ...newRow,
            is_read: isCurrentlyViewingThisUser ? true : Boolean(newRow.is_read),
          }

          setMessages((prev: any[]) => {
            if (newRow.id && prev.some((m: any) => String(m.id) === String(newRow.id))) {
              return prev
            }
            return [...prev, normalizedRow]
          })

          if (isIncomingFromUser) {
            setHiddenChatUserIds((prev) => prev.filter((id) => id !== partnerId))

            if (isCurrentlyViewingThisUser && newRow.id) {
              supabase
                .from('support_messages')
                .update({ is_read: true })
                .eq('id', newRow.id)
                .then()
            } else if (!selectedUserIdRef.current && !manualSelectionLockedRef.current) {
              updateSelectedUser(partnerId, false)
            }
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'support_messages' },
        () => {
          fetchAllData(undefined, true)
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'transactions' },
        () => fetchAllData(undefined, true)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'withdrawals' },
        () => fetchAllData(undefined, true)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'wallets' },
        () => fetchAllData(undefined, true)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'store_stats' },
        () => fetchAllData(undefined, true)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => fetchAllData(undefined, true)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_products' },
        () => fetchAllData(undefined, true)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'seller_products' },
        () => fetchAllData(undefined, true)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => fetchAllData(undefined, true)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'merchant_applications' },
        () => fetchAllData(undefined, true)
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [isAuthenticated])

  // Fast silent sync fallback every 2 seconds
  useEffect(() => {
    if (!isAuthenticated) return
    const timer = setInterval(() => {
      fetchAllData(undefined, true)
    }, 2000)
    return () => clearInterval(timer)
  }, [isAuthenticated])

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, selectedUserId])

  const isRemovedUser = (uid: any, excludedList: string[] = removedUserIds) => {
    if (!uid) return false
    return excludedList.includes(normalizeId(uid))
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
    manualSelectionLockedRef.current = false
    updateSelectedUser(null, false)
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
      const key = normalizeId(cleanUid)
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
      if (s?.is_removed) return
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

  const fetchAllData = async (overrideRemovedIds?: string[], silent = false) => {
    const activeRemoved = overrideRemovedIds ?? removedUserIds
    if (!silent) setLoading(true)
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
        { data: mAppsData },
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
        supabase.from('merchant_applications').select('*').order('created_at', { ascending: false }),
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
      const safeMerchantApps = mAppsData || []

      setWallets(safeWallets)
      setDeposits(safeTx as any)
      setWithdrawals(safeWd as any)
      setOrders(safeOrders as any)
      setMessages(safeMsgs as any)
      setProfiles(safeProfiles)
      setStoreStats(safeStoreStats)
      setUserProducts(safeUserProducts)
      setSellerProducts(safeSellerProducts)
      setMerchantApps(safeMerchantApps)

      const dbRemovedIds = safeStoreStats
        .filter((s: any) => s?.is_removed && s?.user_id)
        .map((s: any) => normalizeId(s.user_id))

      const mergedRemoved = Array.from(new Set([...activeRemoved, ...dbRemovedIds]))
      setRemovedUserIds(mergedRemoved)
      try {
        localStorage.setItem(REMOVED_SHOPS_STORAGE_KEY, JSON.stringify(mergedRemoved))
      } catch (e) {
        console.error('Error syncing removed shops storage:', e)
      }

      const candidateChatIds = Array.from(
        new Set([
          ...safeMsgs.map((m: any) => getMessagePartnerId(m)).filter(Boolean),
          ...safeMerchantApps.map((a: any) => normalizeId(a.user_id)).filter(Boolean),
        ])
      )

      if (!selectedUserIdRef.current && !manualSelectionLockedRef.current && candidateChatIds.length > 0) {
        const incomingMsgs = safeMsgs.filter((m: any) => normalizeId(m.sender) !== 'admin')
        if (incomingMsgs.length > 0) {
          const lastIncoming = incomingMsgs[incomingMsgs.length - 1]
          updateSelectedUser(getMessagePartnerId(lastIncoming), false)
        } else {
          updateSelectedUser(candidateChatIds[0], false)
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
          mergedRemoved
        )
      )
    } catch (err) {
      console.error('Error fetching data:', err)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  const getMerchantPhotos = (appRow: any): { label: string; url: string }[] => {
    const candidates = [
      {
        label: 'NRC Front (ရှေ့)',
        url:
          appRow?.nrc_front ||
          appRow?.nrc_front_url ||
          appRow?.front_nrc ||
          appRow?.front_nrc_url ||
          appRow?.id_front_url ||
          appRow?.id_card_front ||
          appRow?.front_image ||
          appRow?.id_photo,
      },
      {
        label: 'NRC Back (နောက်)',
        url:
          appRow?.nrc_back ||
          appRow?.nrc_back_url ||
          appRow?.back_nrc ||
          appRow?.back_nrc_url ||
          appRow?.id_back_url ||
          appRow?.id_card_back ||
          appRow?.back_image,
      },
      {
        label: 'Selfie / Holder',
        url: appRow?.selfie_url || appRow?.face_photo || appRow?.avatar_url,
      },
      {
        label: 'Shop / License',
        url: appRow?.shop_photo || appRow?.business_photo || appRow?.license_url || appRow?.image_url,
      },
    ]

    const found = candidates.filter((item) => typeof item.url === 'string' && item.url.trim().length > 0)

    if (found.length === 0 && appRow && typeof appRow === 'object') {
      Object.entries(appRow).forEach(([key, val]) => {
        if (
          typeof val === 'string' &&
          val.trim().length > 0 &&
          (key.toLowerCase().includes('nrc') ||
            key.toLowerCase().includes('image') ||
            key.toLowerCase().includes('photo') ||
            key.toLowerCase().includes('url')) &&
          (val.startsWith('http') || val.startsWith('data:image') || val.startsWith('/'))
        ) {
          found.push({ label: key, url: val })
        }
      })
    }

    return found
  }

  const handleMerchantAction = async (appRow: any, status: 'approved' | 'rejected') => {
    if (!appRow?.id) return
    setProcessingMerchantId(String(appRow.id))
    try {
      const { error } = await supabase
        .from('merchant_applications')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', appRow.id)

      if (error) throw error

      if (status === 'approved' && appRow.user_id && appRow.business_name) {
        await supabase
          .from('store_stats')
          .upsert(
            {
              user_id: appRow.user_id,
              shop_name: appRow.business_name,
              is_removed: false,
            },
            { onConflict: 'user_id' }
          )
      }

      setMerchantApps((prev: any[]) =>
        prev.map((m: any) => (m.id === appRow.id ? { ...m, status } : m))
      )

      alert(
        status === 'approved'
          ? `"${appRow.business_name}" ကို Confirm / Approve လုပ်ပြီးပါပြီ။ User ၏ Mine မျက်နှာတွင် Verified ပြောင်းသွားပါမည်။`
          : `"${appRow.business_name}" လျှောက်လွှာကို Reject လုပ်ပြီးပါပြီ။`
      )
      await fetchAllData()
    } catch (err: any) {
      alert('Error updating merchant application: ' + (err.message || 'Unknown error'))
    } finally {
      setProcessingMerchantId(null)
    }
  }

  const handleRemoveShop = async (shop: any) => {
    const uid = shop.user_id
    const shopLabel = shop.shop_name || `Shop (${String(uid).slice(0, 8)})`
    const confirmed = window.confirm(
      `"${shopLabel}" ဆိုင်ကို ဖယ်ရှားမှာ သေချာပါသလား?\nဖယ်ရှားပြီးပါက Remove မှတ်တမ်းထဲတွင် သိမ်းဆည်းထားမည်ဖြစ်ပြီး သက်ဆိုင်ရာ User ဘက်တွင်လည်း ဆိုင်ရှိတော့မည် မဟုတ်ပါ။`
    )
    if (!confirmed) return

    const rowKey = String(shop.key || shop.id || uid)
    setRemovingShopKey(rowKey)

    try {
      if (uid) {
        await supabase.from('user_products').delete().eq('user_id', uid)
        await supabase.from('seller_products').delete().eq('user_id', uid)
        await supabase
          .from('store_stats')
          .upsert({ user_id: uid, is_removed: true }, { onConflict: 'user_id' })
        await supabase
          .from('profiles')
          .update({ shop_name: null, store_name: null })
          .eq('id', uid)
      }

      const cleanUid = normalizeId(uid)
      const updatedRemoved =
        cleanUid && !removedUserIds.includes(cleanUid)
          ? [...removedUserIds, cleanUid]
          : removedUserIds

      setRemovedUserIds(updatedRemoved)
      try {
        localStorage.setItem(REMOVED_SHOPS_STORAGE_KEY, JSON.stringify(updatedRemoved))
      } catch (e) {
        console.error('Error saving removed shops storage:', e)
      }

      setShops((prev: any[]) =>
        prev.filter((item: any) => !updatedRemoved.includes(normalizeId(item.user_id)))
      )

      alert(`"${shopLabel}" ဆိုင်ကို ဖယ်ရှားပြီးပါပြီ။`)
      await fetchAllData(updatedRemoved)
    } catch (err: any) {
      alert('ဆိုင်ဖယ်ရှားရာတွင် အမှားရှိနေပါသည်: ' + (err.message || 'Unknown error'))
    } finally {
      setRemovingShopKey(null)
    }
  }

  const handleRestoreShop = async (uid: string) => {
    const cleanUid = normalizeId(uid)
    if (!cleanUid) return

    const confirmed = window.confirm(
      `Store (${cleanUid.slice(0, 8)}) ကို Remove မှ ပြန်ဖျက်ပြီး ဆက်လက်လည်ပတ်ခွင့် ပေးမှာ သေချာပါသလား?`
    )
    if (!confirmed) return

    setRestoringShopId(cleanUid)
    try {
      await supabase
        .from('store_stats')
        .upsert({ user_id: cleanUid, is_removed: false }, { onConflict: 'user_id' })

      const updatedRemoved = removedUserIds.filter((id) => id !== cleanUid)
      setRemovedUserIds(updatedRemoved)

      try {
        localStorage.setItem(REMOVED_SHOPS_STORAGE_KEY, JSON.stringify(updatedRemoved))
      } catch (e) {
        console.error('Error updating removed shops storage:', e)
      }

      alert('Remove ကို ပြန်ဖျက်ပြီး ဆိုင်ကို ပြန်လည်လည်ပတ်ခွင့် ပေးလိုက်ပါပြီ။')
      await fetchAllData(updatedRemoved)
    } catch (err: any) {
      alert('ပြန်ဖွင့်ရာတွင် အမှားရှိနေပါသည်: ' + (err.message || 'Unknown error'))
    } finally {
      setRestoringShopId(null)
    }
  }

  const handleSelectChatUser = async (uid: string) => {
    const normUid = normalizeId(uid)
    updateSelectedUser(normUid, true)

    await supabase
      .from('support_messages')
      .update({ is_read: true })
      .eq('user_id', uid)
      .neq('sender', 'admin')
      .eq('is_read', false)

    setMessages((prev: any[]) =>
      prev.map((m: any) =>
        getMessagePartnerId(m) === normUid && normalizeId(m.sender) !== 'admin'
          ? { ...m, is_read: true }
          : m
      )
    )
  }

  const handleDeleteChatListUser = async (uid: string) => {
    const normUid = normalizeId(uid)
    if (!normUid || clearingUserChat) return
    const confirmed = window.confirm(
      `Chat list ထဲမှ (${normUid.slice(0, 8)}) နှင့် မက်ဆေ့ချ်မှတ်တမ်းများကို ဖျက်မှာ သေချာပါသလား?`
    )
    if (!confirmed) return

    setClearingUserChat(true)
    try {
      await supabase.from('support_messages').delete().eq('user_id', uid)
      setMessages((prev: any[]) => prev.filter((m: any) => getMessagePartnerId(m) !== normUid))
      setHiddenChatUserIds((prev) => (prev.includes(normUid) ? prev : [...prev, normUid]))
      if (selectedUserIdRef.current === normUid) {
        updateSelectedUser(null, false)
      }
    } finally {
      setClearingUserChat(false)
    }
  }

  const handleDeleteSupportMessage = async (msgId: string) => {
    if (!msgId || deletingMsgId) return
    setDeletingMsgId(msgId)
    try {
      const { error } = await supabase
        .from('support_messages')
        .delete()
        .eq('id', msgId)
      if (!error) {
        setMessages((prev: any[]) => prev.filter((m: any) => m.id !== msgId))
      }
    } finally {
      setDeletingMsgId(null)
    }
  }

  const handleClearUserSupportChat = async (uid: string) => {
    const normUid = normalizeId(uid)
    if (!normUid || clearingUserChat) return
    const confirmed = window.confirm(
      `(${normUid.slice(0, 8)}) နဲ့ Chat မှတ်တမ်းတစ်ခုလုံးကို ဖျက်မှာ သေချာပါသလား?`
    )
    if (!confirmed) return

    setClearingUserChat(true)
    try {
      const { error } = await supabase
        .from('support_messages')
        .delete()
        .eq('user_id', uid)
      if (!error) {
        setMessages((prev: any[]) => prev.filter((m: any) => getMessagePartnerId(m) !== normUid))
        if (selectedUserIdRef.current === normUid) updateSelectedUser(null, false)
      }
    } finally {
      setClearingUserChat(false)
    }
  }

  const findExistingWallet = (uid: string) => {
    const cleanUid = normalizeId(uid)
    return wallets.find((w: any) => normalizeId(w.user_id) === cleanUid)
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

      const nextBal =
        status === 'approved'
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

  const resolveOriginalUserIdForInsert = (normUid: string): string => {
    const appMatch = merchantApps.find((a: any) => normalizeId(a.user_id) === normUid)
    if (appMatch?.user_id) return String(appMatch.user_id).trim()
    const msgMatch = messages.find((m: any) => getMessagePartnerId(m) === normUid)
    if (msgMatch?.user_id) return String(msgMatch.user_id).trim()
    return normUid
  }

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault()
    const activeTarget = selectedUserIdRef.current || selectedUserId
    if (!replyText.trim() || !activeTarget) return

    const text = replyText.trim()
    setReplyText('')

    const rawUserId = resolveOriginalUserIdForInsert(activeTarget)
    const targetMsg = messages.find((m: any) => getMessagePartnerId(m) === activeTarget)
    const targetApp = merchantApps.find((a: any) => normalizeId(a.user_id) === activeTarget)

    const { data, error }: any = await supabase
      .from('support_messages')
      .insert([
        {
          user_id: rawUserId,
          user_email: targetMsg?.user_email || targetApp?.email || targetApp?.business_name || 'customer@wholesale.com',
          sender: 'admin',
          message: text,
        },
      ])
      .select()
      .single()

    if (error) {
      alert('မက်ဆေ့ချ် ပို့ရာတွင် အမှားရှိနေပါသည်: ' + error.message)
      return
    }

    if (data) {
      setMessages((prev: any[]) => {
        if (prev.some((m: any) => m.id === data.id)) return prev
        return [...prev, data]
      })
    }
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    const activeTarget = selectedUserIdRef.current || selectedUserId
    if (!file || !activeTarget) return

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
      const rawUserId = resolveOriginalUserIdForInsert(activeTarget)
      const targetMsg = messages.find((m: any) => getMessagePartnerId(m) === activeTarget)
      const targetApp = merchantApps.find((a: any) => normalizeId(a.user_id) === activeTarget)

      const { data, error }: any = await supabase
        .from('support_messages')
        .insert([
          {
            user_id: rawUserId,
            user_email: targetMsg?.user_email || targetApp?.email || targetApp?.business_name || 'customer@wholesale.com',
            sender: 'admin',
            message: '[Image]',
            image_url: imageUrl,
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

  const userMap = new Map<string, { user_id: string; balance: number }>()

  const registerUser = (uid: any, bal: number) => {
    if (!uid) return
    const rawId = String(uid).trim()
    const key = normalizeId(rawId)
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
  messages.forEach((m: any) => registerUser(getMessagePartnerId(m), 0))

  const userBalancesList = Array.from(userMap.values())
  const totalUsersCount = userBalancesList.length
  const totalBalance = userBalancesList.reduce((sum, item) => sum + Number(item.balance || 0), 0)

  const pendingDeposits = deposits.filter((d: any) => (d.status || 'pending') === 'pending')
  const pendingWithdrawals = withdrawals.filter((w: any) => (w.status || 'pending') === 'pending')
  const pendingMerchants = merchantApps.filter((m: any) => (m.status || 'pending') === 'pending')

  const unreadMessagesCount = messages.filter(
    (m: any) => normalizeId(m.sender) !== 'admin' && !m.is_read
  ).length

  const merchantUserIdSet = new Set(
    merchantApps.map((a: any) => normalizeId(a.user_id)).filter(Boolean)
  )

  const chatUserIds = Array.from(
    new Set([
      ...messages.map((m: any) => getMessagePartnerId(m)).filter(Boolean),
      ...merchantApps.map((a: any) => normalizeId(a.user_id)).filter(Boolean),
    ])
  ).filter((uid: string) => !hiddenChatUserIds.includes(uid))

  const filteredUserBalances = userBalancesList.filter((item) =>
    normalizeId(item.user_id).includes(normalizeId(searchQuery))
  )

  const activeShopsList = shops.filter((s: any) => !isRemovedUser(s.user_id))
  const filteredShops = activeShopsList.filter((s: any) => {
    const q = normalizeId(shopSearch)
    if (!q) return true
    const nameMatch = normalizeId(s.shop_name).includes(q)
    const userMatch = normalizeId(s.user_id).includes(q)
    return nameMatch || userMatch
  })

  const activeSelectedId = normalizeId(selectedUserId)
  const selectedUserMessages = messages.filter(
    (m: any) => activeSelectedId && getMessagePartnerId(m) === activeSelectedId
  )

  const getChatDisplayName = (uid: string) => {
    const normUid = normalizeId(uid)
    const appMatch = merchantApps.find((a: any) => normalizeId(a.user_id) === normUid)
    const msgMatch = messages.find((m: any) => getMessagePartnerId(m) === normUid)
    return (
      String(
        appMatch?.user_id ||
          msgMatch?.user_id ||
          msgMatch?.sender_id ||
          msgMatch?.merchant_id ||
          msgMatch?.customer_id ||
          uid ||
          ''
      ).trim() || normUid
    )
  }

  return (
    <div className="min-h-screen bg-gray-100 font-sans pb-12">
      <header className="bg-gray-900 text-white px-5 py-3.5 flex justify-between items-center sticky top-0 z-40 shadow-md">
        <div className="flex items-center space-x-2.5">
          <span className="bg-emerald-500 text-gray-950 font-extrabold px-2 py-0.5 rounded text-xs">MASTER ADMIN</span>
          <h1 className="font-bold text-sm md:text-base">Global Product Wholesale</h1>
        </div>
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => fetchAllData()}
            className="bg-gray-800 hover:bg-gray-700 p-2 rounded-lg text-gray-300 flex items-center space-x-1 text-xs cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleAdminLogout}
            className="bg-red-600 hover:bg-red-700 px-3 py-2 rounded-lg text-xs font-semibold flex items-center space-x-1 cursor-pointer"
          >
            <LogOut size={14} />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-4 space-y-5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div
            onClick={() => setActiveTab('users')}
            className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-emerald-500 cursor-pointer hover:bg-emerald-50/40 transition"
          >
            <div className="text-xs text-gray-500 flex justify-between">
              <span>စုစုပေါင်း User များ</span>
              <Users size={16} className="text-emerald-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900 mt-1">{totalUsersCount}</div>
          </div>

          <div
            onClick={() => setActiveTab('users')}
            title="နှိပ်၍ User အိုင်ဒီများနှင့် လက်ကျန်ငွေများကို ကြည့်ရန်"
            className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-blue-500 cursor-pointer hover:bg-blue-50/60 transition"
          >
            <div className="text-xs text-gray-500 flex justify-between">
              <span>User ငွေလက်ကျန်စုစုပေါင်း</span>
              <DollarSign size={16} className="text-blue-600" />
            </div>
            <div className="text-2xl font-bold text-blue-700 mt-1">${totalBalance.toFixed(2)}</div>
          </div>

          <div
            onClick={() => setActiveTab('deposits')}
            className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-amber-500 cursor-pointer hover:bg-amber-50 transition"
          >
            <div className="text-xs text-gray-500 flex justify-between">
              <span>ငွေသွင်း စောင့်ဆိုင်းဆဲ</span>
              <ArrowDownCircle size={16} className="text-amber-600" />
            </div>
            <div className="flex items-center justify-between mt-1">
              <div className="text-2xl font-bold text-amber-600">{pendingDeposits.length}</div>
              {pendingDeposits.length > 0 && (
                <span className="bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">NEW</span>
              )}
            </div>
          </div>

          <div
            onClick={() => setActiveTab('chat')}
            className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-purple-500 cursor-pointer hover:bg-purple-50 transition"
          >
            <div className="text-xs text-gray-500 flex justify-between">
              <span>ဖောက်သည်ဝန်ဆောင်မှု Chat</span>
              <MessageSquare size={16} className="text-purple-600" />
            </div>
            <div className="flex items-center justify-between mt-1">
              <div className="text-2xl font-bold text-purple-600">{chatUserIds.length}</div>
              {unreadMessagesCount > 0 && (
                <span className="bg-red-600 text-white text-xs font-extrabold px-2 py-0.5 rounded-full shadow-sm">
                  {unreadMessagesCount}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[
            { id: 'overview', label: 'အားလုံးကြည့်ရန်', icon: ShieldCheck },
            { id: 'merchants', label: `ကုန်သည်အတည်ပြု (${pendingMerchants.length})`, icon: BadgeCheck },
            { id: 'deposits', label: `ငွေသွင်း အတည်ပြု (${pendingDeposits.length})`, icon: ArrowDownCircle },
            { id: 'withdrawals', label: `ငွေထုတ် အတည်ပြု (${pendingWithdrawals.length})`, icon: ArrowUpCircle },
            {
              id: 'chat',
              label: `ဖောက်သည်ဝန်ဆောင်မှု Chat (${chatUserIds.length})`,
              icon: MessageSquare,
              badgeCount: unreadMessagesCount,
            },
            { id: 'users', label: 'Balance & Users', icon: Wallet },
            { id: 'orders', label: 'Orders', icon: ShoppingBag },
            { id: 'shops', label: 'Shops', icon: Store },
            { id: 'settings', label: 'Settings', icon: Settings },
          ].map((tab: any) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200'
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
                {typeof tab.badgeCount === 'number' && tab.badgeCount > 0 && (
                  <span className="bg-red-600 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full leading-none">
                    {tab.badgeCount}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {activeTab === 'overview' && (
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 space-y-2">
            <h2 className="text-sm font-bold text-gray-800">System Overview</h2>
            <p className="text-xs text-gray-500">
              Users: {totalUsersCount} • Total Balance: ${totalBalance.toFixed(2)} • Pending Deposits: {pendingDeposits.length} • Pending Withdrawals: {pendingWithdrawals.length} • Support Chat Users: {chatUserIds.length}
            </p>
          </div>
        )}

        {/* Merchant Applications with ID, Info & NRC Front/Back Photos */}
        {activeTab === 'merchants' && (
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 space-y-4">
            <h2 className="text-sm font-bold text-gray-800">ကုန်သည်အတည်ပြုရန် ({merchantApps.length})</h2>
            {merchantApps.length === 0 ? (
              <p className="text-xs text-gray-400">Merchant application မရှိသေးပါ။</p>
            ) : (
              <div className="space-y-3">
                {merchantApps.map((appRow: any) => {
                  const photos = getMerchantPhotos(appRow)
                  const nrcNo = appRow?.nrc_number || appRow?.nrc || appRow?.id_number
                  const appStatus = normalizeId(appRow.status)
                  return (
                    <div
                      key={appRow.id}
                      className="p-4 rounded-xl border border-gray-200 bg-gray-50/40 flex flex-col md:flex-row md:items-start md:justify-between gap-4 text-xs"
                    >
                      <div className="space-y-1.5 flex-1">
                        <div className="font-bold text-sm text-gray-900">
                          {appRow.business_name || appRow.shop_name || 'Unnamed Merchant'}
                        </div>
                        <div className="text-[11px] text-gray-600 font-mono">
                          User ID: {appRow.user_id || '-'}
                        </div>
                        <div className="text-[11px] text-gray-500 font-mono">
                          Application ID: {appRow.id}
                        </div>
                        <div className="flex flex-wrap gap-3 text-[11px] text-gray-600">
                          <span>Status: <strong>{appRow.status || 'pending'}</strong></span>
                          {nrcNo && <span>NRC: <strong>{nrcNo}</strong></span>}
                          {appRow.contact_name && <span>Contact: {appRow.contact_name}</span>}
                          {appRow.phone && <span>Phone: {appRow.phone}</span>}
                          {appRow.email && <span>Email: {appRow.email}</span>}
                          {appRow.address && <span>Address: {appRow.address}</span>}
                        </div>
                        {appRow.created_at && (
                          <div className="text-[10px] text-gray-400">
                            Submitted: {new Date(appRow.created_at).toLocaleString()}
                          </div>
                        )}

                        {photos.length > 0 ? (
                          <div className="pt-2 flex flex-wrap gap-2.5">
                            {photos.map((p, idx) => (
                              <button
                                key={`${appRow.id}_photo_${idx}`}
                                type="button"
                                onClick={() =>
                                  setViewerImage({
                                    url: p.url,
                                    caption: `${appRow.business_name || 'Merchant'} (${appRow.user_id || appRow.id}) - ${p.label}`,
                                  })
                                }
                                className="group flex flex-col items-start gap-1 bg-white p-1.5 rounded-lg border border-gray-200 hover:border-emerald-500 transition cursor-pointer"
                              >
                                <img
                                  src={p.url}
                                  alt={p.label}
                                  className="w-28 h-24 object-cover rounded-md group-hover:opacity-95"
                                />
                                <span className="text-[10px] font-semibold text-gray-700 px-0.5">
                                  {p.label}
                                </span>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] text-amber-600 pt-1">
                            NRC / ဓာတ်ပုံ link မတွေ့ရှိသေးပါ။
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {appStatus === 'approved' ? (
                          <span className="px-3.5 py-2 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold inline-flex items-center gap-1">
                            <CheckCircle size={14} />
                            <span>Approved</span>
                          </span>
                        ) : appStatus === 'rejected' ? (
                          <span className="px-3.5 py-2 rounded-lg bg-red-100 text-red-800 border border-red-300 text-xs font-bold inline-flex items-center gap-1">
                            <XCircle size={14} />
                            <span>Rejected</span>
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={processingMerchantId === String(appRow.id)}
                              onClick={() => handleMerchantAction(appRow, 'approved')}
                              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={processingMerchantId === String(appRow.id)}
                              onClick={() => handleMerchantAction(appRow, 'rejected')}
                              className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'deposits' && (
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 space-y-3">
            <h2 className="text-sm font-bold text-gray-800">Deposits ({deposits.length})</h2>
            {deposits.length === 0 ? (
              <p className="text-xs text-gray-400">Deposit မှတ်တမ်း မရှိသေးပါ။</p>
            ) : (
              <div className="space-y-2">
                {deposits.map((dep: any) => {
                  const rawStatus = String(dep.status || 'pending').trim()
                  const depStatus = normalizeId(rawStatus) || 'pending'

                  return (
                    <div
                      key={dep.id}
                      className="p-3 rounded-xl border border-gray-100 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-bold text-gray-900">
                          User: {dep.user_id} • Amount: ${Number(dep.amount || dep.total_amount || 0).toFixed(2)}
                        </div>
                        <div className="text-[11px] text-gray-500">Status: {rawStatus}</div>
                      </div>

                      {depStatus === 'pending' ? (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleDepositAction(dep, 'approved')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle size={13} /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDepositAction(dep, 'rejected')}
                            className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <XCircle size={13} /> Reject
                          </button>
                        </div>
                      ) : depStatus === 'approved' ? (
                        <span className="px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold inline-flex items-center gap-1 shrink-0">
                          <CheckCircle size={13} /> Approved
                        </span>
                      ) : (
                        <span className="px-3 py-1.5 rounded-lg bg-red-100 text-red-800 border border-red-300 text-xs font-bold inline-flex items-center gap-1 shrink-0">
                          <XCircle size={13} /> Rejected
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'withdrawals' && (
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 space-y-3">
            <h2 className="text-sm font-bold text-gray-800">Withdrawals ({withdrawals.length})</h2>
            {withdrawals.length === 0 ? (
              <p className="text-xs text-gray-400">Withdrawal မှတ်တမ်း မရှိသေးပါ။</p>
            ) : (
              <div className="space-y-2">
                {withdrawals.map((wd: any) => (
                  <div key={wd.id} className="p-3 rounded-xl border border-gray-100 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-gray-900">
                        User: {wd.user_id} • Amount: ${Number(wd.amount || 0).toFixed(2)}
                      </div>
                      <div className="text-[11px] text-gray-500">Status: {wd.status || 'pending'}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleWithdrawalAction(wd, 'approved')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleWithdrawalAction(wd, 'rejected')}
                        className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Customer Service Chat Section */}
        {activeTab === 'chat' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-gray-800">
                <MessageSquare size={17} className="text-emerald-600" />
                <span>ဖောက်သည်ဝန်ဆောင်မှု Chat ({chatUserIds.length})</span>
                {unreadMessagesCount > 0 && (
                  <span className="bg-red-600 text-white text-xs font-extrabold px-2 py-0.5 rounded-full">
                    {unreadMessagesCount}
                  </span>
                )}
              </div>
              {activeSelectedId && (
                <button
                  type="button"
                  disabled={clearingUserChat}
                  onClick={() => handleClearUserSupportChat(activeSelectedId)}
                  className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 size={13} />
                  <span>{clearingUserChat ? 'Clearing...' : 'Clear Chat'}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 min-h-[380px]">
              <div className="border-r border-gray-100 p-2.5 space-y-1.5 overflow-y-auto max-h-[450px]">
                {chatUserIds.length === 0 ? (
                  <div className="text-xs text-gray-400 text-center py-10">စကားဝိုင်း မရှိသေးပါ။</div>
                ) : (
                  chatUserIds.map((uid: string) => {
                    const userMsgs = messages.filter((m: any) => getMessagePartnerId(m) === uid)
                    const userUnreadCount = userMsgs.filter(
                      (m: any) => normalizeId(m.sender) !== 'admin' && !m.is_read
                    ).length
                    const lastMsg = userMsgs[userMsgs.length - 1]
                    const isSelected = activeSelectedId === uid
                    const isMerchant = merchantUserIdSet.has(uid)
                    return (
                      <div
                        key={uid}
                        className={`p-2.5 rounded-xl flex items-center justify-between gap-2 transition ${
                          isSelected ? 'bg-emerald-50 border border-emerald-200' : 'hover:bg-gray-50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectChatUser(uid)}
                          className="flex-1 text-left cursor-pointer min-w-0"
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-xs font-bold font-mono text-gray-900 truncate">
                                {getChatDisplayName(uid)}
                              </span>
                              <span
                                className={`text-[9px] px-1.5 py-0.5 rounded font-semibold shrink-0 ${
                                  isMerchant
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-gray-100 text-gray-600'
                                }`}
                              >
                                {isMerchant ? 'Merchant' : 'User'}
                              </span>
                            </div>
                            {userUnreadCount > 0 && (
                              <span className="bg-red-600 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full shrink-0 leading-none">
                                {userUnreadCount}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-gray-500 truncate mt-0.5">
                            {lastMsg?.image_url
                              ? '[Image]'
                              : lastMsg?.message || `ID: ${uid.slice(0, 8)}`}
                          </div>
                        </button>
                        <button
                          type="button"
                          disabled={clearingUserChat}
                          onClick={() => handleDeleteChatListUser(uid)}
                          className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 hover:text-red-700 shrink-0 cursor-pointer"
                          title="Delete this chat list"
                          aria-label="Delete chat list"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )
                  })
                )}
              </div>

              <div className="md:col-span-2 flex flex-col justify-between max-h-[450px]">
                {!activeSelectedId ? (
                  <div className="flex-1 flex items-center justify-center text-xs text-gray-400 p-6">
                    ကုန်သည် သို့မဟုတ် User တစ်ဦးကို ရွေးချယ်ပါ။
                  </div>
                ) : (
                  <>
                    <div className="flex-1 p-4 space-y-3 overflow-y-auto bg-gray-50/50">
                      {selectedUserMessages.length === 0 ? (
                        <div className="text-xs text-gray-400 text-center py-8">
                          မက်ဆေ့ချ် မရှိသေးပါ။ အောက်မှ စာပို့နိုင်ပါသည်။
                        </div>
                      ) : (
                        selectedUserMessages.map((m: any) => {
                          const isAdminMsg = normalizeId(m.sender) === 'admin'
                          return (
                            <div key={m.id} className={`flex flex-col ${isAdminMsg ? 'items-end' : 'items-start'}`}>
                              <div
                                className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs shadow-sm space-y-1.5 ${
                                  isAdminMsg
                                    ? 'bg-emerald-600 text-white rounded-br-none'
                                    : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none'
                                }`}
                              >
                                {m.image_url && (
                                  <button
                                    type="button"
                                    onClick={() => setViewerImage({ url: m.image_url, caption: m.message })}
                                    className="block text-left cursor-pointer group focus:outline-none"
                                    aria-label="View photo"
                                  >
                                    <img
                                      src={m.image_url}
                                      alt="Chat attachment"
                                      className="max-h-48 w-auto rounded-lg object-contain group-hover:opacity-95 transition"
                                    />
                                  </button>
                                )}
                                {m.message && <p>{m.message}</p>}
                              </div>

                              <div className="flex items-center gap-2 mt-1 px-1 text-[10px] text-gray-400">
                                <span>
                                  {new Date(m.created_at).toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>

                                <button
                                  type="button"
                                  disabled={deletingMsgId === m.id}
                                  onClick={() => handleDeleteSupportMessage(m.id)}
                                  className="inline-flex items-center gap-0.5 text-red-500 hover:text-red-700 cursor-pointer"
                                >
                                  <Trash2 size={11} />
                                  <span>{deletingMsgId === m.id ? '...' : 'Delete'}</span>
                                </button>
                              </div>
                            </div>
                          )
                        })
                      )}
                      <div ref={chatBottomRef} />
                    </div>

                    <form onSubmit={handleSendReply} className="p-3 bg-white border-t border-gray-200 flex items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={isUploadingImage}
                        onClick={() => fileInputRef.current?.click()}
                        className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center shrink-0 cursor-pointer"
                        aria-label="Upload photo"
                      >
                        {isUploadingImage ? <Loader2 size={16} className="animate-spin" /> : <ImageIcon size={16} />}
                      </button>

                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Reply..."
                        className="flex-1 bg-white border border-gray-300 rounded-full px-3.5 py-2 text-xs text-gray-900 outline-none focus:ring-2 focus:ring-emerald-500"
                      />

                      <button
                        type="submit"
                        disabled={!replyText.trim()}
                        className="w-9 h-9 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white flex items-center justify-center shrink-0 cursor-pointer"
                        aria-label="Send reply"
                      >
                        <Send size={15} />
                      </button>
                    </form>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-gray-800">Users & Wallets ({filteredUserBalances.length})</h2>
              <div className="relative w-56">
                <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search User ID..."
                  className="w-full pl-8 pr-3 py-1.5 border border-gray-200 rounded-lg text-xs"
                />
              </div>
            </div>
            <div className="divide-y divide-gray-100">
              {filteredUserBalances.map((item) => (
                <div key={item.user_id} className="py-2.5 flex items-center justify-between text-xs">
                  <span className="font-mono text-gray-700 truncate max-w-[60%]">{item.user_id}</span>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-emerald-700">${Number(item.balance || 0).toFixed(2)}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingWallet(item)
                        setNewBalance(String(Number(item.balance || 0)))
                        setAddAmount('')
                      }}
                      className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 size={12} /> Edit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 space-y-3">
            <h2 className="text-sm font-bold text-gray-800">Orders ({orders.length})</h2>
            {orders.length === 0 ? (
              <p className="text-xs text-gray-400">Order မရှိသေးပါ။</p>
            ) : (
              <div className="space-y-2">
                {orders.map((ord: any) => (
                  <div key={ord.id} className="p-3 rounded-xl border border-gray-100 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-gray-800">
                        {ord.product_name || `Order #${String(ord.id).slice(0, 8)}`}
                      </div>
                      <div className="text-[11px] text-gray-500">Status: {ord.status || 'pending'}</div>
                    </div>
                    <select
                      value={ord.status || 'pending'}
                      onChange={(e) => handleOrderStatusChange(ord.id, e.target.value)}
                      className="border border-gray-200 rounded-lg px-2 py-1 text-xs"
                    >
                      <option value="pending">pending</option>
                      <option value="shipped">shipped</option>
                      <option value="received">received</option>
                      <option value="completed">completed</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'shops' && (
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-gray-800">Active Shops ({filteredShops.length})</h2>
              <input
                type="text"
                value={shopSearch}
                onChange={(e) => setShopSearch(e.target.value)}
                placeholder="Search shop or user..."
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-xs w-52"
              />
            </div>
            <div className="space-y-2">
              {filteredShops.map((shop: any) => {
                const rowKey = String(shop.key || shop.id || shop.user_id)
                return (
                  <div key={rowKey} className="p-3 rounded-xl border border-gray-100 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-gray-900">{shop.shop_name}</div>
                      <div className="text-[11px] text-gray-500">User: {shop.user_id}</div>
                    </div>
                    <button
                      type="button"
                      disabled={removingShopKey === rowKey}
                      onClick={() => handleRemoveShop(shop)}
                      className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      {removingShopKey === rowKey ? '...' : 'Remove'}
                    </button>
                  </div>
                )
              })}
            </div>
            {removedUserIds.length > 0 && (
              <div className="pt-3 border-t border-gray-100 space-y-2">
                <h3 className="text-xs font-bold text-gray-600">Removed Shops ({removedUserIds.length})</h3>
                {removedUserIds.map((uid) => (
                  <div key={uid} className="p-2.5 rounded-xl bg-gray-50 flex items-center justify-between text-xs">
                    <span className="font-mono text-gray-600">{uid}</span>
                    <button
                      type="button"
                      disabled={restoringShopId === uid}
                      onClick={() => handleRestoreShop(uid)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      {restoringShopId === uid ? '...' : 'Restore'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="space-y-5">
            <AdminDepositWalletManager />

            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 space-y-3 max-w-lg">
              <h2 className="text-sm font-bold text-gray-800">Platform Settings</h2>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Deposit Address</label>
                <input
                  type="text"
                  value={depositAddress}
                  onChange={(e) => setDepositAddress(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Minimum Deposit ($)</label>
                <input
                  type="text"
                  value={minDeposit}
                  onChange={(e) => setMinDeposit(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {editingWallet && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full space-y-3 shadow-xl">
            <h3 className="text-sm font-bold text-gray-900">
              Edit Balance ({String(editingWallet.user_id).slice(0, 8)})
            </h3>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Set Exact Balance ($)</label>
              <input
                type="number"
                step="0.01"
                value={newBalance}
                onChange={(e) => setNewBalance(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Or Add / Subtract Amount (+/- $)</label>
              <input
                type="number"
                step="0.01"
                value={addAmount}
                onChange={(e) => setAddAmount(e.target.value)}
                placeholder="e.g. 50 or -10"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingWallet(null)}
                className="px-3 py-1.5 rounded-lg bg-gray-100 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveBalance}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Photo Lightbox with Top-Left Back Button */}
      {viewerImage && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex flex-col"
          onClick={() => setViewerImage(null)}
        >
          <div
            className="flex items-center justify-between px-4 py-3 bg-black/70 text-white shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setViewerImage(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition cursor-pointer"
              aria-label="Back from photo"
            >
              <ChevronLeft size={20} />
              <span>Back</span>
            </button>

            {viewerImage.caption && (
              <p className="text-xs text-gray-200 truncate max-w-[65%]">
                {viewerImage.caption}
              </p>
            )}
          </div>

          <div className="flex-1 flex items-center justify-center p-4 overflow-auto">
            <img
              src={viewerImage.url}
              alt={viewerImage.caption || 'Full size image'}
              onClick={(e) => e.stopPropagation()}
              className="max-h-full max-w-full object-contain rounded-lg shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  )
}