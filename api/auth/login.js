import {verifyPassword,setSession} from '../_lib/auth.js';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Method not allowed'});}
 const {username,password}=req.body||{};
 if(typeof username!=='string'||typeof password!=='string'||username!==(process.env.AUTH_USERNAME||'').trim()||!verifyPassword(password)){
  return res.status(401).json({error:'اسم المستخدم أو كلمة المرور غير صحيحة'});
 }
 setSession(res,username);
 return res.status(200).json({ok:true});
}
