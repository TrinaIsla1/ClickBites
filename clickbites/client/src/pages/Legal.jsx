import { useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

const UPDATED = 'December 4, 2026'
const CONTACT = 'ClickBites@gmail.com' // TODO: replace with your real contact email

const TERMS = [
  [
    '1. About ClickBites',
    [
      'ClickBites helps people in Calbayog City discover local food businesses and helps those businesses promote themselves. ClickBites is for food discovery and business promotion only. We do not take food orders, process payments, or deliver food.',
    ],
  ],
  [
    '2. Accepting these Terms',
    [
      'By creating an account or using ClickBites, you agree to these Terms and to our Privacy Policy. If you do not agree, please do not use the service.',
    ],
  ],
  [
    '3. Your account',
    [
      'You must give accurate information when you sign up, including your name, email address and Philippine mobile number.',
      'You are responsible for keeping your password safe and for everything done through your account. Tell us right away if you think someone else is using it.',
      'ClickBites has three kinds of accounts: customers, business owners and administrators. Each can only use the features that belong to its role.',
      'For security, business owner and administrator accounts are signed out automatically after 15 minutes of inactivity.',
    ],
  ],
  [
    '4. Reviews and other content',
    [
      'Reviews, ratings and photos you post must be honest, based on your own experience, and respectful.',
      'Do not post anything that is false, misleading, abusive, hateful, unlawful, or that exposes someone else\u2019s personal information.',
      'You keep ownership of what you post, but you give ClickBites permission to display it on the platform so other users can see it.',
      'We may remove content that breaks these Terms.',
    ],
  ],
  [
    '5. Business owners',
    [
      'Business owners are responsible for keeping their shop details, menu items, prices, hours and photos accurate and up to date.',
      'You may only list a business you own or are authorised to manage. Do not post fake reviews of your own shop or of your competitors.',
    ],
  ],
  [
    '6. What you must not do',
    [
      'Do not break the law, harass others, impersonate anyone, or try to get into accounts or parts of the system that are not yours.',
      'Do not interfere with how the site works, scrape it, or upload harmful files or code.',
    ],
  ],
  [
    '7. Suspension and removal',
    [
      'We may warn, suspend or remove accounts, listings or content that break these Terms or put other users at risk. A suspended account cannot log in until an administrator restores it.',
      'You can stop using ClickBites at any time. To have your account deleted, contact us.',
    ],
  ],
  [
    '8. Accuracy and responsibility',
    [
      'Shop information is provided by business owners and users. We try to keep it correct, but we cannot guarantee that every detail, price or opening hour is up to date. Please confirm with the shop before you visit.',
      'ClickBites is not responsible for the food, service or conduct of the businesses listed, or for transactions between you and a business.',
      'The service is provided \u201Cas is\u201D. To the extent allowed by law, ClickBites is not liable for losses that come from using, or being unable to use, the platform.',
    ],
  ],
  [
    '9. Changes to these Terms',
    [
      'We may update these Terms from time to time. The date at the top shows when they were last changed. If you keep using ClickBites after an update, you accept the new version.',
    ],
  ],
  ['10. Contact', [`Questions about these Terms? Email us at ${CONTACT}.`]],
]

const PRIVACY = [
  [
    '1. Our commitment',
    [
      'ClickBites respects your privacy and handles personal data in line with the Philippine Data Privacy Act of 2012 (Republic Act No. 10173). This policy explains what we collect, why, and the choices you have.',
    ],
  ],
  [
    '2. What we collect',
    [
      'Account details: your full name, email address, Philippine mobile number and password. Your password is handled by our sign-in provider and is not readable by us.',
      'Profile information: your profile photo (if you add one) and the Unique Customer ID we give you.',
      'Activity on ClickBites: the reviews and ratings you post, and the shops and food items you save.',
      'For business owners: the business details you submit, such as shop name, address, hours, menu and photos.',
      'Basic technical data needed to keep you signed in and to protect the service, such as your session and last activity time.',
    ],
  ],
  [
    '3. How we use it',
    [
      'To create and secure your account, and to verify your email with a one-time code.',
      'To show your reviews, ratings and saved shops, and to personalise what you see.',
      'To display business listings and let owners manage them.',
      'To keep ClickBites safe, prevent abuse, and act on reports.',
      'To contact you about your account, such as verification codes and password resets.',
    ],
  ],
  [
    '4. What other people can see',
    [
      'Your reviews and ratings are visible to other users along with your display name. Your email address, mobile number and password are never shown publicly.',
      'Business listing details entered by owners are public so customers can find them.',
    ],
  ],
  [
    '5. Sharing',
    [
      'We do not sell your personal data.',
      'We use trusted service providers to run ClickBites, such as our authentication and database host and our email delivery service. They only process data for the purpose of running the service.',
      'We may disclose information if the law requires it or to protect users and the platform.',
    ],
  ],
  [
    '6. Storage and security',
    [
      'We use access controls, login protection and automatic sign-out for owner and administrator accounts to protect your data. No online service is completely risk-free, so please use a strong, unique password.',
      'We keep your data while your account is active and for as long as needed to run the service or meet legal obligations.',
    ],
  ],
  [
    '7. Your rights',
    [
      'Under the Data Privacy Act you may ask to access your personal data, correct it, object to certain uses, or have it deleted or blocked, and you may withdraw your consent at any time.',
      `To use these rights, email us at ${CONTACT}. You may also file a complaint with the National Privacy Commission.`,
    ],
  ],
  [
    '8. Children',
    [
      'ClickBites is not meant for children who are too young to agree to these terms on their own. If you think a child has given us personal data, contact us and we will remove it.',
    ],
  ],
  [
    '9. Changes to this policy',
    [
      'We may update this policy. The date at the top shows the latest version. We will post any significant change on ClickBites.',
    ],
  ],
  ['10. Contact', [`Privacy questions? Email us at ${CONTACT}.`]],
]

/* Turns the contact email inside a sentence into a mailto link that wraps cleanly on phones */
const renderText = (t) =>
  t.split(CONTACT).flatMap((part, i, arr) =>
    i < arr.length - 1
      ? [
          part,
          <a key={i} className="link mail-link" href={`mailto:${CONTACT}`}>
            {CONTACT}
          </a>,
        ]
      : [part],
  )

function Body({ isPrivacy }) {
  const sections = isPrivacy ? PRIVACY : TERMS
  return (
    <>
      <h1>{isPrivacy ? 'Privacy Policy' : 'Terms of Service'}</h1>
      <p className="legal-updated">Last updated: {UPDATED}</p>
      <p>
        {isPrivacy
          ? 'This Privacy Policy explains how ClickBites collects, uses and protects your personal information.'
          : 'Welcome to ClickBites. Please read these Terms carefully before using the platform.'}
      </p>

      {sections.map(([title, paras]) => (
        <div key={title} className="legal-block">
          <h2>{title}</h2>
          {paras.length > 1 ? (
            <ul>
              {paras.map((t) => (
                <li key={t}>{renderText(t)}</li>
              ))}
            </ul>
          ) : (
            <p>{renderText(paras[0])}</p>
          )}
        </div>
      ))}
    </>
  )
}

/* Full page: /terms and /privacy */
export default function Legal() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const isPrivacy = pathname.startsWith('/privacy')

  return (
    <section className="section legal-page">
      <div className="container">
        <div className="legal-tabs" role="tablist">
          <Link
            to="/terms"
            role="tab"
            aria-selected={!isPrivacy}
            className={!isPrivacy ? 'active' : ''}
            replace
          >
            Terms of Service
          </Link>
          <Link
            to="/privacy"
            role="tab"
            aria-selected={isPrivacy}
            className={isPrivacy ? 'active' : ''}
            replace
          >
            Privacy Policy
          </Link>
        </div>

        <article className="panel legal-card">
          <Body isPrivacy={isPrivacy} />
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() =>
              window.history.length > 1 ? navigate(-1) : navigate('/home')
            }
          >
            Go back
          </button>
        </article>
      </div>
    </section>
  )
}

/* Pop-up version: opens on top of the sign-up page, so no new tab and the form keeps what was typed */
export function LegalModal({ kind, onClose, onSwitch }) {
  const isPrivacy = kind === 'privacy'
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && closeRef.current()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [])

  return (
    <div
      className="modal-overlay open legal-modal"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isPrivacy ? 'Privacy Policy' : 'Terms of Service'}
    >
      <div
        className="modal-card legal-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="legal-modal-head">
          <div className="legal-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={!isPrivacy}
              className={!isPrivacy ? 'active' : ''}
              onClick={() => onSwitch('terms')}
            >
              Terms
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isPrivacy}
              className={isPrivacy ? 'active' : ''}
              onClick={() => onSwitch('privacy')}
            >
              Privacy Policy
            </button>
          </div>
          <button
            type="button"
            className="legal-close"
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
        </div>
        <div className="legal-card legal-in-modal">
          <Body isPrivacy={isPrivacy} />
        </div>
      </div>
    </div>
  )
}
