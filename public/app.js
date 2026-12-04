/* Mitra Stock — admin app (stock.mitra.clothing). Thai first, English on one tap. */
(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const baht = n => '฿' + Number(n || 0).toLocaleString('en-US');
let LANG = localStorage.getItem('mitraStockLang') || 'th';
const C = window.MitraCore; // the same rules the server uses (codes, label links)
// label QR codes hold a link, so the phone's own camera (iPhone and Android) opens the item too
const QR_BASE = window.MitraDemo ? 'https://stock.mitra.clothing' : location.origin;
const labelLink = (code, size) => `${QR_BASE}/s/${code}${size ? '/' + encodeURIComponent(size) : ''}`;

/* ---------------- words ---------------- */
const W = {
  th: {
    home: 'ภาพรวม', products: 'สินค้า', scan: 'สแกน', orders: 'คำสั่งซื้อ', inbox: 'แชต', more: 'เพิ่มเติม', team: 'ทีมงาน', settings: 'ตั้งค่า', labels: 'พิมพ์ป้าย', log: 'ประวัติการแก้ไข',
    signin: 'เข้าสู่ระบบ', email: 'อีเมล', password: 'รหัสผ่าน', name: 'ชื่อ', signout: 'ออกจากระบบ', setupSub: 'ครั้งแรกเท่านั้น: สร้างบัญชีเจ้าของร้าน', create: 'สร้างบัญชี', stockApp: 'Stock',
    salesToday: 'ยอดขายวันนี้', toPack: 'รอแพ็ก', toCheck: 'รอตรวจการโอน', pieces: 'ชิ้นในสต็อก', designs: 'ดีไซน์', onSite: 'ขายบนเว็บ', value: 'มูลค่าสต็อก', unread: 'แชตใหม่',
    lowStock: 'ใกล้หมด', soldOut: 'หมด', stockAlerts: 'สต็อกที่ต้องเติม', recentOrders: 'คำสั่งซื้อล่าสุด', allGood: 'สต็อกเพียงพอทุกไซซ์', seeAll: 'ดูทั้งหมด', left: n => `เหลือ ${n}`,
    search: 'ค้นหารหัสหรือชื่อ', all: 'ทั้งหมด', newDesign: 'เพิ่มดีไซน์', noProducts: 'ยังไม่มีสินค้า', noProductsSub: 'เพิ่มดีไซน์แรกด้วยรหัสบนกระดาษแพทเทิร์น เช่น PO-765-11', needsStock: 'ต้องเติม',
    code: 'รหัสดีไซน์', codeHint: 'รุ่น-ดีไซน์-สี เช่น PO-765-11', codeOk: (m, d, c) => `รุ่น ${m} · ดีไซน์ ${d} · สี ${c}`, codeBad: 'รูปแบบรหัสคือ PO-765-11',
    line: 'ประเภทสินค้า', nameTh: 'ชื่อ (ไทย)', nameEn: 'ชื่อ (อังกฤษ)', price: 'ราคาขาย (บาท)', cost: 'ต้นทุน (บาท)', sizes: 'ไซซ์ที่มี', stock: 'สต็อกตามไซซ์', descTh: 'รายละเอียด (ไทย)', descEn: 'รายละเอียด (อังกฤษ)', fabric: 'ผ้า / วัสดุ',
    photos: 'รูปภาพ', addPhoto: 'ถ่ายรูป / เลือกรูป', addMore: 'เพิ่มรูป', photoHint: 'รูปแรกคือรูปปก · ถ่ายจากมือถือได้เลย', videoHint: 'วิดีโอหมุนรอบตัว สำหรับลุคบุ๊ก', choose: 'เลือก', replaceVideo: 'เปลี่ยนวิดีโอ', secBasics: 'ข้อมูลหลัก', secStock: 'ไซซ์และสต็อก', secMedia: 'รูปและวิดีโอ', secDetails: 'รายละเอียด', video: 'วิดีโอหมุนรอบตัว (ลุคบุ๊ก)', addVideo: 'เพิ่มวิดีโอ', cover: 'ปก',
    publish: 'ขายบนเว็บไซต์', publishSub: 'ลูกค้าเห็นและสั่งซื้อได้', runway: 'แสดงบนรันเวย์', runwaySub: 'นางแบบหมุนรอบตัวในลุคบุ๊ก', lowAt: 'เตือนเมื่อเหลือ (ชิ้น)',
    save: 'บันทึก', saved: 'บันทึกแล้ว', cancel: 'ยกเลิก', delete: 'ลบ', deleteQ: 'ลบดีไซน์นี้และรูปทั้งหมด?', back: 'กลับ', history: 'ประวัติสต็อก', printLabel: 'พิมพ์ป้าย',
    saveStock: 'บันทึกการเปลี่ยนสต็อก', why: 'เหตุผล', received: 'รับของเข้า', soldStore: 'ขายหน้าร้าน', damaged: 'ชำรุด', returned: 'ลูกค้าคืน', count: 'นับสต็อกใหม่', note: 'หมายเหตุ (ไม่บังคับ)',
    total: 'รวม', pcs: 'ชิ้น', onlyOwner: 'เฉพาะเจ้าของร้านแก้ราคาและเปิดขายได้',
    changeCode: 'เปลี่ยนรหัส', newCode: 'รหัสใหม่', renameNote: 'ป้ายเก่าที่พิมพ์ไปแล้วยังสแกนได้ ระบบจะพาไปที่รหัสใหม่ และบันทึกในประวัติการแก้ไข', renamedFrom: c => `เปลี่ยนจากรหัสเดิม ${c}`, reprint: 'พิมพ์ป้ายใหม่',
    scanTitle: 'สแกน', scanSub: 'ส่องป้าย QR ของ Mitra · อ่านเฉพาะป้ายของร้าน', takePhoto: 'ถ่ายรูปป้ายหรือรหัส', typeCode: 'หรือพิมพ์รหัส', go: 'ไป', reading: 'กำลังอ่าน…', notFound: 'ไม่พบรหัสในรูป ลองถ่ายใกล้ ๆ หรือพิมพ์รหัส', notMitra: 'ไม่ใช่ป้ายของ Mitra', makeNew: 'สร้างดีไซน์ใหม่', camOff: 'เปิดกล้องไม่ได้ — อนุญาตกล้องในการตั้งค่า หรือใช้ปุ่มถ่ายรูป', pointCam: 'ส่องป้าย QR ให้อยู่ในกรอบ', torch: 'ไฟฉาย', camTip: 'กล้องมือถือ (iPhone / Android) สแกนป้ายได้เลยเช่นกัน',
    packing: no => `กำลังแพ็ก ${no}`, packScan: 'สแกนแพ็ก', packLeft: n => `เหลือสแกนอีก ${n} ชิ้น`, packDone: 'แพ็กครบแล้ว ✓', packedTold: 'แจ้งลูกค้าทางแชตแล้ว', notInOrder: 'ชิ้นนี้ไม่อยู่ในคำสั่งซื้อ', stopPack: 'เลิกแพ็ก',
    item: 'สินค้า', inStock: 'ในสต็อก', plus1: '+1 รับเข้า', sold1: '−1 ขายหน้าร้าน', dmg1: '−1 ชำรุด', setCount: 'นับใหม่', openProduct: 'เปิดหน้าสินค้า', scanNext: 'สแกนต่อ', waitingOrders: 'คำสั่งซื้อที่รอชิ้นนี้', packThis: 'แพ็กชิ้นนี้', noWaiting: 'ไม่มีคำสั่งซื้อที่รอชิ้นนี้', notInList: 'ยังไม่มีรหัสนี้ในสต็อก', chooseSize: 'เลือกไซซ์', countQ: 'นับได้กี่ชิ้น?',
    ordNew: 'ใหม่', ordPacked: 'แพ็กแล้ว', ordShipped: 'ส่งแล้ว', ordDelivered: 'ถึงแล้ว', ordCancelled: 'ยกเลิก', noOrders: 'ยังไม่มีคำสั่งซื้อ',
    payWaiting: 'รอชำระ', payCheck: 'รอตรวจการโอน', payPaid: 'ชำระแล้ว', payCod: 'เก็บปลายทาง', payRefunded: 'คืนเงินแล้ว',
    markPaid: 'ได้รับเงินแล้ว', markPacked: 'แพ็กแล้ว', markShipped: 'ส่งของแล้ว', markDelivered: 'ลูกค้าได้รับแล้ว', cancelOrder: 'ยกเลิก (คืนสต็อก)', cancelQ: 'ยกเลิกคำสั่งซื้อนี้และคืนสต็อก?', tracking: 'เลขพัสดุ', call: 'โทร',
    sendUpdate: 'ส่งอัปเดตให้ลูกค้า', notLinked: 'ลูกค้ายังไม่ได้ทัก LINE / Messenger', orderLog: 'ประวัติคำสั่งซื้อ', sentOn: ch => `ส่งทาง ${ch} แล้ว`, notSent: 'ส่งไม่สำเร็จ', custom: 'พิมพ์ข้อความเอง', send: 'ส่ง',
    tPaid: 'ได้รับเงินแล้ว', tPacked: 'แพ็กแล้ว', tShipped: 'จัดส่งแล้ว', tDelivered: 'ถึงแล้ว',
    chats: 'แชตลูกค้า', noChats: 'ยังไม่มีแชต', noChatsSub: 'เมื่อลูกค้าทัก LINE OA หรือเพจ Facebook ของร้าน ข้อความจะขึ้นที่นี่ และตอบกลับได้เลย', typeMsg: 'พิมพ์ข้อความ…', linkOrder: 'เชื่อมกับคำสั่งซื้อ', linked: 'คำสั่งซื้อในแชตนี้', notConnected: ch => `ยังไม่ได้เชื่อม ${ch}`, connectHow: 'เจ้าของร้านใส่คีย์ LINE / Meta ในการตั้งค่าเซิร์ฟเวอร์ (ดู README) แล้วข้อความจะเข้าออกที่นี่', choose: 'เลือก',
    addStaff: 'เพิ่มพนักงาน', role: 'สิทธิ์', owner: 'เจ้าของร้าน', staff: 'พนักงาน', remove: 'นำออก', staffNote: 'พนักงานเพิ่ม/แก้สินค้า สต็อก แพ็ก และตอบแชตได้ แต่แก้ราคา เปิดขาย หรือลบไม่ได้',
    expressFee: 'ค่าส่งด่วน (บาท)', ppName: 'ชื่อบัญชีพร้อมเพย์', social: 'ช่องทางแชตและโซเชียล', lineOA: 'LINE OA ID (เช่น @mitra)', fbPage: 'Facebook Page (ชื่อเพจหรือลิงก์)', autoNotify: 'แจ้งลูกค้าอัตโนมัติ', autoNotifySub: 'เมื่อกดชำระแล้ว แพ็กแล้ว ส่งแล้ว ระบบส่งข้อความทาง LINE / Messenger ให้เอง', connected: 'เชื่อมแล้ว', notConn: 'ยังไม่เชื่อม',
    changePw: 'เปลี่ยนรหัสผ่าน', currentPw: 'รหัสผ่านปัจจุบัน', newPw: 'รหัสผ่านใหม่ (อย่างน้อย 8 ตัว)',
    lang: 'EN', none: '—',
    dbHead: 'ยังเชื่อมฐานข้อมูลไม่ได้', dbBody: 'เปิด Firestore (Native mode) ในโปรเจกต์ Google Cloud เดียวกับ Cloud Run แล้วรีเฟรชหน้านี้', lgHead: 'ระบบสต็อกของ Mitra', lgSubHead: 'สินค้า สต็อก คำสั่งซื้อ และแชตลูกค้า ในที่เดียว', lgB1: 'สแกนป้าย QR เพื่อรับเข้า ขาย และแพ็ก', lgB2: 'สต็อกตรงกับหน้าเว็บตลอดเวลา', lgB3: 'แจ้งลูกค้าทาง LINE และ Messenger', lgWelcome: 'ยินดีต้อนรับกลับมา', lgSignSub: 'เข้าสู่ระบบด้วยบัญชีทีมงานของคุณ', lgShow: 'แสดงรหัสผ่าน', lgNote: 'ลืมรหัสผ่าน?', fgHead: 'ลืมรหัสผ่าน', fgSub: 'ใส่อีเมลทีมงานของคุณ เราจะส่งลิงก์ตั้งรหัสผ่านใหม่ให้', fgSend: 'ส่งลิงก์', fgSent: 'ถ้าอีเมลนี้อยู่ในทีม เราส่งลิงก์ไปให้แล้ว ตรวจกล่องจดหมาย (และโฟลเดอร์สแปม) ได้เลยค่ะ', fgBack: 'กลับไปหน้าเข้าสู่ระบบ', tkInvite: 'ยินดีต้อนรับสู่ Mitra Stock', tkInviteSub: 'ตั้งรหัสผ่านสำหรับ', tkReset: 'ตั้งรหัสผ่านใหม่', tkResetSub: 'รหัสผ่านใหม่สำหรับ', tkNew: 'รหัสผ่านใหม่ (อย่างน้อย 8 ตัว)', tkSave: 'บันทึกและเข้าสู่ระบบ', pwOpt: 'รหัสผ่าน (ไม่บังคับ)', pwOptPh: 'เว้นว่างเพื่อส่งคำเชิญทางอีเมล', invited: 'รอตอบรับ', inviteSent: 'ส่งคำเชิญทางอีเมลแล้ว', resend: 'ส่งคำเชิญอีกครั้ง', stEmail: 'อีเมลอัตโนมัติ', stEmailOn: 'เชื่อม Resend แล้ว · ส่งจาก noreply@mitra.clothing', stEmailOff: 'ยังไม่ได้ตั้งค่า · เพิ่ม RESEND_API_KEY ใน Cloud Run', stEmailTest: 'ส่งอีเมลทดสอบ', stEmailSent: 'ส่งอีเมลทดสอบไปที่',
    stAccount: 'บัญชีของฉัน', stGeneral: 'ทั่วไป', stScanning: 'การสแกน', stShop: 'ร้านค้า', stChannels: 'แชตและโซเชียล', stAbout: 'เกี่ยวกับแอป', stLang: 'ภาษา', stLangSub: 'ภาษาของแอปในเครื่องนี้', stLabelSize: 'ขนาดป้ายเริ่มต้น', stLabelSizeSub: 'ใช้ตอนสร้างป้าย QR (มม.)', stSound: 'เสียงเมื่อสแกน', stSoundSub: 'เสียงบี๊บเมื่ออ่านป้ายได้', stVibrate: 'สั่นเมื่อสแกน', stVibrateSub: 'มือถือสั่นเบา ๆ เมื่ออ่านป้ายได้', stTest: 'ทดสอบ', stTestSub: 'ลองฟังเสียงและการสั่น', stTestBtn: 'ทดสอบ', saveSettings: 'บันทึกการตั้งค่าร้าน', stDemo: 'โหมดเดโม', stLive: 'ใช้งานจริง', stHelp: 'ต้องการความช่วยเหลือ?', stHelpSub: 'ดูคู่มือการตั้งค่าใน README หรือติดต่อผู้ดูแลระบบ',
    lgTitle: 'สร้างป้าย QR', lgSub: 'QR แต่ละอันไม่ซ้ำกัน ผูกกับรหัสและไซซ์ ถ้าเปลี่ยนรหัส ป้ายเก่ายังพาไปที่สินค้าเดิม', lgPick: 'เลือกสินค้า', lgAll: 'เลือกทั้งหมด', lgNone: 'ไม่เลือก', lgCopies: 'จำนวนป้าย', lgOne: '1 ต่อไซซ์', lgStock: 'ตามสต็อก', lgCustom: 'กำหนดเอง', lgSize: 'ขนาดป้าย', lgShow: 'แสดงบนป้าย', lgName: 'ชื่อ', lgPrice: 'ราคา', lgMake: n => `สร้างป้าย ${n} ใบ`, lgPrint: 'พิมพ์', lgPreview: 'ตัวอย่างก่อนพิมพ์', lgA4: 'A4 (3×8)', lgCount: n => `${n} ป้าย`, lgSizes: 'ไซซ์',
    lgAll2: 'ทุกการแก้ไข', lgProducts: 'สินค้า', lgStockK: 'สต็อก', lgOrders: 'คำสั่งซื้อ', lgTeam: 'ทีมและตั้งค่า', noLog: 'ยังไม่มีการแก้ไข', today: 'วันนี้', yesterday: 'เมื่อวาน', by: 'โดย',
  },
  en: {
    home: 'Overview', products: 'Products', scan: 'Scan', orders: 'Orders', inbox: 'Chats', more: 'More', team: 'Team', settings: 'Settings', labels: 'Print labels', log: 'Change log',
    signin: 'Sign in', email: 'Email', password: 'Password', name: 'Name', signout: 'Sign out', setupSub: 'First time only: create the owner account', create: 'Create account', stockApp: 'Stock',
    salesToday: 'Sales today', toPack: 'To pack', toCheck: 'Payments to check', pieces: 'Pieces in stock', designs: 'Designs', onSite: 'On the website', value: 'Stock value', unread: 'New chats',
    lowStock: 'Low', soldOut: 'Sold out', stockAlerts: 'Needs restocking', recentOrders: 'Recent orders', allGood: 'Every size is well stocked', seeAll: 'See all', left: n => `${n} left`,
    search: 'Search code or name', all: 'All', newDesign: 'New design', noProducts: 'No products yet', noProductsSub: 'Add the first design with the code on its pattern paper, e.g. PO-765-11', needsStock: 'Needs stock',
    code: 'Design code', codeHint: 'model-design-colour, e.g. PO-765-11', codeOk: (m, d, c) => `Model ${m} · Design ${d} · Colour ${c}`, codeBad: 'The code looks like PO-765-11',
    line: 'Product line', nameTh: 'Name (Thai)', nameEn: 'Name (English)', price: 'Price (THB)', cost: 'Cost (THB)', sizes: 'Sizes', stock: 'Stock by size', descTh: 'Description (Thai)', descEn: 'Description (English)', fabric: 'Fabric / material',
    photos: 'Photos', addPhoto: 'Take or choose photo', addMore: 'Add more', photoHint: 'The first photo is the cover · straight from your phone', videoHint: 'A turn-around video for the lookbook', choose: 'Choose', replaceVideo: 'Replace video', secBasics: 'Basics', secStock: 'Sizes & stock', secMedia: 'Photos & video', secDetails: 'Details', video: 'Turn-around video (lookbook)', addVideo: 'Add video', cover: 'Cover',
    publish: 'Sell on the website', publishSub: 'Shoppers can see and order it', runway: 'Show on the runway', runwaySub: 'The model turns in the lookbook', lowAt: 'Warn when this many are left',
    save: 'Save', saved: 'Saved', cancel: 'Cancel', delete: 'Delete', deleteQ: 'Delete this design and all its photos?', back: 'Back', history: 'Stock history', printLabel: 'Print labels',
    saveStock: 'Save stock changes', why: 'Reason', received: 'Received', soldStore: 'Sold in store', damaged: 'Damaged', returned: 'Customer return', count: 'Stock count', note: 'Note (optional)',
    total: 'Total', pcs: 'pcs', onlyOwner: 'Only the owner can change prices and publish',
    changeCode: 'Change code', newCode: 'New code', renameNote: 'Labels already printed keep working: they open the new code. The change is kept in the change log.', renamedFrom: c => `Renamed from ${c}`, reprint: 'Print new labels',
    scanTitle: 'Scan', scanSub: 'Point at a Mitra QR label · only the shop’s own labels are read', takePhoto: 'Photograph a label or code', typeCode: 'or type the code', go: 'Go', reading: 'Reading…', notFound: 'No code found in the photo. Try closer, or type it.', notMitra: 'Not a Mitra label', makeNew: 'Create new design', camOff: "Can't open the camera. Allow it in Settings, or use the photo button.", pointCam: 'Fit the QR label inside the frame', torch: 'Torch', camTip: 'The phone’s own camera (iPhone / Android) opens labels too',
    packing: no => `Packing ${no}`, packScan: 'Pack by scanning', packLeft: n => `${n} more to scan`, packDone: 'All packed ✓', packedTold: 'Customer told on chat', notInOrder: 'This piece is not in the order', stopPack: 'Stop packing',
    item: 'Item', inStock: 'in stock', plus1: '+1 Received', sold1: '−1 Sold in store', dmg1: '−1 Damaged', setCount: 'Count', openProduct: 'Open product', scanNext: 'Scan next', waitingOrders: 'Orders waiting for this', packThis: 'Pack this', noWaiting: 'No orders are waiting for this piece', notInList: 'This code is not in stock yet', chooseSize: 'Choose size', countQ: 'How many did you count?',
    ordNew: 'New', ordPacked: 'Packed', ordShipped: 'Shipped', ordDelivered: 'Delivered', ordCancelled: 'Cancelled', noOrders: 'No orders yet',
    payWaiting: 'Awaiting payment', payCheck: 'Check transfer', payPaid: 'Paid', payCod: 'Cash on delivery', payRefunded: 'Refunded',
    markPaid: 'Payment received', markPacked: 'Packed', markShipped: 'Shipped', markDelivered: 'Delivered', cancelOrder: 'Cancel (restock)', cancelQ: 'Cancel this order and put the stock back?', tracking: 'Tracking number', call: 'Call',
    sendUpdate: 'Send update to customer', notLinked: 'The customer has not messaged on LINE / Messenger yet', orderLog: 'Order history', sentOn: ch => `Sent on ${ch}`, notSent: 'Not sent', custom: 'Write my own', send: 'Send',
    tPaid: 'Payment received', tPacked: 'Packed', tShipped: 'Shipped', tDelivered: 'Delivered',
    chats: 'Customer chats', noChats: 'No chats yet', noChatsSub: 'When customers message the shop’s LINE OA or Facebook Page, it shows here and you can reply right away.', typeMsg: 'Write a message…', linkOrder: 'Link to an order', linked: 'Orders in this chat', notConnected: ch => `${ch} is not connected yet`, connectHow: 'The owner adds the LINE / Meta keys to the server settings (see README); then messages flow in and out here.', choose: 'Choose',
    addStaff: 'Add staff', role: 'Role', owner: 'Owner', staff: 'Staff', remove: 'Remove', staffNote: 'Staff can add and edit products and stock, pack, and answer chats, but not change prices, publish or delete',
    expressFee: 'Express delivery fee (THB)', ppName: 'PromptPay account name', social: 'Chat and social', lineOA: 'LINE OA ID (e.g. @mitra)', fbPage: 'Facebook Page (name or link)', autoNotify: 'Tell customers automatically', autoNotifySub: 'When an order is marked paid, packed or shipped, a message goes out on LINE / Messenger', connected: 'Connected', notConn: 'Not connected',
    changePw: 'Change password', currentPw: 'Current password', newPw: 'New password (8+ characters)',
    lang: 'ไทย', none: '—',
    dbHead: 'The database is not connected yet', dbBody: 'Create a Firestore database (Native mode) in the same Google Cloud project as this Cloud Run service, then refresh this page.', lgHead: 'Mitra’s stock room', lgSubHead: 'Products, stock, orders and customer chats in one place', lgB1: 'Scan QR labels to receive, sell and pack', lgB2: 'Stock always matches the website', lgB3: 'Tell customers on LINE and Messenger', lgWelcome: 'Welcome back', lgSignSub: 'Sign in with your team account', lgShow: 'Show password', lgNote: 'Forgot password?', fgHead: 'Forgot password', fgSub: 'Enter your team email and we’ll send you a link to set a new password.', fgSend: 'Send link', fgSent: 'If that email is on the team, a link is on its way. Check your inbox (and spam).', fgBack: 'Back to sign in', tkInvite: 'Welcome to Mitra Stock', tkInviteSub: 'Choose a password for', tkReset: 'Set a new password', tkResetSub: 'New password for', tkNew: 'New password (8 characters or more)', tkSave: 'Save and sign in', pwOpt: 'Password (optional)', pwOptPh: 'Leave empty to email an invite', invited: 'Invited', inviteSent: 'Invite emailed', resend: 'Resend invite', stEmail: 'Automatic emails', stEmailOn: 'Connected to Resend · sent from noreply@mitra.clothing', stEmailOff: 'Not set up · add RESEND_API_KEY in Cloud Run', stEmailTest: 'Send test email', stEmailSent: 'Test email sent to',
    stAccount: 'My account', stGeneral: 'General', stScanning: 'Scanning', stShop: 'Shop', stChannels: 'Chats & social', stAbout: 'About', stLang: 'Language', stLangSub: 'The app language on this device', stLabelSize: 'Default label size', stLabelSizeSub: 'Used when making QR labels (mm)', stSound: 'Scan sound', stSoundSub: 'A beep when a label is read', stVibrate: 'Scan vibration', stVibrateSub: 'A light buzz when a label is read', stTest: 'Test', stTestSub: 'Hear and feel the scan signal', stTestBtn: 'Test', saveSettings: 'Save shop settings', stDemo: 'Demo mode', stLive: 'Live', stHelp: 'Need help?', stHelpSub: 'See the setup guide in the README, or contact your admin',
    lgTitle: 'Make QR labels', lgSub: 'Every QR is unique to its code and size. If a code changes, old labels still open the right product.', lgPick: 'Choose products', lgAll: 'Select all', lgNone: 'Clear', lgCopies: 'How many', lgOne: '1 per size', lgStock: 'Match stock', lgCustom: 'Custom', lgSize: 'Label size', lgShow: 'Show on label', lgName: 'Name', lgPrice: 'Price', lgMake: n => `Make ${n} labels`, lgPrint: 'Print', lgPreview: 'Preview', lgA4: 'A4 (3×8)', lgCount: n => `${n} labels`, lgSizes: 'Sizes',
    lgAll2: 'Everything', lgProducts: 'Products', lgStockK: 'Stock', lgOrders: 'Orders', lgTeam: 'Team & settings', noLog: 'No changes yet', today: 'Today', yesterday: 'Yesterday', by: 'by',
  },
};
const t = (k, ...a) => { const v = (W[LANG] || W.th)[k]; return typeof v === 'function' ? v(...a) : (v ?? k); };
// TH | EN switch, the same as on the shop
const langSw = () => `<button type="button" class="langSw" data-lang aria-label="${LANG === 'th' ? 'Switch to English' : 'เปลี่ยนเป็นภาษาไทย'}"><span class="${LANG === 'th' ? 'on' : ''}">TH</span><span class="${LANG === 'en' ? 'on' : ''}">EN</span></button>`;
const when = iso => new Date(iso).toLocaleString(LANG === 'th' ? 'th-TH' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const clock = iso => new Date(iso).toLocaleTimeString(LANG === 'th' ? 'th-TH' : 'en-GB', { hour: '2-digit', minute: '2-digit' });

/* ---------------- icons ---------------- */
const sv = (d, w = 1.7) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  home: sv('<path d="M4 10.5 12 4l8 6.5V20H4z"/><path d="M10 20v-5h4v5"/>'),
  products: sv('<path d="M8 3h8l1 3 3 2-2 3v10H6V11L4 8l3-2z"/>'),
  scan: sv('<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><rect x="8" y="8" width="3" height="3"/><rect x="13" y="8" width="3" height="3"/><rect x="8" y="13" width="3" height="3"/><path d="M13 13h3v3"/>', 1.8),
  orders: sv('<path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>'),
  inbox: sv('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>'),
  more: sv('<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1.2-3.6 4-5 7-5s5.8 1.4 7 5"/>'),
  settings: sv('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>', 1.6),
  labels: sv('<path d="M3 12.5V4h8.5L21 13.5 13.5 21z"/><circle cx="7.5" cy="8" r="1.4"/>'),
  log: sv('<path d="M12 7v5l3 2"/><path d="M3.5 12a8.5 8.5 0 1 0 2.5-6L3.5 8.5"/><path d="M3.5 4v4.5H8"/>'),
  search: sv('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', 1.8),
  plus: sv('<path d="M12 5v14M5 12h14"/>', 2),
  cam: sv('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
  img: sv('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>', 1.6),
  video: sv('<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>'),
  back: sv('<path d="M15 5l-7 7 7 7"/>', 2),
  torch: sv('<path d="M8 3h8l-1 6H9z"/><path d="M9 9l1 12h4l1-12"/><path d="M12 13v3"/>'),
  send: sv('<path d="M4 12 20 4l-6 16-3-7z"/><path d="m11 13 9-9"/>'),
  box: sv('<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9"/>'),
  print: sv('<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>'),
  line: '<svg viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="#06c755"/><path fill="#fff" d="M12 5.2c-4.1 0-7.4 2.7-7.4 6 0 3 2.6 5.4 6.1 5.9.2 0 .6.2.7.4.1.2 0 .6 0 .8l-.1.6c0 .2-.2.7.6.4.8-.3 4.3-2.5 5.8-4.3 1.1-1.2 1.6-2.4 1.6-3.8 0-3.3-3.3-6-7.3-6Z"/></svg>',
  facebook: '<svg viewBox="0 0 24 24"><defs><linearGradient id="mg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#0866ff"/><stop offset="1" stop-color="#a033ff"/></linearGradient></defs><rect width="24" height="24" rx="6" fill="url(#mg)"/><path fill="#fff" d="M12 4.8c-4 0-7.2 3-7.2 6.9 0 2.1.9 3.9 2.4 5.2v2.5l2.3-1.3c.8.2 1.6.3 2.5.3 4 0 7.2-3 7.2-6.8S16 4.8 12 4.8Zm.8 9.2-1.8-2-3.6 2 4-4.2 1.9 2 3.5-2z"/></svg>',
};
const chName = ch => ch === 'line' ? 'LINE' : 'Messenger';

/* ---------------- api ---------------- */
async function api(path, opt = {}) {
  const o = { method: opt.method || 'GET', headers: { 'X-Mitra': '1' }, credentials: 'same-origin' };
  if (opt.body !== undefined) { o.body = JSON.stringify(opt.body); o.headers['Content-Type'] = 'application/json'; }
  const r = await fetch('/api' + path, o);
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== '/login') { ME = null; route(); }
  if (!r.ok) throw Object.assign(new Error(data.error || 'Error'), { status: r.status });
  return data;
}
async function upload(path, file, onProgress) {
  if (window.MitraDemo) return window.MitraDemo.upload(path, file);
  if (file.size > 20e6) { // big files go straight to Cloud Storage (Cloud Run limits one request to ~32 MB)
    const code = new URLSearchParams(path.split('?')[1] || '').get('code');
    const link = await api('/upload-link', { method: 'POST', body: { code, type: file.type, size: file.size } });
    if (link.uploadUrl) { await xhr('PUT', link.uploadUrl, file, onProgress, false); return link; }
  }
  return xhr('POST', '/api' + path, file, onProgress, true);
}
function xhr(method, url, file, onProgress, ours) {
  return new Promise((res, rej) => {
    const x = new XMLHttpRequest(); x.open(method, url); if (ours) x.setRequestHeader('X-Mitra', '1'); x.setRequestHeader('Content-Type', file.type);
    x.upload.onprogress = e => onProgress && e.lengthComputable && onProgress(e.loaded / e.total);
    x.onload = () => { let d = {}; try { d = JSON.parse(x.responseText); } catch (e) {} x.status < 300 ? res(d) : rej(new Error(d.error || 'Upload failed')); };
    x.onerror = () => rej(new Error('Upload failed')); x.send(file);
  });
}
function shrink(file, max = 1800) {
  return new Promise(res => {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return res(file);
    const img = new Image(); img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height)); if (s === 1 && file.size < 1.5e6) return res(file);
      const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(b => res(b ? new File([b], 'photo.jpg', { type: 'image/jpeg' }) : file), 'image/jpeg', 0.86);
    }; img.onerror = () => res(file); img.src = URL.createObjectURL(file);
  });
}
let toastT = 0;
function toast(msg, bad) { const el = $('#toast'); el.textContent = msg; el.classList.toggle('bad', !!bad); el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2800); }
const fail = e => toast(e.message || 'Error', true);

/* ---------------- state & routing ---------------- */
let ME = null, META = null, CACHE = { products: null };
const app = $('#app');
function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
addEventListener('hashchange', route);
let viewTimer = 0; // a view's own refresh (chat threads)

async function boot() {
  try { ME = await api('/me'); META = await api('/meta'); } catch (e) { ME = null; }
  route();
  setInterval(badges, 20000);
}
async function route() {
  clearInterval(viewTimer); stopCam();
  { const m = location.hash.match(/^#\/(welcome|reset)\/([\w-]+)/); if (m) return renderToken(m[1], m[2]); }
  if (!ME) return renderLogin();
  const parts = location.hash.slice(2).split('/').map(decodeURIComponent), [view, arg, arg2] = parts;
  const v = view || 'home';
  shell(v);
  const main = $('main');
  try {
    if (v === 'home') await viewHome(main);
    else if (v === 'products') await viewProducts(main, arg);
    else if (v === 'p') await viewProduct(main, arg);
    else if (v === 'new') await viewProduct(main, null, arg);
    else if (v === 'item') await viewItem(main, arg, arg2);
    else if (v === 'scan') await viewScan(main, arg === 'pack' ? arg2 : null);
    else if (v === 'orders') await viewOrders(main, arg);
    else if (v === 'inbox') await viewInbox(main, parts.slice(1).join('/') || null);
    else if (v === 'labels') await viewLabels(main, arg);
    else if (v === 'log') await viewLog(main, arg);
    else if (v === 'more' || v === 'settings') await viewSettings(main);
    else go('#/home');
  } catch (e) { if (e.status !== 401) main.innerHTML = `<div class="empty"><b>${esc(e.message)}</b></div>`; }
  if (v !== 'inbox') scrollTo(0, 0);
}

/* ---------------- shell ---------------- */
function shell(v) {
  const tab = { p: 'products', new: 'products', item: 'scan', more: 'settings' }[v] || v, owner = ME.role === 'owner';
  const side = ['home', 'products', 'scan', 'orders', 'inbox', 'labels', ...(owner ? ['log'] : []), 'settings'];
  const link = (id, mob) => `<a href="#/${id}" class="${tab === id || (mob && id === 'more' && ['labels', 'log', 'settings'].includes(tab)) ? 'on' : ''}${mob && id === 'scan' ? ' scan' : ''}">${mob && id === 'scan' ? `<span class="ic">${I.scan}</span><span class="t">${t(id)}</span>` : I[id] + `<span>${t(id)}</span>`}${id === 'orders' || id === 'inbox' ? `<span class="n hide" data-n="${id}"></span>` : ''}</a>`;
  app.innerHTML = `<div class="shell">
    <aside class="side"><a class="logo" href="#/home" aria-label="Mitra Stock"><img src="brand/mitra-logo-640.webp" alt="mitra"></a>
      <nav class="nav">${side.map(id => link(id)).join('')}</nav>
      <div class="foot"><div class="me"><span class="av">${esc((ME.name || ME.email)[0].toUpperCase())}</span><span><b>${esc(ME.name || ME.email)}</b><small>${t(ME.role)}</small></span></div>${langSw()}</div></aside>
    <header class="mtop"><a class="mlogo" href="#/home" aria-label="Mitra Stock"><img src="brand/mitra-logo-640.webp" alt="mitra"></a><span class="r">${langSw()}<a class="av" href="#/settings" aria-label="${t('more')}">${esc((ME.name || ME.email)[0].toUpperCase())}</a></span></header>
    <main></main>
    <nav class="tabs">${['home', 'products', 'scan', 'orders', 'inbox'].map(id => link(id, true)).join('')}</nav>
  </div><div class="scrim"></div><div class="sheet"></div>`;
  $$('[data-lang]').forEach(b => b.onclick = () => { LANG = LANG === 'th' ? 'en' : 'th'; localStorage.setItem('mitraStockLang', LANG); document.documentElement.lang = LANG; route(); });
  $('.scrim').onclick = closeSheet;
  badges();
}
let LAST = null;
async function badges() {
  if (!ME) return;
  try {
    const d = LAST = await api('/dashboard');
    const set = (k, n) => $$(`[data-n="${k}"]`).forEach(el => { el.textContent = n > 99 ? '99+' : n; el.classList.toggle('hide', !n); });
    set('orders', d.toPack + d.toCheck); set('inbox', d.unread);
  } catch (e) {}
}
function openSheet(html) { const s = $('.sheet'); s.innerHTML = `<div class="grab"></div>` + html; s.classList.add('on'); $('.scrim').classList.add('on'); return s; }
function closeSheet() { $('.sheet')?.classList.remove('on'); $('.scrim')?.classList.remove('on'); }
const lineName = id => { const l = (META?.lines || []).find(x => x.id === id); return l ? l[LANG] : ''; };
const pName = p => (LANG === 'th' ? p.name_th || p.name_en : p.name_en || p.name_th) || lineName(p.line) || '';
const thumb = (url, cls = '') => `<div class="thumb ${cls}" style="${url ? `background-image:url('${esc(url)}')` : ''}">${url ? '' : I.img}</div>`;

/* ---------------- sign in ---------------- */
async function renderLogin() {
  let setup = false, dbErr = ''; try { setup = (await api('/setup')).needsOwner; } catch (e) { if (e.status === 503) dbErr = e.message; }
  const icM = sv('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>'), icL = sv('<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>'), icU = sv('<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1.2-3.6 4-5 7-5s5.8 1.4 7 5"/>');
  const eye = sv('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>');
  app.innerHTML = `<div class="login2">
    <aside class="lbrand">
      <img class="lbLogo" src="brand/mitra-logo-640.webp" alt="mitra">
      <div class="lmid"><span class="lkick">${t('stockApp')}</span><h1>${t('lgHead')}</h1><p>${t('lgSubHead')}</p>
        <ul>${[t('lgB1'), t('lgB2'), t('lgB3')].map(x => `<li><i></i>${x}</li>`).join('')}</ul></div>
      <small class="lfoot">© ${new Date().getFullYear()} Mitra · Est. 1997</small>
    </aside>
    <main class="lform">
      <div class="ltop"><img class="lmob" src="brand/mitra-logo-640.webp" alt="mitra">${langSw()}</div>
      <form autocomplete="on">
        <h2>${setup ? t('create') : t('lgWelcome')}</h2><p class="sub">${setup ? t('setupSub') : t('lgSignSub')}</p>
        ${dbErr ? `<div class="dbwarn"><b>${t('dbHead')}</b><span>${t('dbBody')}</span><small>${esc(dbErr.replace(/^DATABASE: /, ''))}</small></div>` : ''}
        ${setup ? `<div class="f"><label>${t('name')}</label><div class="ifield">${icU}<input name="name" autocomplete="name" required></div></div>` : ''}
        <div class="f"><label>${t('email')}</label><div class="ifield">${icM}<input name="email" type="email" autocomplete="username" placeholder="name@mitra.clothing" required></div></div>
        <div class="f"><label>${t('password')}</label><div class="ifield">${icL}<input name="password" type="password" autocomplete="${setup ? 'new-password' : 'current-password'}" minlength="8" required><button type="button" class="peek" aria-label="${t('lgShow')}">${eye}</button></div></div>
        <div class="err" role="alert"></div>
        <button class="btn block lgo">${setup ? t('create') : t('signin')}</button>
        ${setup ? '' : `<p class="lnote"><button type="button" class="lnk" id="fgo">${t('lgNote')}</button></p>`}
      </form>
      <small class="lurl">stock.mitra.clothing</small>
    </main>
  </div>`;
  $('.peek').onclick = () => { const i = $('.login2 input[name=password]'); i.type = i.type === 'password' ? 'text' : 'password'; $('.peek').classList.toggle('on', i.type === 'text'); };
  $('[data-lang]').onclick = () => { LANG = LANG === 'th' ? 'en' : 'th'; localStorage.setItem('mitraStockLang', LANG); renderLogin(); };
  $('form').onsubmit = async e => {
    e.preventDefault(); const b = Object.fromEntries(new FormData(e.target));
    try { ME = await api(setup ? '/setup' : '/login', { method: 'POST', body: b }); META = await api('/meta'); route(); }
    catch (er) { $('.err').textContent = er.message; }
  };
  if ($('#fgo')) $('#fgo').onclick = () => {
    const em = $('.login2 input[name=email]').value;
    $('.lform form').outerHTML = `<form autocomplete="on" id="fgForm"><h2>${t('fgHead')}</h2><p class="sub">${t('fgSub')}</p>
      <div class="f"><label>${t('email')}</label><div class="ifield">${icM}<input name="email" type="email" autocomplete="username" placeholder="name@mitra.clothing" value="${esc(em)}" required></div></div>
      <div class="err" role="alert"></div><button class="btn block lgo">${t('fgSend')}</button>
      <p class="lnote"><button type="button" class="lnk" id="fgBack">${t('fgBack')}</button></p></form>`;
    $('#fgBack').onclick = () => renderLogin();
    $('#fgForm').onsubmit = async e => {
      e.preventDefault(); const b = Object.fromEntries(new FormData(e.target));
      try { await api('/forgot', { method: 'POST', body: { ...b, lang: LANG } }); $('#fgForm').innerHTML = `<h2>${t('fgHead')}</h2><div class="sentok">${t('fgSent')}</div><p class="lnote"><button type="button" class="lnk" id="fgBack2">${t('fgBack')}</button></p>`; $('#fgBack2').onclick = () => renderLogin(); }
      catch (er) { $('.err').textContent = er.message; }
    };
  };
}

/* ---------------- invite and password-reset links ---------------- */
async function renderToken(kind, tok) {
  let info = null, bad = ''; try { info = await api('/token/' + encodeURIComponent(tok)); } catch (e) { bad = e.message; }
  const icL = sv('<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>');
  const inv = info ? info.kind === 'invite' : kind === 'welcome';
  app.innerHTML = `<div class="login2">
    <aside class="lbrand"><img class="lbLogo" src="brand/mitra-logo-640.webp" alt="mitra">
      <div class="lmid"><span class="lkick">${t('stockApp')}</span><h1>${t('lgHead')}</h1><p>${t('lgSubHead')}</p></div>
      <small class="lfoot">© ${new Date().getFullYear()} Mitra · Est. 1997</small></aside>
    <main class="lform"><div class="ltop"><img class="lmob" src="brand/mitra-logo-640.webp" alt="mitra">${langSw()}</div>
      <form><h2>${inv ? t('tkInvite') : t('tkReset')}</h2>
        ${info ? `<p class="sub">${inv ? t('tkInviteSub') : t('tkResetSub')} <b>${esc(info.email)}</b></p>
        <div class="f"><label>${t('tkNew')}</label><div class="ifield">${icL}<input name="password" type="password" autocomplete="new-password" minlength="8" required autofocus></div></div>
        <div class="err" role="alert"></div><button class="btn block lgo">${t('tkSave')}</button>`
        : `<div class="dbwarn"><b>${esc(bad)}</b></div><p class="lnote"><button type="button" class="lnk" id="tkBack">${t('fgBack')}</button></p>`}
      </form><small class="lurl">stock.mitra.clothing</small></main></div>`;
  $('[data-lang]').onclick = () => { LANG = LANG === 'th' ? 'en' : 'th'; localStorage.setItem('mitraStockLang', LANG); renderToken(kind, tok); };
  if (!info) { $('#tkBack').onclick = () => { history.replaceState(null, '', location.pathname); renderLogin(); }; return; }
  $('form').onsubmit = async e => {
    e.preventDefault(); const b = Object.fromEntries(new FormData(e.target));
    try { ME = await api('/token/' + encodeURIComponent(tok), { method: 'POST', body: b }); META = await api('/meta'); history.replaceState(null, '', location.pathname + '#/home'); route(); }
    catch (er) { $('.err').textContent = er.message; }
  };
}

/* ---------------- overview ---------------- */
function alertCard(d, limit = 6) {
  if (!d.alerts.length) return `<div class="card allgood"><span class="okdot"></span>${t('allGood')}</div>`;
  return `<div class="card alerts">
    <div class="alhd"><span class="pill out"><i></i>${d.soldOut} ${t('soldOut')}</span><span class="pill low"><i></i>${d.low} ${t('lowStock')}</span>${d.alerts.length > limit ? `<a href="#/products/low" class="more">${t('seeAll')}</a>` : ''}</div>
    ${d.alerts.slice(0, limit).map(a => `<a class="al" href="#/p/${encodeURIComponent(a.code)}">${thumb(a.image, 'sm')}
      <span class="tx"><b class="mono">${esc(a.code)}</b><span class="nm">${esc(a.name)}</span></span>
      <span class="szs">${a.sizes.map(s => `<i class="${s.n ? 'low' : 'out'}"><b>${esc(s.s)}</b>${s.n ? t('left', s.n) : t('soldOut')}</i>`).join('')}</span></a>`).join('')}
  </div>`;
}
async function viewHome(main) {
  const [d, orders] = await Promise.all([api('/dashboard'), api('/orders')]);
  main.innerHTML = `<div class="top"><h1>${t('home')}</h1><a class="btn" href="#/new">${I.plus}<span>${t('newDesign')}</span></a></div>
    <div class="grid kpis">
      <div class="card kpi"><b>${baht(d.salesToday)}</b><span>${t('salesToday')}</span></div>
      <a class="card kpi ${d.toPack ? 'alert' : ''}" href="#/orders/new"><b>${d.toPack}</b><span>${t('toPack')}</span></a>
      <a class="card kpi ${d.toCheck ? 'alert' : ''}" href="#/orders/check"><b>${d.toCheck}</b><span>${t('toCheck')}</span></a>
      <a class="card kpi ${d.unread ? 'alert' : ''}" href="#/inbox"><b>${d.unread}</b><span>${t('unread')}</span></a>
    </div>
    <h2>${t('stockAlerts')}</h2>${alertCard(d)}
    <h2>${t('recentOrders')} <a href="#/orders" class="h2link">${t('seeAll')}</a></h2>
    <div class="rows">${orders.slice(0, 5).map(orderRow).join('') || `<div class="card muted">${t('noOrders')}</div>`}</div>
    <p class="muted foot-note">${d.pieces} ${t('pieces')} · ${d.designs} ${t('designs')} · ${t('value')} ${baht(d.value)} · ${t('onSite')} ${d.published}/${d.designs}</p>`;
}
const orderRow = o => `<a class="row orow" href="#/orders/all/${encodeURIComponent(o.no)}"><div><div class="code mono">${esc(o.no)}</div><div class="nm">${esc(o.customer.name)} · ${o.lines.reduce((a, l) => a + l.qty, 0)} ${t('pcs')}${(o.chats || []).map(c => ` <span class="chi">${I[c.startsWith('line') ? 'line' : 'facebook']}</span>`).join('')}</div></div><div class="tot"><b>${baht(o.total)}</b>${statusBadge(o)}</div></a>`;
const payBadge = o => { const k = { waiting: ['payWaiting', ''], 'to check': ['payCheck', 'check'], paid: ['payPaid', 'paid'], cod: ['payCod', ''], refunded: ['payRefunded', 'cancelled'] }[o.payment] || ['none', '']; return `<span class="badge ${k[1]}">${t(k[0])}</span>`; };
const statusBadge = o => `<span class="badge ${o.status}">${t('ord' + o.status[0].toUpperCase() + o.status.slice(1))}</span>`;

/* ---------------- products ---------------- */
let PF = { q: '', line: 'all', low: false };
async function viewProducts(main, arg) {
  if (arg === 'low') PF.low = true;
  const ps = CACHE.products = await api('/products');
  main.innerHTML = `<div class="top"><h1>${t('products')}</h1><a class="btn ghost sm hide-m" href="#/labels">${I.labels}<span>${t('labels')}</span></a><a class="btn" href="#/new">${I.plus}<span>${t('newDesign')}</span></a></div>
    <div style="display:flex;gap:10px;margin-bottom:12px"><label class="search">${I.search}<input type="search" placeholder="${t('search')}" value="${esc(PF.q)}" autocapitalize="characters"></label></div>
    <div class="chips" style="margin-bottom:14px"><button class="chip warnchip ${PF.low ? 'on' : ''}" data-low>${t('needsStock')}</button><button class="chip ${PF.line === 'all' ? 'on' : ''}" data-line="all">${t('all')}</button>${META.lines.map(l => `<button class="chip ${PF.line === l.id ? 'on' : ''}" data-line="${l.id}">${esc(l[LANG])}</button>`).join('')}</div>
    <div class="rows" id="plist"></div>`;
  const needs = p => Object.values(p.sizes || {}).some(n => n <= (p.lowAt || 2));
  const draw = () => {
    const q = PF.q.trim().toUpperCase();
    const list = ps.filter(p => (PF.line === 'all' || p.line === PF.line) && (!PF.low || needs(p)) && (!q || p.code.includes(q) || (p.name_th || '').toUpperCase().includes(q) || (p.name_en || '').toUpperCase().includes(q)));
    $('#plist').innerHTML = list.length ? list.map(p => `<a class="row" href="#/p/${encodeURIComponent(p.code)}">${thumb(p.images?.[0])}
      <div style="min-width:0"><div class="code mono"><span class="dot ${p.published ? 'on' : ''}"></span>${esc(p.code)}</div><div class="nm">${esc(pName(p))}${p.price ? ' · ' + baht(p.price) : ''}</div>
        <div class="sz">${Object.entries(p.sizes || {}).map(([s, n]) => `<i class="${n === 0 ? 'out' : n <= (p.lowAt || 2) ? 'low' : ''}">${esc(s)} ${n}</i>`).join('')}</div></div>
      <div class="tot"><b>${p.total}</b><span class="muted" style="font-size:12px">${t('pcs')}</span></div></a>`).join('')
      : ps.length ? `<div class="empty"><b>${t('none')}</b></div>` : `<div class="empty"><b>${t('noProducts')}</b>${t('noProductsSub')}<br><br><a class="btn" href="#/new">${I.plus}${t('newDesign')}</a></div>`;
  };
  draw();
  main.querySelector('input[type=search]').oninput = e => { PF.q = e.target.value; draw(); };
  main.querySelector('[data-low]').onclick = e => { PF.low = !PF.low; e.target.classList.toggle('on', PF.low); draw(); };
  main.querySelectorAll('[data-line]').forEach(b => b.onclick = () => { PF.line = b.dataset.line; main.querySelectorAll('[data-line]').forEach(x => x.classList.toggle('on', x === b)); draw(); });
}

/* ---------------- one product: create & edit ---------------- */
async function viewProduct(main, code, prefill) {
  const isNew = !code;
  const p = isNew ? { code: prefill || '', sizes: { S: 0, M: 0, L: 0 }, images: [], video: null, published: false, runway: false, lowAt: 2 } : await api('/products/' + encodeURIComponent(code));
  if (!isNew && p.code !== code) { history.replaceState(null, '', '#/p/' + encodeURIComponent(p.code)); }
  const owner = ME.role === 'owner';
  let sizes = Object.keys(p.sizes || {}); const pending = {};
  main.innerHTML = `<div class="top"><a class="btn soft sm icon" href="#/products" aria-label="${t('back')}">${I.back}</a><h1 class="mono">${isNew ? t('newDesign') : esc(p.code)}</h1>${isNew ? '' : `<a class="btn ghost sm" href="#/labels/${encodeURIComponent(p.code)}">${I.labels}<span class="hide-s">${t('printLabel')}</span></a>`}</div>
  ${p.renamedFrom ? `<div class="note">${t('renamedFrom', esc(p.renamedFrom))}</div>` : ''}
  <div class="pform">
    <div class="pcol">
      <section class="card psec"><h3>${t('secBasics')}</h3>
      ${isNew ? `<div class="f"><label>${t('code')}</label><input class="codeIn" id="fCode" value="${esc(p.code)}" placeholder="PO-765-11" autocapitalize="characters" autocomplete="off" spellcheck="false"><span class="hint" id="codeHint">${t('codeHint')}</span></div>`
        : `<div class="codeline"><span class="muted">${t('codeOk', p.model, p.design, p.color)}</span>${owner ? `<button class="btn soft sm" id="rename">${t('changeCode')}</button>` : ''}</div>`}
      <div class="f"><label>${t('line')}</label><div class="chips wrap" id="fLine">${META.lines.map(l => `<button type="button" class="chip ${p.line === l.id ? 'on' : ''}" data-v="${l.id}">${esc(l[LANG])}</button>`).join('')}</div></div>
      <div class="two"><div class="f"><label>${t('nameTh')}</label><input id="fNameTh" value="${esc(p.name_th)}"></div><div class="f"><label>${t('nameEn')}</label><input id="fNameEn" value="${esc(p.name_en)}"></div></div>
      <div class="two"><div class="f"><label>${t('price')}</label><div class="affix"><span>฿</span><input id="fPrice" type="number" inputmode="numeric" min="0" value="${p.price ?? ''}" ${owner ? '' : 'disabled'}></div></div>
        <div class="f"><label>${t('cost')}</label><div class="affix"><span>฿</span><input id="fCost" type="number" inputmode="numeric" min="0" value="${p.cost ?? ''}" ${owner ? '' : 'disabled'}></div></div></div>
      ${owner ? '' : `<p class="muted fnote">${t('onlyOwner')}</p>`}
      </section>
      <section class="card psec"><h3>${t('secStock')}<span class="hint" id="stockTotal"></span></h3>
      <div class="f"><label>${t('sizes')}</label><div class="chips wrap" id="fSizes">${META.sizes.map(s => `<button type="button" class="chip ${sizes.includes(s) ? 'on' : ''}" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>
      <div class="f last"><label>${t('stock')}</label><div class="stock" id="fStock"></div></div>
      <button class="btn orange block hide" id="saveStock" style="margin-top:12px">${t('saveStock')}</button>
      </section>
    </div>
    <div class="pcol">
      <section class="card psec"><h3>${t('secMedia')}</h3>
      <div class="f"><label>${t('photos')}</label><div id="fPhotos"></div></div>
      <div class="f last"><label>${t('video')}</label><div id="fVideo"></div></div>
      </section>
      <section class="card psec"><h3>${t('secDetails')}</h3>
      <div class="f"><label>${t('descTh')}</label><textarea id="fDescTh" rows="3">${esc(p.desc_th)}</textarea></div>
      <div class="f"><label>${t('descEn')}</label><textarea id="fDescEn" rows="3">${esc(p.desc_en)}</textarea></div>
      <div class="two"><div class="f last"><label>${t('fabric')}</label><input id="fFabric" value="${esc(p.fabric)}"></div><div class="f last"><label>${t('lowAt')}</label><input id="fLow" type="number" inputmode="numeric" min="0" max="99" value="${p.lowAt ?? 2}"></div></div>
      </section>
      <section class="card psec tight">
      <label class="switch"><span><b>${t('publish')}</b><small>${t('publishSub')}</small></span><input type="checkbox" class="tg" id="fPub" ${p.published ? 'checked' : ''} ${owner ? '' : 'disabled'}></label>
      <label class="switch"><span><b>${t('runway')}</b><small>${t('runwaySub')}</small></span><input type="checkbox" class="tg" id="fRun" ${p.runway ? 'checked' : ''}></label>
      </section>
    </div>
  </div>
  <div class="savebar">${!isNew && owner ? `<button class="btn bad" id="del">${t('delete')}</button>` : ''}<button class="btn" id="save">${t('save')}</button></div>
  ${isNew ? '' : `<h2>${t('history')}${owner ? ` <a class="h2link" href="#/log/${encodeURIComponent(p.code)}">${t('log')}</a>` : ''}</h2><div class="card" id="hist"><span class="muted">…</span></div>`}`;

  let line = p.line, images = [...(p.images || [])], video = p.video;
  if (isNew) {
    const ci = $('#fCode'), hint = $('#codeHint');
    const check = () => { const c = C.parseCode(ci.value); const long = ci.value.length > 4; hint.className = 'hint ' + (c ? 'good' : long ? 'badt' : ''); hint.textContent = c ? '✓ ' + t('codeOk', c.model, c.design, c.color) : long ? t('codeBad') : t('codeHint'); return c; };
    ci.oninput = () => { const pos = ci.selectionStart; ci.value = ci.value.toUpperCase(); ci.setSelectionRange(pos, pos); check(); };
    check(); if (!p.code) setTimeout(() => ci.focus(), 50);
  }
  $('#fLine').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; line = b.dataset.v; $$('#fLine .chip').forEach(x => x.classList.toggle('on', x === b)); };
  $('#fSizes').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const s = b.dataset.v; sizes = sizes.includes(s) ? sizes.filter(x => x !== s) : [...sizes, s]; sizes.sort((a, c) => META.sizes.indexOf(a) - META.sizes.indexOf(c)); b.classList.toggle('on'); drawStock(); };
  function drawStock() {
    const cur = p.sizes || {};
    $('#fStock').innerHTML = sizes.map(s => { const base = cur[s] || 0, d = pending[s] || 0, n = base + d; return `<div class="step ${d ? 'changed' : ''} ${n === 0 ? 'zero' : n <= (p.lowAt || 2) ? 'lowv' : ''}" data-s="${esc(s)}"><div class="s"><span>${esc(s)}</span>${d ? `<span class="chg ${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : ''}${d}</span>` : ''}</div><div class="ctl"><button type="button" data-d="-1" aria-label="−">−</button><b>${n}</b><button type="button" data-d="1" aria-label="+">+</button></div></div>`; }).join('');
    const tot = sizes.reduce((a, s) => a + (cur[s] || 0) + (pending[s] || 0), 0);
    $('#stockTotal').textContent = `${t('total')} ${tot} ${t('pcs')}`;
    $('#saveStock').classList.toggle('hide', isNew || !Object.values(pending).some(Boolean));
  }
  $('#fStock').onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; const s = b.closest('[data-s]').dataset.s; const base = (p.sizes || {})[s] || 0; const nd = (pending[s] || 0) + +b.dataset.d; if (base + nd < 0) return; pending[s] = nd; if (navigator.vibrate) navigator.vibrate(8); drawStock(); };
  drawStock();
  $('#saveStock').onclick = () => {
    const ch = Object.entries(pending).filter(([, d]) => d); if (!ch.length) return;
    let reason = ch.every(([, d]) => d > 0) ? 'received' : 'sold in store';
    const R = [['received', t('received')], ['sold in store', t('soldStore')], ['damaged', t('damaged')], ['returned', t('returned')], ['count', t('count')]];
    const sh = openSheet(`<h3>${t('saveStock')}</h3><div class="sz" style="gap:6px;margin-bottom:6px">${ch.map(([s, d]) => `<i class="${d > 0 ? '' : 'out'}">${esc(s)} ${d > 0 ? '+' : ''}${d}</i>`).join('')}</div>
      <label class="muted" style="font-size:13px">${t('why')}</label><div class="reasons">${R.map(([k, l]) => `<button type="button" data-r="${k}" class="${k === reason ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="f"><input id="mNote" placeholder="${t('note')}"></div><button class="btn block" id="mGo">${t('save')}</button>`);
    sh.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { reason = b.dataset.r; sh.querySelectorAll('[data-r]').forEach(x => x.classList.toggle('on', x === b)); });
    $('#mGo').onclick = async () => {
      try { let last; for (const [s, d] of ch) last = await api(`/products/${encodeURIComponent(p.code)}/stock`, { method: 'POST', body: { size: s, delta: d, reason, note: $('#mNote').value } }); p.sizes = last.sizes; for (const k in pending) delete pending[k]; closeSheet(); drawStock(); toast(t('saved')); loadHist(); badges(); }
      catch (e) { fail(e); }
    };
  };
  function drawMedia() {
    const photoIn = `<input type="file" accept="image/*" capture="environment" multiple hidden id="inPhoto">`, videoIn = `<input type="file" accept="video/*" hidden id="inVideo">`;
    $('#fPhotos').innerHTML = images.length
      ? `<div class="media">${images.map((u, i) => `<div class="m" style="background-image:url('${esc(u)}')"><button type="button" class="x" data-rm="${i}" aria-label="${t('remove')}">✕</button>${i === 0 ? `<span class="cover">${t('cover')}</span>` : `<button type="button" class="cover" data-cv="${i}" style="border:0">${t('cover')}?</button>`}</div>`).join('')}<label class="addt">${I.plus}<span>${t('addMore')}</span>${photoIn}</label></div>`
      : `<label class="drop"><span class="dic">${I.cam}</span><span class="dtx"><b>${t('addPhoto')}</b><small>${t('photoHint')}</small></span><span class="dgo">${t('choose')}</span>${photoIn}</label>`;
    $('#fVideo').innerHTML = (video
      ? `<div class="vrow"><div class="m"><video src="${esc(video)}" muted playsinline loop autoplay></video><button type="button" class="x" data-rmv aria-label="${t('remove')}">✕</button></div><label class="btn ghost sm">${I.video}${t('replaceVideo')}${videoIn}</label></div>`
      : `<label class="drop"><span class="dic">${I.video}</span><span class="dtx"><b>${t('addVideo')}</b><small>${t('videoHint')}</small></span><span class="dgo">${t('choose')}</span>${videoIn}</label>`)
      + `<div id="vProg" class="hide"><div class="prog"><i></i></div></div>`;
    $('#inPhoto').onchange = async e => {
      const code = isNew ? ($('#fCode').value || 'new') : p.code;
      for (const f of e.target.files) { try { const small = await shrink(f); const r = await upload('/upload?code=' + encodeURIComponent(code), small); images.push(r.url); drawMedia(); } catch (er) { fail(er); } }
    };
    $('#inVideo').onchange = async e => {
      const f = e.target.files[0]; if (!f) return; const pr = $('#vProg'); pr.classList.remove('hide');
      try { const r = await upload('/upload?code=' + encodeURIComponent(isNew ? ($('#fCode').value || 'new') : p.code), f, x => pr.querySelector('i').style.width = Math.round(x * 100) + '%'); video = r.url; drawMedia(); }
      catch (er) { fail(er); pr.classList.add('hide'); }
    };
  }
  $('#fPhotos').onclick = e => { const rm = e.target.closest('[data-rm]'), cv = e.target.closest('[data-cv]'); if (rm) { images.splice(+rm.dataset.rm, 1); drawMedia(); } if (cv) { const [x] = images.splice(+cv.dataset.cv, 1); images.unshift(x); drawMedia(); } };
  $('#fVideo').onclick = e => { if (e.target.closest('[data-rmv]')) { video = null; drawMedia(); } };
  drawMedia();
  $('#save').onclick = async () => {
    const body = { line, name_th: $('#fNameTh').value, name_en: $('#fNameEn').value, desc_th: $('#fDescTh').value, desc_en: $('#fDescEn').value, fabric: $('#fFabric').value, lowAt: $('#fLow').value, runway: $('#fRun').checked, images, video, sizeList: sizes };
    if (owner) Object.assign(body, { price: $('#fPrice').value, cost: $('#fCost').value, published: $('#fPub').checked });
    try {
      if (isNew) { body.code = $('#fCode').value; body.stock = Object.fromEntries(sizes.map(s => [s, pending[s] || 0])); const r = await api('/products', { method: 'POST', body }); toast(t('saved')); go('#/p/' + encodeURIComponent(r.code)); }
      else { Object.assign(p, await api('/products/' + encodeURIComponent(p.code), { method: 'PUT', body })); toast(t('saved')); drawStock(); }
    } catch (e) { fail(e); }
  };
  if ($('#rename')) $('#rename').onclick = () => {
    const sh = openSheet(`<h3>${t('changeCode')}</h3><p class="muted" style="margin-bottom:12px">${esc(p.code)} →</p>
      <div class="f"><input class="codeIn" id="nCode" value="${esc(p.code)}" autocapitalize="characters" autocomplete="off" spellcheck="false"><span class="hint" id="nHint"></span></div>
      <p class="note">${t('renameNote')}</p><button class="btn block" id="nGo" disabled>${t('save')}</button>`);
    const inp = sh.querySelector('#nCode'), hint = sh.querySelector('#nHint'), b = sh.querySelector('#nGo');
    const chk = () => { inp.value = inp.value.toUpperCase(); const c = C.parseCode(inp.value); hint.className = 'hint ' + (c ? 'good' : 'badt'); hint.textContent = c ? '✓ ' + t('codeOk', c.model, c.design, c.color) : t('codeBad'); b.disabled = !c || c.code === p.code; };
    inp.oninput = chk; chk(); setTimeout(() => { inp.focus(); inp.select(); }, 300);
    b.onclick = async () => { try { const r = await api(`/products/${encodeURIComponent(p.code)}/rename`, { method: 'POST', body: { code: inp.value } }); closeSheet(); toast(t('saved')); go('#/labels/' + encodeURIComponent(r.code)); } catch (e) { fail(e); } };
  };
  if ($('#del')) $('#del').onclick = async () => { if (!confirm(t('deleteQ'))) return; try { await api('/products/' + encodeURIComponent(p.code), { method: 'DELETE' }); go('#/products'); } catch (e) { fail(e); } };
  async function loadHist() {
    if (isNew) return; const ms = await api('/moves?code=' + encodeURIComponent(p.code));
    $('#hist').innerHTML = ms.length ? `<div class="hist">${ms.slice(0, 40).map(m => `<div><b class="${m.delta > 0 ? 'up' : 'down'}">${m.delta > 0 ? '+' : ''}${m.delta}</b><span>${esc(m.size)} · ${esc(reasonName(m.reason))}${m.ref ? ` · <span class="mono">${esc(m.ref)}</span>` : ''}${m.note ? ` · <span class="muted">${esc(m.note)}</span>` : ''}<small>${esc(m.byName || m.by || '')}</small></span><span class="muted">${when(m.at)}</span></div>`).join('')}</div>` : `<span class="muted">${t('none')}</span>`;
  }
  loadHist();
}
const reasonName = r => ({ received: t('received'), 'sold in store': t('soldStore'), damaged: t('damaged'), returned: t('returned'), count: t('count'), 'web order': LANG === 'th' ? 'สั่งทางเว็บ' : 'Web order', 'returned to stock': LANG === 'th' ? 'คืนสต็อก' : 'Back to stock', released: LANG === 'th' ? 'ปล่อยคืน' : 'Released' }[r] || r);

/* ---------------- scanning ---------------- */
// Reads Mitra QR labels live from the camera on any phone:
//  - BarcodeDetector where the browser has it (Android Chrome, recent iPhones)
//  - otherwise jsQR on the video frames (works in iPhone Safari and every Android browser)
// Only Mitra labels are accepted: a link to /s/<code> on our own address, or a bare design code.
let camStream = null, camLoop = 0;
function stopCam() { cancelAnimationFrame(camLoop); camLoop = 0; if (camStream) { camStream.getTracks().forEach(tr => tr.stop()); camStream = null; } }
let jsqrP = null;
function loadJsQR() {
  if (window.jsQR) return Promise.resolve(window.jsQR);
  return jsqrP || (jsqrP = new Promise(res => {
    const add = (src, next) => { const s = document.createElement('script'); s.src = src; s.onload = () => res(window.jsQR || null); s.onerror = next; document.head.appendChild(s); };
    add('/vendor/jsQR.js', () => add('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js', () => res(null)));
  }));
}
function mitraCode(raw) {
  const s = String(raw || '').trim();
  const u = s.match(/^https?:\/\/([^/]+)(\/s\/[^?#]+)/i);
  if (u) { const host = u[1].toLowerCase(); if (!(host === location.host || host.endsWith('mitra.clothing'))) return null; return C.readScan(u[2]); }
  if (/^[A-Za-z]{2,3}[-–_. ]?\d{1,5}[-–_. ]?\d{1,3}(\s*[/|]\s*[\w ]{1,12})?$/.test(s)) return C.readScan(s);
  return null;
}
let audioCtx = null;
function beep(ok = true) {
  if (PREFS.sound) try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.frequency.value = ok ? 1320 : 300; g.gain.setValueAtTime(0.18, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + (ok ? 0.12 : 0.25)); o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + 0.3); } catch (e) {}
  if (PREFS.vibrate && navigator.vibrate) navigator.vibrate(ok ? 40 : [60, 60, 60]);
}
async function startCam(video, onRaw, onReady) {
  camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
  video.srcObject = camStream; video.setAttribute('playsinline', ''); await video.play();
  let det = null;
  if ('BarcodeDetector' in window) { try { const f = await BarcodeDetector.getSupportedFormats(); if (f.includes('qr_code')) det = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) {} }
  const jsQR = det ? null : await loadJsQR();
  const track = camStream.getVideoTracks()[0], caps = track.getCapabilities ? track.getCapabilities() : {};
  onReady && onReady({ torch: !!caps.torch, setTorch: on => track.applyConstraints({ advanced: [{ torch: on }] }).catch(() => {}), engine: det ? 'native' : jsQR ? 'jsqr' : null });
  if (caps.focusMode && caps.focusMode.includes('continuous')) track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
  const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
  let busy = false, last = 0;
  const tick = async ts => {
    if (!camStream) return;
    camLoop = requestAnimationFrame(tick);
    if (busy || ts - last < 110 || video.readyState < 2) return; last = ts; busy = true;
    try {
      let raw = null;
      if (det) { const r = await det.detect(video); raw = r[0] && r[0].rawValue; }
      else if (jsQR) { // read the centre square, where the frame is drawn, at a size phones decode fast
        const vw = video.videoWidth, vh = video.videoHeight, side = Math.min(vw, vh) * 0.8, sz = 520;
        cv.width = cv.height = sz; g.drawImage(video, (vw - side) / 2, (vh - side) / 2, side, side, 0, 0, sz, sz);
        const im = g.getImageData(0, 0, sz, sz), r = jsQR(im.data, sz, sz, { inversionAttempts: 'attemptBoth' }); raw = r && r.data;
      }
      if (raw) onRaw(raw);
    } catch (e) {}
    busy = false;
  };
  camLoop = requestAnimationFrame(tick);
}
async function decodeImage(file) { // QR in a still photo (fallback when the live camera is blocked)
  const img = await createImageBitmap(file).catch(() => null); if (!img) return null;
  if ('BarcodeDetector' in window) { try { const r = await new BarcodeDetector({ formats: ['qr_code'] }).detect(img); if (r[0]) return r[0].rawValue; } catch (e) {} }
  const jsQR = await loadJsQR(); if (!jsQR) return null;
  const s = Math.min(1, 1400 / Math.max(img.width, img.height)), cv = document.createElement('canvas'); cv.width = img.width * s; cv.height = img.height * s;
  const g = cv.getContext('2d'); g.drawImage(img, 0, 0, cv.width, cv.height); const d = g.getImageData(0, 0, cv.width, cv.height);
  const r = jsQR(d.data, cv.width, cv.height); return r && r.data;
}

async function viewScan(main, packNo) {
  let order = packNo ? (await api('/orders')).find(o => o.no === packNo) : null;
  main.innerHTML = `<div class="top">${order ? `<a class="btn soft sm icon" href="#/orders/all/${encodeURIComponent(order.no)}">${I.back}</a>` : ''}<h1>${order ? t('packing', `<span class="mono">${esc(order.no)}</span>`) : t('scanTitle')}</h1></div>
    <p class="muted scansub">${order ? esc(order.customer.name) : t('scanSub')}</p>
    <div class="scanwrap">
      <div class="cam" id="cam"><video playsinline muted></video><div class="frame"><i></i><i></i><i></i><i></i><span class="laser"></span></div><div class="msg">${t('pointCam')}</div><button class="torch hide" id="torch" aria-label="${t('torch')}">${I.torch}</button><div class="hit" id="hit"></div></div>
      ${order ? `<div class="card packlist" id="packlist"></div>` : ''}
      <label class="btn ghost block">${I.cam}${t('takePhoto')}<input type="file" accept="image/*" capture="environment" hidden id="snap"></label>
      <form id="typed" class="typed"><input class="codeIn" placeholder="${t('typeCode')}" autocapitalize="characters" autocomplete="off" spellcheck="false"><button class="btn">${t('go')}</button></form>
      <div class="found" id="found"></div>
      ${order ? '' : `<p class="muted tip">${t('camTip')}</p>`}
    </div>`;
  const video = main.querySelector('video'), msg = main.querySelector('.cam .msg'), hit = $('#hit');
  const drawPack = () => {
    if (!order) return; const left = order.lines.reduce((a, l) => a + l.qty - (l.packed || 0), 0);
    $('#packlist').innerHTML = `<div class="pk-hd"><b>${left ? t('packLeft', left) : t('packDone')}</b></div>` + order.lines.map(l => `<div class="pk ${l.packed >= l.qty ? 'done' : ''}">${thumb(l.image, 'xs')}<span><b class="mono">${esc(l.code)}</b> · ${esc(l.size)}</span><span class="cnt">${l.packed || 0}/${l.qty}</span></div>`).join('');
  };
  drawPack();
  let lastRaw = '', lastAt = 0, handling = false;
  const flash = (ok, text) => { hit.className = 'hit on ' + (ok ? 'ok' : 'bad'); hit.textContent = text; setTimeout(() => hit.classList.remove('on'), 1100); };
  async function handle(raw, typed) {
    if (handling) return; const nowT = Date.now();
    if (!typed && raw === lastRaw && nowT - lastAt < 2500) return; lastRaw = raw; lastAt = nowT;
    const s = typed ? C.readScan(raw) : mitraCode(raw);
    if (!s) { beep(false); flash(false, t('notMitra')); return; }
    handling = true;
    try {
      if (order) {
        try {
          const r = await api(`/orders/${encodeURIComponent(order.no)}/pack`, { method: 'POST', body: { code: s.code, size: s.size } });
          order = r.order; beep(true); flash(true, `${s.code}${s.size ? ' · ' + s.size : ''} ✓`); drawPack();
          if (r.packed) { stopCam(); badges(); $('#found').innerHTML = `<div class="card donecard"><b>${t('packDone')}</b>${(r.sent || []).some(x => x.ok) ? `<span>${t('packedTold')}</span>` : ''}<a class="btn" href="#/orders/all/${encodeURIComponent(order.no)}">${t('orders')}</a></div>`; }
        } catch (e) { beep(false); flash(false, e.message); }
      } else {
        beep(true); flash(true, s.code + (s.size ? ' · ' + s.size : ''));
        stopCam(); setTimeout(() => go(`#/item/${encodeURIComponent(s.code)}${s.size ? '/' + encodeURIComponent(s.size) : ''}`), 250);
      }
    } finally { setTimeout(() => { handling = false; }, order ? 600 : 0); }
  }
  $('#typed').onsubmit = e => { e.preventDefault(); const v = e.target.querySelector('input').value; if (!C.readScan(v)) return toast(t('codeBad'), true); handle(v, true); e.target.reset(); };
  $('#snap').onchange = async e => {
    const f = e.target.files[0]; if (!f) return; $('#found').innerHTML = `<div class="card muted">${t('reading')}</div>`;
    const raw = await decodeImage(f);
    if (raw) { $('#found').innerHTML = ''; return handle(raw); }
    try { // no QR: read the printed or handwritten code with Cloud Vision
      const small = await shrink(f, 1600);
      const r = await fetch('/api/scan', { method: 'POST', headers: { 'X-Mitra': '1', 'Content-Type': small.type }, body: small }).then(async x => { const d = await x.json(); if (!x.ok) throw new Error(d.error); return d; });
      if (!r.found.length) { $('#found').innerHTML = `<div class="card muted">${t('notFound')}</div>`; return; }
      if (r.found.length === 1) return handle(r.found[0].code, true);
      $('#found').innerHTML = r.found.map(x => `<button class="card pick" data-c="${esc(x.code)}"><b class="mono">${esc(x.code)}</b><span class="muted">${esc(x.name || '')}</span></button>`).join('');
      $$('#found [data-c]').forEach(b => b.onclick = () => handle(b.dataset.c, true));
    } catch (er) { $('#found').innerHTML = `<div class="card muted">${esc(er.message)}</div>`; }
  };
  try {
    await startCam(video, raw => handle(raw), info => {
      if (info.torch) { const b = $('#torch'); let on = false; b.classList.remove('hide'); b.onclick = () => { on = !on; b.classList.toggle('on', on); info.setTorch(on); }; }
      if (!info.engine) msg.textContent = t('takePhoto');
    });
  } catch (e) { $('#cam').classList.add('off'); msg.textContent = t('camOff'); }
}

/* ---------------- an item, after scanning ---------------- */
async function viewItem(main, code, size) {
  const r = await api('/lookup?q=' + encodeURIComponent(code + (size ? '/' + size : '')));
  if (!r.product) {
    main.innerHTML = `<div class="top"><a class="btn soft sm icon" href="#/scan">${I.back}</a><h1 class="mono">${esc(r.code)}</h1></div><div class="empty"><b>${t('notInList')}</b><br><a class="btn orange" href="#/new/${encodeURIComponent(r.code)}">${I.plus}${t('makeNew')}</a></div>`;
    return;
  }
  const p = r.product; let sel = size && size in p.sizes ? size : Object.keys(p.sizes).length === 1 ? Object.keys(p.sizes)[0] : null;
  const draw = () => {
    main.innerHTML = `<div class="top"><a class="btn soft sm icon" href="#/scan" aria-label="${t('scanNext')}">${I.back}</a><h1>${t('item')}</h1><a class="btn" href="#/scan">${I.scan}<span>${t('scanNext')}</span></a></div>
    ${r.renamedFrom ? `<div class="note">${t('renamedFrom', esc(r.renamedFrom))}</div>` : ''}
    <div class="card itemcard">${thumb(p.images?.[0], 'lg')}<div class="tx"><b class="mono">${esc(p.code)}</b><span>${esc(pName(p))}</span><span class="muted">${p.price ? baht(p.price) : ''}${p.price ? ' · ' : ''}${p.total} ${t('pcs')} ${t('inStock')}</span><a href="#/p/${encodeURIComponent(p.code)}" class="h2link">${t('openProduct')} →</a></div></div>
    <h2>${sel ? '' : t('chooseSize')}</h2>
    <div class="sizepick">${Object.entries(p.sizes).map(([s, n]) => `<button class="sp ${s === sel ? 'on' : ''} ${n === 0 ? 'out' : n <= (p.lowAt || 2) ? 'low' : ''}" data-s="${esc(s)}"><span>${esc(s)}</span><b>${n}</b></button>`).join('')}</div>
    ${sel ? `<div class="quick">
      <button class="btn ok" data-q="1" data-r="received">${t('plus1')}</button>
      <button class="btn" data-q="-1" data-r="sold in store" ${p.sizes[sel] ? '' : 'disabled'}>${t('sold1')}</button>
      <button class="btn soft" data-q="-1" data-r="damaged" ${p.sizes[sel] ? '' : 'disabled'}>${t('dmg1')}</button>
      <button class="btn soft" data-count>${t('setCount')}</button></div>` : ''}
    <h2>${t('waitingOrders')}</h2>
    <div class="rows">${r.waiting.length ? r.waiting.map(w => `<div class="card waitrow"><div><b class="mono">${esc(w.no)}</b><span class="muted"> · ${esc(w.customer)}</span><div class="muted" style="font-size:13px">${esc(w.size)} · ${w.packed}/${w.qty}</div></div><button class="btn sm" data-pack="${esc(w.no)}" data-size="${esc(w.size)}">${I.box}${t('packThis')}</button></div>`).join('') : `<div class="card muted">${t('noWaiting')}</div>`}</div>`;
    main.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { sel = b.dataset.s; history.replaceState(null, '', `#/item/${encodeURIComponent(p.code)}/${encodeURIComponent(sel)}`); draw(); });
    main.querySelectorAll('[data-q]').forEach(b => b.onclick = async () => { try { const np = await api(`/products/${encodeURIComponent(p.code)}/stock`, { method: 'POST', body: { size: sel, delta: +b.dataset.q, reason: b.dataset.r } }); Object.assign(p, np); beep(true); toast(`${p.code} · ${sel}: ${np.sizes[sel]}`); draw(); badges(); } catch (e) { fail(e); } });
    const cb = main.querySelector('[data-count]'); if (cb) cb.onclick = () => {
      const sh = openSheet(`<h3>${t('countQ')}</h3><p class="muted mono" style="margin-bottom:10px">${esc(p.code)} · ${esc(sel)}</p><div class="f"><input id="cnt" type="number" inputmode="numeric" min="0" value="${p.sizes[sel]}" class="codeIn"></div><button class="btn block" id="cGo">${t('save')}</button>`);
      setTimeout(() => sh.querySelector('#cnt').select(), 300);
      sh.querySelector('#cGo').onclick = async () => { const n = Math.max(0, parseInt(sh.querySelector('#cnt').value, 10) || 0), d = n - p.sizes[sel]; if (!d) return closeSheet(); try { Object.assign(p, await api(`/products/${encodeURIComponent(p.code)}/stock`, { method: 'POST', body: { size: sel, delta: d, reason: 'count' } })); closeSheet(); toast(t('saved')); draw(); } catch (e) { fail(e); } };
    };
    main.querySelectorAll('[data-pack]').forEach(b => b.onclick = async () => { try { const x = await api(`/orders/${encodeURIComponent(b.dataset.pack)}/pack`, { method: 'POST', body: { code: p.code, size: b.dataset.size } }); beep(true); toast(x.packed ? t('packDone') : t('packLeft', x.left)); const nr = await api('/lookup?q=' + encodeURIComponent(p.code)); r.waiting = nr.waiting; draw(); badges(); } catch (e) { fail(e); } });
  };
  draw();
}

/* ---------------- orders ---------------- */
async function viewOrders(main, filter, openNo) {
  const parts = location.hash.split('/'); openNo = openNo || (parts[3] ? decodeURIComponent(parts[3]) : null);
  let f = filter || 'open';
  const os = await api('/orders');
  const tabs = [['open', t('ordNew') + ' / ' + t('ordPacked')], ['check', t('payCheck')], ['shipped', t('ordShipped')], ['all', t('all')]];
  main.innerHTML = `<div class="top"><h1>${t('orders')}</h1></div><div class="chips" style="margin-bottom:14px">${tabs.map(([k, l]) => `<button class="chip ${k === f || (f === 'new' && k === 'open') ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}</div><div class="rows" id="olist"></div>`;
  const card = o => `<div class="card order" data-no="${esc(o.no)}" id="o-${esc(o.no)}">
      <div class="hd"><b class="mono">${esc(o.no)}</b>${statusBadge(o)}${payBadge(o)}${(o.chats || []).map(c => `<a class="chi" href="#/inbox/${encodeURIComponent(c)}" title="${chName(c.startsWith('line') ? 'line' : 'facebook')}">${I[c.startsWith('line') ? 'line' : 'facebook']}</a>`).join('')}<span class="muted when">${when(o.at)}</span></div>
      <div class="cust"><b>${esc(o.customer.name)}</b> · <a href="tel:${esc(o.customer.phone)}">${esc(o.customer.phone)}</a>${o.customer.email ? ' · ' + esc(o.customer.email) : ''}<div class="muted">${esc(o.customer.address)}</div></div>
      <div class="its">${o.lines.map(l => `<div class="${(l.packed || 0) >= l.qty && o.status === 'new' ? 'pdone' : ''}">${thumb(l.image, 'xs')}<span><span class="mono">${esc(l.code)}</span> · ${esc(l.size)} × ${l.qty}${o.status === 'new' && l.packed ? ` <small class="ok">✓ ${l.packed}</small>` : ''}</span><span>${baht(l.price * l.qty)}</span></div>`).join('')}<div class="sum"><span>${t('total')} · ${esc(o.method)}${o.delivery === 'express' ? ' · express' : ''}</span><span>${baht(o.total)}</span></div></div>
      ${o.tracking ? `<div class="muted" style="font-size:13px">${t('tracking')}: <span class="mono">${esc(o.tracking)}</span></div>` : ''}
      <div class="acts">
        ${o.payment === 'to check' || o.payment === 'waiting' ? `<button class="btn ok sm" data-act="paid">${t('markPaid')}</button>` : ''}
        ${o.status === 'new' ? `<a class="btn sm" href="#/scan/pack/${encodeURIComponent(o.no)}">${I.scan}${t('packScan')}</a><button class="btn soft sm" data-act="packed">${t('markPacked')}</button>` : ''}
        ${o.status === 'packed' ? `<button class="btn sm" data-act="shipped">${t('markShipped')}</button>` : ''}
        ${o.status === 'shipped' ? `<button class="btn sm" data-act="delivered">${t('markDelivered')}</button>` : ''}
        <button class="btn ghost sm" data-act="msg">${I.send}${t('sendUpdate')}</button>
        ${o.status !== 'cancelled' && o.status !== 'delivered' ? `<button class="btn bad sm" data-act="cancelled">${t('cancelOrder')}</button>` : ''}
      </div>
      <details class="ohist" ${o.no === openNo ? 'open' : ''}><summary>${t('orderLog')}</summary>${o.history.slice().reverse().map(h => `<div><span class="muted">${when(h.at)}</span> ${esc(h.what)}${h.by ? ` <small class="muted">· ${esc(h.by)}</small>` : ''}</div>`).join('')}</details></div>`;
  const draw = () => {
    const list = os.filter(o => o.no === openNo || f === 'all' || (f === 'open' && (o.status === 'new' || o.status === 'packed')) || (f === 'new' && o.status === 'new') || (f === 'check' && o.payment === 'to check') || (f === 'shipped' && o.status === 'shipped'));
    $('#olist').innerHTML = list.length ? list.map(card).join('') : `<div class="empty"><b>${t('noOrders')}</b></div>`;
  };
  draw();
  if (openNo) { const el = document.getElementById('o-' + openNo); if (el) { el.classList.add('flash'); setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50); } }
  main.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { f = b.dataset.f; openNo = null; main.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x === b)); draw(); });
  const replace = o => { os[os.findIndex(x => x.no === o.no)] = o; draw(); };
  const reportSent = sent => { if (!sent || !sent.length) return toast(t('saved')); const ok = sent.filter(x => x.ok); ok.length ? toast(t('saved') + ' · ' + t('sentOn', [...new Set(ok.map(x => chName(x.channel)))].join(', '))) : toast(t('notSent') + ': ' + sent[0].error, true); };
  $('#olist').onclick = async e => {
    const b = e.target.closest('[data-act]'); if (!b) return; const no = b.closest('[data-no]').dataset.no, act = b.dataset.act, o = os.find(x => x.no === no);
    if (act === 'msg') return sendUpdateSheet(o, replace);
    let body = act === 'paid' ? { payment: 'paid' } : { status: act };
    if (act === 'cancelled' && !confirm(t('cancelQ'))) return;
    if (act === 'shipped') { const tr = prompt(t('tracking'), o.tracking || ''); if (tr === null) return; body.tracking = tr; }
    try { const r = await api('/orders/' + encodeURIComponent(no), { method: 'PUT', body }); replace(r); reportSent(r.sent); badges(); } catch (er) { fail(er); }
  };
}
function sendUpdateSheet(o, done) {
  if (!(o.chats || []).length) return toast(t('notLinked'), true);
  const kinds = [['paid', t('tPaid')], ['packed', t('tPacked')], ['shipped', t('tShipped')], ['delivered', t('tDelivered')]];
  let kind = { new: 'paid', packed: 'packed', shipped: 'shipped', delivered: 'delivered' }[o.status] || 'paid';
  const sh = openSheet(`<h3>${t('sendUpdate')}</h3><p class="muted" style="margin-bottom:10px"><span class="mono">${esc(o.no)}</span> · ${esc(o.customer.name)} ${(o.chats || []).map(c => `<span class="chi">${I[c.startsWith('line') ? 'line' : 'facebook']}</span>`).join('')}</p>
    <div class="reasons">${kinds.map(([k, l]) => `<button type="button" data-k="${k}" class="${k === kind ? 'on' : ''}">${l}</button>`).join('')}<button type="button" data-k="custom">${t('custom')}</button></div>
    <div class="f"><textarea id="uTxt" rows="4"></textarea></div><button class="btn block" id="uGo">${I.send}${t('send')}</button>`);
  const fill = () => { sh.querySelector('#uTxt').value = kind === 'custom' ? '' : C.TEMPLATES[kind]({ ...o }); };
  sh.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; sh.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x === b)); fill(); if (kind === 'custom') sh.querySelector('#uTxt').focus(); });
  fill();
  sh.querySelector('#uGo').onclick = async () => {
    const text = sh.querySelector('#uTxt').value.trim(); if (!text) return;
    try { const r = await api(`/orders/${encodeURIComponent(o.no)}/send`, { method: 'POST', body: { kind, text } }); closeSheet(); const ok = r.sent.filter(x => x.ok); ok.length ? toast(t('sentOn', ok.map(x => chName(x.channel)).join(', '))) : toast(t('notSent') + ': ' + (r.sent[0] || {}).error, true); done && done(r.order); } catch (e) { fail(e); }
  };
}

/* ---------------- chats: LINE OA and Facebook Messenger ---------------- */
async function viewInbox(main, chatId) {
  const chats = await api('/chats'), conn = META.channels || {};
  main.innerHTML = `<div class="inbox ${chatId ? 'has' : ''}"><section class="clist"><div class="top"><h1>${t('chats')}</h1></div>
      ${!conn.line || !conn.facebook ? `<div class="conn">${['line', 'facebook'].map(c => `<span class="${conn[c] ? 'on' : ''}">${I[c]}${conn[c] ? t('connected') : t('notConn')}</span>`).join('')}${ME.role === 'owner' && (!conn.line || !conn.facebook) ? `<small>${t('connectHow')}</small>` : ''}</div>` : ''}
      <div class="cseg" id="cseg">${[['all', LANG === 'th' ? 'ทั้งหมด' : 'All'], ['unread', LANG === 'th' ? 'ยังไม่อ่าน' : 'Unread'], ['line', 'LINE'], ['facebook', 'Messenger']].map(([k, l], i) => `<button data-cf="${k}" class="${i ? '' : 'on'}">${l}</button>`).join('')}</div>
      <div class="cbox" id="clist">${chats.length ? chats.map(c => `<a class="crow ${c.id === chatId ? 'on' : ''} ${c.unread ? 'unread' : ''}" data-ch="${c.channel}" href="#/inbox/${encodeURIComponent(c.id)}"><span class="cav">${c.avatar ? `<img src="${esc(c.avatar)}" alt="">` : esc((c.name || '?')[0])}<i>${I[c.channel]}</i></span><span class="tx"><span class="l1"><b>${esc(c.name)}</b><small>${c.lastAt ? clock(c.lastAt) : ''}</small></span><span class="l2"><span class="pv">${c.lastDir === 'out' ? (LANG === 'th' ? 'คุณ: ' : 'You: ') : ''}${esc(c.lastText || '')}</span>${(c.orders || []).length ? `<span class="otag">#${esc(c.orders[c.orders.length - 1].slice(-4))}</span>` : ''}${c.unread ? `<em>${c.unread}</em>` : ''}</span></span></a>`).join('') : `<div class="empty"><b>${t('noChats')}</b>${t('noChatsSub')}</div>`}</div></section>
    <section class="thread" id="thread">${chatId ? '' : `<div class="empty hide-m">${I.inbox}<br>${t('noChatsSub')}</div>`}</section></div>`;
  $('#cseg').onclick = e => { const b = e.target.closest('[data-cf]'); if (!b) return; const f = b.dataset.cf; $$('#cseg button').forEach(x => x.classList.toggle('on', x === b));
    $$('#clist .crow').forEach(r => { r.style.display = f === 'all' || (f === 'unread' ? r.classList.contains('unread') : r.dataset.ch === f) ? '' : 'none'; }); };
  if (!chatId) return;
  const th = $('#thread');
  let data = await api('/chats/' + encodeURIComponent(chatId)); badges();
  const kinds = [['paid', t('tPaid')], ['packed', t('tPacked')], ['shipped', t('tShipped')], ['delivered', t('tDelivered')]];
  const drawMsgs = () => {
    const box = th.querySelector('.msgs'), atEnd = !box || box.scrollHeight - box.scrollTop - box.clientHeight < 60;
    th.querySelector('.msgs').innerHTML = data.messages.map(m => `<div class="msg ${m.dir}"><div class="bub">${esc(m.text).replace(/\n/g, '<br>')}</div><small>${clock(m.at)}${m.dir === 'out' ? ` · ${esc(m.byName || '')}${m.status === 'not sent' ? ` · <b class="bad">${t('notSent')}${m.error ? ': ' + esc(m.error) : ''}</b>` : ' ✓'}` : ''}</small></div>`).join('');
    if (atEnd) { const b = th.querySelector('.msgs'); b.scrollTop = b.scrollHeight; }
  };
  const drawOrders = () => {
    th.querySelector('.tord').innerHTML = data.orders.length ? data.orders.map(o => `<div class="tocard"><a href="#/orders/all/${encodeURIComponent(o.no)}" class="mono">${esc(o.no)}</a>${statusBadge(o)}${payBadge(o)}<span class="muted">${baht(o.total)}</span>
        <span class="tacts">${o.payment === 'to check' || o.payment === 'waiting' ? `<button class="btn ok sm" data-oact="paid" data-no="${esc(o.no)}">${t('markPaid')}</button>` : ''}${o.status === 'new' ? `<a class="btn sm" href="#/scan/pack/${encodeURIComponent(o.no)}">${I.scan}${t('packScan')}</a>` : ''}${o.status === 'packed' ? `<button class="btn sm" data-oact="shipped" data-no="${esc(o.no)}">${t('markShipped')}</button>` : ''}${o.status === 'shipped' ? `<button class="btn sm" data-oact="delivered" data-no="${esc(o.no)}">${t('markDelivered')}</button>` : ''}</span></div>`).join('')
      : `<form class="linkf"><input placeholder="MT261126-XXXX" class="mono" autocapitalize="characters"><button class="btn soft sm">${t('linkOrder')}</button></form>`;
  };
  th.innerHTML = `<div class="thd"><a class="btn soft sm icon show-m" href="#/inbox">${I.back}</a><span class="cav">${data.chat.avatar ? `<img src="${esc(data.chat.avatar)}" alt="">` : esc((data.chat.name || '?')[0])}<i>${I[data.chat.channel]}</i></span><span><b>${esc(data.chat.name)}</b><small class="muted">${chName(data.chat.channel)}</small></span></div>
    <div class="tord"></div><div class="msgs"></div>
    <div class="qr">${data.orders.length ? kinds.map(([k, l]) => `<button data-tpl="${k}">${l}</button>`).join('') : ''}</div>
    <form class="compose"><textarea rows="1" placeholder="${t('typeMsg')}"></textarea><button class="btn icon" aria-label="${t('send')}">${I.send}</button></form>`;
  drawOrders(); drawMsgs();
  const ta = th.querySelector('textarea');
  ta.oninput = () => { ta.style.height = 'auto'; ta.style.height = Math.min(140, ta.scrollHeight) + 'px'; };
  ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); th.querySelector('.compose').requestSubmit(); } };
  th.querySelector('.compose').onsubmit = async e => {
    e.preventDefault(); const text = ta.value.trim(); if (!text) return; ta.value = ''; ta.oninput();
    try { const r = await api(`/chats/${encodeURIComponent(chatId)}/send`, { method: 'POST', body: { text } }); data.messages.push(r.message); drawMsgs(); if (!r.ok) toast(t('notSent') + ': ' + r.error, true); } catch (er) { fail(er); ta.value = text; }
  };
  th.querySelector('.qr').onclick = e => { const b = e.target.closest('[data-tpl]'); if (!b) return; const o = data.orders[data.orders.length - 1]; ta.value = C.TEMPLATES[b.dataset.tpl](o); ta.oninput(); ta.focus(); };
  th.querySelector('.tord').onclick = async e => {
    const b = e.target.closest('[data-oact]'); if (!b) return; const act = b.dataset.oact, body = act === 'paid' ? { payment: 'paid' } : { status: act };
    if (act === 'shipped') { const tr = prompt(t('tracking')); if (tr === null) return; body.tracking = tr; }
    try { await api('/orders/' + encodeURIComponent(b.dataset.no), { method: 'PUT', body }); data = await api('/chats/' + encodeURIComponent(chatId)); drawOrders(); drawMsgs(); toast(t('saved')); badges(); } catch (er) { fail(er); }
  };
  th.querySelector('.tord').onsubmit = async e => {
    e.preventDefault(); const no = e.target.querySelector('input').value.trim().toUpperCase(); if (!no) return;
    try { await api(`/chats/${encodeURIComponent(chatId)}/link`, { method: 'POST', body: { no } }); viewInbox(main, chatId); } catch (er) { fail(er); }
  };
  viewTimer = setInterval(async () => { // new messages while the thread is open
    if (!document.body.contains(th)) return clearInterval(viewTimer);
    try { const d = await api('/chats/' + encodeURIComponent(chatId)); if (d.messages.length !== data.messages.length || JSON.stringify(d.orders.map(o => o.status + o.payment)) !== JSON.stringify(data.orders.map(o => o.status + o.payment))) { data = d; drawOrders(); drawMsgs(); } } catch (e) {}
  }, 6000);
}

/* ---------------- QR label generator ---------------- */
const LABEL_SIZES = { '40x30': { w: 40, h: 30 }, '50x30': { w: 50, h: 30 }, '60x40': { w: 60, h: 40 }, a4: { w: 70, h: 37, sheet: true } };
function qrSvg(text) { // crisp at any print size
  const { QRCode, ECL } = window.QRCodeLib; const q = new QRCode(-1, ECL.M); q.addData(text); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + 2} ${r + 2}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
let LG = JSON.parse(localStorage.getItem('mitraLabels') || 'null') || { copies: 'one', n: 1, size: '50x30', name: true, price: true };
async function viewLabels(main, code) {
  const ps = await api('/products');
  const picked = new Set(code ? [code] : []), skip = new Set(); let q = '', line = 'all';
  main.innerHTML = `<div class="top noprint"><h1>${t('lgTitle')}</h1></div><p class="muted noprint" style="margin:-8px 0 16px">${t('lgSub')}</p>
  <div class="lg noprint">
    <div class="card">
      <div class="f"><label>${t('lgPick')}</label><label class="search">${I.search}<input type="search" id="lgQ" placeholder="${t('search')}" autocapitalize="characters"></label></div>
      <div class="chips" id="lgLines" style="margin-bottom:10px"><button class="chip on" data-line="all">${t('all')}</button>${META.lines.map(l => `<button class="chip" data-line="${l.id}">${esc(l[LANG])}</button>`).join('')}</div>
      <div class="lgbar"><button class="btn soft sm" id="lgAll">${t('lgAll')}</button><button class="btn soft sm" id="lgNone">${t('lgNone')}</button><span class="muted" id="lgSel"></span></div>
      <div class="lglist" id="lgList"></div>
    </div>
    <div class="card">
      <div class="f"><label>${t('lgCopies')}</label><div class="seg" id="lgCopies">${[['one', t('lgOne')], ['stock', t('lgStock')], ['custom', t('lgCustom')]].map(([k, l]) => `<button type="button" data-v="${k}" class="${LG.copies === k ? 'on' : ''}">${l}</button>`).join('')}</div>
        <input id="lgN" type="number" min="1" max="50" value="${LG.n}" class="${LG.copies === 'custom' ? '' : 'hide'}" style="margin-top:8px"></div>
      <div class="f"><label>${t('lgSize')}</label><div class="seg" id="lgSize">${Object.keys(LABEL_SIZES).map(k => `<button type="button" data-v="${k}" class="${LG.size === k ? 'on' : ''}">${k === 'a4' ? t('lgA4') : k.replace('x', '×') + ' mm'}</button>`).join('')}</div></div>
      <div class="f"><label>${t('lgShow')}</label><div class="chips wrap"><button type="button" class="chip ${LG.name ? 'on' : ''}" data-show="name">${t('lgName')}</button><button type="button" class="chip ${LG.price ? 'on' : ''}" data-show="price">${t('lgPrice')}</button></div></div>
      <button class="btn block orange" id="lgPrint">${I.print}<span id="lgBtn"></span></button>
    </div>
  </div>
  <h2 class="noprint">${t('lgPreview')} · <span id="lgCount"></span></h2>
  <div id="labelOut"></div><style id="lgPage"></style>`;
  const visible = () => ps.filter(p => (line === 'all' || p.line === line) && (!q || p.code.includes(q.toUpperCase()) || (pName(p) || '').toUpperCase().includes(q.toUpperCase())));
  const labels = () => {
    const out = [];
    for (const p of ps.filter(p => picked.has(p.code))) for (const [s, n] of Object.entries(p.sizes || {})) {
      if (skip.has(p.code + '|' + s)) continue;
      const copies = LG.copies === 'one' ? 1 : LG.copies === 'stock' ? n : Math.max(1, Math.min(50, +LG.n || 1));
      for (let i = 0; i < copies; i++) out.push({ p, s });
    }
    return out;
  };
  const drawList = () => {
    $('#lgList').innerHTML = visible().map(p => `<div class="lgi ${picked.has(p.code) ? 'on' : ''}" data-c="${esc(p.code)}"><button type="button" class="ck" aria-label="${esc(p.code)}"></button>${thumb(p.images?.[0], 'xs')}<span class="tx"><b class="mono">${esc(p.code)}</b><small>${esc(pName(p))}</small></span>
      <span class="lsz">${Object.entries(p.sizes || {}).map(([s, n]) => `<button type="button" class="${skip.has(p.code + '|' + s) ? '' : 'on'}" data-sz="${esc(s)}">${esc(s)}<small>${n}</small></button>`).join('')}</span></div>`).join('') || `<div class="muted">${t('none')}</div>`;
    $('#lgSel').textContent = `${picked.size}/${ps.length}`;
  };
  const drawLabels = () => {
    const L = labels(), sz = LABEL_SIZES[LG.size];
    localStorage.setItem('mitraLabels', JSON.stringify(LG));
    $('#lgCount').textContent = t('lgCount', L.length); $('#lgBtn').textContent = L.length ? t('lgPrint') + ' · ' + t('lgCount', L.length) : t('lgMake', 0);
    $('#lgPrint').disabled = !L.length;
    $('#labelOut').className = 'lbls ' + (sz.sheet ? 'sheet' : 'roll');
    $('#labelOut').style.setProperty('--lw', sz.w + 'mm'); $('#labelOut').style.setProperty('--lh', sz.h + 'mm');
    const cache = {};
    $('#labelOut').innerHTML = L.map(({ p, s }) => { const link = labelLink(p.code, s); return `<div class="lbl"><div class="q">${cache[link] || (cache[link] = qrSvg(link))}</div><div class="tx"><span class="brand">mitra</span><b class="mono">${esc(p.code)}</b><span class="size ${s.length > 3 ? 'long' : ''}">${esc(s)}</span>${LG.name ? `<span class="nm">${esc(pName(p))}</span>` : ''}${LG.price && p.price ? `<span class="pr">${baht(p.price)}</span>` : ''}</div></div>`; }).join('');
    $('#lgPage').textContent = sz.sheet ? '@page{size:A4;margin:10mm 0 0 0}' : `@page{size:${sz.w}mm ${sz.h}mm;margin:0}`;
  };
  const both = () => { drawList(); drawLabels(); };
  $('#lgList').onclick = e => {
    const row = e.target.closest('[data-c]'); if (!row) return; const c = row.dataset.c, szb = e.target.closest('[data-sz]');
    if (szb) { const k = c + '|' + szb.dataset.sz; skip.has(k) ? skip.delete(k) : skip.add(k); picked.add(c); }
    else picked.has(c) ? picked.delete(c) : picked.add(c);
    both();
  };
  $('#lgQ').oninput = e => { q = e.target.value; drawList(); };
  $('#lgLines').onclick = e => { const b = e.target.closest('[data-line]'); if (!b) return; line = b.dataset.line; $$('#lgLines .chip').forEach(x => x.classList.toggle('on', x === b)); drawList(); };
  $('#lgAll').onclick = () => { visible().forEach(p => picked.add(p.code)); both(); };
  $('#lgNone').onclick = () => { picked.clear(); both(); };
  $('#lgCopies').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; LG.copies = b.dataset.v; $$('#lgCopies button').forEach(x => x.classList.toggle('on', x === b)); $('#lgN').classList.toggle('hide', LG.copies !== 'custom'); drawLabels(); };
  $('#lgN').oninput = e => { LG.n = e.target.value; drawLabels(); };
  $('#lgSize').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; LG.size = b.dataset.v; $$('#lgSize button').forEach(x => x.classList.toggle('on', x === b)); drawLabels(); };
  main.querySelectorAll('[data-show]').forEach(b => b.onclick = () => { LG[b.dataset.show] = !LG[b.dataset.show]; b.classList.toggle('on'); drawLabels(); });
  $('#lgPrint').onclick = () => print();
  both();
}

/* ---------------- change log (owner) ---------------- */
const ACT = {
  'product.create': ['สร้างดีไซน์', 'Created design'], 'product.update': ['แก้ไขสินค้า', 'Edited product'], 'product.rename': ['เปลี่ยนรหัส', 'Changed code'], 'product.delete': ['ลบดีไซน์', 'Deleted design'],
  'stock.move': ['ปรับสต็อก', 'Stock change'], 'order.update': ['อัปเดตคำสั่งซื้อ', 'Order update'], 'order.message': ['ส่งข้อความถึงลูกค้า', 'Messaged customer'], 'chat.link': ['เชื่อมแชตกับคำสั่งซื้อ', 'Linked chat to order'],
  'user.add': ['เพิ่มทีมงาน', 'Added to team'], 'user.remove': ['นำออกจากทีม', 'Removed from team'], 'user.password': ['เปลี่ยนรหัสผ่าน', 'Changed password'], 'settings.update': ['แก้การตั้งค่า', 'Changed settings'],
};
const FIELD_TH = { 'Product line': 'ประเภทสินค้า', 'Name (Thai)': 'ชื่อ (ไทย)', 'Name (English)': 'ชื่อ (อังกฤษ)', 'Description (Thai)': 'รายละเอียด (ไทย)', 'Description (English)': 'รายละเอียด (อังกฤษ)', Fabric: 'ผ้า', Price: 'ราคา', Cost: 'ต้นทุน', 'Low-stock warning': 'เตือนเมื่อเหลือ', 'On the website': 'ขายบนเว็บ', 'On the runway': 'รันเวย์', Photos: 'รูปภาพ', Video: 'วิดีโอ', Sizes: 'ไซซ์', Code: 'รหัส', Status: 'สถานะ', Payment: 'การชำระเงิน', Tracking: 'เลขพัสดุ' };
const fieldName = f => LANG === 'th' ? (FIELD_TH[f] || f.replace(/^Stock /, 'สต็อก ')) : f;
const fmtVal = (f, v) => { if (v === null || v === undefined || v === '') return '—'; if (v === true) return LANG === 'th' ? 'เปิด' : 'on'; if (v === false) return LANG === 'th' ? 'ปิด' : 'off'; if (f === 'Price' || f === 'Cost') return baht(v); if (f === 'Product line') return lineName(v) || v; if (f === 'Photos') return v + (LANG === 'th' ? ' รูป' : ' photos'); if (f === 'Video') return LANG === 'th' ? 'มี' : 'yes'; if (f === 'Status') return t('ord' + String(v)[0].toUpperCase() + String(v).slice(1)); const s = String(v); return s.length > 60 ? s.slice(0, 60) + '…' : s; };
async function viewLog(main, target) {
  if (ME.role !== 'owner') return go('#/settings');
  const all = await api('/audit' + (target ? '?target=' + encodeURIComponent(target) : ''));
  let kind = 'all', q = '';
  const K = [['all', t('lgAll2')], ['product', t('lgProducts')], ['stock', t('lgStockK')], ['order', t('lgOrders')], ['team', t('lgTeam')]];
  main.innerHTML = `<div class="top">${target ? `<a class="btn soft sm icon" href="#/p/${encodeURIComponent(target)}">${I.back}</a>` : ''}<h1>${t('log')}${target ? ` · <span class="mono">${esc(target)}</span>` : ''}</h1></div>
    <div style="display:flex;gap:10px;margin-bottom:12px"><label class="search">${I.search}<input type="search" placeholder="${t('search')}" autocapitalize="characters"></label></div>
    <div class="chips" style="margin-bottom:14px">${K.map(([k, l]) => `<button class="chip ${k === kind ? 'on' : ''}" data-k="${k}">${l}</button>`).join('')}</div><div id="logl"></div>`;
  const day = iso => { const d = new Date(iso), td = new Date(), y = new Date(Date.now() - 864e5); const same = (a, b) => a.toDateString() === b.toDateString(); return same(d, td) ? t('today') : same(d, y) ? t('yesterday') : d.toLocaleDateString(LANG === 'th' ? 'th-TH' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }); };
  const link = a => a.action.startsWith('order') || a.action === 'chat.link' ? `#/orders/all/${encodeURIComponent(a.target)}` : a.action.startsWith('product') || a.action === 'stock.move' ? (a.action === 'product.delete' ? null : `#/p/${encodeURIComponent(a.target)}`) : null;
  const draw = () => {
    const Q = q.trim().toUpperCase();
    const list = all.filter(a => (kind === 'all' || (kind === 'team' ? /^(user|settings)/.test(a.action) : kind === 'stock' ? a.action === 'stock.move' : kind === 'product' ? a.action.startsWith('product') : a.action.startsWith(kind) || a.action === 'chat.link')) && (!Q || (a.target + ' ' + a.summary + ' ' + a.byName).toUpperCase().includes(Q)));
    let lastDay = '';
    $('#logl').innerHTML = list.length ? list.map(a => { const d = day(a.at), hd = d !== lastDay ? `<h3 class="lday">${d}</h3>` : ''; lastDay = d; const L = link(a);
      return `${hd}<div class="lg-it"><span class="av">${esc((a.byName || '?')[0].toUpperCase())}</span><div class="lgb"><div class="lgh"><b>${esc(a.byName)}</b> <span>${(ACT[a.action] || [a.action, a.action])[LANG === 'th' ? 0 : 1]}</span> ${L ? `<a class="mono tg" href="${L}">${esc(a.target)}</a>` : `<span class="mono tg">${esc(a.target)}</span>`}<small class="muted">${clock(a.at)}</small></div>
        ${a.changes && a.changes.length ? `<div class="chg">${a.changes.map(c => `<div><span class="fld">${esc(fieldName(c.field))}</span><s>${esc(fmtVal(c.field, c.from))}</s><i>→</i><b>${esc(fmtVal(c.field, c.to))}</b></div>`).join('')}</div>` : `<div class="muted sm">${esc(a.summary.replace(/^(Created|Deleted) \S+( · )?/, ''))}</div>`}</div></div>`; }).join('') : `<div class="empty"><b>${t('noLog')}</b></div>`;
  };
  draw();
  main.querySelector('input[type=search]').oninput = e => { q = e.target.value; draw(); };
  main.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; main.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x === b)); draw(); });
}

/* ---------------- more: team, settings, password ---------------- */
// Settings: everything about the app in one place
const PREF_KEY = 'mitraStockPrefs';
const PREFS = Object.assign({ sound: true, vibrate: true }, (() => { try { return JSON.parse(localStorage.getItem(PREF_KEY)) || {}; } catch (e) { return {}; } })());
const savePrefs = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify(PREFS)); } catch (e) {} };
async function viewMore(main) { return viewSettings(main); }
async function viewSettings(main) {
  const owner = ME.role === 'owner';
  const [users, s] = await Promise.all([owner ? api('/users') : Promise.resolve([]), api('/settings')]), conn = META.channels || {};
  const secs = [['account', t('stAccount')], ['general', t('stGeneral')], ['scanning', t('stScanning')], ...(owner ? [['shop', t('stShop')], ['channels', t('stChannels')], ['team', t('team')]] : []), ['about', t('stAbout')]];
  const row = (title, sub, ctl) => `<div class="srow"><span class="stx"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${ctl}</div>`;
  const tg = (id, on, dis) => `<input type="checkbox" class="tg" id="${id}" ${on ? 'checked' : ''} ${dis ? 'disabled' : ''}>`;
  const seg = (id, opts, val) => `<div class="seg sm" id="${id}">${opts.map(([k, l]) => `<button type="button" data-v="${k}" class="${k === val ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  main.innerHTML = `<div class="top"><h1>${t('settings')}</h1></div>
  <div class="settings">
    <nav class="snav">${secs.map(([k, l], i) => `<button data-sec="${k}" class="${i ? '' : 'on'}">${l}</button>`).join('')}</nav>
    <div class="sbody">
      <div class="scard show-m sshort">
        <a href="#/labels">${I.labels}<span>${t('labels')}</span></a>${owner ? `<a href="#/log">${I.log}<span>${t('log')}</span></a>` : ''}<a href="#/inbox">${I.inbox}<span>${t('inbox')}</span></a>
      </div>
      <section id="s-account"><h2>${t('stAccount')}</h2><div class="scard">
        <div class="sme"><span class="av avlg">${esc((ME.name || ME.email)[0].toUpperCase())}</span><span><b>${esc(ME.name || ME.email)}</b><small>${esc(ME.email)} · ${t(ME.role)}</small></span><button class="btn soft sm" id="out">${t('signout')}</button></div>
        <form id="pwF" class="sform"><b class="sh">${t('changePw')}</b><div class="two"><div class="f"><label>${t('currentPw')}</label><input name="current" type="password" required autocomplete="current-password"></div><div class="f"><label>${t('newPw')}</label><input name="password" type="password" minlength="8" required autocomplete="new-password"></div></div><button class="btn sm">${t('save')}</button></form>
      </div></section>
      <section id="s-general"><h2>${t('stGeneral')}</h2><div class="scard">
        ${row(t('stLang'), t('stLangSub'), seg('sLang', [['th', 'ไทย'], ['en', 'English']], LANG))}
        ${row(t('stLabelSize'), t('stLabelSizeSub'), seg('sLabel', [['40x30', '40×30'], ['50x30', '50×30'], ['60x40', '60×40'], ['a4', 'A4']], LG.size))}
      </div></section>
      <section id="s-scanning"><h2>${t('stScanning')}</h2><div class="scard">
        ${row(t('stSound'), t('stSoundSub'), tg('pSound', PREFS.sound))}
        ${row(t('stVibrate'), t('stVibrateSub'), tg('pVibrate', PREFS.vibrate))}
        ${row(t('stTest'), t('stTestSub'), `<button class="btn ghost sm" id="pTest">${t('stTestBtn')}</button>`)}
      </div></section>
      ${owner ? `<form id="setF">
      <section id="s-shop"><h2>${t('stShop')}</h2><div class="scard">
        <div class="two"><div class="f"><label>${t('expressFee')}</label><div class="affix"><span>฿</span><input name="expressFee" type="number" inputmode="numeric" value="${s.expressFee ?? 80}"></div></div><div class="f"><label>${t('ppName')}</label><input name="promptpayName" value="${esc(s.promptpayName)}"></div></div>
        ${row(t('autoNotify'), t('autoNotifySub'), tg('sAuto', s.autoNotify !== false))}
      </div></section>
      <section id="s-channels"><h2>${t('stChannels')}</h2><div class="scard">
        <div class="chst">${['line', 'facebook'].map(c => `<div class="${conn[c] ? 'on' : ''}">${I[c]}<span><b>${chName(c)}</b><small>${conn[c] ? t('connected') : t('notConn')}</small></span><i></i></div>`).join('')}</div>
        ${!conn.line || !conn.facebook ? `<p class="muted shelp">${t('connectHow')}</p>` : ''}
        <div class="two"><div class="f"><label>LINE OA ID</label><input name="lineOA" placeholder="@mitra" value="${esc(s.lineOA)}"></div><div class="f"><label>Facebook Page</label><input name="facebookPage" placeholder="mitra.clothing" value="${esc(s.facebookPage)}"></div></div>
        <div class="two"><div class="f last"><label>Instagram</label><input name="instagram" placeholder="https://instagram.com/…" value="${esc(s.instagram)}"></div><div class="f last"><label>TikTok</label><input name="tiktok" placeholder="https://tiktok.com/@…" value="${esc(s.tiktok)}"></div></div>
      </div></section>
      <div class="ssave"><button class="btn" id="setSave">${t('saveSettings')}</button></div>
      </form>
      <section id="s-team"><h2>${t('team')}</h2><div class="scard">
        ${users.map(u => `<div class="urow"><span class="av">${esc((u.name || u.email)[0].toUpperCase())}</span><div style="flex:1;min-width:0"><b>${esc(u.name || u.email)}</b><div class="muted" style="font-size:12.5px">${esc(u.email)}</div></div>${u.invited ? `<span class="rtag inv">${t('invited')}</span>${META.mail ? `<button class="btn ghost sm" data-inv="${esc(u.email)}">${t('resend')}</button>` : ''}` : ''}<span class="rtag ${u.role}">${t(u.role)}</span>${u.email !== ME.email ? `<button class="btn bad sm" data-rm="${esc(u.email)}">${t('remove')}</button>` : ''}</div>`).join('')}
        <details class="addu"><summary>${I.plus}${t('addStaff')}</summary>
        <form id="addU"><p class="muted" style="font-size:12.5px;margin:6px 0 12px">${t('staffNote')}</p><div class="two"><div class="f"><label>${t('name')}</label><input name="name" required></div><div class="f"><label>${t('email')}</label><input name="email" type="email" required></div></div>
        <div class="two"><div class="f"><label>${META.mail ? t('pwOpt') : t('password')}</label><input name="password" type="text" minlength="8" ${META.mail ? `placeholder="${t('pwOptPh')}"` : 'required'} autocomplete="new-password"></div><div class="f"><label>${t('role')}</label><select name="role"><option value="staff">${t('staff')}</option><option value="owner">${t('owner')}</option></select></div></div>
        <button class="btn sm">${I.plus}${t('addStaff')}</button></form></details>
      </div></section>` : ''}
      <section id="s-about"><h2>${t('stAbout')}</h2><div class="scard">
        ${row('Mitra Stock', 'stock.mitra.clothing', `<span class="muted" style="font-size:12.5px">v2 · ${window.MitraDemo ? t('stDemo') : t('stLive')}</span>`)}
        ${owner ? row(t('stEmail'), META.mail ? t('stEmailOn') : t('stEmailOff'), META.mail ? `<button class="btn ghost sm" id="testMail">${t('stEmailTest')}</button>` : `<span class="rtag inv">Off</span>`) : ''}
        ${row(t('stHelp'), t('stHelpSub'), '')}
      </div></section>
    </div>
  </div>`;
  if ($('#testMail')) $('#testMail').onclick = async () => { try { const r = await api('/test-email', { method: 'POST', body: { lang: LANG } }); toast(t('stEmailSent') + ' ' + r.to); } catch (er) { fail(er); } };
  // jump between sections
  main.querySelectorAll('[data-sec]').forEach(b => b.onclick = () => { main.querySelectorAll('[data-sec]').forEach(x => x.classList.toggle('on', x === b)); document.getElementById('s-' + b.dataset.sec).scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  // language
  $('#sLang').onclick = e => { const b = e.target.closest('[data-v]'); if (!b || b.dataset.v === LANG) return; LANG = b.dataset.v; localStorage.setItem('mitraStockLang', LANG); document.documentElement.lang = LANG; route(); };
  $('#sLabel').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; LG.size = b.dataset.v; localStorage.setItem('mitraLabels', JSON.stringify(LG)); $$('#sLabel button').forEach(x => x.classList.toggle('on', x === b)); toast(t('saved')); };
  $('#pSound').onchange = e => { PREFS.sound = e.target.checked; savePrefs(); };
  $('#pVibrate').onchange = e => { PREFS.vibrate = e.target.checked; savePrefs(); };
  $('#pTest').onclick = () => beep(true);
  $('#out').onclick = async () => { await api('/logout', { method: 'POST', body: {} }).catch(() => {}); ME = null; location.hash = ''; renderLogin(); };
  $('#pwF').onsubmit = async e => { e.preventDefault(); try { await api('/password', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); e.target.reset(); toast(t('saved')); } catch (er) { fail(er); } };
  if (owner) {
    $('#setF').onsubmit = async e => { e.preventDefault(); const b = Object.fromEntries(new FormData(e.target)); b.autoNotify = $('#sAuto').checked; try { await api('/settings', { method: 'PUT', body: b }); toast(t('saved')); } catch (er) { fail(er); } };
    $('#sAuto').onchange = () => $('#setF').requestSubmit();
    $('#addU').onsubmit = async e => { e.preventDefault(); try { const r = await api('/users', { method: 'POST', body: { ...Object.fromEntries(new FormData(e.target)), lang: LANG } }); if (r.emailError) toast(r.emailError, true); else toast(r.emailed ? t('inviteSent') : t('saved')); viewSettings(main); } catch (er) { fail(er); } };
    main.querySelectorAll('[data-inv]').forEach(b => b.onclick = async () => { try { await api('/users/' + encodeURIComponent(b.dataset.inv) + '/invite', { method: 'POST', body: { lang: LANG } }); toast(t('inviteSent')); } catch (er) { fail(er); } });
    main.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { if (!confirm(t('remove') + ' ' + b.dataset.rm + '?')) return; try { await api('/users/' + encodeURIComponent(b.dataset.rm), { method: 'DELETE' }); viewSettings(main); } catch (er) { fail(er); } });
  }
}

document.documentElement.lang = LANG;
boot();
})();
