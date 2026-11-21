'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { ChevronLeft, Eye, EyeOff, Globe } from 'lucide-react'
import AgreementModal, { AgreementType } from '@/components/AgreementModal'

export default function LoginPage() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<'Email/Username' | 'cellphone'>('cellphone')
  const [countryCode, setCountryCode] = useState('+33') // Default to France (+33)
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [agreeTerms, setAgreeTerms] = useState(true)
  const [activeAgreement, setActiveAgreement] = useState<AgreementType>(null)

  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const checkIfShopRemoved = async (uid: string) => {
    const { data: stats } = await supabase
      .from('store_stats')
      .select('is_removed')
      .eq('user_id', uid)
      .maybeSingle()

    if (stats?.is_removed) {
      return true
    }

    const { data: userProds } = await supabase
      .from('user_products')
      .select('id')
      .eq('user_id', uid)
      .limit(1)

    // store_stats row ဖျက်ခံထားရပြီး user_products လည်း မရှိတော့ပါက ဖယ်ရှားခံရသောဆိုင်အဖြစ် သတ်မှတ်ခြင်း
    if (!stats && (!userProds || userProds.length === 0)) {
      return true
    }

    return false
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')

    if (!agreeTerms) {
      setErrorMsg('You must agree to the Registration and Privacy Agreements.')
      return
    }

    setLoading(true)

    // Remove leading zero from phone number if user typed it (e.g. 06... -> 6...)
    const formattedIdentifier = activeTab === 'cellphone' 
      ? identifier.trim().replace(/^0+/, '') 
      : identifier.trim()

    const cleanCode = countryCode.replace(/\D/g, '')
    const cleanPhoneNumber = formattedIdentifier.replace(/\D/g, '')

    const credentials = activeTab === 'cellphone' 
      ? { email: `${cleanCode}${cleanPhoneNumber}@phone.local`, password }
      : { email: formattedIdentifier, password }

    const { data, error } = await supabase.auth.signInWithPassword(credentials)

    if (error) {
      setLoading(false)
      setErrorMsg(error.message)
      return
    }

    if (data.session?.user?.id) {
      const isRemoved = await checkIfShopRemoved(data.session.user.id)
      if (isRemoved) {
        await supabase.auth.signOut()
        setLoading(false)
        setErrorMsg('This store has been removed by Amazon, so you can no longer log in. Please contact customer service to reopen your store.')
        return
      }
    }

    setLoading(false)

    if (data.session) {
      router.push('/mine')
    }
  }

  return (
    <div className="min-h-screen bg-white pb-10 max-w-md mx-auto relative shadow-xl font-sans px-6 pt-4">
      
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <Link href="/" className="text-gray-800 hover:text-gray-600">
          <ChevronLeft size={24} />
        </Link>
        <div className="flex items-center space-x-1 text-xs text-gray-700 cursor-pointer">
          <Globe size={14} />
          <span>English</span>
        </div>
      </div>

      {/* Brand Title */}
      <div className="flex flex-col items-center text-center mb-6">
        <div className="bg-[#FF6600] text-white px-5 py-2.5 rounded-xl mb-2 shadow-md flex flex-col items-center justify-center select-none">
          <span className="text-2xl font-extrabold tracking-tight leading-none lowercase">
            amazon
          </span>
          <svg
            viewBox="0 0 120 26"
            className="w-24 h-5 mt-1 overflow-visible"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M12 5C34 19 72 20 98 8"
              stroke="#FFFFFF"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              d="M90 4L101 7.5L96.5 18"
              stroke="#FFFFFF"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <p className="text-[11px] text-gray-400">Genuine low price guaranteed</p>
      </div>

      {/* Tabs */}
      <div className="flex space-x-8 border-b border-gray-100 mb-6 text-sm">
        <button
          type="button"
          onClick={() => { setActiveTab('Email/Username'); setIdentifier(''); setErrorMsg(''); }}
          className={`pb-2 relative font-medium ${activeTab === 'Email/Username' ? 'text-blue-600 font-semibold' : 'text-gray-400'}`}
        >
          Email/Username
          {activeTab === 'Email/Username' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600"></div>}
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab('cellphone'); setIdentifier(''); setErrorMsg(''); }}
          className={`pb-2 relative font-medium ${activeTab === 'cellphone' ? 'text-blue-600 font-semibold' : 'text-gray-400'}`}
        >
          cellphone number
          {activeTab === 'cellphone' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600"></div>}
        </button>
      </div>

      {errorMsg && (
        <div className="bg-red-50 text-red-600 text-xs p-3 rounded-lg mb-4 border border-red-200">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-6">
        {activeTab === 'cellphone' ? (
          <div className="flex items-center border-b border-gray-200 pb-2 relative">
            {/* Country Code Selector */}
            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="bg-gray-50 border border-gray-300 text-xs text-gray-800 focus:outline-none focus:ring-1 focus:ring-blue-500 mr-2 px-2 py-1.5 rounded cursor-pointer"
            >
              <option value="+33">France (+33)</option>
              <option value="+49">Germany (+49)</option>
              <option value="+44">UK (+44)</option>
              <option value="+34">Spain (+34)</option>
              <option value="+39">Italy (+39)</option>
              <option value="+31">Netherlands (+31)</option>
              <option value="+32">Belgium (+32)</option>
              <option value="+41">Switzerland (+41)</option>
              <option value="+43">Austria (+43)</option>
              <option value="+46">Sweden (+46)</option>
              <option value="+47">Norway (+47)</option>
              <option value="+45">Denmark (+45)</option>
              <option value="+95">Myanmar (+95)</option>
              <option value="+1">USA/Canada (+1)</option>
            </select>
            <input
              type="tel"
              required
              placeholder="Phone number"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full text-sm focus:outline-none placeholder-gray-300 text-gray-800 bg-transparent"
            />
          </div>
        ) : (
          <div className="flex items-center border-b border-gray-200 pb-2 relative">
            <input
              type="text"
              required
              placeholder="Email/Username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full text-sm focus:outline-none placeholder-gray-300 text-gray-800 bg-transparent"
            />
          </div>
        )}

        {/* Password */}
        <div className="flex items-center justify-between border-b border-gray-200 pb-2 relative">
          <input
            type={showPassword ? 'text' : 'password'}
            required
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full text-sm focus:outline-none placeholder-gray-300 text-gray-800 pr-12 bg-transparent"
          />
          <div className="flex items-center space-x-2 absolute right-0">
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-gray-400 hover:text-gray-600"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
            <span className="text-gray-200">|</span>
            <Link href="/forgot-password" className="text-xs text-gray-400 hover:text-gray-600 whitespace-nowrap">
              Forgot password
            </Link>
          </div>
        </div>

        {/* Terms */}
        <div className="flex items-center text-[11px] text-gray-500 pt-1">
          <input 
            type="checkbox" 
            checked={agreeTerms}
            onChange={(e) => setAgreeTerms(e.target.checked)}
            className="accent-green-600 w-3.5 h-3.5 mr-2 rounded cursor-pointer" 
          />
          <span>By logging in you agree</span>
          <button
            type="button"
            onClick={() => setActiveAgreement('registration')}
            className="text-blue-600 mx-1 hover:underline cursor-pointer"
          >
            《Registration Agreement》
          </button>
          <span>and</span>
          <button
            type="button"
            onClick={() => setActiveAgreement('privacy')}
            className="text-blue-600 ml-1 hover:underline cursor-pointer"
          >
            《Privacy Agreement》
          </button>
        </div>

        {/* Login Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full mt-6 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-medium py-3 rounded-full text-sm transition-colors shadow-sm"
        >
          {loading ? 'Processing...' : 'Log in'}
        </button>
      </form>

      {/* Footer Links */}
      <div className="flex justify-between items-center text-xs text-gray-500 mt-6 pt-4 border-t border-gray-100">
        <button type="button" className="hover:underline">SMS verification code login</button>
        <Link href="/register" className="text-green-600 font-medium hover:underline">
          New User Registration
        </Link>
      </div>

      <AgreementModal
        type={activeAgreement}
        onClose={() => setActiveAgreement(null)}
      />

    </div>
  )
}