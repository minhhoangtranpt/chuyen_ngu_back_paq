// ============================================================================
// Chuyển ngữ - Back Pain Attitudes Questionnaire (Beaton et al., 2000)
// Tệp logic ứng dụng & đồng bộ Firebase Firestore (app.js)
// ============================================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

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

const appId = typeof __app_id !== 'undefined' ? __app_id : 'chuyen-ngu-back-paq';
const firebaseConfig =
  typeof __firebase_config !== 'undefined'
    ? JSON.parse(__firebase_config)
    : MANUAL_FIREBASE_CONFIG;

// ============================================================================
// 2. CẤU TRÚC THANG ĐO BACK-PAQ-10, VAI TRÒ & THANG CHẤM ĐIỂM HỘI ĐỒNG
// ============================================================================
const DEFAULT_SOURCE_ITEMS = [
  // Phần A: Tiêu đề & Hướng dẫn
  { id: 'TITLE', group: 'A', groupLabel: 'Tiêu đề & Hướng dẫn', source: 'Back Pain Attitudes Questionnaire - 10 item' },
  { id: 'INST_1', group: 'A', groupLabel: 'Tiêu đề & Hướng dẫn', source: 'Please answer all questions' },
  { id: 'INST_2', group: 'A', groupLabel: 'Tiêu đề & Hướng dẫn', source: 'Mark your answers like this ☑' },
  { id: 'INST_3', group: 'A', groupLabel: 'Tiêu đề & Hướng dẫn', source: 'If you make a mistake, do this ☒ then tick the correct response ☑' },
  { id: 'SCALE_PROMPT', group: 'A', groupLabel: 'Tiêu đề & Hướng dẫn', source: 'Please rate each statement as:' },

  // Phần B: Thang đo 5 mức độ
  { id: 'SCALE_1', group: 'B', groupLabel: 'Thang đo 5 mức độ', source: 'False' },
  { id: 'SCALE_2', group: 'B', groupLabel: 'Thang đo 5 mức độ', source: 'Possibly False' },
  { id: 'SCALE_3', group: 'B', groupLabel: 'Thang đo 5 mức độ', source: 'Unsure' },
  { id: 'SCALE_4', group: 'B', groupLabel: 'Thang đo 5 mức độ', source: 'Possibly True' },
  { id: 'SCALE_5', group: 'B', groupLabel: 'Thang đo 5 mức độ', source: 'True' },

  // Phần C: Các phần & 10 mục câu hỏi
  { id: 'SEC_1', group: 'C', groupLabel: 'Các phần & 10 mục', source: 'THESE QUESTIONS ARE ABOUT YOUR OWN BACK' },
  { id: 'ITEM_1', group: 'C', groupLabel: 'Các phần & 10 mục', source: '1. It is easy to injure your back' },
  { id: 'ITEM_2', group: 'C', groupLabel: 'Các phần & 10 mục', source: '2. You could injure your back if you are not careful' },
  { id: 'SEC_2', group: 'C', groupLabel: 'Các phần & 10 mục', source: 'THESE QUESTIONS ARE ABOUT BACK PAIN IN GENERAL' },
  { id: 'ITEM_3', group: 'C', groupLabel: 'Các phần & 10 mục', source: '3. Back pain means that you have injured your back' },
  { id: 'ITEM_4', group: 'C', groupLabel: 'Các phần & 10 mục', source: '4. A twinge in your back can be the first sign of a serious injury' },
  { id: 'SEC_3', group: 'C', groupLabel: 'Các phần & 10 mục', source: 'THESE QUESTIONS ARE ABOUT WHAT YOU SHOULD DO IF YOU HAVE BACK PAIN' },
  { id: 'ITEM_5', group: 'C', groupLabel: 'Các phần & 10 mục', source: '5. If you have back pain you should avoid exercise' },
  { id: 'ITEM_6', group: 'C', groupLabel: 'Các phần & 10 mục', source: '6. If you have back pain you should try to stay active' },
  { id: 'SEC_4', group: 'C', groupLabel: 'Các phần & 10 mục', source: 'THESE QUESTIONS ARE ABOUT RECOVERING FROM BACK PAIN' },
  { id: 'ITEM_7', group: 'C', groupLabel: 'Các phần & 10 mục', source: '7. Focussing on things other than your back helps you to recover from back pain' },
  { id: 'ITEM_8', group: 'C', groupLabel: 'Các phần & 10 mục', source: '8. Expecting your back pain to get better helps you to recover from back pain' },
  { id: 'ITEM_9', group: 'C', groupLabel: 'Các phần & 10 mục', source: '9. Once you have had back pain there is always a weakness' },
  { id: 'ITEM_10', group: 'C', groupLabel: 'Các phần & 10 mục', source: '10. There is a high chance that an episode of back pain will not resolve' },

  // Phần D: Nguồn trích dẫn
  { id: 'ATTRIBUTION', group: 'D', groupLabel: 'Nguồn trích dẫn', source: 'This questionnaire is taken from: Darlow B, Perry M, Mathieson F, Stanley J, Melloh M, Marsh R, Baxter D, Dowell A (2013) The Development of the Back Pain Attitudes Questionnaire (Back-PAQ). BMJ Open.' }
];

const ROLE_LABELS = {
  coordinator: 'Điều phối viên (Coordinator)',
  t1: 'Dịch giả xuôi T1 (Informed)',
  t2: 'Dịch giả xuôi T2 (Uninformed)',
  t12: 'Tổng hợp T-12 (Synthesis)',
  bt1: 'Dịch giả ngược BT1 (Blinded)',
  bt2: 'Dịch giả ngược BT2 (Blinded)',
  expert: 'Thành viên Hội đồng chuyên gia'
};

// Chuyên gia KHÔNG được xem Tổng quan & Hồ sơ (chỉ Điều phối viên được xem)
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
  forward:   { label: 'GĐ I: Dịch xuôi' },
  synthesis: { label: 'GĐ II: Tổng hợp T-12' },
  back:      { label: 'GĐ III: Dịch ngược' },
  expert:    { label: 'GĐ IV: Hội đồng' }
};

// Thang chấm điểm 1-4 của thành viên Hội đồng chuyên gia
const EXPERT_SCORE_RUBRIC = [
  {
    score: 1,
    level: 'Không phù hợp',
    meaning: 'Bản dịch sai nghĩa hoặc làm mất hoàn toàn nội dung của bản gốc; phải dịch lại.',
    activeClass: 'bg-rose-600 text-white border-rose-700 ring-2 ring-rose-200',
    idleClass: 'bg-white text-rose-800 border-rose-200 hover:bg-rose-50'
  },
  {
    score: 2,
    level: 'Ít phù hợp',
    meaning: 'Truyền tải được một phần ý nghĩa nhưng còn sai lệch/mơ hồ; cần chỉnh sửa đáng kể.',
    activeClass: 'bg-amber-500 text-white border-amber-600 ring-2 ring-amber-200',
    idleClass: 'bg-white text-amber-800 border-amber-200 hover:bg-amber-50'
  },
  {
    score: 3,
    level: 'Phù hợp',
    meaning: 'Truyền tải đúng ý nghĩa, chỉ cần chỉnh sửa nhỏ về từ ngữ hoặc cách diễn đạt.',
    activeClass: 'bg-sky-600 text-white border-sky-700 ring-2 ring-sky-200',
    idleClass: 'bg-white text-sky-800 border-sky-200 hover:bg-sky-50'
  },
  {
    score: 4,
    level: 'Rất phù hợp',
    meaning: 'Tương đương hoàn toàn với bản gốc về ngữ nghĩa, ngữ dụng và văn hoá; không cần chỉnh sửa.',
    activeClass: 'bg-emerald-600 text-white border-emerald-700 ring-2 ring-emerald-200',
    idleClass: 'bg-white text-emerald-800 border-emerald-200 hover:bg-emerald-50'
  }
];

// ============================================================================
// 3. THAM CHIẾU FIRESTORE & TRẠNG THÁI ỨNG DỤNG
// ============================================================================
let app = null;
let auth = null;
let db = null;
let fbUser = null;
let isCloudConnected = false;
let activeUnsubscribers = [];

function getAccountsCol() {
  return collection(db, 'artifacts', appId, 'public', 'data', 'beaton_accounts');
}
function getAccountDoc(id) {
  return doc(db, 'artifacts', appId, 'public', 'data', 'beaton_accounts', id);
}
function getItemsCol() {
  return collection(db, 'artifacts', appId, 'public', 'data', 'beaton_items');
}
function getItemDoc(itemId) {
  return doc(db, 'artifacts', appId, 'public', 'data', 'beaton_items', itemId);
}
function getExpertsDoc() {
  return doc(db, 'artifacts', appId, 'public', 'data', 'beaton_meta', 'experts');
}

function createEmptyItemsMap() {
  const map = {};
  DEFAULT_SOURCE_ITEMS.forEach((item, idx) => {
    map[item.id] = {
      id: item.id,
      order: idx,
      group: item.group,
      groupLabel: item.groupLabel,
      source: item.source,
      t1: '', t1Note: '',
      t2: '', t2Note: '',
      t12: '', t12Note: '',
      bt1: '', bt1Note: '',
      bt2: '', bt2Note: '',
      expertScores: {},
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
  currentItemIndex: 0,
  accounts: [],
  experts: {
    t1: { name: '', degree: '', specialty: '', org: '', date: '' },
    t2: { name: '', degree: '', specialty: '', org: '', date: '' },
    t12: { name: '', degree: '', specialty: '', org: '', date: '' },
    bt1: { name: '', degree: '', specialty: '', org: '', date: '' },
    bt2: { name: '', degree: '', specialty: '', org: '', date: '' },
    chair: { name: '', degree: '', specialty: '', org: '', date: '' }
  },
  items: createEmptyItemsMap(),
  itemDrafts: {},
  expertDrafts: {}
};

function getEffectiveRole() {
  if (!state.currentUser) return 't1';
  if (state.currentUser.role === 'coordinator' && state.previewRole) {
    return state.previewRole;
  }
  return state.currentUser.role;
}

function getOrderedItemIds() {
  return Object.values(state.items)
    .sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999))
    .map(i => i.id);
}

function setSyncStatus(status, text) {
  // Đã ẩn thanh trạng thái đồng bộ trên header theo yêu cầu
}

function formatSavedTime(isoString) {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  } catch (_) {
    return '';
  }
}

function getFieldSavedTime(item, field) {
  if (!item) return '';
  return formatSavedTime(item[`${field}UpdatedAt`] || '');
}
}

function openConfirmDialog(title, message, onConfirm) {
  document.getElementById('confirm-title').textContent = title;
  document.getElementById('confirm-message').textContent = message;
  const okBtn = document.getElementById('confirm-ok-btn');
  okBtn.onclick = async () => {
    closeModal('confirm-modal');
    if (typeof onConfirm === 'function') {
      await onConfirm();
    }
  };
  openModal('confirm-modal');
}

// ============================================================================
// 4. KHỞI TẠO FIREBASE & ĐĂNG NHẬP EMAIL / MẬT KHẨU (KHÔNG ANONYMOUS)
// ============================================================================
function hideLoadingScreen() {
  const loader = document.getElementById('loading-screen');
  if (loader) loader.classList.add('hidden');
}

function showLoginScreen() {
  hideLoadingScreen();
  const loginEl = document.getElementById('login-screen');
  const workEl = document.getElementById('workspace-wrapper');
  if (loginEl) loginEl.classList.remove('hidden');
  if (workEl) workEl.classList.add('hidden');
}

function showWorkspace() {
  hideLoadingScreen();
  const loginEl = document.getElementById('login-screen');
  const workEl = document.getElementById('workspace-wrapper');
  if (loginEl) loginEl.classList.add('hidden');
  if (workEl) workEl.classList.remove('hidden');
  renderAll();
}

function stopRealtimeListeners() {
  activeUnsubscribers.forEach(fn => {
    try { fn(); } catch (_) {}
  });
  activeUnsubscribers = [];
}

function initFirebase() {
  if (!firebaseConfig || !firebaseConfig.apiKey) {
    isCloudConnected = false;
    const notice = document.getElementById('firebase-config-notice');
    if (notice) notice.classList.remove('hidden');
    showLoginScreen();
    return;
  }

  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    isCloudConnected = true;

    // Dự phòng nếu mạng chậm không phản hồi auth sau 6 giây -> vẫn mở màn hình đăng nhập
    let resolvedFirstAuth = false;
    const fallbackTimer = setTimeout(() => {
      if (!resolvedFirstAuth) {
        showLoginScreen();
      }
    }, 6000);

    onAuthStateChanged(auth, async (user) => {
      resolvedFirstAuth = true;
      clearTimeout(fallbackTimer);

      // Chặn hoàn toàn phiên đăng nhập ẩn danh (Anonymous)
      if (user && user.isAnonymous) {
        try { await signOut(auth); } catch (_) {}
        fbUser = null;
        state.currentUser = null;
        stopRealtimeListeners();
        showLoginScreen();
        return;
      }

      if (!user) {
        fbUser = null;
        state.currentUser = null;
        stopRealtimeListeners();
        showLoginScreen();
        return;
      }

      fbUser = user;
      const uidEl = document.getElementById('footer-uid');
      if (uidEl) uidEl.textContent = user.uid;

      try {
        await resolveUserProfileAndBoot(user);
      } catch (err) {
        console.error('Lỗi tải hồ sơ người dùng:', err);
        showLoginScreen();
        const errBox = document.getElementById('login-error');
        if (errBox) {
          errBox.textContent = 'Không thể đọc dữ liệu phân quyền từ Firestore. Vui lòng kiểm tra Firestore Rules.';
          errBox.classList.remove('hidden');
        }
      }
    });
  } catch (err) {
    console.error('Lỗi khởi tạo Firebase:', err);
    isCloudConnected = false;
    showLoginScreen();
    const errBox = document.getElementById('login-error');
    if (errBox) {
      errBox.textContent = 'Lỗi khởi tạo Firebase: ' + (err.message || err.code || 'Không xác định');
      errBox.classList.remove('hidden');
    }
  }
}

async function resolveUserProfileAndBoot(user) {
  const emailLower = (user.email || '').trim().toLowerCase();
  const snap = await getDocs(getAccountsCol());
  const allAccounts = [];
  snap.forEach(d => allAccounts.push({ id: d.id, ...d.data() }));

  let matched = allAccounts.find(
    a => a.id === user.uid || (a.email && a.email.trim().toLowerCase() === emailLower)
  );

  // Nếu hệ thống chưa có tài khoản nào trong Firestore, tài khoản Email đầu tiên sẽ là Điều phối viên
  if (!matched && allAccounts.length === 0) {
    matched = {
      id: user.uid,
      email: emailLower,
      role: 'coordinator',
      name: user.displayName || emailLower.split('@')[0] || 'Điều phối viên',
      degree: '',
      specialty: '',
      org: ''
    };
    await setDoc(getAccountDoc(user.uid), matched, { merge: true });
    allAccounts.push(matched);
  }

  if (!matched) {
    await signOut(auth);
    showLoginScreen();
    const errBox = document.getElementById('login-error');
    if (errBox) {
      errBox.textContent = 'Tài khoản của bạn chưa được Điều phối viên cấp quyền vai trò trong hệ thống.';
      errBox.classList.remove('hidden');
    }
    return;
  }

  state.accounts = sortAccountsList(allAccounts);
  state.currentUser = matched;
  state.previewRole = null;

  const cfg = ROLE_CONFIG[matched.role] || ROLE_CONFIG.t1;
  state.activeTab = cfg.defaultTab;
  if (cfg.forceForward) state.forwardSubTab = cfg.forceForward;
  if (cfg.forceBack) state.backSubTab = cfg.forceBack;
  state.filterGroup = 'ALL';
  state.searchQuery = '';
  state.currentItemIndex = 0;

  startRealtimeListeners();
  showWorkspace();
}

function sortAccountsList(list) {
  const order = ['coordinator', 't1', 't2', 't12', 'bt1', 'bt2', 'expert'];
  return [...list].sort((a, b) => {
    const ia = order.indexOf(a.role);
    const ib = order.indexOf(b.role);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
}

async function handleLoginSubmit(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim().toLowerCase();
  const password = document.getElementById('login-password').value;
  const errBox = document.getElementById('login-error');
  const submitBtn = document.getElementById('login-submit-btn');

  if (!isCloudConnected || !auth) {
    errBox.textContent = 'Chưa kết nối được Firebase Authentication.';
    errBox.classList.remove('hidden');
    return;
  }

  errBox.classList.add('hidden');
  submitBtn.disabled = true;

  try {
    await signInWithEmailAndPassword(auth, email, password);
    document.getElementById('login-password').value = '';
  } catch (err) {
    console.error('Login error:', err);
    let msg = 'Đăng nhập thất bại. Vui lòng kiểm tra lại Email và Mật khẩu.';
    if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
      msg = 'Email hoặc mật khẩu không chính xác.';
    } else if (err.code === 'auth/too-many-requests') {
      msg = 'Thử đăng nhập quá nhiều lần. Vui lòng đợi ít phút rồi thử lại.';
    } else if (err.code === 'auth/network-request-failed') {
      msg = 'Lỗi kết nối mạng. Vui lòng kiểm tra Internet.';
    }
    errBox.textContent = msg;
    errBox.classList.remove('hidden');
  } finally {
    submitBtn.disabled = false;
  }
}

async function handleLogout() {
  stopRealtimeListeners();
  state.currentUser = null;
  state.previewRole = null;
  state.itemDrafts = {};
  state.expertDrafts = {};
  try {
    if (auth) await signOut(auth);
  } catch (err) {
    console.error('Sign out error:', err);
  }
  showLoginScreen();
  showToast('Đã đăng xuất khỏi tài khoản.', 'info');
}

function handlePreviewRoleChange(val) {
  if (!state.currentUser || state.currentUser.role !== 'coordinator') return;
  state.previewRole = val === 'coordinator' ? null : val;
  const effRole = getEffectiveRole();
  const cfg = ROLE_CONFIG[effRole];
  if (cfg.forceForward) state.forwardSubTab = cfg.forceForward;
  if (cfg.forceBack) state.backSubTab = cfg.forceBack;
  if (!cfg.tabs.includes(state.activeTab)) {
    state.activeTab = cfg.defaultTab;
  }
  state.currentItemIndex = 0;
  renderAll();
}

// ============================================================================
// 5. ĐỒNG BỘ THỜI GIAN THỰC FIRESTORE
// ============================================================================
function startRealtimeListeners() {
  stopRealtimeListeners();
  if (!db || !fbUser) return;

  // 1. Lắng nghe danh sách tài khoản
  const unsubAccounts = onSnapshot(
    getAccountsCol(),
    (snap) => {
      const list = [];
      snap.forEach(d => list.push({ id: d.id, ...d.data() }));
      state.accounts = sortAccountsList(list);
      if (state.currentUser) {
        const updatedMe = state.accounts.find(
          a => a.id === state.currentUser.id || a.email === state.currentUser.email
        );
        if (updatedMe) state.currentUser = updatedMe;
        if (state.activeTab === 'accounts') {
          smartRefreshUI();
        }
      }
    },
    (err) => {
      console.error('Accounts snapshot error:', err);
      setSyncStatus('error');
    }
  );

  // 2. Lắng nghe toàn bộ các mục (bao gồm các mục thêm mới tùy ý)
  const unsubItems = onSnapshot(
    getItemsCol(),
    (snap) => {
      snap.forEach(d => {
        const id = d.id;
        const incoming = d.data();
        if (state.items[id]) {
          state.items[id] = {
            ...state.items[id],
            ...incoming,
            expertScores: { ...(state.items[id].expertScores || {}), ...(incoming.expertScores || {}) }
          };
        } else {
          state.items[id] = {
            id,
            order: incoming.order ?? Object.keys(state.items).length,
            group: incoming.group || 'CUSTOM',
            groupLabel: incoming.groupLabel || 'Mục bổ sung',
            source: incoming.source || '',
            t1: '', t1Note: '',
            t2: '', t2Note: '',
            t12: '', t12Note: '',
            bt1: '', bt1Note: '',
            bt2: '', bt2Note: '',
            expertScores: {},
            preFinal: '',
            expertNote: '',
            ...incoming
          };
        }
      });
      setSyncStatus('saved');
      if (state.currentUser) {
        smartRefreshUI();
      }
    },
    (err) => {
      console.error('Items snapshot error:', err);
      setSyncStatus('error');
    }
  );

  // 3. Lắng nghe hồ sơ chuyên gia
  const unsubExperts = onSnapshot(
    getExpertsDoc(),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        Object.keys(state.experts).forEach(k => {
          if (data[k]) state.experts[k] = { ...state.experts[k], ...data[k] };
        });
        if (state.currentUser && state.activeTab === 'overview') {
          smartRefreshUI();
        }
      }
    },
    (err) => {
      console.error('Experts snapshot error:', err);
    }
  );

  activeUnsubscribers = [unsubAccounts, unsubItems, unsubExperts];
}

function smartRefreshUI() {
  const activeEl = document.activeElement;
  const isTyping = activeEl && (activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'INPUT');
  if (!isTyping) {
    renderAll();
    return;
  }
  document.querySelectorAll('[data-bind-item]').forEach(el => {
    if (el === activeEl) return;
    const [itemId, field] = el.getAttribute('data-bind-item').split(':');
    if (state.items[itemId] && !(state.itemDrafts[itemId] && field in state.itemDrafts[itemId])) {
      const serverVal = state.items[itemId][field] || '';
      if (el.value !== serverVal) el.value = serverVal;
    }
  });
}

// ============================================================================
// 6. QUẢN LÝ BẢN NHÁP & GHI DỮ LIỆU CÓ XÁC NHẬN LÊN FIRESTORE
// ============================================================================
function getItemFieldValue(id, field) {
  if (state.itemDrafts[id] && field in state.itemDrafts[id]) {
    return state.itemDrafts[id][field];
  }
  return (state.items[id] && state.items[id][field]) || '';
}

function hasItemDraft(id) {
  return Boolean(state.itemDrafts[id] && Object.keys(state.itemDrafts[id]).length > 0);
}

function updateItemField(id, field, value) {
  if (!state.items[id]) return;
  if (!state.itemDrafts[id]) state.itemDrafts[id] = {};
  if ((state.items[id][field] || '') === value) {
    delete state.itemDrafts[id][field];
    if (Object.keys(state.itemDrafts[id]).length === 0) delete state.itemDrafts[id];
  } else {
    state.itemDrafts[id][field] = value;
  }
  updateDraftActionBar(id);
}

function updateDraftActionBar(id) {
  const bar = document.getElementById(`save-bar-${id}`);
  if (!bar) return;
  const dirty = hasItemDraft(id);
  const badge = bar.querySelector('[data-dirty-badge]');
  const saveBtn = bar.querySelector('[data-save-btn]');
  if (badge) badge.classList.toggle('hidden', !dirty);
  if (saveBtn) saveBtn.disabled = !dirty;
}

function confirmSaveItemDraft(id, afterSave = null) {
  if (!hasItemDraft(id)) {
    if (typeof afterSave === 'function') afterSave();
    return;
  }
  if (!isCloudConnected || !db || !fbUser) {
    showToast('Chưa kết nối Firebase.', 'error');
    return;
  }
  openConfirmDialog(
    'Xác nhận lưu thay đổi',
    'Bạn có chắc chắn muốn lưu các chỉnh sửa cho bản tiếng Việt?',
    async () => {
      const patch = { ...state.itemDrafts[id] };
      const nowIso = new Date().toISOString();
      // Ghi nhận thời gian lưu cho từng trường được cập nhật
      const trackedFields = ['t1', 't2', 't12', 'bt1', 'bt2', 'preFinal'];
      trackedFields.forEach(f => {
        if (f in patch || `${f}Note` in patch) {
          patch[`${f}UpdatedAt`] = nowIso;
        }
      });
      if ('expertNote' in patch) {
        patch.preFinalUpdatedAt = nowIso;
      }
      setSyncStatus('saving');
      try {
        await setDoc(getItemDoc(id), patch, { merge: true });
        Object.assign(state.items[id], patch);
        delete state.itemDrafts[id];
        setSyncStatus('saved');
        showToast('Đã lưu thay đổi thành công.', 'success');
        if (typeof afterSave === 'function') {
          afterSave();
        } else {
          renderAll();
        }
      } catch (err) {
        console.error('Error saving item draft:', err);
        setSyncStatus('error');
        showToast('Lỗi lưu dữ liệu lên Firebase.', 'error');
      }
    }
  );
}

function setExpertScore(id, score) {
  if (!state.items[id] || !state.currentUser) return;
  if (!isCloudConnected || !db || !fbUser) {
    showToast('Chưa kết nối Firebase.', 'error');
    return;
  }
  const rubric = EXPERT_SCORE_RUBRIC.find(r => r.score === score);
  const memberKey = state.currentUser.id || fbUser.uid;
  openConfirmDialog(
    'Xác nhận chấm điểm Hội đồng',
    `Bạn xác nhận chấm điểm ${score} (${rubric ? rubric.level : ''}) cho mục "${id}"?`,
    async () => {
      const scoreEntry = {
        score,
        name: state.currentUser.name || state.currentUser.email,
        email: state.currentUser.email || '',
        updatedAt: new Date().toISOString()
      };
      if (!state.items[id].expertScores) state.items[id].expertScores = {};
      state.items[id].expertScores[memberKey] = scoreEntry;
      setSyncStatus('saving');
      try {
        await setDoc(getItemDoc(id), { expertScores: { [memberKey]: scoreEntry } }, { merge: true });
        setSyncStatus('saved');
        renderAll();
        showToast(`Đã lưu điểm ${score} (${rubric.level}) cho mục ${id}.`, 'success');
      } catch (err) {
        console.error('Error saving expert score:', err);
        setSyncStatus('error');
        showToast('Lỗi lưu điểm đánh giá lên Firebase.', 'error');
      }
    }
  );
}

function getExpertFieldValue(roleKey, field) {
  if (state.expertDrafts[roleKey] && field in state.expertDrafts[roleKey]) {
    return state.expertDrafts[roleKey][field];
  }
  return (state.experts[roleKey] && state.experts[roleKey][field]) || '';
}

function updateExpert(roleKey, field, value) {
  if (!state.expertDrafts[roleKey]) state.expertDrafts[roleKey] = {};
  state.expertDrafts[roleKey][field] = value;
  const btn = document.getElementById(`save-expert-btn-${roleKey}`);
  if (btn) btn.disabled = false;
}

function confirmSaveExpertProfile(roleKey, title) {
  const patch = state.expertDrafts[roleKey];
  if (!patch || Object.keys(patch).length === 0) return;
  if (!isCloudConnected || !db || !fbUser) {
    showToast('Chưa kết nối Firebase.', 'error');
    return;
  }
  openConfirmDialog(
    'Xác nhận lưu hồ sơ chuyên gia',
    `Bạn có chắc chắn muốn cập nhật thông tin cho "${title}" lên Firebase?`,
    async () => {
      setSyncStatus('saving');
      try {
        await setDoc(getExpertsDoc(), { [roleKey]: patch }, { merge: true });
        state.experts[roleKey] = { ...(state.experts[roleKey] || {}), ...patch };
        delete state.expertDrafts[roleKey];
        setSyncStatus('saved');
        renderAll();
        showToast(`Đã cập nhật hồ sơ ${title}.`, 'success');
      } catch (err) {
        console.error('Error saving expert:', err);
        setSyncStatus('error');
        showToast('Lỗi lưu hồ sơ chuyên gia lên Firebase.', 'error');
      }
    }
  );
}

// ============================================================================
// 7. TÍNH TIẾN ĐỘ & RENDER GIAO DIỆN
// ============================================================================
function calcProgress() {
  const ids = getOrderedItemIds();
  const total = ids.length || 1;
  const count = (field) => ids.filter(id => (state.items[id][field] || '').trim().length > 0).length;
  return {
    total: ids.length,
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
  state.currentItemIndex = 0;
  renderAll();
}

function renderAll() {
  if (!state.currentUser) return;
  const effRole = getEffectiveRole();
  const cfg = ROLE_CONFIG[effRole];
  const isCoord = state.currentUser.role === 'coordinator';
  const isAdminView = effRole === 'coordinator';

  document.getElementById('user-display-name').textContent = state.currentUser.name || state.currentUser.email;
  document.getElementById('user-display-role').textContent = ROLE_LABELS[state.currentUser.role] || state.currentUser.role;

  // Chỉ Điều phối viên có Sidebar bên trái; các chuyên gia vào thẳng nội dung làm việc
  const sidebarEl = document.getElementById('coordinator-sidebar');
  const previewBox = document.getElementById('coordinator-preview-box');

  if (isCoord) {
    sidebarEl.classList.remove('hidden');
    previewBox.classList.remove('hidden');
    document.getElementById('preview-role-select').value = state.previewRole || 'coordinator';

    document.getElementById('sidebar-tabs').innerHTML = cfg.tabs.map(t => {
      const active = state.activeTab === t;
      return `
        <button onclick="setActiveTab('${t}')" class="w-full text-left px-3 py-2 text-sm font-semibold rounded-xl transition ${
          active
            ? 'bg-sky-500 text-white shadow-sm'
            : 'text-sky-900 hover:bg-sky-50'
        }">
          ${TAB_META[t].label}
        </button>
      `;
    }).join('');

    document.getElementById('sidebar-actions').innerHTML = `
      ${isAdminView ? `
        <button onclick="openSourceModal()" class="w-full text-left px-3 py-2 text-xs font-semibold rounded-xl border border-sky-200 bg-sky-50/60 hover:bg-sky-100 text-sky-900 transition">
          Quản lý mục gốc (EN)
        </button>
      ` : ''}
      ${!cfg.blinded ? `
        <button onclick="openPreviewModal()" class="w-full text-left px-3 py-2 text-xs font-semibold rounded-xl border border-sky-200 bg-sky-50/60 hover:bg-sky-100 text-sky-900 transition">
          Xem trước Pre-final
        </button>
      ` : ''}
      <button onclick="openExportModal()" class="w-full text-left px-3 py-2 text-xs font-semibold rounded-xl border border-sky-200 bg-white hover:bg-sky-50 text-sky-900 transition">
        Xuất / Sao lưu dữ liệu
      </button>
      ${!cfg.blinded ? `
        <button onclick="printFullReport()" class="w-full text-left px-3 py-2 text-xs font-semibold rounded-xl border border-sky-200 bg-white hover:bg-sky-50 text-sky-900 transition">
          In báo cáo PDF
        </button>
      ` : ''}
      ${isAdminView ? `
        <button onclick="confirmAction('demo')" class="w-full text-left px-3 py-2 text-xs font-semibold rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-800 transition">
          Nạp dữ liệu mẫu
        </button>
        <button onclick="confirmAction('reset')" class="w-full text-left px-3 py-2 text-xs font-semibold rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-700 transition">
          Đặt lại dữ liệu dịch
        </button>
      ` : ''}
    `;
  } else {
    sidebarEl.classList.add('hidden');
  }

  const main = document.getElementById('app-content');
  if (state.activeTab === 'overview') main.innerHTML = renderOverview();
  else if (state.activeTab === 'accounts') main.innerHTML = renderAccounts();
  else if (state.activeTab === 'forward') main.innerHTML = renderForward();
  else if (state.activeTab === 'synthesis') main.innerHTML = renderSynthesis();
  else if (state.activeTab === 'back') main.innerHTML = renderBack();
  else if (state.activeTab === 'expert') main.innerHTML = renderExpert();
}
function renderSaveActionBar(itemId, savedTime = '') {
  const dirty = hasItemDraft(itemId);
  return `
    <div id="save-bar-${itemId}" class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-sky-100">
      <div class="flex flex-wrap items-center gap-2">
        ${savedTime ? `<span class="text-xs font-medium text-slate-500">Lưu lần cuối: <strong class="text-sky-900">${savedTime}</strong></span>` : ''}
        <span data-dirty-badge class="${dirty ? '' : 'hidden'} text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
          Có thay đổi chưa lưu
        </span>
      </div>
      <button data-save-btn type="button" ${dirty ? '' : 'disabled'} onclick="confirmSaveItemDraft('${itemId}')" class="ml-auto px-4 py-2 text-sm font-semibold rounded-xl bg-sky-500 hover:bg-sky-600 disabled:opacity-40 disabled:cursor-not-allowed text-white shadow-sm transition">
        Lưu thay đổi
      </button>
    </div>
  `;
}

function renderForward() {
  const effRole = getEffectiveRole();
  const showItemMeta = effRole === 'coordinator';
  const isLockedT1 = effRole === 't1';
  const isLockedT2 = effRole === 't2';
  const activeT = isLockedT1 ? 't1' : (isLockedT2 ? 't2' : state.forwardSubTab);
  const noteField = activeT === 't1' ? 't1Note' : 't2Note';
  const p = calcProgress();
  const filteredIds = getFilteredItemIds(activeT);
  const safeIndex = clampItemIndex(filteredIds.length);
  const currentId = filteredIds[safeIndex];
  const item = currentId ? state.items[currentId] : null;
  const savedTime = getFieldSavedTime(item, activeT);

  return `
    <div class="space-y-4">
      <div class="bg-white rounded-2xl px-5 py-3.5 border border-sky-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 flex-wrap">
          <h2 class="text-lg font-bold text-sky-950">Giai đoạn I: Dịch xuôi (${activeT.toUpperCase()})</h2>
          <span class="px-2.5 py-0.5 text-sm font-bold rounded-full bg-sky-100 text-sky-800 border border-sky-200">
            ${p.counts[activeT]}/${p.total} (${p[activeT]}%)
          </span>
        </div>
        ${(!isLockedT1 && !isLockedT2) ? `
          <div class="flex items-center gap-1.5">
            <button onclick="switchForwardSubTab('t1')" class="px-3.5 py-1.5 text-sm font-semibold rounded-xl transition ${activeT === 't1' ? 'bg-sky-500 text-white shadow-sm' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'}">Bản T1</button>
            <button onclick="switchForwardSubTab('t2')" class="px-3.5 py-1.5 text-sm font-semibold rounded-xl transition ${activeT === 't2' ? 'bg-sky-500 text-white shadow-sm' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'}">Bản T2</button>
          </div>
        ` : ''}
      </div>

      ${renderFilterBar(activeT)}

      ${!item ? `
        <div class="bg-white rounded-2xl p-6 text-center text-base text-slate-500 border border-sky-100">Không có mục nào khớp với bộ lọc hiện tại.</div>
      ` : `
        ${renderItemStepperBar(filteredIds, safeIndex, activeT)}

        <div class="bg-white rounded-2xl p-5 border border-sky-100 shadow-sm space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            ${showItemMeta ? `
              <div class="flex items-center gap-2">
                <span class="px-2.5 py-0.5 text-sm font-bold rounded-md bg-sky-500 text-white">${item.id}</span>
                <span class="text-sm font-medium text-sky-700">${item.groupLabel}</span>
              </div>
            ` : '<div></div>'}
            <div class="flex items-center gap-2 flex-wrap">
              ${savedTime ? `<span class="text-xs font-medium text-slate-500">Lưu lúc ${savedTime}</span>` : ''}
              ${(item[activeT] || '').trim() ? '<span class="text-sm font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">✓ Đã dịch</span>' : '<span class="text-sm font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">Chưa dịch</span>'}
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            <div class="flex flex-col">
              <label class="block text-sm font-semibold text-sky-950 mb-1.5">Bản gốc Tiếng Anh</label>
              <div class="w-full flex-1 min-h-[5.5rem] px-3.5 py-2.5 text-base leading-relaxed rounded-xl border border-sky-200 bg-sky-50/60 text-sky-950 whitespace-pre-wrap">${escapeHtml(item.source)}</div>
            </div>
            <div class="flex flex-col">
              <label class="block text-sm font-semibold text-sky-950 mb-1.5">Bản dịch Tiếng Việt (${activeT.toUpperCase()})</label>
              <textarea rows="3" data-bind-item="${item.id}:${activeT}" oninput="updateItemField('${item.id}', '${activeT}', this.value)" class="w-full flex-1 min-h-[5.5rem] px-3.5 py-2.5 text-base leading-relaxed rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 focus:border-sky-400 outline-none bg-white text-sky-950">${escapeHtml(getItemFieldValue(item.id, activeT))}</textarea>
            </div>
          </div>

          <div>
            <label class="block text-sm font-semibold text-slate-700 mb-1">Ghi chú</label>
            <textarea rows="2" data-bind-item="${item.id}:${noteField}" oninput="updateItemField('${item.id}', '${noteField}', this.value)" class="w-full px-3.5 py-2 text-sm rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 focus:border-sky-400 outline-none bg-sky-50/30">${escapeHtml(getItemFieldValue(item.id, noteField))}</textarea>
          </div>

          ${renderSaveActionBar(item.id, savedTime)}
        </div>
      `}
    </div>
  `;
}

function renderSynthesis() {
  const showItemMeta = getEffectiveRole() === 'coordinator';
  const p = calcProgress();
  const filteredIds = getFilteredItemIds('t12');
  const safeIndex = clampItemIndex(filteredIds.length);
  const currentId = filteredIds[safeIndex];
  const item = currentId ? state.items[currentId] : null;
  const savedTime = getFieldSavedTime(item, 't12');

  return `
    <div class="space-y-4">
      <div class="bg-white rounded-2xl px-5 py-3.5 border border-sky-100 shadow-sm flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2.5 flex-wrap">
          <h2 class="text-lg font-bold text-sky-950">Giai đoạn II: Tổng hợp T-12</h2>
          <span class="px-2.5 py-0.5 text-sm font-bold rounded-full bg-sky-100 text-sky-800 border border-sky-200">
            ${p.counts.t12}/${p.total} (${p.t12}%)
          </span>
        </div>
        ${(p.t1 < 100 || p.t2 < 100) ? `
          <span class="text-sm text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
            T1: ${p.counts.t1}/${p.total} • T2: ${p.counts.t2}/${p.total}
          </span>
        ` : ''}
      </div>

      ${renderFilterBar('t12')}

      ${!item ? `
        <div class="bg-white rounded-2xl p-6 text-center text-base text-slate-500 border border-sky-100">Không có mục nào khớp với bộ lọc hiện tại.</div>
      ` : `
        ${renderItemStepperBar(filteredIds, safeIndex, 't12')}

        <div class="bg-white rounded-2xl p-5 border border-sky-100 shadow-sm space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 pb-2">
            ${showItemMeta ? `
              <div class="flex items-center gap-2">
                <span class="px-2.5 py-0.5 text-sm font-bold rounded-md bg-sky-500 text-white">${item.id}</span>
                <span class="text-sm font-medium text-sky-700">${item.groupLabel}</span>
              </div>
            ` : '<div></div>'}
            <div class="flex items-center gap-2 flex-wrap">
              ${savedTime ? `<span class="text-xs font-medium text-slate-500">Lưu lúc ${savedTime}</span>` : ''}
              ${(item.t12 || '').trim() ? '<span class="text-sm font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">✓ Đã tổng hợp</span>' : '<span class="text-sm font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">Chưa tổng hợp</span>'}
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div class="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200">
              <div class="flex items-center justify-between mb-1">
                <span class="text-sm font-bold text-sky-900">Bản T1</span>
                <button onclick="copyToField('${item.id}', 't1', 't12')" class="text-xs font-semibold text-sky-700 hover:underline">Chép sang T-12 →</button>
              </div>
              <p class="text-base text-slate-800">${item.t1 ? escapeHtml(item.t1) : '<em class="text-slate-400">Chưa có dữ liệu T1</em>'}</p>
              ${item.t1Note ? `<p class="text-xs text-slate-500 mt-1.5 pt-1.5 border-t border-sky-100"><strong>Ghi chú T1:</strong> ${escapeHtml(item.t1Note)}</p>` : ''}
            </div>

            <div class="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200">
              <div class="flex items-center justify-between mb-1">
                <span class="text-sm font-bold text-blue-900">Bản T2</span>
                <button onclick="copyToField('${item.id}', 't2', 't12')" class="text-xs font-semibold text-blue-700 hover:underline">Chép sang T-12 →</button>
              </div>
              <p class="text-base text-slate-800">${item.t2 ? escapeHtml(item.t2) : '<em class="text-slate-400">Chưa có dữ liệu T2</em>'}</p>
              ${item.t2Note ? `<p class="text-xs text-slate-500 mt-1.5 pt-1.5 border-t border-blue-100"><strong>Ghi chú T2:</strong> ${escapeHtml(item.t2Note)}</p>` : ''}
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            <div class="flex flex-col">
              <label class="block text-sm font-semibold text-sky-950 mb-1.5">Bản gốc Tiếng Anh</label>
              <div class="w-full flex-1 min-h-[5.5rem] px-3.5 py-2.5 text-base leading-relaxed rounded-xl border border-sky-200 bg-sky-50/60 text-sky-950 whitespace-pre-wrap">${escapeHtml(item.source)}</div>
            </div>
            <div class="flex flex-col">
              <label class="block text-sm font-semibold text-sky-950 mb-1.5">Bản tổng hợp Tiếng Việt (T-12)</label>
              <textarea rows="3" data-bind-item="${item.id}:t12" oninput="updateItemField('${item.id}', 't12', this.value)" class="w-full flex-1 min-h-[5.5rem] px-3.5 py-2.5 text-base leading-relaxed rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white text-sky-950">${escapeHtml(getItemFieldValue(item.id, 't12'))}</textarea>
            </div>
          </div>

          <div>
            <label class="block text-sm font-semibold text-slate-700 mb-1">Ghi chú</label>
            <textarea rows="2" data-bind-item="${item.id}:t12Note" oninput="updateItemField('${item.id}', 't12Note', this.value)" class="w-full px-3.5 py-2 text-sm rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-sky-50/30">${escapeHtml(getItemFieldValue(item.id, 't12Note'))}</textarea>
          </div>

          ${renderSaveActionBar(item.id, savedTime)}
        </div>
      `}
    </div>
  `;
}

function renderBack() {
  const effRole = getEffectiveRole();
  const showItemMeta = effRole === 'coordinator';
  const isLockedBT1 = effRole === 'bt1';
  const isLockedBT2 = effRole === 'bt2';
  const activeBT = isLockedBT1 ? 'bt1' : (isLockedBT2 ? 'bt2' : state.backSubTab);
  const noteField = activeBT === 'bt1' ? 'bt1Note' : 'bt2Note';
  const p = calcProgress();
  const filteredIds = getFilteredItemIds(activeBT);
  const safeIndex = clampItemIndex(filteredIds.length);
  const currentId = filteredIds[safeIndex];
  const item = currentId ? state.items[currentId] : null;
  const savedTime = getFieldSavedTime(item, activeBT);

  return `
    <div class="space-y-4">
      <div class="bg-white rounded-2xl px-5 py-3.5 border border-sky-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 flex-wrap">
          <h2 class="text-lg font-bold text-sky-950">Giai đoạn III: Dịch ngược (${activeBT.toUpperCase()})</h2>
          <span class="px-2.5 py-0.5 text-sm font-bold rounded-full bg-sky-100 text-sky-800 border border-sky-200">
            ${p.counts[activeBT]}/${p.total} (${p[activeBT]}%)
          </span>
        </div>
        ${(!isLockedBT1 && !isLockedBT2) ? `
          <div class="flex items-center gap-1.5">
            <button onclick="switchBackSubTab('bt1')" class="px-3.5 py-1.5 text-sm font-semibold rounded-xl transition ${activeBT === 'bt1' ? 'bg-sky-500 text-white shadow-sm' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'}">Bản BT1</button>
            <button onclick="switchBackSubTab('bt2')" class="px-3.5 py-1.5 text-sm font-semibold rounded-xl transition ${activeBT === 'bt2' ? 'bg-sky-500 text-white shadow-sm' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'}">Bản BT2</button>
          </div>
        ` : ''}
      </div>

      ${renderFilterBar(activeBT)}

      ${!item ? `
        <div class="bg-white rounded-2xl p-6 text-center text-base text-slate-500 border border-sky-100">Không có mục nào khớp với bộ lọc hiện tại.</div>
      ` : `
        ${renderItemStepperBar(filteredIds, safeIndex, activeBT)}

        <div class="bg-white rounded-2xl p-5 border border-sky-100 shadow-sm space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            ${showItemMeta ? `
              <div class="flex items-center gap-2">
                <span class="px-2.5 py-0.5 text-sm font-bold rounded-md bg-sky-500 text-white">${item.id}</span>
                <span class="text-sm font-medium text-sky-700">${item.groupLabel}</span>
              </div>
            ` : '<div></div>'}
            <div class="flex items-center gap-2 flex-wrap">
              ${savedTime ? `<span class="text-xs font-medium text-slate-500">Lưu lúc ${savedTime}</span>` : ''}
              ${(item[activeBT] || '').trim() ? '<span class="text-sm font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">✓ Đã dịch ngược</span>' : '<span class="text-sm font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">Chưa dịch ngược</span>'}
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            <div class="flex flex-col">
              <label class="block text-sm font-semibold text-sky-950 mb-1.5">Bản Tiếng Việt (T-12)</label>
              <div class="w-full flex-1 min-h-[5.5rem] px-3.5 py-2.5 text-base leading-relaxed rounded-xl border border-sky-200 bg-sky-50/60 text-sky-950 whitespace-pre-wrap">
                ${item.t12 ? escapeHtml(item.t12) : '<span class="text-rose-600 italic font-normal">Chưa có nội dung bản tổng hợp T-12.</span>'}
              </div>
            </div>
            <div class="flex flex-col">
              <label class="block text-sm font-semibold text-sky-950 mb-1.5">Bản dịch ngược Tiếng Anh (${activeBT.toUpperCase()})</label>
              <textarea rows="3" data-bind-item="${item.id}:${activeBT}" oninput="updateItemField('${item.id}', '${activeBT}', this.value)" class="w-full flex-1 min-h-[5.5rem] px-3.5 py-2.5 text-base leading-relaxed rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white text-sky-950">${escapeHtml(getItemFieldValue(item.id, activeBT))}</textarea>
            </div>
          </div>

          <div>
            <label class="block text-sm font-semibold text-slate-700 mb-1">Ghi chú</label>
            <textarea rows="2" data-bind-item="${item.id}:${noteField}" oninput="updateItemField('${item.id}', '${noteField}', this.value)" class="w-full px-3.5 py-2 text-sm rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-sky-50/30">${escapeHtml(getItemFieldValue(item.id, noteField))}</textarea>
          </div>

          ${renderSaveActionBar(item.id, savedTime)}
        </div>
      `}
    </div>
  `;
}

function renderExpert() {
  const showItemMeta = getEffectiveRole() === 'coordinator';
  const p = calcProgress();
  const filteredIds = getFilteredItemIds('preFinal');
  const safeIndex = clampItemIndex(filteredIds.length);
  const currentId = filteredIds[safeIndex];
  const item = currentId ? state.items[currentId] : null;
  const savedTime = getFieldSavedTime(item, 'preFinal');
  const memberKey = state.currentUser ? (state.currentUser.id || (fbUser && fbUser.uid)) : '';
  const allScores = item && item.expertScores ? Object.entries(item.expertScores) : [];
  const myScoreObj = item && item.expertScores ? item.expertScores[memberKey] : null;
  const avgScore = allScores.length > 0
    ? (allScores.reduce((sum, [, v]) => sum + Number(v.score || 0), 0) / allScores.length).toFixed(2)
    : null;

  return `
    <div class="space-y-4">
      <div class="bg-white rounded-2xl px-5 py-3.5 border border-sky-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 flex-wrap">
          <h2 class="text-lg font-bold text-sky-950">Giai đoạn IV: Hội đồng Chuyên gia</h2>
          <span class="px-2.5 py-0.5 text-sm font-bold rounded-full bg-sky-100 text-sky-800 border border-sky-200">
            ${p.counts.preFinal}/${p.total} (${p.preFinal}%)
          </span>
        </div>
        <button onclick="openPreviewModal()" class="px-3.5 py-1.5 text-sm font-semibold rounded-xl bg-sky-500 hover:bg-sky-600 text-white shadow-sm transition">
          Xem trước Pre-final
        </button>
      </div>

      ${renderFilterBar('preFinal')}

      ${!item ? `
        <div class="bg-white rounded-2xl p-6 text-center text-base text-slate-500 border border-sky-100">Không có mục nào khớp với bộ lọc hiện tại.</div>
      ` : `
        ${renderItemStepperBar(filteredIds, safeIndex, 'preFinal')}

        <div class="bg-white rounded-2xl p-5 border border-sky-100 shadow-sm space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 pb-2">
            ${showItemMeta ? `
              <div class="flex items-center gap-2">
                <span class="px-2.5 py-0.5 text-sm font-bold rounded-md bg-sky-500 text-white">${item.id}</span>
                <span class="text-sm font-medium text-sky-700">${item.groupLabel}</span>
              </div>
            ` : '<div></div>'}
            <div class="flex items-center gap-3 flex-wrap">
              ${savedTime ? `<span class="text-xs font-medium text-slate-500">Lưu lúc ${savedTime}</span>` : ''}
              <button onclick="copyToField('${item.id}', 't12', 'preFinal')" class="text-sm font-semibold text-sky-700 hover:underline">Chép T-12 sang Tiền chính thức →</button>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-sm">
            <div class="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
              <div class="font-bold text-blue-800 mb-0.5">T1 (VI)</div>
              <div class="text-slate-800">${item.t1 ? escapeHtml(item.t1) : '<em class="text-slate-400">Trống</em>'}</div>
            </div>
            <div class="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
              <div class="font-bold text-blue-800 mb-0.5">T2 (VI)</div>
              <div class="text-slate-800">${item.t2 ? escapeHtml(item.t2) : '<em class="text-slate-400">Trống</em>'}</div>
            </div>
            <div class="p-3 rounded-xl bg-amber-50/50 border border-amber-200/70">
              <div class="font-bold text-amber-900 mb-0.5">BT1 (EN)</div>
              <div class="text-slate-800">${item.bt1 ? escapeHtml(item.bt1) : '<em class="text-slate-400">Trống</em>'}</div>
            </div>
            <div class="p-3 rounded-xl bg-amber-50/50 border border-amber-200/70">
              <div class="font-bold text-amber-900 mb-0.5">BT2 (EN)</div>
              <div class="text-slate-800">${item.bt2 ? escapeHtml(item.bt2) : '<em class="text-slate-400">Trống</em>'}</div>
            </div>
            <div class="p-3 rounded-xl bg-sky-100/60 border border-sky-200 md:col-span-2">
              <div class="font-bold text-sky-900 mb-0.5">Tổng hợp T-12 (VI)</div>
              <div class="text-slate-900 font-medium">${item.t12 ? escapeHtml(item.t12) : '<em class="text-slate-400">Trống</em>'}</div>
            </div>
          </div>

          <div class="p-4 rounded-xl bg-sky-50/50 border border-sky-100 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="text-sm font-bold text-sky-950">Chấm điểm của thành viên Hội đồng (Thang 1–4)</div>
              ${avgScore ? `<span class="text-xs font-bold px-2.5 py-1 rounded-full bg-sky-100 text-sky-900 border border-sky-200">Điểm TB: ${avgScore}/4 (${allScores.length} thành viên)</span>` : ''}
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              ${EXPERT_SCORE_RUBRIC.map(r => {
                const isSelected = myScoreObj && Number(myScoreObj.score) === r.score;
                return `
                  <button type="button" onclick="setExpertScore('${item.id}', ${r.score})" class="text-left p-3 rounded-xl border transition ${isSelected ? r.activeClass : r.idleClass}">
                    <div class="flex items-center justify-between gap-2 mb-1">
                      <span class="font-bold text-sm">Điểm ${r.score}: ${r.level}</span>
                      ${isSelected ? '<span class="text-xs font-bold">✓ Đã chọn</span>' : ''}
                    </div>
                    <p class="text-xs leading-relaxed ${isSelected ? 'text-white/95' : 'text-slate-600'}">${r.meaning}</p>
                  </button>
                `;
              }).join('')}
            </div>

            ${allScores.length > 0 ? `
              <div class="pt-2 border-t border-sky-100">
                <div class="text-xs font-semibold text-sky-800 mb-1.5">Kết quả chấm điểm các thành viên:</div>
                <div class="flex flex-wrap gap-1.5">
                  ${allScores.map(([, entry]) => {
                    const rb = EXPERT_SCORE_RUBRIC.find(x => x.score === Number(entry.score));
                    return `
                      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-white border border-sky-200 text-sky-950">
                        <span class="font-semibold">${escapeHtml(entry.name || 'Thành viên')}:</span>
                        <span class="font-bold text-sky-700">${entry.score} (${rb ? rb.level : ''})</span>
                      </span>
                    `;
                  }).join('')}
                </div>
              </div>
            ` : ''}
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            <div class="flex flex-col">
              <label class="block text-sm font-semibold text-sky-950 mb-1.5">Bản gốc Tiếng Anh</label>
              <div class="w-full flex-1 min-h-[5.5rem] px-3.5 py-2.5 text-base leading-relaxed rounded-xl border border-sky-200 bg-sky-50/60 text-sky-950 whitespace-pre-wrap">${escapeHtml(item.source)}</div>
            </div>
            <div class="flex flex-col">
              <label class="block text-sm font-semibold text-sky-950 mb-1.5">Bản Tiền chính thức (Pre-final)</label>
              <textarea rows="3" data-bind-item="${item.id}:preFinal" oninput="updateItemField('${item.id}', 'preFinal', this.value)" class="w-full flex-1 min-h-[5.5rem] px-3.5 py-2.5 text-base leading-relaxed rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white text-sky-950">${escapeHtml(getItemFieldValue(item.id, 'preFinal'))}</textarea>
            </div>
          </div>

          <div>
            <label class="block text-sm font-semibold text-slate-700 mb-1">Ghi chú</label>
            <textarea rows="2" data-bind-item="${item.id}:expertNote" oninput="updateItemField('${item.id}', 'expertNote', this.value)" class="w-full px-3.5 py-2 text-sm rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-sky-50/30">${escapeHtml(getItemFieldValue(item.id, 'expertNote'))}</textarea>
          </div>

          ${renderSaveActionBar(item.id, savedTime)}
        </div>
      `}
    </div>
  `;
}

function renderSynthesis() {
  const p = calcProgress();
  const filteredIds = getFilteredItemIds('t12');
  const safeIndex = clampItemIndex(filteredIds.length);
  const currentId = filteredIds[safeIndex];
  const item = currentId ? state.items[currentId] : null;

  return `
    <div class="space-y-4">
      <div class="bg-white rounded-2xl px-5 py-3.5 border border-sky-100 shadow-sm flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2.5 flex-wrap">
          <h2 class="text-lg font-bold text-sky-950">Giai đoạn II: Tổng hợp T-12</h2>
          <span class="px-2.5 py-0.5 text-sm font-bold rounded-full bg-sky-100 text-sky-800 border border-sky-200">
            ${p.counts.t12}/${p.total} (${p.t12}%)
          </span>
        </div>
        ${(p.t1 < 100 || p.t2 < 100) ? `
          <span class="text-sm text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
            T1: ${p.counts.t1}/${p.total} • T2: ${p.counts.t2}/${p.total}
          </span>
        ` : ''}
      </div>

      ${renderFilterBar('t12')}

      ${!item ? `
        <div class="bg-white rounded-2xl p-6 text-center text-base text-slate-500 border border-sky-100">Không có mục nào khớp với bộ lọc hiện tại.</div>
      ` : `
        ${renderItemStepperBar(filteredIds, safeIndex, 't12')}

        <div class="bg-white rounded-2xl p-5 border border-sky-100 shadow-sm space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 pb-2">
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 text-sm font-bold rounded-md bg-sky-500 text-white">${item.id}</span>
              <span class="text-sm font-medium text-sky-700">${item.groupLabel}</span>
            </div>
            ${(item.t12 || '').trim() ? '<span class="text-sm font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">✓ Đã tổng hợp</span>' : '<span class="text-sm font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">Chưa tổng hợp</span>'}
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div class="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200">
              <div class="flex items-center justify-between mb-1">
                <span class="text-sm font-bold text-sky-900">Bản T1</span>
                <button onclick="copyToField('${item.id}', 't1', 't12')" class="text-xs font-semibold text-sky-700 hover:underline">Chép sang T-12 →</button>
              </div>
              <p class="text-base text-slate-800">${item.t1 ? escapeHtml(item.t1) : '<em class="text-slate-400">Chưa có dữ liệu T1</em>'}</p>
              ${item.t1Note ? `<p class="text-xs text-slate-500 mt-1.5 pt-1.5 border-t border-sky-100"><strong>Ghi chú T1:</strong> ${escapeHtml(item.t1Note)}</p>` : ''}
            </div>

            <div class="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200">
              <div class="flex items-center justify-between mb-1">
                <span class="text-sm font-bold text-blue-900">Bản T2</span>
                <button onclick="copyToField('${item.id}', 't2', 't12')" class="text-xs font-semibold text-blue-700 hover:underline">Chép sang T-12 →</button>
              </div>
              <p class="text-base text-slate-800">${item.t2 ? escapeHtml(item.t2) : '<em class="text-slate-400">Chưa có dữ liệu T2</em>'}</p>
              ${item.t2Note ? `<p class="text-xs text-slate-500 mt-1.5 pt-1.5 border-t border-blue-100"><strong>Ghi chú T2:</strong> ${escapeHtml(item.t2Note)}</p>` : ''}
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            <div class="p-4 rounded-xl bg-sky-50/70 border border-sky-200 flex flex-col">
              <div class="text-xs font-semibold uppercase tracking-wider text-sky-600 mb-1.5">Bản gốc Tiếng Anh</div>
              <div class="text-base font-semibold text-sky-950 leading-relaxed flex-1">${escapeHtml(item.source)}</div>
            </div>
            <div class="flex flex-col">
              <label class="block text-sm font-semibold text-sky-950 mb-1.5">Bản tổng hợp Tiếng Việt (T-12)</label>
              <textarea rows="3" data-bind-item="${item.id}:t12" oninput="updateItemField('${item.id}', 't12', this.value)" class="w-full flex-1 px-3.5 py-2.5 text-base rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white">${escapeHtml(getItemFieldValue(item.id, 't12'))}</textarea>
            </div>
          </div>

          <div>
            <label class="block text-sm font-semibold text-slate-700 mb-1">Ghi chú</label>
            <textarea rows="2" data-bind-item="${item.id}:t12Note" oninput="updateItemField('${item.id}', 't12Note', this.value)" class="w-full px-3.5 py-2 text-sm rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-sky-50/30">${escapeHtml(getItemFieldValue(item.id, 't12Note'))}</textarea>
          </div>

          ${renderSaveActionBar(item.id)}
        </div>

        ${renderPrevNextFooter(filteredIds.length, safeIndex, item.id)}
      `}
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
  const safeIndex = clampItemIndex(filteredIds.length);
  const currentId = filteredIds[safeIndex];
  const item = currentId ? state.items[currentId] : null;

  return `
    <div class="space-y-4">
      <div class="bg-white rounded-2xl px-5 py-3.5 border border-sky-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 flex-wrap">
          <h2 class="text-lg font-bold text-sky-950">Giai đoạn III: Dịch ngược (${activeBT.toUpperCase()})</h2>
          <span class="px-2.5 py-0.5 text-sm font-bold rounded-full bg-sky-100 text-sky-800 border border-sky-200">
            ${p.counts[activeBT]}/${p.total} (${p[activeBT]}%)
          </span>
        </div>
        ${(!isLockedBT1 && !isLockedBT2) ? `
          <div class="flex items-center gap-1.5">
            <button onclick="switchBackSubTab('bt1')" class="px-3.5 py-1.5 text-sm font-semibold rounded-xl transition ${activeBT === 'bt1' ? 'bg-sky-500 text-white shadow-sm' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'}">Bản BT1</button>
            <button onclick="switchBackSubTab('bt2')" class="px-3.5 py-1.5 text-sm font-semibold rounded-xl transition ${activeBT === 'bt2' ? 'bg-sky-500 text-white shadow-sm' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'}">Bản BT2</button>
          </div>
        ` : ''}
      </div>

      ${renderFilterBar(activeBT)}

      ${!item ? `
        <div class="bg-white rounded-2xl p-6 text-center text-base text-slate-500 border border-sky-100">Không có mục nào khớp với bộ lọc hiện tại.</div>
      ` : `
        ${renderItemStepperBar(filteredIds, safeIndex, activeBT)}

        <div class="bg-white rounded-2xl p-5 border border-sky-100 shadow-sm space-y-4">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 text-sm font-bold rounded-md bg-sky-500 text-white">${item.id}</span>
              <span class="text-sm font-medium text-sky-700">${item.groupLabel}</span>
            </div>
            ${(item[activeBT] || '').trim() ? '<span class="text-sm font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">✓ Đã dịch ngược</span>' : '<span class="text-sm font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">Chưa dịch ngược</span>'}
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            <div class="p-4 rounded-xl bg-sky-50/70 border border-sky-200 flex flex-col">
              <div class="text-xs font-semibold uppercase tracking-wider text-sky-600 mb-1.5">Bản Tiếng Việt (T-12)</div>
              <div class="text-base font-semibold text-sky-950 leading-relaxed flex-1">
                ${item.t12 ? escapeHtml(item.t12) : '<span class="text-rose-600 italic font-normal">Chưa có nội dung bản tổng hợp T-12.</span>'}
              </div>
            </div>
            <div class="flex flex-col">
              <label class="block text-sm font-semibold text-sky-950 mb-1.5">Bản dịch ngược Tiếng Anh (${activeBT.toUpperCase()})</label>
              <textarea rows="3" data-bind-item="${item.id}:${activeBT}" oninput="updateItemField('${item.id}', '${activeBT}', this.value)" class="w-full flex-1 px-3.5 py-2.5 text-base rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white">${escapeHtml(getItemFieldValue(item.id, activeBT))}</textarea>
            </div>
          </div>

          <div>
            <label class="block text-sm font-semibold text-slate-700 mb-1">Ghi chú</label>
            <textarea rows="2" data-bind-item="${item.id}:${noteField}" oninput="updateItemField('${item.id}', '${noteField}', this.value)" class="w-full px-3.5 py-2 text-sm rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-sky-50/30">${escapeHtml(getItemFieldValue(item.id, noteField))}</textarea>
          </div>

          ${renderSaveActionBar(item.id)}
        </div>

        ${renderPrevNextFooter(filteredIds.length, safeIndex, item.id)}
      `}
    </div>
  `;
}

function renderExpert() {
  const p = calcProgress();
  const filteredIds = getFilteredItemIds('preFinal');
  const safeIndex = clampItemIndex(filteredIds.length);
  const currentId = filteredIds[safeIndex];
  const item = currentId ? state.items[currentId] : null;
  const memberKey = state.currentUser ? (state.currentUser.id || (fbUser && fbUser.uid)) : '';
  const allScores = item && item.expertScores ? Object.entries(item.expertScores) : [];
  const myScoreObj = item && item.expertScores ? item.expertScores[memberKey] : null;
  const avgScore = allScores.length > 0
    ? (allScores.reduce((sum, [, v]) => sum + Number(v.score || 0), 0) / allScores.length).toFixed(2)
    : null;

  return `
    <div class="space-y-4">
      <div class="bg-white rounded-2xl px-5 py-3.5 border border-sky-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 flex-wrap">
          <h2 class="text-lg font-bold text-sky-950">Giai đoạn IV: Hội đồng Chuyên gia</h2>
          <span class="px-2.5 py-0.5 text-sm font-bold rounded-full bg-sky-100 text-sky-800 border border-sky-200">
            ${p.counts.preFinal}/${p.total} (${p.preFinal}%)
          </span>
        </div>
        <button onclick="openPreviewModal()" class="px-3.5 py-1.5 text-sm font-semibold rounded-xl bg-sky-500 hover:bg-sky-600 text-white shadow-sm transition">
          Xem trước Pre-final
        </button>
      </div>

      ${renderFilterBar('preFinal')}

      ${!item ? `
        <div class="bg-white rounded-2xl p-6 text-center text-base text-slate-500 border border-sky-100">Không có mục nào khớp với bộ lọc hiện tại.</div>
      ` : `
        ${renderItemStepperBar(filteredIds, safeIndex, 'preFinal')}

        <div class="bg-white rounded-2xl p-5 border border-sky-100 shadow-sm space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 pb-2">
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 text-sm font-bold rounded-md bg-sky-500 text-white">${item.id}</span>
              <span class="text-sm font-medium text-sky-700">${item.groupLabel}</span>
            </div>
            <button onclick="copyToField('${item.id}', 't12', 'preFinal')" class="text-sm font-semibold text-sky-700 hover:underline">Chép T-12 sang Tiền chính thức →</button>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-sm">
            <div class="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
              <div class="font-bold text-blue-800 mb-0.5">T1 (VI)</div>
              <div class="text-slate-800">${item.t1 ? escapeHtml(item.t1) : '<em class="text-slate-400">Trống</em>'}</div>
            </div>
            <div class="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
              <div class="font-bold text-blue-800 mb-0.5">T2 (VI)</div>
              <div class="text-slate-800">${item.t2 ? escapeHtml(item.t2) : '<em class="text-slate-400">Trống</em>'}</div>
            </div>
            <div class="p-3 rounded-xl bg-amber-50/50 border border-amber-200/70">
              <div class="font-bold text-amber-900 mb-0.5">BT1 (EN)</div>
              <div class="text-slate-800">${item.bt1 ? escapeHtml(item.bt1) : '<em class="text-slate-400">Trống</em>'}</div>
            </div>
            <div class="p-3 rounded-xl bg-amber-50/50 border border-amber-200/70">
              <div class="font-bold text-amber-900 mb-0.5">BT2 (EN)</div>
              <div class="text-slate-800">${item.bt2 ? escapeHtml(item.bt2) : '<em class="text-slate-400">Trống</em>'}</div>
            </div>
            <div class="p-3 rounded-xl bg-sky-100/60 border border-sky-200 md:col-span-2">
              <div class="font-bold text-sky-900 mb-0.5">Tổng hợp T-12 (VI)</div>
              <div class="text-slate-900 font-medium">${item.t12 ? escapeHtml(item.t12) : '<em class="text-slate-400">Trống</em>'}</div>
            </div>
          </div>

          <div class="p-4 rounded-xl bg-sky-50/50 border border-sky-100 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="text-sm font-bold text-sky-950">Chấm điểm của thành viên Hội đồng (Thang 1–4)</div>
              ${avgScore ? `<span class="text-xs font-bold px-2.5 py-1 rounded-full bg-sky-100 text-sky-900 border border-sky-200">Điểm TB: ${avgScore}/4 (${allScores.length} thành viên)</span>` : ''}
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              ${EXPERT_SCORE_RUBRIC.map(r => {
                const isSelected = myScoreObj && Number(myScoreObj.score) === r.score;
                return `
                  <button type="button" onclick="setExpertScore('${item.id}', ${r.score})" class="text-left p-3 rounded-xl border transition ${isSelected ? r.activeClass : r.idleClass}">
                    <div class="flex items-center justify-between gap-2 mb-1">
                      <span class="font-bold text-sm">Điểm ${r.score}: ${r.level}</span>
                      ${isSelected ? '<span class="text-xs font-bold">✓ Đã chọn</span>' : ''}
                    </div>
                    <p class="text-xs leading-relaxed ${isSelected ? 'text-white/95' : 'text-slate-600'}">${r.meaning}</p>
                  </button>
                `;
              }).join('')}
            </div>

            ${allScores.length > 0 ? `
              <div class="pt-2 border-t border-sky-100">
                <div class="text-xs font-semibold text-sky-800 mb-1.5">Kết quả chấm điểm các thành viên:</div>
                <div class="flex flex-wrap gap-1.5">
                  ${allScores.map(([, entry]) => {
                    const rb = EXPERT_SCORE_RUBRIC.find(x => x.score === Number(entry.score));
                    return `
                      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-white border border-sky-200 text-sky-950">
                        <span class="font-semibold">${escapeHtml(entry.name || 'Thành viên')}:</span>
                        <span class="font-bold text-sky-700">${entry.score} (${rb ? rb.level : ''})</span>
                      </span>
                    `;
                  }).join('')}
                </div>
              </div>
            ` : ''}
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            <div class="p-4 rounded-xl bg-sky-50/80 border border-sky-200 flex flex-col">
              <div class="text-xs font-semibold uppercase tracking-wider text-sky-600 mb-1.5">Bản gốc Tiếng Anh</div>
              <div class="text-base font-semibold text-sky-950 leading-relaxed flex-1">${escapeHtml(item.source)}</div>
            </div>
            <div class="flex flex-col">
              <label class="block text-sm font-semibold text-sky-950 mb-1.5">Bản Tiền chính thức (Pre-final)</label>
              <textarea rows="3" data-bind-item="${item.id}:preFinal" oninput="updateItemField('${item.id}', 'preFinal', this.value)" class="w-full flex-1 px-3.5 py-2.5 text-base rounded-xl border border-sky-300 focus:ring-2 focus:ring-sky-400 outline-none bg-sky-50/20">${escapeHtml(getItemFieldValue(item.id, 'preFinal'))}</textarea>
            </div>
          </div>

          <div>
            <label class="block text-sm font-semibold text-slate-700 mb-1">Ghi chú</label>
            <textarea rows="2" data-bind-item="${item.id}:expertNote" oninput="updateItemField('${item.id}', 'expertNote', this.value)" class="w-full px-3.5 py-2 text-sm rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-sky-50/30">${escapeHtml(getItemFieldValue(item.id, 'expertNote'))}</textarea>
          </div>

          ${renderSaveActionBar(item.id)}
        </div>

        ${renderPrevNextFooter(filteredIds.length, safeIndex, item.id)}
      `}
    </div>
  `;
}

// ============================================================================
// 7B. THANH ĐIỀU HƯỚNG TỪNG MỤC (TRƯỚC / SAU & CHỌN NHANH)
// ============================================================================
function clampItemIndex(total) {
  if (total <= 0) {
    state.currentItemIndex = 0;
    return 0;
  }
  if (state.currentItemIndex < 0) state.currentItemIndex = 0;
  if (state.currentItemIndex >= total) state.currentItemIndex = total - 1;
  return state.currentItemIndex;
}

function renderItemStepperBar(filteredIds, currentIdx, targetField) {
  const total = filteredIds.length;
  const currentId = filteredIds[currentIdx];
  return `
    <div class="bg-white rounded-2xl p-3.5 border border-sky-100 shadow-sm space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-sm font-bold text-sky-950">
          Đang xem mục <span class="text-sky-600">${currentIdx + 1}</span> / ${total}
        </span>
        <div class="flex items-center gap-2">
          <button onclick="prevItem('${currentId}')" ${currentIdx === 0 ? 'disabled' : ''} class="px-3.5 py-1.5 text-sm font-semibold rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 disabled:opacity-40 disabled:cursor-not-allowed text-sky-900 transition">
            ← Mục trước
          </button>
          <button onclick="nextItem(${total}, '${currentId}')" ${currentIdx >= total - 1 ? 'disabled' : ''} class="px-3.5 py-1.5 text-sm font-semibold rounded-lg bg-sky-500 hover:bg-sky-600 disabled:opacity-40 disabled:cursor-not-allowed text-white transition">
            Mục tiếp theo →
          </button>
        </div>
      </div>
      <div class="flex flex-wrap gap-1.5">
        ${filteredIds.map((id, idx) => {
          const isCurrent = idx === currentIdx;
          const isDone = (state.items[id]?.[targetField] || '').trim().length > 0;
          const cls = isCurrent
            ? 'bg-sky-500 text-white border-sky-600 ring-2 ring-sky-200'
            : (isDone
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
              : 'bg-sky-50/40 text-slate-600 border-sky-100 hover:bg-sky-100');
          return `
            <button onclick="goToItem(${idx}, '${currentId}')" title="${id}" class="px-2.5 py-1 text-xs font-semibold rounded-md border transition ${cls}">
              ${idx + 1}
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderPrevNextFooter(total, currentIdx, currentId) {
  return `
    <div class="flex items-center justify-between gap-3 pt-1">
      <button onclick="prevItem('${currentId}')" ${currentIdx === 0 ? 'disabled' : ''} class="px-4 py-2.5 text-sm font-semibold rounded-xl border border-sky-200 bg-white hover:bg-sky-50 disabled:opacity-40 disabled:cursor-not-allowed text-sky-900 shadow-sm transition flex items-center gap-1.5">
        <span>←</span>
        <span>Mục trước</span>
      </button>
      <span class="text-sm font-semibold text-sky-800">Mục ${currentIdx + 1} / ${total}</span>
      <button onclick="nextItem(${total}, '${currentId}')" ${currentIdx >= total - 1 ? 'disabled' : ''} class="px-4 py-2.5 text-sm font-semibold rounded-xl bg-sky-500 hover:bg-sky-600 disabled:opacity-40 disabled:cursor-not-allowed text-white shadow-sm transition flex items-center gap-1.5">
        <span>Mục tiếp theo</span>
        <span>→</span>
      </button>
    </div>
  `;
}

function navigateWithDraftCheck(currentId, actionFn) {
  if (currentId && hasItemDraft(currentId)) {
    confirmSaveItemDraft(currentId, actionFn);
  } else {
    actionFn();
  }
}

function prevItem(currentId = '') {
  if (state.currentItemIndex > 0) {
    navigateWithDraftCheck(currentId, () => {
      state.currentItemIndex -= 1;
      renderAll();
    });
  }
}

function nextItem(total, currentId = '') {
  if (state.currentItemIndex < total - 1) {
    navigateWithDraftCheck(currentId, () => {
      state.currentItemIndex += 1;
      renderAll();
    });
  }
}

function goToItem(idx, currentId = '') {
  navigateWithDraftCheck(currentId, () => {
    state.currentItemIndex = idx;
    renderAll();
  });
}

function renderFilterBar(targetField) {
  const orderedIds = getOrderedItemIds();
  const totalCount = orderedIds.length;
  const unfinishedCount = orderedIds.filter(id => !(state.items[id]?.[targetField] || '').trim()).length;
  const filters = [
    { key: 'ALL', label: `Tất cả (${totalCount})` },
    { key: 'UNFINISHED', label: `Chưa hoàn thành (${unfinishedCount})` }
  ];
  return `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
      <div class="flex flex-wrap items-center gap-2">
        ${filters.map(f => `
          <button onclick="setFilter('${f.key}')" class="px-3.5 py-1.5 text-sm font-medium rounded-lg transition ${
            state.filterGroup === f.key
              ? 'bg-sky-500 text-white shadow-sm'
              : 'bg-white border border-sky-200 text-sky-800 hover:bg-sky-50'
          }">
            ${f.label}
          </button>
        `).join('')}
      </div>
      <div class="relative w-full sm:w-64">
        <input type="text" aria-label="Tìm kiếm" value="${escapeHtml(state.searchQuery)}" oninput="setSearchQuery(this.value)" class="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-sky-200 bg-white focus:ring-2 focus:ring-sky-400 outline-none" />
        <svg class="w-4 h-4 text-sky-400 absolute left-2.5 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
      </div>
    </div>
  `;
}

function getFilteredItemIds(targetField) {
  const q = (state.searchQuery || '').trim().toLowerCase();
  const effRole = getEffectiveRole();
  const isBackRole = effRole === 'bt1' || effRole === 'bt2';

  return getOrderedItemIds().filter(id => {
    const item = state.items[id];
    let matchGroup = true;
    if (state.filterGroup === 'UNFINISHED') matchGroup = !(item[targetField] || '').trim();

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
function switchForwardSubTab(sub) { state.forwardSubTab = sub; state.currentItemIndex = 0; renderAll(); }
function switchBackSubTab(sub) { state.backSubTab = sub; state.currentItemIndex = 0; renderAll(); }
function setFilter(f) { state.filterGroup = f; state.currentItemIndex = 0; renderAll(); }
function setSearchQuery(q) { state.searchQuery = q; state.currentItemIndex = 0; renderAll(); }

function copyToField(id, fromField, toField) {
  const val = state.items[id][fromField] || '';
  if (!val.trim()) {
    showToast('Nguồn sao chép đang trống!', 'error');
    return;
  }
  openConfirmDialog(
    'Xác nhận sao chép nội dung',
    `Bạn có chắc chắn muốn sao chép nội dung từ ${fromField.toUpperCase()} sang ${toField.toUpperCase()}?`,
    async () => {
      if (!isCloudConnected || !db || !fbUser) {
        showToast('Chưa kết nối Firebase.', 'error');
        return;
      }
      setSyncStatus('saving');
      try {
        const nowIso = new Date().toISOString();
        const patch = { [toField]: val, [`${toField}UpdatedAt`]: nowIso };
        await setDoc(getItemDoc(id), patch, { merge: true });
        Object.assign(state.items[id], patch);
        if (state.itemDrafts[id]) delete state.itemDrafts[id][toField];
        setSyncStatus('saved');
        renderAll();
        showToast(`Đã sao chép từ ${fromField.toUpperCase()} sang ${toField.toUpperCase()}.`, 'success');
      } catch (err) {
        console.error(err);
        setSyncStatus('error');
        showToast('Lỗi khi lưu lên Firebase.', 'error');
      }
    }
  );
}

function openAccountModal(accId = null) {
  const title = document.getElementById('account-modal-title');
  const emailInput = document.getElementById('acc-email');

  if (accId) {
    const acc = state.accounts.find(a => a.id === accId);
    if (!acc) return;
    title.textContent = 'Chỉnh sửa thông tin chuyên gia';
    document.getElementById('acc-id').value = acc.id;
    emailInput.value = acc.email;
    emailInput.readOnly = true;
    document.getElementById('acc-role').value = acc.role;
    document.getElementById('acc-name').value = acc.name || '';
    document.getElementById('acc-degree').value = acc.degree || '';
    document.getElementById('acc-specialty').value = acc.specialty || '';
    document.getElementById('acc-org').value = acc.org || '';
  } else {
    title.textContent = 'Cấp tài khoản chuyên gia mới';
    document.getElementById('account-form').reset();
    document.getElementById('acc-id').value = '';
    emailInput.readOnly = false;
  }
  openModal('account-modal');
}

async function saveAccountForm(e) {
  e.preventDefault();
  const existingId = document.getElementById('acc-id').value;
  const email = document.getElementById('acc-email').value.trim().toLowerCase();
  const roleVal = document.getElementById('acc-role').value;
  const nameVal = document.getElementById('acc-name').value.trim();

  openConfirmDialog(
    existingId ? 'Xác nhận cập nhật tài khoản' : 'Xác nhận cấp tài khoản mới',
    existingId
      ? `Bạn có chắc chắn muốn lưu các thay đổi cho chuyên gia "${nameVal}" (${email})?`
      : `Bạn có chắc chắn muốn cấp quyền cho "${nameVal}" (${email}) với vai trò ${ROLE_LABELS[roleVal]}?`,
    async () => {
      const id = existingId || ('acc_' + Date.now());
      const accData = {
        id,
        email,
        role: roleVal,
        name: nameVal,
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
      showToast(existingId ? 'Đã cập nhật thông tin chuyên gia!' : 'Đã cấp quyền cho tài khoản Email thành công!', 'success');
    }
  );
}

function openAccountModal(accId = null) {
  const title = document.getElementById('account-modal-title');
  const passGroup = document.getElementById('acc-password-group');
  const passInput = document.getElementById('acc-password');
  const emailInput = document.getElementById('acc-email');

  if (accId) {
    const acc = state.accounts.find(a => a.id === accId);
    if (!acc) return;
    title.textContent = 'Chỉnh sửa thông tin chuyên gia';
    document.getElementById('acc-id').value = acc.id;
    emailInput.value = acc.email;
    emailInput.readOnly = true;
    passGroup.classList.add('hidden');
    passInput.required = false;
    passInput.value = '';
    document.getElementById('acc-role').value = acc.role;
    document.getElementById('acc-name').value = acc.name || '';
    document.getElementById('acc-degree').value = acc.degree || '';
    document.getElementById('acc-specialty').value = acc.specialty || '';
    document.getElementById('acc-org').value = acc.org || '';
  } else {
    title.textContent = 'Cấp tài khoản chuyên gia mới';
    document.getElementById('account-form').reset();
    document.getElementById('acc-id').value = '';
    emailInput.readOnly = false;
    passGroup.classList.remove('hidden');
    passInput.required = true;
  }
  openModal('account-modal');
}

async function saveAccountForm(e) {
  e.preventDefault();
  const existingId = document.getElementById('acc-id').value;
  const email = document.getElementById('acc-email').value.trim().toLowerCase();
  const password = document.getElementById('acc-password').value;
  const roleVal = document.getElementById('acc-role').value;
  const nameVal = document.getElementById('acc-name').value.trim();

  if (!existingId && isCloudConnected && firebaseConfig && (!password || password.length < 6)) {
    showToast('Mật khẩu phải có ít nhất 6 ký tự.', 'error');
    return;
  }

  openConfirmDialog(
    existingId ? 'Xác nhận cập nhật tài khoản' : 'Xác nhận cấp tài khoản mới',
    existingId
      ? `Bạn có chắc chắn muốn lưu các thay đổi cho chuyên gia "${nameVal}" (${email})?`
      : `Bạn có chắc chắn muốn tạo tài khoản mới cho "${nameVal}" (${email}) với vai trò ${ROLE_LABELS[roleVal]}?`,
    async () => {
      let id = existingId || ('acc_' + Date.now());
      if (!existingId && isCloudConnected && firebaseConfig) {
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
        role: roleVal,
        name: nameVal,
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
  );
}

function confirmDeleteAccount(accId) {
  const acc = state.accounts.find(a => a.id === accId);
  if (!acc) return;
  openConfirmDialog(
    'Xác nhận xóa tài khoản',
    `Bạn có chắc chắn muốn thu hồi quyền truy cập của "${acc.name}" (${acc.email})?`,
    async () => {
      if (isCloudConnected && db) {
        await deleteDoc(getAccountDoc(accId));
      }
      state.accounts = state.accounts.filter(a => a.id !== accId);
      renderAll();
      showToast('Đã xóa tài khoản khỏi hệ thống.', 'info');
    }
  );
}

function copyInviteInfo(accId) {
  const acc = state.accounts.find(a => a.id === accId);
  if (!acc) return;
  const text = `Mời tham gia Chuyển ngữ - Back Pain Attitudes Questionnaire\n- Chuyên gia: ${acc.name}\n- Vai trò: ${ROLE_LABELS[acc.role]}\n- Email đăng nhập: ${acc.email}\n- Đường dẫn: ${window.location.href}`;
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch (_) {}
  document.body.removeChild(ta);
  showToast(`Đã sao chép thông tin mời cho ${acc.name}.`, 'success');
}

// ============================================================================
// 9. MODALS, CHỈNH SỬA MỤC GỐC, PRE-FINAL, XUẤT/NHẬP & IN BÁO CÁO
// ============================================================================
function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('hidden');
  el.classList.add('flex');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('hidden');
  el.classList.remove('flex');
}

function openSourceModal() {
  const body = document.getElementById('source-modal-body');
  const orderedIds = getOrderedItemIds();
  body.innerHTML = orderedIds.map((id, idx) => {
    const item = state.items[id];
    return `
      <div class="flex flex-col sm:flex-row sm:items-center gap-2" data-source-row="${escapeHtml(item.id)}">
        <span class="w-28 shrink-0 text-xs font-bold text-sky-900">${idx + 1}. ${escapeHtml(item.id)}</span>
        <input type="text" data-source-id="${escapeHtml(item.id)}" value="${escapeHtml(item.source)}" class="flex-1 px-3 py-1.5 text-sm rounded-lg border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none" />
      </div>
    `;
  }).join('');
  openModal('source-modal');
}

function saveSourceItems() {
  const inputs = Array.from(document.querySelectorAll('#source-modal-body input[data-source-id]'));
  openConfirmDialog(
    'Xác nhận lưu danh sách mục gốc',
    'Bạn có chắc chắn muốn lưu các thay đổi cho danh sách mục gốc?',
    async () => {
      setSyncStatus('saving');
      for (const inp of inputs) {
        const id = inp.getAttribute('data-source-id');
        const val = inp.value.trim();
        if (state.items[id]) {
          state.items[id].source = val;
          if (isCloudConnected && db) {
            await setDoc(getItemDoc(id), { source: val }, { merge: true });
          }
        }
      }
      setSyncStatus('saved');
      closeModal('source-modal');
      renderAll();
      showToast('Đã cập nhật danh sách mục gốc.', 'success');
    }
  );
}

function saveSourceItems() {
  const inputs = Array.from(document.querySelectorAll('#source-modal-body input[data-source-id]'));
  openConfirmDialog(
    'Xác nhận lưu danh sách mục gốc',
    'Bạn có chắc chắn muốn lưu tất cả thay đổi và các mục mới lên Firebase?',
    async () => {
      setSyncStatus('saving');
      let idx = 0;
      for (const inp of inputs) {
        const id = inp.getAttribute('data-source-id');
        const val = inp.value.trim();
        const isNew = inp.getAttribute('data-is-new') === 'true';
        if (isNew && !val) continue;

        if (state.items[id]) {
          state.items[id].source = val;
          state.items[id].order = idx;
          if (isCloudConnected && db) {
            await setDoc(getItemDoc(id), { source: val, order: idx }, { merge: true });
          }
        } else {
          const newItem = {
            id,
            order: idx,
            group: 'CUSTOM',
            groupLabel: 'Mục bổ sung',
            source: val,
            t1: '', t1Note: '',
            t2: '', t2Note: '',
            t12: '', t12Note: '',
            bt1: '', bt1Note: '',
            bt2: '', bt2Note: '',
            expertScores: {},
            preFinal: '',
            expertNote: ''
          };
          state.items[id] = newItem;
          if (isCloudConnected && db) {
            await setDoc(getItemDoc(id), newItem, { merge: true });
          }
        }
        idx++;
      }
      setSyncStatus('saved');
      closeModal('source-modal');
      renderAll();
      showToast('Đã cập nhật danh sách mục gốc lên Firebase.', 'success');
    }
  );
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
    if (!it) return '';
    return escapeHtml((it.preFinal || it.t12 || it.source).trim());
  };

  const sections = [
    { secId: 'SEC_1', items: ['ITEM_1', 'ITEM_2'] },
    { secId: 'SEC_2', items: ['ITEM_3', 'ITEM_4'] },
    { secId: 'SEC_3', items: ['ITEM_5', 'ITEM_6'] },
    { secId: 'SEC_4', items: ['ITEM_7', 'ITEM_8', 'ITEM_9', 'ITEM_10'] }
  ];

  const customIds = getOrderedItemIds().filter(id => !DEFAULT_SOURCE_ITEMS.some(d => d.id === id));

  return `
    <div class="bg-white p-6 sm:p-8 rounded-xl border border-sky-200 shadow-sm max-w-3xl mx-auto text-slate-900 space-y-5">
      <div class="border-b-2 border-sky-800 pb-3">
        <h2 class="text-xl font-bold text-sky-950">${getTxt('TITLE')}</h2>
        <p class="text-xs text-slate-600 mt-1">${getTxt('INST_1')} • ${getTxt('INST_2')} • ${getTxt('INST_3')}</p>
      </div>

      ${sections.map(sec => `
        <div class="space-y-2">
          <div class="bg-sky-50 px-3 py-1.5 font-bold text-xs uppercase tracking-wide text-sky-950 rounded">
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

      ${customIds.length > 0 ? `
        <div class="space-y-2">
          <div class="bg-sky-50 px-3 py-1.5 font-bold text-xs uppercase tracking-wide text-sky-950 rounded">Mục bổ sung</div>
          <ul class="list-disc pl-5 text-xs space-y-1">
            ${customIds.map(id => `<li>${getTxt(id)}</li>`).join('')}
          </ul>
        </div>
      ` : ''}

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
  const payload = { exportedAt: new Date().toISOString(), scope, role: effRole };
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
      expert: ['expertScores', 'preFinal', 'expertNote']
    }[effRole] || [];

    payload.experts = {};
    if (state.experts[effRole]) payload.experts[effRole] = state.experts[effRole];
    payload.items = {};
    getOrderedItemIds().forEach(id => {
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
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      openConfirmDialog(
        'Xác nhận nhập & gộp dữ liệu JSON',
        'Bạn có chắc chắn muốn gộp dữ liệu từ tệp JSON này lên Firebase?',
        async () => {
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
            if (isCloudConnected && db && fbUser) {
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
              if (inc.expertScores && typeof inc.expertScores === 'object') {
                patch.expertScores = { ...(state.items[id].expertScores || {}), ...inc.expertScores };
                state.items[id].expertScores = patch.expertScores;
                mergedCount++;
              }
              if (Object.keys(patch).length > 0 && isCloudConnected && db && fbUser) {
                await setDoc(getItemDoc(id), patch, { merge: true });
              }
            }
          }

          setSyncStatus('saved');
          renderAll();
          closeModal('export-modal');
          showToast(`Đã gộp ${mergedCount} trường dữ liệu lên Firebase.`, 'success');
        }
      );
    } catch (err) {
      console.error(err);
      showToast('Tệp JSON không hợp lệ.', 'error');
    }
    event.target.value = '';
  };
  reader.readAsText(file);
}

function exportCSV() {
  const headers = [
    'ID', 'Nhom', 'Ban_Goc_EN', 'T1_VI', 'Ghi_Chu_T1', 'T2_VI', 'Ghi_Chu_T2',
    'Tong_Hop_T12', 'Ghi_Chu_T12', 'BT1_EN', 'Ghi_Chu_BT1', 'BT2_EN', 'Ghi_Chu_BT2',
    'Diem_Hoi_Dong_TB', 'Chi_Tiet_Diem_Hoi_Dong',
    'Tien_Chinh_Thuc_PreFinal', 'Ghi_Chu_Hoi_Dong'
  ];
  const esc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
  const rows = getOrderedItemIds().map(id => {
    const i = state.items[id];
    const scores = Object.values(i.expertScores || {});
    const avg = scores.length ? (scores.reduce((s, x) => s + Number(x.score || 0), 0) / scores.length).toFixed(2) : '';
    const detail = scores.map(x => `${x.name}: ${x.score}`).join('; ');
    return [
      i.id, i.groupLabel, i.source, i.t1, i.t1Note, i.t2, i.t2Note,
      i.t12, i.t12Note, i.bt1, i.bt1Note, i.bt2, i.bt2Note,
      avg, detail,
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

  const itemRows = getOrderedItemIds().map(id => {
    const i = state.items[id];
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
        <h1 class="text-xl font-bold uppercase">Báo cáo Chuyển ngữ - Back Pain Attitudes Questionnaire</h1>
        <p class="text-xs text-slate-500 mt-1">Ngày xuất báo cáo: ${new Date().toLocaleDateString('vi-VN')}</p>
      </div>
      <div>
        <h2 class="font-bold text-sm mb-2">I. Hồ sơ Chuyên gia Tham gia</h2>
        <table>
          <thead>
            <tr><th>Vai trò</th><th>Họ và tên</th><th>Học vị</th><th>Chuyên ngành</th><th>Đơn vị</th><th>Ngày thực hiện</th></tr>
          </thead>
          <tbody>${expRows}</tbody>
        </table>
      </div>
      <div class="page-break">
        <h2 class="font-bold text-sm mb-2">II. Bảng Đối chiếu Toàn diện</h2>
        <table>
          <thead>
            <tr><th>ID</th><th>Bản gốc (EN)</th><th>T1 (VI)</th><th>T2 (VI)</th><th>T-12 (VI)</th><th>BT1 (EN)</th><th>BT2 (EN)</th><th>Tiền chính thức (VI)</th></tr>
          </thead>
          <tbody>${itemRows}</tbody>
        </table>
      </div>
      <div class="page-break">
        <h2 class="font-bold text-sm mb-3">III. Bộ câu hỏi Tiền chính thức (Pre-final)</h2>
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

function confirmAction(type) {
  if (type === 'demo') {
    openConfirmDialog(
      'Xác nhận nạp dữ liệu mẫu',
      'Hệ thống sẽ nạp dữ liệu minh họa lên Firebase cho một số mục để kiểm thử quy trình. Bạn có chắc chắn?',
      loadDemoData
    );
  } else {
    openConfirmDialog(
      'Xác nhận đặt lại toàn bộ dữ liệu dịch',
      'Toàn bộ dữ liệu dịch trên Firebase sẽ bị xóa trắng về trạng thái ban đầu (tài khoản vẫn được giữ nguyên). Bạn có chắc chắn?',
      async () => {
        state.items = createEmptyItemsMap();
        state.itemDrafts = {};
        if (isCloudConnected && db && fbUser) {
          setSyncStatus('saving');
          for (const meta of DEFAULT_SOURCE_ITEMS) {
            await setDoc(getItemDoc(meta.id), state.items[meta.id]);
          }
          setSyncStatus('saved');
        }
        renderAll();
        showToast('Đã đặt lại dữ liệu dịch về trạng thái ban đầu.', 'info');
      }
    );
  }
}

async function loadDemoData() {
  const demoSamples = {
    TITLE:   { t1: 'Bộ câu hỏi Thái độ về Đau lưng - 10 mục', t2: 'Bảng câu hỏi Quan điểm về Đau lưng (10 mục)', t12: 'Bộ câu hỏi Thái độ về Đau lưng - 10 mục (Back-PAQ-10)', bt1: 'Back Pain Attitudes Questionnaire - 10 items', bt2: 'Questionnaire on Attitudes toward Back Pain - 10 items', preFinal: 'Bộ câu hỏi Thái độ về Đau lưng - 10 mục (Back-PAQ-10)' },
    SCALE_1: { t1: 'Sai', t2: 'Không đúng', t12: 'Sai', bt1: 'False', bt2: 'Incorrect', preFinal: 'Sai' },
    SCALE_2: { t1: 'Có thể sai', t2: 'Có vẻ không đúng', t12: 'Có thể sai', bt1: 'Possibly false', bt2: 'Maybe false', preFinal: 'Có thể sai' },
    SCALE_3: { t1: 'Không chắc chắn', t2: 'Phân vân', t12: 'Không chắc chắn', bt1: 'Unsure', bt2: 'Not sure', preFinal: 'Không chắc chắn' },
    SCALE_4: { t1: 'Có thể đúng', t2: 'Có vẻ đúng', t12: 'Có thể đúng', bt1: 'Possibly true', bt2: 'Maybe true', preFinal: 'Có thể đúng' },
    SCALE_5: { t1: 'Đúng', t2: 'Hoàn toàn đúng', t12: 'Đúng', bt1: 'True', bt2: 'Correct', preFinal: 'Đúng' },
    ITEM_1:  { t1: '1. Lưng của bạn rất dễ bị chấn thương', t1Note: 'Dùng từ chấn thương sát nghĩa y khoa', t2: '1. Lưng rất dễ bị tổn thương', t2Note: 'Tổn thương dễ hiểu hơn với người dân', t12: '1. Lưng của bạn rất dễ bị tổn thương', t12Note: 'Chọn "tổn thương" vì bao quát và dễ hiểu hơn', bt1: '1. Your back is very easy to injure', bt2: '1. It is easy to hurt your back', preFinal: '1. Lưng của bạn rất dễ bị tổn thương', expertNote: 'Phù hợp ngữ nghĩa và văn hóa.' }
  };

  setSyncStatus('saving');
  for (const id of Object.keys(demoSamples)) {
    if (state.items[id]) {
      Object.assign(state.items[id], demoSamples[id]);
      if (isCloudConnected && db && fbUser) {
        await setDoc(getItemDoc(id), demoSamples[id], { merge: true });
      }
    }
  }
  setSyncStatus('saved');
  renderAll();
  showToast('Đã nạp dữ liệu mẫu lên Firebase thành công!', 'success');
}

// ============================================================================
// 10. TIỆN ÍCH CHUNG
// ============================================================================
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
  if (!container) return;
  const colors = {
    success: 'bg-emerald-600 text-white',
    error: 'bg-rose-600 text-white',
    info: 'bg-sky-700 text-white'
  };
  const toast = document.createElement('div');
  toast.className = `pointer-events-auto px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium transition-all duration-300 ${colors[type] || colors.info}`;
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
  prevItem,
  nextItem,
  goToItem,
  updateItemField,
  confirmSaveItemDraft,
  setExpertScore,
  updateExpert,
  confirmSaveExpertProfile,
  copyToField,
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

// Khởi chạy ứng dụng khi DOM sẵn sàng
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initFirebase);
} else {
  initFirebase();
}
