'use client'
import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import {
  Users, Wallet, ShoppingBag, ArrowDownCircle, ArrowUpCircle,
  MessageSquare, CheckCircle, XCircle, Search, RefreshCw,
  ShieldCheck, DollarSign, LogOut, Edit3, Lock, UserCheck, Send, Settings
} from 'lucide-react'

const ADMIN_CREDENTIALS = {
  username: 'zhangwei',
  password: 'Aa188188',
}

export default function MasterAdminControlPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [usernameInput, setUsernameInput] = useState('')
  const [passwordInput, setPasswordInput] = useState('')
  const [loginError, setLoginError] = useState('')

  const [activeTab, setActiveTab] = useState<
    'overview' | 'deposits' | 'withdrawals' | 'users' | 'chat' | 'orders' | 'settings'
  >('overview')
  const [loading, setLoading] = useState(false)

  const [wallets, setWallets] = useState<any[]>([])
  const [deposits, setDeposits] = useState<any[]>([])
  const [withdrawals, setWithdrawals] = useState<any[]>([])
  const [orders, setOrders] = useState<any[]>([])
  const [messages, setMessages] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState('')

  const [editingWallet, setEditingWallet] = useState<any>(null)
  const [newBalance, setNewBalance] = useState('')
  const [addAmount, setAddAmount] = useState('')

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null)
  const [replyText, setReplyText] = useState('')
  const chatBottomRef = useRef<HTMLDivElement | null>(null)

  const [depositAddress, setDepositAddress] = useState('TRC20: Txxxxxxxxxxxxxxxxxxxxxxxxxxxxx')
  const [minDeposit, setMinDeposit] = useState('10')

  useEffect(() => {
    const savedAuth = sessionStorage.getItem('admin_logged_in')
    if (savedAuth === 'true') {
      setIsAuthenticated(true)
      fetchAllData()
    }
  }, [])

  // Real-time Listener for Deposits, Withdrawals, and Support Chat
  useEffect(() => {
    if (!isAuthenticated) return

    const channel = supabase
      .channel('admin-realtime-master')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'support_messages' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setMessages((prev) => [...prev, payload.new])
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'deposits' },
        (payload) => {
          fetchAllData() // ငွေသွင်းမှုအသစ်ရောက်လာပါက ချက်ချင်း Refresh လုပ်မည်
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'withdrawals' },
        (payload) => {
          fetchAllData() // ငွေထုတ်မှုအသစ်ရောက်လာပါက ချက်ချင်း Refresh လုပ်မည်
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [isAuthenticated])

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, selectedUserId])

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
      setLoginError('အသုံးပြုသူအမည် (Username) သို့မဟုတ် စကားဝှက် (Password) မှားယွင်းနေပါသည်။')
    }
  }

  const handleAdminLogout = () => {
    sessionStorage.removeItem('admin_logged_in')
    setIsAuthenticated(false)
    setUsernameInput('')
    setPasswordInput('')
  }

  const fetchAllData = async () => {
    setLoading(true)
    const [walletsRes, depositsRes, withdrawalsRes, ordersRes, messagesRes] = await Promise.all([
      supabase.from('wallets').select('*').order('created_at', { ascending: false }),
      supabase.from('deposits').select('*').order('created_at', { ascending: false }),
      supabase.from('withdrawals').select('*').order('created_at', { ascending: false }),
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
      supabase.from('support_messages').select('*').order('created_at', { ascending: true }),
    ])

    if (walletsRes.data) setWallets(walletsRes.data)
    if (depositsRes.data) setDeposits(depositsRes.data)
    if (withdrawalsRes.data) setWithdrawals(withdrawalsRes.data)
    if (ordersRes.data) setOrders(ordersRes.data)
    if (messagesRes.data) {
      setMessages(messagesRes.data)
      if (!selectedUserId && messagesRes.data.length > 0) {
        const userMsgs = messagesRes.data.filter((m: any) => m.sender === 'user')
        if (userMsgs.length > 0) {
          setSelectedUserId(userMsgs[userMsgs.length - 1].user_id)
        } else {
          setSelectedUserId(messagesRes.data[0].user_id)
        }
      }
    }
    setLoading(false)
  }

  const handleSelectChatUser = async (uid: string) => {
    setSelectedUserId(uid)
    await supabase
      .from('support_messages')
      .update({ is_read: true })
      .eq('user_id', uid)
      .eq('sender', 'user')
      .eq('is_read', false)
    
    setMessages((prev) =>
      prev.map((m) => (m.user_id === uid && m.sender === 'user' ? { ...m, is_read: true } : m))
    )
  }

  const handleSaveBalance = async () => {
    if (!editingWallet) return
    const finalBalance = addAmount
      ? Number(editingWallet.balance || 0) + Number(addAmount)
      : Number(newBalance)

    if (isNaN(finalBalance)) return

    const { error } = await supabase
      .from('wallets')
      .update({ balance: finalBalance })
      .eq('user_id', editingWallet.user_id)

    if (!error) {
      alert(`User Balance ကို $${finalBalance.toFixed(2)} သို့ ပြင်ဆင်ပြီးပါပြီ။`)
      setEditingWallet(null)
      setNewBalance('')
      setAddAmount('')
      fetchAllData()
    } else {
      alert('Error: ' + error.message)
    }
  }

  const handleDepositAction = async (deposit: any, status: 'approved' | 'rejected') => {
    const { error } = await supabase.from('deposits').update({ status }).eq('id', deposit.id)
    if (!error) {
      if (status === 'approved') {
        const targetWallet = wallets.find((w) => w.user_id === deposit.user_id)
        const currentBal = targetWallet ? Number(targetWallet.balance) : 0
        await supabase
          .from('wallets')
          .update({ balance: currentBal + Number(deposit.amount) })
          .eq('user_id', deposit.user_id)
      }
      alert(`Deposit $${deposit.amount} ကို ${status.toUpperCase()} လုပ်ပြီးပါပြီ။`)
      fetchAllData()
    }
  }

  const handleWithdrawalAction = async (withdrawal: any, status: 'approved' | 'rejected') => {
    const { error } = await supabase.from('withdrawals').update({ status }).eq('id', withdrawal.id)
    if (!error) {
      if (status === 'rejected') {
        const targetWallet = wallets.find((w) => w.user_id === withdrawal.user_id)
        const currentBal = targetWallet ? Number(targetWallet.balance) : 0
        await supabase
          .from('wallets')
          .update({ balance: currentBal + Number(withdrawal.amount) })
          .eq('user_id', withdrawal.user_id)
      }
      alert(`Withdrawal $${withdrawal.amount} ကို ${status.toUpperCase()} လုပ်ပြီးပါပြီ။`)
      fetchAllData()
    }
  }

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!replyText.trim() || !selectedUserId) return

    const text = replyText.trim()
    setReplyText('')

    const targetMsg = messages.find((m) => m.user_id === selectedUserId)

    const { data, error } = await supabase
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
      setMessages((prev) => {
        if (prev.some((m) => m.id === data.id)) return prev
        return [...prev, data]
      })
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

  const totalBalance = wallets.reduce((sum, w) => sum + Number(w.balance || 0), 0)
  const pendingDeposits = deposits.filter((d) => d.status === 'pending')
  const pendingWithdrawals = withdrawals.filter((w) => w.status === 'pending')
  const unreadMessagesCount = messages.filter((m) => m.sender === 'user' && !m.is_read).length
  const chatUserIds = Array.from(new Set(messages.map((m) => m.user_id)))

  return (
    <div className="min-h-screen bg-gray-100 font-sans pb-12">
      <header className="bg-gray-900 text-white px-5 py-3.5 flex justify-between items-center sticky top-0 z-40 shadow-md">
        <div className="flex items-center space-x-2.5">
          <span className="bg-emerald-500 text-gray-950 font-extrabold px-2 py-0.5 rounded text-xs">MASTER ADMIN</span>
          <h1 className="font-bold text-sm md:text-base">Global Product Wholesale</h1>
        </div>
        <div className="flex items-center space-x-2">
          <button onClick={fetchAllData} className="bg-gray-800 hover:bg-gray-700 p-2 rounded-lg text-gray-300 flex items-center space-x-1 text-xs">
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
        {/* Top Summary Cards with Notification Badges */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-emerald-500">
            <div className="text-xs text-gray-500 flex justify-between"><span>စုစုပေါင်း User များ</span><Users size={16} className="text-emerald-600" /></div>
            <div className="text-2xl font-bold text-gray-900 mt-1">{wallets.length}</div>
          </div>
          <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-blue-500">
            <div className="text-xs text-gray-500 flex justify-between"><span>User ငွေလက်ကျန်စုစုပေါင်း</span><DollarSign size={16} className="text-blue-600" /></div>
            <div className="text-2xl font-bold text-gray-900 mt-1">${totalBalance.toFixed(2)}</div>
          </div>
          <div onClick={() => setActiveTab('deposits')} className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-amber-500 cursor-pointer hover:bg-amber-50 transition">
            <div className="text-xs text-gray-500 flex justify-between">
              <span>ငွေသွင်း စောင့်ဆိုင်းဆဲ</span>
              <ArrowDownCircle size={16} className="text-amber-600" />
            </div>
            <div className="flex items-center justify-between mt-1">
              <div className="text-2xl font-bold text-amber-600">{pendingDeposits.length}</div>
              {pendingDeposits.length > 0 && (
                <span className="bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-bounce">
                  New Deposit!
                </span>
              )}
            </div>
          </div>
          <div onClick={() => setActiveTab('withdrawals')} className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-purple-500 cursor-pointer hover:bg-purple-50 transition">
            <div className="text-xs text-gray-500 flex justify-between">
              <span>ငွေထုတ် စောင့်ဆိုင်းဆဲ</span>
              <ArrowUpCircle size={16} className="text-purple-600" />
            </div>
            <div className="flex items-center justify-between mt-1">
              <div className="text-2xl font-bold text-purple-600">{pendingWithdrawals.length}</div>
              {pendingWithdrawals.length > 0 && (
                <span className="bg-purple-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-bounce">
                  New Withdrawal!
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex space-x-2 overflow-x-auto bg-white p-2 rounded-xl shadow-sm">
          {[
            { id: 'overview', label: 'အားလုံးကြည့်ရန်', icon: ShieldCheck },
            { id: 'deposits', label: `ငွေသွင်း အတည်ပြု (${pendingDeposits.length})`, icon: ArrowDownCircle, alert: pendingDeposits.length > 0 },
            { id: 'withdrawals', label: `ငွေထုတ် အတည်ပြု (${pendingWithdrawals.length})`, icon: ArrowUpCircle, alert: pendingWithdrawals.length > 0 },
            { id: 'chat', label: `ဖောက်သည်ဝန်ဆောင်မှု Chat (${unreadMessagesCount})`, icon: MessageSquare, alert: unreadMessagesCount > 0 },
            { id: 'users', label: 'Balance / Deposit ပြင်ရန်', icon: Wallet },
            { id: 'orders', label: 'အော်ဒါများ ထိန်းချုပ်ရန်', icon: ShoppingBag },
            { id: 'settings', label: 'Admin ဆက်တင်များ', icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`relative flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  activeTab === tab.id ? 'bg-emerald-600 text-white shadow' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
                {tab.alert && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full ring-2 ring-white"></span>
                )}
              </button>
            )
          })}
        </div>

        {/* DEPOSITS APPROVAL SECTION */}
        {(activeTab === 'deposits' || activeTab === 'overview') && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 bg-amber-50/50 flex justify-between items-center">
              <h2 className="font-bold text-gray-800 text-sm flex items-center gap-2">
                <ArrowDownCircle size={16} className="text-amber-600" />
                ငွေသွင်းခြင်း အတည်ပြုရန် (Deposit Approvals)
              </h2>
              <span className="text-xs bg-amber-100 text-amber-800 font-bold px-2.5 py-0.5 rounded-full">
                Pending: {pendingDeposits.length}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500">
                  <tr>
                    <th className="px-5 py-3">User ID</th>
                    <th className="px-5 py-3">ပမာဏ (Amount)</th>
                    <th className="px-5 py-3">အချိန်</th>
                    <th className="px-5 py-3">အခြေအနေ</th>
                    <th className="px-5 py-3 text-right">လုပ်ဆောင်ချက်</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {deposits.length === 0 ? (
                    <tr><td colSpan={5} className="px-5 py-6 text-center text-gray-400">ငွေသွင်းမှတ်တမ်း မရှိသေးပါ။</td></tr>
                  ) : (
                    deposits.map((dep) => (
                      <tr key={dep.id} className="hover:bg-gray-50">
                        <td className="px-5 py-3 font-bold">{dep.user_id?.slice(0, 8).toUpperCase()}</td>
                        <td className="px-5 py-3 font-bold text-emerald-600 text-sm">${Number(dep.amount).toFixed(2)}</td>
                        <td className="px-5 py-3 text-gray-500">{new Date(dep.created_at).toLocaleString()}</td>
                        <td className="px-5 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${dep.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : dep.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700 animate-pulse'}`}>
                            {dep.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right space-x-2">
                          {dep.status === 'pending' && (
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

        {/* WITHDRAWALS APPROVAL SECTION */}
        {(activeTab === 'withdrawals' || activeTab === 'overview') && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 bg-purple-50/50 flex justify-between items-center">
              <h2 className="font-bold text-gray-800 text-sm flex items-center gap-2">
                <ArrowUpCircle size={16} className="text-purple-600" />
                ငွေထုတ်ခြင်း အတည်ပြုရန် (Withdrawal Approvals)
              </h2>
              <span className="text-xs bg-purple-100 text-purple-800 font-bold px-2.5 py-0.5 rounded-full">
                Pending: {pendingWithdrawals.length}
              </span>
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
                    withdrawals.map((wd) => (
                      <tr key={wd.id} className="hover:bg-gray-50">
                        <td className="px-5 py-3 font-bold">{wd.user_id?.slice(0, 8).toUpperCase()}</td>
                        <td className="px-5 py-3 font-bold text-red-600 text-sm">${Number(wd.amount).toFixed(2)}</td>
                        <td className="px-5 py-3 font-mono text-gray-600">{wd.address || wd.wallet_address || '-'}</td>
                        <td className="px-5 py-3 text-gray-500">{new Date(wd.created_at).toLocaleString()}</td>
                        <td className="px-5 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${wd.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : wd.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700 animate-pulse'}`}>
                            {wd.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right space-x-2">
                          {wd.status === 'pending' && (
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

        {/* CUSTOMER SERVICE CHAT */}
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
                  chatUserIds.map((uid) => {
                    const unreadCount = messages.filter((m) => m.user_id === uid && m.sender === 'user' && !m.is_read).length
                    return (
                      <button
                        key={uid}
                        onClick={() => handleSelectChatUser(uid)}
                        className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-semibold transition flex justify-between items-center ${
                          selectedUserId === uid ? 'bg-emerald-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-100'
                        }`}
                      >
                        <div>
                          <div>ID: {uid?.slice(0, 8).toUpperCase()}</div>
                        </div>
                        {unreadCount > 0 && (
                          <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                            {unreadCount}
                          </span>
                        )}
                      </button>
                    )
                  })
                )}
              </div>

              <div className="md:col-span-2 flex flex-col justify-between p-4 bg-gray-50/30">
                <div className="space-y-3 max-h-[350px] overflow-y-auto mb-3 pr-2">
                  {!selectedUserId ? (
                    <div className="flex items-center justify-center h-48 text-gray-400 text-xs">
                      ဘယ်ဘက်မှ ကုန်သည်တစ်ဦးကို ရွေးချယ်ပါ
                    </div>
                  ) : (
                    messages
                      .filter((m) => m.user_id === selectedUserId)
                      .map((msg) => (
                        <div key={msg.id} className={`flex flex-col ${msg.sender === 'admin' ? 'items-end' : 'items-start'}`}>
                          <span className="text-[10px] text-gray-400 mb-0.5 px-1 font-medium">
                            {msg.sender === 'admin' ? 'Admin (You)' : `Customer (${msg.user_id?.slice(0, 8).toUpperCase()})`}
                          </span>
                          <div
                            className={`px-4 py-2.5 rounded-2xl text-xs max-w-sm shadow-sm ${
                              msg.sender === 'admin' ? 'bg-emerald-600 text-white rounded-br-none' : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none'
                            }`}
                          >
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

                <form onSubmit={handleSendReply} className="flex space-x-2 border-t pt-3 bg-white p-2 rounded-xl shadow-sm">
                  <input
                    type="text"
                    placeholder="ကုန်သည်ထံသို့ စာပြန်ရန် ရိုက်ထည့်ပါ..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className="flex-1 border border-gray-300 rounded-xl px-4 py-2 text-xs focus:outline-none focus:border-emerald-500 text-gray-800"
                  />
                  <button
                    type="submit"
                    disabled={!selectedUserId || !replyText.trim()}
                    className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1 shadow"
                  >
                    <Send size={14} />
                    <span>စာပို့မည်</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* USERS MANAGER */}
        {(activeTab === 'users' || activeTab === 'overview') && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="font-bold text-gray-800 text-sm">User Balance & Deposit ပမာဏ စိတ်ကြိုက်ပြင်ဆင်ရန်</h2>
              <div className="relative w-full sm:w-64">
                <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
                <input type="text" placeholder="User ID ဖြင့် ရှာရန်..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-8 pr-3 py-1.5 border border-gray-200 rounded-lg text-xs" />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500">
                  <tr>
                    <th className="px-5 py-3">User ID</th>
                    <th className="px-5 py-3">Full UUID</th>
                    <th className="px-5 py-3">လက်ရှိ Balance</th>
                    <th className="px-5 py-3 text-right">ပြင်ဆင်ရန်</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {wallets.filter((w) => w.user_id?.toLowerCase().includes(searchQuery.toLowerCase())).map((wallet) => (
                    <tr key={wallet.user_id} className="hover:bg-gray-50">
                      <td className="px-5 py-3 font-bold text-gray-800">{wallet.user_id?.slice(0, 8).toUpperCase()}</td>
                      <td className="px-5 py-3 font-mono text-gray-500">{wallet.user_id}</td>
                      <td className="px-5 py-3 font-bold text-emerald-600 text-sm">${Number(wallet.balance || 0).toFixed(2)}</td>
                      <td className="px-5 py-3 text-right">
                        <button onClick={() => { setEditingWallet(wallet); setNewBalance(wallet.balance?.toString() || '0'); setAddAmount('') }} className="inline-flex items-center space-x-1 bg-blue-600 text-white hover:bg-blue-700 px-3 py-1.5 rounded-lg font-medium">
                          <Edit3 size={13} /><span>ငွေပမာဏ ပြင်မည်</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ORDERS */}
        {activeTab === 'orders' && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100"><h2 className="font-bold text-gray-800 text-sm">အော်ဒါများ စီမံခန့်ခွဲရန်</h2></div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500">
                  <tr>
                    <th className="px-5 py-3">Order ID</th>
                    <th className="px-5 py-3">User ID</th>
                    <th className="px-5 py-3">ပမာဏ</th>
                    <th className="px-5 py-3">Status ပြောင်းရန်</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td className="px-5 py-3 font-mono">{order.id?.toString().slice(0, 8)}</td>
                      <td className="px-5 py-3 font-bold">{order.user_id?.slice(0, 8).toUpperCase()}</td>
                      <td className="px-5 py-3 font-bold">${Number(order.total_amount || order.price || 0).toFixed(2)}</td>
                      <td className="px-5 py-3">
                        <select value={order.status || 'payment'} onChange={(e) => handleOrderStatusChange(order.id, e.target.value)} className="border border-gray-300 rounded px-2.5 py-1 text-xs">
                          <option value="payment">Payment</option>
                          <option value="shipment">Shipment</option>
                          <option value="delivery">Delivery</option>
                          <option value="review">Review</option>
                          <option value="refund">Refund</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {activeTab === 'settings' && (
          <div className="bg-white rounded-xl shadow-sm p-5 space-y-4">
            <h2 className="font-bold text-gray-800 text-sm border-b pb-3">Admin လုပ်ပိုင်ခွင့်နှင့် ငွေသွင်းဆက်တင်များ</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="font-semibold text-gray-600 block mb-1">လက်ရှိ Admin Username</label>
                <input type="text" disabled value={ADMIN_CREDENTIALS.username} className="w-full px-3 py-2 bg-gray-100 border rounded-lg font-bold text-gray-700" />
              </div>
              <div>
                <label className="font-semibold text-gray-600 block mb-1">အနည်းဆုံး ငွေသွင်းပမာဏ (Min Deposit $)</label>
                <input type="number" value={minDeposit} onChange={(e) => setMinDeposit(e.target.value)} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div className="md:col-span-2">
                <label className="font-semibold text-gray-600 block mb-1">ဆိုင်၏ Crypto Deposit Wallet လိပ်စာ</label>
                <input type="text" value={depositAddress} onChange={(e) => setDepositAddress(e.target.value)} className="w-full px-3 py-2 border rounded-lg font-mono" />
              </div>
            </div>
            <button onClick={() => alert('Admin ဆက်တင်များ သိမ်းဆည်းပြီးပါပြီ။')} className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-emerald-700">ဆက်တင်များ သိမ်းဆည်းမည်</button>
          </div>
        )}
      </div>

      {editingWallet && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4">
            <h3 className="font-bold text-gray-900 text-base">User Balance & Deposit ပမာဏ ပြင်ဆင်ရန်</h3>
            <div className="bg-gray-50 p-3 rounded-xl text-xs space-y-1">
              <div>User ID: <span className="font-bold">{editingWallet.user_id?.slice(0, 8).toUpperCase()}</span></div>
              <div>လက်ရှိ Balance: <span className="font-bold text-emerald-600">${Number(editingWallet.balance || 0).toFixed(2)}</span></div>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 block mb-1">နည်းလမ်း (၁) — ငွေပမာဏ အသစ်ထပ်ပေါင်းထည့်ရန် (+ Add Deposit $)</label>
              <input type="number" step="0.01" placeholder="ဥပမာ - 100" value={addAmount} onChange={(e) => setAddAmount(e.target.value)} className="w-full px-3 py-2 border border-emerald-300 rounded-lg text-sm font-bold text-emerald-700" />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 block mb-1">နည်းလမ်း (၂) — စုစုပေါင်း Balance ကို တိုက်ရိုက်ပြောင်းရန် ($)</label>
              <input type="number" step="0.01" value={newBalance} disabled={addAmount !== ''} onChange={(e) => setNewBalance(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-bold disabled:bg-gray-100" />
            </div>
            <div className="flex justify-end space-x-2 pt-2">
              <button onClick={() => setEditingWallet(null)} className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg">ပယ်ဖျက်မည်</button>
              <button onClick={handleSaveBalance} className="px-4 py-2 text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg">အတည်ပြု သိမ်းဆည်းမည်</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}