# Mitra Stock — inventory for stock.mitra.clothing

One small service that runs on **Google Cloud Run** (and later Koxfin, same container):

| Path | What |
|---|---|
| `/` | The admin app for the owner and staff (Thai first, English on one tap; works as a phone app) |
| `/api/...` | Admin API (signed-in owner or staff) |
| `/api/public/catalog` | What the shop reads: published designs, prices, photos, which sizes are available |
| `/api/public/orders` | Where the shop sends orders: prices are re-checked on the server and stock is reduced |

Data lives in **Firestore**, photos and videos in **Cloud Storage**, and codes in camera photos are read with the **Cloud Vision API**. There's no framework: Node's own `http` module, plus Google's three client libraries.

## What Mitra can do

- **Designs by code.** Every design is a code like `PO-765-11`: model **PO**, design **765**, colour **11**. It's the same number as on the pattern paper, and it is the inventory number.
- **Product lines.** Long dress, short dress, long skirt, pants, jacket, top and bags.
- **Stock by size.** Use + and − steppers, then save with a reason: received, sold in store, damaged, customer return or stock count. Every change is kept in the history, with who made it and when.
- **Running low and sold out.** Shown on the overview. The "warn when this many are left" level is set per design.
- **Photos.**
  - Take them with the phone camera or choose from the gallery. They're shrunk on the phone before uploading.
  - The first photo is the cover.
- **Turn-around video for the lookbook.** Big videos upload straight to Cloud Storage with a progress bar.
- **Scanning (any phone).**
  - The Scan button reads Mitra QR labels live from the camera: the browser's own reader where it has one, otherwise jsQR (bundled from npm and served at `/vendor/jsQR.js`). It works in iPhone Safari and on every Android browser. Torch button, beep and vibration.
  - **Only Mitra labels are accepted.** Any other QR shows "Not a Mitra label" and changes nothing.
  - The phone's own camera (iPhone Camera, Android Camera or Google Lens) opens a label too. Each QR is a link `https://stock.mitra.clothing/s/PO-765-11/M` that lands on that item.
  - After a scan, the item screen shows the stock per size with one-tap +1 received, −1 sold in store, −1 damaged and a recount, plus the open orders waiting for that piece.
  - **Pack by scanning:** open an order → *Pack by scanning*, then scan each piece. A wrong piece is refused. When the last piece is scanned, the order becomes *packed* and the customer is told on LINE or Messenger.
  - No QR? Photograph the pattern paper and Cloud Vision reads the code. You can always type it instead.
- **QR label generator.** Choose designs (search or product line), turn sizes on and off, and choose the copies: one per size, match stock, or a custom number. Sizes are 40×30, 50×30 or 60×40 mm for roll label printers, or an A4 sheet (3×8). The name and price are optional. Every QR is unique to its code and size.
- **Changing a design's code.** The owner can rename `PO-765-11` to a new code. The old code is kept as an alias, so labels already printed, old orders and stock history all follow the product to its new code.
- **Change log (owner).** Every change records who made it, when, and what it was: product create, edit, rename and delete; stock moves; order status, payment and tracking; messages to customers; team and settings. Edits show the old value crossed out, then the new value.
- **Chats: LINE Official Account and Facebook Messenger.** Customer messages arrive in **Chats**, and staff reply from there. On the shop's thank-you page the buyer taps *LINE* or *Messenger*. This opens the chat with their order number filled in, and the chat is then linked to the order automatically. Staff can also link a chat to an order by hand.
- **Order updates by chat.** When an order is marked paid, packed, shipped (with tracking) or delivered, the customer gets a Thai and English message on every chat linked to the order. This can be turned off in Settings. The result (sent, or not sent and why) is written to both the order history and the chat, so the inventory, the chat and the order always agree. *Send update* on an order sends any template, or your own words.
- **Website orders.**
  - Mark a payment as received (PromptPay transfers are checked against the bank app), then packed, shipped (with tracking number) and delivered.
  - Cancelling an order puts the stock back.
- **Team.**
  - The owner adds staff.
  - Staff can add and edit designs, stock and orders, but they **cannot change prices or publish**. Only the owner can.
- **Settings.** Express delivery fee, PromptPay account name, LINE OA ID, Facebook Page, Instagram, TikTok and the automatic chat updates switch.

## Run it on your computer

```bash
node server.js            # http://localhost:8080; data in ./data/db.json, files in ./uploads
```

No install is needed locally. The Google libraries are only loaded when Firestore, Cloud Storage or Vision are switched on. The first visit asks you to create the owner account.

## Put it on Google Cloud Run

Use the region `asia-southeast1` (Singapore), which is closest to Thailand. Replace `PROJECT` and the names as needed.

```bash
gcloud config set project PROJECT
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  firestore.googleapis.com storage.googleapis.com vision.googleapis.com secretmanager.googleapis.com iamcredentials.googleapis.com

# 1. Database: Firestore in Native mode
gcloud firestore databases create --location=asia-southeast1

# 2. Photos and videos bucket (public read, so the shop can show the images)
gcloud storage buckets create gs://mitra-media --location=asia-southeast1 --uniform-bucket-level-access
gcloud storage buckets add-iam-policy-binding gs://mitra-media --member=allUsers --role=roles/storage.objectViewer
gcloud storage buckets update gs://mitra-media --cors-file=cors.json     # lets the admin app upload big videos directly

# 3. A service account for the app
gcloud iam service-accounts create mitra-stock
SA=mitra-stock@PROJECT.iam.gserviceaccount.com
gcloud projects add-iam-policy-binding PROJECT --member=serviceAccount:$SA --role=roles/datastore.user
gcloud storage buckets add-iam-policy-binding gs://mitra-media --member=serviceAccount:$SA --role=roles/storage.objectAdmin
gcloud iam service-accounts add-iam-policy-binding $SA --member=serviceAccount:$SA --role=roles/iam.serviceAccountTokenCreator   # signs video upload links

# 4. Session secret
openssl rand -hex 32 | gcloud secrets create mitra-session --data-file=-
gcloud secrets add-iam-policy-binding mitra-session --member=serviceAccount:$SA --role=roles/secretmanager.secretAccessor

# 5. Deploy (builds the Dockerfile in the cloud)
gcloud run deploy mitra-stock --source . --region europe-west1 --service-account $SA --allow-unauthenticated \
  --set-env-vars NODE_ENV=production,FIRESTORE=1,BUCKET=mitra-media,VISION=1,SHOP_ORIGINS=https://mitra.clothing;https://www.mitra.clothing,OWNER_EMAIL=owner@mitra.clothing \
  --set-secrets SESSION_SECRET=mitra-session:latest --min-instances 0 --max-instances 3 --memory 512Mi
```

### stock.mitra.clothing

```bash
gcloud beta run domain-mappings create --service mitra-stock --domain stock.mitra.clothing --region europe-west1
```

Then add the DNS record it prints (a CNAME to `ghs.googlehosted.com`) at the domain registrar. HTTPS is set up automatically. If domain mapping isn't available in the region, put a Google Cloud load balancer with a serverless NEG in front instead.

Then open https://stock.mitra.clothing and create the owner account. Only `OWNER_EMAIL` can do this, and only once.

### Settings (environment variables)

| Variable | Meaning |
|---|---|
| `FIRESTORE=1` | Use Firestore (otherwise a local JSON file) |
| `FIRESTORE_PREFIX` | Collection name prefix (default `mitra_`), so one project can hold several shops |
| `BUCKET` | Cloud Storage bucket for photos and videos |
| `PUBLIC_FILES_URL` | Optional CDN address in front of the bucket |
| `VISION=1` | Read codes from camera photos with Cloud Vision |
| `SHOP_ORIGINS` | Sites allowed to send orders, separated by `;` e.g. `https://mitra.clothing;https://www.mitra.clothing` |
| `OWNER_EMAIL` | The only email allowed to create the owner account |
| `SESSION_SECRET` | Signs logins (from Secret Manager) |
| `NOTIFY_WEBHOOK` | Where to send order events for the buyer's SMS and email (see below) |
| `LINE_CHANNEL_SECRET`, `LINE_ACCESS_TOKEN` | LINE Official Account (Messaging API). Put both in Secret Manager |
| `META_APP_SECRET`, `META_PAGE_TOKEN`, `META_VERIFY_TOKEN` | Facebook Page / Messenger. Put all three in Secret Manager |

### Connecting LINE Official Account

1. In the [LINE Developers console](https://developers.line.biz/console/), open (or create) the **Messaging API** channel of Mitra's LINE OA.
2. Copy the **Channel secret** to `LINE_CHANNEL_SECRET`. Issue a **long-lived channel access token** and copy it to `LINE_ACCESS_TOKEN`.
3. Set the **Webhook URL** to `https://stock.mitra.clothing/webhooks/line`. Turn on **Use webhook**, then press **Verify**.
4. In LINE Official Account Manager → Response settings, turn **off** auto-reply messages, so that staff answer from Mitra Stock.
5. In the shop, set `CONTACT.lineOA` to the OA ID (e.g. `@mitra`). In Mitra Stock → More → Settings, enter it as well.

Every request is checked against LINE's signature (`X-Line-Signature`). Anything unsigned is refused.

### Connecting Facebook Messenger

1. In [Meta for Developers](https://developers.facebook.com/), create a **Business** app and add **Messenger**. Connect Mitra's Facebook Page and generate a **Page access token**; copy it to `META_PAGE_TOKEN`. Copy the app's **App secret** (Settings → Basic) to `META_APP_SECRET`.
2. Choose any long random word for `META_VERIFY_TOKEN`.
3. Under Messenger → Webhooks, set the callback URL to `https://stock.mitra.clothing/webhooks/meta` with that verify token. Subscribe to `messages`, `messaging_postbacks` and `messaging_referrals`.
4. Submit for **pages_messaging** permission (App Review) so that the app can message any customer, not only testers.
5. In the shop, set `CONTACT.fbPage` to the page's username.

Messages are checked against `X-Hub-Signature-256`. Staff replies within 24 hours of the customer's last message go out normally. Order updates after that use Meta's `POST_PURCHASE_UPDATE` tag, which Meta allows for order and shipping updates.

```bash
printf '%s' "$LINE_SECRET" | gcloud secrets create mitra-line-secret --data-file=-
# …same for the other four, then:
gcloud run services update mitra-stock --region europe-west1 \
  --set-secrets LINE_CHANNEL_SECRET=mitra-line-secret:latest,LINE_ACCESS_TOKEN=mitra-line-token:latest,META_APP_SECRET=mitra-meta-secret:latest,META_PAGE_TOKEN=mitra-meta-page:latest,META_VERIFY_TOKEN=mitra-meta-verify:latest
```

### Email (Resend): noreply@mitra.clothing

Mitra Stock sends its own emails through [Resend](https://resend.com):

- **Customers:** order placed, payment received, packed, shipped (with tracking), delivered, cancelled. Thai by default, English when they shopped in English. Each send is written on the order's history.
- **Team:** a new-order alert to every owner (or `TEAM_EMAILS`), staff invites, and "Forgot password?" links.

Setup:
1. In Resend, add the domain `mitra.clothing` and copy its DNS records into Cloudflare (DNS only, grey cloud). Wait for **Verified**.
2. Create an API key with **Sending access** for that domain only. Save it in Secret Manager as `resend-api-key`.
3. On the Cloud Run service, add the secret as the variable `RESEND_API_KEY` and deploy.
4. Settings → About → **Send test email**.

| Variable | What it does |
| --- | --- |
| `RESEND_API_KEY` | Turns email on (from Secret Manager) |
| `MAIL_FROM` | Default `Mitra Clothing <noreply@mitra.clothing>` |
| `MAIL_REPLY_TO` | Optional: where replies go, e.g. `hello@mitra.clothing` |
| `TEAM_EMAILS` | Optional: who gets new-order alerts, separated by `;` (default: the owners) |
| `APP_URL` | Default `https://stock.mitra.clothing`, used in invite and reset links |

### SMS and other webhooks

On every order event (`order.placed`, `order.paid`, `order.packed`, `order.shipped`, `order.delivered`, `order.cancelled`) the service POSTs `{ event, order }` to `NOTIFY_WEBHOOK`. Point it at whichever SMS/email sender Mitra chooses: a small Cloud Function using ThaiBulkSMS or Twilio for SMS, and SendGrid or Gmail for email, or Sentinel. The order holds the buyer's name, phone, email, items, total and tracking number.

## Connecting the shop (mitra.clothing)

- **Catalogue:** `GET https://stock.mitra.clothing/api/public/catalog` returns every published design with `code`, `line`, `name {th,en}`, `desc {th,en}`, `price`, `images`, `video`, `runway` and `sizes [{s, available, few}]`.
- **Orders:**
  - Endpoint: `POST /api/public/orders` with `{ items:[{code,size,qty}], customer:{name,phone,email,address}, method, shipping:'std'|'exp', buyerSaysPaid }`.
  - The reply is `{ no, total, status }`.
  - Prices always come from the server, never from the browser.
  - A sold-out size is refused with a clear message.
- **Order check:** `GET /api/public/orders/MTyymmdd-XXXX?phone=0812345678` is the base for the shop's future "My orders" page.

## Moving to Koxfin

It's the same container and the same environment variables. Koxfin needs the Firestore, Cloud Storage and Vision APIs, or equivalents with the same client libraries. The storage code is in `lib/db.js` and `lib/files.js`, so swapping to another database or object store only touches those two files.

## Security notes

- Passwords are hashed with scrypt. Logins are signed, HttpOnly, SameSite cookies that last 30 days.
- After 10 failed sign-ins from one address, sign-in is blocked for 15 minutes.
- Every admin write needs the `X-Mitra` header, which blocks forged form posts from other sites.
- Staff can't change prices or publish, and only the owner can delete designs or manage the team.
- The public API only shows published designs, and only whether a size is available, not exact counts.
