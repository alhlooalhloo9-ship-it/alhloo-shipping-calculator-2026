import {requireAuth} from '../_lib/auth.js';
export default function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'Method not allowed'});}
 const user=requireAuth(req,res); if(!user)return;
 return res.status(200).json({ok:true,username:user});
}
