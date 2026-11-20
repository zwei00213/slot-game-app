'use client'

import { useState, useEffect, useCallback, useRef, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import {
  ChevronLeft,
  Send,
  Store,
  User,
  Package,
  Copy,
  Check,
  ImagePlus,
  X,
  Users,
} from 'lucide-react'

interface ChatMessage {
  id: string
  merchant_id: string
  buyer_id: string
  sender_id: string
  sender_role: 'merchant' | 'buyer'
  order_id?: string
  product_name?: string
  message: string
  image_url?: string
  created_at: string
}

interface ThreadSummary {
  key: string
  peerId: string
  peerRole: 'merchant' | 'buyer'
  merchantId: string
  buyerId: string
  orderId?: string
  productName?: string
  lastMessage: string
  lastTime: string
  unreadCount: number
  messageIds: string[]
}

const CHAT_TABLES = ['chat_messages', 'messages'] as const
const MESSAGE_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours

function isWithin24Hours(createdAt?: string): boolean {
  if (!createdAt) return true
  const ts = Date.parse(String(createdAt))
  if (Number.isNaN(ts)) return true
  return Date.now() - ts < MESSAGE_TTL_MS
}

function MerchantBuyerChatContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const paramMerchantId = (searchParams.get('merchantId') || '').trim()
  const paramBuyerId = (searchParams.get('buyerId') || '').trim()
  const paramOrderId = (searchParams.get('orderId') || '').trim()
  const paramProduct = (searchParams.get('product') || '').trim()
  const paramChatWith = (searchParams.get('chatWith') || '').trim()

  const [currentUserId, setCurrentUserId] = useState<string>('')
  const [resolvedMerchantId, setResolvedMerchantId] =
    useState<string>(paramMerchantId)
  const [resolvedBuyerId, setResolvedBuyerId] = useState<string>(paramBuyerId)
  const [selectedOrderId, setSelectedOrderId] = useState<string>(paramOrderId)
  const [selectedProduct, setSelectedProduct] = useState<string>(paramProduct)
  const [activeTable, setActiveTable] = useState<string | null>(null)
  const [allMessages, setAllMessages] = useState<ChatMessage[]>([])
  const [readMsgIds, setReadMsgIds] = useState<Set<string>>(new Set())
  const [showThreadList, setShowThreadList] = useState<boolean>(
    !paramMerchantId && !paramBuyerId && !paramOrderId
  )
  const [text, setText] = useState('')
  const [imagePreview, setImagePreview] = useState<string>('')
  const [viewerImage, setViewerImage] = useState<{
    url: string
    caption?: string
  } | null>(null)
  const [sending, setSending] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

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

  const getReadStorageKey = (uid: string) => `read_chat_msg_ids_${uid}`

  const loadReadIds = useCallback((uid: string): Set<string> => {
    if (!uid) return new Set()
    try {
      const parsed = JSON.parse(
        localStorage.getItem(getReadStorageKey(uid)) || '[]'
      )
      if (Array.isArray(parsed)) {
        return new Set(parsed.map((x) => String(x)))
      }
    } catch {
      // ignore storage error
    }
    return new Set()
  }, [])

  const markMessageIdsAsRead = useCallback(
    (uid: string, ids: string[]) => {
      if (!uid || ids.length === 0) return
      setReadMsgIds((prev) => {
        const next = new Set(prev)
        ids.forEach((id) => {
          if (id) next.add(String(id))
        })
        try {
          localStorage.setItem(
            getReadStorageKey(uid),
            JSON.stringify(Array.from(next))
          )
          localStorage.setItem(
            `chat_last_seen_${uid}`,
            new Date().toISOString()
          )
        } catch {
          // ignore storage error
        }
        return next
      })
    },
    []
  )

  const getThreadStorageKey = (mId: string, bId: string, oId: string) => {
    const mPart = mId || 'default_merchant'
    const bPart = bId || 'default_buyer'
    return `peer_chat_${mPart}_${bPart}_${oId || 'general'}`
  }

  const pruneExpiredLocalMessages = useCallback(() => {
    try {
      const keysToRemove: string[] = []
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)
        if (k && k.startsWith('peer_chat_')) {
          const parsed: ChatMessage[] = JSON.parse(
            localStorage.getItem(k) || '[]'
          )
          if (Array.isArray(parsed)) {
            const valid = parsed.filter(
              (m) => m && isWithin24Hours(m.created_at)
            )
            if (valid.length === 0) {
              keysToRemove.push(k)
            } else if (valid.length !== parsed.length) {
              localStorage.setItem(k, JSON.stringify(valid))
            }
          }
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k))
    } catch {
      // ignore storage error
    }
  }, [])

  const deleteExpiredDbMessages = useCallback(
    async (preferredTable?: string | null) => {
      const cutoffIso = new Date(Date.now() - MESSAGE_TTL_MS).toISOString()
      const tablesToTry = preferredTable
        ? [preferredTable, ...CHAT_TABLES.filter((t) => t !== preferredTable)]
        : [...CHAT_TABLES]

      for (const tbl of tablesToTry) {
        await supabase.from(tbl).delete().lt('created_at', cutoffIso)
      }
    },
    []
  )

  const parseMessageAndImage = (rawVal: any, rowObj: any) => {
    const imgFromRow =
      rowObj?.image_url || rowObj?.image || rowObj?.attachment_url || ''
    const rawStr = String(rawVal ?? '')

    const dataTagMatch = rawStr.match(/\[IMAGE_DATA\]([\s\S]*?)\[\/IMAGE_DATA\]/)
    if (dataTagMatch && dataTagMatch[1]) {
      const cleanText = rawStr
        .replace(/\[IMAGE_DATA\][\s\S]*?\[\/IMAGE_DATA\]/g, '')
        .trim()
      return {
        messageText: cleanText,
        imageUrl: dataTagMatch[1].trim(),
      }
    }

    const urlTagMatch = rawStr.match(/\[IMAGE_URL\]([\s\S]*?)\[\/IMAGE_URL\]/)
    if (urlTagMatch && urlTagMatch[1]) {
      const cleanText = rawStr
        .replace(/\[IMAGE_URL\][\s\S]*?\[\/IMAGE_URL\]/g, '')
        .trim()
      return {
        messageText: cleanText,
        imageUrl: urlTagMatch[1].trim(),
      }
    }

    return {
      messageText: rawStr.trim(),
      imageUrl: imgFromRow ? String(imgFromRow) : '',
    }
  }

  const normalizeDbRow = (
    row: any,
    fallbackMerchantId: string,
    fallbackBuyerId: string
  ): ChatMessage | null => {
    if (!row) return null
    const rawMsg =
      row.message ?? row.content ?? row.text ?? row.body ?? row.msg ?? ''
    const { messageText, imageUrl } = parseMessageAndImage(rawMsg, row)

    if (!messageText && !imageUrl) return null

    const mId = String(
      row.merchant_id ||
        (String(row.sender_role || '').toLowerCase() === 'buyer'
          ? row.receiver_id
          : '') ||
        fallbackMerchantId ||
        ''
    ).trim()
    const bId = String(
      row.buyer_id ||
        (String(row.sender_role || '').toLowerCase() === 'merchant'
          ? row.receiver_id
          : '') ||
        fallbackBuyerId ||
        ''
    ).trim()
    const sId = String(row.sender_id || row.user_id || '').trim()
    const roleVal: 'merchant' | 'buyer' =
      String(row.sender_role || '').toLowerCase() === 'merchant' ||
      (sId && mId && sId === mId)
        ? 'merchant'
        : 'buyer'

    return {
      id: String(row.id || `${Date.now()}_${Math.random()}`),
      merchant_id: mId,
      buyer_id: bId,
      sender_id: sId,
      sender_role: roleVal,
      order_id: row.order_id ? String(row.order_id).trim() : undefined,
      product_name: row.product_name ? String(row.product_name).trim() : undefined,
      message: messageText || (imageUrl ? 'Sent a photo' : ''),
      image_url: imageUrl || undefined,
      created_at: String(row.created_at || new Date().toISOString()),
    }
  }

  const loadAllUserMessages = useCallback(
    async (uid: string, preferredTable?: string | null) => {
      pruneExpiredLocalMessages()
      await deleteExpiredDbMessages(preferredTable)

      let combined: ChatMessage[] = []

      const tablesToTry = preferredTable
        ? [preferredTable, ...CHAT_TABLES.filter((t) => t !== preferredTable)]
        : [...CHAT_TABLES]

      for (const tbl of tablesToTry) {
        const { data, error } = await supabase
          .from(tbl)
          .select('*')
          .order('created_at', { ascending: true })
          .limit(400)

        if (!error && Array.isArray(data)) {
          setActiveTable(tbl)
          const parsedRows = data
            .map((r) => normalizeDbRow(r, '', ''))
            .filter((item): item is ChatMessage => {
              if (!item) return false
              if (!isWithin24Hours(item.created_at)) return false
              return (
                item.merchant_id === uid ||
                item.buyer_id === uid ||
                item.sender_id === uid
              )
            })
          combined = [...combined, ...parsedRows]
          break
        }
      }

      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i)
          if (k && k.startsWith('peer_chat_')) {
            const parsed: ChatMessage[] = JSON.parse(
              localStorage.getItem(k) || '[]'
            )
            if (Array.isArray(parsed)) {
              parsed.forEach((m) => {
                if (
                  m &&
                  isWithin24Hours(m.created_at) &&
                  (m.merchant_id === uid ||
                    m.buyer_id === uid ||
                    m.sender_id === uid)
                ) {
                  combined.push(m)
                }
              })
            }
          }
        }
      } catch {
        // ignore storage errors
      }

      const uniqueMap = new Map<string, ChatMessage>()
      for (const item of combined) {
        if (item?.id && isWithin24Hours(item.created_at)) {
          uniqueMap.set(item.id, item)
        }
      }

      const sorted = Array.from(uniqueMap.values()).sort((a, b) =>
        String(a.created_at).localeCompare(String(b.created_at))
      )
      setAllMessages(sorted)
    },
    [pruneExpiredLocalMessages, deleteExpiredDbMessages]
  )

  useEffect(() => {
    let isMounted = true
    const channels: ReturnType<typeof supabase.channel>[] = []
    let pollTimer: ReturnType<typeof setInterval> | null = null

    async function initChat() {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      const uid = session?.user?.id || ''
      if (!uid) {
        router.push('/login')
        return
      }
      if (!isMounted) return
      setCurrentUserId(uid)
      setReadMsgIds(loadReadIds(uid))

      let mId = paramMerchantId
      let bId = paramBuyerId

      if ((!mId || !bId) && paramOrderId) {
        const { data: ord } = await supabase
          .from('orders')
          .select('user_id, merchant_id, product_name')
          .eq('id', paramOrderId)
          .maybeSingle()
        if (ord) {
          if (!mId) mId = String(ord.merchant_id || '').trim()
          if (!bId) bId = String(ord.user_id || '').trim()
          if (!selectedProduct && ord.product_name) {
            setSelectedProduct(String(ord.product_name))
          }
        }
      }

      if (!bId && paramChatWith === 'buyer' && uid !== mId) {
        bId = uid
      }
      if (!mId && paramChatWith === 'merchant' && uid !== bId) {
        mId = uid
      }

      if (!mId) mId = uid
      if (!bId) bId = uid

      if (!isMounted) return
      setResolvedMerchantId(mId)
      setResolvedBuyerId(bId)

      try {
        localStorage.setItem(
          `chat_last_seen_${uid}`,
          new Date().toISOString()
        )
      } catch {
        // ignore storage error
      }

      await loadAllUserMessages(uid)

      for (const tbl of CHAT_TABLES) {
        const ch = supabase
          .channel(`peer-inbox-${tbl}-${uid}`)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: tbl,
            },
            () => {
              if (isMounted) {
                loadAllUserMessages(uid, tbl)
              }
            }
          )
          .subscribe()
        channels.push(ch)
      }

      pollTimer = setInterval(() => {
        if (isMounted) {
          loadAllUserMessages(uid)
        }
      }, 2500)
    }

    initChat()

    return () => {
      isMounted = false
      if (pollTimer) clearInterval(pollTimer)
      channels.forEach((ch) => supabase.removeChannel(ch))
    }
  }, [
    paramMerchantId,
    paramBuyerId,
    paramOrderId,
    paramProduct,
    paramChatWith,
    selectedProduct,
    router,
    loadAllUserMessages,
    loadReadIds,
  ])

  const doesMessageBelongToActiveThread = useCallback(
    (m: ChatMessage): boolean => {
      if (!isWithin24Hours(m.created_at)) return false

      const msgMerchant = String(m.merchant_id || '').trim()
      const msgBuyer = String(m.buyer_id || '').trim()
      const msgSender = String(m.sender_id || '').trim()
      const msgOrder = String(m.order_id || '').trim()

      const targetMerchant = String(resolvedMerchantId || '').trim()
      const targetBuyer = String(resolvedBuyerId || '').trim()
      const targetOrder = String(selectedOrderId || '').trim()

      if (targetMerchant && msgMerchant && msgMerchant !== targetMerchant) {
        return false
      }

      if (targetBuyer && targetBuyer !== targetMerchant) {
        const sameBuyer =
          (msgBuyer && msgBuyer === targetBuyer) ||
          (!msgBuyer && msgSender === targetBuyer)
        if (!sameBuyer) {
          return false
        }
      }

      if (targetOrder) {
        if (msgOrder && msgOrder !== targetOrder) {
          return false
        }
      }

      return true
    },
    [resolvedMerchantId, resolvedBuyerId, selectedOrderId]
  )

  const threadSummaries: ThreadSummary[] = (() => {
    const map = new Map<string, ThreadSummary>()
    for (const m of allMessages) {
      if (!isWithin24Hours(m.created_at)) continue

      const mId = String(m.merchant_id || '').trim()
      const bId = String(m.buyer_id || '').trim()
      const peerIsMerchant = Boolean(mId && mId !== currentUserId)
      const peerId = peerIsMerchant
        ? mId
        : bId && bId !== currentUserId
        ? bId
        : m.sender_id || 'peer'
      const peerRole: 'merchant' | 'buyer' = peerIsMerchant
        ? 'merchant'
        : 'buyer'
      const threadKey = `${mId || 'm'}_${bId || 'b'}_${m.order_id || 'all'}`

      const isIncoming =
        Boolean(m.sender_id) &&
        m.sender_id !== currentUserId &&
        !readMsgIds.has(String(m.id))

      const existing = map.get(threadKey)

      if (!existing) {
        map.set(threadKey, {
          key: threadKey,
          peerId,
          peerRole,
          merchantId: mId || (peerRole === 'merchant' ? peerId : currentUserId),
          buyerId: bId || (peerRole === 'buyer' ? peerId : currentUserId),
          orderId: m.order_id,
          productName: m.product_name,
          lastMessage: m.image_url && !m.message ? '[Photo]' : m.message,
          lastTime: m.created_at,
          unreadCount: isIncoming ? 1 : 0,
          messageIds: [String(m.id)],
        })
      } else {
        existing.lastMessage =
          m.image_url && !m.message ? '[Photo]' : m.message
        existing.lastTime = m.created_at
        if (m.product_name) existing.productName = m.product_name
        if (m.order_id) existing.orderId = m.order_id
        if (isIncoming) existing.unreadCount += 1
        existing.messageIds.push(String(m.id))
      }
    }

    return Array.from(map.values()).sort((a, b) =>
      String(b.lastTime).localeCompare(String(a.lastTime))
    )
  })()

  useEffect(() => {
    if (!currentUserId || showThreadList || allMessages.length === 0) return

    const matchingIds = allMessages
      .filter((m) => doesMessageBelongToActiveThread(m))
      .map((m) => String(m.id))
      .filter((id) => Boolean(id) && !readMsgIds.has(id))

    if (matchingIds.length > 0) {
      markMessageIdsAsRead(currentUserId, matchingIds)
    }
  }, [
    currentUserId,
    showThreadList,
    allMessages,
    doesMessageBelongToActiveThread,
    readMsgIds,
    markMessageIdsAsRead,
  ])

  const activeThreadMessages = allMessages.filter((m) =>
    doesMessageBelongToActiveThread(m)
  )

  const isCurrentUserMerchant =
    Boolean(currentUserId) &&
    (currentUserId === resolvedMerchantId || paramChatWith === 'buyer')

  const activePeerId = isCurrentUserMerchant
    ? resolvedBuyerId
    : resolvedMerchantId

  const headerTitle =
    activePeerId && activePeerId !== currentUserId
      ? `${isCurrentUserMerchant ? 'Buyer' : 'Merchant'} #${activePeerId.slice(0, 6)}`
      : 'Messages'

  const headerSubtitle =
    activePeerId && activePeerId !== currentUserId
      ? isCurrentUserMerchant
        ? 'Direct Merchant - Buyer Chat (24h auto-delete)'
        : 'Direct Buyer - Merchant Chat (24h auto-delete)'
      : `${threadSummaries.length} conversation(s) • Auto-delete 24h`

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const img = new window.Image()
      img.onload = () => {
        const maxWidth = 900
        const scale = img.width > maxWidth ? maxWidth / img.width : 1
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(img.width * scale))
        canvas.height = Math.max(1, Math.round(img.height * scale))
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.72)
          setImagePreview(compressedDataUrl)
        } else {
          setImagePreview(String(reader.result || ''))
        }
      }
      img.src = String(reader.result || '')
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const insertIntoSupabaseChat = async (
    msg: ChatMessage
  ): Promise<boolean> => {
    const tablesToTry = activeTable
      ? [activeTable, ...CHAT_TABLES.filter((t) => t !== activeTable)]
      : [...CHAT_TABLES]

    const encodedMessage = msg.image_url
      ? `${msg.message ? `${msg.message}\n` : ''}[IMAGE_DATA]${msg.image_url}[/IMAGE_DATA]`
      : msg.message

    for (const tbl of tablesToTry) {
      const payloads: Record<string, any>[] = [
        {
          id: msg.id,
          merchant_id: msg.merchant_id || null,
          buyer_id: msg.buyer_id || null,
          sender_id: msg.sender_id,
          sender_role: msg.sender_role,
          order_id: msg.order_id || null,
          product_name: msg.product_name || null,
          message: encodedMessage,
          created_at: msg.created_at,
        },
        {
          id: msg.id,
          sender_id: msg.sender_id,
          receiver_id:
            msg.sender_role === 'merchant' ? msg.buyer_id : msg.merchant_id,
          message: encodedMessage,
          created_at: msg.created_at,
        },
      ]

      for (const payload of payloads) {
        const { error } = await supabase.from(tbl).insert(payload)
        if (!error) {
          setActiveTable(tbl)
          return true
        }
      }
    }
    return false
  }

  const handleSendMessage = async () => {
    const trimmed = text.trim()
    if ((!trimmed && !imagePreview) || !currentUserId || sending) return

    setSending(true)
    try {
      const senderRole: 'merchant' | 'buyer' = isCurrentUserMerchant
        ? 'merchant'
        : 'buyer'
      const newMsg: ChatMessage = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        merchant_id: resolvedMerchantId || currentUserId,
        buyer_id: resolvedBuyerId || currentUserId,
        sender_id: currentUserId,
        sender_role: senderRole,
        order_id: selectedOrderId || undefined,
        product_name: selectedProduct || undefined,
        message: trimmed || 'Sent a photo',
        image_url: imagePreview || undefined,
        created_at: new Date().toISOString(),
      }

      setAllMessages((prev) => [...prev, newMsg])
      markMessageIdsAsRead(currentUserId, [newMsg.id])
      setText('')
      setImagePreview('')

      const storageKey = getThreadStorageKey(
        newMsg.merchant_id,
        newMsg.buyer_id,
        selectedOrderId
      )
      try {
        const existing: ChatMessage[] = JSON.parse(
          localStorage.getItem(storageKey) || '[]'
        )
        localStorage.setItem(storageKey, JSON.stringify([...existing, newMsg]))
      } catch {
        // ignore storage error
      }

      await insertIntoSupabaseChat(newMsg)
      await loadAllUserMessages(currentUserId, activeTable)
    } finally {
      setSending(false)
    }
  }

  const handleCopy = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.message)
      setCopiedId(msg.id)
      setTimeout(() => setCopiedId(null), 1500)
    } catch {
      // ignore clipboard errors
    }
  }

  const handleSelectThread = (thread: ThreadSummary) => {
    if (currentUserId && thread.messageIds.length > 0) {
      markMessageIdsAsRead(currentUserId, thread.messageIds)
    }
    setResolvedMerchantId(thread.merchantId)
    setResolvedBuyerId(thread.buyerId)
    setSelectedOrderId(thread.orderId || '')
    setSelectedProduct(thread.productName || '')
    setShowThreadList(false)
  }

  return (
    <div className="min-h-screen bg-[#f5f5f5] max-w-md mx-auto font-sans shadow-xl flex flex-col">
      {/* Header */}
      <div className="bg-[#4ca600] text-white px-4 py-3 flex items-center justify-between sticky top-0 z-20 shadow-sm">
        <button
          type="button"
          onClick={() => {
            if (!showThreadList && threadSummaries.length > 0) {
              setShowThreadList(true)
            } else {
              router.back()
            }
          }}
          className="p-1 hover:bg-white/15 rounded-full transition cursor-pointer"
          aria-label="Back"
        >
          <ChevronLeft size={22} />
        </button>

        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center shrink-0">
            {showThreadList ? (
              <Users size={18} />
            ) : isCurrentUserMerchant ? (
              <User size={18} />
            ) : (
              <Store size={18} />
            )}
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold truncate">{headerTitle}</h1>
            <p className="text-[11px] text-emerald-100 truncate">
              {headerSubtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowThreadList((prev) => !prev)}
          className="text-xs font-semibold bg-white/20 hover:bg-white/30 px-2.5 py-1 rounded-full cursor-pointer"
        >
          {showThreadList ? 'Chat' : `List (${threadSummaries.length})`}
        </button>
      </div>

      {/* Order Context Banner */}
      {(selectedOrderId || selectedProduct) && !showThreadList && (
        <div className="bg-emerald-50 border-b border-emerald-100 px-4 py-2 text-[11px] text-emerald-900 flex items-center gap-2">
          <Package size={14} className="text-[#4ca600] shrink-0" />
          <span className="truncate">
            {selectedProduct ? `Product: ${selectedProduct}` : ''}
            {selectedOrderId ? ` • Order #${selectedOrderId.slice(0, 8)}` : ''}
          </span>
        </div>
      )}

      {/* Thread List View */}
      {showThreadList ? (
        <div className="flex-1 p-3 space-y-2.5 overflow-y-auto">
          {threadSummaries.length === 0 ? (
            <div className="bg-white rounded-2xl p-6 text-center text-xs text-gray-400 border border-gray-100 shadow-sm">
              No message records within the last 24 hours.
            </div>
          ) : (
            threadSummaries.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => handleSelectThread(t)}
                className="w-full text-left bg-white hover:bg-emerald-50/40 rounded-2xl p-3.5 shadow-sm border border-gray-100 flex items-center justify-between gap-3 transition cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-900 truncate">
                      {t.peerRole === 'merchant' ? 'Merchant' : 'Buyer'} #
                      {t.peerId.slice(0, 6)}
                    </span>
                    {t.productName && (
                      <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full truncate max-w-[140px]">
                        {t.productName}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 truncate mt-1">
                    {t.lastMessage}
                  </p>
                </div>

                <div className="flex flex-col items-end shrink-0 gap-1">
                  <span className="text-[10px] text-gray-400">
                    {new Date(t.lastTime).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  {t.unreadCount > 0 && (
                    <span className="bg-red-500 text-white text-[10px] font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center">
                      {t.unreadCount}
                    </span>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      ) : (
        <>
          {/* Messages List */}
          <div className="flex-1 p-4 space-y-3 overflow-y-auto">
            {activeThreadMessages.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 text-center text-xs text-gray-400 border border-gray-100 shadow-sm">
                Send a message or photo directly to {headerTitle}. Messages are
                auto-deleted after 24 hours.
              </div>
            ) : (
              activeThreadMessages.map((m) => {
                const isMine = m.sender_id === currentUserId
                const timeLabel = new Date(m.created_at).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })

                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${
                      isMine ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs shadow-sm break-words space-y-2 ${
                        isMine
                          ? 'bg-[#4ca600] text-white rounded-br-sm'
                          : 'bg-white text-gray-800 border border-gray-100 rounded-bl-sm'
                      }`}
                    >
                      {m.image_url && (
                        <button
                          type="button"
                          onClick={() =>
                            setViewerImage({
                              url: m.image_url!,
                              caption: m.message,
                            })
                          }
                          className="block text-left cursor-pointer group focus:outline-none"
                          aria-label="View full photo"
                        >
                          <img
                            src={m.image_url}
                            alt="Chat attachment"
                            className="rounded-xl max-h-60 w-auto object-contain bg-black/5 group-hover:opacity-95 transition"
                          />
                        </button>
                      )}
                      {m.message && <p>{m.message}</p>}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[10px] text-gray-400 px-1">
                      <span>{timeLabel}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(m)}
                        className="inline-flex items-center gap-0.5 hover:text-gray-600 cursor-pointer"
                      >
                        {copiedId === m.id ? (
                          <>
                            <Check size={11} className="text-emerald-600" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy size={11} />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Selected Photo Preview */}
          {imagePreview && (
            <div className="bg-white border-t border-gray-200 px-3 py-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="w-12 h-12 rounded-lg object-cover border border-gray-200"
                />
                <span className="text-xs text-gray-600 font-medium">
                  Photo ready to send
                </span>
              </div>
              <button
                type="button"
                onClick={() => setImagePreview('')}
                className="p-1.5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 cursor-pointer"
                aria-label="Remove photo"
              >
                <X size={15} />
              </button>
            </div>
          )}

          {/* Input Box */}
          <div className="bg-white border-t border-gray-200 p-3 flex items-center gap-2 sticky bottom-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center transition cursor-pointer shrink-0"
              aria-label="Attach photo"
            >
              <ImagePlus size={18} />
            </button>

            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleSendMessage()
                }
              }}
              placeholder="Type a message..."
              className="flex-1 bg-gray-100 rounded-full px-4 py-2.5 text-xs text-gray-800 outline-none focus:ring-2 focus:ring-[#4ca600]"
            />
            <button
              type="button"
              onClick={handleSendMessage}
              disabled={(!text.trim() && !imagePreview) || sending}
              className="w-10 h-10 rounded-full bg-[#4ca600] hover:bg-[#3f8a00] disabled:bg-gray-300 text-white flex items-center justify-center transition cursor-pointer shrink-0"
              aria-label="Send message"
            >
              <Send size={16} />
            </button>
          </div>
        </>
      )}

      {/* Full-Screen Photo Lightbox with Top-Left Back Arrow */}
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
              alt={viewerImage.caption || 'Full size chat photo'}
              onClick={(e) => e.stopPropagation()}
              className="max-h-full max-w-full object-contain rounded-lg shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default function MerchantBuyerChatPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f5f5f5] flex items-center justify-center text-xs text-gray-500">
          Loading chat...
        </div>
      }
    >
      <MerchantBuyerChatContent />
    </Suspense>
  )
}