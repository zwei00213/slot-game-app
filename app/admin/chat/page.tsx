'use client'

import { useState, useEffect, useRef } from 'react'
import {
  Send,
  Users,
  Headphones,
  RefreshCw,
  ImagePlus,
  Copy,
  Check,
  Download,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'

interface ChatMessage {
  id: string
  user_id: string
  user_email?: string
  sender: 'user' | 'admin'
  message: string
  image_url?: string | null
  is_read?: boolean
  created_at: string
}

export default function AdminChatDashboard() {
  const [allMessages, setAllMessages] = useState<ChatMessage[]>([])
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null)
  const [replyText, setReplyText] = useState('')
  const [sending, setSending] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const fetchAllMessages = async () => {
    const { data } = await supabase
      .from('support_messages')
      .select('*')
      .order('created_at', { ascending: true })

    if (data) {
      setAllMessages(data)
      if (!selectedUserId && data.length > 0) {
        setSelectedUserId(data[data.length - 1].user_id)
      }
    }
  }

  useEffect(() => {
    fetchAllMessages()

    const channel = supabase
      .channel('admin-support-all')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'support_messages' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const newMsg = payload.new as ChatMessage
            setAllMessages((prev) => {
              if (prev.some((m) => m.id === newMsg.id)) return prev
              return [...prev, newMsg]
            })
            setSelectedUserId((prevSelected) => prevSelected || newMsg.user_id)
          } else if (payload.eventType === 'UPDATE') {
            const updatedMsg = payload.new as ChatMessage
            setAllMessages((prev) =>
              prev.map((m) => (m.id === updatedMsg.id ? updatedMsg : m))
            )
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  // Mark user messages as read when Admin selects this user
  useEffect(() => {
    if (selectedUserId) {
      supabase
        .from('support_messages')
        .update({ is_read: true })
        .eq('user_id', selectedUserId)
        .eq('sender', 'user')
        .eq('is_read', false)
        .then(({ error }) => {
          if (!error) {
            setAllMessages((prev) =>
              prev.map((m) =>
                m.user_id === selectedUserId && m.sender === 'user'
                  ? { ...m, is_read: true }
                  : m
              )
            )
          }
        })
    }
  }, [selectedUserId])

  const usersMap = new Map<string, { user_id: string; email: string; lastMsg: string; unreadCount: number; time: string }>()
  
  allMessages.forEach((m) => {
    const existing = usersMap.get(m.user_id) || {
      user_id: m.user_id,
      email: m.user_email || `User ${m.user_id.slice(0, 6)}`,
      lastMsg: m.image_url ? '📷 Photo' : m.message,
      unreadCount: 0,
      time: m.created_at,
    }

    if (m.sender === 'user' && !m.is_read) {
      existing.unreadCount += 1
    }
    existing.lastMsg = m.image_url ? '📷 Photo' : m.message
    existing.time = m.created_at

    usersMap.set(m.user_id, existing)
  })

  const userList = Array.from(usersMap.values()).reverse()

  const activeMessages = allMessages.filter((m) => m.user_id === selectedUserId)
  const activeUser = selectedUserId ? usersMap.get(selectedUserId) : null

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeMessages.length])

  const uploadAdminImage = async (file: File) => {
    if (!selectedUserId || uploading) return
    setUploading(true)

    const fileExt = file.name?.split('.').pop() || 'png'
    const fileName = `admin/${Date.now()}.${fileExt}`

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
          user_id: selectedUserId,
          user_email: activeUser?.email || '',
          sender: 'admin',
          message: '[Photo]',
          image_url: urlData.publicUrl,
          is_read: false,
        })
        .select()
        .single()

      if (msgData) {
        setAllMessages((prev) => {
          if (prev.some((m) => m.id === msgData.id)) return prev
          return [...prev, msgData]
        })
      }
    }

    setUploading(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleAdminImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) await uploadAdminImage(file)
  }

  const handleAdminPaste = async (e: React.ClipboardEvent<HTMLInputElement>) => {
    const items = e.clipboardData?.items
    if (!items) return

    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        e.preventDefault()
        const file = items[i].getAsFile()
        if (file) await uploadAdminImage(file)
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

  const handleAdminReply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!replyText.trim() || !selectedUserId || sending) return

    const text = replyText.trim()
    setReplyText('')
    setSending(true)

    const { data, error } = await supabase
      .from('support_messages')
      .insert({
        user_id: selectedUserId,
        user_email: activeUser?.email || '',
        sender: 'admin',
        message: text,
        is_read: false,
      })
      .select()
      .single()

    if (data && !error) {
      setAllMessages((prev) => {
        if (prev.some((m) => m.id === data.id)) return prev
        return [...prev, data]
      })
    }

    setSending(false)
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col max-w-5xl mx-auto shadow-xl font-sans">
      <div className="bg-[#389e0d] text-white px-5 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Headphones size={22} />
          <h1 className="font-bold text-base">Admin Customer Support Center</h1>
        </div>
        <button
          onClick={fetchAllMessages}
          className="text-xs bg-white/15 hover:bg-white/25 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition"
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div className="flex-1 flex overflow-hidden h-[calc(100vh-56px)]">
        <div className="w-1/3 bg-white border-r border-gray-200 overflow-y-auto">
          <div className="p-3 border-b border-gray-100 flex items-center gap-1.5 text-xs font-semibold text-gray-500">
            <Users size={15} /> Customers ({userList.length})
          </div>
          {userList.length === 0 ? (
            <div className="p-6 text-center text-xs text-gray-400">
              No messages from customers yet.
            </div>
          ) : (
            userList.map((u) => (
              <button
                key={u.user_id}
                onClick={() => setSelectedUserId(u.user_id)}
                className={`w-full text-left p-3.5 border-b border-gray-100 transition ${
                  selectedUserId === u.user_id ? 'bg-emerald-50 border-l-4 border-l-emerald-600' : 'hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-xs text-gray-800 truncate">{u.email}</div>
                  {u.unreadCount > 0 && (
                    <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                      {u.unreadCount}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-gray-500 truncate mt-1">{u.lastMsg}</div>
              </button>
            ))
          )}
        </div>

        <div className="flex-1 flex flex-col bg-gray-50">
          {selectedUserId ? (
            <>
              <div className="bg-white px-4 py-3 border-b border-gray-200 text-xs font-semibold text-gray-700 flex items-center justify-between">
                <span>
                  Chatting with: <span className="text-emerald-700">{activeUser?.email}</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyText('email-' + selectedUserId, activeUser?.email || '')}
                  className="text-[11px] text-gray-500 hover:text-emerald-600 flex items-center gap-1"
                >
                  {copiedId === 'email-' + selectedUserId ? (
                    <>
                      <Check size={12} className="text-emerald-600" /> Email Copied
                    </>
                  ) : (
                    <>
                      <Copy size={12} /> Copy Email
                    </>
                  )}
                </button>
              </div>

              <div className="flex-1 p-4 space-y-3 overflow-y-auto">
                {activeMessages.map((msg) => {
                  const isAdmin = msg.sender === 'admin'
                  const isCopied = copiedId === msg.id
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                    >
                      <span className="text-[10px] text-gray-400 mb-0.5 px-1">
                        {isAdmin ? 'You (Admin)' : activeUser?.email}
                      </span>
                      <div
                        className={`max-w-[75%] px-3.5 py-2.5 rounded-2xl text-sm shadow-sm select-text ${
                          isAdmin
                            ? 'bg-[#389e0d] text-white rounded-br-none'
                            : 'bg-white text-gray-800 rounded-bl-none border border-gray-200'
                        }`}
                      >
                        {msg.image_url ? (
                          <a href={msg.image_url} target="_blank" rel="noopener noreferrer">
                            <img
                              src={msg.image_url}
                              alt="Uploaded"
                              className="max-w-[220px] rounded-lg object-cover"
                            />
                          </a>
                        ) : (
                          <span className="whitespace-pre-wrap break-words">{msg.message}</span>
                        )}
                      </div>

                      {/* Time, Copy / Download & Seen Status */}
                      <div className="flex items-center gap-2.5 mt-1 px-1 text-[10px] text-gray-400">
                        <span>
                          {new Date(msg.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>

                        {isAdmin && (
                          <span className={`font-medium ${msg.is_read ? 'text-emerald-600' : 'text-gray-400'}`}>
                            {msg.is_read ? 'Seen ✓✓' : 'Delivered ✓'}
                          </span>
                        )}

                        {msg.image_url ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleCopyImage(msg.id, msg.image_url!)}
                              className="flex items-center gap-0.5 hover:text-emerald-600 transition"
                            >
                              {isCopied ? (
                                <Check size={11} className="text-emerald-600" />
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
                              className="flex items-center gap-0.5 hover:text-emerald-600 transition"
                            >
                              <Download size={11} /> Save
                            </a>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleCopyText(msg.id, msg.message)}
                            className="flex items-center gap-0.5 hover:text-emerald-600 transition"
                          >
                            {isCopied ? (
                              <Check size={11} className="text-emerald-600" />
                            ) : (
                              <Copy size={11} />
                            )}
                            {isCopied ? 'Copied' : 'Copy'}
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
                <div ref={bottomRef} />
              </div>

              <form onSubmit={handleAdminReply} className="bg-white p-3 border-t border-gray-200 flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAdminImageUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center shrink-0 transition"
                  title="Upload Photo"
                >
                  <ImagePlus size={19} />
                </button>

                <input
                  type="text"
                  placeholder={
                    uploading
                      ? 'Uploading photo...'
                      : 'Type reply or Paste image (Ctrl+V)...'
                  }
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  onPaste={handleAdminPaste}
                  disabled={uploading}
                  className="flex-1 bg-gray-100 text-sm px-4 py-2.5 rounded-full focus:outline-none focus:ring-1 focus:ring-emerald-500 text-gray-800"
                />
                <button
                  type="submit"
                  disabled={!replyText.trim() || sending || uploading}
                  className="px-5 py-2.5 rounded-full bg-[#389e0d] hover:bg-emerald-700 disabled:bg-gray-300 text-white text-sm font-medium flex items-center gap-1.5 transition"
                >
                  <Send size={15} /> Reply
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-gray-400">
              Select a customer on the left to reply.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}