import crypto from 'node:crypto';

function cookieOptions() {
  return 'Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000';
}
function sign(value) {
  return crypto.createHmac('sha256', process.env.SESSION_SECRET).update(value).digest('base64url');
}
export function setSession(res, username) {
  const payload = Buffer.from(JSON.stringify({u:username, exp:Date.now()+365*24*60*60*1000})).toString('base64url');
  const token = payload + '.' + sign(payload);
  res.setHeader('Set-Cookie', 'coin_session='+token+'; '+cookieOptions());
}
export function clearSession(res) {
  res.setHeader('Set-Cookie','coin_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0');
}
export function requireAuth(req,res) {
  const raw = req.headers.cookie || '';
  const token = raw.split(';').map(x=>x.trim()).find(x=>x.startsWith('coin_session='))?.slice(13);
  if (!token || !process.env.SESSION_SECRET) { res.status(401).json({error:'يلزم تسجيل الدخول'}); return null; }
  const parts=token.split('.');
  if(parts.length!==2) { res.status(401).json({error:'جلسة غير صالحة'}); return null; }
  const expected=sign(parts[0]);
  const a=Buffer.from(parts[1]), b=Buffer.from(expected);
  if(a.length!==b.length || !crypto.timingSafeEqual(a,b)) { res.status(401).json({error:'جلسة غير صالحة'}); return null; }
  try {
    const data=JSON.parse(Buffer.from(parts[0],'base64url').toString());
    if(data.exp<Date.now() || data.u!==process.env.AUTH_USERNAME) throw new Error('expired');
    return data.u;
  } catch { res.status(401).json({error:'انتهت الجلسة، سجّل الدخول مجدداً'}); return null; }
}
export function verifyPassword(password) {
  const [scheme, rounds, salt, expected] = (process.env.AUTH_PASSWORD_HASH||'').trim().split(/[$:]/);
  if(scheme!=='pbkdf2' || !rounds || !salt || !expected) return false;
  const actual=crypto.pbkdf2Sync(password,Buffer.from(salt,'base64'),Number(rounds),32,'sha256');
  const wanted=Buffer.from(expected,'base64');
  return actual.length===wanted.length && crypto.timingSafeEqual(actual,wanted);
}
