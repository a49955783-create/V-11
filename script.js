// ===== Globals =====
const role = localStorage.getItem('role') || 'viewer';
const LS_KEY = 'insurance_cards_v11';
let cards = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
let currentTab = 'all';
let editingId = null;
let deleteIndex = null;

// ===== Utils =====
function saveLS(){ localStorage.setItem(LS_KEY, JSON.stringify(cards)); }
function uid(){ return Math.random().toString(36).slice(2)+Date.now().toString(36); }
function daysLeft(dateStr){
  const now = new Date(); now.setHours(0,0,0,0);
  const exp = new Date(dateStr); exp.setHours(0,0,0,0);
  return Math.ceil((exp - now)/(1000*60*60*24));
}

// ===== UI Wiring =====
const searchInput = document.getElementById('searchInput');
const addBtn = document.getElementById('addBtn');
const deleteAllBtn = document.getElementById('deleteAllBtn');
const editorPanel = document.getElementById('editorPanel');
const imgInput = document.getElementById('imgInput');
const previewImg = document.getElementById('previewImg');
const nameInput = document.getElementById('nameInput');
const natInput = document.getElementById('natInput');
const catInput = document.getElementById('catInput');
const expInput = document.getElementById('expInput');
const saveBtn = document.getElementById('saveBtn');
const cancelBtn = document.getElementById('cancelBtn');
const cardsContainer = document.getElementById('cardsContainer');
const noResults = document.getElementById('noResults');
const imgModal = document.getElementById('imgModal');
const imgBig = document.getElementById('imgBig');
const imgClose = document.getElementById('imgClose');
const confirmModal = document.getElementById('confirmModal');
const confirmText = document.getElementById('confirmText');
const confirmYes = document.getElementById('confirmYes');
const confirmNo = document.getElementById('confirmNo');

// Role-based controls
if (role === 'viewer'){
  if (addBtn) addBtn.style.display = 'none';
  if (deleteAllBtn) deleteAllBtn.style.display = 'none';
  if (editorPanel) editorPanel.classList.add('hidden');
}

// Tabs
document.querySelectorAll('.tab').forEach(b=>{
  b.addEventListener('click', ()=>{
    document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    currentTab = b.dataset.tab;
    render();
  });
});

// Search
if (searchInput){
  searchInput.addEventListener('input', render);
}

// Add / Edit Panel
if (addBtn){
  addBtn.addEventListener('click', ()=>{
    if (role !== 'admin') return;
    openEditor();
  });
}
if (cancelBtn){
  cancelBtn.addEventListener('click', closeEditor);
}
if (imgInput){
  imgInput.addEventListener('change', e=>{
    const f = e.target.files[0];
    if(!f){ previewImg.src = ''; return; }
    const r = new FileReader();
    r.onload = ()=> previewImg.src = r.result;
    r.readAsDataURL(f);
  });
}
if (saveBtn){
  saveBtn.addEventListener('click', ()=>{
    if (role !== 'admin') return;
    const name = nameInput.value.trim();
    const nat  = natInput.value.trim();
    const cat  = catInput.value;
    const exp  = expInput.value;
    if (!name || !nat || !exp){ alert('أكمل الحقول المطلوبة'); return; }
    const imgData = previewImg.src || '';

    if (editingId){
      const idx = cards.findIndex(c=>c.id===editingId);
      if (idx>-1){
        cards[idx] = {...cards[idx], name, nat, cat, exp, img: imgData || cards[idx].img};
      }
    } else {
      cards.push({ id: uid(), name, nat, cat, exp, img: imgData });
    }
    saveLS();
    closeEditor();
    render();
  });
}

function openEditor(card=null){
  editingId = card? card.id : null;
  if (card){
    nameInput.value = card.name || '';
    natInput.value = card.nat || '';
    catInput.value = card.cat || 'فضي';
    expInput.value = card.exp || '';
    previewImg.src = card.img || '';
  } else {
    nameInput.value = ''; natInput.value=''; previewImg.src=''; expInput.value='';
    catInput.value = 'فضي';
  }
  editorPanel.classList.remove('hidden');
  window.scrollTo({top:0, behavior:'smooth'});
}
function closeEditor(){
  editorPanel.classList.add('hidden');
  editingId = null;
}

// Image modal
function openImg(src){
  imgBig.src = src;
  imgModal.classList.remove('hidden');
}
if (imgClose){
  imgClose.addEventListener('click', ()=> imgModal.classList.add('hidden'));
}

// Confirm modal helpers
function openConfirm(text, onYes){
  confirmText.textContent = text;
  confirmModal.classList.remove('hidden');
  const handler = ()=>{
    confirmModal.classList.add('hidden');
    confirmYes.removeEventListener('click', handler);
    onYes();
  };
  confirmYes.addEventListener('click', handler);
  confirmNo.onclick = ()=> confirmModal.classList.add('hidden');
}

// Delete all
if (deleteAllBtn){
  deleteAllBtn.addEventListener('click', ()=>{
    if (role !== 'admin') return;
    openConfirm('هل أنت متأكد أنك تريد حذف جميع التأمين؟', ()=>{
      cards = [];
      saveLS();
      render();
    });
  });
}

// ===== Render =====
function render(){
  cardsContainer.innerHTML = '';
  let countShown = 0;
  const q = (searchInput?.value || '').trim();
  cards.forEach((c, idx)=>{
    const remain = daysLeft(c.exp);
    const expired = remain <= 0;
    // Filter by tab
    let show = true;
    if (currentTab !== 'all'){
      if (currentTab === 'منتهي') show = expired;
      else show = c.cat === currentTab;
    }
    // Search filter
    if (q && !(c.name.includes(q) || (c.nat||'').includes(q))) show = false;
    if (!show) return;

    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      ${c.img ? `<img src="${c.img}" alt="صورة">` : ''}
      <div class="count ${expired?'exp':''}">${expired? '❌ انتهى — رجاء التجديد' : '⏳ باقي ' + remain + ' يوم'}</div>
      <h3>${c.name}</h3>
      <div class="meta">الرقم الوطني: ${c.nat||''}</div>
      <div class="meta">الفئة: ${c.cat||''}</div>
      <div class="meta">ينتهي: ${c.exp||''}</div>
      <div class="row-actions"></div>
    `;
    const imgEl = card.querySelector('img');
    if (imgEl) imgEl.addEventListener('click', ()=> openImg(imgEl.src));

    const row = card.querySelector('.row-actions');
    if (role === 'admin'){
      const editB = document.createElement('button');
      editB.className = 'icon-btn'; editB.textContent = '✏️ تعديل';
      editB.onclick = ()=> openEditor(c);
      const delB = document.createElement('button');
      delB.className = 'icon-btn'; delB.textContent = '🗑️ حذف';
      delB.onclick = ()=> openConfirm('هل تريد حذف التأمين؟', ()=>{
        cards.splice(idx,1); saveLS(); render();
      });
      row.append(editB, delB);
    }

    cardsContainer.appendChild(card);
    countShown++;
  });
  noResults.classList.toggle('hidden', countShown !== 0);
}

// Tick every minute + schedule midnight refresh
setInterval(render, 60*1000);
(function scheduleMidnight(){
  const now = new Date(), next = new Date(); next.setHours(24,0,0,0);
  setTimeout(()=>{ render(); scheduleMidnight(); }, next - now);
})();

// Initial
document.addEventListener('DOMContentLoaded', ()=>{
  // Default tab
  currentTab = 'all';
  render();
});
