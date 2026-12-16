/**
 * Customer-facing legal text published on selorg.com.
 * Source: Selorg Privacy Policy and Selorg Customer Terms and Conditions,
 * dated 12 December 2026. Workforce Terms are included because the customer
 * terms point readers to them.
 */

export type LegalBlock =
  | { kind: "h2"; text: string }
  | { kind: "h3"; text: string }
  | { kind: "p"; text: string }
  | { kind: "ul"; items: string[] }
  | { kind: "table"; headers: [string, string]; rows: [string, string][] };

export interface PublishedLegalDocument {
  id: "privacy" | "terms" | "workforce";
  title: string;
  updated: string;
  blocks: LegalBlock[];
}

const UPDATED = "Effective 12 December 2026 · Last updated 12 December 2026";

export const PUBLISHED_PRIVACY: PublishedLegalDocument = {
  id: "privacy",
  title: "Privacy Policy",
  updated: UPDATED,
  blocks: [
    { kind: "h2", text: "1. Who we are and scope" },
    {
      kind: "p",
      text: 'Selorg Tech Private Limited ("Selorg", "we", "us") is a company incorporated under the Companies Act, 2013. Our registered office is at 1st Floor, No. 63, Lattice Bridge Road, Adyar, Chennai 600020, India.',
    },
    {
      kind: "p",
      text: 'This Policy explains how we handle personal data as a data fiduciary. It applies to selorg.com and to these applications on Android and iOS (together, the "Platform"):',
    },
    {
      kind: "table",
      headers: ["Application", "Used by"],
      rows: [
        ["Selorg (Customer App)", "Customers who order groceries"],
        ["Selorg - HHD", "Authorised store staff using handheld devices for stock and order handling"],
        ["Selorg Picker", "Authorised pickers who pick and pack orders"],
        ["Selorg - Rider", "Authorised delivery riders"],
      ],
    },
    {
      kind: "p",
      text: 'HHD users, pickers and riders are called "Workforce Users". They may be our employees, contractors or staff of a third-party agency.',
    },
    {
      kind: "p",
      text: "We process personal data under the Information Technology Act, 2000 and the rules made under it, and the Digital Personal Data Protection Act, 2023 and the Digital Personal Data Protection Rules, 2025, as their provisions come into force.",
    },
    { kind: "h2", text: "2. Information we collect" },
    { kind: "p", text: "We collect only what each application needs." },
    { kind: "h3", text: "2.1 Customer App and website" },
    {
      kind: "table",
      headers: ["Category", "Examples"],
      rows: [
        ["Account", "Name, mobile number, email address (optional), one-time password verification records"],
        ["Delivery", "Addresses, landmarks, delivery instructions, recipient name and number"],
        ["Location", "Precise or approximate location, to check serviceability and set your delivery address"],
        ["Orders", "Items, order history, invoices, returns, refunds"],
        [
          "Payments",
          "Payment method, transaction reference, status. Card numbers, CVVs and UPI PINs are handled by the payment gateway and not stored by us",
        ],
        ["Support and content", "Messages, call records, ratings, reviews, photos you submit with a complaint"],
      ],
    },
    {
      kind: "p",
      text: "If you give us another person's details as a delivery recipient, please tell them before you do.",
    },
    { kind: "h3", text: "2.2 All Workforce Users (HHD, Picker and Rider)" },
    {
      kind: "ul",
      items: [
        "Name, mobile number, email address, photograph, address and emergency contact.",
        "Employee or partner ID, login records, assigned store, shift and attendance records.",
        "Identity and verification documents, such as PAN or driving licence. Aadhaar is collected only where the law permits it, and is masked.",
        "Bank account or UPI details for salary or payouts.",
        "Work activity: tasks, scans, order timestamps, accuracy and performance metrics, and incident reports.",
      ],
    },
    { kind: "h3", text: "2.3 Additional data by application" },
    {
      kind: "table",
      headers: ["Application", "Additional data"],
      rows: [
        ["Selorg - HHD", "Barcode scans, stock counts, inventory adjustments, device identifier"],
        ["Selorg Picker", "Pick lists, item scans, substitutions, packing confirmations"],
        [
          "Selorg - Rider",
          "Driving licence and vehicle details, location including background location while on duty, route and delivery history, proof of delivery, cash collected",
        ],
      ],
    },
    { kind: "h3", text: "2.4 Collected automatically" },
    {
      kind: "p",
      text: "Device model, operating system, app version, IP address, device and notification identifiers, usage events, crash logs and diagnostics. Our website also uses cookies, which you can control in your browser.",
    },
    { kind: "h3", text: "2.5 From others" },
    {
      kind: "p",
      text: "We may receive data from payment providers, messaging providers, staffing agencies and verification agencies.",
    },
    { kind: "h2", text: "3. Device permissions" },
    {
      kind: "p",
      text: "We ask for a permission when a feature needs it. You can change permissions in your device settings, though some features will then stop working.",
    },
    {
      kind: "table",
      headers: ["Permission", "Applications and purpose"],
      rows: [
        ["Location (while using the app)", "Customer, Rider — delivery address, serviceability, navigation"],
        [
          "Background location",
          "Rider only — order assignment, live tracking and delivery time estimates while the rider is on duty",
        ],
        ["Camera", "All four — complaint photos, barcode scanning, identity capture, proof of delivery"],
        ["Photos or files", "Customer, Picker, Rider — uploading the images or documents you choose"],
        ["Notifications", "All four — order, task and account alerts"],
        ["Phone dialler", "Customer, Rider — calls between customer, rider and support, where offered"],
      ],
    },
    {
      kind: "p",
      text: "The Rider app shows a separate disclosure and asks for consent before collecting location in the background. It collects this while the rider is on duty, even if the app is closed or not in use. Collection stops when the rider goes off duty or logs out.",
    },
    { kind: "p", text: "We do not access your contact list, SMS inbox or call logs." },
    { kind: "h2", text: "4. How we use data and on what basis" },
    {
      kind: "table",
      headers: ["Purpose", "Basis"],
      rows: [
        ["Create and secure accounts, verify your number", "Consent; data you give for this purpose"],
        ["Take, pack, deliver and bill orders; returns and refunds", "Performing the service you request"],
        ["Show delivery progress and estimated time", "Performing the service you request"],
        [
          "Onboard Workforce Users, assign work, pay, manage performance and safety",
          "Employment or contract; consent; legal obligation",
        ],
        ["Customer support and grievance handling", "Performing the service; legal obligation"],
        ["Prevent fraud and misuse, protect people and systems", "Legal obligation; consent"],
        ["Improve the Platform through analytics and diagnostics", "Consent"],
        ["Send offers and marketing", "Separate consent, which you can withdraw at any time"],
        ["Comply with tax, accounting, food safety and lawful requests", "Legal obligation"],
      ],
    },
    {
      kind: "p",
      text: "Where we rely on consent, you give it through a clear action in the app, and you may withdraw it at any time. Where the law allows processing without consent, including for certain employment purposes, we may rely on that ground.",
    },
    {
      kind: "p",
      text: "Automated systems may help assign orders, estimate delivery times and flag suspected fraud. You may ask us to have a person review a decision that affects you.",
    },
    {
      kind: "p",
      text: "You may opt out of promotional messages. We will still send messages about your orders, account and legal notices.",
    },
    { kind: "h2", text: "5. Sharing" },
    {
      kind: "p",
      text: "We do not sell personal data. We share only what is needed with:",
    },
    {
      kind: "table",
      headers: ["Recipient", "What is shared and why"],
      rows: [
        ["Riders and store staff", "Customer name, address, order and contact details needed to fulfil the order"],
        ["Customers", "Rider's first name, contact option and live location during a delivery"],
        ["Payment gateways and banks", "Transaction data for payments, refunds and payouts"],
        [
          "Messaging providers, including SMS and WhatsApp (Meta)",
          "Mobile number and message content for verification codes and updates",
        ],
        ["Maps and location providers", "Addresses and coordinates for search and navigation"],
        [
          "Cloud hosting, analytics, crash reporting, support and verification providers",
          "Data needed to run, secure and support the Platform",
        ],
        ["Staffing agencies", "Workforce records needed for engagement, attendance and pay"],
        ["Professional advisers, auditors, insurers", "As needed for their services"],
        ["Government, courts and law enforcement", "Where required by law or a lawful request"],
        ["A buyer or successor", "In a merger, acquisition or restructuring, under this Policy's protections"],
      ],
    },
    {
      kind: "p",
      text: "Service providers act on our instructions under contracts that require protection at least equal to this Policy. We do not share personal data with third-party advertising networks or third-party AI services, and we do not track you across other companies' apps or websites.",
    },
    {
      kind: "p",
      text: "Our providers may process data on servers outside India. We transfer data only as Indian law permits.",
    },
    { kind: "h2", text: "6. Retention, deletion and your rights" },
    { kind: "h3", text: "6.1 How long we keep data" },
    {
      kind: "table",
      headers: ["Data", "Period"],
      rows: [
        ["Account profile", "While the account is active; erased within 30 days of a verified deletion request"],
        ["Orders, invoices and payment records", "8 years, for company and tax law"],
        ["Support and grievance records", "3 years after closure"],
        ["Rider location history", "90 days, unless needed for an open dispute or investigation"],
        ["Workforce records", "During engagement and as long as labour, tax and other laws require"],
        ["Processing and security logs", "At least 1 year"],
        ["Backups", "Overwritten on a rolling cycle of up to 90 days"],
      ],
    },
    {
      kind: "p",
      text: "We may keep data longer where the law, a court order, fraud prevention or an open claim requires it. Otherwise we erase or anonymise it.",
    },
    { kind: "h3", text: "6.2 Deleting your account" },
    { kind: "p", text: "In the app: open Profile, then Settings, then Delete Account." },
    {
      kind: "p",
      text: "On the web: open Account, then Settings, then Delete account (/account/settings), or email legal@selorg.com from your registered email, or give us your registered mobile number for verification.",
    },
    {
      kind: "p",
      text: "Workforce Users may also request deletion. Records we must keep by law are retained for the required period and then erased. Uninstalling an app does not delete your account.",
    },
    { kind: "h3", text: "6.3 Your rights" },
    { kind: "p", text: "Subject to law, you may:" },
    {
      kind: "ul",
      items: [
        "ask for a summary of your personal data and the parties it was shared with;",
        "correct, complete or update it;",
        "erase it;",
        "withdraw consent;",
        "nominate a person to exercise your rights if you die or become incapacitated;",
        "raise a grievance with us.",
      ],
    },
    {
      kind: "p",
      text: "Send requests to legal@selorg.com. We may verify your identity first. We aim to respond within 30 days, and in any case within 90 days. After using our grievance process, you may complain to the Data Protection Board of India once the relevant provisions are in force.",
    },
    {
      kind: "p",
      text: "Withdrawing consent does not affect earlier lawful processing. Some services may stop working without the data concerned.",
    },
    { kind: "h2", text: "7. Security, children and other terms" },
    {
      kind: "p",
      text: "Security. We use reasonable safeguards, including encryption in transit, access controls, logging and staff confidentiality duties. No system is completely secure. Keep your device and one-time passwords private, and tell us promptly about any misuse.",
    },
    {
      kind: "p",
      text: "Data breaches. If a personal data breach occurs, we will notify affected people and the authorities as the law requires, including CERT-In and the Data Protection Board of India where applicable.",
    },
    {
      kind: "p",
      text: "Children. The Platform is only for people aged 18 or over. We do not knowingly collect children's data. If you believe a child has given us data, contact us and we will delete it.",
    },
    {
      kind: "p",
      text: "Reviews and public content. Ratings, reviews and other posts may be visible to others. Selorg owns the intellectual property in them, as set out in the Customer Terms, and may continue to use them after you delete your account. You may still ask us to erase personal data in them, as the law allows. Do not include private information in them.",
    },
    {
      kind: "p",
      text: "Third-party links. Other websites and services have their own privacy policies, which we do not control.",
    },
    {
      kind: "p",
      text: "Changes. We will post updates here with a new date. We will notify you of material changes in the app or by message, and ask for fresh consent where the law requires it.",
    },
    {
      kind: "p",
      text: "Language. You may ask for this Policy in another language where the law gives you that right.",
    },
    { kind: "h2", text: "8. Grievance Officer and contact" },
    {
      kind: "table",
      headers: ["Detail", "Information"],
      rows: [
        ["Designation", "Grievance Officer"],
        ["Email", "legal@selorg.com"],
        ["Phone", "+91 94441 83378"],
        ["Address", "1st Floor, No. 63, Lattice Bridge Road, Adyar, Chennai 600020"],
        ["Privacy requests", "legal@selorg.com"],
        ["Customer support", "support@selorg.com"],
      ],
    },
    { kind: "p", text: "We acknowledge grievances within 48 hours and aim to resolve them within one month." },
  ],
};

export const PUBLISHED_TERMS: PublishedLegalDocument = {
  id: "terms",
  title: "Terms and Conditions",
  updated: UPDATED,
  blocks: [
    { kind: "h2", text: "1. About these Terms" },
    {
      kind: "p",
      text: 'These Terms are an agreement between you and Selorg Tech Private Limited ("Selorg", "we"), 1st Floor, No. 63, Lattice Bridge Road, Adyar, Chennai 600020. They govern selorg.com and the Selorg Customer App (the "Platform").',
    },
    {
      kind: "p",
      text: "This is an electronic record under the Information Technology Act, 2000 and needs no signature. By accepting these Terms when you register or order, you agree to them. Our Privacy Policy explains how we handle personal data. Picker, HHD and Rider app users are covered by the separate Workforce Terms.",
    },
    { kind: "h2", text: "2. Eligibility and account" },
    {
      kind: "ul",
      items: [
        "You must be at least 18 and competent to contract under the Indian Contract Act, 1872.",
        "You register with your mobile number and a one-time password.",
        "Keep your details accurate and your device and codes secure. Tell us promptly about unauthorised use.",
        "You are responsible for activity on your account, except where it results from our fault or a security failure on our side.",
      ],
    },
    { kind: "h2", text: "3. Products and orders" },
    {
      kind: "ul",
      items: [
        "We sell groceries, fruits, vegetables and related products from our own stock, for personal use and not for resale.",
        "Service is limited to the areas shown in the app and depends on stock.",
        "Your order is an offer. A contract forms when we confirm the order.",
        "We may set quantity limits. We may refuse or cancel an order for unavailability, pricing error, suspected fraud or legal restriction, with a full refund of any amount paid.",
        "Substitutions are made only with your consent.",
      ],
    },
    { kind: "h2", text: "4. Product information" },
    {
      kind: "p",
      text: "We show product details, including price, best-before or use-by information and country of origin where required. Images are illustrative, and weights of fresh produce may vary within the tolerance the law permits. Check the label for ingredients, allergens and directions before use.",
    },
    { kind: "h2", text: "5. Prices and charges" },
    {
      kind: "p",
      text: "Prices are in Indian Rupees and will not exceed the MRP. The total price, with a breakup of taxes, delivery, handling, packaging, surge, late-night and any other charges, is shown before you place the order. No charge is added without your consent.",
    },
    { kind: "h2", text: "6. Payments" },
    {
      kind: "p",
      text: "You may pay by the methods shown at checkout, including online payment and cash on delivery where available. Online payments are processed by authorised payment providers. You must be authorised to use the payment method. If money is debited for a failed order, it is returned to the source. We never ask for your OTP, CVV or UPI PIN. A delivery code, where used, is shared only with the rider at your door.",
    },
    { kind: "h2", text: "7. Delivery" },
    {
      kind: "ul",
      items: [
        "Delivery times are estimates, affected by demand, traffic and weather.",
        "Give a correct address and be available to receive the order.",
        "If you ask for unattended delivery, risk passes when the order is left as you instructed.",
        "Otherwise, ownership and risk pass to you on delivery.",
        "If delivery fails because of an incorrect address, unavailability or non-payment of a cash order, we may cancel it. We may deduct reasonable costs actually incurred, as disclosed at checkout.",
      ],
    },
    { kind: "h2", text: "8. Cancellations, returns and refunds" },
    { kind: "h3", text: "8.1 Cancellation by you" },
    {
      kind: "p",
      text: "You may cancel free of charge until packing starts. After that, the order cannot be cancelled, except where the law requires or we fail to deliver it in a reasonable time.",
    },
    { kind: "h3", text: "8.2 Returns and replacements" },
    {
      kind: "table",
      headers: ["Problem", "What to do and remedy"],
      rows: [
        [
          "Wrong, missing, damaged, spoiled, defective or expired item",
          "Report in the app or to support on the day of delivery, with photos where possible. Remedy: replacement or refund.",
        ],
        [
          "Change of mind, non-perishable item",
          "Report on the day of delivery; item must be sealed, unused and in original packing. Return at our discretion.",
        ],
        ["Change of mind, fresh or perishable item", "Not returnable. No remedy."],
      ],
    },
    {
      kind: "p",
      text: "If you could not report a safety or quality problem on the same day for a genuine reason, contact us. These Terms do not limit your statutory rights.",
    },
    { kind: "h3", text: "8.3 Refunds" },
    {
      kind: "p",
      text: "We initiate approved refunds within 7 business days to the original payment method. For cash orders, we refund to a bank account or UPI ID you provide. Your bank may take additional time to credit it. If we cancel your order, you get a full refund.",
    },
    { kind: "h2", text: "9. Acceptable use" },
    { kind: "p", text: "You must not:" },
    {
      kind: "ul",
      items: [
        "break the law, commit fraud or misuse offers or refunds;",
        "impersonate anyone or give false information;",
        "copy, scrape, reverse engineer or resell the Platform, except as the law permits;",
        "introduce malware or interfere with security;",
        "abuse, harass or discriminate against riders, staff or anyone else;",
        "post content that is unlawful, defamatory, obscene, invasive of privacy, harmful to children or infringing, or anything else prohibited under the Information Technology rules.",
      ],
    },
    { kind: "h2", text: "10. Your content" },
    {
      kind: "p",
      text: 'Selorg owns all intellectual property rights in the reviews, comments, ratings, testimonials, photos and other content you post on the Platform ("Posts"). By posting, you assign those rights to us, worldwide, permanently and without payment. Where an assignment is not effective, you grant us an exclusive, perpetual, irrevocable, royalty-free licence. We may use, copy, edit and share Posts for any lawful purpose. Your rights over your personal data remain as set out in the Privacy Policy. We may remove content that breaks these Terms or the law. You may report objectionable content to the Grievance Officer.',
    },
    { kind: "h2", text: "11. Intellectual property" },
    {
      kind: "p",
      text: "The Platform, its software, design, content and the Selorg marks belong to us or our licensors. You get a personal, limited, non-transferable, revocable licence to use the Platform. To report infringement, email legal@selorg.com with your contact details, the work concerned, where it appears, your authority to act, a statement that the report is accurate and your signature.",
    },
    { kind: "h2", text: "12. Suspension, termination and deletion" },
    {
      kind: "p",
      text: "We may suspend or close an account for fraud, abuse, legal requirement or material breach. Where practical we will give notice and a chance to respond. You may delete your account at any time in the app or through our account deletion page. Pending orders, payments and refunds are still settled.",
    },
    { kind: "h2", text: "13. Warranties and liability" },
    {
      kind: "ul",
      items: [
        "We do not promise that the Platform will be uninterrupted or error-free.",
        "Manufacturer warranties apply where offered. This does not remove our own responsibility as seller.",
        "To the extent the law permits, we are not liable for indirect or consequential loss, and our total liability for an order is limited to the amount paid for it.",
        "Nothing limits liability for death or personal injury caused by negligence, for fraud, for product liability, or any right under the Consumer Protection Act, 2019, food safety law or other law that cannot be excluded.",
      ],
    },
    { kind: "h2", text: "14. Indemnity" },
    {
      kind: "p",
      text: "You will compensate us for reasonable losses caused by your fraud, your unlawful use of the Platform or your infringement of another person's rights.",
    },
    { kind: "h2", text: "15. Events beyond our control" },
    {
      kind: "p",
      text: "We are not liable for delay or failure caused by events beyond reasonable control, such as natural disaster, strike, epidemic, government restriction or major network failure. You receive a refund for anything paid and not delivered.",
    },
    { kind: "h2", text: "16. Complaints" },
    { kind: "p", text: "Contact support@selorg.com or our Grievance Officer:" },
    {
      kind: "table",
      headers: ["Detail", "Information"],
      rows: [
        ["Email", "legal@selorg.com"],
        ["Phone", "+91 94441 83378"],
        ["Customer care", "+91 94441 83378"],
      ],
    },
    {
      kind: "p",
      text: "We acknowledge a complaint within 48 hours, give you a ticket number and a copy of the complaint as recorded, and resolve it within one month. You may also contact the National Consumer Helpline (1915).",
    },
    { kind: "h2", text: "17. Law and disputes" },
    {
      kind: "p",
      text: "Indian law applies. Please try to resolve a dispute with us first. Subject to applicable law, the courts at Chennai have exclusive jurisdiction.",
    },
    { kind: "h2", text: "18. Apple and Google" },
    { kind: "p", text: "If you downloaded the app from Apple's App Store:" },
    {
      kind: "ul",
      items: [
        "These Terms are between you and Selorg, not Apple. Selorg alone is responsible for the app, its content, maintenance and support.",
        "Your licence is to use the app on Apple devices you own or control, as Apple's Usage Rules allow.",
        "If the app fails to meet an applicable warranty, you may tell Apple for a refund of any price paid for the app. Apple has no other warranty obligation.",
        "Selorg, not Apple, handles claims about the app, including product liability, legal compliance, consumer protection, privacy and intellectual property claims.",
        "You confirm that you are not in a country under a US government embargo or on a US restricted-party list.",
        "Apple and its subsidiaries are third-party beneficiaries of these Terms and may enforce them.",
      ],
    },
    {
      kind: "p",
      text: "If you downloaded the app from Google Play, Google's terms also apply to the download. Google is not responsible for the app or our services.",
    },
    { kind: "h2", text: "19. General" },
    {
      kind: "p",
      text: "We may update these Terms and will notify you of material changes. Changes do not affect orders already placed. If a provision is unenforceable, the rest remain in force. You may not transfer your rights without our consent. We may transfer ours to a successor if your rights are not reduced. These Terms, the Privacy Policy and the policies shown at checkout form the whole agreement.",
    },
  ],
};

export const PUBLISHED_WORKFORCE_TERMS: PublishedLegalDocument = {
  id: "workforce",
  title: "Workforce Terms of Use",
  updated: `${UPDATED}. For Selorg - HHD, Selorg Picker and Selorg - Rider.`,
  blocks: [
    { kind: "h2", text: "1. About these Terms" },
    {
      kind: "p",
      text: 'These Terms are between you and Selorg Tech Private Limited ("Selorg", "we"), 1st Floor, No. 63, Lattice Bridge Road, Adyar, Chennai 600020. They govern your use of the Selorg - HHD, Selorg Picker and Selorg - Rider apps.',
    },
    {
      kind: "p",
      text: "You may be our employee, a contractor or staff of a partner agency. These Terms do not by themselves create employment or change your status. Your employment letter or engagement contract governs pay, hours, leave and benefits, and prevails if it conflicts with these Terms. Rights under labour and social security law are not affected.",
    },
    { kind: "h2", text: "2. Eligibility and account" },
    {
      kind: "ul",
      items: [
        "You must be at least 18, legally able to work in India and authorised by us.",
        "You must complete identity and document checks and give accurate information.",
        "Your account and login codes are personal. Do not share them or let another person work under your account.",
        "Report a lost device or suspected misuse immediately.",
      ],
    },
    { kind: "h2", text: "3. Duties by role" },
    {
      kind: "table",
      headers: ["Role", "Duties"],
      rows: [
        [
          "HHD user",
          "Scan and record stock accurately; follow receiving, storage, expiry and rotation procedures; report shortages and damage",
        ],
        [
          "Picker",
          "Pick the correct item, quantity and batch; reject damaged or expired goods; record substitutions; pack hygienically",
        ],
        [
          "Rider",
          "Collect and deliver orders safely; protect the goods; verify delivery as instructed; record and deposit cash collected",
        ],
      ],
    },
    { kind: "p", text: "Everyone must follow food safety, hygiene and workplace safety rules." },
    { kind: "h2", text: "4. Additional rider conditions" },
    {
      kind: "ul",
      items: [
        "Hold a valid driving licence, registration, insurance and pollution certificate as applicable to your vehicle.",
        "Obey traffic law, wear a helmet, and do not use the phone while riding.",
        "Delivery time estimates never require or justify unsafe driving.",
        "You may stop or decline a task where continuing would be unsafe. Tell your supervisor.",
      ],
    },
    { kind: "h2", text: "5. Location and activity monitoring" },
    {
      kind: "p",
      text: "The apps record logins, scans, tasks and performance. The Rider app also collects location, including in the background while you are on duty, after showing a separate disclosure. Go off duty or log out to stop it. Details are in the Privacy Policy.",
    },
    { kind: "h2", text: "6. Customer data and confidentiality" },
    {
      kind: "ul",
      items: [
        "Use customer names, addresses and numbers only to complete the assigned order.",
        "Do not copy, photograph, save, share or later contact a customer, except as the task requires.",
        "Keep prices, stock data, processes and other business information confidential.",
        "These duties continue after your engagement ends.",
      ],
    },
    { kind: "h2", text: "7. Conduct" },
    {
      kind: "p",
      text: "Do not commit theft or fraud, falsify scans, location or delivery proof, tamper with goods, harass or discriminate, work under the influence of alcohol or drugs, or interfere with the apps. Sexual harassment is handled under the applicable workplace law and our policy.",
    },
    { kind: "h2", text: "8. Company property and software" },
    {
      kind: "p",
      text: "Return devices, uniforms, bags, cash and other company property when asked or when your engagement ends. The apps and their content belong to us. You get a limited, revocable licence to use them for your work only. Any recovery for loss or damage follows your contract and applicable law.",
    },
    { kind: "h2", text: "9. Suspension and termination" },
    {
      kind: "p",
      text: "We may suspend access to protect safety, customers, data or property, or for a suspected serious breach. We will tell you the reason and let you respond, unless the law or an investigation prevents it. Ending access does not affect amounts due to you or your rights under your contract and the law.",
    },
    { kind: "h2", text: "10. Liability" },
    {
      kind: "p",
      text: "The apps are provided for work use and may have interruptions. Nothing in these Terms excludes liability or rights that the law does not allow to be excluded, including compensation for work injury, insurance and social security rights.",
    },
    { kind: "h2", text: "11. Grievances" },
    {
      kind: "p",
      text: "Raise concerns with your supervisor or email legal@selorg.com. We acknowledge within 48 hours and aim to resolve within one month. This does not limit your right to approach a labour or other authority.",
    },
    { kind: "h2", text: "12. Apple and Google" },
    {
      kind: "p",
      text: "For apps obtained through Apple's App Store: these Terms are with Selorg, not Apple; Selorg is responsible for the app, support and any claims about it; use is limited to Apple devices as Apple's Usage Rules allow; Apple's only warranty obligation is to refund any price paid for the app; you confirm you are not under a US embargo or on a US restricted-party list; and Apple and its subsidiaries may enforce these Terms as third-party beneficiaries. Google is not responsible for apps obtained through Google Play.",
    },
    { kind: "h2", text: "13. Law and changes" },
    {
      kind: "p",
      text: "Indian law applies and subject to applicable law, the courts at Chennai have exclusive jurisdiction. We will notify you of material changes in the app.",
    },
  ],
};

export const PUBLISHED_LEGAL = {
  privacy: PUBLISHED_PRIVACY,
  terms: PUBLISHED_TERMS,
  workforce: PUBLISHED_WORKFORCE_TERMS,
} as const;

const LINK_PHRASES: Array<{ phrase: string; href: string }> = [
  { phrase: "Workforce Terms", href: "/legal/workforce" },
  { phrase: "Privacy Policy", href: "/privacy-policy" },
  { phrase: "Customer Terms", href: "/terms-and-conditions" },
  { phrase: "account deletion page", href: "/account/settings" },
  { phrase: "/account/settings", href: "/account/settings" },
];

export function linkLegalText(text: string): Array<{ text: string; href?: string }> {
  const hits: Array<{ phrase: string; href: string; index: number }> = [];
  for (const item of LINK_PHRASES) {
    let from = 0;
    while (from < text.length) {
      const index = text.indexOf(item.phrase, from);
      if (index < 0) break;
      hits.push({ ...item, index });
      from = index + item.phrase.length;
    }
  }
  hits.sort((a, b) => a.index - b.index || b.phrase.length - a.phrase.length);
  if (!hits.length) return [{ text }];

  const parts: Array<{ text: string; href?: string }> = [];
  let cursor = 0;
  for (const hit of hits) {
    if (hit.index < cursor) continue;
    if (hit.index > cursor) parts.push({ text: text.slice(cursor, hit.index) });
    parts.push({ text: hit.phrase, href: hit.href });
    cursor = hit.index + hit.phrase.length;
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor) });
  return parts;
}
