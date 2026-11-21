'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { ChevronLeft, Eye, EyeOff } from 'lucide-react'
import AgreementModal, { AgreementType } from '@/components/AgreementModal'

function phoneToAuthEmail(countryCode: string, rawPhone: string) {
  const cleanCode = countryCode.replace(/\D/g, '')
  const cleanNumber = rawPhone.trim().replace(/^0+/, '').replace(/\D/g, '')
  return `${cleanCode}${cleanNumber}@phone.local`
}

function formatFullPhone(countryCode: string, rawPhone: string) {
  const cleanNumber = rawPhone.trim().replace(/^0+/, '').replace(/\D/g, '')
  return `${countryCode}${cleanNumber}`
}

export default function RegisterPage() {
  const router = useRouter()
  const [regType, setRegType] = useState<'phone' | 'mail'>('phone')
  const [countryCode, setCountryCode] = useState('+33')
  const [identifier, setIdentifier] = useState('')
  const [username, setUsername] = useState('')
  const [verificationCode, setVerificationCode] = useState('')
  const [generatedCode, setGeneratedCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [agreeTerms, setAgreeTerms] = useState(true)
  const [activeAgreement, setActiveAgreement] = useState<AgreementType>(null)

  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const handleSendCode = () => {
    setErrorMsg('')
    setSuccessMsg('')

    if (!identifier.trim()) {
      setErrorMsg(
        regType === 'phone'
          ? 'Please enter your phone number first.'
          : 'Please enter your email address first.'
      )
      return
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString()
    setGeneratedCode(code)
    setVerificationCode(code)
    setSuccessMsg(`Verification code sent: ${code}`)
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')

    if (!identifier.trim()) {
      setErrorMsg(
        regType === 'phone'
          ? 'Please enter your phone number.'
          : 'Please enter your email address.'
      )
      return
    }

    if (!generatedCode || verificationCode.trim() !== generatedCode) {
      setErrorMsg('Please get and enter a valid 6-digit verification code.')
      return
    }

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.')
      return
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.')
      return
    }

    if (!agreeTerms) {
      setErrorMsg('You must agree to the Registration and Privacy Agreements.')
      return
    }

    setLoading(true)

    if (regType === 'phone') {
      const fullPhone = formatFullPhone(countryCode, identifier)
      const authEmail = phoneToAuthEmail(countryCode, identifier)

      const { data, error } = await supabase.auth.signUp({
        email: authEmail,
        password: password,
        options: {
          data: {
            username: username.trim(),
            phone: fullPhone,
            login_type: 'phone',
          },
        },
      })

      setLoading(false)

      if (error) {
        setErrorMsg(error.message)
      } else if (data.session) {
        router.push('/mine')
      } else {
        setSuccessMsg('Registration successful! You can now log in with your phone number.')
      }
    } else {
      const { data, error } = await supabase.auth.signUp({
        email: identifier.trim(),
        password: password,
        options: {
          data: {
            username: username.trim(),
            login_type: 'email',
          },
        },
      })

      setLoading(false)

      if (error) {
        setErrorMsg(error.message)
      } else if (data.session) {
        router.push('/mine')
      } else {
        setSuccessMsg('Registration successful! You can now log in.')
      }
    }
  }

  return (
    <div className="min-h-screen bg-white pb-10 max-w-md mx-auto relative shadow-xl font-sans px-6 pt-4">
      <div className="flex items-center justify-between mb-4">
        <Link href="/login" className="text-gray-800">
          <ChevronLeft size={24} />
        </Link>
        <h1 className="text-base font-medium text-gray-800">register</h1>
        <div className="w-6"></div>
      </div>

      <div className="text-center mb-6">
        <div className="inline-block bg-orange-500 text-white font-bold text-xs px-2.5 py-1 rounded mb-1">
          AMAZON
        </div>
        <p className="text-[11px] text-gray-400">Genuine low price guaranteed</p>
      </div>

      <div className="flex space-x-8 border-b border-gray-100 mb-6 text-sm">
        <button
          type="button"
          onClick={() => {
            setRegType('phone')
            setIdentifier('')
            setVerificationCode('')
            setGeneratedCode('')
            setErrorMsg('')
            setSuccessMsg('')
          }}
          className={`pb-2 relative font-medium ${regType === 'phone' ? 'text-blue-600 font-semibold' : 'text-gray-400'}`}
        >
          cellphone number
          {regType === 'phone' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600"></div>}
        </button>
        <button
          type="button"
          onClick={() => {
            setRegType('mail')
            setIdentifier('')
            setVerificationCode('')
            setGeneratedCode('')
            setErrorMsg('')
            setSuccessMsg('')
          }}
          className={`pb-2 relative font-medium ${regType === 'mail' ? 'text-blue-600 font-semibold' : 'text-gray-400'}`}
        >
          Mail
          {regType === 'mail' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600"></div>}
        </button>
      </div>

      {errorMsg && (
        <div className="bg-red-50 text-red-600 text-xs p-3 rounded-lg mb-4 border border-red-200">
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="bg-green-50 text-green-700 text-xs p-3 rounded-lg mb-4 border border-green-200">
          {successMsg}
        </div>
      )}

      <form onSubmit={handleRegister} className="space-y-6">
        {regType === 'phone' ? (
          <div className="flex items-center border-b border-gray-200 pb-2 relative">
            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="bg-transparent text-xs text-gray-800 focus:outline-none mr-2 pr-1 cursor-pointer max-w-[130px]"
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
              <option value="+358">Finland (+358)</option>
              <option value="+353">Ireland (+353)</option>
              <option value="+351">Portugal (+351)</option>
              <option value="+48">Poland (+48)</option>
              <option value="+420">Czech Rep (+420)</option>
              <option value="+36">Hungary (+36)</option>
              <option value="+40">Romania (+40)</option>
              <option value="+359">Bulgaria (+359)</option>
              <option value="+385">Croatia (+385)</option>
              <option value="+30">Greece (+30)</option>
              <option value="+357">Cyprus (+357)</option>
              <option value="+372">Estonia (+372)</option>
              <option value="+371">Latvia (+371)</option>
              <option value="+370">Lithuania (+370)</option>
              <option value="+352">Luxembourg (+352)</option>
              <option value="+356">Malta (+356)</option>
              <option value="+421">Slovakia (+421)</option>
              <option value="+386">Slovenia (+386)</option>
              <option value="+355">Albania (+355)</option>
              <option value="+376">Andorra (+376)</option>
              <option value="+375">Belarus (+375)</option>
              <option value="+387">Bosnia (+387)</option>
              <option value="+354">Iceland (+354)</option>
              <option value="+373">Moldova (+373)</option>
              <option value="+377">Monaco (+377)</option>
              <option value="+382">Montenegro (+382)</option>
              <option value="+389">North Macedonia (+389)</option>
              <option value="+378">San Marino (+378)</option>
              <option value="+381">Serbia (+381)</option>
              <option value="+380">Ukraine (+380)</option>
              <option value="+95">Myanmar (+95)</option>
              <option value="+65">Singapore (+65)</option>
              <option value="+1">USA/Canada (+1)</option>
            </select>
            <input
              type="tel"
              required
              placeholder="Phone number"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full text-sm focus:outline-none placeholder-gray-300 text-gray-800"
            />
          </div>
        ) : (
          <div className="flex items-center border-b border-gray-200 pb-2 relative">
            <input
              type="email"
              required
              placeholder="Mail"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full text-sm focus:outline-none placeholder-gray-300 text-gray-800"
            />
          </div>
        )}

        {/* Verification Code */}
        <div className="flex items-center justify-between border-b border-gray-200 pb-2 relative">
          <input
            type="text"
            required
            placeholder="Verification code"
            value={verificationCode}
            onChange={(e) => setVerificationCode(e.target.value)}
            className="w-full text-sm focus:outline-none placeholder-gray-300 text-gray-800 pr-24"
          />
          <button
            type="button"
            onClick={handleSendCode}
            className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap cursor-pointer"
          >
            Get Code
          </button>
        </div>

        <div className="flex items-center border-b border-gray-200 pb-2 relative">
          <input
            type="text"
            required
            placeholder="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full text-sm focus:outline-none placeholder-gray-300 text-gray-800"
          />
        </div>

        <div className="flex items-center border-b border-gray-200 pb-2 relative">
          <input
            type={showPassword ? 'text' : 'password'}
            required
            placeholder="Please enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full text-sm focus:outline-none placeholder-gray-300 text-gray-800 pr-12"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-0 text-gray-400 hover:text-gray-600 flex items-center space-x-1"
          >
            <span className="text-gray-200">|</span>
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>

        <div className="flex items-center border-b border-gray-200 pb-2 relative">
          <input
            type={showPassword ? 'text' : 'password'}
            required
            placeholder="Confirm Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full text-sm focus:outline-none placeholder-gray-300 text-gray-800 pr-12"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-0 text-gray-400 hover:text-gray-600 flex items-center space-x-1"
          >
            <span className="text-gray-200">|</span>
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>

        <div className="flex items-center text-[11px] text-gray-500 pt-2">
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

        <button
          type="submit"
          disabled={loading}
          className="w-full mt-6 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-medium py-3 rounded-full text-sm transition-colors shadow-sm"
        >
          {loading ? 'Processing...' : 'register log in'}
        </button>
      </form>

      <AgreementModal
        type={activeAgreement}
        onClose={() => setActiveAgreement(null)}
      />
    </div>
  )
}