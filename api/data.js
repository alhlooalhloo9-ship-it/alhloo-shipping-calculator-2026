import {requireAuth} from './_lib/auth.js';
import {getDb} from './_lib/db.js';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 const user=requireAuth(req,res); if(!user)return;
 try{
  const db=await getDb(); const col=db.collection('users');
  // Keep the existing cloud data owner stable when the login username changes.
  const dataOwner='Alhloo1988';
  if(req.method==='GET'){
   const doc=await col.findOne({_id:dataOwner});
   return res.status(200).json({services:doc?.services||[],transactions:doc?.transactions||[],deletedTransactions:doc?.deletedTransactions||[],updatedAt:doc?.updatedAt||null});
  }
  if(req.method==='PUT'){
   const body=req.body||{};
   if(!Array.isArray(body.services)||!Array.isArray(body.transactions)||(body.deletedTransactions!==undefined&&!Array.isArray(body.deletedTransactions))) return res.status(400).json({error:'بيانات غير صالحة'});
   if(JSON.stringify(body).length>8_000_000) return res.status(413).json({error:'حجم البيانات كبير جداً'});
   const update={$set:{services:body.services,transactions:body.transactions,updatedAt:new Date()}};
   if(Array.isArray(body.deletedTransactions))update.$set.deletedTransactions=[...new Set(body.deletedTransactions.map(String))];
   await col.updateOne({_id:dataOwner},update,{upsert:false});
   return res.status(200).json({ok:true,updatedAt:new Date().toISOString()});
  }
  res.setHeader('Allow','GET, PUT'); return res.status(405).json({error:'Method not allowed'});
 }catch(e){console.error('CoinShipping API error',e);return res.status(500).json({error:'تعذّر الاتصال بقاعدة البيانات'});}
}
