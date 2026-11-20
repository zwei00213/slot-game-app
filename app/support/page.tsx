'use client'

import { useState, useEffect, useRef, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  ChevronLeft,
  Send,
  Headphones,
  ShieldCheck,
  ImagePlus,
  Copy,
  Check,
  Download,
  Trash2,
  Users,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'

interface ChatMessage {
  id: string
  user_id: string
  user_email?: string | null
  sender: 'user' | 'admin'
  message: string
  image_url?: string | null
  is_read?: boolean
  created_at: string
}

interface SupportThread {
  userId: string
  userEmail?: string
  lastMessage: string
  lastTime: string
}

const ADMIN_EMAILS: string[] = []

function Amazon3DSupportWatermark() {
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

function CustomerServiceContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const paramUserId = (searchParams.get('userId') || '').trim()
  const paramMode = (searchParams.get('mode') || '').trim().toLowerCase()

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [userId, setUserId] = useState<string | null>(null)
  const [userEmail, setUserEmail] = useState<string>('')
  const [isAdmin, setIsAdmin] = useState<boolean>(paramMode === 'admin')
  const [targetUserId, setTargetUserId] = useState<string>(paramUserId)
  const [showThreadList, setShowThreadList] = useState<boolean>(false)
  const [viewerImage, setViewerImage] = useState<{
    url: string
    caption?: string
  } | null>(null)
  const [sending, setSending] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [clearingThread, setClearingThread] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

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
    let channel: any

    async function initChat() {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session?.user) {
        router.push('/login')
        return
      }

      const uid = session.user.id
      const email = String(session.user.email || '').toLowerCase()
      setUserId(uid)
      setUserEmail(session.user.email || '')

      let adminDetected =
        paramMode === 'admin' || ADMIN_EMAILS.includes(email)

      if (!adminDetected) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('role, is_admin')
          .eq('id', uid)
          .maybeSingle()

        if (
          prof &&
          (Boolean(prof.is_admin) ||
            String(prof.role || '').toLowerCase() === 'admin')
        ) {
          adminDetected = true
        }
      }

      setIsAdmin(adminDetected)
      const activeTarget = adminDetected ? paramUserId : uid
      setTargetUserId(activeTarget)
      if (adminDetected && !paramUserId) {
        setShowThreadList(true)
      }

      let query = supabase
        .from('support_messages')
        .select('*')
        .order('created_at', { ascending: true })

      if (!adminDetected) {
        query = query.eq('user_id', uid)
      } else if (activeTarget) {
        query = query.eq('user_id', activeTarget)
      }

      const { data: history } = await query

      if (history && history.length > 0) {
        setMessages(history)
      } else if (!adminDetected) {
        setMessages([
          {
            id: 'welcome-msg',
            user_id: uid,
            sender: 'admin',
            message:
              'Hello! Welcome to Online Customer Support. How can we help you today? You can send text messages, upload photos, or paste screenshots directly (Ctrl+V).',
            is_read: true,
            created_at: new Date().toISOString(),
          },
        ])
      } else {
        setMessages([])
      }

      // Mark incoming messages as read when opened
      if (!adminDetected) {
        await supabase
          .from('support_messages')
          .update({ is_read: true })
          .eq('user_id', uid)
          .eq('sender', 'admin')
          .eq('is_read', false)
      } else if (activeTarget) {
        await supabase
          .from('support_messages')
          .update({ is_read: true })
          .eq('user_id', activeTarget)
          .eq('sender', 'user')
          .eq('is_read', false)
      }

      channel = supabase
        .channel(`support-chat-${uid}-${adminDetected ? 'admin' : 'user'}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'support_messages',
          },
          (payload) => {
            if (payload.eventType === 'INSERT') {
              const newMsg = payload.new as ChatMessage
              if (!adminDetected && newMsg.user_id !== uid) return
              setMessages((prev) => {
                if (prev.some((m) => m.id === newMsg.id)) return prev
                return [...prev, newMsg]
              })
              if (!adminDetected && newMsg.sender === 'admin') {
                supabase
                  .from('support_messages')
                  .update({ is_read: true })
                  .eq('id', newMsg.id)
                  .then()
              }
            } else if (payload.eventType === 'UPDATE') {
              const updatedMsg = payload.new as ChatMessage
              setMessages((prev) =>
                prev.map((m) => (m.id === updatedMsg.id ? updatedMsg : m))
              )
            } else if (payload.eventType === 'DELETE') {
              const deletedId = String((payload.old as any)?.id || '')
              if (deletedId) {
                setMessages((prev) => prev.filter((m) => m.id !== deletedId))
              }
            }
          }
        )
        .subscribe()
    }

    initChat()

    return () => {
      if (channel) supabase.removeChannel(channel)
    }
  }, [router, paramUserId, paramMode])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const threads: SupportThread[] = (() => {
    const map = new Map<string, SupportThread>()
    for (const m of messages) {
      const uKey = m.user_id || 'unknown_user'
      const preview = m.image_url ? '[Photo]' : m.message
      const existing = map.get(uKey)
      if (!existing) {
        map.set(uKey, {
          userId: uKey,
          userEmail: m.user_email || undefined,
          lastMessage: preview,
          lastTime: m.created_at,
        })
      } else {
        existing.lastMessage = preview
        existing.lastTime = m.created_at
        if (m.user_email) existing.userEmail = m.user_email
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      String(b.lastTime).localeCompare(String(a.lastTime))
    )
  })()

  const visibleMessages =
    isAdmin && targetUserId
      ? messages.filter((m) => m.user_id === targetUserId)
      : messages

  const uploadImageFile = async (file: File) => {
    if (!userId || uploading) return
    const chatOwnerId = isAdmin ? targetUserId || userId : userId
    setUploading(true)

    const fileExt = file.name?.split('.').pop() || 'png'
    const fileName = `${chatOwnerId}/${Date.now()}.${fileExt}`

    const { error: uploadError } = await supabase.storage
      .from('chat-images')
      .upload(fileName, file)

    if (!uploadError) {
      const { data: urlData } = supabase.storage
        .from('chat-images')
        .getPublicUrl(fileName)

      const { data: msgData } = await supabase
        .from('support_messages')
        .insert({
          user_id: chatOwnerId,
          user_email: userEmail,
          sender: isAdmin ? 'admin' : 'user',
          message: '[Photo]',
          image_url: urlData.publicUrl,
          is_read: false,
        })
        .select()
        .single()

      if (msgData) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === msgData.id)) return prev
          return [...prev, msgData]
        })
      }
    }

    setUploading(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) await uploadImageFile(file)
  }

  const handlePaste = async (e: React.ClipboardEvent<HTMLInputElement>) => {
    const items = e.clipboardData?.items
    if (!items) return

    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        e.preventDefault()
        const file = items[i].getAsFile()
        if (file) await uploadImageFile(file)
        return
      }
    }
  }

  const handleCopyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 1500)
    } catch {}
  }

  const handleCopyImage = async (id: string, imageUrl: string) => {
    try {
      const response = await fetch(imageUrl)
      const blob = await response.blob()
      const pngBlob =
        blob.type === 'image/png' ? blob : await convertBlobToPng(blob)
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': pngBlob }),
      ])
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 1500)
    } catch {
      await navigator.clipboard.writeText(imageUrl)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 1500)
    }
  }

  const convertBlobToPng = (blob: Blob): Promise<Blob> => {
    return new Promise((resolve) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        ctx?.drawImage(img, 0, 0)
        canvas.toBlob((b) => resolve(b || blob), 'image/png')
      }
      img.src = URL.createObjectURL(blob)
    })
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || !userId || sending) return

    const text = input.trim()
    const chatOwnerId = isAdmin ? targetUserId || userId : userId
    setInput('')
    setSending(true)

    const { data, error } = await supabase
      .from('support_messages')
      .insert({
        user_id: chatOwnerId,
        user_email: userEmail,
        sender: isAdmin ? 'admin' : 'user',
        message: text,
        is_read: false,
      })
      .select()
      .single()

    if (data && !error) {
      setMessages((prev) => {
        if (prev.some((m) => m.id === data.id)) return prev
        return [...prev, data]
      })
    }

    setSending(false)
  }

  const handleAdminDeleteMessage = async (msgId: string) => {
    if (!isAdmin || !msgId || deletingId) return
    setDeletingId(msgId)
    try {
      const { error } = await supabase
        .from('support_messages')
        .delete()
        .eq('id', msgId)
      if (!error) {
        setMessages((prev) => prev.filter((m) => m.id !== msgId))
      }
    } finally {
      setDeletingId(null)
    }
  }

  const handleAdminClearUserChat = async () => {
    if (!isAdmin || !targetUserId || clearingThread) return
    setClearingThread(true)
    try {
      const { error } = await supabase
        .from('support_messages')
        .delete()
        .eq('user_id', targetUserId)
      if (!error) {
        setMessages((prev) => prev.filter((m) => m.user_id !== targetUserId))
      }
    } finally {
      setClearingThread(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 max-w-md mx-auto font-sans shadow-xl flex flex-col">
      {/* Top Amazon Orange Header with 3D Logo Watermark */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#ff6600] via-[#ff7700] to-[#ff9900] text-white px-4 py-3.5 flex items-center justify-between sticky top-0 z-20 shadow-sm">
        <Amazon3DSupportWatermark />
        <button
          type="button"
          onClick={() => {
            if (isAdmin && !showThreadList && targetUserId) {
              setShowThreadList(true)
            } else {
              router.back()
            }
          }}
          className="relative z-10 p-1 hover:bg-white/15 rounded-full transition cursor-pointer"
          aria-label="Back"
        >
          <ChevronLeft size={22} />
        </button>

        <div className="relative z-10 flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
            <Headphones size={18} />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold leading-tight truncate">
              {isAdmin
                ? showThreadList
                  ? 'Support Inbox (Admin)'
                  : `User #${(targetUserId || 'chat').slice(0, 6)}`
                : 'Customer Service'}
            </h1>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-1.5">
          {isAdmin && !showThreadList && targetUserId && (
            <button
              type="button"
              onClick={handleAdminClearUserChat}
              disabled={clearingThread}
              className="text-[11px] font-semibold bg-red-600/90 hover:bg-red-700 px-2 py-1 rounded-full transition cursor-pointer"
              title="Delete entire chat history for this user"
            >
              {clearingThread ? '...' : 'Clear'}
            </button>
          )}
          {isAdmin ? (
            <button
              type="button"
              onClick={() => setShowThreadList((prev) => !prev)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold bg-white/20 hover:bg-white/30 px-2 py-1 rounded-full transition cursor-pointer"
            >
              <Users size={13} />
              <span>{showThreadList ? 'Chat' : `Users (${threads.length})`}</span>
            </button>
          ) : (
            <ShieldCheck size={20} className="text-orange-100" />
          )}
        </div>
      </div>

      {isAdmin && showThreadList ? (
        <div className="flex-1 p-3 space-y-2.5 overflow-y-auto pb-12">
          {threads.length === 0 ? (
            <div className="bg-white rounded-2xl p-6 text-center text-xs text-gray-400 border border-gray-100 shadow-sm">
              No customer service messages found.
            </div>
          ) : (
            threads.map((t) => (
              <button
                key={t.userId}
                type="button"
                onClick={() => {
                  setTargetUserId(t.userId)
                  setShowThreadList(false)
                }}
                className="w-full text-left bg-white hover:bg-orange-50/50 rounded-2xl p-3.5 shadow-sm border border-gray-100 flex items-center justify-between gap-3 transition cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-gray-900 truncate">
                    {t.userEmail || `User #${t.userId.slice(0, 8)}`}
                  </div>
                  <p className="text-xs text-gray-500 truncate mt-1">
                    {t.lastMessage}
                  </p>
                </div>
                <span className="text-[10px] text-gray-400 shrink-0">
                  {new Date(t.lastTime).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </button>
            ))
          )}
        </div>
      ) : (
        <>
          <div className="flex-1 p-4 space-y-3 overflow-y-auto pb-24">
            {visibleMessages.map((msg) => {
              const isMine = isAdmin
                ? msg.sender === 'admin'
                : msg.sender === 'user'
              const isCopied = copiedId === msg.id
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isMine ? 'items-end' : 'items-start'
                  }`}
                >
                  {!isMine && (
                    <span className="text-[11px] text-gray-500 mb-1 ml-1 font-medium">
                      {msg.sender === 'admin'
                        ? 'Admin Support'
                        : msg.user_email || `User #${msg.user_id.slice(0, 6)}`}
                    </span>
                  )}
                  <div
                    className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm select-text ${
                      isMine
                        ? 'bg-gradient-to-r from-[#ff6600] to-[#ff8800] text-white rounded-br-none'
                        : 'bg-white text-gray-800 rounded-bl-none border border-gray-100'
                    }`}
                  >
                    {msg.image_url ? (
                      <button
                        type="button"
                        onClick={() =>
                          setViewerImage({
                            url: msg.image_url!,
                            caption: msg.message,
                          })
                        }
                        className="block text-left cursor-pointer group focus:outline-none"
                        aria-label="View full photo"
                      >
                        <img
                          src={msg.image_url}
                          alt="Uploaded"
                          className="max-w-[200px] rounded-lg object-cover group-hover:opacity-95 transition"
                        />
                      </button>
                    ) : (
                      <span className="whitespace-pre-wrap break-words">
                        {msg.message}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5 mt-1 px-1 text-[10px] text-gray-400">
                    <span>
                      {new Date(msg.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>

                    {isMine && (
                      <span
                        className={`font-medium ${
                          msg.is_read ? 'text-[#e65c00]' : 'text-gray-400'
                        }`}
                      >
                        {msg.is_read ? 'Seen ✓✓' : 'Delivered ✓'}
                      </span>
                    )}

                    {msg.image_url ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyImage(msg.id, msg.image_url!)
                          }
                          className="flex items-center gap-0.5 hover:text-[#ff6600] transition cursor-pointer"
                        >
                          {isCopied ? (
                            <Check size={11} className="text-[#ff6600]" />
                          ) : (
                            <Copy size={11} />
                          )}
                          {isCopied ? 'Copied' : 'Copy Photo'}
                        </button>
                        <a
                          href={msg.image_url}
                          download
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-0.5 hover:text-[#ff6600] transition"
                        >
                          <Download size={11} /> Save
                        </a>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleCopyText(msg.id, msg.message)}
                        className="flex items-center gap-0.5 hover:text-[#ff6600] transition cursor-pointer"
                      >
                        {isCopied ? (
                          <Check size={11} className="text-[#ff6600]" />
                        ) : (
                          <Copy size={11} />
                        )}
                        {isCopied ? 'Copied' : 'Copy'}
                      </button>
                    )}

                    {isAdmin && msg.id !== 'welcome-msg' && (
                      <button
                        type="button"
                        onClick={() => handleAdminDeleteMessage(msg.id)}
                        disabled={deletingId === msg.id}
                        className="flex items-center gap-0.5 text-red-500 hover:text-red-700 transition cursor-pointer"
                        aria-label="Delete message"
                      >
                        <Trash2 size={11} />
                        <span>{deletingId === msg.id ? '...' : 'Delete'}</span>
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
            <div ref={bottomRef} />
          </div>

          <div className="bg-white border-t border-gray-200 p-2.5 sticky bottom-0 max-w-md w-full">
            <div className="flex gap-1.5 overflow-x-auto pb-2 no-scrollbar">
              {[
                'Deposit Inquiry',
                'Withdrawal Help',
                'Order Status',
                'Store Setup',
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setInput(q)}
                  className="text-[11px] bg-orange-50 text-[#e65c00] px-2.5 py-1 rounded-full whitespace-nowrap border border-orange-100 hover:bg-orange-100 transition cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>

            <form onSubmit={handleSend} className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center shrink-0 transition cursor-pointer"
                title="Upload Photo"
              >
                <ImagePlus size={19} />
              </button>

              <input
                type="text"
                placeholder={
                  uploading
                    ? 'Uploading photo...'
                    : 'Type message or Paste image (Ctrl+V)...'
                }
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onPaste={handlePaste}
                disabled={uploading}
                className="flex-1 bg-gray-100 text-sm px-3.5 py-2.5 rounded-full focus:outline-none focus:ring-1 focus:ring-[#ff6600] text-gray-800"
              />
              <button
                type="submit"
                disabled={!input.trim() || sending || uploading}
                className="w-10 h-10 rounded-full bg-gradient-to-r from-[#ff6600] to-[#ff9900] hover:from-[#e65c00] hover:to-[#e68a00] disabled:bg-gray-300 text-white flex items-center justify-center shrink-0 transition shadow-sm cursor-pointer"
              >
                <Send size={17} />
              </button>
            </form>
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
              alt={viewerImage.caption || 'Full size support photo'}
              onClick={(e) => e.stopPropagation()}
              className="max-h-full max-w-full object-contain rounded-lg shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default function CustomerServicePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-100 max-w-md mx-auto flex items-center justify-center text-xs text-gray-500">
          Loading customer service...
        </div>
      }
    >
      <CustomerServiceContent />
    </Suspense>
  )
}