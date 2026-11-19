'use client'

import { useState, useEffect, Suspense } from 'react'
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
  created_at: string
}

function MerchantBuyerChatContent() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const paramMerchantId = (searchParams.get('merchantId') || '').trim()
  const paramBuyerId = (searchParams.get('buyerId') || '').trim()
  const paramOrderId = (searchParams.get('orderId') || '').trim()
  const paramProduct = (searchParams.get('product') || '').trim()
  const paramChatWith = (searchParams.get('chatWith') || '').trim()

  const [currentUserId, setCurrentUserId] = useState<string>('')
  const [resolvedMerchantId, setResolvedMerchantId] =
    useState<string>(paramMerchantId)
  const [resolvedBuyerId, setResolvedBuyerId] = useState<string>(paramBuyerId)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const getThreadStorageKey = (mId: string, bId: string, oId: string) => {
    const mPart = mId || 'default_merchant'
    const bPart = bId || 'default_buyer'
    return `peer_chat_${mPart}_${bPart}_${oId || 'general'}`
  }

  const loadThreadMessages = async (
    mId: string,
    bId: string,
    oId: string
  ) => {
    const storageKey = getThreadStorageKey(mId, bId, oId)
    let localMsgs: ChatMessage[] = []
    try {
      localMsgs = JSON.parse(localStorage.getItem(storageKey) || '[]')
    } catch {
      localMsgs = []
    }

    // Merchant account ထဲက ဝင်ကြည့်နေချိန်မှာ ဒီ merchantId နဲ့ သက်ဆိုင်သော message များအားလုံးကိုပါ ပေါင်းဆွဲထုတ်ခြင်း
    if (mId) {
      const prefix = `peer_chat_${mId}_`
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i)
          if (k && k.startsWith(prefix)) {
            const parsed: ChatMessage[] = JSON.parse(
              localStorage.getItem(k) || '[]'
            )
            localMsgs = [...localMsgs, ...parsed]
          }
        }
      } catch {
        // ignore storage errors
      }
    }

    const uniqueMap = new Map<string, ChatMessage>()
    for (const item of localMsgs) {
      if (item?.id) uniqueMap.set(item.id, item)
    }

    const sorted = Array.from(uniqueMap.values()).sort((a, b) =>
      String(a.created_at).localeCompare(String(b.created_at))
    )
    setMessages(sorted)
  }

  useEffect(() => {
    async function initChat() {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      const uid = session?.user?.id || ''
      if (!uid) {
        router.push('/login')
        return
      }
      setCurrentUserId(uid)

      let mId = paramMerchantId
      let bId = paramBuyerId

      if (!mId && paramOrderId) {
        const { data: ord } = await supabase
          .from('orders')
          .select('user_id, merchant_id')
          .eq('id', paramOrderId)
          .maybeSingle()
        if (ord) {
          mId = String(ord.merchant_id || '').trim()
          bId = String(ord.user_id || '').trim()
        }
      }

      if (!mId) mId = uid
      if (!bId) bId = uid

      setResolvedMerchantId(mId)
      setResolvedBuyerId(bId)
      await loadThreadMessages(mId, bId, paramOrderId)
    }

    initChat()
  }, [paramMerchantId, paramBuyerId, paramOrderId, router])

  const isCurrentUserMerchant =
    Boolean(currentUserId) &&
    (currentUserId === resolvedMerchantId || paramChatWith === 'buyer')

  const headerTitle = isCurrentUserMerchant
    ? `Buyer #${(resolvedBuyerId || 'Customer').slice(0, 6)}`
    : `Merchant #${(resolvedMerchantId || 'Store').slice(0, 6)}`

  const headerSubtitle = isCurrentUserMerchant
    ? 'Direct Merchant - Buyer Chat'
    : 'Direct Buyer - Merchant Chat'

  const handleSendMessage = async () => {
    const trimmed = text.trim()
    if (!trimmed || !currentUserId || sending) return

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
        message: trimmed,
        created_at: new Date().toISOString(),
      }

      const storageKey = getThreadStorageKey(
        newMsg.merchant_id,
        newMsg.buyer_id,
        paramOrderId
      )
      let existing: ChatMessage[] = []
      try {
        existing = JSON.parse(localStorage.getItem(storageKey) || '[]')
      } catch {
        existing = []
      }
      const nextList = [...existing, newMsg]
      try {
        localStorage.setItem(storageKey, JSON.stringify(nextList))
      } catch {
        // ignore storage error
      }

      setMessages((prev) => [...prev, newMsg])
      setText('')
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
            Send a message directly to {headerTitle}. Messages appear in the
            merchant account.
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
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs shadow-sm break-words ${
                    isMine
                      ? 'bg-[#4ca600] text-white rounded-br-sm'
                      : 'bg-white text-gray-800 border border-gray-100 rounded-bl-sm'
                  }`}
                >
                  {m.message}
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

      {/* Input Box */}
      <div className="bg-white border-t border-gray-200 p-3 flex items-center gap-2 sticky bottom-0">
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
          disabled={!text.trim() || sending}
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