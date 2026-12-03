/* Shared browser client. The publishable key is public by design; RLS is the security boundary. */
(()=>{
 'use strict';
 const SUPABASE_URL='https://puurrfubmdmurfzpbehq.supabase.co';
 const SUPABASE_PUBLISHABLE_KEY='sb_publishable__rNUCOcJMvultI_VX5pHxw_Uj-Gsc6D';
 if(!window.supabase||typeof window.supabase.createClient!=='function'){
  window.dispatchEvent(new CustomEvent('rasyastore:supabase-error',{detail:{message:'SDK Supabase tidak tersedia.'}}));
  const status=document.getElementById('rsCloudStatus');
  if(status){status.dataset.state='error';const text=document.getElementById('rsCloudStatusText');if(text)text.textContent='Library cloud gagal dimuat'}
  return;
 }
 const client=window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{
  auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true},
  realtime:{params:{eventsPerSecond:10}}
 });
 const api={
  client,
  async getProducts(){const {data,error}=await client.from('products').select('*').eq('is_active',true).order('sort_order',{ascending:true}).order('created_at',{ascending:false}).limit(100);if(error)throw error;return data||[]},
  async getProductImageUrls(paths){if(!Array.isArray(paths)||!paths.length)return[];const {data,error}=await client.storage.from('product-media').createSignedUrls(paths,3600);if(error)throw error;return(data||[]).filter(file=>file.signedUrl).map(file=>({path:file.path,url:file.signedUrl}))},
  async getTestimonials(){
   const {data,error}=await client.from('testimonials').select('*');
   if(error)throw error;
   return (data||[])
    .filter(item=>item.verification_status==='verified'&&item.transaction_status==='success')
    .sort((a,b)=>{
     const orderDiff=(Number(a.display_order)||0)-(Number(b.display_order)||0);
     if(orderDiff)return orderDiff;
     return new Date(b.created_at||0).getTime()-new Date(a.created_at||0).getTime();
    });
  },
  async getTestimonialImageUrls(paths){if(!Array.isArray(paths)||!paths.length)return[];const {data,error}=await client.storage.from('testimonial-media').createSignedUrls(paths,300);if(error)throw error;return(data||[]).filter(file=>file.signedUrl).map(file=>({path:file.path,url:file.signedUrl}))},
  async getAnnouncements(){const now=new Date().toISOString();const {data,error}=await client.from('announcements').select('*').eq('is_published',true).or(`starts_at.is.null,starts_at.lte.${now}`).or(`ends_at.is.null,ends_at.gte.${now}`).order('created_at',{ascending:false});if(error)throw error;return data||[]},
  async getBanners(){const {data,error}=await client.from('banners').select('*').eq('is_active',true).order('sort_order',{ascending:true});if(error)throw error;return data||[]},
  async getBannerImageUrls(paths){if(!Array.isArray(paths)||!paths.length)return[];const {data,error}=await client.storage.from('banner-media').createSignedUrls(paths,3600);if(error)throw error;return(data||[]).filter(file=>file.signedUrl).map(file=>({path:file.path,url:file.signedUrl}))},
  async createOrder(order){const {data,error}=await client.functions.invoke('create-order',{body:order});if(error)throw error;return data},
  async getSession(){const {data,error}=await client.auth.getSession();if(error)throw error;return data.session},
  async signIn(email,password){const {data,error}=await client.auth.signInWithPassword({email,password});if(error)throw error;return data.session},
  async setSession(tokens){const {data,error}=await client.auth.setSession(tokens);if(error)throw error;return data.session},
  async signOut(){const {error}=await client.auth.signOut();if(error)throw error},
  async getAdminRole(userId){const {data,error}=await client.from('admin_roles').select('role,is_active').eq('user_id',userId).eq('is_active',true).maybeSingle();if(error)throw error;return data},
  subscribe(onChange){const channel=client.channel('rasyastore-live-content').on('postgres_changes',{event:'*',schema:'public',table:'products'},p=>onChange?.('products',p)).on('postgres_changes',{event:'*',schema:'public',table:'testimonials'},p=>onChange?.('testimonials',p)).on('postgres_changes',{event:'*',schema:'public',table:'orders'},p=>onChange?.('orders',p)).on('postgres_changes',{event:'*',schema:'public',table:'announcements'},p=>onChange?.('announcements',p)).on('postgres_changes',{event:'*',schema:'public',table:'banners'},p=>onChange?.('banners',p)).subscribe();return ()=>client.removeChannel(channel)}
 };
 window.RasyaSupabase=api;
 window.dispatchEvent(new CustomEvent('rasyastore:supabase-ready',{detail:{client,api}}));
 const status=document.getElementById('rsCloudStatus'),statusText=document.getElementById('rsCloudStatusText');
 const setStatus=(state,label)=>{if(status){status.dataset.state=state;if(statusText)statusText.textContent=label}};
 const check=async()=>{
  if(!status)return;
  setStatus('checking','Mengecek koneksi cloud…');
  try{const {error}=await client.from('products').select('id').limit(1);if(error)throw error;setStatus('connected','Katalog database terhubung');window.dispatchEvent(new CustomEvent('rasyastore:cloud-connected'))}
  catch(error){console.error('[RasyaStore] Pemeriksaan Supabase gagal:',error);setStatus('error','Cloud belum siap — cek tabel/RLS');window.dispatchEvent(new CustomEvent('rasyastore:cloud-error',{detail:{message:error.message,code:error.code}}))}
 };
 if(status){check();window.addEventListener('online',check);api.subscribe(table=>window.dispatchEvent(new CustomEvent('rasyastore:cloud-change',{detail:{table}})))}
})();
