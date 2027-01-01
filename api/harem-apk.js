// نقطة تنزيل مباشرة لملف APK تطبيق «خدمات حارم» — ملف حقيقي برابط ثابت:
//   https://alhloo-shipping-calculator-2026-f91.vercel.app/api/harem-apk
// الضغط على الرابط ينزّل ملف .apk بنوعه الصحيح مباشرة، بلا صفحات وسيطة
// وبلا blob في المتصفح وبلا وسطاء (githack/jsDelivr)، فيضغطه المستخدم
// ويثبّته فوق القديم كأنه ضغط على APK.
//
// كيف تعمل: تجلب حمولة الـAPK الحالية (base64) من موقع خدمات حارم
// وتقدّمها كملف ثنائي. لذلك عند كل إصدار قادم يكفي تحديث
// harem-services.apk.b64 وapp-version.json في repo «-» (كما يحدث أصلاً
// للمحدّث الداخلي)، وتصبح هذه النقطة تخدم النسخة الجديدة تلقائياً
// دون أي تغيير هنا. تحقق بعد النشر أن التنزيل يطابق بصمة الـAPK الجديد.
const B64_URL =
  'https://alhlooalhloo9-ship-it.github.io/-/harem-services.apk.b64';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const upstream = await fetch(B64_URL + '?t=' + Date.now(), {
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    if (!upstream.ok) throw new Error('upstream ' + upstream.status);
    const b64 = (await upstream.text()).trim();
    const buf = Buffer.from(b64, 'base64');
    // تحقق أساسي أن الحمولة ملف ZIP/APK سليم (تبدأ بـ PK)
    if (buf.length < 100000 || buf[0] !== 0x50 || buf[1] !== 0x4b) {
      throw new Error('invalid apk payload');
    }
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="harem-services.apk"'
    );
    res.setHeader('Content-Length', String(buf.length));
    res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'HEAD') return res.status(200).end();
    return res.status(200).send(buf);
  } catch (e) {
    return res.status(502).json({ error: 'تعذّر تجهيز ملف التطبيق الآن' });
  }
}
