/**
 * Every user-facing string of Sefarish-Yar, in Dari (fa) and Pashto (ps).
 *
 * Rules:
 *  - Every key MUST have both `fa` and `ps` (enforced by the type and by test/i18n.test.ts).
 *  - Placeholders use {name} and must be identical in both languages.
 *  - Handlers never hardcode text; they call t(lang, key, params).
 *  - Lines marked `TODO(ps-review)` need a check by a native Pashto speaker.
 */

export interface Translation {
  fa: string;
  ps: string;
}

export const strings = {
  // ── Language & welcome ────────────────────────────────────────────────
  'lang.choose': {
    fa: 'لطفاً زبان خود را انتخاب کنید:\nمهرباني وکړئ خپله ژبه وټاکئ:',
    ps: 'لطفاً زبان خود را انتخاب کنید:\nمهرباني وکړئ خپله ژبه وټاکئ:',
  },
  'lang.fa': { fa: 'دری', ps: 'دری' },
  'lang.ps': { fa: 'پښتو', ps: 'پښتو' },
  'lang.saved': {
    fa: 'زبان شما دری تنظیم شد.',
    ps: 'ستاسو ژبه پښتو وټاکل شوه.',
  },
  welcome: {
    fa: 'به {shop} خوش آمدید! 🌿\nاز منوی پایین محصولات را ببینید و سفارش بدهید.',
    ps: '{shop} ته ښه راغلاست! 🌿\nله لاندې مېنو څخه محصولات وګورئ او فرمایش ورکړئ.', // TODO(ps-review)
  },

  // ── Main menu (reply keyboard) ────────────────────────────────────────
  'menu.products': { fa: '🛍 محصولات', ps: '🛍 محصولات' },
  'menu.cart': { fa: '🛒 سبد خرید', ps: '🛒 د پېرود ټوکرۍ' }, // TODO(ps-review)
  'menu.orders': { fa: '📦 سفارش‌های من', ps: '📦 زما فرمایشونه' }, // TODO(ps-review)
  'menu.contact': { fa: '☎️ تماس با دکان', ps: '☎️ له دوکان سره اړیکه' },
  'menu.hint': {
    fa: 'لطفاً از دکمه‌های منو استفاده کنید.',
    ps: 'مهرباني وکړئ د مېنو تڼۍ وکاروئ.',
  },

  // ── Catalog ───────────────────────────────────────────────────────────
  'catalog.chooseCategory': { fa: 'یک دسته را انتخاب کنید:', ps: 'یوه کټګوري وټاکئ:' },
  'catalog.empty': {
    fa: 'فعلاً محصولی ثبت نشده است.',
    ps: 'اوس مهال هېڅ محصول نشته.',
  },
  'catalog.categoryEmpty': {
    fa: 'در این دسته محصولی نیست.',
    ps: 'په دې کټګورۍ کې هېڅ محصول نشته.',
  },
  'catalog.chooseProduct': {
    fa: '{category} — یک محصول را انتخاب کنید:',
    ps: '{category} — یو محصول وټاکئ:',
  },
  'catalog.product': {
    fa: '<b>{name}</b>\n{description}\nقیمت: {price}\n{availability}',
    ps: '<b>{name}</b>\n{description}\nبیه: {price}\n{availability}',
  },
  'catalog.available': { fa: '✅ موجود است', ps: '✅ موجود دی' },
  'catalog.unavailable': { fa: '⛔️ ناموجود', ps: '⛔️ موجود نه دی' },
  'catalog.inCart': { fa: 'در سبد: {qty}', ps: 'په ټوکرۍ کې: {qty}' },
  'catalog.notFound': { fa: 'این محصول دیگر موجود نیست.', ps: 'دا محصول نور نشته.' },
  'catalog.outOfStock': { fa: 'این محصول فعلاً ناموجود است.', ps: 'دا محصول اوس موجود نه دی.' },
  'btn.back': { fa: '⬅️ بازگشت', ps: '⬅️ شاته' },
  'btn.viewCart': { fa: '🛒 دیدن سبد', ps: '🛒 ټوکرۍ کتل' }, // TODO(ps-review)

  // ── Cart ──────────────────────────────────────────────────────────────
  'cart.empty': { fa: 'سبد خرید شما خالی است.', ps: 'ستاسو ټوکرۍ خالي ده.' },
  'cart.title': { fa: '🛒 <b>سبد خرید شما</b>', ps: '🛒 <b>ستاسو ټوکرۍ</b>' },
  'cart.line': { fa: '{name} — {qty} × {price} = {total}', ps: '{name} — {qty} × {price} = {total}' },
  'cart.subtotal': { fa: 'جمع اقلام: {amount}', ps: 'د توکو بیه: {amount}' },
  'cart.deliveryFee': { fa: 'هزینه رساندن: {amount}', ps: 'د رسولو لګښت: {amount}' },
  'cart.total': { fa: '<b>مجموع: {amount}</b>', ps: '<b>ټولټال: {amount}</b>' },
  'cart.added': { fa: 'به سبد اضافه شد', ps: 'ټوکرۍ ته ور زیات شو' },
  'cart.removed': { fa: 'از سبد کم شد', ps: 'له ټوکرۍ څخه کم شو' },
  'cart.cleared': { fa: 'سبد خالی شد.', ps: 'ټوکرۍ خالي شوه.' },
  'btn.checkout': { fa: '✅ ثبت سفارش', ps: '✅ فرمایش ثبتول' }, // TODO(ps-review)
  'btn.clearCart': { fa: '🗑 خالی کردن سبد', ps: '🗑 ټوکرۍ خالي کول' },

  // ── Checkout ──────────────────────────────────────────────────────────
  'checkout.askName': { fa: 'لطفاً نام خود را بنویسید:', ps: 'مهرباني وکړئ خپل نوم ولیکئ:' },
  'checkout.askPhone': {
    fa: 'شماره تلفن خود را بنویسید یا دکمه «ارسال شماره» را بزنید:',
    ps: 'د خپل تلیفون شمېره ولیکئ یا د «شمېره لېږل» تڼۍ کېکاږئ:',
  },
  'checkout.sharePhone': { fa: '📱 ارسال شماره', ps: '📱 شمېره لېږل' },
  'checkout.invalidPhone': {
    fa: 'شماره درست نیست. لطفاً یک شماره درست مثل ۰۷۹۹۱۲۳۴۵۶ بنویسید.',
    ps: 'دا شمېره سمه نه ده. مهرباني وکړئ یوه سمه شمېره لکه ۰۷۹۹۱۲۳۴۵۶ ولیکئ.',
  },
  'checkout.invalidName': {
    fa: 'لطفاً یک نام درست بنویسید.',
    ps: 'مهرباني وکړئ یو سم نوم ولیکئ.',
  },
  'checkout.phoneSaved': { fa: 'شماره ثبت شد ✔️', ps: 'شمېره ثبت شوه ✔️' },
  'checkout.askFulfillment': {
    fa: 'سفارش به خانه شما رسانده شود یا خودتان از دکان می‌گیرید؟',
    ps: 'فرمایش مو کور ته ورسول شي که پخپله یې له دوکانه اخلئ؟', // TODO(ps-review)
  },
  'checkout.delivery': { fa: '🚚 رساندن به خانه', ps: '🚚 کور ته رسول' },
  'checkout.pickup': { fa: '🏪 گرفتن از دکان', ps: '🏪 له دوکانه اخیستل' },
  'checkout.askAddress': {
    fa: 'آدرس کامل خود را بنویسید (ناحیه، سرک، نشانی نزدیک):',
    ps: 'خپله بشپړه پته ولیکئ (ناحیه، سړک، نږدې نښه):',
  },
  'checkout.askNote': {
    fa: 'اگر یادداشتی دارید بنویسید، در غیر آن «رد کردن» را بزنید:',
    ps: 'که کومه یادونه لرئ ولیکئ، که نه «تېرول» کېکاږئ:',
  },
  'btn.skip': { fa: '⏭ رد کردن', ps: '⏭ تېرول' },
  'btn.confirm': { fa: '✅ تأیید', ps: '✅ تاییدول' },
  'btn.cancel': { fa: '❌ لغو', ps: '❌ لغوه کول' },
  'checkout.summary': {
    fa: '<b>لطفاً سفارش خود را بررسی کنید:</b>\n\n{items}\n\nنام: {name}\nتلفن: {phone}\nنوع تحویل: {fulfillment}{address}{note}\n\n{totals}',
    ps: '<b>مهرباني وکړئ خپل فرمایش وګورئ:</b>\n\n{items}\n\nنوم: {name}\nتلیفون: {phone}\nد سپارلو ډول: {fulfillment}{address}{note}\n\n{totals}', // TODO(ps-review)
  },
  'checkout.addressLine': { fa: '\nآدرس: {address}', ps: '\nپته: {address}' },
  'checkout.noteLine': { fa: '\nیادداشت: {note}', ps: '\nیادونه: {note}' },
  'checkout.cancelled': { fa: 'ثبت سفارش لغو شد.', ps: 'د فرمایش ثبتول لغوه شول.' },
  'checkout.placed': {
    fa: '🎉 سفارش شما با شماره {number} ثبت شد.\nبه زودی دکان آن را بررسی می‌کند و وضعیت را به شما خبر می‌دهیم.',
    ps: '🎉 ستاسو فرمایش په {number} شمېره ثبت شو.\nدوکان به یې ژر وګوري او د حالت په اړه به مو خبر کړو.', // TODO(ps-review)
  },
  'checkout.cartChanged': {
    fa: 'سبد شما خالی است یا تغییر کرده است. لطفاً دوباره بررسی کنید.',
    ps: 'ستاسو ټوکرۍ خالي ده یا بدله شوې ده. مهرباني وکړئ بیا یې وګورئ.',
  },

  // ── Orders ────────────────────────────────────────────────────────────
  'orders.none': { fa: 'هنوز سفارشی ثبت نکرده‌اید.', ps: 'تر اوسه مو هېڅ فرمایش نه دی ثبت کړی.' },
  'orders.title': { fa: '📦 <b>سفارش‌های اخیر شما</b>', ps: '📦 <b>ستاسو وروستي فرمایشونه</b>' },
  'orders.line': {
    fa: 'سفارش {number} — {date}\nمجموع: {total} — وضعیت: {status}',
    ps: 'فرمایش {number} — {date}\nټولټال: {total} — حالت: {status}',
  },
  'status.new': { fa: '🆕 جدید', ps: '🆕 نوی' },
  'status.accepted': { fa: '👍 پذیرفته شد', ps: '👍 ومنل شو' },
  'status.sending': { fa: '🚚 در حال ارسال', ps: '🚚 د لېږلو په حال کې' },
  'status.delivered': { fa: '✅ تحویل داده شد', ps: '✅ وسپارل شو' },
  'status.cancelled': { fa: '❌ لغو شد', ps: '❌ لغوه شو' },
  'orders.statusChanged': {
    fa: 'وضعیت سفارش {number} تغییر کرد: {status}',
    ps: 'د {number} فرمایش حالت بدل شو: {status}',
  },
  'fulfillment.delivery': { fa: 'رساندن به خانه', ps: 'کور ته رسول' },
  'fulfillment.pickup': { fa: 'گرفتن از دکان', ps: 'له دوکانه اخیستل' },

  // ── Contact ───────────────────────────────────────────────────────────
  'contact.title': { fa: '☎️ <b>{shop}</b>', ps: '☎️ <b>{shop}</b>' },
  'contact.phone': { fa: 'تلفن: {phone}', ps: 'تلیفون: {phone}' },
  'contact.address': { fa: 'آدرس: {address}', ps: 'پته: {address}' },
  'contact.hours': { fa: 'ساعات کاری: {hours}', ps: 'د کار وختونه: {hours}' },
  'contact.callHint': {
    fa: 'هنگام تماس درباره سفارش، لطفاً شماره سفارش خود را بگویید.',
    ps: 'کله چې د فرمایش په اړه زنګ وهئ، مهرباني وکړئ د خپل فرمایش شمېره ووایاست.', // TODO(ps-review)
  },

  // ── Generic ───────────────────────────────────────────────────────────
  'generic.error': {
    fa: 'متأسفانه مشکلی پیش آمد. لطفاً دوباره کوشش کنید.',
    ps: 'بښنه غواړو، یوه ستونزه پېښه شوه. مهرباني وکړئ بیا هڅه وکړئ.',
  },
  'generic.slowDown': {
    fa: 'لطفاً کمی آهسته‌تر؛ چند لحظه صبر کنید.',
    ps: 'مهرباني وکړئ لږ ورو؛ څو شېبې صبر وکړئ.',
  },
  currency: { fa: 'افغانی', ps: 'افغانۍ' },

  // ── Bot command descriptions (Telegram "/" menu) ──────────────────────
  'cmd.start': { fa: 'شروع و انتخاب زبان', ps: 'پیل او د ژبې ټاکل' },
  'cmd.language': { fa: 'تغییر زبان', ps: 'د ژبې بدلول' },
  'cmd.cart': { fa: 'سبد خرید', ps: 'د پېرود ټوکرۍ' }, // TODO(ps-review)
  'cmd.orders': { fa: 'سفارش‌های من', ps: 'زما فرمایشونه' }, // TODO(ps-review)
  'cmd.cancel': { fa: 'لغو کار جاری', ps: 'اوسنی کار لغوه کول' },

  // ── Admin: notifications ──────────────────────────────────────────────
  'admin.newOrder': {
    fa: '🔔 <b>سفارش جدید {number}</b>\n{date}\n\n{items}\n\n{totals}\n\nمشتری: {name}\nتلفن: {phone}\nنوع تحویل: {fulfillment}{address}{note}',
    ps: '🔔 <b>نوی فرمایش {number}</b>\n{date}\n\n{items}\n\n{totals}\n\nپېرودونکی: {name}\nتلیفون: {phone}\nد سپارلو ډول: {fulfillment}{address}{note}',
  },
  'admin.orderCard': {
    fa: '<b>سفارش {number}</b> — {status}\n{date}\n\n{items}\n\n{totals}\n\nمشتری: {name}\nتلفن: {phone}\nنوع تحویل: {fulfillment}{address}{note}',
    ps: '<b>فرمایش {number}</b> — {status}\n{date}\n\n{items}\n\n{totals}\n\nپېرودونکی: {name}\nتلیفون: {phone}\nد سپارلو ډول: {fulfillment}{address}{note}',
  },
  'admin.btn.accept': { fa: '👍 پذیرفتن', ps: '👍 منل' },
  'admin.btn.reject': { fa: '❌ رد کردن', ps: '❌ ردول' },
  'admin.btn.sending': { fa: '🚚 ارسال شد', ps: '🚚 ولېږل شو' },
  'admin.btn.delivered': { fa: '✅ تحویل شد', ps: '✅ وسپارل شو' },
  'admin.btn.cancel': { fa: '❌ لغو سفارش', ps: '❌ فرمایش لغوه کول' },
  'admin.statusUpdated': { fa: 'وضعیت به‌روز شد: {status}', ps: 'حالت تازه شو: {status}' },
  'admin.badTransition': {
    fa: 'این تغییر وضعیت ممکن نیست (وضعیت فعلی: {status}).',
    ps: 'د حالت دا بدلون ممکن نه دی (اوسنی حالت: {status}).',
  },
  'admin.orderNotFound': { fa: 'سفارش پیدا نشد.', ps: 'فرمایش ونه موندل شو.' },

  // ── Admin: menu ───────────────────────────────────────────────────────
  'admin.menu': {
    fa: '🛠 <b>مدیریت {shop}</b>\nیک گزینه را انتخاب کنید:',
    ps: '🛠 <b>د {shop} مدیریت</b>\nیو انتخاب وټاکئ:',
  },
  'admin.btn.addProduct': { fa: '➕ افزودن محصول', ps: '➕ محصول زیاتول' },
  'admin.btn.editPrice': { fa: '💰 تغییر قیمت', ps: '💰 بیه بدلول' },
  'admin.btn.toggle': { fa: '🔁 موجود / ناموجود', ps: '🔁 موجود / ناموجود' },
  'admin.btn.delete': { fa: '🗑 حذف محصول', ps: '🗑 محصول لرې کول' },
  'admin.btn.todayOrders': { fa: '📋 سفارش‌های امروز', ps: '📋 د نن ورځې فرمایشونه' },
  'admin.btn.report': { fa: '📊 گزارش روزانه', ps: '📊 ورځنی راپور' },
  'admin.btn.import': { fa: '📥 وارد کردن فهرست', ps: '📥 د لړلیک راوړل' }, // TODO(ps-review)
  'admin.btn.manage': { fa: 'مدیریت {number}', ps: 'د {number} مدیریت' },

  // ── Admin: add product wizard ─────────────────────────────────────────
  'admin.add.category': {
    fa: 'دسته را انتخاب کنید یا نام یک دسته جدید را بنویسید:',
    ps: 'کټګوري وټاکئ یا د نوې کټګورۍ نوم ولیکئ:',
  },
  'admin.add.name': { fa: 'نام محصول را بنویسید:', ps: 'د محصول نوم ولیکئ:' },
  'admin.add.price': {
    fa: 'قیمت را به افغانی بنویسید (فقط عدد):',
    ps: 'بیه په افغانیو ولیکئ (یوازې عدد):',
  },
  'admin.add.description': {
    fa: 'توضیح کوتاه بنویسید یا «رد کردن» را بزنید:',
    ps: 'لنډ معلومات ولیکئ یا «تېرول» کېکاږئ:',
  },
  'admin.add.photo': {
    fa: 'عکس محصول را بفرستید یا «رد کردن» را بزنید:',
    ps: 'د محصول عکس ولېږئ یا «تېرول» کېکاږئ:',
  },
  'admin.add.saved': { fa: '✅ محصول «{name}» ذخیره شد.', ps: '✅ محصول «{name}» خوندي شو.' },
  'admin.invalidPrice': {
    fa: 'قیمت درست نیست. یک عدد مثبت بنویسید، مثلاً ۱۲۰.',
    ps: 'بیه سمه نه ده. یو مثبت عدد ولیکئ، لکه ۱۲۰.',
  },
  'admin.invalidText': { fa: 'لطفاً یک متن درست بنویسید.', ps: 'مهرباني وکړئ سم متن ولیکئ.' },
  'admin.cancelled': { fa: 'عملیات لغو شد.', ps: 'کار لغوه شو.' },

  // ── Admin: edit / toggle / delete ─────────────────────────────────────
  'admin.pickProduct': { fa: 'یک محصول را انتخاب کنید:', ps: 'یو محصول وټاکئ:' },
  'admin.noProducts': { fa: 'هیچ محصولی ثبت نشده است.', ps: 'هېڅ محصول نه دی ثبت شوی.' },
  'admin.edit.askPrice': {
    fa: 'قیمت فعلی «{name}»: {price}\nقیمت جدید را بنویسید:',
    ps: 'د «{name}» اوسنۍ بیه: {price}\nنوې بیه ولیکئ:',
  },
  'admin.edit.saved': {
    fa: '✅ قیمت «{name}» به {price} تغییر کرد.',
    ps: '✅ د «{name}» بیه {price} ته بدله شوه.',
  },
  'admin.toggle.done': { fa: '«{name}»: {availability}', ps: '«{name}»: {availability}' },
  'admin.delete.confirm': {
    fa: 'آیا «{name}» حذف شود؟',
    ps: 'آیا «{name}» لرې شي؟',
  },
  'admin.delete.done': { fa: '🗑 «{name}» حذف شد.', ps: '🗑 «{name}» لرې شو.' },

  // ── Admin: orders & report ────────────────────────────────────────────
  'admin.today.none': { fa: 'امروز هنوز سفارشی نیامده است.', ps: 'نن تر اوسه هېڅ فرمایش نه دی راغلی.' },
  'admin.today.title': {
    fa: '📋 <b>سفارش‌های امروز ({date})</b>',
    ps: '📋 <b>د نن ورځې فرمایشونه ({date})</b>',
  },
  'admin.today.line': {
    fa: '{number} — {time} — {name} — {total} — {status}',
    ps: '{number} — {time} — {name} — {total} — {status}',
  },
  'admin.report': {
    fa: '📊 <b>گزارش فروش {date}</b>\n\nتعداد سفارش‌ها: {count}\nلغو شده: {cancelled}\nتحویل شده: {delivered}\nمجموع فروش (بدون لغو شده‌ها): {sales}\nمیانگین هر سفارش: {average}\n\n<b>پرفروش‌ترین‌ها:</b>\n{top}',
    ps: '📊 <b>د {date} د پلور راپور</b>\n\nد فرمایشونو شمېر: {count}\nلغوه شوي: {cancelled}\nسپارل شوي: {delivered}\nټول پلور (له لغوه شویو پرته): {sales}\nد هر فرمایش منځنۍ بیه: {average}\n\n<b>تر ټولو ډېر پلورل شوي:</b>\n{top}', // TODO(ps-review)
  },
  'admin.report.topLine': { fa: '{name}: {qty} عدد', ps: '{name}: {qty} دانې' },
  'admin.report.noTop': { fa: '—', ps: '—' },

  // ── Admin: catalog import ─────────────────────────────────────────────
  'admin.import.help': {
    fa: 'فایل فهرست محصولات را به‌صورت JSON یا CSV همین‌جا بفرستید.\nستون‌های CSV: category,name,price,description,photo,available\nیا دستور /import را بزنید تا فایل catalog.json یا catalog.csv از پوشه داده‌ها خوانده شود.',
    ps: 'د محصولاتو لړلیک فایل د JSON یا CSV په بڼه همدلته ولېږئ.\nد CSV ستنې: category,name,price,description,photo,available\nیا /import کمانډ ولیکئ چې د معلوماتو له فولډر څخه catalog.json یا catalog.csv ولوستل شي.', // TODO(ps-review)
  },
  'admin.import.done': {
    fa: '📥 وارد شد: {created} محصول جدید، {updated} به‌روزرسانی، {categories} دسته جدید.',
    ps: '📥 راوړل شو: {created} نوي محصولات، {updated} تازه شوي، {categories} نوې کټګورۍ.', // TODO(ps-review)
  },
  'admin.import.errors': {
    fa: '⚠️ {count} سطر رد شد:\n{errors}',
    ps: '⚠️ {count} کرښې رد شوې:\n{errors}', // TODO(ps-review)
  },
  'admin.import.failed': {
    fa: 'فایل خوانده نشد: {error}',
    ps: 'فایل ونه لوستل شو: {error}',
  },
  'admin.import.noFile': {
    fa: 'فایل catalog.json یا catalog.csv در پوشه داده‌ها پیدا نشد.',
    ps: 'د معلوماتو په فولډر کې catalog.json یا catalog.csv ونه موندل شو.',
  },
  'admin.import.tooLarge': {
    fa: 'فایل بسیار بزرگ است (حداکثر ۱ مگابایت).',
    ps: 'فایل ډېر لوی دی (تر ټولو زیات ۱ مېګابایټ).',
  },
  'admin.import.badType': {
    fa: 'فقط فایل‌های .json و .csv پذیرفته می‌شوند.',
    ps: 'یوازې .json او .csv فایلونه منل کېږي.',
  },
} as const satisfies Record<string, Translation>;

export type StringKey = keyof typeof strings;
