// Qadvix AI - app.js - كامل - فصحى - احترافي - نسخة مصححة
const API_BASE = window.API_BASE || 'https://sellora-ai-api.mohosamazx3.workers.dev';
const SITE_URL = window.SITE_URL || 'https://qadvix-ai.pages.dev';

// ================= أدوات عامة =================
function getUserId(){
  const token = localStorage.getItem('token') || localStorage.getItem('sellora_token') || '';
  if(!token) return 'guest';
  try{
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.email || payload.sub || 'guest';
  }catch(e){ return 'guest'; }
}
function saveToDevice(key, value){
  const userId = getUserId();
  try{ localStorage.setItem(`sellora_${userId}_${key}`, typeof value === 'string' ? value : JSON.stringify(value)); }catch(e){}
}
function getFromDevice(key, def){
  try{
    const v = localStorage.getItem(`sellora_${getUserId()}_${key}`);
    if(v == null) return def;
    try{ return JSON.parse(v); }catch(e){ return v; }
  }catch(e){ return def; }
}
function saveLoginData(user, token){
  if(!user) return;
  saveToDevice('login', { token, email: user.email, name: user.name, pic: user.pic || user.picture || '', lastLogin: Date.now() });
  saveToDevice('profile', { name: user.name, email: user.email, pic: user.pic || user.picture || '', phone: user.phone || '', shopName: user.shopName || '' });
}
function getToken(){ return localStorage.getItem('token') || localStorage.getItem('sellora_token') || ''; }
function setToken(t){ localStorage.setItem('token', t); localStorage.setItem('sellora_token', t); }

// ================= التنقل بين الصفحات =================
function showView(id){
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  const el = document.getElementById('view-' + id);
  if(el) el.classList.add('active');
  window.scrollTo({top:0, behavior:'smooth'});
  toggleMenuOff();
}
function goHome(){
  const t = getToken();
  if(t){ showView('home'); updateHomeUI(); }
  else { showView('landing'); }
}
function goLanding(){ showView('landing'); }
function goCreateAd(){
  const t = getToken();
  if(!t && localStorage.getItem('sellora_trial_used') === '1'){
    const box = document.getElementById('trialDoneBox');
    if(box) box.style.display = 'block';
    showView('create-ad');
    return;
  }
  showView('create-ad');
  const trialMsg = document.getElementById('trialMsg');
  if(trialMsg) trialMsg.style.display = t ? 'none' : 'block';
  updateQuotaUI();
}
function showForm(){ goCreateAd(); }
function backFromCreate(){ goHome(); }
function goMyAds(){
  showView('my-ads');
  renderMyAds();
  if(typeof switchMyAdsTab === 'function') switchMyAdsTab('text');
}
function goToAccount(){
  const t = getToken();
  if(!t){ openLoginModal(); return; }
  location.href = SITE_URL + '/dash.html';
}
async function goToStudio(adDate){
  if(!adDate) adDate = window.currentAdDateForImage || window.lastCreatedAdDate;
  if(!adDate){ alert('يرجى إنشاء الإعلان أولاً'); return; }
  if(getImageCredits() <= 0){ openOfferModal(); return; }
  window.location.href = SITE_URL + `/image-studio.html?adDate=${adDate}`;
}
function goToStudioFromResult(){ goToStudio(window.lastCreatedAdDate || window.currentAdDateForImage); }
function goToStudioFromDetail(){ goToStudio(window.currentAdDateForImage); }

// ================= القائمة الجانبية =================
function toggleMenu(){
  const d = document.getElementById('drawer');
  if(!d) return;
  const isOpen = d.classList.contains('show');
  if(isOpen){ d.classList.remove('show'); }
  else { updateDrawerUI(); d.classList.add('show'); }
}
function toggleMenuOff(){
  const d = document.getElementById('drawer');
  if(d) d.classList.remove('show');
}
function updateDrawerUI(){
  const t = getToken();
  const loginBtn = document.getElementById('sideLoginBtn');
  const logoutBtn = document.getElementById('sideLogoutBtn');
  const nameEl = document.getElementById('drawerName');
  const emailEl = document.getElementById('drawerEmail');
  const avatarEl = document.getElementById('drawerAvatar');
  const headerAvatar = document.getElementById('headerAvatar');
  const loginTop = document.getElementById('loginBtnTop');
  if(t){
    const login = getFromDevice('login', null);
    const profile = getFromDevice('profile', null);
    const name = (profile && profile.name) || (login && login.name) || 'مستخدم Qadvix AI';
    const email = (login && login.email) || '';
    const pic = (profile && profile.pic) || (login && login.pic) || '';
    if(nameEl) nameEl.textContent = name;
    if(emailEl) emailEl.textContent = email;
    if(avatarEl) avatarEl.src = pic || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(name);
    if(headerAvatar){ headerAvatar.src = pic || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(name); headerAvatar.style.display = 'block'; }
    if(loginBtn) loginBtn.style.display = 'none';
    if(logoutBtn) logoutBtn.style.display = 'block';
    if(loginTop) loginTop.style.display = 'none';
  } else {
    if(nameEl) nameEl.textContent = 'ضيف - Qadvix AI';
    if(emailEl) emailEl.textContent = 'سجّل للمتابعة مجاناً';
    if(avatarEl) avatarEl.src = 'https://ui-avatars.com/api/?name=Guest';
    if(headerAvatar) headerAvatar.style.display = 'none';
    if(loginBtn) loginBtn.style.display = 'block';
    if(logoutBtn) logoutBtn.style.display = 'none';
    if(loginTop) loginTop.style.display = 'block';
  }
}

// ================= تسجيل الدخول - مصحح =================
function openLoginModal(){
  const m = document.getElementById('loginModal');
  if(m) m.classList.add('show');
}
function closeLoginModal(){
  const m = document.getElementById('loginModal');
  if(m) m.classList.remove('show');
}

// ✅ الإصلاح 1: نرسل توكن Google للسيرفر ونستبدله بتوكن السيرفر
async function onGoogleLogin(response){
  try{
    const res = await fetch(API_BASE + '/api/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: response.credential })
    });
    const data = await res.json();
    if(!data.token) throw new Error('فشل التحقق من حساب Google');

    const user = { email: data.user.email, name: data.user.name, pic: data.user.pic || data.user.picture || '', picture: data.user.pic || data.user.picture || '' };
    setToken(data.token);

    const existingBeforeSave = getFromDevice('profile', null);
    const isNewUser = !existingBeforeSave || !existingBeforeSave.name;
    saveLoginData(user, data.token);
    closeLoginModal();
    if(isNewUser){
      document.getElementById('accName').value = user.name || '';
      document.getElementById('accEmail').value = user.email || '';
      const av = document.getElementById('accAvatarCreate') || document.getElementById('accAvatar');
      if(av) av.src = user.pic || '';
      showView('create-account');
    } else {
      goHome();
      updateDrawerUI();
      updateHomeUI();
    }
  }catch(e){ alert('فشل تسجيل الدخول - حاول مرة أخرى'); }
}
function previewPic(e){
  const f = e.target.files[0];
  if(!f) return;
  const rd = new FileReader();
  rd.onload = () => { const el = document.getElementById('accAvatarCreate') || document.getElementById('accAvatar'); if(el) el.src = rd.result; };
  rd.readAsDataURL(f);
}
function previewEditPic(e){
  const f = e.target.files[0];
  if(!f) return;
  const rd = new FileReader();
  rd.onload = () => { document.getElementById('editAvatar').src = rd.result; };
  rd.readAsDataURL(f);
}
function finishCreateAccount(){
  const name = document.getElementById('accName').value.trim();
  const email = document.getElementById('accEmail').value.trim();
  const picEl = document.getElementById('accAvatarCreate') || document.getElementById('accAvatar');
  const pic = picEl ? picEl.src : '';
  if(!name){ alert('يرجى إدخال اسمك'); return; }
  const t = getToken();
  saveToDevice('profile', { name, email, pic, phone:'', shopName:'' });
  const oldLogin = getFromDevice('login', null);
  saveToDevice('login', { token: t, email, name, pic, lastLogin: Date.now(), firstLogin: (oldLogin && oldLogin.firstLogin) || Date.now() });
  goHome();
  updateDrawerUI();
}
function saveProfileEdit(){
  const name = document.getElementById('editName').value.trim();
  if(!name){ alert('يرجى إدخال اسمك'); return; }
  const pic = document.getElementById('editAvatar').src;
  const email = document.getElementById('editEmail').value;
  saveToDevice('profile', { name, email, pic, phone:'', shopName:'' });
  const oldLogin = getFromDevice('login', null);
  saveToDevice('login', { token: getToken(), email, name, pic, lastLogin: Date.now(), firstLogin: (oldLogin && oldLogin.firstLogin) || Date.now() });
  alert('تم حفظ التعديل ✅');
  goHome();
}
function logout(){
  localStorage.removeItem('sellora_token');
  localStorage.removeItem('token');
  localStorage.removeItem('tajer_token');
  localStorage.removeItem('jwt');
  location.href = SITE_URL + '/';
}

// ================= الرئيسية و الحصة =================
function updateHomeUI(){
  const t = getToken();
  const login = getFromDevice('login', null);
  const profile = getFromDevice('profile', null);
  const name = (profile && profile.name) || (login && login.name) || 'صديقي';
  const welcome = document.getElementById('welcomeText');
  if(welcome) welcome.textContent = 'مرحباً بك ' + name;
  updateQuotaUI();
  updateCreditsUI();
  updateDrawerUI();
}
function updateQuotaUI(){
  const today = new Date().toISOString().slice(0,10);
  const used = getFromDevice('quota_' + today, 0);
  const usedNum = typeof used === 'number' ? used : parseInt(used || '0');
  const left = Math.max(0, 10 - usedNum);
  const q = document.getElementById('quota');
  if(q) q.textContent = 'المتبقي لك ' + left + ' إعلان اليوم';
  const q2 = document.getElementById('quotaText');
  if(q2) q2.textContent = 'المتبقي لك ' + left + ' إعلان';
  const userInfo = document.getElementById('userInfo');
  if(userInfo){
    const t = getToken();
    userInfo.textContent = t ? 'مسجّل - 10 إعلانات يومياً مجاناً' : 'تجربة مجانية - لمرة واحدة فقط';
  }
}
function incrementQuota(){
  const today = new Date().toISOString().slice(0,10);
  const used = getFromDevice('quota_' + today, 0);
  const n = (typeof used === 'number' ? used : parseInt(used || '0')) + 1;
  saveToDevice('quota_' + today, n);
  updateQuotaUI();
}

// ================= رصيد الصور و العرض =================
function getCreditsKey(){ return `sellora_${getUserId()}_image_credits`; }
function getImageCredits(){
  try{
    const v = localStorage.getItem(getCreditsKey());
    if(v !== null) return parseInt(v) || 0;
  }catch(e){}
  const t = getToken();
  return t ? 1 : 0;
}
function setImageCredits(n){
  try{ localStorage.setItem(getCreditsKey(), String(n)); }catch(e){}
  saveToDevice('imageCredits', n);
  updateCreditsUI();
}
function updateCreditsUI(){
  const c = getImageCredits();
  const a = document.getElementById('imageCreditsCount');
  if(a) a.textContent = c;
  const b = document.getElementById('homeImageCreditsCount');
  if(b) b.textContent = c;
  const bar = document.getElementById('imageCreditsBar');
  if(bar) bar.style.display = 'block';
}
function applyRewardFromURL(){
  try{
    const params = new URLSearchParams(location.search);
    const r = params.get('reward');
    if(!r) return;
    const amount = parseInt(r) || 0;
    if(amount > 0){
      setImageCredits(getImageCredits() + amount);
      alert('تمت إضافة هديتك ✅ - ' + amount + ' صور مجاناً');
    }
    params.delete('reward');
    const qs = params.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
  }catch(e){}
}
function openOfferModal(){
  const t = getToken();
  if(!t){ openLoginModal(); return; }
  const m = document.getElementById('offerModal');
  if(m) m.classList.add('show');
}
function closeOfferModal(){
  const m = document.getElementById('offerModal');
  if(m) m.classList.remove('show');
}
async function openAdswedOffers(){
  const token = getToken();
  if(!token){ openLoginModal(); return; }
  let offerUrl = window.ADSWED_OFFER_URL;
  try{
    const res = await fetch(API_BASE + '/api/offerwall/url', { headers: { Authorization: 'Bearer ' + token } });
    const data = await res.json();
    if(data && data.url) offerUrl = data.url;
  }catch(e){}
  if(!offerUrl || offerUrl.includes('your-adswedmedia-offerwall-link')){ alert('رابط العرض غير جاهز حالياً - حاول بعد قليل'); return; }
  window.open(offerUrl, '_blank');
  closeOfferModal();
}

// ================= التحقق من الخانات =================
function clearFieldErrors(){
  document.querySelectorAll('#adForm .field-error-msg').forEach(el => el.remove());
  document.querySelectorAll('#adForm .field-error').forEach(el => el.classList.remove('field-error'));
}
function showFieldError(inputEl, labelText){
  if(!inputEl) return;
  inputEl.classList.add('field-error');
  const next = inputEl.nextElementSibling;
  if(next && next.classList.contains('field-error-msg')) next.remove();
  const msg = document.createElement('div');
  msg.className = 'field-error-msg';
  msg.textContent = labelText + ' مطلوب';
  inputEl.insertAdjacentElement('afterend', msg);
}
function validateRequired(){
  clearFieldErrors();
  let firstError = null;
  const checks = [
    { id:'product', label:'اسم المنتج' },
    { id:'productFeatures', label:'وصف المنتج' },
    { id:'country', label:'الدولة' },
    { id:'dialect', label:'اللهجة' },
    { id:'category', label:'التصنيف' },
    { id:'length', label:'طول الإعلان' },
    { id:'shopName', label:'اسم المتجر' },
  ];
  for(const c of checks){
    const el = document.getElementById(c.id);
    if(!el) continue;
    const val = (el.value || '').trim();
    if(!val){
      showFieldError(el, c.label);
      if(!firstError) firstError = el;
    }
  }
  if(firstError){
    firstError.scrollIntoView({ behavior:'smooth', block:'center' });
    firstError.focus();
    return false;
  }
  return true;
}

// ================= جمع بيانات الفورم =================
function collectFormData(){
  return {
    product: document.getElementById('product')?.value.trim() || '',
    productFeatures: document.getElementById('productFeatures')?.value.trim() || '',
    country: document.getElementById('country')?.value || '',
    dialect: document.getElementById('dialect')?.value || '',
    city: document.getElementById('city')?.value.trim() || '',
    category: document.getElementById('category')?.value || '',
    price: document.getElementById('price')?.value.trim() || '',
    delivery: document.getElementById('delivery')?.value.trim() || '',
    pickupMethod: document.getElementById('pickupMethod')?.value || '',
    whatsapp: document.getElementById('whatsapp')?.value.trim() || '',
    length: document.getElementById('length')?.value || '',
    platform: document.getElementById('platform')?.value || 'جميع المنصات',
    shopName: document.getElementById('shopName')?.value.trim() || '',
    offer: document.getElementById('offer')?.value.trim() || '',
    audience: document.getElementById('audience')?.value || 'الجميع',
    tone: document.getElementById('tone')?.value || 'حماسية',
    pageLink: document.getElementById('pageLink')?.value.trim() || '',
    hasImage: document.getElementById('hasImage')?.value || 'أرغب في إنشاء صورة للإعلان',
    serviceLink: document.getElementById('serviceLink')?.value.trim() || '',
  };
}
function fillFormFromAd(ad){
  if(!ad) return;
  const p = ad.payload || ad;
  const set = (id, val) => { const el = document.getElementById(id); if(el && val) el.value = val; };
  set('product', p.product);
  set('productFeatures', p.productFeatures);
  set('country', p.country);
  set('dialect', p.dialect);
  set('city', p.city);
  set('category', p.category);
  set('price', p.price);
  set('delivery', p.delivery);
  set('pickupMethod', p.pickupMethod);
  set('whatsapp', p.whatsapp);
  set('length', p.length);
  set('platform', p.platform);
  set('shopName', p.shopName);
  set('offer', p.offer);
  set('audience', p.audience);
  set('tone', p.tone);
  set('pageLink', p.pageLink);
  set('hasImage', p.hasImage);
  set('serviceLink', p.serviceLink);
}

// ================= إنشاء الإعلان - مصحح =================
let isGenerating = false;
async function submitCreate(e){
  if(e) e.preventDefault();
  if(isGenerating) return;
  if(!validateRequired()) return;
  const data = collectFormData();
  const token = getToken();
  const isGuest = !token;
  if(isGuest && localStorage.getItem('sellora_trial_used') === '1'){
    const box = document.getElementById('trialDoneBox');
    if(box) box.style.display = 'block';
    return;
  }
  if(!isGuest){
    const today = new Date().toISOString().slice(0,10);
    const used = getFromDevice('quota_' + today, 0);
    const usedNum = typeof used === 'number' ? used : parseInt(used || '0');
    if(usedNum >= 10){ alert('وصلت إلى الحد اليومي - 10 إعلانات - حاول غداً'); return; }
  }
  isGenerating = true;
  const btn = document.getElementById('createBtn');
  const oldText = btn ? btn.textContent : '';
  if(btn){ btn.disabled = true; btn.textContent = 'جارٍ التوليد...'; }
  const resultBox = document.getElementById('result');
  const adResultText = document.getElementById('adResultText');
  const generatingText = document.getElementById('generatingText');
  if(resultBox) resultBox.style.display = 'block';
  if(resultBox) resultBox.classList.add('generating');
  if(adResultText) adResultText.textContent = '';
  if(generatingText) generatingText.style.display = 'block';
  if(resultBox) resultBox.scrollIntoView({ behavior:'smooth' });
  try{ if(typeof showSocialBarForce === 'function') showSocialBarForce('توليد إعلان'); }catch(e){}
  try{
    const endpoint = isGuest ? '/api/generate-trial' : '/api/generate';
    const res = await fetch(API_BASE + endpoint, {
      method:'POST',
      headers:{ 'Content-Type':'application/json', ...(token ? { Authorization:'Bearer ' + token } : {}) },
      body: JSON.stringify({ ...data, userId: getUserId() })
    });
    const d = await res.json();
    if(d.error) throw new Error(d.error);
    // ✅ الإصلاح 2: السيرفر يرجع adText وليس ad
    const adText = d.adText || d.ad || d.text || d.result || '';
    const imagePrompt = d.imagePrompt || d.prompt || '';
    if(!adText) throw new Error('لم يتم توليد إعلان - حاول مرة أخرى');
    if(adResultText) adResultText.textContent = adText;
    if(generatingText) generatingText.style.display = 'none';
    if(resultBox) resultBox.classList.remove('generating');
    const adTextEl = document.getElementById('adText');
    if(adTextEl) adTextEl.value = adText;
    const imgPromptEl = document.getElementById('imagePrompt');
    if(imgPromptEl) imgPromptEl.value = imagePrompt;
    const date = Date.now();
    window.lastCreatedAdDate = date;
    window.currentAdDateForImage = date;
    const newAd = { product: data.product, date, adText, text: adText, imagePrompt, payload: { ...data, generatedImage:'' } };
    saveAd(newAd);
    if(!isGuest) incrementQuota();
    else localStorage.setItem('sellora_trial_used', '1');
    const recreateBtn = document.getElementById('recreateBtn');
    if(recreateBtn) recreateBtn.style.display = 'block';
  }catch(err){
    if(generatingText) generatingText.style.display = 'none';
    if(resultBox) resultBox.classList.remove('generating');
    if(adResultText) adResultText.textContent = 'فشل التوليد: ' + (err.message || 'حاول مرة أخرى');
    alert('فشل توليد الإعلان: ' + (err.message || ''));
  }finally{
    isGenerating = false;
    if(btn){ btn.disabled = false; btn.textContent = oldText || 'توليد الإعلان'; }
  }
}
async function submitRecreate(){
  if(!validateRequired()) return;
  const data = collectFormData();
  const token = getToken();
  if(isGenerating) return;
  isGenerating = true;
  const btn = document.getElementById('recreateBtn');
  if(btn){ btn.disabled = true; btn.textContent = 'جارٍ إعادة الإنشاء...'; }
  try{
    const res = await fetch(API_BASE + '/api/generate', {
      method:'POST',
      headers:{ 'Content-Type':'application/json', ...(token ? { Authorization:'Bearer ' + token } : {}) },
      body: JSON.stringify({ ...data, recreate: true, userId: getUserId() })
    });
    const d = await res.json();
    if(d.error) throw new Error(d.error);
    // ✅ الإصلاح 2 هنا أيضاً
    const adText = d.adText || d.ad || d.text || d.result || '';
    if(!adText) throw new Error('لم يتم التوليد');
    const adResultText = document.getElementById('adResultText');
    if(adResultText) adResultText.textContent = adText;
    const adTextEl = document.getElementById('adText');
    if(adTextEl) adTextEl.value = adText;
    const imgPromptEl = document.getElementById('imagePrompt');
    if(imgPromptEl) imgPromptEl.value = d.imagePrompt || '';
    const detailText = document.getElementById('detailText');
    if(detailText && document.getElementById('view-ad-detail')?.classList.contains('active')){
      detailText.textContent = adText;
    }
    const date = Date.now();
    window.lastCreatedAdDate = date;
    window.currentAdDateForImage = date;
    saveAd({ product: data.product, date, adText, text: adText, imagePrompt: d.imagePrompt || '', payload: { ...data, generatedImage:'' } });
    alert('تمت إعادة الإنشاء بصيغة أخرى ✅');
  }catch(e){ alert('فشل: ' + (e.message || '')); }
  finally{
    isGenerating = false;
    if(btn){ btn.disabled = false; btn.textContent = 'إعادة إنشاء بصيغة أخرى'; }
  }
}

// ================= حفظ و عرض الإعلانات =================
function getAds(){
  const ads = getFromDevice('ads', []);
  if(Array.isArray(ads)) return ads;
  return [];
}
function saveAds(ads){ saveToDevice('ads', ads); }
function saveAd(ad){
  const ads = getAds();
  ads.unshift(ad);
  saveAds(ads.slice(0, 100));
  window._myAdsCache = ads;
}
function renderMyAds(){
  const list = document.getElementById('myAdsList');
  if(!list) return;
  const ads = getAds();
  window._myAdsCache = ads;
  if(!ads.length){
    list.innerHTML = '<p style="text-align:center;color:#94a3b8;padding:20px">لم تقم بإنشاء أي إعلان بعد<br>اضغط على إنشاء إعلان جديد للبدء</p>';
    return;
  }
  list.innerHTML = ads.map((a, i) => {
    const title = (a.product || 'إعلان').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const dateStr = a.date ? new Date(a.date).toLocaleDateString('ar') : '';
    const isSel = window._selectedAds && window._selectedAds.has(i);
    return `<div class="adItem ${isSel ? 'selected' : ''}" onclick="handleAdClick(event, ${i})">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <b style="font-size:14px">${title}</b>
        <span style="font-size:11px;color:#94a3b8">${dateStr}</span>
      </div>
      <p style="font-size:12.5px;color:#cbd5e1;margin-top:6px;white-space:pre-wrap;max-height:60px;overflow:hidden">${(a.adText || a.text || '').substring(0,120)}...</p>
      <div style="margin-top:8px;display:flex;gap:6px">
        <button onclick="event.stopPropagation();openAd(${i})" style="background:#22c55e!important;padding:6px 12px!important;font-size:12px!important">عرض</button>
        <button onclick="event.stopPropagation();toggleSelectAd(${i})" style="background:#333!important;padding:6px 12px!important;font-size:12px!important">تحديد</button>
      </div>
    </div>`;
  }).join('');
  updateBulkBar();
}
function handleAdClick(e, i){
  if(window._selectMode){ toggleSelectAd(i); return; }
  openAd(i);
}
window._selectedAds = new Set();
window._selectMode = false;
function toggleSelectAd(i){
  if(window._selectedAds.has(i)) window._selectedAds.delete(i);
  else window._selectedAds.add(i);
  window._selectMode = window._selectedAds.size > 0;
  renderMyAds();
}
function updateBulkBar(){
  const bar = document.getElementById('bulkBar');
  const count = document.getElementById('selectedCount');
  if(!bar) return;
  if(window._selectedAds.size > 0){
    bar.style.display = 'flex';
    if(count) count.textContent = window._selectedAds.size + ' محدد';
  } else { bar.style.display = 'none'; }
}
async function deleteSelectedAds(){
  if(!window._selectedAds.size) return;
  const ok = await showConfirmBox('حذف الإعلانات المحددة؟');
  if(!ok) return;
  let ads = getAds();
  ads = ads.filter((_, i) => !window._selectedAds.has(i));
  saveAds(ads);
  window._selectedAds.clear();
  window._selectMode = false;
  renderMyAds();
  alert('تم الحذف ✅');
}
function openAd(i){
  const ads = getAds();
  const ad = ads[i];
  if(!ad) return;
  window._currentAdIndex = i;
  window.currentAdDateForImage = ad.date;
  const title = document.getElementById('detailTitle');
  if(title) title.textContent = ad.product || 'إعلان';
  const detailText = document.getElementById('detailText');
  if(detailText) detailText.textContent = ad.adText || ad.text || '';
  const detailPrompt = document.getElementById('detailImagePrompt');
  if(detailPrompt) detailPrompt.textContent = ad.imagePrompt || (ad.payload && ad.payload.imagePrompt) || '';
  const imgWrap = document.getElementById('detailGeneratedImageWrap');
  const imgEl = document.getElementById('detailGeneratedImage');
  const genImg = (ad.payload && ad.payload.generatedImage) || ad.generatedImage;
  if(genImg && imgWrap && imgEl){ imgEl.src = genImg; imgWrap.style.display = 'block'; }
  else if(imgWrap){ imgWrap.style.display = 'none'; }
  showView('ad-detail');
}
async function deleteCurrentAd(){
  const i = window._currentAdIndex;
  if(i == null) return;
  const ok = await showConfirmBox('حذف هذا الإعلان؟');
  if(!ok) return;
  let ads = getAds();
  ads.splice(i, 1);
  saveAds(ads);
  goMyAds();
}
async function editManual(){
  const detailText = document.getElementById('detailText');
  if(!detailText) return;
  const current = detailText.textContent;
  const edited = await showPromptBox('حرّر إعلانك:', current);
  if(edited !== null && edited.trim()){
    detailText.textContent = edited.trim();
    let ads = getAds();
    const i = window._currentAdIndex;
    if(ads[i]){ ads[i].adText = edited.trim(); ads[i].text = edited.trim(); saveAds(ads); }
    alert('تم التعديل ✅');
  }
}
function editWithAI(){
  const ads = getAds();
  const ad = ads[window._currentAdIndex];
  if(!ad) return;
  fillFormFromAd(ad);
  showView('create-ad');
  alert('تم تحميل بيانات الإعلان - عدّلها ثم اضغط توليد الإعلان');
}

// ================= نسخ و مشاركة و تقييم =================
function copyText(id, btn){
  const el = document.getElementById(id);
  const txt = el ? (el.innerText || el.textContent || el.value || '') : '';
  if(!txt){ alert('لا يوجد نص للنسخ'); return; }
  try{ navigator.clipboard.writeText(txt); }catch(e){
    const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
  }
  if(btn){ const old = btn.innerHTML; btn.classList.add('copied'); btn.innerHTML = 'تم ✅'; setTimeout(()=>{ btn.innerHTML = old; btn.classList.remove('copied'); }, 1500); }
  else alert('تم نسخ الإعلان ✅');
}
function shareText(id, btn){
  const el = document.getElementById(id);
  const txt = el ? (el.innerText || el.textContent || el.value || '') : '';
  const full = txt + '\n\n— تم إنشاؤه عبر Qadvix AI\n' + SITE_URL + '/';
  if(navigator.share){
    navigator.share({ title:'إعلان من Qadvix AI', text: full }).catch(()=>{});
    return;
  }
  window.open('https://wa.me/?text=' + encodeURIComponent(full), '_blank');
}
function shareDetailAd(btn){
  const txtEl = document.getElementById('detailText');
  const txt = txtEl ? (txtEl.innerText || txtEl.textContent || '') : '';
  const full = txt + '\n\n— تم إنشاؤه عبر Qadvix AI\n' + SITE_URL + '/';
  if(navigator.share){ navigator.share({ title:'إعلان من Qadvix AI', text: full }).catch(()=>{}); return; }
  window.open('https://wa.me/?text=' + encodeURIComponent(full), '_blank');
}
function copySiteLink(btn){
  const txtEl = document.getElementById('detailText');
  const txt = txtEl ? (txtEl.innerText || txtEl.textContent || '') : '';
  const link = SITE_URL + '/';
  const full = txt ? (txt + '\n\n' + link) : link;
  try{ navigator.clipboard.writeText(full); }catch(e){
    const ta = document.createElement('textarea'); ta.value = full; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
  }
  if(btn){ const old = btn.innerHTML; btn.innerHTML = 'تم النسخ ✅'; btn.classList.add('copied'); setTimeout(()=>{ btn.innerHTML = old; btn.classList.remove('copied'); }, 1500); }
  else alert('تم نسخ الإعلان ✅');
}
function rateAd(v, btn){
  document.querySelectorAll('.rateBtn').forEach(b => b.classList.remove('active'));
  if(btn) btn.classList.add('active');
  if(v === 1){
    try{
      fetch(API_BASE + '/api/feedback', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer ' + getToken() }, body: JSON.stringify({ type:'ad_like', product: document.getElementById('product')?.value || '', ad: document.getElementById('adResultText')?.textContent || document.getElementById('detailText')?.textContent || '' }) }).catch(()=>{});
    }catch(e){}
  } else {
    openFeedback();
  }
}
function openFeedback(){ const m = document.getElementById('feedbackBox'); if(m) m.classList.add('show'); }
function closeFeedback(){ const m = document.getElementById('feedbackBox'); if(m) m.classList.remove('show'); }
function submitFeedback(){
  const note = document.getElementById('feedbackText')?.value.trim() || '';
  if(!note){ alert('يرجى كتابة ملاحظتك أولاً'); return; }
  const ad = document.getElementById('adResultText')?.textContent || document.getElementById('detailText')?.textContent || '';
  const product = document.getElementById('product')?.value || '';
  const body = `ملاحظة جديدة من Qadvix AI\n\nالمنتج: ${product}\n\nلماذا لم يعجبك الإعلان:\n${note}\n\nنص الإعلان:\n${ad}\n\nالتاريخ: ${new Date().toLocaleString()}`;
  try{
    fetch(API_BASE + '/api/feedback', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer ' + getToken() }, body: JSON.stringify({ note, ad, product, type:'ad_dislike' }) }).catch(()=>{});
  }catch(e){}
  window.open(`mailto:mohelnaji0@gmail.com?subject=${encodeURIComponent('ملاحظة - إعلان لم يعجب العميل - Qadvix AI')}&body=${encodeURIComponent(body)}`, '_blank');
  closeFeedback();
  const fb = document.getElementById('feedbackText');
  if(fb) fb.value = '';
}

// ================= Bauval =================
function showSocialBarForce(label){
  try{
    if(document.getElementById('bauval-script')) return;
    const s = document.createElement('script');
    s.id = 'bauval-script';
    s.src = 'https://bauval.org/script.js';
    s.async = true;
    document.head.appendChild(s);
  }catch(e){}
}

// ================= تهيئة =================
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('adForm');
  if(form) form.addEventListener('submit', submitCreate);
  const heroInput = document.getElementById('heroProduct');
  if(heroInput){
    heroInput.addEventListener('input', () => {
      const p = document.getElementById('product');
      if(p) p.value = heroInput.value;
    });
  }
  document.querySelectorAll('.modal').forEach(m => {
    m.addEventListener('click', (e) => {
      if(e.target === m){
        if(m.id === 'loginModal') closeLoginModal();
        if(m.id === 'feedbackBox') closeFeedback();
        if(m.id === 'offerModal') closeOfferModal();
      }
    });
  });
  document.addEventListener('keydown', (e) => {
    if(e.key === 'Escape'){ toggleMenuOff(); closeLoginModal(); closeFeedback(); closeOfferModal(); }
  });
  document.querySelectorAll('#adForm input, #adForm select, #adForm textarea').forEach(el => {
    el.addEventListener('input', () => {
      el.classList.remove('field-error');
      const next = el.nextElementSibling;
      if(next && next.classList.contains('field-error-msg')) next.remove();
    });
  });
  applyRewardFromURL();
  updateDrawerUI();
  updateCreditsUI();
  updateHomeUI();
  const t = getToken();
  const params = new URLSearchParams(location.search);
  if(params.has('create') && t){ setTimeout(()=> goCreateAd(), 400); }
  if(params.has('myads') && t){ setTimeout(()=> goMyAds(), 400); }
  if(params.has('offer') && t){ setTimeout(()=> openOfferModal(), 400); }
  const _hasAction = params.has('create') || params.has('myads') || params.has('offer') || params.has('login') || params.has('account');
  if(t && !_hasAction){
    const _savedLogin = getFromDevice('login', null);
    const _savedProfile = getFromDevice('profile', null);
    if(_savedLogin || _savedProfile){
      showView('home');
      updateHomeUI();
    }
  }
});
window.addEventListener('load', () => {
  updateCreditsUI();
  setTimeout(()=>{ if(typeof showSocialBarForce === 'function') showSocialBarForce('دخول الموقع - بعد 3 ثواني'); }, 3000);
});
