'use client'
import { useState, useEffect, useRef } from 'react'
import { createClient } from '@supabase/supabase-js'
import {
  Users, Wallet, ShoppingBag, ArrowDownCircle, ArrowUpCircle,
  MessageSquare, CheckCircle, XCircle, Search, RefreshCw,
  ShieldCheck, DollarSign, LogOut, Edit3, Lock, UserCheck, Send, Settings, Image as ImageIcon, Loader2, Store, Trash2, BadgeCheck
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
  const [merchantApps, setMerchantApps] = useState<any[]>([])
  const [processingMerchantId, setProcessingMerchantId] = useState<string | null>(null)
  const [removedUserIds, setRemovedUserIds] = useState<string[]>([])

  const [shopSearch, setShopSearch] = useState('')
  const [removingShopKey, setRemovingShopKey] = useState<string | null>(null)
  const [restoringShopId, setRestoringShopId] = useState<string | null>(null)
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
      'merchant_applications',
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
        .map((s: any) => String(s.user_id).trim().toLowerCase())

      const mergedRemoved = Array.from(new Set([...activeRemoved, ...dbRemovedIds]))
      setRemovedUserIds(mergedRemoved)
      try {
        localStorage.setItem(REMOVED_SHOPS_STORAGE_KEY, JSON.stringify(mergedRemoved))
      } catch (e) {
        console.error('Error syncing removed shops storage:', e)
      }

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
          mergedRemoved
        )
      )
    } catch (err) {
      console.error('Error fetching data:', err)
    } finally {
      setLoading(false)
    }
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

  const handleRestoreShop = async (uid: string) => {
    const cleanUid = String(uid || '').trim().toLowerCase()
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
  const pendingMerchants = merchantApps.filter((m: any) => (m.status || 'pending') === 'pending')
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

  const selectedUserMessages = messages.filter((m: any) => m.user_id === selectedUserId)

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
          <div onClick={() => setActiveTab('merchants')} className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-teal-500 cursor-pointer hover:bg-teal-50 transition">
            <div className="text-xs text-gray-500 flex justify-between"><span>ကုန်သည်လျှောက်လွှာ</span><BadgeCheck size={16} className="text-teal-600" /></div>
            <div className="flex items-center justify-between mt-1">
              <div className="text-2xl font-bold text-teal-600">{pendingMerchants.length}</div>
              {pendingMerchants.length > 0 && (
                <span className="bg-teal-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-bounce">New!</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex space-x-2 overflow-x-auto bg-white p-2 rounded-xl shadow-sm">
          {[
            { id: 'overview', label: 'အားလုံးကြည့်ရန်', icon: ShieldCheck },
            { id: 'merchants', label: `ကုန်သည်အတည်ပြု (${pendingMerchants.length})`, icon: BadgeCheck, alert: pendingMerchants.length > 0 },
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

        {/* MERCHANT APPLICATIONS APPROVAL */}
        {(activeTab === 'merchants' || activeTab === 'overview') && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 bg-teal-50/50 flex justify-between items-center">
              <h2 className="font-bold text-gray-800 text-sm flex items-center gap-2">
                <BadgeCheck size={16} className="text-teal-600" />
                <span>ကုန်သည်လျှောက်လွှာများ ({merchantApps.length})</span>
              </h2>
            </div>

            {merchantApps.length === 0 ? (
              <div className="p-6 text-center text-xs text-gray-400">ကုန်သည်လျှောက်လွှာ မရှိသေးပါ။</div>
            ) : (
              <div className="divide-y divide-gray-100">
                {merchantApps.map((appRow: any) => {
                  const status = appRow.status || 'pending'
                  const isBusy = processingMerchantId === String(appRow.id)
                  return (
                    <div key={appRow.id} className="p-4 space-y-3 hover:bg-gray-50">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="w-12 h-12 rounded-full bg-gray-100 border border-gray-200 overflow-hidden flex items-center justify-center shrink-0">
                            {appRow.shop_logo_url ? (
                              <img src={appRow.shop_logo_url} alt={appRow.business_name} className="w-full h-full object-cover" />
                            ) : (
                              <Store size={18} className="text-gray-400" />
                            )}
                          </div>
                          <div className="space-y-1 text-xs">
                            <div className="font-bold text-gray-900 text-sm">{appRow.business_name}</div>
                            <div className="text-gray-600">Contact: <span className="font-medium">{appRow.contact}</span> • ID No: <span className="font-mono">{appRow.id_number}</span></div>
                            <div className="text-gray-600">Category: <span className="font-medium">{appRow.merchant_classification}</span> {appRow.invitation_code ? `• Code: ${appRow.invitation_code}` : ''}</div>
                            <div className="text-gray-500">Address: {appRow.address}</div>
                            <div className="text-[11px] text-gray-400 font-mono">User ID: {appRow.user_id}</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`text-[11px] font-bold px-2.5 py-1 rounded-full uppercase ${
                              status === 'approved'
                                ? 'bg-emerald-100 text-emerald-700'
                                : status === 'rejected'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {status}
                          </span>

                          {status !== 'approved' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleMerchantAction(appRow, 'approved')}
                              className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white text-xs px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1 transition"
                            >
                              {isBusy ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle size={13} />}
                              <span>Confirm / Approve</span>
                            </button>
                          )}

                          {status === 'pending' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleMerchantAction(appRow, 'rejected')}
                              className="bg-red-600 hover:bg-red-700 disabled:bg-gray-300 text-white text-xs px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1 transition"
                            >
                              <XCircle size={13} />
                              <span>Reject</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {(appRow.id_card_front_url || appRow.id_card_back_url) && (
                        <div className="flex flex-wrap gap-3 pt-1">
                          {appRow.id_card_front_url && (
                            <a href={appRow.id_card_front_url} target="_blank" rel="noreferrer" className="block">
                              <img
                                src={appRow.id_card_front_url}
                                alt="ID Front"
                                className="h-20 w-32 object-cover rounded-lg border border-gray-200"
                              />
                              <span className="text-[10px] text-gray-500 block mt-0.5">ID Card Front</span>
                            </a>
                          )}
                          {appRow.id_card_back_url && (
                            <a href={appRow.id_card_back_url} target="_blank" rel="noreferrer" className="block">
                              <img
                                src={appRow.id_card_back_url}
                                alt="ID Back"
                                className="h-20 w-32 object-cover rounded-lg border border-gray-200"
                              />
                              <span className="text-[10px] text-gray-500 block mt-0.5">ID Card Reverse</span>
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* DEPOSITS APPROVAL */}
        {(activeTab === 'deposits' || activeTab === 'overview') && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 bg-amber-50/50 flex justify-between items-center">
              <h2 className="font-bold text-gray-800 text-sm flex items-center gap-2">
                <ArrowDownCircle size={16} className="text-amber-600" />
                <span>ငွေသွင်း စာရင်းများ ({deposits.length})</span>
              </h2>
            </div>

            {deposits.length === 0 ? (
              <div className="p-6 text-center text-xs text-gray-400">ငွေသွင်းမှတ်တမ်း မရှိသေးပါ။</div>
            ) : (
              <div className="divide-y divide-gray-100">
                {deposits.map((dep: any) => {
                  const status = dep.status || 'pending'
                  const amount = Number(dep.amount || dep.total_amount || 0)
                  return (
                    <div
                      key={dep.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50"
                    >
                      <div className="space-y-1">
                        <div className="text-xs font-bold text-gray-800">
                          Amount: <span className="text-emerald-700">${amount.toFixed(2)}</span>
                        </div>
                        <div className="text-[11px] text-gray-500 font-mono">
                          User ID: {dep.user_id}
                        </div>
                        {dep.tx_hash && (
                          <div className="text-[11px] text-gray-400 font-mono break-all">
                            TX: {dep.tx_hash}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-full uppercase ${
                            status === 'approved'
                              ? 'bg-emerald-100 text-emerald-700'
                              : status === 'rejected'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {status}
                        </span>

                        {status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDepositAction(dep, 'approved')}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1 transition"
                            >
                              <CheckCircle size={13} />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDepositAction(dep, 'rejected')}
                              className="bg-red-600 hover:bg-red-700 text-white text-xs px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1 transition"
                            >
                              <XCircle size={13} />
                              <span>Reject</span>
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

        {/* WITHDRAWALS APPROVAL */}
        {(activeTab === 'withdrawals' || activeTab === 'overview') && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 bg-purple-50/50 flex justify-between items-center">
              <h2 className="font-bold text-gray-800 text-sm flex items-center gap-2">
                <ArrowUpCircle size={16} className="text-purple-600" />
                <span>ငွေထုတ် စာရင်းများ ({withdrawals.length})</span>
              </h2>
            </div>

            {withdrawals.length === 0 ? (
              <div className="p-6 text-center text-xs text-gray-400">ငွေထုတ်မှတ်တမ်း မရှိသေးပါ။</div>
            ) : (
              <div className="divide-y divide-gray-100">
                {withdrawals.map((wd: any) => {
                  const status = wd.status || 'pending'
                  const amount = Number(wd.amount || 0)
                  return (
                    <div
                      key={wd.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50"
                    >
                      <div className="space-y-1">
                        <div className="text-xs font-bold text-gray-800">
                          Amount: <span className="text-purple-700">${amount.toFixed(2)}</span>
                        </div>
                        <div className="text-[11px] text-gray-500 font-mono">
                          User ID: {wd.user_id}
                        </div>
                        {(wd.wallet_address || wd.address) && (
                          <div className="text-[11px] text-gray-400 font-mono break-all">
                            Address: {wd.wallet_address || wd.address}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-full uppercase ${
                            status === 'approved'
                              ? 'bg-emerald-100 text-emerald-700'
                              : status === 'rejected'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-purple-100 text-purple-700'
                          }`}
                        >
                          {status}
                        </span>

                        {status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleWithdrawalAction(wd, 'approved')}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1 transition"
                            >
                              <CheckCircle size={13} />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleWithdrawalAction(wd, 'rejected')}
                              className="bg-red-600 hover:bg-red-700 text-white text-xs px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1 transition"
                            >
                              <XCircle size={13} />
                              <span>Reject</span>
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

        {/* USERS & WALLET BALANCE */}
        {(activeTab === 'users' || activeTab === 'overview') && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 bg-blue-50/40 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
              <h2 className="font-bold text-gray-800 text-sm flex items-center gap-2">
                <Wallet size={16} className="text-blue-600" />
                <span>User လက်ကျန်ငွေများ ({filteredUserBalances.length})</span>
              </h2>
              <div className="relative w-full sm:w-64">
                <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="User ID ရှာရန်..."
                  className="w-full pl-8 pr-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {filteredUserBalances.length === 0 ? (
              <div className="p-6 text-center text-xs text-gray-400">User စာရင်း မရှိပါ။</div>
            ) : (
              <div className="divide-y divide-gray-100">
                {filteredUserBalances.map((u) => {
                  const isEditing =
                    editingWallet &&
                    String(editingWallet.user_id).toLowerCase() === String(u.user_id).toLowerCase()

                  return (
                    <div key={u.user_id} className="p-4 space-y-3 hover:bg-gray-50">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-mono font-semibold text-gray-800">
                            {u.user_id}
                          </div>
                          <div className="text-sm font-bold text-blue-700 mt-0.5">
                            ${Number(u.balance || 0).toFixed(2)}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingWallet(u)
                            setNewBalance(String(Number(u.balance || 0)))
                            setAddAmount('')
                          }}
                          className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1 self-start sm:self-auto transition"
                        >
                          <Edit3 size={13} />
                          <span>Edit Balance</span>
                        </button>
                      </div>

                      {isEditing && (
                        <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3 space-y-2.5">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                                Set Exact Balance ($)
                              </label>
                              <input
                                type="number"
                                step="any"
                                value={newBalance}
                                onChange={(e) => setNewBalance(e.target.value)}
                                className="w-full px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                                Add / Subtract Amount (+/- $)
                              </label>
                              <input
                                type="number"
                                step="any"
                                value={addAmount}
                                onChange={(e) => setAddAmount(e.target.value)}
                                placeholder="ဥပမာ 50 သို့မဟုတ် -20"
                                className="w-full px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-xs"
                              />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingWallet(null)
                                setNewBalance('')
                                setAddAmount('')
                              }}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-gray-200 text-gray-700 hover:bg-gray-300"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={handleSaveBalance}
                              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                            >
                              Save Balance
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* CUSTOMER SUPPORT CHAT */}
        {(activeTab === 'chat' || activeTab === 'overview') && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 bg-emerald-50/40 flex justify-between items-center">
              <h2 className="font-bold text-gray-800 text-sm flex items-center gap-2">
                <MessageSquare size={16} className="text-emerald-600" />
                <span>ဖောက်သည်ဝန်ဆောင်မှု Chat ({chatUserIds.length} Users)</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 min-h-[340px]">
              <div className="border-b md:border-b-0 md:border-r border-gray-100 p-3 space-y-1.5 max-h-72 md:max-h-96 overflow-y-auto">
                {chatUserIds.length === 0 ? (
                  <div className="text-xs text-gray-400 text-center py-6">မက်ဆေ့ချ် မရှိသေးပါ။</div>
                ) : (
                  chatUserIds.map((uid: any) => {
                    const unreadForUser = messages.filter(
                      (m: any) => m.user_id === uid && m.sender === 'user' && !m.is_read
                    ).length
                    const isSelected = selectedUserId === uid
                    return (
                      <button
                        key={uid}
                        type="button"
                        onClick={() => handleSelectChatUser(uid)}
                        className={`w-full text-left px-3 py-2.5 rounded-xl text-xs flex items-center justify-between transition ${
                          isSelected
                            ? 'bg-emerald-600 text-white font-semibold'
                            : 'hover:bg-gray-100 text-gray-700'
                        }`}
                      >
                        <span className="font-mono truncate">{String(uid).slice(0, 12)}...</span>
                        {unreadForUser > 0 && (
                          <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                            {unreadForUser}
                          </span>
                        )}
                      </button>
                    )
                  })
                )}
              </div>

              <div className="md:col-span-2 flex flex-col justify-between p-4">
                {!selectedUserId ? (
                  <div className="text-xs text-gray-400 text-center my-auto">User တစ်ဦးကို ရွေးချယ်ပါ။</div>
                ) : (
                  <>
                    <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1 mb-3">
                      {selectedUserMessages.map((m: any) => {
                        const isAdmin = m.sender === 'admin'
                        return (
                          <div
                            key={m.id}
                            className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                          >
                            <div
                              className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs ${
                                isAdmin
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-gray-100 text-gray-800'
                              }`}
                            >
                              {m.image_url ? (
                                <img
                                  src={m.image_url}
                                  alt="chat attachment"
                                  className="rounded-lg max-h-44 object-contain mb-1"
                                />
                              ) : null}
                              {m.message && m.message !== '[Image]' && <div>{m.message}</div>}
                            </div>
                          </div>
                        )
                      })}
                      <div ref={chatBottomRef} />
                    </div>

                    <form onSubmit={handleSendReply} className="flex items-center gap-2 pt-2 border-t border-gray-100">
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
                        className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700"
                      >
                        {isUploadingImage ? <Loader2 size={16} className="animate-spin" /> : <ImageIcon size={16} />}
                      </button>
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Reply ရိုက်ထည့်ပါ..."
                        className="flex-1 px-3.5 py-2 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-emerald-500"
                      />
                      <button
                        type="submit"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1"
                      >
                        <Send size={14} />
                        <span>Send</span>
                      </button>
                    </form>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* SHOPS MANAGEMENT (REMOVE & RESTORE SHOPS) */}
        {(activeTab === 'shops' || activeTab === 'overview') && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 bg-red-50/40 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
              <div>
                <h2 className="font-bold text-gray-800 text-sm flex items-center gap-2">
                  <Store size={16} className="text-red-600" />
                  <span>လက်ရှိ ဖွင့်လှစ်ထားသော ဆိုင်များ ({activeShopsList.length})</span>
                </h2>
              </div>
              <div className="relative w-full sm:w-64">
                <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  value={shopSearch}
                  onChange={(e) => setShopSearch(e.target.value)}
                  placeholder="ဆိုင်အမည် သို့မဟုတ် User ID ရှာရန်..."
                  className="w-full pl-8 pr-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {filteredShops.length === 0 ? (
              <div className="p-6 text-center text-xs text-gray-400">ဖယ်ရှားရန် ဆိုင်မရှိပါ။</div>
            ) : (
              <div className="divide-y divide-gray-100">
                {filteredShops.map((shop: any) => {
                  const rowKey = String(shop.key || shop.id || shop.user_id)
                  const isBusy = removingShopKey === rowKey
                  return (
                    <div key={rowKey} className="p-4 flex items-center justify-between gap-3 hover:bg-gray-50">
                      <div>
                        <div className="font-bold text-gray-800 text-xs">{shop.shop_name}</div>
                        <div className="text-[11px] text-gray-500 font-mono">User ID: {shop.user_id}</div>
                      </div>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleRemoveShop(shop)}
                        className="bg-red-600 hover:bg-red-700 disabled:bg-gray-300 text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
                      >
                        {isBusy ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                        <span>{isBusy ? 'Removing...' : 'Remove'}</span>
                      </button>
                    </div>
                  )
                })}
              </div>
            )}

            {/* REMOVED SHOPS HISTORY & RESTORE */}
            <div className="p-5 border-t border-gray-200 bg-gray-50/70">
              <h3 className="font-bold text-gray-800 text-sm mb-3">
                Remove လုပ်ထားသော ဆိုင်မှတ်တမ်းများ ({removedUserIds.length})
              </h3>
              {removedUserIds.length === 0 ? (
                <p className="text-xs text-gray-400">Remove လုပ်ထားသော ဆိုင်မှတ်တမ်း မရှိသေးပါ။</p>
              ) : (
                <div className="space-y-2">
                  {removedUserIds.map((uid) => {
                    const isRestoring = restoringShopId === uid
                    return (
                      <div
                        key={uid}
                        className="flex items-center justify-between bg-white p-3 rounded-xl border border-gray-200"
                      >
                        <div>
                          <div className="text-xs font-bold text-gray-800">
                            Shop ({uid.slice(0, 8)})
                          </div>
                          <div className="text-[11px] text-gray-500 font-mono">{uid}</div>
                        </div>
                        <button
                          type="button"
                          disabled={isRestoring}
                          onClick={() => handleRestoreShop(uid)}
                          className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white text-xs px-3.5 py-1.5 rounded-lg font-semibold transition"
                        >
                          {isRestoring ? 'Restoring...' : 'Restore (ပြန်ဖွင့်ရန်)'}
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ORDERS CONTROL */}
        {(activeTab === 'orders' || activeTab === 'overview') && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 flex justify-between items-center">
              <h2 className="font-bold text-gray-800 text-sm flex items-center gap-2">
                <ShoppingBag size={16} className="text-emerald-600" />
                <span>အော်ဒါများ ({orders.length})</span>
              </h2>
            </div>

            {orders.length === 0 ? (
              <div className="p-6 text-center text-xs text-gray-400">အော်ဒါမှတ်တမ်း မရှိသေးပါ။</div>
            ) : (
              <div className="divide-y divide-gray-100">
                {orders.map((ord: any) => (
                  <div
                    key={ord.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50"
                  >
                    <div>
                      <div className="text-xs font-bold text-gray-800">
                        Order #{String(ord.id).slice(0, 8)} — ${Number(ord.total_amount || ord.amount || 0).toFixed(2)}
                      </div>
                      <div className="text-[11px] text-gray-500 font-mono">User ID: {ord.user_id}</div>
                    </div>

                    <select
                      value={ord.status || 'pending'}
                      onChange={(e) => handleOrderStatusChange(ord.id, e.target.value)}
                      className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-semibold bg-white"
                    >
                      <option value="pending">pending</option>
                      <option value="payment">payment</option>
                      <option value="shipment">shipment</option>
                      <option value="delivery">delivery</option>
                      <option value="completed">completed</option>
                      <option value="refund">refund</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ADMIN SETTINGS */}
        {(activeTab === 'settings' || activeTab === 'overview') && (
          <div className="bg-white rounded-xl shadow-sm p-5 space-y-4">
            <h2 className="font-bold text-gray-800 text-sm flex items-center gap-2">
              <Settings size={16} className="text-gray-700" />
              <span>Admin ဆက်တင်များ</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Deposit Wallet Address</label>
                <input
                  type="text"
                  value={depositAddress}
                  onChange={(e) => setDepositAddress(e.target.value)}
                  className="w-full px-3.5 py-2 border border-gray-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Minimum Deposit ($)</label>
                <input
                  type="number"
                  value={minDeposit}
                  onChange={(e) => setMinDeposit(e.target.value)}
                  className="w-full px-3.5 py-2 border border-gray-200 rounded-xl text-xs"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => alert('ဆက်တင်များကို သိမ်းဆည်းပြီးပါပြီ။')}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 rounded-xl"
            >
              Save Settings
            </button>
          </div>
        )}
      </div>
    </div>
  )
}