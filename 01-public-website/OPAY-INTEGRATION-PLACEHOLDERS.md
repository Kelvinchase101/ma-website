# OPay integration handoff

The official OPay developer guide supports Express Checkout (hosted cashier) and server-side API integrations. For MA Luxury Apartments, use hosted Express Checkout to avoid collecting card details on the MA website.

Official documentation: https://documentation.opaycheckout.com/

## Required merchant configuration
Set these as Supabase Edge Function secrets, never in browser JavaScript:

- `OPAY_MERCHANT_ID=YOUR_MERCHANT_ID`
- `OPAY_PUBLIC_KEY=YOUR_PUBLIC_KEY`
- `OPAY_SECRET_KEY=YOUR_SECRET_KEY`
- `OPAY_ENV=sandbox` (switch to `live` only after successful end-to-end tests)
- `OPAY_CALLBACK_URL=https://YOUR_PROJECT_REF.supabase.co/functions/v1/opay-callback`

## Required server-side flow
1. Create a unique payment reference for the booking and amount.
2. Create an OPay cashier payment using the merchant's enabled Express Checkout product.
3. Return only the hosted cashier URL and reference to the browser.
4. Receive OPay callback and validate its signature.
5. Independently call OPay Payment Status API to cross-check the reference and successful status.
6. Only after verification, update the corresponding booking payment status in Supabase.

OPay documentation says the create-payment cashier flow uses public-key authentication, while other payment-related APIs use HMAC-SHA512 signatures. Never trust a browser redirect or callback alone as proof of payment.

**Not live yet:** this project does not contain a deployed OPay payment-creation/callback function. The merchant's OPay credentials and confirmation of the exact Cashier Create Payment product enabled for the account are needed to finish and test that secure server-side integration.
