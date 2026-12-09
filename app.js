// ============================================================================
// Hệ thống Thích nghi Xuyên văn hóa Beaton (2000) — Back-PAQ-10
// Tệp logic ứng dụng & đồng bộ Firebase (app.js)
// ============================================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-analytics.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, doc, setDoc, deleteDoc, onSnapshot, collection, getDocs } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// ============================================================================
// 1. CẤU HÌNH FIREBASE (DỰ ÁN: chuyen-ngu-back-paq)
// ============================================================================
const MANUAL_FIREBASE_CONFIG = {
  apiKey: "AIzaSyDTcb9gUB0bNRe9EKXhk0pTdc_gLlJe4l8",
  authDomain: "chuyen-ngu-back-paq.firebaseapp.com",
  projectId: "chuyen-ngu-back-paq",
  storageBucket: "chuyen-ngu-back-paq.firebasestorage.app",
  messagingSenderId: "265825247311",
  appId: "1:265825247311:web:a4c1c38e2bec1ba82e0a3a",
  measurementId: "G-FYMM0VVRYS"
};

const useManualConfig = Boolean(MANUAL_FIREBASE_CONFIG.apiKey);
const appId = useManualConfig
  ? 'beaton-backpaq10-prod'
  : (typeof __app_id !== 'undefined' ? __app_id : 'beaton-backpaq10-prod');
const firebaseConfig = useManualConfig
  ? MANUAL_FIREBASE_CONFIG
  : (typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : null);

// ============================================================================
// 2. CẤU TRÚC 25 MỤC THANG ĐO BACK-PAQ-10 (DARLOW ET AL., 2013)
// ============================================================================
const DEFAULT_SOURCE_ITEMS = [
  // Phần A: Tiêu đề & Hướng dẫn
  { id: 'TITLE', group: 'A', groupLabel: 'Phần A: Tiêu đề & Hướng dẫn', source: 'Back Pain Attitudes Questionnaire - 10 item' },
  { id: 'INST_1', group: 'A', groupLabel: 'Phần A: Tiêu đề & Hướng dẫn', source: 'Please answer all questions' },
  { id: 'INST_2', group: 'A', groupLabel: 'Phần A: Tiêu đề & Hướng dẫn', source: 'Mark your answers like this ☑' },
  { id: 'INST_3', group: 'A', groupLabel: 'Phần A: Tiêu đề & Hướng dẫn', source: 'If you make a mistake, do this ☒ then tick the correct response ☑' },
  { id: 'SCALE_PROMPT', group: 'A', groupLabel: 'Phần A: Tiêu đề & Hướng dẫn', source: 'Please rate each statement as:' },

  // Phần B: Thang đo 5 mức độ
  { id: 'SCALE_1', group: 'B', groupLabel: 'Phần B: Thang đo 5 mức độ', source: 'False' },
  { id: 'SCALE_2', group: 'B', groupLabel: 'Phần B: Thang đo 5 mức độ', source: 'Possibly False' },
  { id: 'SCALE_3', group: 'B', groupLabel: 'Phần B: Thang đo 5 mức độ', source: 'Unsure' },
  { id: 'SCALE_4', group: 'B', groupLabel: 'Phần B: Thang đo 5 mức độ', source: 'Possibly True' },
  { id: 'SCALE_5', group: 'B', groupLabel: 'Phần B: Thang đo 5 mức độ', source: 'True' },

  // Phần C: Các phần & 10 câu hỏi
  { id: 'SEC_1', group: 'C', groupLabel: 'Phần C: Các phần & 10 câu hỏi', source: 'THESE QUESTIONS ARE ABOUT YOUR OWN BACK' },
  { id: 'ITEM_1', group: 'C', groupLabel: 'Phần C: Các phần & 10 câu hỏi', source: '1. It is easy to injure your back' },
  { id: 'ITEM_2', group: 'C', groupLabel: 'Phần C: Các phần & 10 câu hỏi', source: '2. You could injure your back if you are not careful' },
  { id: 'SEC_2', group: 'C', groupLabel: 'Phần C: Các phần & 10 câu hỏi', source: 'THESE QUESTIONS ARE ABOUT BACK PAIN IN GENERAL' },
  { id: 'ITEM_3', group: 'C', groupLabel: 'Phần C: Các phần & 10 câu hỏi', source: '3. Back pain means that you have injured your back' },
  { id: 'ITEM_4', group: 'C', groupLabel: 'Phần C: Các phần & 10 câu hỏi', source: '4. A twinge in your back can be the first sign of a serious injury' },
  { id: 'SEC_3', group: 'C', groupLabel: 'Phần C: Các phần & 10 câu hỏi', source: 'THESE QUESTIONS ARE ABOUT WHAT YOU SHOULD DO IF YOU HAVE BACK PAIN' },
  { id: 'ITEM_5', group: 'C', groupLabel: 'Phần C: Các phần & 10 câu hỏi', source: '5. If you have back pain you should avoid exercise' },
  { id: 'ITEM_6', group: 'C', groupLabel: 'Phần C: Các phần & 10 câu hỏi', source: '6. If you have back pain you should try to stay active' },
  { id: 'SEC_4', group: 'C', groupLabel: 'Phần C: Các phần & 10 câu hỏi', source: 'THESE QUESTIONS ARE ABOUT RECOVERING FROM BACK PAIN' },
  { id: 'ITEM_7', group: 'C', groupLabel: 'Phần C: Các phần & 10 câu hỏi', source: '7. Focussing on things other than your back helps you to recover from back pain' },
  { id: 'ITEM_8', group: 'C', groupLabel: 'Phần C: Các phần & 10 câu hỏi', source: '8. Expecting your back pain to get better helps you to recover from back pain' },
  { id: 'ITEM_9', group: 'C', groupLabel: 'Phần C: Các phần & 10 câu hỏi', source: '9. Once you have had back pain there is always a weakness' },
  { id: 'ITEM_10', group: 'C', groupLabel: 'Phần C: Các phần & 10 câu hỏi', source: '10. There is a high chance that an episode of back pain will not resolve' },

  // Phần D: Nguồn trích dẫn
  { id: 'ATTRIBUTION', group: 'D', groupLabel: 'Phần D: Nguồn trích dẫn', source: 'This questionnaire is taken from: Darlow B, Perry M, Mathieson F, Stanley J, Melloh M, Marsh R, Baxter D, Dowell A (2013) The Development of the Back Pain Attitudes Questionnaire (Back-PAQ). BMJ Open.' }
];

const ROLE_LABELS = {
  coordinator: 'Điều phối viên (Coordinator)',
  t1: 'Dịch giả xuôi T1 (Informed)',
  t2: 'Dịch giả xuôi T2 (Uninformed)',
  t12: 'Tổng hợp T-12 (Synthesis)',
  bt1: 'Dịch giả ngược BT1 (Blinded)',
  bt2: 'Dịch giả ngược BT2 (Blinded)',
  expert: 'Hội đồng chuyên gia (Expert)'
};

// Chỉ Điều phối viên được xem tab Tổng quan & Hồ sơ ('overview')
const ROLE_CONFIG = {
  coordinator: { tabs: ['overview', 'accounts', 'forward', 'synthesis', 'back', 'expert'], blinded: false, defaultTab: 'overview' },
  t1:          { tabs: ['forward'], blinded: true, forceForward: 't1', defaultTab: 'forward' },
  t2:          { tabs: ['forward'], blinded: true, forceForward: 't2', defaultTab: 'forward' },
  t12:         { tabs: ['synthesis'], blinded: false, defaultTab: 'synthesis' },
  bt1:         { tabs: ['back'], blinded: true, forceBack: 'bt1', defaultTab: 'back' },
  bt2:         { tabs: ['back'], blinded: true, forceBack: 'bt2', defaultTab: 'back' },
  expert:      { tabs: ['expert'], blinded: false, defaultTab: 'expert' }
};

const TAB_META = {
  overview:  { label: 'Tổng quan & Hồ sơ' },
  accounts:  { label: 'Quản lý Tài khoản' },
  forward:   { label: 'GĐ I: Dịch xuôi (T1 & T2)' },
  synthesis: { label: 'GĐ II: Tổng hợp (T-12)' },
  back:      { label: 'GĐ III: Dịch ngược (BT1 & BT2)' },
  expert:    { label: 'GĐ IV: Hội đồng & Tiền chính thức' }
};

// ============================================================================
// 3. THAM CHIẾU FIRESTORE & TRẠNG THÁI ỨNG DỤNG
// ============================================================================
let app = null;
let secondaryApp = null;
let auth = null;
let db = null;
let fbUser = null;
let isCloudConnected = false;
let activeUnsubscribers = [];

const getAccountsCol = () => collection(db, 'artifacts', appId, 'public', 'data', 'beaton_accounts');
const getAccountDoc = (id) => doc(db, 'artifacts', appId, 'public', 'data', 'beaton_accounts', id);
const getItemsCol = () => collection(db, 'artifacts', appId, 'public', 'data', 'beaton_items');
const getItemDoc = (itemId) => doc(db, 'artifacts', appId, 'public', 'data', 'beaton_items', itemId);
const getExpertsDoc = () => doc(db, 'artifacts', appId, 'public', 'data', 'beaton_meta', 'experts');

function createEmptyItemsMap() {
  const map = {};
  DEFAULT_SOURCE_ITEMS.forEach(item => {
    map[item.id] = {
      id: item.id,
      group: item.group,
      groupLabel: item.groupLabel,
      source: item.source,
      t1: '', t1Note: '',
      t2: '', t2Note: '',
      t12: '', t12Note: '',
      bt1: '', bt1Note: '',
      bt2: '', bt2Note: '',
      eq: { semantic: 'pending', idiomatic: 'pending', experiential: 'pending', conceptual: 'pending' },
      preFinal: '',
      expertNote: ''
    };
  });
  return map;
}

const state = {
  currentUser: null,
  previewRole: null,
  activeTab: 'overview',
  forwardSubTab: 't1',
  backSubTab: 'bt1',
  filterGroup: 'ALL',
  searchQuery: '',
  accounts: [],
  experts: {
    t1: { name: '', degree: '', specialty: '', org: '', date: '' },
    t2: { name: '', degree: '', specialty: '', org: '', date: '' },
    t12: { name: '', degree: '', specialty: '', org: '', date: '' },
    bt1: { name: '', degree: '', specialty: '', org: '', date: '' },
    bt2: { name: '', degree: '', specialty: '', org: '', date: '' },
    chair: { name: '', degree: '', specialty: '', org: '', date: '' }
  },
  items: createEmptyItemsMap()
};

const writeTimers = {};

function getEffectiveRole() {
  if (!state.currentUser) return 't1';
  if (state.currentUser.role === 'coordinator' && state.previewRole) {
    return state.previewRole;
  }
  return state.currentUser.role;
}

function setSyncStatus(status, text) {
  const el = document.getElementById('sync-indicator');
  if (!el) return;
  if (status === 'saving') {
    el.innerHTML = `<span class="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span><span>${text || 'Đang lưu lên Firebase...'}</span>`;
  } else if (status === 'error') {
    el.innerHTML = `<span class="w-2 h-2 rounded-full bg-rose-500"></span><span>${text || 'Lỗi lưu Firebase'}</span>`;
  } else if (status === 'offline') {
    el.innerHTML = `<span class="w-2 h-2 rounded-full bg-rose-400"></span><span>Chưa kết nối Firebase</span>`;
  } else {
    const time = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    el.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-500"></span><span>Đã lưu Firebase (${time})</span>`;
  }
}

// ============================================================================
// 6. GHI DỮ LIỆU TRỰC TIẾP LÊN FIRESTORE (KHÔNG LƯU TRONG TRÌNH DUYỆT)
// ============================================================================
function updateItemField(id, field, value) {
  if (!state.items[id]) return;
  if (!isCloudConnected || !db || !fbUser) {
    setSyncStatus('error', 'Chưa kết nối Firebase');
    showToast('Chưa kết nối Firebase. Dữ liệu không thể lưu cục bộ.', 'error');
    return;
  }
  state.items[id][field] = value;

  setSyncStatus('saving');
  const timerKey = `item_${id}_${field}`;
  clearTimeout(writeTimers[timerKey]);
  writeTimers[timerKey] = setTimeout(async () => {
    try {
      await setDoc(getItemDoc(id), { [field]: value }, { merge: true });
      setSyncStatus('saved');
    } catch (err) {
      console.error('Error saving item field:', err);
      setSyncStatus('error');
      showToast('Lỗi lưu dữ liệu lên Firebase.', 'error');
    }
  }, 350);
}

async function saveItemEquivalence(id, eqKey, val) {
  if (!state.items[id]) return;
  if (!isCloudConnected || !db || !fbUser) {
    showToast('Chưa kết nối Firebase.', 'error');
    return;
  }
  state.items[id].eq[eqKey] = val;
  renderAll();
  setSyncStatus('saving');
  try {
    await setDoc(getItemDoc(id), { eq: { [eqKey]: val } }, { merge: true });
    setSyncStatus('saved');
  } catch (err) {
    console.error('Error saving eq:', err);
    setSyncStatus('error');
    showToast('Lỗi lưu đánh giá lên Firebase.', 'error');
  }
}

function updateExpert(roleKey, field, value) {
  if (!isCloudConnected || !db || !fbUser) {
    showToast('Chưa kết nối Firebase.', 'error');
    return;
  }
  if (!state.experts[roleKey]) state.experts[roleKey] = {};
  state.experts[roleKey][field] = value;

  setSyncStatus('saving');
  const timerKey = `exp_${roleKey}_${field}`;
  clearTimeout(writeTimers[timerKey]);
  writeTimers[timerKey] = setTimeout(async () => {
    try {
      await setDoc(getExpertsDoc(), { [roleKey]: { [field]: value } }, { merge: true });
      setSyncStatus('saved');
    } catch (err) {
      console.error('Error saving expert:', err);
      setSyncStatus('error');
      showToast('Lỗi lưu hồ sơ chuyên gia lên Firebase.', 'error');
    }
  }, 350);
}

// ============================================================================
// 7. TÍNH TIẾN ĐỘ & RENDER GIAO DIỆN
// ============================================================================
function calcProgress() {
  const ids = DEFAULT_SOURCE_ITEMS.map(i => i.id);
  const total = ids.length;
  const count = (field) => ids.filter(id => (state.items[id][field] || '').trim().length > 0).length;
  return {
    total,
    t1: Math.round((count('t1') / total) * 100),
    t2: Math.round((count('t2') / total) * 100),
    t12: Math.round((count('t12') / total) * 100),
    bt1: Math.round((count('bt1') / total) * 100),
    bt2: Math.round((count('bt2') / total) * 100),
    preFinal: Math.round((count('preFinal') / total) * 100),
    counts: {
      t1: count('t1'), t2: count('t2'), t12: count('t12'),
      bt1: count('bt1'), bt2: count('bt2'), preFinal: count('preFinal')
    }
  };
}

function setActiveTab(tab) {
  const cfg = ROLE_CONFIG[getEffectiveRole()];
  if (!cfg.tabs.includes(tab)) return;
  state.activeTab = tab;
  state.filterGroup = 'ALL';
  state.searchQuery = '';
  renderAll();
}

function renderAll() {
  if (!state.currentUser) return;
  const effRole = getEffectiveRole();
  const cfg = ROLE_CONFIG[effRole];
  const isCoord = state.currentUser.role === 'coordinator';

  document.getElementById('user-display-name').textContent = state.currentUser.name;
  document.getElementById('user-display-role').textContent = ROLE_LABELS[state.currentUser.role];

  const previewBox = document.getElementById('coordinator-preview-box');
  if (isCoord) {
    previewBox.classList.remove('hidden');
    previewBox.classList.add('flex');
    document.getElementById('preview-role-select').value = state.previewRole || 'coordinator';
  } else {
    previewBox.classList.add('hidden');
    previewBox.classList.remove('flex');
  }

  const badge = document.getElementById('blinded-badge');
  if (cfg.blinded) {
    badge.classList.remove('hidden');
    badge.classList.add('flex');
  } else {
    badge.classList.add('hidden');
    badge.classList.remove('flex');
  }

  const tabsEl = document.getElementById('main-tabs');
  tabsEl.innerHTML = cfg.tabs.map(t => {
    const active = state.activeTab === t;
    return `
      <button onclick="setActiveTab('${t}')" class="px-3 py-2 text-xs sm:text-sm font-semibold rounded-xl whitespace-nowrap transition ${
        active
          ? 'bg-sky-500 text-white shadow-sm'
          : 'text-sky-800 hover:bg-sky-50 hover:text-sky-950'
      }">
        ${TAB_META[t].label}
      </button>
    `;
  }).join('');

  const actionsEl = document.getElementById('header-actions');
  const isAdminView = effRole === 'coordinator';
  actionsEl.innerHTML = `
    ${isAdminView ? `
      <button onclick="openSourceModal()" class="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-sky-200 bg-white hover:bg-sky-50 text-sky-800 flex items-center gap-1 transition" title="Chỉnh sửa nội dung gốc">
        <svg class="w-3.5 h-3.5 text-sky-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
        <span class="hidden sm:inline">Bản gốc</span>
      </button>
    ` : ''}
    <button onclick="openExportModal()" class="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-800 flex items-center gap-1 transition">
      <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
      <span>Xuất / Sao lưu</span>
    </button>
    ${(!cfg.blinded) ? `
      <button onclick="printFullReport()" class="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-sky-200 bg-white hover:bg-sky-50 text-sky-800 flex items-center gap-1 transition">
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/></svg>
        <span class="hidden sm:inline">In PDF</span>
      </button>
    ` : ''}
    ${isAdminView ? `
      <button onclick="confirmAction('demo')" class="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 transition">
        Dữ liệu mẫu
      </button>
      <button onclick="confirmAction('reset')" class="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 transition">
        Đặt lại
      </button>
    ` : ''}
  `;

  if (!cfg.tabs.includes(state.activeTab)) {
    state.activeTab = cfg.defaultTab;
  }

  const main = document.getElementById('app-content');
  if (state.activeTab === 'overview' && effRole === 'coordinator') main.innerHTML = renderOverview();
  else if (state.activeTab === 'accounts' && effRole === 'coordinator') main.innerHTML = renderAccounts();
  else if (state.activeTab === 'forward') main.innerHTML = renderForward();
  else if (state.activeTab === 'synthesis') main.innerHTML = renderSynthesis();
  else if (state.activeTab === 'back') main.innerHTML = renderBack();
  else if (state.activeTab === 'expert') main.innerHTML = renderExpert();
}

function renderOverview() {
  const p = calcProgress();
  const effRole = getEffectiveRole();
  const cfg = ROLE_CONFIG[effRole];
  const stages = [
    { step: 'Giai đoạn I', title: 'Dịch xuôi (Forward Translation)', desc: '2 dịch giả độc lập: T1 (y tế - Informed) và T2 (phi y tế - Uninformed).', bars: [{ label: 'Bản T1', val: p.t1, cnt: p.counts.t1 }, { label: 'Bản T2', val: p.t2, cnt: p.counts.t2 }] },
    { step: 'Giai đoạn II', title: 'Tổng hợp (Synthesis T-12)', desc: 'Thống nhất T1 & T2 thành bản chung T-12 kèm biên bản giải quyết khác biệt.', bars: [{ label: 'Bản T-12', val: p.t12, cnt: p.counts.t12 }] },
    { step: 'Giai đoạn III', title: 'Dịch ngược (Back Translation)', desc: 'BT1 & BT2 dịch ngược từ T-12 sang Tiếng Anh trong chế độ LÀM MÙ hoàn toàn.', bars: [{ label: 'Bản BT1', val: p.bt1, cnt: p.counts.bt1 }, { label: 'Bản BT2', val: p.bt2, cnt: p.counts.bt2 }] },
    { step: 'Giai đoạn IV', title: 'Hội đồng chuyên gia', desc: 'Đánh giá 4 tiêu chí tương đương và thông qua bản Tiền chính thức (Pre-final).', bars: [{ label: 'Tiền chính thức', val: p.preFinal, cnt: p.counts.preFinal }] }
  ];

  const expertRoles = [
    { key: 't1', title: 'Dịch giả xuôi T1 (Informed — Có chuyên môn y tế)' },
    { key: 't2', title: 'Dịch giả xuôi T2 (Uninformed — Không chuyên môn y tế)' },
    { key: 't12', title: 'Người điều phối Tổng hợp T-12 (Recording Observer)' },
    { key: 'bt1', title: 'Dịch giả ngược BT1 (Blinded — Tiếng Anh thành thạo)' },
    { key: 'bt2', title: 'Dịch giả ngược BT2 (Blinded — Tiếng Anh thành thạo)' },
    { key: 'chair', title: 'Chủ tịch Hội đồng Chuyên gia (Expert Committee Chair)' }
  ];

  return `
    <div class="space-y-6">
      <div class="bg-gradient-to-r from-sky-200 via-sky-100 to-blue-100 rounded-2xl p-6 text-sky-950 shadow-sm border border-sky-200">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div class="space-y-1.5">
            <span class="inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full bg-white/80 text-sky-800 border border-sky-300">
              Đồng bộ trực tuyến Firebase • Vai trò: ${ROLE_LABELS[effRole]}
            </span>
            <h2 class="text-xl sm:text-2xl font-bold text-sky-950">Tổng quan Tiến độ Thích nghi Back-PAQ-10</h2>
            <p class="text-sm text-sky-800 max-w-2xl">
              Mọi bản dịch và đánh giá được lưu trực tiếp lên Firebase. Các thành viên chỉ cần đăng nhập bằng tài khoản được cấp để làm việc song song.
            </p>
          </div>
          ${!cfg.blinded ? `
            <button onclick="openPreviewModal()" class="shrink-0 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-semibold shadow-sm transition flex items-center gap-2 self-start md:self-center">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.478 0-8.268-2.943-9.542-7z"/></svg>
              Xem trước Pre-final
            </button>
          ` : ''}
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        ${stages.map(s => `
          <div class="bg-white rounded-2xl p-5 border border-sky-100 shadow-sm flex flex-col justify-between gap-4">
            <div>
              <span class="text-xs font-bold uppercase tracking-wider text-sky-600">${s.step}</span>
              <h3 class="font-bold text-sky-950 mt-1">${s.title}</h3>
              <p class="text-xs text-slate-500 mt-1.5 leading-relaxed">${s.desc}</p>
            </div>
            <div class="space-y-2.5 pt-2 border-t border-sky-50">
              ${s.bars.map(b => `
                <div>
                  <div class="flex justify-between text-xs font-medium mb-1">
                    <span class="text-slate-700">${b.label}</span>
                    <span class="text-sky-900 font-semibold">${b.val}% (${b.cnt}/${p.total})</span>
                  </div>
                  <div class="w-full h-2 bg-sky-100 rounded-full overflow-hidden">
                    <div class="h-full bg-sky-500 rounded-full transition-all duration-300" style="width: ${b.val}%"></div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>

      <div class="bg-white rounded-2xl border border-sky-100 shadow-sm overflow-hidden">
        <div class="px-6 py-4 border-b border-sky-100 bg-sky-50/70">
          <h3 class="font-bold text-base text-sky-950">Hồ sơ Chuyên gia Tham gia (Expert Profiles)</h3>
          <p class="text-xs text-sky-700">Thông tin được đồng bộ trên Firebase và tự động điền vào Trang bìa Báo cáo PDF.</p>
        </div>
        <div class="p-6 space-y-5">
          ${expertRoles.map(er => {
            const exp = state.experts[er.key] || {};
            return `
              <div class="p-4 rounded-xl border border-sky-100 bg-sky-50/30 space-y-3">
                <div class="flex items-center justify-between border-b border-sky-100 pb-2">
                  <h4 class="font-semibold text-sm text-sky-950">${er.title}</h4>
                  <span class="text-[10px] font-semibold text-sky-700 bg-sky-100 px-2 py-0.5 rounded-full">Điều phối viên chỉnh sửa</span>
                </div>
                <div class="space-y-2.5">
                  <div>
                    <label class="block text-[11px] font-medium text-slate-600 mb-1">Họ và tên</label>
                    <input type="text" value="${escapeHtml(exp.name || '')}" oninput="updateExpert('${er.key}', 'name', this.value)" class="w-full px-3 py-1.5 text-xs rounded-lg border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white" />
                  </div>
                  <div>
                    <label class="block text-[11px] font-medium text-slate-600 mb-1">Học hàm / Học vị</label>
                    <input type="text" value="${escapeHtml(exp.degree || '')}" oninput="updateExpert('${er.key}', 'degree', this.value)" class="w-full px-3 py-1.5 text-xs rounded-lg border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white" />
                  </div>
                  <div>
                    <label class="block text-[11px] font-medium text-slate-600 mb-1">Chuyên ngành</label>
                    <input type="text" value="${escapeHtml(exp.specialty || '')}" oninput="updateExpert('${er.key}', 'specialty', this.value)" class="w-full px-3 py-1.5 text-xs rounded-lg border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white" />
                  </div>
                  <div>
                    <label class="block text-[11px] font-medium text-slate-600 mb-1">Ngày thực hiện</label>
                    <input type="date" value="${escapeHtml(exp.date || '')}" oninput="updateExpert('${er.key}', 'date', this.value)" class="w-full px-3 py-1.5 text-xs rounded-lg border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white" />
                  </div>
                  <div>
                    <label class="block text-[11px] font-medium text-slate-600 mb-1">Đơn vị công tác</label>
                    <input type="text" value="${escapeHtml(exp.org || '')}" oninput="updateExpert('${er.key}', 'org', this.value)" class="w-full px-3 py-1.5 text-xs rounded-lg border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white" />
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;
}

function renderAccounts() {
  return `
    <div class="space-y-5">
      <div class="bg-white rounded-2xl p-5 border border-sky-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-lg font-bold text-sky-950">Quản lý Tài khoản Chuyên gia (Cấp quyền tự động)</h2>
          <p class="text-xs text-slate-500 mt-0.5">Tạo tài khoản Email & Mật khẩu gửi cho từng chuyên gia. Khi đăng nhập, hệ thống sẽ tự nhận dạng vai trò và khóa đúng quyền làm mù.</p>
        </div>
        <button onclick="openAccountModal()" class="px-4 py-2.5 text-xs font-semibold rounded-xl bg-sky-500 hover:bg-sky-600 text-white shadow-sm transition flex items-center gap-1.5 self-start sm:self-center">
          <span>+ Cấp tài khoản mới</span>
        </button>
      </div>

      <div class="bg-white rounded-2xl border border-sky-100 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-sky-50 border-b border-sky-100 text-[11px] uppercase tracking-wider text-sky-800">
                <th class="px-4 py-3 font-semibold">Chuyên gia</th>
                <th class="px-4 py-3 font-semibold">Vai trò (Tự nhận dạng)</th>
                <th class="px-4 py-3 font-semibold">Email đăng nhập</th>
                <th class="px-4 py-3 font-semibold">Xác thực</th>
                <th class="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-sky-50 text-xs">
              ${state.accounts.map(acc => `
                <tr class="hover:bg-sky-50/50 transition">
                  <td class="px-4 py-3">
                    <div class="font-bold text-sky-950">${escapeHtml(acc.name)}</div>
                    <div class="text-[11px] text-slate-500">${escapeHtml(acc.degree || '')} ${acc.org ? '• ' + escapeHtml(acc.org) : ''}</div>
                  </td>
                  <td class="px-4 py-3">
                    <span class="inline-block px-2.5 py-1 rounded-lg font-semibold text-[11px] ${
                      acc.role === 'coordinator' ? 'bg-sky-600 text-white' :
                      (acc.role === 'bt1' || acc.role === 'bt2' || acc.role === 't1' || acc.role === 't2') ? 'bg-amber-100 text-amber-900' :
                      'bg-sky-100 text-sky-800'
                    }">
                      ${ROLE_LABELS[acc.role] || acc.role}
                    </span>
                  </td>
                  <td class="px-4 py-3 font-mono text-slate-700">${escapeHtml(acc.email)}</td>
                  <td class="px-4 py-3 text-[11px] text-emerald-700 font-medium">Firebase Email/Password</td>
                  <td class="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                    <button onclick="copyInviteInfo('${escapeAttr(acc.id)}')" class="px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 font-semibold transition">
                      Sao chép mời
                    </button>
                    <button onclick="openAccountModal('${escapeAttr(acc.id)}')" class="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold transition">
                      Sửa
                    </button>
                    ${acc.email !== state.currentUser.email ? `
                      <button onclick="confirmDeleteAccount('${escapeAttr(acc.id)}')" class="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold transition">
                        Xóa
                      </button>
                    ` : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderForward() {
  const effRole = getEffectiveRole();
  const isLockedT1 = effRole === 't1';
  const isLockedT2 = effRole === 't2';
  const activeT = isLockedT1 ? 't1' : (isLockedT2 ? 't2' : state.forwardSubTab);
  const noteField = activeT === 't1' ? 't1Note' : 't2Note';
  const p = calcProgress();
  const filteredIds = getFilteredItemIds(activeT);

  return `
    <div class="space-y-5">
      <div class="bg-white rounded-2xl p-5 border border-sky-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="space-y-1">
          <div class="flex items-center gap-2 flex-wrap">
            <h2 class="text-lg font-bold text-sky-950">Giai đoạn I: Dịch xuôi (${activeT.toUpperCase()})</h2>
            <span class="px-2.5 py-0.5 text-xs font-bold rounded-full bg-sky-100 text-sky-800 border border-sky-200">
              Tiến độ: ${p.counts[activeT]}/${p.total} (${p[activeT]}%)
            </span>
          </div>
          <p class="text-xs text-slate-500">
            ${activeT === 't1'
              ? 'Bản T1 (Informed): Dịch giả có chuyên môn y tế, nắm rõ khái niệm lâm sàng của thang đo.'
              : 'Bản T2 (Uninformed): Dịch giả không có chuyên môn y tế, phản ánh ngôn ngữ đời thường tự nhiên.'}
          </p>
        </div>
        ${(!isLockedT1 && !isLockedT2) ? `
          <div class="flex items-center gap-2">
            <button onclick="switchForwardSubTab('t1')" class="px-4 py-2 text-xs font-semibold rounded-xl transition ${activeT === 't1' ? 'bg-sky-500 text-white shadow-sm' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'}">Bản T1 (Informed)</button>
            <button onclick="switchForwardSubTab('t2')" class="px-4 py-2 text-xs font-semibold rounded-xl transition ${activeT === 't2' ? 'bg-sky-500 text-white shadow-sm' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'}">Bản T2 (Uninformed)</button>
          </div>
        ` : ''}
      </div>

      ${renderFilterBar(activeT)}

      <div class="space-y-4">
        ${filteredIds.length === 0 ? `<div class="bg-white rounded-2xl p-8 text-center text-sm text-slate-500 border border-sky-100">Không có mục nào khớp với bộ lọc hiện tại.</div>` : ''}
        ${filteredIds.map(id => {
          const item = state.items[id];
          return `
            <div class="bg-white rounded-2xl p-5 border border-sky-100 shadow-sm space-y-3.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span class="px-2 py-0.5 text-xs font-bold rounded-md bg-sky-500 text-white">${item.id}</span>
                  <span class="text-xs font-medium text-sky-700">${item.groupLabel}</span>
                </div>
                ${(item[activeT] || '').trim() ? '<span class="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">✓ Đã dịch</span>' : '<span class="text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">Chưa dịch</span>'}
              </div>

              <div class="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200">
                <div class="text-[11px] font-semibold uppercase tracking-wider text-sky-600 mb-1">Bản gốc Tiếng Anh (Source EN)</div>
                <div class="text-sm font-semibold text-sky-950">${escapeHtml(item.source)}</div>
              </div>

              <div class="space-y-3">
                <div>
                  <label class="block text-xs font-semibold text-sky-950 mb-1">Bản dịch Tiếng Việt (${activeT.toUpperCase()})</label>
                  <textarea rows="2" data-bind-item="${item.id}:${activeT}" oninput="updateItemField('${item.id}', '${activeT}', this.value)" class="w-full px-3 py-2 text-sm rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 focus:border-sky-400 outline-none bg-white">${escapeHtml(item[activeT] || '')}</textarea>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Ghi chú / Khó khăn khi dịch</label>
                  <textarea rows="2" data-bind-item="${item.id}:${noteField}" oninput="updateItemField('${item.id}', '${noteField}', this.value)" class="w-full px-3 py-2 text-xs rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 focus:border-sky-400 outline-none bg-sky-50/30">${escapeHtml(item[noteField] || '')}</textarea>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderSynthesis() {
  const p = calcProgress();
  const filteredIds = getFilteredItemIds('t12');

  return `
    <div class="space-y-5">
      <div class="bg-white rounded-2xl p-5 border border-sky-100 shadow-sm">
        <div class="flex items-center gap-2 flex-wrap">
          <h2 class="text-lg font-bold text-sky-950">Giai đoạn II: Tổng hợp Bản dịch (Synthesis T-12)</h2>
          <span class="px-2.5 py-0.5 text-xs font-bold rounded-full bg-sky-100 text-sky-800 border border-sky-200">
            Tiến độ T-12: ${p.counts.t12}/${p.total} (${p.t12}%)
          </span>
        </div>
        <p class="text-xs text-slate-500 mt-1">Đối chiếu bản gốc, T1 và T2 (cập nhật thời gian thực từ Firebase) để thống nhất bản dịch chung T-12.</p>
        ${(p.t1 < 100 || p.t2 < 100) ? `
          <div class="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
            <svg class="w-4 h-4 shrink-0 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
            <span><strong>Tiến độ dịch xuôi:</strong> T1 đạt ${p.t1}% (${p.counts.t1}/${p.total}) • T2 đạt ${p.t2}% (${p.counts.t2}/${p.total}).</span>
          </div>
        ` : ''}
      </div>

      ${renderFilterBar('t12')}

      <div class="space-y-4">
        ${filteredIds.map(id => {
          const item = state.items[id];
          return `
            <div class="bg-white rounded-2xl p-5 border border-sky-100 shadow-sm space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 pb-2.5">
                <div class="flex items-center gap-2">
                  <span class="px-2 py-0.5 text-xs font-bold rounded-md bg-sky-500 text-white">${item.id}</span>
                  <span class="text-sm font-semibold text-sky-950">${escapeHtml(item.source)}</span>
                </div>
              </div>

              <div class="space-y-3">
                <div class="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200">
                  <div class="flex items-center justify-between mb-1">
                    <span class="text-xs font-bold text-sky-900">Bản T1 (Informed)</span>
                    <button onclick="copyToField('${item.id}', 't1', 't12')" class="text-[11px] font-semibold text-sky-700 hover:underline">Chép sang T-12 →</button>
                  </div>
                  <p class="text-sm text-slate-800">${item.t1 ? escapeHtml(item.t1) : '<em class="text-slate-400">Chưa có dữ liệu T1</em>'}</p>
                  ${item.t1Note ? `<p class="text-xs text-slate-500 mt-1.5 pt-1.5 border-t border-sky-100"><strong>Ghi chú T1:</strong> ${escapeHtml(item.t1Note)}</p>` : ''}
                </div>

                <div class="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200">
                  <div class="flex items-center justify-between mb-1">
                    <span class="text-xs font-bold text-blue-900">Bản T2 (Uninformed)</span>
                    <button onclick="copyToField('${item.id}', 't2', 't12')" class="text-[11px] font-semibold text-blue-700 hover:underline">Chép sang T-12 →</button>
                  </div>
                  <p class="text-sm text-slate-800">${item.t2 ? escapeHtml(item.t2) : '<em class="text-slate-400">Chưa có dữ liệu T2</em>'}</p>
                  ${item.t2Note ? `<p class="text-xs text-slate-500 mt-1.5 pt-1.5 border-t border-blue-100"><strong>Ghi chú T2:</strong> ${escapeHtml(item.t2Note)}</p>` : ''}
                </div>

                <div>
                  <label class="block text-xs font-semibold text-sky-950 mb-1">Bản tổng hợp thống nhất (T-12)</label>
                  <textarea rows="2" data-bind-item="${item.id}:t12" oninput="updateItemField('${item.id}', 't12', this.value)" class="w-full px-3 py-2 text-sm rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white">${escapeHtml(item.t12 || '')}</textarea>
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Biên bản giải quyết khác biệt</label>
                  <textarea rows="2" data-bind-item="${item.id}:t12Note" oninput="updateItemField('${item.id}', 't12Note', this.value)" class="w-full px-3 py-2 text-xs rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-sky-50/30">${escapeHtml(item.t12Note || '')}</textarea>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderBack() {
  const effRole = getEffectiveRole();
  const isLockedBT1 = effRole === 'bt1';
  const isLockedBT2 = effRole === 'bt2';
  const activeBT = isLockedBT1 ? 'bt1' : (isLockedBT2 ? 'bt2' : state.backSubTab);
  const noteField = activeBT === 'bt1' ? 'bt1Note' : 'bt2Note';
  const p = calcProgress();
  const filteredIds = getFilteredItemIds(activeBT);

  return `
    <div class="space-y-5">
      <div class="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex items-start gap-3">
        <svg class="w-5 h-5 text-amber-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
        </svg>
        <div class="text-xs text-amber-900">
          <strong class="font-bold">CHẾ ĐỘ LÀM MÙ NGHIÊM NGẶT (BLINDED BACK-TRANSLATION):</strong> Theo chuẩn Beaton et al. (2000), Bản gốc Tiếng Anh, T1, T2 và bản dịch ngược còn lại đã được <strong>ẩn hoàn toàn</strong>. Dịch giả chỉ dựa duy nhất vào bản Tiếng Việt <strong>T-12</strong> để dịch ngược sang Tiếng Anh.
        </div>
      </div>

      <div class="bg-white rounded-2xl p-5 border border-sky-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="space-y-1">
          <div class="flex items-center gap-2 flex-wrap">
            <h2 class="text-lg font-bold text-sky-950">Giai đoạn III: Dịch ngược (${activeBT.toUpperCase()})</h2>
            <span class="px-2.5 py-0.5 text-xs font-bold rounded-full bg-sky-100 text-sky-800 border border-sky-200">
              Tiến độ: ${p.counts[activeBT]}/${p.total} (${p[activeBT]}%)
            </span>
          </div>
          <p class="text-xs text-slate-500">Dịch ngược từ bản Tiếng Việt T-12 sang Tiếng Anh để kiểm tra tính nhất quán về nội dung.</p>
        </div>
        ${(!isLockedBT1 && !isLockedBT2) ? `
          <div class="flex items-center gap-2">
            <button onclick="switchBackSubTab('bt1')" class="px-4 py-2 text-xs font-semibold rounded-xl transition ${activeBT === 'bt1' ? 'bg-sky-500 text-white shadow-sm' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'}">Bản BT1</button>
            <button onclick="switchBackSubTab('bt2')" class="px-4 py-2 text-xs font-semibold rounded-xl transition ${activeBT === 'bt2' ? 'bg-sky-500 text-white shadow-sm' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'}">Bản BT2</button>
          </div>
        ` : ''}
      </div>

      ${renderFilterBar(activeBT)}

      <div class="space-y-4">
        ${filteredIds.map(id => {
          const item = state.items[id];
          return `
            <div class="bg-white rounded-2xl p-5 border border-sky-100 shadow-sm space-y-3.5">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <span class="px-2 py-0.5 text-xs font-bold rounded-md bg-sky-500 text-white">${item.id}</span>
                  <span class="text-xs font-medium text-sky-700">${item.groupLabel}</span>
                </div>
                ${(item[activeBT] || '').trim() ? '<span class="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">✓ Đã dịch ngược</span>' : '<span class="text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">Chưa dịch ngược</span>'}
              </div>

              <div class="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200">
                <div class="text-[11px] font-semibold uppercase tracking-wider text-sky-600 mb-1">Bản Tiếng Việt cần dịch ngược (T-12)</div>
                <div class="text-sm font-semibold text-sky-950">
                  ${item.t12 ? escapeHtml(item.t12) : '<span class="text-rose-600 italic font-normal">Chưa có nội dung bản tổng hợp T-12. Vui lòng chờ Giai đoạn II hoàn tất.</span>'}
                </div>
              </div>

              <div class="space-y-3">
                <div>
                  <label class="block text-xs font-semibold text-sky-950 mb-1">Bản dịch ngược Tiếng Anh (${activeBT.toUpperCase()} — English)</label>
                  <textarea rows="2" data-bind-item="${item.id}:${activeBT}" oninput="updateItemField('${item.id}', '${activeBT}', this.value)" class="w-full px-3 py-2 text-sm rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white">${escapeHtml(item[activeBT] || '')}</textarea>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Ghi chú về từ ngữ chưa rõ nghĩa trong T-12</label>
                  <textarea rows="2" data-bind-item="${item.id}:${noteField}" oninput="updateItemField('${item.id}', '${noteField}', this.value)" class="w-full px-3 py-2 text-xs rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-sky-50/30">${escapeHtml(item[noteField] || '')}</textarea>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderExpert() {
  const p = calcProgress();
  const filteredIds = getFilteredItemIds('preFinal');
  const eqLabels = [
    { key: 'semantic', label: 'Ngữ nghĩa (Semantic)' },
    { key: 'idiomatic', label: 'Thành ngữ (Idiomatic)' },
    { key: 'experiential', label: 'Kinh nghiệm (Experiential)' },
    { key: 'conceptual', label: 'Khái niệm (Conceptual)' }
  ];

  return `
    <div class="space-y-5">
      <div class="bg-white rounded-2xl p-5 border border-sky-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="space-y-1">
          <div class="flex items-center gap-2 flex-wrap">
            <h2 class="text-lg font-bold text-sky-950">Giai đoạn IV: Hội đồng Chuyên gia</h2>
            <span class="px-2.5 py-0.5 text-xs font-bold rounded-full bg-sky-100 text-sky-800 border border-sky-200">
              Tiến độ Pre-final: ${p.counts.preFinal}/${p.total} (${p.preFinal}%)
            </span>
          </div>
          <p class="text-xs text-slate-500">Đối chiếu toàn diện 6 phiên bản, đánh giá 4 tiêu chí tương đương của Beaton và chốt bản Tiền chính thức.</p>
        </div>
        <button onclick="openPreviewModal()" class="px-4 py-2.5 text-xs font-semibold rounded-xl bg-sky-500 hover:bg-sky-600 text-white shadow-sm transition flex items-center gap-2 self-start md:self-center">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.478 0-8.268-2.943-9.542-7z"/></svg>
          Xem trước Pre-final
        </button>
      </div>

      ${renderFilterBar('preFinal')}

      <div class="space-y-5">
        ${filteredIds.map(id => {
          const item = state.items[id];
          return `
            <div class="bg-white rounded-2xl p-5 border border-sky-100 shadow-sm space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 pb-2.5">
                <div class="flex items-center gap-2">
                  <span class="px-2 py-0.5 text-xs font-bold rounded-md bg-sky-500 text-white">${item.id}</span>
                  <span class="text-xs font-medium text-sky-700">${item.groupLabel}</span>
                </div>
                <button onclick="copyToField('${item.id}', 't12', 'preFinal')" class="text-xs font-semibold text-sky-700 hover:underline">Chép T-12 sang Tiền chính thức →</button>
              </div>

              <div class="space-y-2 text-xs">
                <div class="p-3 rounded-xl bg-sky-50/80 border border-sky-200">
                  <div class="font-bold text-sky-800 mb-0.5">1. Bản gốc (EN)</div>
                  <div class="text-sky-950 font-medium">${escapeHtml(item.source)}</div>
                </div>
                <div class="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
                  <div class="font-bold text-blue-800 mb-0.5">2. Dịch xuôi T1 (VI)</div>
                  <div class="text-slate-800">${item.t1 ? escapeHtml(item.t1) : '<em class="text-slate-400">Trống</em>'}</div>
                </div>
                <div class="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
                  <div class="font-bold text-blue-800 mb-0.5">3. Dịch xuôi T2 (VI)</div>
                  <div class="text-slate-800">${item.t2 ? escapeHtml(item.t2) : '<em class="text-slate-400">Trống</em>'}</div>
                </div>
                <div class="p-3 rounded-xl bg-sky-100/60 border border-sky-200">
                  <div class="font-bold text-sky-900 mb-0.5">4. Tổng hợp T-12 (VI)</div>
                  <div class="text-slate-900 font-medium">${item.t12 ? escapeHtml(item.t12) : '<em class="text-slate-400">Trống</em>'}</div>
                </div>
                <div class="p-3 rounded-xl bg-amber-50/50 border border-amber-200/70">
                  <div class="font-bold text-amber-900 mb-0.5">5. Dịch ngược BT1 (EN)</div>
                  <div class="text-slate-800">${item.bt1 ? escapeHtml(item.bt1) : '<em class="text-slate-400">Trống</em>'}</div>
                </div>
                <div class="p-3 rounded-xl bg-amber-50/50 border border-amber-200/70">
                  <div class="font-bold text-amber-900 mb-0.5">6. Dịch ngược BT2 (EN)</div>
                  <div class="text-slate-800">${item.bt2 ? escapeHtml(item.bt2) : '<em class="text-slate-400">Trống</em>'}</div>
                </div>
              </div>

              <div class="p-3.5 rounded-xl bg-sky-50/50 border border-sky-100">
                <div class="text-xs font-bold text-sky-950 mb-2">Đánh giá 4 tiêu chí tương đương (Nhấn để đổi trạng thái)</div>
                <div class="flex flex-wrap gap-2">
                  ${eqLabels.map(eq => {
                    const val = item.eq[eq.key] || 'pending';
                    const styles = {
                      pending: 'bg-white border-sky-200 text-slate-600',
                      pass:    'bg-emerald-100 border-emerald-400 text-emerald-800',
                      revise:  'bg-rose-100 border-rose-400 text-rose-800'
                    };
                    const icons = { pending: '○', pass: '✓ Đạt:', revise: '✕ Sửa:' };
                    return `
                      <button onclick="cycleEquivalence('${item.id}', '${eq.key}')" class="px-3 py-1.5 text-xs font-semibold rounded-lg border transition ${styles[val]}">
                        ${icons[val]} ${eq.label}
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>

              <div class="space-y-3">
                <div>
                  <label class="block text-xs font-semibold text-sky-950 mb-1">Bản Tiền chính thức (Pre-final Version — Tiếng Việt)</label>
                  <textarea rows="2" data-bind-item="${item.id}:preFinal" oninput="updateItemField('${item.id}', 'preFinal', this.value)" class="w-full px-3 py-2 text-sm rounded-xl border border-sky-300 focus:ring-2 focus:ring-sky-400 outline-none bg-sky-50/20">${escapeHtml(item.preFinal || '')}</textarea>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Quyết định / Ghi chú Hội đồng</label>
                  <textarea rows="2" data-bind-item="${item.id}:expertNote" oninput="updateItemField('${item.id}', 'expertNote', this.value)" class="w-full px-3 py-2 text-xs rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-sky-50/30">${escapeHtml(item.expertNote || '')}</textarea>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderFilterBar(targetField) {
  const filters = [
    { key: 'ALL', label: 'Tất cả (25)' },
    { key: 'A', label: 'Hướng dẫn (5)' },
    { key: 'B', label: 'Thang đo (5)' },
    { key: 'C', label: '10 Câu hỏi & Phần (14)' },
    { key: 'UNFINISHED', label: 'Chưa hoàn thành' }
  ];
  return `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
      <div class="flex flex-wrap items-center gap-1.5">
        ${filters.map(f => `
          <button onclick="setFilter('${f.key}')" class="px-3 py-1.5 text-xs font-medium rounded-lg transition ${
            state.filterGroup === f.key
              ? 'bg-sky-500 text-white shadow-sm'
              : 'bg-white border border-sky-200 text-sky-800 hover:bg-sky-50'
          }">
            ${f.label}
          </button>
        `).join('')}
      </div>
      <div class="relative w-full sm:w-64">
        <input type="text" aria-label="Tìm kiếm" value="${escapeHtml(state.searchQuery)}" oninput="setSearchQuery(this.value)" class="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-sky-200 bg-white focus:ring-2 focus:ring-sky-400 outline-none" />
        <svg class="w-3.5 h-3.5 text-sky-400 absolute left-2.5 top-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
      </div>
    </div>
  `;
}

function renderAccounts() {
  return `
    <div class="space-y-5">
      <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-lg font-bold text-navy-900">Quản lý Tài khoản Chuyên gia (Cấp quyền tự động)</h2>
          <p class="text-xs text-slate-500 mt-0.5">Tạo tài khoản Email & Mật khẩu gửi cho từng chuyên gia. Khi đăng nhập, hệ thống sẽ tự nhận dạng vai trò và khóa đúng quyền làm mù.</p>
        </div>
        <button onclick="openAccountModal()" class="px-4 py-2.5 text-xs font-semibold rounded-xl bg-medical-600 hover:bg-medical-700 text-white shadow-sm transition flex items-center gap-1.5 self-start sm:self-center">
          <span>+ Cấp tài khoản mới</span>
        </button>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <th class="px-4 py-3 font-semibold">Chuyên gia</th>
                <th class="px-4 py-3 font-semibold">Vai trò (Tự nhận dạng)</th>
                <th class="px-4 py-3 font-semibold">Email đăng nhập</th>
                <th class="px-4 py-3 font-semibold">Xác thực</th>
                <th class="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-xs">
              ${state.accounts.map(acc => `
                <tr class="hover:bg-slate-50/70 transition">
                  <td class="px-4 py-3">
                    <div class="font-bold text-navy-900">${escapeHtml(acc.name)}</div>
                    <div class="text-[11px] text-slate-500">${escapeHtml(acc.degree || '')} ${acc.org ? '• ' + escapeHtml(acc.org) : ''}</div>
                  </td>
                  <td class="px-4 py-3">
                    <span class="inline-block px-2.5 py-1 rounded-lg font-semibold text-[11px] ${
                      acc.role === 'coordinator' ? 'bg-navy-900 text-white' :
                      (acc.role === 'bt1' || acc.role === 'bt2' || acc.role === 't1' || acc.role === 't2') ? 'bg-amber-100 text-amber-900' :
                      'bg-medical-100 text-medical-700'
                    }">
                      ${ROLE_LABELS[acc.role] || acc.role}
                    </span>
                  </td>
                  <td class="px-4 py-3 font-mono text-slate-700">${escapeHtml(acc.email)}</td>
                  <td class="px-4 py-3 text-[11px] text-emerald-700 font-medium">Firebase Email/Password</td>
                  <td class="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                    <button onclick="copyInviteInfo('${escapeAttr(acc.id)}')" class="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition">
                      Sao chép mời
                    </button>
                    <button onclick="openAccountModal('${escapeAttr(acc.id)}')" class="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold transition">
                      Sửa
                    </button>
                    ${acc.email !== state.currentUser.email ? `
                      <button onclick="confirmDeleteAccount('${escapeAttr(acc.id)}')" class="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold transition">
                        Xóa
                      </button>
                    ` : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderForward() {
  const effRole = getEffectiveRole();
  const isLockedT1 = effRole === 't1';
  const isLockedT2 = effRole === 't2';
  const activeT = isLockedT1 ? 't1' : (isLockedT2 ? 't2' : state.forwardSubTab);
  const noteField = activeT === 't1' ? 't1Note' : 't2Note';
  const p = calcProgress();
  const filteredIds = getFilteredItemIds(activeT);

  return `
    <div class="space-y-5">
      <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="space-y-1">
          <div class="flex items-center gap-2 flex-wrap">
            <h2 class="text-lg font-bold text-navy-900">Giai đoạn I: Dịch xuôi (${activeT.toUpperCase()})</h2>
            <span class="px-2.5 py-0.5 text-xs font-bold rounded-full bg-medical-50 text-medical-700 border border-medical-600/20">
              Tiến độ: ${p.counts[activeT]}/${p.total} (${p[activeT]}%)
            </span>
          </div>
          <p class="text-xs text-slate-500">
            ${activeT === 't1'
              ? 'Bản T1 (Informed): Dịch giả có chuyên môn y tế, nắm rõ khái niệm lâm sàng của thang đo.'
              : 'Bản T2 (Uninformed): Dịch giả không có chuyên môn y tế, phản ánh ngôn ngữ đời thường tự nhiên.'}
          </p>
        </div>
        ${(!isLockedT1 && !isLockedT2) ? `
          <div class="flex items-center gap-2">
            <button onclick="switchForwardSubTab('t1')" class="px-4 py-2 text-xs font-semibold rounded-xl transition ${activeT === 't1' ? 'bg-medical-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">Bản T1 (Informed)</button>
            <button onclick="switchForwardSubTab('t2')" class="px-4 py-2 text-xs font-semibold rounded-xl transition ${activeT === 't2' ? 'bg-medical-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">Bản T2 (Uninformed)</button>
          </div>
        ` : ''}
      </div>

      ${renderFilterBar(activeT)}

      <div class="space-y-4">
        ${filteredIds.length === 0 ? `<div class="bg-white rounded-2xl p-8 text-center text-sm text-slate-500 border border-slate-200">Không có mục nào khớp với bộ lọc hiện tại.</div>` : ''}
        ${filteredIds.map(id => {
          const item = state.items[id];
          return `
            <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span class="px-2 py-0.5 text-xs font-bold rounded-md bg-navy-900 text-white">${item.id}</span>
                  <span class="text-xs font-medium text-slate-500">${item.groupLabel}</span>
                </div>
                ${(item[activeT] || '').trim() ? '<span class="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full">✓ Đã dịch</span>' : '<span class="text-xs font-semibold text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-full">Chưa dịch</span>'}
              </div>

              <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Bản gốc Tiếng Anh (Source EN)</div>
                <div class="text-sm font-semibold text-navy-900">${escapeHtml(item.source)}</div>
              </div>

              <div class="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div class="lg:col-span-2">
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Bản dịch Tiếng Việt (${activeT.toUpperCase()})</label>
                  <textarea rows="2" data-bind-item="${item.id}:${activeT}" oninput="updateItemField('${item.id}', '${activeT}', this.value)" placeholder="Nhập bản dịch Tiếng Việt (tự động lưu lên Firebase)..." class="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-medical-600 focus:border-medical-600 outline-none">${escapeHtml(item[activeT] || '')}</textarea>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Ghi chú / Khó khăn khi dịch</label>
                  <textarea rows="2" data-bind-item="${item.id}:${noteField}" oninput="updateItemField('${item.id}', '${noteField}', this.value)" placeholder="Ghi chú từ ngữ khó, đa nghĩa..." class="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:ring-2 focus:ring-medical-600 focus:border-medical-600 outline-none bg-slate-50/50">${escapeHtml(item[noteField] || '')}</textarea>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderSynthesis() {
  const p = calcProgress();
  const filteredIds = getFilteredItemIds('t12');

  return `
    <div class="space-y-5">
      <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
        <div class="flex items-center gap-2 flex-wrap">
          <h2 class="text-lg font-bold text-navy-900">Giai đoạn II: Tổng hợp Bản dịch (Synthesis T-12)</h2>
          <span class="px-2.5 py-0.5 text-xs font-bold rounded-full bg-medical-50 text-medical-700 border border-medical-600/20">
            Tiến độ T-12: ${p.counts.t12}/${p.total} (${p.t12}%)
          </span>
        </div>
        <p class="text-xs text-slate-500 mt-1">Đối chiếu bản gốc, T1 và T2 (cập nhật thời gian thực từ Firebase) để thống nhất bản dịch chung T-12.</p>
        ${(p.t1 < 100 || p.t2 < 100) ? `
          <div class="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
            <svg class="w-4 h-4 shrink-0 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
            <span><strong>Tiến độ dịch xuôi:</strong> T1 đạt ${p.t1}% (${p.counts.t1}/${p.total}) • T2 đạt ${p.t2}% (${p.counts.t2}/${p.total}).</span>
          </div>
        ` : ''}
      </div>

      ${renderFilterBar('t12')}

      <div class="space-y-4">
        ${filteredIds.map(id => {
          const item = state.items[id];
          return `
            <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div class="flex items-center gap-2">
                  <span class="px-2 py-0.5 text-xs font-bold rounded-md bg-navy-900 text-white">${item.id}</span>
                  <span class="text-sm font-semibold text-navy-900">${escapeHtml(item.source)}</span>
                </div>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div class="p-3.5 rounded-xl bg-blue-50/50 border border-blue-200/70">
                  <div class="flex items-center justify-between mb-1">
                    <span class="text-xs font-bold text-blue-900">Bản T1 (Informed)</span>
                    <button onclick="copyToField('${item.id}', 't1', 't12')" class="text-[11px] font-semibold text-blue-700 hover:underline">Chép sang T-12 →</button>
                  </div>
                  <p class="text-sm text-slate-800">${item.t1 ? escapeHtml(item.t1) : '<em class="text-slate-400">Chưa có dữ liệu T1</em>'}</p>
                  ${item.t1Note ? `<p class="text-xs text-slate-500 mt-1.5 pt-1.5 border-t border-blue-100"><strong>Ghi chú T1:</strong> ${escapeHtml(item.t1Note)}</p>` : ''}
                </div>

                <div class="p-3.5 rounded-xl bg-teal-50/50 border border-teal-200/70">
                  <div class="flex items-center justify-between mb-1">
                    <span class="text-xs font-bold text-teal-900">Bản T2 (Uninformed)</span>
                    <button onclick="copyToField('${item.id}', 't2', 't12')" class="text-[11px] font-semibold text-teal-700 hover:underline">Chép sang T-12 →</button>
                  </div>
                  <p class="text-sm text-slate-800">${item.t2 ? escapeHtml(item.t2) : '<em class="text-slate-400">Chưa có dữ liệu T2</em>'}</p>
                  ${item.t2Note ? `<p class="text-xs text-slate-500 mt-1.5 pt-1.5 border-t border-teal-100"><strong>Ghi chú T2:</strong> ${escapeHtml(item.t2Note)}</p>` : ''}
                </div>
              </div>

              <div class="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div class="lg:col-span-2">
                  <label class="block text-xs font-semibold text-navy-900 mb-1">Bản tổng hợp thống nhất (T-12)</label>
                  <textarea rows="2" data-bind-item="${item.id}:t12" oninput="updateItemField('${item.id}', 't12', this.value)" placeholder="Nhập bản dịch tổng hợp T-12..." class="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-medical-600 outline-none">${escapeHtml(item.t12 || '')}</textarea>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Biên bản giải quyết khác biệt</label>
                  <textarea rows="2" data-bind-item="${item.id}:t12Note" oninput="updateItemField('${item.id}', 't12Note', this.value)" placeholder="Lý do chọn từ ngữ, cách xử lý khác biệt..." class="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:ring-2 focus:ring-medical-600 outline-none bg-slate-50/50">${escapeHtml(item.t12Note || '')}</textarea>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderBack() {
  const effRole = getEffectiveRole();
  const isLockedBT1 = effRole === 'bt1';
  const isLockedBT2 = effRole === 'bt2';
  const activeBT = isLockedBT1 ? 'bt1' : (isLockedBT2 ? 'bt2' : state.backSubTab);
  const noteField = activeBT === 'bt1' ? 'bt1Note' : 'bt2Note';
  const p = calcProgress();
  const filteredIds = getFilteredItemIds(activeBT);

  return `
    <div class="space-y-5">
      <div class="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex items-start gap-3">
        <svg class="w-5 h-5 text-amber-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
        </svg>
        <div class="text-xs text-amber-900">
          <strong class="font-bold">CHẾ ĐỘ LÀM MÙ NGHIÊM NGẶT (BLINDED BACK-TRANSLATION):</strong> Theo chuẩn Beaton et al. (2000), Bản gốc Tiếng Anh, T1, T2 và bản dịch ngược còn lại đã được <strong>ẩn hoàn toàn</strong>. Dịch giả chỉ dựa duy nhất vào bản Tiếng Việt <strong>T-12</strong> để dịch ngược sang Tiếng Anh.
        </div>
      </div>

      <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="space-y-1">
          <div class="flex items-center gap-2 flex-wrap">
            <h2 class="text-lg font-bold text-navy-900">Giai đoạn III: Dịch ngược (${activeBT.toUpperCase()})</h2>
            <span class="px-2.5 py-0.5 text-xs font-bold rounded-full bg-medical-50 text-medical-700 border border-medical-600/20">
              Tiến độ: ${p.counts[activeBT]}/${p.total} (${p[activeBT]}%)
            </span>
          </div>
          <p class="text-xs text-slate-500">Dịch ngược từ bản Tiếng Việt T-12 sang Tiếng Anh để kiểm tra tính nhất quán về nội dung.</p>
        </div>
        ${(!isLockedBT1 && !isLockedBT2) ? `
          <div class="flex items-center gap-2">
            <button onclick="switchBackSubTab('bt1')" class="px-4 py-2 text-xs font-semibold rounded-xl transition ${activeBT === 'bt1' ? 'bg-medical-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">Bản BT1</button>
            <button onclick="switchBackSubTab('bt2')" class="px-4 py-2 text-xs font-semibold rounded-xl transition ${activeBT === 'bt2' ? 'bg-medical-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">Bản BT2</button>
          </div>
        ` : ''}
      </div>

      ${renderFilterBar(activeBT)}

      <div class="space-y-4">
        ${filteredIds.map(id => {
          const item = state.items[id];
          return `
            <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <span class="px-2 py-0.5 text-xs font-bold rounded-md bg-navy-900 text-white">${item.id}</span>
                  <span class="text-xs font-medium text-slate-500">${item.groupLabel}</span>
                </div>
                ${(item[activeBT] || '').trim() ? '<span class="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full">✓ Đã dịch ngược</span>' : '<span class="text-xs font-semibold text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-full">Chưa dịch ngược</span>'}
              </div>

              <div class="p-3.5 rounded-xl bg-teal-50/60 border border-teal-200">
                <div class="text-[11px] font-semibold uppercase tracking-wider text-teal-700 mb-1">Bản Tiếng Việt cần dịch ngược (T-12)</div>
                <div class="text-sm font-semibold text-navy-900">
                  ${item.t12 ? escapeHtml(item.t12) : '<span class="text-rose-600 italic font-normal">Chưa có nội dung bản tổng hợp T-12. Vui lòng chờ Giai đoạn II hoàn tất.</span>'}
                </div>
              </div>

              <div class="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div class="lg:col-span-2">
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Bản dịch ngược Tiếng Anh (${activeBT.toUpperCase()} — English)</label>
                  <textarea rows="2" data-bind-item="${item.id}:${activeBT}" oninput="updateItemField('${item.id}', '${activeBT}', this.value)" placeholder="Enter English back-translation..." class="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-medical-600 outline-none">${escapeHtml(item[activeBT] || '')}</textarea>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Ghi chú về từ ngữ chưa rõ nghĩa trong T-12</label>
                  <textarea rows="2" data-bind-item="${item.id}:${noteField}" oninput="updateItemField('${item.id}', '${noteField}', this.value)" placeholder="Ghi chú nếu bản Tiếng Việt T-12 khó hiểu..." class="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:ring-2 focus:ring-medical-600 outline-none bg-slate-50/50">${escapeHtml(item[noteField] || '')}</textarea>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderExpert() {
  const p = calcProgress();
  const filteredIds = getFilteredItemIds('preFinal');
  const eqLabels = [
    { key: 'semantic', label: 'Ngữ nghĩa (Semantic)' },
    { key: 'idiomatic', label: 'Thành ngữ (Idiomatic)' },
    { key: 'experiential', label: 'Kinh nghiệm (Experiential)' },
    { key: 'conceptual', label: 'Khái niệm (Conceptual)' }
  ];

  return `
    <div class="space-y-5">
      <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="space-y-1">
          <div class="flex items-center gap-2 flex-wrap">
            <h2 class="text-lg font-bold text-navy-900">Giai đoạn IV: Hội đồng Chuyên gia</h2>
            <span class="px-2.5 py-0.5 text-xs font-bold rounded-full bg-medical-50 text-medical-700 border border-medical-600/20">
              Tiến độ Pre-final: ${p.counts.preFinal}/${p.total} (${p.preFinal}%)
            </span>
          </div>
          <p class="text-xs text-slate-500">Đối chiếu toàn diện 6 phiên bản, đánh giá 4 tiêu chí tương đương của Beaton và chốt bản Tiền chính thức.</p>
        </div>
        <button onclick="openPreviewModal()" class="px-4 py-2.5 text-xs font-semibold rounded-xl bg-medical-600 hover:bg-medical-700 text-white shadow-sm transition flex items-center gap-2 self-start md:self-center">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.478 0-8.268-2.943-9.542-7z"/></svg>
          Xem trước Pre-final
        </button>
      </div>

      ${renderFilterBar('preFinal')}

      <div class="space-y-5">
        ${filteredIds.map(id => {
          const item = state.items[id];
          return `
            <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div class="flex items-center gap-2">
                  <span class="px-2 py-0.5 text-xs font-bold rounded-md bg-navy-900 text-white">${item.id}</span>
                  <span class="text-xs font-medium text-slate-500">${item.groupLabel}</span>
                </div>
                <button onclick="copyToField('${item.id}', 't12', 'preFinal')" class="text-xs font-semibold text-medical-700 hover:underline">Chép T-12 sang Tiền chính thức →</button>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                <div class="p-3 rounded-xl bg-slate-100 border border-slate-200">
                  <div class="font-bold text-slate-600 mb-1">1. Bản gốc (EN)</div>
                  <div class="text-navy-900 font-medium">${escapeHtml(item.source)}</div>
                </div>
                <div class="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
                  <div class="font-bold text-blue-800 mb-1">2. Dịch xuôi T1 (VI)</div>
                  <div class="text-slate-800">${item.t1 ? escapeHtml(item.t1) : '<em class="text-slate-400">Trống</em>'}</div>
                </div>
                <div class="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
                  <div class="font-bold text-blue-800 mb-1">3. Dịch xuôi T2 (VI)</div>
                  <div class="text-slate-800">${item.t2 ? escapeHtml(item.t2) : '<em class="text-slate-400">Trống</em>'}</div>
                </div>
                <div class="p-3 rounded-xl bg-teal-50/60 border border-teal-200">
                  <div class="font-bold text-teal-900 mb-1">4. Tổng hợp T-12 (VI)</div>
                  <div class="text-slate-900 font-medium">${item.t12 ? escapeHtml(item.t12) : '<em class="text-slate-400">Trống</em>'}</div>
                </div>
                <div class="p-3 rounded-xl bg-amber-50/50 border border-amber-200/70">
                  <div class="font-bold text-amber-900 mb-1">5. Dịch ngược BT1 (EN)</div>
                  <div class="text-slate-800">${item.bt1 ? escapeHtml(item.bt1) : '<em class="text-slate-400">Trống</em>'}</div>
                </div>
                <div class="p-3 rounded-xl bg-amber-50/50 border border-amber-200/70">
                  <div class="font-bold text-amber-900 mb-1">6. Dịch ngược BT2 (EN)</div>
                  <div class="text-slate-800">${item.bt2 ? escapeHtml(item.bt2) : '<em class="text-slate-400">Trống</em>'}</div>
                </div>
              </div>

              <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div class="text-xs font-bold text-navy-900 mb-2">Đánh giá 4 tiêu chí tương đương (Nhấn để đổi trạng thái)</div>
                <div class="flex flex-wrap gap-2">
                  ${eqLabels.map(eq => {
                    const val = item.eq[eq.key] || 'pending';
                    const styles = {
                      pending: 'bg-white border-slate-300 text-slate-600',
                      pass:    'bg-emerald-100 border-emerald-400 text-emerald-800',
                      revise:  'bg-rose-100 border-rose-400 text-rose-800'
                    };
                    const icons = { pending: '○', pass: '✓ Đạt:', revise: '✕ Sửa:' };
                    return `
                      <button onclick="cycleEquivalence('${item.id}', '${eq.key}')" class="px-3 py-1.5 text-xs font-semibold rounded-lg border transition ${styles[val]}">
                        ${icons[val]} ${eq.label}
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>

              <div class="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div class="lg:col-span-2">
                  <label class="block text-xs font-semibold text-navy-900 mb-1">Bản Tiền chính thức (Pre-final Version — Tiếng Việt)</label>
                  <textarea rows="2" data-bind-item="${item.id}:preFinal" oninput="updateItemField('${item.id}', 'preFinal', this.value)" placeholder="Nhập câu hoàn chỉnh sau khi Hội đồng thông qua..." class="w-full px-3 py-2 text-sm rounded-xl border border-medical-600/40 focus:ring-2 focus:ring-medical-600 outline-none bg-medical-50/20">${escapeHtml(item.preFinal || '')}</textarea>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Quyết định / Ghi chú Hội đồng</label>
                  <textarea rows="2" data-bind-item="${item.id}:expertNote" oninput="updateItemField('${item.id}', 'expertNote', this.value)" placeholder="Ghi nhận đồng thuận của Hội đồng..." class="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:ring-2 focus:ring-medical-600 outline-none bg-slate-50/50">${escapeHtml(item.expertNote || '')}</textarea>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderFilterBar(targetField) {
  const filters = [
    { key: 'ALL', label: 'Tất cả (25)' },
    { key: 'A', label: 'Hướng dẫn (5)' },
    { key: 'B', label: 'Thang đo (5)' },
    { key: 'C', label: '10 Câu hỏi & Phần (14)' },
    { key: 'UNFINISHED', label: 'Chưa hoàn thành' }
  ];
  return `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
      <div class="flex flex-wrap items-center gap-1.5">
        ${filters.map(f => `
          <button onclick="setFilter('${f.key}')" class="px-3 py-1.5 text-xs font-medium rounded-lg transition ${
            state.filterGroup === f.key
              ? 'bg-navy-900 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
          }">
            ${f.label}
          </button>
        `).join('')}
      </div>
      <div class="relative w-full sm:w-64">
        <input type="text" value="${escapeHtml(state.searchQuery)}" oninput="setSearchQuery(this.value)" placeholder="Tìm theo ID hoặc từ khóa..." class="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-medical-600 outline-none" />
        <svg class="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
      </div>
    </div>
  `;
}

function getFilteredItemIds(targetField) {
  const q = (state.searchQuery || '').trim().toLowerCase();
  const effRole = getEffectiveRole();
  const isBackRole = effRole === 'bt1' || effRole === 'bt2';

  return DEFAULT_SOURCE_ITEMS.map(i => i.id).filter(id => {
    const item = state.items[id];
    let matchGroup = true;
    if (state.filterGroup === 'UNFINISHED') matchGroup = !(item[targetField] || '').trim();
    else if (state.filterGroup !== 'ALL') matchGroup = item.group === state.filterGroup;

    if (!matchGroup) return false;
    if (!q) return true;

    if (isBackRole) {
      return item.id.toLowerCase().includes(q) ||
             (item.t12 || '').toLowerCase().includes(q) ||
             (item[targetField] || '').toLowerCase().includes(q);
    }
    return item.id.toLowerCase().includes(q) ||
           (item.source || '').toLowerCase().includes(q) ||
           (item[targetField] || '').toLowerCase().includes(q);
  });
}

// ============================================================================
// 8. XỬ LÝ TƯƠNG TÁC & QUẢN LÝ TÀI KHOẢN
// ============================================================================
function switchForwardSubTab(sub) { state.forwardSubTab = sub; renderAll(); }
function switchBackSubTab(sub) { state.backSubTab = sub; renderAll(); }
function setFilter(f) { state.filterGroup = f; renderAll(); }
function setSearchQuery(q) { state.searchQuery = q; renderAll(); }

function copyToField(id, fromField, toField) {
  const val = state.items[id][fromField] || '';
  if (!val.trim()) {
    showToast('Nguồn sao chép đang trống!', 'error');
    return;
  }
  updateItemField(id, toField, val);
  renderAll();
  showToast(`Đã sao chép từ ${fromField.toUpperCase()} sang ${toField.toUpperCase()}.`, 'success');
}

function cycleEquivalence(id, eqKey) {
  const order = ['pending', 'pass', 'revise'];
  const curr = state.items[id].eq[eqKey] || 'pending';
  const next = order[(order.indexOf(curr) + 1) % order.length];
  saveItemEquivalence(id, eqKey, next);
}

function openAccountModal(accId = null) {
  const title = document.getElementById('account-modal-title');
  const emailEl = document.getElementById('acc-email');
  const pwdGroup = document.getElementById('acc-password-group');
  const pwdEl = document.getElementById('acc-password');

  if (accId) {
    const acc = state.accounts.find(a => a.id === accId);
    if (!acc) return;
    title.textContent = 'Chỉnh sửa vai trò & hồ sơ chuyên gia';
    document.getElementById('acc-id').value = acc.id;
    emailEl.value = acc.email;
    emailEl.disabled = true;
    pwdGroup.classList.add('hidden');
    pwdEl.required = false;
    pwdEl.value = '';
    document.getElementById('acc-role').value = acc.role;
    document.getElementById('acc-name').value = acc.name;
    document.getElementById('acc-degree').value = acc.degree || '';
    document.getElementById('acc-specialty').value = acc.specialty || '';
    document.getElementById('acc-org').value = acc.org || '';
  } else {
    title.textContent = 'Cấp tài khoản Email & Mật khẩu mới';
    document.getElementById('account-form').reset();
    document.getElementById('acc-id').value = '';
    emailEl.disabled = false;
    pwdGroup.classList.remove('hidden');
    pwdEl.required = true;
  }
  openModal('account-modal');
}

async function saveAccountForm(e) {
  e.preventDefault();
  const existingId = document.getElementById('acc-id').value;
  const email = document.getElementById('acc-email').value.trim().toLowerCase();
  const password = document.getElementById('acc-password').value;
  let id = existingId || ('acc_' + Date.now());

  // Nếu tạo tài khoản mới: tạo trực tiếp trên Firebase Auth bằng Secondary App để không đăng xuất Điều phối viên
  if (!existingId && isCloudConnected && firebaseConfig) {
    if (!password || password.length < 6) {
      showToast('Mật khẩu phải có ít nhất 6 ký tự.', 'error');
      return;
    }
    try {
      setSyncStatus('saving', 'Đang tạo tài khoản Auth...');
      if (!secondaryApp) {
        secondaryApp = initializeApp(firebaseConfig, 'AccountCreatorApp');
      }
      const secondaryAuth = getAuth(secondaryApp);
      const cred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
      id = cred.user.uid;
      await signOut(secondaryAuth);
    } catch (authErr) {
      if (authErr.code === 'auth/email-already-in-use') {
        showToast('Email này đã tồn tại trên Firebase Auth, sẽ chỉ cập nhật phân quyền trong hệ thống.', 'info');
      } else {
        console.error('Create auth user error:', authErr);
        setSyncStatus('error');
        showToast('Không thể tạo tài khoản Auth: ' + (authErr.code || authErr.message), 'error');
        return;
      }
    }
  }

  const accData = {
    id,
    email,
    role: document.getElementById('acc-role').value,
    name: document.getElementById('acc-name').value.trim(),
    degree: document.getElementById('acc-degree').value.trim(),
    specialty: document.getElementById('acc-specialty').value.trim(),
    org: document.getElementById('acc-org').value.trim()
  };

  if (isCloudConnected && db && fbUser) {
    try {
      setSyncStatus('saving');
      await setDoc(getAccountDoc(id), accData, { merge: true });
      const expKey = accData.role === 'expert' ? 'chair' : accData.role;
      if (state.experts[expKey]) {
        await setDoc(getExpertsDoc(), {
          [expKey]: {
            name: accData.name,
            degree: accData.degree,
            specialty: accData.specialty,
            org: accData.org
          }
        }, { merge: true });
      }
      setSyncStatus('saved');
    } catch (err) {
      console.error('Error saving account:', err);
      showToast('Lỗi khi lưu thông tin tài khoản lên Firestore.', 'error');
      return;
    }
  }

  closeModal('account-modal');
  renderAll();
  showToast(existingId ? 'Đã cập nhật thông tin chuyên gia!' : 'Đã tạo tài khoản Email/Mật khẩu và lưu phân quyền thành công!', 'success');
}

function confirmDeleteAccount(accId) {
  const acc = state.accounts.find(a => a.id === accId);
  if (!acc) return;
  document.getElementById('confirm-title').textContent = 'Xóa tài khoản chuyên gia';
  document.getElementById('confirm-message').textContent = `Bạn có chắc muốn thu hồi tài khoản "${acc.name}" (${acc.email})?`;
  document.getElementById('confirm-ok-btn').onclick = async () => {
    if (!isCloudConnected || !db || !fbUser) {
      showToast('Chưa kết nối Firebase.', 'error');
      return;
    }
    try {
      await deleteDoc(getAccountDoc(accId));
    } catch (err) {
      showToast('Lỗi khi xóa tài khoản trên Firebase.', 'error');
      return;
    }
    closeModal('confirm-modal');
    renderAll();
    showToast('Đã xóa tài khoản khỏi Firebase.', 'info');
  };
  openModal('confirm-modal');
}

function copyInviteInfo(accId) {
  const acc = state.accounts.find(a => a.id === accId);
  if (!acc) return;
  const text = `Mời tham gia Thích nghi Xuyên văn hóa Back-PAQ-10 (Beaton 2000)\n- Chuyên gia: ${acc.name}\n- Vai trò tự nhận dạng: ${ROLE_LABELS[acc.role]}\n- Email đăng nhập: ${acc.email}\n- Mật khẩu: (Sử dụng mật khẩu Điều phối viên đã cấp)`;
  copyTextFallback(text);
  showToast(`Đã sao chép thông tin mời của ${acc.name}!`, 'success');
}

function copyTextFallback(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch (e) { console.error(e); }
  document.body.removeChild(ta);
}

// ============================================================================
// 9. MODALS, XUẤT/NHẬP JSON, CSV & IN BÁO CÁO PDF
// ============================================================================
function openModal(id) {
  const el = document.getElementById(id);
  el.classList.remove('hidden');
  el.classList.add('flex');
}

function closeModal(id) {
  const el = document.getElementById(id);
  el.classList.add('hidden');
  el.classList.remove('flex');
}

function openSourceModal() {
  const body = document.getElementById('source-modal-body');
  body.innerHTML = DEFAULT_SOURCE_ITEMS.map(meta => {
    const item = state.items[meta.id];
    return `
      <div class="flex flex-col sm:flex-row sm:items-center gap-2">
        <span class="w-28 shrink-0 text-xs font-bold text-navy-900">${item.id}</span>
        <input type="text" data-source-id="${item.id}" value="${escapeHtml(item.source)}" class="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-medical-600 outline-none" />
      </div>
    `;
  }).join('');
  openModal('source-modal');
}

async function saveSourceItems() {
  const inputs = document.querySelectorAll('#source-modal-body input[data-source-id]');
  setSyncStatus('saving');
  for (const inp of inputs) {
    const id = inp.getAttribute('data-source-id');
    if (state.items[id]) {
      state.items[id].source = inp.value;
      if (isCloudConnected && db) {
        await setDoc(getItemDoc(id), { source: inp.value }, { merge: true });
      }
    }
  }
  setSyncStatus('saved');
  closeModal('source-modal');
  renderAll();
  showToast('Đã cập nhật nội dung gốc lên Firebase.', 'success');
}

function openExportModal() {
  const isBlinded = ROLE_CONFIG[getEffectiveRole()].blinded;
  document.getElementById('btn-export-all-json').classList.toggle('hidden', isBlinded);
  document.getElementById('import-json-section').classList.toggle('hidden', isBlinded);
  document.getElementById('export-csv-section').classList.toggle('hidden', isBlinded);
  openModal('export-modal');
}

function buildPreFinalHTML() {
  const getTxt = (id) => {
    const it = state.items[id];
    return escapeHtml((it.preFinal || it.t12 || it.source).trim());
  };

  const sections = [
    { secId: 'SEC_1', items: ['ITEM_1', 'ITEM_2'] },
    { secId: 'SEC_2', items: ['ITEM_3', 'ITEM_4'] },
    { secId: 'SEC_3', items: ['ITEM_5', 'ITEM_6'] },
    { secId: 'SEC_4', items: ['ITEM_7', 'ITEM_8', 'ITEM_9', 'ITEM_10'] }
  ];

  return `
    <div class="bg-white p-6 sm:p-8 rounded-xl border border-slate-300 shadow-sm max-w-3xl mx-auto text-slate-900 space-y-5">
      <div class="border-b-2 border-navy-900 pb-3">
        <h2 class="text-xl font-bold text-navy-900">${getTxt('TITLE')}</h2>
        <p class="text-xs text-slate-600 mt-1">${getTxt('INST_1')} • ${getTxt('INST_2')} • ${getTxt('INST_3')}</p>
      </div>

      ${sections.map(sec => `
        <div class="space-y-2">
          <div class="bg-slate-100 px-3 py-1.5 font-bold text-xs uppercase tracking-wide text-navy-900 rounded">
            ${getTxt(sec.secId)}
          </div>
          <table class="w-full border-collapse text-xs">
            <thead>
              <tr class="border-b border-slate-300 text-slate-600">
                <th class="text-left py-2 pr-2 font-medium w-1/2">${getTxt('SCALE_PROMPT')}</th>
                <th class="text-center py-2 px-1 w-[10%]">${getTxt('SCALE_1')}</th>
                <th class="text-center py-2 px-1 w-[10%]">${getTxt('SCALE_2')}</th>
                <th class="text-center py-2 px-1 w-[10%]">${getTxt('SCALE_3')}</th>
                <th class="text-center py-2 px-1 w-[10%]">${getTxt('SCALE_4')}</th>
                <th class="text-center py-2 px-1 w-[10%]">${getTxt('SCALE_5')}</th>
              </tr>
            </thead>
            <tbody>
              ${sec.items.map(itemId => `
                <tr class="border-b border-slate-200">
                  <td class="py-2.5 pr-2 font-medium text-slate-800">${getTxt(itemId)}</td>
                  <td class="text-center py-2.5"><span class="inline-block w-4 h-4 border border-slate-500 rounded-sm"></span></td>
                  <td class="text-center py-2.5"><span class="inline-block w-4 h-4 border border-slate-500 rounded-sm"></span></td>
                  <td class="text-center py-2.5"><span class="inline-block w-4 h-4 border border-slate-500 rounded-sm"></span></td>
                  <td class="text-center py-2.5"><span class="inline-block w-4 h-4 border border-slate-500 rounded-sm"></span></td>
                  <td class="text-center py-2.5"><span class="inline-block w-4 h-4 border border-slate-500 rounded-sm"></span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `).join('')}

      <div class="pt-3 border-t border-slate-200 text-[11px] text-slate-500 italic">
        ${getTxt('ATTRIBUTION')}
      </div>
    </div>
  `;
}

function openPreviewModal() {
  document.getElementById('preview-modal-body').innerHTML = buildPreFinalHTML();
  openModal('preview-modal');
}

function exportJSON(scope) {
  const effRole = getEffectiveRole();
  let payload = { exportedAt: new Date().toISOString(), scope, role: effRole };
  if (scope === 'all' && !ROLE_CONFIG[effRole].blinded) {
    payload.experts = state.experts;
    payload.items = state.items;
  } else {
    const roleFields = {
      t1: ['t1', 't1Note'],
      t2: ['t2', 't2Note'],
      t12: ['t12', 't12Note'],
      bt1: ['bt1', 'bt1Note'],
      bt2: ['bt2', 'bt2Note'],
      expert: ['eq', 'preFinal', 'expertNote']
    }[effRole] || [];

    payload.experts = {};
    if (state.experts[effRole]) payload.experts[effRole] = state.experts[effRole];
    payload.items = {};
    Object.keys(state.items).forEach(id => {
      payload.items[id] = {};
      roleFields.forEach(f => { payload.items[id][f] = state.items[id][f]; });
    });
  }

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Beaton_BackPAQ10_${scope === 'all' ? 'FULL' : effRole.toUpperCase()}_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Đã xuất tệp JSON thành công.', 'success');
}

function handleImportJSON(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const data = JSON.parse(e.target.result);
      let mergedCount = 0;
      setSyncStatus('saving');

      if (data.experts) {
        const expUpdate = {};
        Object.keys(data.experts).forEach(rk => {
          if (!state.experts[rk]) state.experts[rk] = {};
          expUpdate[rk] = {};
          Object.keys(data.experts[rk]).forEach(f => {
            if (data.experts[rk][f] && String(data.experts[rk][f]).trim() !== '') {
              state.experts[rk][f] = data.experts[rk][f];
              expUpdate[rk][f] = data.experts[rk][f];
            }
          });
        });
        if (isCloudConnected && db) {
          await setDoc(getExpertsDoc(), expUpdate, { merge: true });
        }
      }

      if (data.items) {
        for (const id of Object.keys(data.items)) {
          if (!state.items[id]) continue;
          const inc = data.items[id];
          const patch = {};
          ['t1', 't1Note', 't2', 't2Note', 't12', 't12Note', 'bt1', 'bt1Note', 'bt2', 'bt2Note', 'preFinal', 'expertNote'].forEach(f => {
            if (typeof inc[f] === 'string' && inc[f].trim() !== '') {
              state.items[id][f] = inc[f];
              patch[f] = inc[f];
              mergedCount++;
            }
          });
          if (inc.eq) {
            patch.eq = {};
            ['semantic', 'idiomatic', 'experiential', 'conceptual'].forEach(eqK => {
              if (inc.eq[eqK] && inc.eq[eqK] !== 'pending') {
                state.items[id].eq[eqK] = inc.eq[eqK];
                patch.eq[eqK] = inc.eq[eqK];
                mergedCount++;
              }
            });
            if (Object.keys(patch.eq).length === 0) delete patch.eq;
          }
          if (Object.keys(patch).length > 0 && isCloudConnected && db) {
            await setDoc(getItemDoc(id), patch, { merge: true });
          }
        }
      }

      setSyncStatus('saved');
      renderAll();
      closeModal('export-modal');
      showToast(`Gộp thông minh lên Firebase thành công (${mergedCount} trường)!`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Tệp JSON không hợp lệ. Vui lòng kiểm tra lại.', 'error');
    }
    event.target.value = '';
  };
  reader.readAsText(file);
}

function exportCSV() {
  const headers = [
    'ID', 'Nhom', 'Ban_Goc_EN', 'T1_VI', 'Ghi_Chu_T1', 'T2_VI', 'Ghi_Chu_T2',
    'Tong_Hop_T12', 'Giai_Quyet_Khac_Biet', 'BT1_EN', 'Ghi_Chu_BT1', 'BT2_EN', 'Ghi_Chu_BT2',
    'TD_Ngu_Nghia', 'TD_Thanh_Ngu', 'TD_Kinh_Nghiem', 'TD_Khai_Niem',
    'Tien_Chinh_Thuc_PreFinal', 'Ghi_Chu_Hoi_Dong'
  ];
  const esc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
  const rows = DEFAULT_SOURCE_ITEMS.map(meta => {
    const i = state.items[meta.id];
    return [
      i.id, i.groupLabel, i.source, i.t1, i.t1Note, i.t2, i.t2Note,
      i.t12, i.t12Note, i.bt1, i.bt1Note, i.bt2, i.bt2Note,
      i.eq.semantic, i.eq.idiomatic, i.eq.experiential, i.eq.conceptual,
      i.preFinal, i.expertNote
    ].map(esc).join(',');
  });

  const csvContent = '\uFEFF' + headers.join(',') + '\n' + rows.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Beaton_BackPAQ10_Report_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Đã xuất tệp CSV (chuẩn Excel UTF-8 BOM).', 'success');
}

function printFullReport() {
  const printEl = document.getElementById('print-area');
  const expRows = Object.entries(state.experts).map(([k, v]) => `
    <tr>
      <td class="font-bold uppercase">${k}</td>
      <td>${escapeHtml(v.name || '—')}</td>
      <td>${escapeHtml(v.degree || '—')}</td>
      <td>${escapeHtml(v.specialty || '—')}</td>
      <td>${escapeHtml(v.org || '—')}</td>
      <td>${escapeHtml(v.date || '—')}</td>
    </tr>
  `).join('');

  const itemRows = DEFAULT_SOURCE_ITEMS.map(meta => {
    const i = state.items[meta.id];
    return `
      <tr>
        <td class="font-bold">${i.id}</td>
        <td>${escapeHtml(i.source)}</td>
        <td>${escapeHtml(i.t1)}</td>
        <td>${escapeHtml(i.t2)}</td>
        <td class="font-semibold">${escapeHtml(i.t12)}</td>
        <td>${escapeHtml(i.bt1)}</td>
        <td>${escapeHtml(i.bt2)}</td>
        <td class="font-bold">${escapeHtml(i.preFinal)}</td>
      </tr>
    `;
  }).join('');

  printEl.innerHTML = `
    <div class="space-y-6">
      <div class="text-center border-b-2 border-slate-800 pb-4">
        <h1 class="text-xl font-bold uppercase">Báo cáo Quy trình Thích nghi Xuyên văn hóa (Beaton et al., 2000)</h1>
        <p class="text-sm mt-1">Thang đo: Back Pain Attitudes Questionnaire — 10 item (Back-PAQ-10)</p>
        <p class="text-xs text-slate-500 mt-1">Ngày xuất báo cáo: ${new Date().toLocaleDateString('vi-VN')}</p>
      </div>
      <div>
        <h2 class="font-bold text-sm mb-2">I. Hồ sơ Nhóm Chuyên gia Tham gia</h2>
        <table>
          <thead>
            <tr><th>Vai trò</th><th>Họ và tên</th><th>Học hàm/Học vị</th><th>Chuyên ngành</th><th>Đơn vị</th><th>Ngày thực hiện</th></tr>
          </thead>
          <tbody>${expRows}</tbody>
        </table>
      </div>
      <div class="page-break">
        <h2 class="font-bold text-sm mb-2">II. Bảng Đối chiếu Toàn diện (Gốc — T1 — T2 — T-12 — BT1 — BT2 — Pre-final)</h2>
        <table>
          <thead>
            <tr><th>ID</th><th>Bản gốc (EN)</th><th>T1 (VI)</th><th>T2 (VI)</th><th>T-12 (VI)</th><th>BT1 (EN)</th><th>BT2 (EN)</th><th>Tiền chính thức (VI)</th></tr>
          </thead>
          <tbody>${itemRows}</tbody>
        </table>
      </div>
      <div class="page-break">
        <h2 class="font-bold text-sm mb-3">III. Bản Xem trước Bộ câu hỏi Tiền chính thức (Pre-final Version)</h2>
        ${buildPreFinalHTML()}
      </div>
    </div>
  `;
  window.print();
}

function printPreFinalOnly() {
  document.getElementById('print-area').innerHTML = buildPreFinalHTML();
  window.print();
}

// ============================================================================
// 10. DỮ LIỆU MẪU, ĐẶT LẠI & TIỆN ÍCH
// ============================================================================
function confirmAction(type) {
  const title = document.getElementById('confirm-title');
  const msg = document.getElementById('confirm-message');
  const okBtn = document.getElementById('confirm-ok-btn');

  if (type === 'demo') {
    title.textContent = 'Nạp Dữ liệu Mẫu lên Firebase';
    msg.textContent = 'Hệ thống sẽ nạp dữ liệu minh họa cho các giai đoạn T1, T2, T-12, BT1, BT2 và Hội đồng chuyên gia để nhóm trải nghiệm quy trình.';
    okBtn.onclick = () => { loadDemoData(); closeModal('confirm-modal'); };
  } else {
    title.textContent = 'Đặt lại toàn bộ dữ liệu dịch';
    msg.textContent = 'Tất cả bản dịch đang lưu trên Firebase sẽ được xóa trắng về trạng thái ban đầu (danh sách tài khoản vẫn được giữ nguyên). Bạn có chắc chắn?';
    okBtn.onclick = async () => {
      state.items = createEmptyItemsMap();
      if (isCloudConnected && db) {
        setSyncStatus('saving');
        for (const meta of DEFAULT_SOURCE_ITEMS) {
          await setDoc(getItemDoc(meta.id), state.items[meta.id]);
        }
        setSyncStatus('saved');
      }
      renderAll();
      closeModal('confirm-modal');
      showToast('Đã đặt lại dữ liệu dịch về trạng thái ban đầu.', 'info');
    };
  }
  openModal('confirm-modal');
}

async function loadDemoData() {
  const demoSamples = {
    TITLE:   { t1: 'Bộ câu hỏi Thái độ về Đau lưng - 10 mục', t2: 'Bảng câu hỏi Quan điểm về Đau lưng (10 câu)', t12: 'Bộ câu hỏi Thái độ về Đau lưng - 10 câu (Back-PAQ-10)', bt1: 'Back Pain Attitudes Questionnaire - 10 items', bt2: 'Questionnaire on Attitudes toward Back Pain - 10 items', preFinal: 'Bộ câu hỏi Thái độ về Đau lưng - 10 câu (Back-PAQ-10)' },
    SCALE_1: { t1: 'Sai', t2: 'Không đúng', t12: 'Sai', bt1: 'False', bt2: 'Incorrect', preFinal: 'Sai' },
    SCALE_2: { t1: 'Có thể sai', t2: 'Có vẻ không đúng', t12: 'Có thể sai', bt1: 'Possibly false', bt2: 'Maybe false', preFinal: 'Có thể sai' },
    SCALE_3: { t1: 'Không chắc chắn', t2: 'Phân vân', t12: 'Không chắc chắn', bt1: 'Unsure', bt2: 'Not sure', preFinal: 'Không chắc chắn' },
    SCALE_4: { t1: 'Có thể đúng', t2: 'Có vẻ đúng', t12: 'Có thể đúng', bt1: 'Possibly true', bt2: 'Maybe true', preFinal: 'Có thể đúng' },
    SCALE_5: { t1: 'Đúng', t2: 'Hoàn toàn đúng', t12: 'Đúng', bt1: 'True', bt2: 'Correct', preFinal: 'Đúng' },
    ITEM_1:  { t1: '1. Lưng của bạn rất dễ bị chấn thương', t1Note: 'Dùng từ chấn thương sát nghĩa y khoa', t2: '1. Lưng rất dễ bị tổn thương', t2Note: 'Tổn thương dễ hiểu hơn với người dân', t12: '1. Lưng của bạn rất dễ bị tổn thương', t12Note: 'Chọn "tổn thương" vì bao quát và dễ hiểu hơn', bt1: '1. Your back is very easy to injure', bt2: '1. It is easy to hurt your back', preFinal: '1. Lưng của bạn rất dễ bị tổn thương', expertNote: 'Đạt cả 4 tiêu chí tương đương.' },
    ITEM_5:  { t1: '5. Nếu bị đau lưng, bạn nên tránh tập thể dục', t2: '5. Khi đau lưng thì không nên vận động thể dục', t12: '5. Nếu bị đau lưng, bạn nên tránh tập thể dục', bt1: '5. If you have back pain, you should avoid exercising', bt2: '5. You should avoid exercise when having back pain', preFinal: '5. Nếu bị đau lưng, bạn nên tránh tập thể dục' }
  };

  setSyncStatus('saving');
  for (const id of Object.keys(demoSamples)) {
    if (state.items[id]) {
      const patch = { ...demoSamples[id], eq: { semantic: 'pass', idiomatic: 'pass', experiential: 'pass', conceptual: 'pass' } };
      Object.assign(state.items[id], patch);
      if (isCloudConnected && db) {
        await setDoc(getItemDoc(id), patch, { merge: true });
      }
    }
  }
  setSyncStatus('saved');
  renderAll();
  showToast('Đã nạp dữ liệu mẫu lên Firebase thành công!', 'success');
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeAttr(str) {
  return String(str || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const colors = {
    success: 'bg-emerald-600 text-white',
    error: 'bg-rose-600 text-white',
    info: 'bg-sky-600 text-white'
  };
  const toast = document.createElement('div');
  toast.className = `pointer-events-auto px-4 py-2.5 rounded-xl shadow-lg text-xs font-medium transition-all duration-300 ${colors[type] || colors.info}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 3400);
}

// Gắn các hàm ra window để sự kiện inline trong HTML gọi được khi dùng ES Module
Object.assign(window, {
  handleLoginSubmit,
  handleLogout,
  handlePreviewRoleChange,
  setActiveTab,
  switchForwardSubTab,
  switchBackSubTab,
  setFilter,
  setSearchQuery,
  updateItemField,
  updateExpert,
  copyToField,
  cycleEquivalence,
  openModal,
  closeModal,
  openSourceModal,
  saveSourceItems,
  openExportModal,
  openPreviewModal,
  openAccountModal,
  saveAccountForm,
  confirmDeleteAccount,
  copyInviteInfo,
  exportJSON,
  handleImportJSON,
  exportCSV,
  printFullReport,
  printPreFinalOnly,
  confirmAction
});

// Khởi chạy ứng dụng
initFirebase();
