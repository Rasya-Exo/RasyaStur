(()=>{
 'use strict';
 const form=document.getElementById('adminLoginForm');
 if(!form)return;
 const status=document.getElementById('adminLoginStatus'),button=document.getElementById('adminLoginButton');
 const say=(message,success=false)=>{status.textContent=message;status.classList.toggle('success',success)};
 const cloud=window.RasyaSupabase;
 if(!cloud){say('Koneksi login belum siap. Periksa koneksi internet lalu muat ulang.');button.disabled=true;return}
 const verifyAndContinue=async session=>{
  if(!session)return false;
  const role=await cloud.getAdminRole(session.user.id);
  if(!role||!['admin','super_admin'].includes(role.role))return false;
  window.location.replace('dashboard.html');return true;
 };
 cloud.getSession().then(async session=>{try{if(session&&!await verifyAndContinue(session))say('Sesi aktif ini belum memiliki peran admin.')}catch(error){say('Pemeriksaan peran admin belum siap. Dashboard tetap terkunci.');console.warn('[RasyaStore] Pemeriksaan peran admin belum tersedia:',error.message)}});
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  const username=form.elements.username.value.trim(),password=form.elements.password.value;
  if(!username||!password){say('Isi username dan password terlebih dahulu.');return}
  button.disabled=true;say('Memeriksa akun…',true);
  try{
   const response=await fetch('/api/admin-login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,password})});
   let result;try{result=await response.json()}catch{result={}}
   if(!response.ok){const loginError=new Error(result.error||'Login username belum dapat diproses.');loginError.status=response.status;throw loginError}
   const session=await cloud.setSession({access_token:result.access_token,refresh_token:result.refresh_token});
   if(!await verifyAndContinue(session)){
    await cloud.signOut();
    say('Akun berhasil masuk, tetapi belum memiliki peran admin yang aktif.');
   }
  }catch(error){
   await cloud.signOut().catch(()=>{});
   const missingRole=error.code==='42P01'||error.code==='PGRST205';
   say(missingRole?'Tabel peran admin belum disiapkan. Login admin belum dapat digunakan.':(error.message||'Username/password salah atau hak admin belum dapat diverifikasi.'));
   if(error.status>=500)console.warn('[RasyaStore] Login admin belum tersedia:',error.message);
  }finally{button.disabled=false}
 });
})();
