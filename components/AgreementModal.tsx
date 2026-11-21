'use client'

import { X } from 'lucide-react'

export type AgreementType = 'registration' | 'privacy' | null

interface AgreementModalProps {
  type: AgreementType
  onClose: () => void
}

export default function AgreementModal({ type, onClose }: AgreementModalProps) {
  if (!type) return null

  const isRegistration = type === 'registration'

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl border border-gray-200 max-w-2xl w-full max-h-[82vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <h2 className="text-base font-bold text-gray-900">
            {isRegistration ? 'Registration Agreement' : 'Privacy Agreement'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800 cursor-pointer"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs sm:text-sm text-gray-700 leading-relaxed">
          {isRegistration ? (
            <>
              <p className="text-xs text-gray-500">
                <strong>Amazon wholesales</strong> — Last Updated: April 2014
              </p>
              <p>
                Welcome to <strong>Amazon wholesales</strong>. By registering an
                account, logging in, or using any features, pages, or services on
                our platform (collectively, the <strong>"Service"</strong>),
                you agree to be bound by this{' '}
                <strong>Registration Agreement</strong> (these{' '}
                <strong>"Terms"</strong>). Please read these Terms
                carefully before continuing.
              </p>

              <div className="space-y-1.5">
                <h3 className="font-bold text-gray-900">1. Acceptance of Terms</h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    By checking the agreement box, logging in, or registering on{' '}
                    <strong>Amazon wholesales</strong>, you confirm that you have
                    read, understood, and accepted these Terms and our{' '}
                    <strong>Privacy Agreement</strong>.
                  </li>
                  <li>
                    We may update these Terms from time to time. Continued use of
                    the Service after changes take effect constitutes your
                    acceptance of the updated Terms.
                  </li>
                </ul>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-bold text-gray-900">
                  2. Account Registration & Eligibility
                </h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    You must be of legal age and legally capable of entering into
                    an agreement to create an account.
                  </li>
                  <li>
                    You agree to provide accurate, current, and complete
                    information (such as your email address, phone number,
                    username, and required account or store details) and keep it
                    updated.
                  </li>
                </ul>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-bold text-gray-900">
                  3. Account Security & Responsibility
                </h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    You are solely responsible for keeping your password and login
                    credentials confidential and for all actions taken under your
                    account.
                  </li>
                  <li>
                    Notify support immediately if you suspect unauthorized access
                    or misuse of your account.
                  </li>
                  <li>
                    <strong>Amazon wholesales</strong> is not responsible for
                    losses resulting from weak password security or failure to
                    protect your login credentials.
                  </li>
                </ul>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-bold text-gray-900">
                  4. Platform Use, Orders & Conduct
                </h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    <strong>Amazon wholesales</strong> provides an online platform
                    for browsing, ordering, and managing accounts or stores in
                    accordance with platform rules.
                  </li>
                  <li>
                    You agree not to engage in fraud, false or misleading
                    information, unauthorized access, abuse, harassment, or any
                    unlawful activity.
                  </li>
                  <li>
                    Violations may result in restrictions, suspension, or
                    termination of the account in accordance with platform
                    policies.
                  </li>
                </ul>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-bold text-gray-900">
                  5. Intellectual Property & Liability
                </h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    All platform layouts, branding elements, text, graphics, and
                    software belong to <strong>Amazon wholesales</strong> or
                    their respective owners.
                  </li>
                  <li className="font-semibold text-gray-900">
                    The Service is provided on an "as is" and
                    "as available" basis without warranties of any
                    kind. To the fullest extent permitted by law, Amazon
                    wholesales is not liable for indirect, incidental, or
                    consequential damages or losses arising from use of the
                    Service.
                  </li>
                </ul>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs text-gray-500">
                <strong>Amazon wholesales</strong> — Last Updated: April 2014
              </p>
              <p>
                <strong>Amazon wholesales</strong> respects your privacy and is
                committed to protecting the personal information you provide when
                using our website and services.
              </p>

              <div className="space-y-1.5">
                <h3 className="font-bold text-gray-900">
                  1. Information We Collect
                </h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    <strong>Account & Contact Data:</strong> Email address,
                    phone number, username, name, and profile or verification
                    information you submit when registering or updating your
                    account.
                  </li>
                  <li>
                    <strong>Usage & Order Data:</strong> Login activity,
                    orders, messages, support inquiries, device/browser details,
                    and basic technical logs needed to operate and secure the
                    platform.
                  </li>
                </ul>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-bold text-gray-900">
                  2. How We Use Your Information
                </h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    To create and manage your account, authenticate logins, and
                    deliver requested services.
                  </li>
                  <li>
                    To process orders, customer support requests, and account
                    notifications.
                  </li>
                  <li>
                    To detect fraud, prevent abuse, maintain security, and comply
                    with applicable legal obligations.
                  </li>
                </ul>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-bold text-gray-900">
                  3. Sharing & Security
                </h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    We do not sell your personal information to unauthorized third
                    parties.
                  </li>
                  <li>
                    Information may be shared only with necessary
                    service/infrastructure providers or where required by law or
                    lawful authority to protect users and platform security.
                  </li>
                  <li>
                    We use reasonable administrative and technical safeguards to
                    protect data, though no online system can guarantee absolute
                    security.
                  </li>
                </ul>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-bold text-gray-900">
                  4. Your Choices & Rights
                </h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    You may review or update your account details through your
                    account settings or contact support for assistance regarding
                    your account data.
                  </li>
                </ul>
              </div>
            </>
          )}
        </div>

        <div className="px-5 py-3 border-t border-gray-200 bg-gray-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}