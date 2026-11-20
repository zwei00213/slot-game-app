'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  ChevronLeft,
  Send,
  Headphones,
  ShieldCheck,
  ImagePlus,
  Copy,
  Check,
  Download,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'

interface ChatMessage {
  id: string
  user_id: string
  sender: 'user' | 'admin'
  message: string
  image_url?: string | null
  is_read?: boolean
  created_at: string
}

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

export default function CustomerServicePage() {
  const router = useRouter()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [userId, setUserId] = useState<string | null>(null)
  const [userEmail, setUserEmail] = useState<string>('')
  const [sending, setSending] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    let channel: any

    async function initChat() {
      const { data: { session } } = await supabase.auth.getSession()

      // အကောင့်မဝင်ရသေးပါက Login စာမျက်နှာသို့ ပို့မည် (အကောင့်ဝင်ပြီးသားဆိုလျှင် ပုံမှန်အတိုင်း ဝင်နိုင်မည်)
      if (!session?.user) {
        router.push('/login')
        return
      }

      const uid = session.user.id
      setUserId(uid)
      setUserEmail(session.user.email || '')

      const { data: history } = await supabase
        .from('support_messages')
        .select('*')
        .eq('user_id', uid)
        .order('created_at', { ascending: true })

      if (history && history.length > 0) {
        setMessages(history)
      } else {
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
      }

      // Mark admin messages as read when user opens chat
      await supabase
        .from('support_messages')
        .update({ is_read: true })
        .eq('user_id', uid)
        .eq('sender', 'admin')
        .eq('is_read', false)

      channel = supabase
        .channel(`support-chat-${uid}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'support_messages',
            filter: `user_id=eq.${uid}`,
          },
          (payload) => {
            if (payload.eventType === 'INSERT') {
              const newMsg = payload.new as ChatMessage
              setMessages((prev) => {
                if (prev.some((m) => m.id === newMsg.id)) return prev
                return [...prev, newMsg]
              })
              if (newMsg.sender === 'admin') {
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
            }
          }
        )
        .subscribe()
    }

    initChat()

    return () => {
      if (channel) supabase.removeChannel(channel)
    }
  }, [router])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const uploadImageFile = async (file: File) => {
    if (!userId || uploading) return
    setUploading(true)

    const fileExt = file.name?.split('.').pop() || 'png'
    const fileName = `${userId}/${Date.now()}.${fileExt}`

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
          user_id: userId,
          user_email: userEmail,
          sender: 'user',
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
    setInput('')
    setSending(true)

    const { data, error } = await supabase
      .from('support_messages')
      .insert({
        user_id: userId,
        user_email: userEmail,
        sender: 'user',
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

  return (
    <div className="min-h-screen bg-gray-100 max-w-md mx-auto font-sans shadow-xl flex flex-col">
      {/* Top Amazon Orange Header with 3D Logo Watermark */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#ff6600] via-[#ff7700] to-[#ff9900] text-white px-4 py-3.5 flex items-center justify-between sticky top-0 z-20 shadow-sm">
        <Amazon3DSupportWatermark />
        <button
          type="button"
          onClick={() => router.back()}
          className="relative z-10 p-1 hover:bg-white/15 rounded-full transition cursor-pointer"
        >
          <ChevronLeft size={22} />
        </button>

        <div className="relative z-10 flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
            <Headphones size={18} />
          </div>
          <h1 className="text-sm font-bold leading-tight">Customer Service</h1>
        </div>

        <ShieldCheck size={20} className="relative z-10 text-orange-100" />
      </div>

      <div className="flex-1 p-4 space-y-3 overflow-y-auto pb-24">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user'
          const isCopied = copiedId === msg.id
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              {!isUser && (
                <span className="text-[11px] text-gray-500 mb-1 ml-1 font-medium">
                  Admin Support
                </span>
              )}
              <div
                className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm select-text ${
                  isUser
                    ? 'bg-gradient-to-r from-[#ff6600] to-[#ff8800] text-white rounded-br-none'
                    : 'bg-white text-gray-800 rounded-bl-none border border-gray-100'
                }`}
              >
                {msg.image_url ? (
                  <a href={msg.image_url} target="_blank" rel="noopener noreferrer">
                    <img
                      src={msg.image_url}
                      alt="Uploaded"
                      className="max-w-[200px] rounded-lg object-cover"
                    />
                  </a>
                ) : (
                  <span className="whitespace-pre-wrap break-words">{msg.message}</span>
                )}
              </div>

              <div className="flex items-center gap-2.5 mt-1 px-1 text-[10px] text-gray-400">
                <span>
                  {new Date(msg.created_at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>

                {isUser && (
                  <span className={`font-medium ${msg.is_read ? 'text-[#e65c00]' : 'text-gray-400'}`}>
                    {msg.is_read ? 'Seen ✓✓' : 'Delivered ✓'}
                  </span>
                )}

                {msg.image_url ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleCopyImage(msg.id, msg.image_url!)}
                      className="flex items-center gap-0.5 hover:text-[#ff6600] transition cursor-pointer"
                    >
                      {isCopied ? <Check size={11} className="text-[#ff6600]" /> : <Copy size={11} />}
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
                    {isCopied ? <Check size={11} className="text-[#ff6600]" /> : <Copy size={11} />}
                    {isCopied ? 'Copied' : 'Copy'}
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
          {['Deposit Inquiry', 'Withdrawal Help', 'Order Status', 'Store Setup'].map(
            (q) => (
              <button
                key={q}
                type="button"
                onClick={() => setInput(q)}
                className="text-[11px] bg-orange-50 text-[#e65c00] px-2.5 py-1 rounded-full whitespace-nowrap border border-orange-100 hover:bg-orange-100 transition cursor-pointer"
              >
                {q}
              </button>
            )
          )}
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
              uploading ? 'Uploading photo...' : 'Type message or Paste image (Ctrl+V)...'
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
    </div>
  )
}