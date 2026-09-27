import {FREE_ACCESS_MODE} from "../../shared/src/access-mode.js";
/* legal policies: dashboard me share hone wale data aur helpers. */
export type PolicyPoint = {
  id: string;
  title: string;
  text: string;
};
export type Policy = {
  id: string;
  path: string;
  title: string;
  short: string;
  summary: string;
  sections: {
    id: string;
    title: string;
    points: PolicyPoint[];
  }[];
};
// Prix service policies. Purchase-specific terms and statutory rights still apply.
const STORED_POLICIES: Policy[] = [
  {
    "id": "terms",
    "path": "/terms",
    "title": "Terms of service",
    "short": "Using Prix",
    "summary": "Terms for using the Prix website, Discord bot, plans and support services.",
    "sections": [
      {
        "id": "about",
        "title": "01 · Prix and this agreement",
        "points": [
          {
            "id": "about-1",
            "title": "The service",
            "text": "Prix is an independent Discord bot and companion dashboard for server management, community features and command customization. Prix is not operated or endorsed by Discord. These terms cover the website, bot and related support services."
          },
          {
            "id": "about-2",
            "title": "Who can use it",
            "text": "You must meet Discord’s minimum age and the minimum age that applies where you live. If you cannot enter an agreement yourself, ask a parent or guardian to review these terms with you. You must have authority to manage any server you connect."
          },
          {
            "id": "about-3",
            "title": "Connected policies",
            "text": "The Privacy, Cookies, Acceptable Use, and Refunds & Cancellation policies form part of these terms. The Beta policy applies to features identified as beta. Purchase-specific details shown at checkout apply to your order. Nothing in these terms removes rights that applicable law gives you."
          }
        ]
      },
      {
        "id": "access",
        "title": "02 · Accounts and server control",
        "points": [
          {
            "id": "access-1",
            "title": "Sign-in and permissions",
            "text": "Sign in through Discord. Prix checks server permissions before showing protected settings and checks again when saving. A server administrator can delegate dashboard access. Keep your Discord account secure and remove delegation when a staff member leaves."
          },
          {
            "id": "access-2",
            "title": "Configuration and moderation",
            "text": "Review the target, permission and effect before performing moderation or role actions. Confirmations do not make an action reversible. Bot removal stops further activity but does not undo messages, role changes or moderation already performed."
          },
          {
            "id": "access-3",
            "title": "Your content",
            "text": "You retain your rights in the text and media you provide. You permit Prix and its necessary service providers to process and display it to run the features you request. Upload or link only content you have permission to use."
          }
        ]
      },
      {
        "id": "service",
        "title": "03 · Service availability and responsibilities",
        "points": [
          {
            "id": "service-1",
            "title": "Availability",
            "text": "We maintain Prix and work to resolve reported defects. Maintenance, network failures, Discord restrictions and other interruptions can affect availability. No specific uptime or response-time guarantee applies unless expressly included in your plan. Check the result of an action before repeating it."
          },
          {
            "id": "service-2",
            "title": "External services",
            "text": "Discord and other integrations operate under their own terms, permissions and limits. You are responsible for maintaining the Discord permissions needed by your selected features. We will communicate material changes to the features included in a paid plan and provide remedies where required by law."
          },
          {
            "id": "service-3",
            "title": "Suspension and termination",
            "text": "We may restrict access to address misuse, security incidents, non-payment or legal and platform requirements. Where practical, we will explain the reason and allow a review through support. You may stop using Prix at any time. Ending access does not cancel a separate renewal mandate or automatically delete retained data."
          },
          {
            "id": "service-4",
            "title": "Responsibility",
            "text": "You are responsible for configurations and actions you authorize, including moderation decisions and content you submit. We remain responsible for obligations that cannot lawfully be excluded. These terms do not waive remedies for defective service, fraud or other conduct for which liability cannot be limited."
          }
        ]
      },
      {
        "id": "purchases",
        "title": "04 · Plans, orders and payment",
        "points": [
          {
            "id": "purchases-1",
            "title": "Order details",
            "text": "Before confirming a purchase, review the selected server, plan features, limits, duration, currency, total price including applicable taxes and discounts, and any renewal terms. Access applies to the server and period specified in the order unless a transfer is expressly agreed. Free access does not require a payment."
          },
          {
            "id": "purchases-2",
            "title": "Payment and activation",
            "text": "Use only the authorized checkout linked from Prix. Paid access is activated after payment is confirmed and the order is matched to your server. If a payment is pending or access has not appeared, contact support with the order reference before paying again."
          },
          {
            "id": "purchases-3",
            "title": "Renewals and price changes",
            "text": "Fixed-term purchases expire at the end of the purchased period unless renewed. Automatic renewal requires clear disclosure and your authorization at checkout. A price change does not retroactively increase the price of a confirmed order. Changes affecting future renewals will be communicated before they take effect, with an opportunity to cancel."
          },
          {
            "id": "purchases-4",
            "title": "Refunds and cancellation",
            "text": "Refund eligibility, cancellation and payment concerns are covered by the Refunds & Cancellation policy. Any additional purchase-specific entitlement shown at checkout remains applicable to that purchase. Promotional discounts do not remove statutory rights."
          },
          {
            "id": "purchases-5",
            "title": "Policy changes and contact",
            "text": "The effective date identifies the current terms. Material changes will be communicated through the service or a suitable contact channel. Contact the operator listed on this page for questions or disputes. Mandatory consumer protections and access to competent authorities remain unaffected."
          }
        ]
      }
    ]
  },
  {
    "id": "privacy",
    "path": "/privacy",
    "title": "Privacy policy",
    "short": "Your information",
    "summary": "What Prix processes, why it is needed, who receives it and how to request control of your data.",
    "sections": [
      {
        "id": "data",
        "title": "01 · Information we process",
        "points": [
          {
            "id": "data-1",
            "title": "Discord account and servers",
            "text": "Discord sign-in supplies your user ID, username, avatar and server memberships/permissions. Access tokens are kept in an encrypted session cookie to make authorized Discord requests; they are not returned in the session API. We do not request your Discord password."
          },
          {
            "id": "data-2",
            "title": "Commands and enabled modules",
            "text": "Prix processes commands and messages needed for enabled features such as AutoMod, XP, tickets and reminders. Saved records can contain Discord IDs, command inputs, messages you choose to save, configuration, moderation reasons, game progress and economy balances. This is not a promise that all ordinary channel messages are archived."
          },
          {
            "id": "data-3",
            "title": "Support and diagnostics",
            "text": "When you contact us, we store your Discord ID, reply email, category, subject and message. Operational logs can include request IDs, timestamps, errors and network addresses. Do not include passwords, tokens, private payment information or unnecessary personal data in a report."
          },
          {
            "id": "data-4",
            "title": "Purchases and refunds",
            "text": "For a paid order, we process the plan, server, amount, currency, transaction references and payment or refund status needed to deliver access and resolve billing issues. Payment providers handle payment credentials through their own checkout. Never submit a full card number, security code or UPI PIN in a support form."
          }
        ]
      },
      {
        "id": "uses",
        "title": "02 · Purpose and sharing",
        "points": [
          {
            "id": "uses-1",
            "title": "Running the service",
            "text": "We use this information to authenticate you, check access, save configuration, execute requested commands, investigate abuse, respond to support and troubleshoot reliability. Discord API data is not sold or used for advertising profiles or AI model training."
          },
          {
            "id": "uses-2",
            "title": "Who can see it",
            "text": "Server managers and staff can see information their module permissions allow, such as tickets or moderation records. Prix operators can access service records when necessary to operate or support the service. Personal notes and other private command results must still be used with care on shared devices."
          },
          {
            "id": "uses-3",
            "title": "Service providers",
            "text": "Discord handles sign-in and bot delivery. Configured hosting/storage providers process service data. When configured, Brevo receives sender/recipient addresses and email content for delivery. Translation, weather, short-link and anime-media commands call external providers with the input needed for that feature. Avoid sending sensitive text to those commands."
          },
          {
            "id": "uses-4",
            "title": "External links and regions",
            "text": "Opening a Discord, Instagram or email contact link takes you to that provider. Linked media may contact its host when loaded. Providers can process data outside your country under their own terms and privacy practices."
          }
        ]
      },
      {
        "id": "retention",
        "title": "03 · Retention and choices",
        "points": [
          {
            "id": "retention-1",
            "title": "Browser storage",
            "text": "Discord sessions last at most one hour in this build; OAuth state lasts ten minutes. Owner preview lasts up to one hour and optional local-owner sessions up to eight hours. Cookie and browser-storage details appear in the Cookies policy."
          },
          {
            "id": "retention-2",
            "title": "Support and email records",
            "text": "The running API periodically deletes support requests older than 90 days, email delivery records older than 30 days and verification challenges older than two days. Cleanup waits if the service is stopped. Email copies already delivered to an inbox and operator backups need separate handling."
          },
          {
            "id": "retention-3",
            "title": "Other service records",
            "text": "Server settings, saved content and game/community records are kept while needed for the enabled service or a legitimate retention requirement. Removing the bot does not automatically erase all server records. Contact support to arrange removal; operators must also review stored data and backups."
          },
          {
            "id": "retention-4",
            "title": "Access, correction and deletion",
            "text": "Use Contact us → Privacy / data request to request a copy, correction or deletion. Identify your Discord account and the relevant server without sending a password or token. We may verify your authority before acting. We explain any data we need to retain and the reason, subject to applicable rights and requirements."
          },
          {
            "id": "retention-5",
            "title": "Email choices",
            "text": "Support submission does not subscribe you to promotional updates. Updates require an explicit opt-in on a verified address and include an unsubscribe link. Unsubscribing does not cancel a support request you already sent."
          }
        ]
      }
    ]
  },
  {
    "id": "refunds",
    "path": "/refunds",
    "title": "Refunds & cancellation",
    "short": "Payments and leaving",
    "summary": "How to cancel access, request a refund and resolve a payment issue.",
    "sections": [
      {
        "id": "billing",
        "title": "01 · Purchases and activation",
        "points": [
          {
            "id": "billing-1",
            "title": "Scope",
            "text": "This policy applies to purchases made through the authorized Prix checkout. The order confirmation identifies your plan, server, paid amount, duration and any renewal terms. Keep the order reference for support."
          },
          {
            "id": "billing-2",
            "title": "Successful and pending payments",
            "text": "A paid plan starts according to the confirmed order after the payment provider confirms payment. A pending bank entry does not by itself confirm activation. If funds were debited but no order was confirmed, contact support with the transaction reference so we can check the payment status. Avoid making repeated payments for the same order."
          },
          {
            "id": "billing-3",
            "title": "Payment information",
            "text": "Enter payment information only in the authorized checkout or payment provider interface. Do not send full card numbers, card security codes, bank passwords or UPI PINs to support. Prix support will not request them."
          }
        ]
      },
      {
        "id": "eligibility",
        "title": "02 · Refund eligibility",
        "points": [
          {
            "id": "eligibility-1",
            "title": "Duplicate or incorrect charges",
            "text": "Report duplicate payments, an amount that differs from your confirmed order, or a payment you do not recognize. We investigate the payment records and arrange a correction or refund where the charge is confirmed to be incorrect. Contact your payment provider promptly about suspected unauthorized activity."
          },
          {
            "id": "eligibility-2",
            "title": "Access not delivered or defective service",
            "text": "If confirmed paid access is not delivered, or the purchased service materially fails to match its description, contact support. We will investigate and provide an appropriate remedy, including restoration, correction or a refund where required by law or the terms of your purchase."
          },
          {
            "id": "eligibility-3",
            "title": "Other refund requests",
            "text": "For a change of mind, an accidental purchase or unused access, send the order details and reason to support. Eligibility depends on the purchase-specific terms, service already supplied and applicable law. Cancellation alone does not guarantee a refund. No blanket exclusion in these policies overrides a statutory refund right."
          },
          {
            "id": "eligibility-4",
            "title": "Discounted purchases",
            "text": "When a refund is approved, it is based on the amount actually paid for the affected purchase, including the applied discount. A promotional code has no separate cash value."
          }
        ]
      },
      {
        "id": "cancel",
        "title": "03 · Cancellation and expiry",
        "points": [
          {
            "id": "cancel-1",
            "title": "Fixed-term plans",
            "text": "A one-time, fixed-term purchase has no recurring charge to cancel. Access ends when its purchased period expires unless you place a new order. Stopping use before expiry does not automatically refund the remaining time; refund rights are handled under this policy."
          },
          {
            "id": "cancel-2",
            "title": "Recurring subscriptions",
            "text": "Where a checkout expressly offers automatic renewal, cancel it using the subscription controls provided with the order or contact support before the next renewal. Check for confirmation. Cancellation stops future renewals; access normally continues to the end of the already-paid period unless a refund, account restriction or other agreed arrangement changes it."
          },
          {
            "id": "cancel-3",
            "title": "Removing the bot or deleting an account",
            "text": "Removing Prix from Discord, revoking its authorization or closing a server does not by itself cancel a payment provider mandate. Cancel a recurring subscription separately. Data deletion requests are handled under the Privacy policy."
          },
          {
            "id": "cancel-4",
            "title": "Free access and downgrades",
            "text": "Free access has no payment to cancel. After paid access expires or is refunded, features may revert to the applicable free limits. You can request assistance with the settings or records affected by the change."
          }
        ]
      },
      {
        "id": "requests",
        "title": "04 · Requesting and receiving a refund",
        "points": [
          {
            "id": "requests-1",
            "title": "Send a request",
            "text": "Use Contact us → Billing / refund query or the published support email. Include the order or transaction reference, payment date, amount, server ID and a concise reason. You may redact unrelated information from a receipt."
          },
          {
            "id": "requests-2",
            "title": "Review",
            "text": "We may verify ownership of the order and request information needed to investigate. We will communicate the outcome and explain any rejection. If more information is needed, we will identify it. Applicable legal response deadlines and remedies remain in effect."
          },
          {
            "id": "requests-3",
            "title": "Refund method and timing",
            "text": "Approved refunds are normally returned through the payment provider to the original payment method. The provider and receiving bank determine when the credit appears. We will provide available refund references or status information; an approval notice is not confirmation that the bank has already credited the funds."
          },
          {
            "id": "requests-4",
            "title": "Rights and disputes",
            "text": "This policy does not restrict mandatory consumer rights or your payment provider’s dispute process. If you disagree with an outcome, reply to support with the order reference and reasons for review. You may also use the complaint or dispute channels available under applicable law."
          }
        ]
      }
    ]
  },
  {
    "id": "cookies",
    "path": "/cookies",
    "title": "Cookies & storage",
    "short": "On your device",
    "summary": "The storage used for sign-in, dashboard preferences and beta notices.",
    "sections": [
      {
        "id": "essential",
        "title": "01 · Essential session cookies",
        "points": [
          {
            "id": "essential-1",
            "title": "Discord session and OAuth state",
            "text": "prix_discord_session stores an encrypted sign-in session for up to one hour. prix_oauth_state links your browser to its login attempt for ten minutes. Both are HttpOnly; secure transport flags are used on HTTPS."
          },
          {
            "id": "essential-2",
            "title": "Owner access and preview",
            "text": "prix_view_as stores an encrypted owner preview preference for up to one hour. prix_owner_session supports optional local owner access for up to eight hours. Previewing as a visitor does not make private APIs public."
          },
          {
            "id": "essential-3",
            "title": "Ending a session",
            "text": "Sign out clears Prix login, OAuth, owner and preview cookies. You can also clear cookies in your browser or revoke Prix in Discord’s Authorized Apps settings."
          }
        ]
      },
      {
        "id": "preferences",
        "title": "02 · Local preferences",
        "points": [
          {
            "id": "preferences-1",
            "title": "Navigation and beta notice",
            "text": "Session storage keeps a short Prix navigation history for the Back button. The beta notice can be dismissed for the current page visit. It appears again on a new visit or reload; the dismissal is not saved in cookies or browser storage. Ignoring the notice is not acceptance of new payment terms or marketing consent."
          },
          {
            "id": "preferences-2",
            "title": "Other dashboard preferences",
            "text": "The dashboard can save local view/preferences used by its controls. Clearing site storage can reset them. Server settings that you explicitly save are stored separately by the service."
          },
          {
            "id": "preferences-3",
            "title": "Tracking",
            "text": "Prix does not install advertising trackers. Essential storage is used to provide features you request; there is no fake “accept all tracking” banner. External sites you open have their own storage policies."
          }
        ]
      }
    ]
  },
  {
    "id": "acceptable-use",
    "path": "/acceptable-use",
    "title": "Acceptable use",
    "short": "Community boundaries",
    "summary": "Use the bot with permission, respect other members and keep your community safe.",
    "sections": [
      {
        "id": "respect",
        "title": "01 · Respect users and permissions",
        "points": [
          {
            "id": "respect-1",
            "title": "Account and server authority",
            "text": "Use only accounts and servers you are allowed to manage. Do not evade role checks, manipulate another server’s settings, obtain other people’s sessions or impersonate Prix support."
          },
          {
            "id": "respect-2",
            "title": "Community safety",
            "text": "Do not use Prix for harassment, raids, spam, scams, illegal content or exposing someone’s private information. Respect opt-outs and Discord’s rules. Fun commands are not permission to target someone who does not want to participate."
          },
          {
            "id": "respect-3",
            "title": "Economy and games",
            "text": "Community points/items have no cash value. Do not sell them for money, use them for real-money wagers or misrepresent them as an investment or payment balance."
          }
        ]
      },
      {
        "id": "resources",
        "title": "02 · Fair use and reporting",
        "points": [
          {
            "id": "resources-1",
            "title": "Service resources",
            "text": "Respect cooldowns and quotas. Do not bypass limits, automate abusive traffic, distribute malware or use support forms to contact unwilling recipients."
          },
          {
            "id": "resources-2",
            "title": "Report and review",
            "text": "Use Contact us → Report a problem to report abuse with relevant message/server IDs. Prix may disable affected functionality while investigating. You can ask support to review a restriction."
          },
          {
            "id": "resources-3",
            "title": "Security findings",
            "text": "Report suspected vulnerabilities privately through the Security policy contact path. Do not access other users’ data, disrupt servers or publish active exploit details."
          }
        ]
      }
    ]
  },
  {
    "id": "beta",
    "path": "/beta",
    "title": "Beta & reliability",
    "short": "What beta means",
    "summary": "Known limits of beta features and how to report errors.",
    "sections": [
      {
        "id": "preview",
        "title": "01 · Using a work in progress",
        "points": [
          {
            "id": "preview-1",
            "title": "Feature maturity",
            "text": "The website and Discord bot are in beta. Commands, integrations and designs may change; some catalog entries are marked limited or in development. Being listed does not certify a feature as fully tested."
          },
          {
            "id": "preview-2",
            "title": "Errors and recovery",
            "text": "Errors, delays and interrupted actions can occur. Check whether a moderation, ticket or settings action already completed before retrying. Keep backups of important configuration and test powerful permissions in a separate server first."
          },
          {
            "id": "preview-3",
            "title": "Notices",
            "text": "The website displays a dismissible beta notice on each new visit or reload. Bot setup offers Ignore and Contact us. Dismissing a notice does not disable error reporting, subscribe you to messages or bypass permission checks."
          }
        ]
      },
      {
        "id": "feedback",
        "title": "02 · Help improve Prix",
        "points": [
          {
            "id": "feedback-1",
            "title": "Useful reports",
            "text": "Tell us the page or command, expected result, actual result, approximate time and any request/error ID. Remove secrets and unrelated personal messages from screenshots."
          },
          {
            "id": "feedback-2",
            "title": "Ways to contact",
            "text": "Use the contact form or a configured Discord, Instagram or email link. Direct messages depend on the receiving platform’s privacy settings. Support can be delayed; no guaranteed response time is offered in this beta."
          },
          {
            "id": "feedback-3",
            "title": "Status and incidents",
            "text": "The status page checks the services it labels. It is not proof that every Discord command works. Operators should investigate incidents, communicate material impact and restore service before declaring recovery."
          }
        ]
      }
    ]
  },
  {
    "id": "security",
    "path": "/security",
    "title": "Security & disclosure",
    "short": "Report a concern",
    "summary": "A private route for security issues, with clear limits for responsible testing.",
    "sections": [
      {
        "id": "disclosure",
        "title": "01 · Report privately",
        "points": [
          {
            "id": "disclosure-1",
            "title": "Send a security report",
            "text": "Use Contact us → Security report or the published support email. Include affected paths, a concise description and safe reproduction details from an account/server you control. Never include active credentials or other people’s data."
          },
          {
            "id": "disclosure-2",
            "title": "Testing boundaries",
            "text": "This page is not permission to attack Prix or another service. Do not run denial-of-service tests, probe accounts you do not own, bypass another user’s authorization or extract private data. Ask the operator before testing beyond ordinary use of your own account."
          },
          {
            "id": "disclosure-3",
            "title": "Handling the report",
            "text": "The operator should triage the report, limit unnecessary sharing, correct confirmed issues and communicate the outcome where feasible. No bounty, immunity or fixed response deadline is promised."
          }
        ]
      },
      {
        "id": "account-safety",
        "title": "02 · Protect your access",
        "points": [
          {
            "id": "account-safety-1",
            "title": "Credentials",
            "text": "Use Discord’s own sign-in screens and protect your account. Prix support will not ask for your Discord password, bot token or banking PIN. If access seems compromised, revoke authorization and contact support."
          },
          {
            "id": "account-safety-2",
            "title": "Limits of protection",
            "text": "Access checks, validation, session protection and monitoring reduce risk but cannot promise that a service is unbreachable. Report suspected exposure promptly through a private contact route."
          }
        ]
      }
    ]
  }
];

const serviceNotice: PolicyPoint = {id:'no-charge',title:'Using Prix',text:'Prix is a free-to-use Discord bot and dashboard. No payment is required to use its features. Discord permissions, enabled modules and service capacity limits still apply.'};
export const POLICIES: Policy[] = FREE_ACCESS_MODE ? STORED_POLICIES.filter(policy => policy.id !== 'refunds').map(policy => {
  if(policy.id==='terms')return {...policy,summary:'Terms for using the Prix website, Discord bot and support services.',sections:policy.sections.filter(s=>s.id!=='purchases').map(s=>({...s,points:s.points.map(p=>p.id==='about-3'?{...p,text:'The Privacy, Cookies and Acceptable Use policies form part of these terms. The Beta policy applies to features identified as beta. Nothing in these terms removes rights that applicable law gives you.'}:p.id==='service-2'?{...p,text:'Discord and other integrations operate under their own terms, permissions and limits. You are responsible for maintaining the Discord permissions needed by your selected features.'}:p)})).concat([{id:'using-prix',title:'04 · Using Prix',points:[serviceNotice]}])};
  if(policy.id==='refunds')return {...policy,summary:'No payment is required to use Prix. Contact support about any previous transaction or to stop using the service.',sections:[{id:'current-service',title:'01 · Current service',points:[serviceNotice,{id:'stop-use',title:'Stopping use',text:'You can remove Prix from your server and revoke Discord authorization at any time. Use the contact page for a data deletion request. There is no new subscription or recurring payment to cancel through Prix.'}]},{id:'earlier-payments',title:'02 · Earlier payment concerns',points:[{id:'payment-support',title:'Contact support',text:'If you have a concern about a previous transaction, contact support with its reference, date and amount. The terms that applied to that transaction and your statutory rights remain unaffected. Do not send passwords, payment PINs or full payment credentials.'}]}]};
  if (policy.id === "privacy") return {...policy, sections:policy.sections.map(s=>({...s,points:s.points.filter(p=>p.id!=="data-4")}))};
  return policy;
}) : STORED_POLICIES;
