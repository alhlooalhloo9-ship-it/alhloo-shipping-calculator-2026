// نشر نسخة «خدمات حارم» التجريبية للعامة بضغطة أحمد من صفحة الأدمن.
//   POST https://alhloo-shipping-calculator-2026-f91.vercel.app/api/harem-publish
//   body: { "code": "<رمز الأدمن>", "confirmVersion": "1.31" }
//
// الأمان: لا يوجد أي مفتاح في كود الصفحة العامة. هذه الخدمة الخادمية
// تتحقق من رمز الأدمن الذي يدخله أحمد لحظة النشر، وتنفّذ النشر بمفتاح
// GitHub محفوظ في متغيرات بيئة Vercel فقط:
//   HAREM_ADMIN_CODE    رمز الأدمن نفسه الذي يستخدمه أحمد للإحصائيات
//   HAREM_GITHUB_TOKEN  مفتاح GitHub دقيق الصلاحية (Contents: write)
//                       لمستودع «-» وحده
// بدون هذين المتغيرين الخدمة معطّلة وترد بخطأ واضح، ولا تنشر شيئاً.
//
// النشر: ينسخ ملفات beta/ إلى جذر مستودع «-» مع إعادة مسارات البيانات
// والنسخة للجذر وإزالة شارة «🧪 تجريبي»، ويحدّث app-version.json و
// harem-services.apk.b64 خلف الروابط الثابتة، ويرفع كاش Service Worker
// العام، كل ذلك في commit واحد. فيصل حوار التحديث للمستخدمين عند فتح
// التطبيق كالمعتاد.
import crypto from 'node:crypto';

const OWNER = 'alhlooalhloo9-ship-it';
const REPO = '-';
const BRANCH = 'main';
const ORIGIN = 'https://alhlooalhloo9-ship-it.github.io';

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', ORIGIN);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
}

function codeOk(given) {
  const expected = process.env.HAREM_ADMIN_CODE || '';
  if (!expected || !given) return false;
  const a = crypto.createHash('sha256').update(String(given)).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

async function gh(path, opts = {}) {
  const r = await fetch('https://api.github.com' + path, {
    ...opts,
    headers: {
      Authorization: 'Bearer ' + process.env.HAREM_GITHUB_TOKEN,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'harem-publish',
      ...(opts.headers || {}),
    },
    signal: AbortSignal.timeout(30000),
  });
  if (!r.ok) throw new Error('GitHub ' + r.status + ' on ' + path.split('?')[0]);
  return r.json();
}

async function readJson(tree, path) {
  const item = tree.find((t) => t.path === path);
  if (!item) return null;
  const blob = await gh(`/repos/${OWNER}/${REPO}/git/blobs/${item.sha}`);
  return JSON.parse(Buffer.from(blob.content, 'base64').toString('utf8'));
}

// تحويل محتوى ملف تجريبي ليعمل من الجذر
function toRoot(text, rootCache) {
  return text
    .replaceAll('../rates.json', 'rates.json')
    .replaceAll('../deaths.json', 'deaths.json')
    .replaceAll('../weather-source.json', 'weather-source.json')
    .replaceAll('../app-version-beta.json', 'app-version.json')
    .replace(/<div[^>]*>🧪 تجريبي<\/div>/g, '')
    .replace(/khadamat-harem-beta-v\d+/g, rootCache);
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  const configured = Boolean(
    process.env.HAREM_ADMIN_CODE && process.env.HAREM_GITHUB_TOKEN
  );

  if (req.method === 'GET') {
    // حالة فقط، بلا أسرار: هل الخدمة مهيأة، وما النسختان الحاليتان
    try {
      const [pub, beta] = await Promise.all([
        fetch(ORIGIN + '/-/app-version.json?t=' + Date.now(), { cache: 'no-store' }).then((r) => r.json()),
        fetch(ORIGIN + '/-/app-version-beta.json?t=' + Date.now(), { cache: 'no-store' }).then((r) => r.json()),
      ]);
      return res.status(200).json({
        configured,
        publicVersion: pub.versionName,
        betaVersion: beta.versionName,
      });
    } catch (e) {
      return res.status(200).json({ configured });
    }
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!configured) {
    return res.status(503).json({
      error: 'خدمة النشر غير مهيأة بعد على الخادم (متغيرات البيئة ناقصة). لم يُنشر شيء.',
    });
  }
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  if (!codeOk(body.code)) {
    await new Promise((r) => setTimeout(r, 1200)); // إبطاء التخمين
    return res.status(401).json({ error: 'الرمز غير صحيح. لم يُنشر شيء.' });
  }

  try {
    const ref = await gh(`/repos/${OWNER}/${REPO}/git/ref/heads/${BRANCH}`);
    const headSha = ref.object.sha;
    const headCommit = await gh(`/repos/${OWNER}/${REPO}/git/commits/${headSha}`);
    const treeData = await gh(
      `/repos/${OWNER}/${REPO}/git/trees/${headCommit.tree.sha}?recursive=1`
    );
    const tree = treeData.tree.filter((t) => t.type === 'blob');

    const betaVer = await readJson(tree, 'app-version-beta.json');
    const pubVer = await readJson(tree, 'app-version.json');
    if (!betaVer) throw new Error('لا يوجد ملف نسخة تجريبية');
    if (body.confirmVersion && body.confirmVersion !== betaVer.versionName) {
      return res.status(409).json({
        error:
          'النسخة التجريبية تغيّرت منذ فتحت الصفحة (صارت ' +
          betaVer.versionName +
          '). حدّث الصفحة وراجع قبل النشر. لم يُنشر شيء.',
      });
    }
    if (pubVer && pubVer.versionCode >= betaVer.versionCode) {
      return res.status(200).json({
        ok: true,
        already: true,
        message:
          'النسخة ' + pubVer.versionName + ' منشورة للعامة أصلاً، لا يوجد أحدث منها تجريبياً.',
        publicVersion: pubVer.versionName,
        betaVersion: betaVer.versionName,
      });
    }

    // كاش Service Worker العام التالي
    const rootSw = tree.find((t) => t.path === 'app-sw.js');
    let rootCache = 'khadamat-harem-v40';
    let swNum = 40;
    if (rootSw) {
      const blob = await gh(`/repos/${OWNER}/${REPO}/git/blobs/${rootSw.sha}`);
      const m = Buffer.from(blob.content, 'base64')
        .toString('utf8')
        .match(/khadamat-harem-v(\d+)/);
      if (m) {
        swNum = parseInt(m[1], 10) + 1;
        rootCache = 'khadamat-harem-v' + swNum;
      }
    }

    const newTree = [];
    const betaFiles = tree.filter((t) => t.path.startsWith('beta/'));
    for (const f of betaFiles) {
      const blob = await gh(`/repos/${OWNER}/${REPO}/git/blobs/${f.sha}`);
      const text = Buffer.from(blob.content, 'base64').toString('utf8');
      const out = toRoot(text, rootCache);
      const created = await gh(`/repos/${OWNER}/${REPO}/git/blobs`, {
        method: 'POST',
        body: JSON.stringify({ content: out, encoding: 'utf-8' }),
      });
      newTree.push({
        path: f.path.slice('beta/'.length),
        mode: '100644',
        type: 'blob',
        sha: created.sha,
      });
    }

    // ملف النسخة العامة من التجريبي
    const notes =
      betaVer.notes && !/تجريبي/.test(betaVer.notes)
        ? betaVer.notes
        : '• تحديث جديد لخدمات حارم.';
    const pubJson = JSON.stringify(
      {
        versionCode: betaVer.versionCode,
        versionName: betaVer.versionName,
        notes,
        apkB64: 'harem-services.apk.b64',
      },
      null,
      1
    );
    const pubBlob = await gh(`/repos/${OWNER}/${REPO}/git/blobs`, {
      method: 'POST',
      body: JSON.stringify({ content: pubJson, encoding: 'utf-8' }),
    });
    newTree.push({ path: 'app-version.json', mode: '100644', type: 'blob', sha: pubBlob.sha });

    // حمولة APK العامة من التجريبية (نفس الملف، بلا إعادة ترميز)
    const betaB64 = tree.find((t) => t.path === 'harem-services-beta.apk.b64');
    if (!betaB64) throw new Error('لا توجد حمولة APK تجريبية');
    newTree.push({
      path: 'harem-services.apk.b64',
      mode: '100644',
      type: 'blob',
      sha: betaB64.sha,
    });

    // رفع رقم استيراد Service Worker حتى يُكتشف التحديث
    const worker =
      'importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");\n' +
      'importScripts("./app-sw.js?v=' + swNum + '");\n';
    const workerBlob = await gh(`/repos/${OWNER}/${REPO}/git/blobs`, {
      method: 'POST',
      body: JSON.stringify({ content: worker, encoding: 'utf-8' }),
    });
    newTree.push({
      path: 'OneSignalSDKWorker.js',
      mode: '100644',
      type: 'blob',
      sha: workerBlob.sha,
    });

    const newTreeObj = await gh(`/repos/${OWNER}/${REPO}/git/trees`, {
      method: 'POST',
      body: JSON.stringify({ base_tree: headCommit.tree.sha, tree: newTree }),
    });
    const commit = await gh(`/repos/${OWNER}/${REPO}/git/commits`, {
      method: 'POST',
      body: JSON.stringify({
        message:
          'نشر خدمات حارم ' + betaVer.versionName + ' للعامة بضغطة الأدمن من صفحة الإحصائيات',
        tree: newTreeObj.sha,
        parents: [headSha],
      }),
    });
    await gh(`/repos/${OWNER}/${REPO}/git/refs/heads/${BRANCH}`, {
      method: 'PATCH',
      body: JSON.stringify({ sha: commit.sha }),
    });

    return res.status(200).json({
      ok: true,
      message:
        'تم نشر النسخة ' +
        betaVer.versionName +
        ' للعامة ✅ سيظهر حوار التحديث عند المستخدمين عند فتح التطبيق (قد يحتاج الموقع دقائق للانتشار).',
      publicVersion: betaVer.versionName,
      betaVersion: betaVer.versionName,
      commit: commit.sha,
    });
  } catch (e) {
    return res.status(502).json({
      error: 'فشل النشر: ' + (e.message || 'خطأ غير معروف') + '. لم يتغير شيء عند العامة.',
    });
  }
}
