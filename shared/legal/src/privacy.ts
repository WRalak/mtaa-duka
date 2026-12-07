/**
 * DRAFT Privacy Policy for Mtaani (B-18, B-14). Engineering input for the Data Protection Officer and Kenyan counsel.
 * NOT approved. Square-bracket notes mark facts still to be confirmed.
 */
export const PRIVACY_POLICY_DRAFT = {
  title: 'Privacy Policy',
  updatedOn: '2026-12-07',
  markdown: `# Mtaani Privacy Policy

This policy explains how **{{LEGAL_ENTITY_NAME}}** ("we") collects, uses and protects personal data when you use Mtaani (customer app), Mtaani Duka (shop app) or Mtaani Rider (rider app), under the Kenya Data Protection Act, 2019. [Data controller registration with the Office of the Data Protection Commissioner — pending (L-2).]

## 1. What we collect

**Everyone**
- Phone number (to sign you in with an SMS code and to contact you about orders).
- Name, if you give it, and app settings such as language, data saver and SMS updates.
- Records of what you accepted (these terms and this policy) and when.
- Technical data needed to run and secure the service: app version, device type, request logs, and error reports.

**Customers**
- Requests, quotes, orders, delivery locations and ratings.
- Your location, only while you use the app and only when you allow it (see section 3).

**Shops**
- Business details, owner name, registration documents and permits, and the M-Pesa number for payouts.
- Quotes, sales, commission and payout records.

**Riders**
- Identity and licence documents, vehicle details, and the M-Pesa number for payouts.
- Jobs, earnings and payouts. [Rider location during jobs — not collected yet; when introduced it will be explained before it starts.]

**Payments** (once live): M-Pesa transaction references and amounts. We never see or store your M-Pesa PIN.

## 2. Why we use it

- To provide the service: sign-in, matching requests with nearby shops, quotes, delivery and support.
- To pay shops and riders and keep accurate financial records.
- To keep people safe and prevent fraud. Automated checks can flag activity, but a person always makes decisions that affect your account or money.
- To meet legal obligations, including tax and record-keeping.
- To improve the service using aggregated information.

[Lawful basis for each purpose — to be confirmed by counsel.]

## 3. Location

- The customer app asks for your location only when you set where to deliver, and only while the app is open. It is used to check whether Mtaani serves your area and to show riders where to deliver.
- If you ask to be told when Mtaani opens near you, we keep an approximate point (about 100 m) until we tell you or you delete your account.
- The shop and rider apps do not access location today. Background location is never collected.
- You can turn off location in your phone settings at any time and type your area instead.

## 4. Who we share it with

We share only what each needs:
- **Shops and riders** on your order: what is needed to prepare and deliver it. Phone numbers are masked where possible.
- **Service providers** acting for us: cloud hosting and database (Supabase, Render), SMS delivery (Africa's Talking), payments (Safaricom M-Pesa, once live), maps (Google Maps Platform, once enabled), push notifications (Firebase Cloud Messaging, once enabled), error tracking (Sentry) and app updates (Expo). [Final list of processors and agreements — pending (§9.4 of the hosting review).]
- **Authorities**, where the law requires it.

We do not sell personal data.

## 5. Where data is stored

Our main database is hosted outside Kenya. [Hosting region and the safeguards for transfers out of Kenya — pending decision D-13 and legal review.]

## 6. How long we keep it

We keep personal data only as long as needed. When you delete your account, your profile, phone number, settings, saved location and waitlist entry are deleted or anonymised. Some records must be kept by law even after deletion:

- Payment, refund, payout and accounting records — for tax and financial record-keeping.
- Fraud, risk and security records — to prevent and investigate fraud.
- Dispute and complaint records — until the matter and any appeal are closed.
- Consent records and the audit log — as evidence of what was agreed and done.

These records are kept with restricted access and deleted when the retention period ends. [Retention periods for each category — proposed in docs/legal/DATA_RETENTION.md, awaiting Kenyan counsel (B-14).]

## 7. Your rights

Under the Kenya Data Protection Act you can:
- be told how your data is used, and get a copy of it — use **Profile → Download my data** in the app;
- correct inaccurate data — edit your profile, or contact us;
- delete your account — use **Profile → Delete account** (30-day grace period, can be cancelled);
- object to processing, or withdraw consent you gave (for example location permission);
- complain to the Office of the Data Protection Commissioner.

To make a request we may need to confirm it is you. Contact: {{DATA_PROTECTION_CONTACT}}.

## 8. Security

Data is encrypted in transit and at rest. Staff access is limited by role, needs multi-factor authentication, and is logged. Sensitive actions need a second person's approval.

## 9. Children

Mtaani is for people aged 18 and over. We do not knowingly collect data from children.

## 10. Changes and contact

We will tell you in the app before material changes take effect. Questions and complaints: {{SUPPORT_CONTACT}}.
`,
} as const;
