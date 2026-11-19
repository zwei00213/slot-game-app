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

const CHAT_TABLES = ['chat_messages', 'messages'] as const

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
  const [activeTable, setActiveTable] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [text, setText] = useState('')
  const [imagePreview, setImagePreview] = useState<string>('')
  const [sending, setSending] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const getThreadStorageKey = (mId: string, bId: string, oId: string) => {
    const mPart = mId || 'default_merchant'
    const bPart = bId || 'default_buyer'
    return `peer_chat_${mPart}_${bPart}_${oId || 'general'}`
  }

  const parseMessageAndImage = (rawVal: any, rowObj: any) => {
    const imgFromRow =
      rowObj?.image_url || rowObj?.image || rowObj?.attachment_url || ''
    let rawStr = String(rawVal ?? '')

    // Message ထဲမှာ [IMAGE_DATA]...[/IMAGE_DATA] သို့မဟုတ် [IMAGE_URL]...[/IMAGE_URL] ပါရှိရင် ခွဲထုတ်ခြင်း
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
      order_id: row.order_id ? String(row.order_id) : undefined,
      product_name: row.product_name ? String(row.product_name) : undefined,
      message: messageText || (imageUrl ? 'Sent a photo' : ''),
      image_url: imageUrl || undefined,
      created_at: String(row.created_at || new Date().toISOString()),
    }
  }

  const loadThreadMessages = useCallback(
    async (
      mId: string,
      bId: string,
      oId: string,
      preferredTable?: string | null
    ) => {
      let combined: ChatMessage[] = []

      const tablesToTry = preferredTable
        ? [preferredTable, ...CHAT_TABLES.filter((t) => t !== preferredTable)]
        : [...CHAT_TABLES]

      for (const tbl of tablesToTry) {
        const { data, error } = await supabase
          .from(tbl)
          .select('*')
          .order('created_at', { ascending: true })
          .limit(300)

        if (!error && Array.isArray(data)) {
          setActiveTable(tbl)
          const filtered = data
            .map((r) => normalizeDbRow(r, mId, bId))
            .filter((item): item is ChatMessage => {
              if (!item) return false
              const matchMerchant =
                !mId ||
                !item.merchant_id ||
                item.merchant_id === mId ||
                item.sender_id === mId
              const matchOrder =
                !oId || !item.order_id || String(item.order_id) === String(oId)
              return matchMerchant && matchOrder
            })
          combined = [...combined, ...filtered]
          break
        }
      }

      // Local fallback merge
      const storageKey = getThreadStorageKey(mId, bId, oId)
      try {
        const localMsgs: ChatMessage[] = JSON.parse(
          localStorage.getItem(storageKey) || '[]'
        )
        combined = [...combined, ...localMsgs]
      } catch {
        // ignore storage errors
      }

      if (mId) {
        const prefix = `peer_chat_${mId}_`
        try {
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i)
            if (k && k.startsWith(prefix)) {
              const parsed: ChatMessage[] = JSON.parse(
                localStorage.getItem(k) || '[]'
              )
              combined = [...combined, ...parsed]
            }
          }
        } catch {
          // ignore storage errors
        }
      }

      const uniqueMap = new Map<string, ChatMessage>()
      for (const item of combined) {
        if (item?.id) uniqueMap.set(item.id, item)
      }

      const sorted = Array.from(uniqueMap.values()).sort((a, b) =>
        String(a.created_at).localeCompare(String(b.created_at))
      )
      setMessages(sorted)
    },
    []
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

      let mId = paramMerchantId
      let bId = paramBuyerId

      if ((!mId || !bId) && paramOrderId) {
        const { data: ord } = await supabase
          .from('orders')
          .select('user_id, merchant_id')
          .eq('id', paramOrderId)
          .maybeSingle()
        if (ord) {
          if (!mId) mId = String(ord.merchant_id || '').trim()
          if (!bId) bId = String(ord.user_id || '').trim()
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

      // ဤ chat ကို ဖွင့်ကြည့်ပြီးချိန်တွင် unread count reset လုပ်ရန် timestamp မှတ်သားခြင်း
      try {
        localStorage.setItem(
          `chat_last_seen_${uid}`,
          new Date().toISOString()
        )
      } catch {
        // ignore storage error
      }

      await loadThreadMessages(mId, bId, paramOrderId)

      for (const tbl of CHAT_TABLES) {
        const ch = supabase
          .channel(`peer-chat-${tbl}-${mId}-${bId}-${paramOrderId || 'all'}`)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: tbl,
            },
            () => {
              if (isMounted) {
                loadThreadMessages(mId, bId, paramOrderId, tbl)
              }
            }
          )
          .subscribe()
        channels.push(ch)
      }

      pollTimer = setInterval(() => {
        if (isMounted) {
          loadThreadMessages(mId, bId, paramOrderId)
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
    paramChatWith,
    router,
    loadThreadMessages,
  ])

  const isCurrentUserMerchant =
    Boolean(currentUserId) &&
    (currentUserId === resolvedMerchantId || paramChatWith === 'buyer')

  const headerTitle = isCurrentUserMerchant
    ? `Buyer #${(resolvedBuyerId || 'Customer').slice(0, 6)}`
    : `Merchant #${(resolvedMerchantId || 'Store').slice(0, 6)}`

  const headerSubtitle = isCurrentUserMerchant
    ? 'Direct Merchant - Buyer Chat'
    : 'Direct Buyer - Merchant Chat'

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
        order_id: paramOrderId || undefined,
        product_name: paramProduct || undefined,
        message: trimmed || 'Sent a photo',
        image_url: imagePreview || undefined,
        created_at: new Date().toISOString(),
      }

      setMessages((prev) => [...prev, newMsg])
      setText('')
      setImagePreview('')

      const storageKey = getThreadStorageKey(
        newMsg.merchant_id,
        newMsg.buyer_id,
        paramOrderId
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
      await loadThreadMessages(
        newMsg.merchant_id,
        newMsg.buyer_id,
        paramOrderId,
        activeTable
      )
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

  return (
    <div className="min-h-screen bg-[#f5f5f5] max-w-md mx-auto font-sans shadow-xl flex flex-col">
      {/* Header */}
      <div className="bg-[#4ca600] text-white px-4 py-3 flex items-center justify-between sticky top-0 z-20 shadow-sm">
        <button
          type="button"
          onClick={() => router.back()}
          className="p-1 hover:bg-white/15 rounded-full transition cursor-pointer"
          aria-label="Back"
        >
          <ChevronLeft size={22} />
        </button>

        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center shrink-0">
            {isCurrentUserMerchant ? <User size={18} /> : <Store size={18} />}
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold truncate">{headerTitle}</h1>
            <p className="text-[11px] text-emerald-100 truncate">
              {headerSubtitle}
            </p>
          </div>
        </div>

        <div className="w-7" />
      </div>

      {/* Order Context Banner */}
      {(paramOrderId || paramProduct) && (
        <div className="bg-emerald-50 border-b border-emerald-100 px-4 py-2 text-[11px] text-emerald-900 flex items-center gap-2">
          <Package size={14} className="text-[#4ca600] shrink-0" />
          <span className="truncate">
            {paramProduct ? `Product: ${paramProduct}` : ''}
            {paramOrderId ? ` • Order #${paramOrderId.slice(0, 8)}` : ''}
          </span>
        </div>
      )}

      {/* Messages List */}
      <div className="flex-1 p-4 space-y-3 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 text-center text-xs text-gray-400 border border-gray-100 shadow-sm">
            Send a message or photo directly to {headerTitle}.
          </div>
        ) : (
          messages.map((m) => {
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
                    <img
                      src={m.image_url}
                      alt="Chat attachment"
                      className="rounded-xl max-h-60 w-auto object-contain bg-black/5"
                    />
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