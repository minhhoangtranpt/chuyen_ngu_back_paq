// ============================================================================
// Chuyển ngữ - Back Pain Attitudes Questionnaire (Beaton et al., 2000)
// Tệp logic ứng dụng đa trang & đồng bộ Firebase Firestore (app.js)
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

// Trang HTML hiện tại (xác định qua thuộc tính data-page của thẻ <body>)
const CURRENT_PAGE = (document.body && document.body.dataset && document.body.dataset.page) || 'login';

// Ánh xạ vai trò -> tệp HTML tương ứng
const ROLE_PAGES = {
  coordinator: './coordinator.html',
  t12: './coordinator.html',
  t1: './t1.html',
  t2: './t2.html',
  bt1: './bt1.html',
  bt2: './bt2.html',
  expert: './expert.html'
};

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
  { id: 'ITEM_10', group: 'C', groupLabel: 'Các phần & 10 mục', source: '10. There is a high chance that an episode of back pain will not resolve' }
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

const COORDINATOR_TABS = ['overview', 'accounts', 'synthesis', 'forward', 'back', 'expert'];

const TAB_META = {
  overview:  { label: 'Tổng quan & Hồ sơ' },
  accounts:  { label: 'Quản lý Tài khoản' },
  synthesis: { label: 'Tổng hợp T-12' },
  forward:   { label: 'GĐ I: Dịch xuôi' },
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
function getSubmissionsDoc() {
  return doc(db, 'artifacts', appId, 'public', 'data', 'beaton_meta', 'submissions');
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

function createEmptySubmissions() {
  return {
    t1: { submitted: false, submittedAt: '', submittedBy: '', completedCount: 0, totalCount: DEFAULT_SOURCE_ITEMS.length, snapshot: {} },
    t2: { submitted: false, submittedAt: '', submittedBy: '', completedCount: 0, totalCount: DEFAULT_SOURCE_ITEMS.length, snapshot: {} },
    bt1: { submitted: false, submittedAt: '', submittedBy: '', completedCount: 0, totalCount: DEFAULT_SOURCE_ITEMS.length, snapshot: {} },
    bt2: { submitted: false, submittedAt: '', submittedBy: '', completedCount: 0, totalCount: DEFAULT_SOURCE_ITEMS.length, snapshot: {} }
  };
}

const state = {
  currentUser: null,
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
    bt2: { name: '', degree: '', specialty: '', org: '', date: '' }
  },
  submissions: createEmptySubmissions(),
  items: createEmptyItemsMap(),
  itemDrafts: {},
  expertDrafts: {}
};

function getOrderedItemIds() {
  return Object.values(state.items)
    .filter(i => i.id !== 'ATTRIBUTION')
    .sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999))
    .map(i => i.id);
}

// Lấy số thứ tự (1-based) của mục thay cho mã ID
function getItemOrdinal(itemId) {
  const idx = getOrderedItemIds().indexOf(itemId);
  return idx >= 0 ? idx + 1 : 0;
}

// Tự nhận diện và bỏ số thứ tự đầu câu (ví dụ "1. aaa" -> "aaa") khi hiển thị trong bảng dịch
function stripLeadingNumber(text) {
  return String(text || '').replace(/^\s*\d+\.\s*/, '');
}

// Lấy dữ liệu đã được dịch giả bấm "Gửi bản dịch" cho phần Tổng hợp T-12 & Hội đồng
function getSubmittedItemData(roleKey, itemId) {
  const sub = state.submissions[roleKey];
  if (!sub || !sub.submitted || !sub.snapshot) return null;
  return sub.snapshot[itemId] || { text: '', note: '' };
}

function isRoleSubmitted(roleKey) {
  return Boolean(state.submissions[roleKey] && state.submissions[roleKey].submitted);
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

function openConfirmDialog(title, message, onConfirm) {
  const titleEl = document.getElementById('confirm-title');
  const msgEl = document.getElementById('confirm-message');
  const okBtn = document.getElementById('confirm-ok-btn');
  if (!titleEl || !msgEl || !okBtn) return;
  titleEl.textContent = title;
  msgEl.textContent = message;
  okBtn.onclick = async () => {
    closeModal('confirm-modal');
    if (typeof onConfirm === 'function') {
      await onConfirm();
    }
  };
  openModal('confirm-modal');
}

// ============================================================================
// 4. KHỞI TẠO FIREBASE, XÁC THỰC & PHÂN LUỒNG THEO TRANG HTML RIÊNG
// ============================================================================
function hideLoadingScreen() {
  const loader = document.getElementById('loading-screen');
  if (loader) loader.classList.add('hidden');
}

function showLoginScreen() {
  hideLoadingScreen();
  const loginEl = document.getElementById('login-screen');
  if (loginEl) loginEl.classList.remove('hidden');
}

function showWorkspace() {
  hideLoadingScreen();
  const workEl = document.getElementById('workspace-wrapper');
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

    let resolvedFirstAuth = false;
    const fallbackTimer = setTimeout(() => {
      if (!resolvedFirstAuth) {
        if (CURRENT_PAGE === 'login') showLoginScreen();
        else window.location.href = './index.html';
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
        if (CURRENT_PAGE === 'login') showLoginScreen();
        else window.location.href = './index.html';
        return;
      }

      if (!user) {
        fbUser = null;
        state.currentUser = null;
        stopRealtimeListeners();
        if (CURRENT_PAGE === 'login') showLoginScreen();
        else window.location.href = './index.html';
        return;
      }

      fbUser = user;
      try {
        await resolveUserProfileAndRoute(user);
      } catch (err) {
        console.error('Lỗi tải hồ sơ người dùng:', err);
        if (CURRENT_PAGE === 'login') {
          showLoginScreen();
          const errBox = document.getElementById('login-error');
          if (errBox) {
            errBox.textContent = 'Không thể đọc dữ liệu phân quyền từ Firestore. Vui lòng kiểm tra Firestore Rules.';
            errBox.classList.remove('hidden');
          }
        } else {
          window.location.href = './index.html';
        }
      }
    });
  } catch (err) {
    console.error('Lỗi khởi tạo Firebase:', err);
    isCloudConnected = false;
    showLoginScreen();
  }
}

async function resolveUserProfileAndRoute(user) {
  const emailLower = (user.email || '').trim().toLowerCase();
  const snap = await getDocs(getAccountsCol());
  const allAccounts = [];
  snap.forEach(d => allAccounts.push({ id: d.id, ...d.data() }));

  let matched = allAccounts.find(
    a => a.id === user.uid || (a.email && a.email.trim().toLowerCase() === emailLower)
  );

  // Tài khoản đầu tiên đăng nhập khi chưa có danh sách sẽ là Điều phối viên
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
    if (CURRENT_PAGE === 'login') {
      showLoginScreen();
      const errBox = document.getElementById('login-error');
      if (errBox) {
        errBox.textContent = 'Tài khoản của bạn chưa được Điều phối viên cấp quyền vai trò trong hệ thống.';
        errBox.classList.remove('hidden');
      }
    } else {
      window.location.href = './index.html';
    }
    return;
  }

  const userRole = matched.role;
  const targetPageUrl = ROLE_PAGES[userRole] || './index.html';

  // Nếu đang ở trang đăng nhập (index.html) -> chuyển ngay sang trang HTML của vai trò tương ứng
  if (CURRENT_PAGE === 'login') {
    window.location.href = targetPageUrl;
    return;
  }

  // Kiểm tra quyền truy cập trang HTML hiện tại (Điều phối viên được phép mở mọi trang)
  const isCoordinator = userRole === 'coordinator' || userRole === 't12';
  const hasPageAccess = isCoordinator || CURRENT_PAGE === userRole;
  if (!hasPageAccess) {
    window.location.href = targetPageUrl;
    return;
  }

  state.accounts = sortAccountsList(allAccounts);
  state.currentUser = matched;

  // Thiết lập tab mặc định tương ứng với trang HTML hiện tại
  if (CURRENT_PAGE === 'coordinator') {
    state.activeTab = 'overview';
  } else if (CURRENT_PAGE === 't1') {
    state.activeTab = 'forward';
    state.forwardSubTab = 't1';
  } else if (CURRENT_PAGE === 't2') {
    state.activeTab = 'forward';
    state.forwardSubTab = 't2';
  } else if (CURRENT_PAGE === 'bt1') {
    state.activeTab = 'back';
    state.backSubTab = 'bt1';
  } else if (CURRENT_PAGE === 'bt2') {
    state.activeTab = 'back';
    state.backSubTab = 'bt2';
  } else if (CURRENT_PAGE === 'expert') {
    state.activeTab = 'expert';
  }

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
  state.itemDrafts = {};
  state.expertDrafts = {};
  try {
    if (auth) await signOut(auth);
  } catch (err) {
    console.error('Sign out error:', err);
  }
  window.location.href = './index.html';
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
    (err) => console.error('Accounts snapshot error:', err)
  );

  // 2. Lắng nghe các mục dịch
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
      if (state.currentUser) smartRefreshUI();
    },
    (err) => console.error('Items snapshot error:', err)
  );

  // 3. Lắng nghe hồ sơ chuyên gia
  const unsubExperts = onSnapshot(
    getExpertsDoc(),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        Object.keys(data).forEach(k => {
          if (k === 'chair') return;
          if (data[k] && typeof data[k] === 'object') {
            state.experts[k] = { ...(state.experts[k] || {}), ...data[k] };
          }
        });
        if (state.currentUser && state.activeTab === 'overview') {
          smartRefreshUI();
        }
      }
    },
    (err) => console.error('Experts snapshot error:', err)
  );

  // 4. Lắng nghe trạng thái "Gửi bản dịch" (T1, T2, BT1, BT2)
  const unsubSubmissions = onSnapshot(
    getSubmissionsDoc(),
    (snap) => {
      const base = createEmptySubmissions();
      if (snap.exists()) {
        const data = snap.data();
        ['t1', 't2', 'bt1', 'bt2'].forEach(k => {
          if (data[k]) base[k] = { ...base[k], ...data[k] };
        });
      }
      state.submissions = base;
      if (state.currentUser) smartRefreshUI();
    },
    (err) => console.error('Submissions snapshot error:', err)
  );

  activeUnsubscribers = [unsubAccounts, unsubItems, unsubExperts, unsubSubmissions];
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
// 6. QUẢN LÝ BẢN NHÁP, LƯU TỪNG MỤC & GỬI TOÀN BỘ BẢN DỊCH CHO ĐIỀU PHỐI VIÊN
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
  const fieldLabels = {
    t1: 'Bản dịch T1',
    t1Note: 'Ghi chú',
    t2: 'Bản dịch T2',
    t2Note: 'Ghi chú',
    t12: 'Bản tổng hợp T-12',
    t12Note: 'Ghi chú',
    bt1: 'Bản dịch ngược BT1',
    bt1Note: 'Ghi chú',
    bt2: 'Bản dịch ngược BT2',
    bt2Note: 'Ghi chú',
    preFinal: 'Bản Tiền chính thức',
    expertNote: 'Ghi chú'
  };
  const draftEntries = Object.entries(state.itemDrafts[id] || {});
  const changesText = draftEntries.length === 1
    ? (String(draftEntries[0][1] || '').trim() || '(Trống)')
    : draftEntries
        .map(([k, v]) => `${fieldLabels[k] || k}: ${String(v || '').trim() || '(Trống)'}`)
        .join('\n');

  openConfirmDialog(
    'Xác nhận lưu thay đổi',
    `Bạn có chắc chắn muốn lưu "${changesText}"?`,
    async () => {
      const patch = { ...state.itemDrafts[id] };
      const nowIso = new Date().toISOString();
      const trackedFields = ['t1', 't2', 't12', 'bt1', 'bt2', 'preFinal'];
      trackedFields.forEach(f => {
        if (f in patch || `${f}Note` in patch) {
          patch[`${f}UpdatedAt`] = nowIso;
        }
      });
      if ('expertNote' in patch) {
        patch.preFinalUpdatedAt = nowIso;
      }
      try {
        await setDoc(getItemDoc(id), patch, { merge: true });
        Object.assign(state.items[id], patch);
        delete state.itemDrafts[id];
        showToast('Đã lưu thay đổi thành công.', 'success');
        if (typeof afterSave === 'function') afterSave();
        else renderAll();
      } catch (err) {
        console.error('Error saving item draft:', err);
        showToast('Lỗi lưu dữ liệu lên Firebase.', 'error');
      }
    }
  );
}

// Gửi toàn bộ bản dịch (T1, T2, BT1, BT2) sang Điều phối viên -> ghi nhận vào Tổng hợp T-12 / Hội đồng
function confirmSubmitTranslation(roleKey) {
  if (!isCloudConnected || !db || !fbUser) {
    showToast('Chưa kết nối Firebase.', 'error');
    return;
  }
  const noteKey = `${roleKey}Note`;
  const orderedIds = getOrderedItemIds();
  const totalCount = orderedIds.length;
  let completedCount = 0;

  orderedIds.forEach(id => {
    const val = (getItemFieldValue(id, roleKey) || '').trim();
    if (val.length > 0) completedCount += 1;
  });

  if (completedCount < totalCount) {
    const missingCount = totalCount - completedCount;
    showToast(
      `Bạn phải hoàn thành tất cả ${totalCount} mục mới có thể gửi cho Điều phối viên (còn ${missingCount} mục chưa hoàn thành).`,
      'error'
    );
    return;
  }

  const labelMap = {
    t1: 'Dịch xuôi T1',
    t2: 'Dịch xuôi T2',
    bt1: 'Dịch ngược BT1',
    bt2: 'Dịch ngược BT2'
  };

  openConfirmDialog(
    `Xác nhận gửi bản ${labelMap[roleKey]}`,
    `Bạn có chắc chắn muốn gửi toàn bộ bản dịch ${roleKey.toUpperCase()} (${completedCount}/${totalCount} mục đã hoàn thành) cho Điều phối viên?\nSau khi gửi, bản dịch sẽ được ghi nhận vào hệ thống tổng hợp của Điều phối viên.`,
    async () => {
      try {
        const nowIso = new Date().toISOString();
        const snapshot = {};

        // Lưu các bản nháp còn dang dở của vai trò này lên Firestore trước khi chốt snapshot
        for (const id of orderedIds) {
          const textVal = getItemFieldValue(id, roleKey);
          const noteVal = getItemFieldValue(id, noteKey);

          if (state.itemDrafts[id] && (roleKey in state.itemDrafts[id] || noteKey in state.itemDrafts[id])) {
            const patch = {
              [roleKey]: textVal,
              [noteKey]: noteVal,
              [`${roleKey}UpdatedAt`]: nowIso
            };
            await setDoc(getItemDoc(id), patch, { merge: true });
            Object.assign(state.items[id], patch);
            delete state.itemDrafts[id][roleKey];
            delete state.itemDrafts[id][noteKey];
            if (Object.keys(state.itemDrafts[id]).length === 0) delete state.itemDrafts[id];
          }

          snapshot[id] = {
            text: textVal || '',
            note: noteVal || ''
          };
        }

        const submissionRecord = {
          submitted: true,
          submittedAt: nowIso,
          submittedBy: (state.currentUser && (state.currentUser.name || state.currentUser.email)) || roleKey.toUpperCase(),
          completedCount,
          totalCount,
          snapshot
        };

        await setDoc(getSubmissionsDoc(), { [roleKey]: submissionRecord }, { merge: true });
        state.submissions[roleKey] = submissionRecord;
        renderAll();
        showToast(`Đã gửi toàn bộ bản dịch ${roleKey.toUpperCase()} cho Điều phối viên thành công!`, 'success');
      } catch (err) {
        console.error('Submit translation error:', err);
        showToast('Lỗi khi gửi bản dịch lên Firebase.', 'error');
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
  const itemNo = getItemOrdinal(id);
  openConfirmDialog(
    'Xác nhận chấm điểm Hội đồng',
    `Bạn xác nhận chấm điểm ${score} (${rubric ? rubric.level : ''}) cho Mục ${itemNo}?`,
    async () => {
      const scoreEntry = {
        score,
        name: state.currentUser.name || state.currentUser.email,
        email: state.currentUser.email || '',
        updatedAt: new Date().toISOString()
      };
      if (!state.items[id].expertScores) state.items[id].expertScores = {};
      state.items[id].expertScores[memberKey] = scoreEntry;
      try {
        await setDoc(getItemDoc(id), { expertScores: { [memberKey]: scoreEntry } }, { merge: true });
        renderAll();
        showToast(`Đã lưu điểm ${score} (${rubric.level}) cho Mục ${itemNo}.`, 'success');
      } catch (err) {
        console.error('Error saving expert score:', err);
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
      try {
        await setDoc(getExpertsDoc(), { [roleKey]: patch }, { merge: true });
        state.experts[roleKey] = { ...(state.experts[roleKey] || {}), ...patch };
        delete state.expertDrafts[roleKey];
        renderAll();
        showToast(`Đã cập nhật hồ sơ ${title}.`, 'success');
      } catch (err) {
        console.error('Error saving expert:', err);
        showToast('Lỗi lưu hồ sơ chuyên gia lên Firebase.', 'error');
      }
    }
  );
}

// ============================================================================
// 7. TÍNH TIẾN ĐỘ & RENDER GIAO DIỆN THEO TRANG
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
  if (CURRENT_PAGE !== 'coordinator') return;
  if (!COORDINATOR_TABS.includes(tab)) return;
  state.activeTab = tab;
  state.filterGroup = 'ALL';
  state.searchQuery = '';
  state.currentItemIndex = 0;
  renderAll();
}

function renderAll() {
  if (!state.currentUser || CURRENT_PAGE === 'login') return;

  const nameEl = document.getElementById('user-display-name');
  const roleEl = document.getElementById('user-display-role');
  if (nameEl) nameEl.textContent = state.currentUser.name || state.currentUser.email;
  if (roleEl) roleEl.textContent = ROLE_LABELS[state.currentUser.role] || state.currentUser.role;

  // Hiển thị nút quay về trang Điều phối viên nếu Điều phối viên đang mở trang vai trò khác
  const backCoordLink = document.getElementById('back-to-coordinator-link');
  if (backCoordLink) {
    const isCoord = state.currentUser.role === 'coordinator' || state.currentUser.role === 't12';
    backCoordLink.classList.toggle('hidden', !isCoord);
  }

  // Render Sidebar nếu đang ở trang Điều phối viên
  if (CURRENT_PAGE === 'coordinator') {
    const tabsEl = document.getElementById('sidebar-tabs');
    if (tabsEl) {
      tabsEl.innerHTML = COORDINATOR_TABS.map(t => {
        const active = state.activeTab === t;
        return `
          <button onclick="setActiveTab('${t}')" class="w-full text-left px-3 py-2 text-sm font-semibold rounded-xl transition ${
            active ? 'bg-sky-500 text-white shadow-sm' : 'text-sky-900 hover:bg-sky-50'
          }">
            ${TAB_META[t].label}
          </button>
        `;
      }).join('');
    }

    const actionsEl = document.getElementById('sidebar-actions');
    if (actionsEl) {
      actionsEl.innerHTML = `
        <button onclick="openSourceModal()" class="w-full text-left px-3 py-2 text-xs font-semibold rounded-xl border border-sky-200 bg-sky-50/60 hover:bg-sky-100 text-sky-900 transition">
          Quản lý mục gốc (EN)
        </button>
        <button onclick="openPreviewModal()" class="w-full text-left px-3 py-2 text-xs font-semibold rounded-xl border border-sky-200 bg-sky-50/60 hover:bg-sky-100 text-sky-900 transition">
          Xem trước Pre-final
        </button>
        <button onclick="openExportModal()" class="w-full text-left px-3 py-2 text-xs font-semibold rounded-xl border border-sky-200 bg-white hover:bg-sky-50 text-sky-900 transition">
          Xuất / Sao lưu dữ liệu
        </button>
        <button onclick="printFullReport()" class="w-full text-left px-3 py-2 text-xs font-semibold rounded-xl border border-sky-200 bg-white hover:bg-sky-50 text-sky-900 transition">
          In báo cáo PDF
        </button>
        <button onclick="confirmAction('demo')" class="w-full text-left px-3 py-2 text-xs font-semibold rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-800 transition">
          Nạp dữ liệu mẫu
        </button>
      `;
    }
  }

  const main = document.getElementById('app-content');
  if (!main) return;

  if (CURRENT_PAGE === 't1') main.innerHTML = renderForward('t1');
  else if (CURRENT_PAGE === 't2') main.innerHTML = renderForward('t2');
  else if (CURRENT_PAGE === 'bt1') main.innerHTML = renderBack('bt1');
  else if (CURRENT_PAGE === 'bt2') main.innerHTML = renderBack('bt2');
  else if (CURRENT_PAGE === 'expert') main.innerHTML = renderExpert();
  else if (CURRENT_PAGE === 'coordinator') {
    if (state.activeTab === 'overview') main.innerHTML = renderOverview();
    else if (state.activeTab === 'accounts') main.innerHTML = renderAccounts();
    else if (state.activeTab === 'synthesis') main.innerHTML = renderSynthesis();
    else if (state.activeTab === 'forward') main.innerHTML = renderForward(state.forwardSubTab);
    else if (state.activeTab === 'back') main.innerHTML = renderBack(state.backSubTab);
    else if (state.activeTab === 'expert') main.innerHTML = renderExpert();
  }
}

function renderSubmissionBadge(roleKey) {
  const sub = state.submissions[roleKey];
  if (sub && sub.submitted) {
    return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">✓ Đã gửi lúc ${formatSavedTime(sub.submittedAt)}</span>`;
  }
  return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-amber-50 text-amber-800 border border-amber-200">Chưa gửi cho Điều phối viên</span>`;
}

function renderOverview() {
  const p = calcProgress();
  const stages = [
    {
      step: 'Giai đoạn I',
      title: 'Dịch xuôi',
      bars: [
        { label: 'Bản T1', val: p.t1, cnt: p.counts.t1, subKey: 't1' },
        { label: 'Bản T2', val: p.t2, cnt: p.counts.t2, subKey: 't2' }
      ]
    },
    {
      step: 'Giai đoạn II',
      title: 'Tổng hợp T-12',
      bars: [{ label: 'Bản T-12', val: p.t12, cnt: p.counts.t12 }]
    },
    {
      step: 'Giai đoạn III',
      title: 'Dịch ngược',
      bars: [
        { label: 'Bản BT1', val: p.bt1, cnt: p.counts.bt1, subKey: 'bt1' },
        { label: 'Bản BT2', val: p.bt2, cnt: p.counts.bt2, subKey: 'bt2' }
      ]
  const expertMemberAccounts = state.accounts.filter(a => a.role === 'expert');
  const expertMemberRoles = expertMemberAccounts.length > 0
    ? expertMemberAccounts.map((acc, idx) => ({
        key: `member_${acc.id}`,
        title: `Thành viên Hội đồng ${idx + 1}`
      }))
    : [{ key: 'member_1', title: 'Thành viên Hội đồng 1' }];

  const expertRoles = [
    { key: 't1', title: 'Dịch giả xuôi T1' },
    { key: 't2', title: 'Dịch giả xuôi T2' },
    { key: 't12', title: 'Tổng hợp T-12' },
    { key: 'bt1', title: 'Dịch giả ngược BT1' },
    { key: 'bt2', title: 'Dịch giả ngược BT2' },
    ...expertMemberRoles
  ];

  return `
    <div class="space-y-5">
      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        ${stages.map(s => `
          <div class="bg-white rounded-2xl p-4 border border-sky-100 shadow-sm space-y-3">
            <div>
              <span class="text-xs font-bold uppercase tracking-wider text-sky-600">${s.step}</span>
              <h3 class="font-bold text-base text-sky-950 mt-0.5">${s.title}</h3>
            </div>
            <div class="space-y-2.5 pt-1.5 border-t border-sky-50">
              ${s.bars.map(b => `
                <div class="space-y-1">
                  <div class="flex justify-between text-xs font-medium">
                    <span class="text-slate-600">${b.label}</span>
                    <span class="text-sky-900 font-semibold">${b.val}% (${b.cnt}/${p.total})</span>
                  </div>
                  <div class="w-full h-2 bg-sky-100 rounded-full overflow-hidden">
                    <div class="h-full bg-sky-500 rounded-full transition-all duration-300" style="width: ${b.val}%"></div>
                  </div>
                  ${b.subKey ? `
                    <div class="text-[11px] font-medium ${isRoleSubmitted(b.subKey) ? 'text-emerald-700' : 'text-amber-700'}">
                      ${isRoleSubmitted(b.subKey)
                        ? `✓ Đã gửi (${formatSavedTime(state.submissions[b.subKey].submittedAt)})`
                        : '○ Chưa bấm Gửi bản dịch'}
                    </div>
                  ` : ''}
                </div>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>

      <div class="bg-white rounded-2xl border border-sky-100 shadow-sm overflow-hidden">
        <div class="px-5 py-3.5 border-b border-sky-100 bg-sky-50/70">
          <h3 class="font-bold text-base text-sky-950">Hồ sơ Chuyên gia</h3>
        </div>
        <div class="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          ${expertRoles.map(er => {
            const hasDraft = Boolean(state.expertDrafts[er.key] && Object.keys(state.expertDrafts[er.key]).length > 0);
            return `
              <div class="p-4 rounded-xl border border-sky-100 bg-sky-50/30 space-y-2.5">
                <div class="flex items-center justify-between border-b border-sky-100 pb-2">
                  <h4 class="font-semibold text-sm text-sky-950">${er.title}</h4>
                  <button id="save-expert-btn-${er.key}" type="button" ${hasDraft ? '' : 'disabled'} onclick="confirmSaveExpertProfile('${er.key}', '${escapeAttr(er.title)}')" class="px-3 py-1 text-xs font-semibold rounded-lg bg-sky-500 hover:bg-sky-600 disabled:opacity-40 disabled:cursor-not-allowed text-white transition">
                    Lưu hồ sơ
                  </button>
                </div>
                <div class="space-y-2">
                  <div>
                    <label class="block text-xs font-medium text-slate-600 mb-1">Họ và tên</label>
                    <input type="text" value="${escapeHtml(getExpertFieldValue(er.key, 'name'))}" oninput="updateExpert('${er.key}', 'name', this.value)" class="w-full px-3 py-1.5 text-sm rounded-lg border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white" />
                  </div>
                  <div>
                    <label class="block text-xs font-medium text-slate-600 mb-1">Học hàm / Học vị</label>
                    <input type="text" value="${escapeHtml(getExpertFieldValue(er.key, 'degree'))}" oninput="updateExpert('${er.key}', 'degree', this.value)" class="w-full px-3 py-1.5 text-sm rounded-lg border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white" />
                  </div>
                  <div>
                    <label class="block text-xs font-medium text-slate-600 mb-1">Chuyên ngành</label>
                    <input type="text" value="${escapeHtml(getExpertFieldValue(er.key, 'specialty'))}" oninput="updateExpert('${er.key}', 'specialty', this.value)" class="w-full px-3 py-1.5 text-sm rounded-lg border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white" />
                  </div>
                  <div>
                    <label class="block text-xs font-medium text-slate-600 mb-1">Đơn vị công tác</label>
                    <input type="text" value="${escapeHtml(getExpertFieldValue(er.key, 'org'))}" oninput="updateExpert('${er.key}', 'org', this.value)" class="w-full px-3 py-1.5 text-sm rounded-lg border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white" />
                  </div>
                  <div>
                    <label class="block text-xs font-medium text-slate-600 mb-1">Ngày thực hiện</label>
                    <input type="date" value="${escapeHtml(getExpertFieldValue(er.key, 'date'))}" oninput="updateExpert('${er.key}', 'date', this.value)" class="w-full px-3 py-1.5 text-sm rounded-lg border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white" />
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
    <div class="space-y-4">
      <div class="bg-white rounded-2xl p-4 border border-sky-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-lg font-bold text-sky-950">Quản lý Tài khoản (${state.accounts.length})</h2>
        <button onclick="openAccountModal()" class="px-4 py-2 text-sm font-semibold rounded-xl bg-sky-500 hover:bg-sky-600 text-white shadow-sm transition">
          + Cấp tài khoản mới
        </button>
      </div>

      <div class="bg-white rounded-2xl border border-sky-100 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-sky-50 border-b border-sky-100 text-xs uppercase tracking-wider text-sky-800">
                <th class="px-4 py-3 font-semibold">Chuyên gia</th>
                <th class="px-4 py-3 font-semibold">Vai trò</th>
                <th class="px-4 py-3 font-semibold">Email</th>
                <th class="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-sky-50 text-sm">
              ${state.accounts.map(acc => `
                <tr class="hover:bg-sky-50/50 transition">
                  <td class="px-4 py-3">
                    <div class="font-bold text-sky-950">${escapeHtml(acc.name)}</div>
                    <div class="text-xs text-slate-500">${escapeHtml(acc.degree || '')} ${acc.org ? '• ' + escapeHtml(acc.org) : ''}</div>
                  </td>
                  <td class="px-4 py-3">
                    <span class="inline-block px-2.5 py-1 rounded-lg font-semibold text-xs ${
                      acc.role === 'coordinator' ? 'bg-sky-600 text-white' :
                      (acc.role === 'bt1' || acc.role === 'bt2' || acc.role === 't1' || acc.role === 't2') ? 'bg-amber-100 text-amber-900' :
                      'bg-sky-100 text-sky-800'
                    }">
                      ${ROLE_LABELS[acc.role] || acc.role}
                    </span>
                  </td>
                  <td class="px-4 py-3 font-mono text-slate-700 text-xs">${escapeHtml(acc.email)}</td>
                  <td class="px-4 py-3 text-right whitespace-nowrap space-x-1">
                    <button onclick="copyInviteInfo('${escapeAttr(acc.id)}')" class="px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-semibold transition">
                      Sao chép
                    </button>
                    <button onclick="openAccountModal('${escapeAttr(acc.id)}')" class="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition">
                      Sửa
                    </button>
                    ${acc.email !== state.currentUser.email ? `
                      <button onclick="confirmDeleteAccount('${escapeAttr(acc.id)}')" class="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition">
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

function renderForward(activeT = 't1') {
  const showItemMeta = CURRENT_PAGE === 'coordinator';
  const noteField = activeT === 't1' ? 't1Note' : 't2Note';
  const p = calcProgress();
  const filteredIds = getFilteredItemIds(activeT);
  const safeIndex = clampItemIndex(filteredIds.length);
  const currentId = filteredIds[safeIndex];
  const item = currentId ? state.items[currentId] : null;
  const itemNo = item ? getItemOrdinal(item.id) : 0;
  const savedTime = getFieldSavedTime(item, activeT);
  const submitted = isRoleSubmitted(activeT);
  const isAllDone = p.total > 0 && p.counts[activeT] >= p.total;

  return `
    <div class="space-y-4">
      <div class="bg-white rounded-2xl px-5 py-3.5 border border-sky-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 flex-wrap">
          <h2 class="text-lg font-bold text-sky-950">Dịch xuôi (${activeT.toUpperCase()})</h2>
          <span class="px-2.5 py-0.5 text-sm font-bold rounded-full bg-sky-100 text-sky-800 border border-sky-200">
            ${p.counts[activeT]}/${p.total} (${p[activeT]}%)
          </span>
          ${renderSubmissionBadge(activeT)}
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          ${CURRENT_PAGE === 'coordinator' ? `
            <button onclick="switchForwardSubTab('t1')" class="px-3 py-1.5 text-sm font-semibold rounded-xl transition ${activeT === 't1' ? 'bg-sky-500 text-white shadow-sm' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'}">Bản T1</button>
            <button onclick="switchForwardSubTab('t2')" class="px-3 py-1.5 text-sm font-semibold rounded-xl transition ${activeT === 't2' ? 'bg-sky-500 text-white shadow-sm' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'}">Bản T2</button>
          ` : ''}
          <button type="button" onclick="openOriginalPreviewModal()" class="px-3.5 py-2 text-sm font-semibold rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 shadow-sm transition">
            Xem bản gốc (EN)
          </button>
          <button type="button" onclick="confirmSubmitTranslation('${activeT}')" title="${isAllDone ? 'Gửi toàn bộ bản dịch cho Điều phối viên' : 'Cần hoàn thành tất cả các mục trước khi gửi'}" class="px-4 py-2 text-sm font-bold rounded-xl shadow-sm transition ${isAllDone ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-600'}">
            ${submitted ? 'Gửi lại bản dịch' : 'Gửi bản dịch'}
          </button>
        </div>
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
                <span class="px-2.5 py-0.5 text-sm font-bold rounded-md bg-sky-500 text-white">Mục ${itemNo}</span>
                <span class="text-sm font-medium text-sky-700">${item.groupLabel}</span>
              </div>
            ` : `
              <span class="px-2.5 py-0.5 text-sm font-bold rounded-md bg-sky-100 text-sky-900">Mục ${itemNo}</span>
            `}
            <div class="flex items-center gap-2 flex-wrap">
              ${savedTime ? `<span class="text-xs font-medium text-slate-500">Lưu lúc ${savedTime}</span>` : ''}
              ${(item[activeT] || '').trim() ? '<span class="text-sm font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">✓ Đã dịch</span>' : '<span class="text-sm font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">Chưa dịch</span>'}
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            <div class="flex flex-col">
              <label class="block text-sm font-semibold text-sky-950 mb-1.5">Bản gốc Tiếng Anh</label>
              <div class="w-full flex-1 min-h-[5.5rem] px-3.5 py-2.5 text-base leading-relaxed rounded-xl border border-sky-200 bg-sky-50/60 text-sky-950 whitespace-pre-wrap">${escapeHtml(stripLeadingNumber(item.source))}</div>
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
  const p = calcProgress();
  const filteredIds = getFilteredItemIds('t12');
  const safeIndex = clampItemIndex(filteredIds.length);
  const currentId = filteredIds[safeIndex];
  const item = currentId ? state.items[currentId] : null;
  const itemNo = item ? getItemOrdinal(item.id) : 0;
  const savedTime = getFieldSavedTime(item, 't12');

  const t1Submitted = isRoleSubmitted('t1');
  const t2Submitted = isRoleSubmitted('t2');
  const t1Data = item ? getSubmittedItemData('t1', item.id) : null;
  const t2Data = item ? getSubmittedItemData('t2', item.id) : null;

  return `
    <div class="space-y-4">
      <div class="bg-white rounded-2xl px-5 py-3.5 border border-sky-100 shadow-sm flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2.5 flex-wrap">
          <h2 class="text-lg font-bold text-sky-950">Tổng hợp T-12</h2>
          <span class="px-2.5 py-0.5 text-sm font-bold rounded-full bg-sky-100 text-sky-800 border border-sky-200">
            ${p.counts.t12}/${p.total} (${p.t12}%)
          </span>
        </div>
        <div class="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span class="px-2.5 py-1 rounded-lg border ${t1Submitted ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}">
            T1: ${t1Submitted ? `Đã gửi (${state.submissions.t1.completedCount}/${state.submissions.t1.totalCount})` : 'Chưa gửi'}
          </span>
          <span class="px-2.5 py-1 rounded-lg border ${t2Submitted ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}">
            T2: ${t2Submitted ? `Đã gửi (${state.submissions.t2.completedCount}/${state.submissions.t2.totalCount})` : 'Chưa gửi'}
          </span>
        </div>
      </div>

      ${renderFilterBar('t12')}

      ${!item ? `
        <div class="bg-white rounded-2xl p-6 text-center text-base text-slate-500 border border-sky-100">Không có mục nào khớp với bộ lọc hiện tại.</div>
      ` : `
        ${renderItemStepperBar(filteredIds, safeIndex, 't12')}

        <div class="bg-white rounded-2xl p-5 border border-sky-100 shadow-sm space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 pb-2">
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 text-sm font-bold rounded-md bg-sky-500 text-white">Mục ${itemNo}</span>
              <span class="text-sm font-medium text-sky-700">${item.groupLabel}</span>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
              ${savedTime ? `<span class="text-xs font-medium text-slate-500">Lưu lúc ${savedTime}</span>` : ''}
              ${(item.t12 || '').trim() ? '<span class="text-sm font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">✓ Đã tổng hợp</span>' : '<span class="text-sm font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">Chưa tổng hợp</span>'}
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div class="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200">
              <div class="flex items-center justify-between mb-1">
                <span class="text-sm font-bold text-sky-900">Bản T1</span>
                ${t1Submitted && t1Data && t1Data.text ? `<button onclick="copySubmittedToField('${item.id}', 't1', 't12')" class="text-xs font-semibold text-sky-700 hover:underline">Chép sang T-12 →</button>` : ''}
              </div>
              <p class="text-base text-slate-800">
                ${!t1Submitted
                  ? '<em class="text-amber-700">Dịch giả T1 chưa bấm "Gửi bản dịch".</em>'
                  : (t1Data && t1Data.text ? escapeHtml(stripLeadingNumber(t1Data.text)) : '<em class="text-slate-400">Trống</em>')}
              </p>
              ${t1Submitted && t1Data && t1Data.note ? `<p class="text-xs text-slate-500 mt-1.5 pt-1.5 border-t border-sky-100"><strong>Ghi chú T1:</strong> ${escapeHtml(t1Data.note)}</p>` : ''}
            </div>

            <div class="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200">
              <div class="flex items-center justify-between mb-1">
                <span class="text-sm font-bold text-blue-900">Bản T2</span>
                ${t2Submitted && t2Data && t2Data.text ? `<button onclick="copySubmittedToField('${item.id}', 't2', 't12')" class="text-xs font-semibold text-blue-700 hover:underline">Chép sang T-12 →</button>` : ''}
              </div>
              <p class="text-base text-slate-800">
                ${!t2Submitted
                  ? '<em class="text-amber-700">Dịch giả T2 chưa bấm "Gửi bản dịch".</em>'
                  : (t2Data && t2Data.text ? escapeHtml(stripLeadingNumber(t2Data.text)) : '<em class="text-slate-400">Trống</em>')}
              </p>
              ${t2Submitted && t2Data && t2Data.note ? `<p class="text-xs text-slate-500 mt-1.5 pt-1.5 border-t border-blue-100"><strong>Ghi chú T2:</strong> ${escapeHtml(t2Data.note)}</p>` : ''}
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            <div class="flex flex-col">
              <label class="block text-sm font-semibold text-sky-950 mb-1.5">Bản gốc Tiếng Anh</label>
              <div class="w-full flex-1 min-h-[5.5rem] px-3.5 py-2.5 text-base leading-relaxed rounded-xl border border-sky-200 bg-sky-50/60 text-sky-950 whitespace-pre-wrap">${escapeHtml(stripLeadingNumber(item.source))}</div>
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

function renderBack(activeBT = 'bt1') {
  const showItemMeta = CURRENT_PAGE === 'coordinator';
  const noteField = activeBT === 'bt1' ? 'bt1Note' : 'bt2Note';
  const p = calcProgress();
  const filteredIds = getFilteredItemIds(activeBT);
  const safeIndex = clampItemIndex(filteredIds.length);
  const currentId = filteredIds[safeIndex];
  const item = currentId ? state.items[currentId] : null;
  const itemNo = item ? getItemOrdinal(item.id) : 0;
  const savedTime = getFieldSavedTime(item, activeBT);
  const submitted = isRoleSubmitted(activeBT);
  const isAllDone = p.total > 0 && p.counts[activeBT] >= p.total;

  return `
    <div class="space-y-4">
      <div class="bg-white rounded-2xl px-5 py-3.5 border border-sky-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 flex-wrap">
          <h2 class="text-lg font-bold text-sky-950">Dịch ngược (${activeBT.toUpperCase()})</h2>
          <span class="px-2.5 py-0.5 text-sm font-bold rounded-full bg-sky-100 text-sky-800 border border-sky-200">
            ${p.counts[activeBT]}/${p.total} (${p[activeBT]}%)
          </span>
          ${renderSubmissionBadge(activeBT)}
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          ${CURRENT_PAGE === 'coordinator' ? `
            <button onclick="switchBackSubTab('bt1')" class="px-3 py-1.5 text-sm font-semibold rounded-xl transition ${activeBT === 'bt1' ? 'bg-sky-500 text-white shadow-sm' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'}">Bản BT1</button>
            <button onclick="switchBackSubTab('bt2')" class="px-3 py-1.5 text-sm font-semibold rounded-xl transition ${activeBT === 'bt2' ? 'bg-sky-500 text-white shadow-sm' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'}">Bản BT2</button>
          ` : ''}
          <button type="button" onclick="confirmSubmitTranslation('${activeBT}')" title="${isAllDone ? 'Gửi toàn bộ bản dịch cho Điều phối viên' : 'Cần hoàn thành tất cả các mục trước khi gửi'}" class="px-4 py-2 text-sm font-bold rounded-xl shadow-sm transition ${isAllDone ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-600'}">
            ${submitted ? 'Gửi lại bản dịch' : 'Gửi bản dịch'}
          </button>
        </div>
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
                <span class="px-2.5 py-0.5 text-sm font-bold rounded-md bg-sky-500 text-white">Mục ${itemNo}</span>
                <span class="text-sm font-medium text-sky-700">${item.groupLabel}</span>
              </div>
            ` : `
              <span class="px-2.5 py-0.5 text-sm font-bold rounded-md bg-sky-100 text-sky-900">Mục ${itemNo}</span>
            `}
            <div class="flex items-center gap-2 flex-wrap">
              ${savedTime ? `<span class="text-xs font-medium text-slate-500">Lưu lúc ${savedTime}</span>` : ''}
              ${(item[activeBT] || '').trim() ? '<span class="text-sm font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">✓ Đã dịch ngược</span>' : '<span class="text-sm font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">Chưa dịch ngược</span>'}
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            <div class="flex flex-col">
              <label class="block text-sm font-semibold text-sky-950 mb-1.5">Bản Tiếng Việt (T-12)</label>
              <div class="w-full flex-1 min-h-[5.5rem] px-3.5 py-2.5 text-base leading-relaxed rounded-xl border border-sky-200 bg-sky-50/60 text-sky-950 whitespace-pre-wrap">
                ${item.t12 ? escapeHtml(stripLeadingNumber(item.t12)) : '<span class="text-rose-600 italic font-normal">Chưa có nội dung bản tổng hợp T-12.</span>'}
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
  const showItemMeta = CURRENT_PAGE === 'coordinator';
  const p = calcProgress();
  const filteredIds = getFilteredItemIds('preFinal');
  const safeIndex = clampItemIndex(filteredIds.length);
  const currentId = filteredIds[safeIndex];
  const item = currentId ? state.items[currentId] : null;
  const itemNo = item ? getItemOrdinal(item.id) : 0;
  const savedTime = getFieldSavedTime(item, 'preFinal');
  const memberKey = state.currentUser ? (state.currentUser.id || (fbUser && fbUser.uid)) : '';
  const allScores = item && item.expertScores ? Object.entries(item.expertScores) : [];
  const myScoreObj = item && item.expertScores ? item.expertScores[memberKey] : null;
  const avgScore = allScores.length > 0
    ? (allScores.reduce((sum, [, v]) => sum + Number(v.score || 0), 0) / allScores.length).toFixed(2)
    : null;

  const t1Data = item ? getSubmittedItemData('t1', item.id) : null;
  const t2Data = item ? getSubmittedItemData('t2', item.id) : null;
  const bt1Data = item ? getSubmittedItemData('bt1', item.id) : null;
  const bt2Data = item ? getSubmittedItemData('bt2', item.id) : null;

  return `
    <div class="space-y-4">
      <div class="bg-white rounded-2xl px-5 py-3.5 border border-sky-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 flex-wrap">
          <h2 class="text-lg font-bold text-sky-950">Hội đồng Chuyên gia</h2>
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
                <span class="px-2.5 py-0.5 text-sm font-bold rounded-md bg-sky-500 text-white">Mục ${itemNo}</span>
                <span class="text-sm font-medium text-sky-700">${item.groupLabel}</span>
              </div>
            ` : `
              <span class="px-2.5 py-0.5 text-sm font-bold rounded-md bg-sky-100 text-sky-900">Mục ${itemNo}</span>
            `}
            <div class="flex items-center gap-3 flex-wrap">
              ${savedTime ? `<span class="text-xs font-medium text-slate-500">Lưu lúc ${savedTime}</span>` : ''}
              <button onclick="copyToField('${item.id}', 't12', 'preFinal')" class="text-sm font-semibold text-sky-700 hover:underline">Chép T-12 sang Tiền chính thức →</button>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-sm">
            <div class="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
              <div class="font-bold text-blue-800 mb-0.5">T1 (VI)</div>
              <div class="text-slate-800">${!isRoleSubmitted('t1') ? '<em class="text-amber-700">Chưa gửi</em>' : (t1Data && t1Data.text ? escapeHtml(stripLeadingNumber(t1Data.text)) : '<em class="text-slate-400">Trống</em>')}</div>
            </div>
            <div class="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
              <div class="font-bold text-blue-800 mb-0.5">T2 (VI)</div>
              <div class="text-slate-800">${!isRoleSubmitted('t2') ? '<em class="text-amber-700">Chưa gửi</em>' : (t2Data && t2Data.text ? escapeHtml(stripLeadingNumber(t2Data.text)) : '<em class="text-slate-400">Trống</em>')}</div>
            </div>
            <div class="p-3 rounded-xl bg-amber-50/50 border border-amber-200/70">
              <div class="font-bold text-amber-900 mb-0.5">BT1 (EN)</div>
              <div class="text-slate-800">${!isRoleSubmitted('bt1') ? '<em class="text-amber-700">Chưa gửi</em>' : (bt1Data && bt1Data.text ? escapeHtml(stripLeadingNumber(bt1Data.text)) : '<em class="text-slate-400">Trống</em>')}</div>
            </div>
            <div class="p-3 rounded-xl bg-amber-50/50 border border-amber-200/70">
              <div class="font-bold text-amber-900 mb-0.5">BT2 (EN)</div>
              <div class="text-slate-800">${!isRoleSubmitted('bt2') ? '<em class="text-amber-700">Chưa gửi</em>' : (bt2Data && bt2Data.text ? escapeHtml(stripLeadingNumber(bt2Data.text)) : '<em class="text-slate-400">Trống</em>')}</div>
            </div>
            <div class="p-3 rounded-xl bg-sky-100/60 border border-sky-200 md:col-span-2">
              <div class="font-bold text-sky-900 mb-0.5">Tổng hợp T-12 (VI)</div>
              <div class="text-slate-900 font-medium">${item.t12 ? escapeHtml(stripLeadingNumber(item.t12)) : '<em class="text-slate-400">Trống</em>'}</div>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-sm">
            <div class="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
              <div class="font-bold text-blue-800 mb-0.5">T1 (VI)</div>
              <div class="text-slate-800">${!isRoleSubmitted('t1') ? '<em class="text-amber-700">Chưa gửi</em>' : (t1Data && t1Data.text ? escapeHtml(t1Data.text) : '<em class="text-slate-400">Trống</em>')}</div>
            </div>
            <div class="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
              <div class="font-bold text-blue-800 mb-0.5">T2 (VI)</div>
              <div class="text-slate-800">${!isRoleSubmitted('t2') ? '<em class="text-amber-700">Chưa gửi</em>' : (t2Data && t2Data.text ? escapeHtml(t2Data.text) : '<em class="text-slate-400">Trống</em>')}</div>
            </div>
            <div class="p-3 rounded-xl bg-amber-50/50 border border-amber-200/70">
              <div class="font-bold text-amber-900 mb-0.5">BT1 (EN)</div>
              <div class="text-slate-800">${!isRoleSubmitted('bt1') ? '<em class="text-amber-700">Chưa gửi</em>' : (bt1Data && bt1Data.text ? escapeHtml(bt1Data.text) : '<em class="text-slate-400">Trống</em>')}</div>
            </div>
            <div class="p-3 rounded-xl bg-amber-50/50 border border-amber-200/70">
              <div class="font-bold text-amber-900 mb-0.5">BT2 (EN)</div>
              <div class="text-slate-800">${!isRoleSubmitted('bt2') ? '<em class="text-amber-700">Chưa gửi</em>' : (bt2Data && bt2Data.text ? escapeHtml(bt2Data.text) : '<em class="text-slate-400">Trống</em>')}</div>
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
              <div class="w-full flex-1 min-h-[5.5rem] px-3.5 py-2.5 text-base leading-relaxed rounded-xl border border-sky-200 bg-sky-50/60 text-sky-950 whitespace-pre-wrap">${escapeHtml(stripLeadingNumber(item.source))}</div>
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

// ============================================================================
// 7B. THANH ĐIỀU HƯỚNG TỪNG MỤC & BỘ LỌC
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
    <div class="bg-white rounded-2xl p-3.5 border border-sky-100 shadow-sm space-y-3">
      <!-- Tầng 1: Thứ tự các mục -->
      <div class="space-y-2">
        <div class="text-sm font-bold text-sky-950">
          Đang xem mục <span class="text-sky-600">${currentIdx + 1}</span> / ${total}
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
              <button onclick="goToItem(${idx}, '${currentId}')" title="Mục ${idx + 1}" class="px-2.5 py-1 text-xs font-semibold rounded-md border transition ${cls}">
                ${idx + 1}
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Tầng 2: Nút Mục trước (trái) và Mục sau (phải) -->
      <div class="flex items-center justify-between gap-2 pt-2.5 border-t border-sky-100">
        <button onclick="prevItem('${currentId}')" ${currentIdx === 0 ? 'disabled' : ''} class="px-4 py-1.5 text-sm font-semibold rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 disabled:opacity-40 disabled:cursor-not-allowed text-sky-900 transition">
          ← Mục trước
        </button>
        <button onclick="nextItem(${total}, '${currentId}')" ${currentIdx >= total - 1 ? 'disabled' : ''} class="px-4 py-1.5 text-sm font-semibold rounded-lg bg-sky-500 hover:bg-sky-600 disabled:opacity-40 disabled:cursor-not-allowed text-white transition">
          Mục sau →
        </button>
      </div>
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
  const isBackPage = CURRENT_PAGE === 'bt1' || CURRENT_PAGE === 'bt2';

  return getOrderedItemIds().filter(id => {
    const item = state.items[id];
    let matchGroup = true;
    if (state.filterGroup === 'UNFINISHED') matchGroup = !(item[targetField] || '').trim();

    if (!matchGroup) return false;
    if (!q) return true;

    if (isBackPage) {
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

function copySubmittedToField(id, fromRoleKey, toField) {
  const subData = getSubmittedItemData(fromRoleKey, id);
  const val = (subData && subData.text) || '';
  if (!val.trim()) {
    showToast('Nguồn sao chép đang trống!', 'error');
    return;
  }
  openConfirmDialog(
    'Xác nhận sao chép nội dung',
    `Bạn có chắc chắn muốn sao chép "${val}" sang ${toField.toUpperCase()}?`,
    async () => {
      if (!isCloudConnected || !db || !fbUser) {
        showToast('Chưa kết nối Firebase.', 'error');
        return;
      }
      try {
        const nowIso = new Date().toISOString();
        const patch = { [toField]: val, [`${toField}UpdatedAt`]: nowIso };
        await setDoc(getItemDoc(id), patch, { merge: true });
        Object.assign(state.items[id], patch);
        if (state.itemDrafts[id]) delete state.itemDrafts[id][toField];
        renderAll();
        showToast(`Đã sao chép từ ${fromRoleKey.toUpperCase()} sang ${toField.toUpperCase()}.`, 'success');
      } catch (err) {
        console.error(err);
        showToast('Lỗi khi lưu lên Firebase.', 'error');
      }
    }
  );
}

function copyToField(id, fromField, toField) {
  const val = state.items[id][fromField] || '';
  if (!val.trim()) {
    showToast('Nguồn sao chép đang trống!', 'error');
    return;
  }
  openConfirmDialog(
    'Xác nhận sao chép nội dung',
    `Bạn có chắc chắn muốn sao chép "${val}" sang ${toField.toUpperCase()}?`,
    async () => {
      if (!isCloudConnected || !db || !fbUser) {
        showToast('Chưa kết nối Firebase.', 'error');
        return;
      }
      try {
        const nowIso = new Date().toISOString();
        const patch = { [toField]: val, [`${toField}UpdatedAt`]: nowIso };
        await setDoc(getItemDoc(id), patch, { merge: true });
        Object.assign(state.items[id], patch);
        if (state.itemDrafts[id]) delete state.itemDrafts[id][toField];
        renderAll();
        showToast(`Đã sao chép từ ${fromField.toUpperCase()} sang ${toField.toUpperCase()}.`, 'success');
      } catch (err) {
        console.error(err);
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
          await setDoc(getAccountDoc(id), accData, { merge: true });
          const expKey = accData.role === 'expert' ? `member_${id}` : accData.role;
          if (expKey && (accData.role === 'expert' || state.experts[expKey])) {
            await setDoc(getExpertsDoc(), {
              [expKey]: {
                name: accData.name,
                degree: accData.degree,
                specialty: accData.specialty,
                org: accData.org
              }
            }, { merge: true });
          }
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
  const baseUrl = window.location.href.replace(/[^/]*$/, '');
  const text = `Mời tham gia Chuyển ngữ - Back Pain Attitudes Questionnaire\n- Chuyên gia: ${acc.name}\n- Vai trò: ${ROLE_LABELS[acc.role]}\n- Email đăng nhập: ${acc.email}\n- Đường dẫn: ${baseUrl}index.html`;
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
  if (!body) return;
  const orderedIds = getOrderedItemIds();
  body.innerHTML = orderedIds.map((id, idx) => {
    const item = state.items[id];
    return `
      <div class="flex flex-col sm:flex-row sm:items-center gap-2" data-source-row="${escapeHtml(item.id)}">
        <span class="w-20 shrink-0 text-xs font-bold text-sky-900">Mục ${idx + 1}</span>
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
      closeModal('source-modal');
      renderAll();
      showToast('Đã cập nhật danh sách mục gốc.', 'success');
    }
  );
}

function openExportModal() {
  openModal('export-modal');
}

function buildPreFinalHTML() {
  const getTxt = (id) => {
    const it = state.items[id];
    if (!it) return '';
    return escapeHtml((it.preFinal || it.t12 || it.source).trim());
  };

  const sections = [
    { secId: 'SEC_1', items: [{ id: 'ITEM_1', num: 1 }, { id: 'ITEM_2', num: 2 }] },
    { secId: 'SEC_2', items: [{ id: 'ITEM_3', num: 3 }, { id: 'ITEM_4', num: 4 }] },
    { secId: 'SEC_3', items: [{ id: 'ITEM_5', num: 5 }, { id: 'ITEM_6', num: 6 }] },
    { secId: 'SEC_4', items: [{ id: 'ITEM_7', num: 7 }, { id: 'ITEM_8', num: 8 }, { id: 'ITEM_9', num: 9 }, { id: 'ITEM_10', num: 10 }] }
  ];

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
              ${sec.items.map(itObj => `
                <tr class="border-b border-slate-200">
                  <td class="py-2.5 pr-2 font-medium text-slate-800">${itObj.num}. ${stripLeadingNumber(getTxt(itObj.id))}</td>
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
    </div>
  `;
}

// Xem toàn bộ bản gốc tiếng Anh (chỉ dành cho 2 trang dịch xuôi & Điều phối viên, cấm trang dịch ngược)
function buildOriginalSourceHTML() {
  const getSrc = (id) => {
    const it = state.items[id];
    if (!it) return '';
    return escapeHtml((it.source || '').trim());
  };

  const sections = [
    { secId: 'SEC_1', items: [{ id: 'ITEM_1', num: 1 }, { id: 'ITEM_2', num: 2 }] },
    { secId: 'SEC_2', items: [{ id: 'ITEM_3', num: 3 }, { id: 'ITEM_4', num: 4 }] },
    { secId: 'SEC_3', items: [{ id: 'ITEM_5', num: 5 }, { id: 'ITEM_6', num: 6 }] },
    { secId: 'SEC_4', items: [{ id: 'ITEM_7', num: 7 }, { id: 'ITEM_8', num: 8 }, { id: 'ITEM_9', num: 9 }, { id: 'ITEM_10', num: 10 }] }
  ];

  return `
    <div class="bg-white p-6 sm:p-8 rounded-xl border border-sky-200 shadow-sm max-w-3xl mx-auto text-slate-900 space-y-5">
      <div class="border-b-2 border-sky-800 pb-3">
        <h2 class="text-xl font-bold text-sky-950">${getSrc('TITLE')}</h2>
        <p class="text-xs text-slate-600 mt-1">${getSrc('INST_1')} • ${getSrc('INST_2')} • ${getSrc('INST_3')}</p>
      </div>

      ${sections.map(sec => `
        <div class="space-y-2">
          <div class="bg-sky-50 px-3 py-1.5 font-bold text-xs uppercase tracking-wide text-sky-950 rounded">
            ${getSrc(sec.secId)}
          </div>
          <table class="w-full border-collapse text-xs">
            <thead>
              <tr class="border-b border-slate-300 text-slate-600">
                <th class="text-left py-2 pr-2 font-medium w-1/2">${getSrc('SCALE_PROMPT')}</th>
                <th class="text-center py-2 px-1 w-[10%]">${getSrc('SCALE_1')}</th>
                <th class="text-center py-2 px-1 w-[10%]">${getSrc('SCALE_2')}</th>
                <th class="text-center py-2 px-1 w-[10%]">${getSrc('SCALE_3')}</th>
                <th class="text-center py-2 px-1 w-[10%]">${getSrc('SCALE_4')}</th>
                <th class="text-center py-2 px-1 w-[10%]">${getSrc('SCALE_5')}</th>
              </tr>
            </thead>
            <tbody>
              ${sec.items.map(itObj => `
                <tr class="border-b border-slate-200">
                  <td class="py-2.5 pr-2 font-medium text-slate-800">${itObj.num}. ${stripLeadingNumber(getSrc(itObj.id))}</td>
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
    </div>
  `;
}

function openOriginalPreviewModal() {
  if (CURRENT_PAGE === 'bt1' || CURRENT_PAGE === 'bt2') {
    showToast('Trang dịch ngược không được phép xem bản gốc Tiếng Anh.', 'error');
    return;
  }
  const body = document.getElementById('original-preview-modal-body');
  if (body) body.innerHTML = buildOriginalSourceHTML();
  openModal('original-preview-modal');
}

function openPreviewModal() {
  const body = document.getElementById('preview-modal-body');
  if (body) body.innerHTML = buildPreFinalHTML();
  openModal('preview-modal');
}

function exportJSON(scope) {
  const payload = {
    exportedAt: new Date().toISOString(),
    scope,
    experts: state.experts,
    submissions: state.submissions,
    items: state.items
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Beaton_BackPAQ10_FULL_${new Date().toISOString().slice(0, 10)}.json`;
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

          if (data.submissions && isCloudConnected && db && fbUser) {
            await setDoc(getSubmissionsDoc(), data.submissions, { merge: true });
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
    'STT', 'Nhom', 'Ban_Goc_EN', 'T1_VI', 'Ghi_Chu_T1', 'T2_VI', 'Ghi_Chu_T2',
    'Tong_Hop_T12', 'Ghi_Chu_T12', 'BT1_EN', 'Ghi_Chu_BT1', 'BT2_EN', 'Ghi_Chu_BT2',
    'Diem_Hoi_Dong_TB', 'Chi_Tiet_Diem_Hoi_Dong',
    'Tien_Chinh_Thuc_PreFinal', 'Ghi_Chu_Hoi_Dong'
  ];
  const esc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
  const rows = getOrderedItemIds().map((id, idx) => {
    const i = state.items[id];
    const t1Sub = getSubmittedItemData('t1', id);
    const t2Sub = getSubmittedItemData('t2', id);
    const bt1Sub = getSubmittedItemData('bt1', id);
    const bt2Sub = getSubmittedItemData('bt2', id);
    const scores = Object.values(i.expertScores || {});
    const avg = scores.length ? (scores.reduce((s, x) => s + Number(x.score || 0), 0) / scores.length).toFixed(2) : '';
    const detail = scores.map(x => `${x.name}: ${x.score}`).join('; ');
    return [
      idx + 1, i.groupLabel, stripLeadingNumber(i.source),
      t1Sub ? stripLeadingNumber(t1Sub.text) : '', t1Sub ? t1Sub.note : '',
      t2Sub ? stripLeadingNumber(t2Sub.text) : '', t2Sub ? t2Sub.note : '',
      stripLeadingNumber(i.t12), i.t12Note,
      bt1Sub ? stripLeadingNumber(bt1Sub.text) : '', bt1Sub ? bt1Sub.note : '',
      bt2Sub ? stripLeadingNumber(bt2Sub.text) : '', bt2Sub ? bt2Sub.note : '',
      avg, detail,
      stripLeadingNumber(i.preFinal), i.expertNote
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
  if (!printEl) return;
  const expertRoleNames = {
    t1: 'Dịch giả xuôi T1',
    t2: 'Dịch giả xuôi T2',
    t12: 'Tổng hợp T-12',
    bt1: 'Dịch giả ngược BT1',
    bt2: 'Dịch giả ngược BT2'
  };
  let memberIdx = 0;
  const expRows = Object.entries(state.experts)
    .filter(([k]) => k !== 'chair')
    .map(([k, v]) => {
      const label = expertRoleNames[k] || `Thành viên Hội đồng ${++memberIdx}`;
      return `
        <tr>
          <td class="font-bold">${escapeHtml(label)}</td>
          <td>${escapeHtml(v.name || '—')}</td>
          <td>${escapeHtml(v.degree || '—')}</td>
          <td>${escapeHtml(v.specialty || '—')}</td>
          <td>${escapeHtml(v.org || '—')}</td>
          <td>${escapeHtml(v.date || '—')}</td>
        </tr>
      `;
    }).join('');

  const itemRows = getOrderedItemIds().map((id, idx) => {
    const i = state.items[id];
    const t1Sub = getSubmittedItemData('t1', id);
    const t2Sub = getSubmittedItemData('t2', id);
    const bt1Sub = getSubmittedItemData('bt1', id);
    const bt2Sub = getSubmittedItemData('bt2', id);
    return `
      <tr>
        <td class="font-bold">${idx + 1}</td>
        <td>${escapeHtml(stripLeadingNumber(i.source))}</td>
        <td>${escapeHtml(t1Sub ? stripLeadingNumber(t1Sub.text) : '')}</td>
        <td>${escapeHtml(t2Sub ? stripLeadingNumber(t2Sub.text) : '')}</td>
        <td class="font-semibold">${escapeHtml(stripLeadingNumber(i.t12))}</td>
        <td>${escapeHtml(bt1Sub ? stripLeadingNumber(bt1Sub.text) : '')}</td>
        <td>${escapeHtml(bt2Sub ? stripLeadingNumber(bt2Sub.text) : '')}</td>
        <td class="font-bold">${escapeHtml(stripLeadingNumber(i.preFinal))}</td>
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
            <tr><th>STT</th><th>Bản gốc (EN)</th><th>T1 (VI)</th><th>T2 (VI)</th><th>T-12 (VI)</th><th>BT1 (EN)</th><th>BT2 (EN)</th><th>Tiền chính thức (VI)</th></tr>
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
  const printEl = document.getElementById('print-area');
  if (!printEl) return;
  printEl.innerHTML = buildPreFinalHTML();
  window.print();
}

function printOriginalOnly() {
  if (CURRENT_PAGE === 'bt1' || CURRENT_PAGE === 'bt2') return;
  const printEl = document.getElementById('print-area');
  if (!printEl) return;
  printEl.innerHTML = buildOriginalSourceHTML();
  window.print();
}

function confirmAction(type) {
  if (type === 'demo') {
    openConfirmDialog(
      'Xác nhận nạp dữ liệu mẫu',
      'Hệ thống sẽ nạp dữ liệu minh họa lên Firebase cho một số mục để kiểm thử quy trình. Bạn có chắc chắn?',
      loadDemoData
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

  const nowIso = new Date().toISOString();
  for (const id of Object.keys(demoSamples)) {
    if (state.items[id]) {
      Object.assign(state.items[id], demoSamples[id]);
      if (isCloudConnected && db && fbUser) {
        await setDoc(getItemDoc(id), demoSamples[id], { merge: true });
      }
    }
  }

  // Tạo trạng thái đã gửi bản dịch mẫu cho T1, T2, BT1, BT2
  const demoSubs = createEmptySubmissions();
  ['t1', 't2', 'bt1', 'bt2'].forEach(rk => {
    const snap = {};
    getOrderedItemIds().forEach(id => {
      snap[id] = { text: state.items[id][rk] || '', note: state.items[id][`${rk}Note`] || '' };
    });
    demoSubs[rk] = {
      submitted: true,
      submittedAt: nowIso,
      submittedBy: 'Dữ liệu mẫu',
      completedCount: Object.keys(demoSamples).length,
      totalCount: getOrderedItemIds().length,
      snapshot: snap
    };
  });
  state.submissions = demoSubs;
  if (isCloudConnected && db && fbUser) {
    await setDoc(getSubmissionsDoc(), demoSubs, { merge: true });
  }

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
  confirmSubmitTranslation,
  setExpertScore,
  updateExpert,
  confirmSaveExpertProfile,
  copySubmittedToField,
  copyToField,
  openModal,
  closeModal,
  openSourceModal,
  saveSourceItems,
  openExportModal,
  openPreviewModal,
  openOriginalPreviewModal,
  openAccountModal,
  saveAccountForm,
  confirmDeleteAccount,
  copyInviteInfo,
  exportJSON,
  handleImportJSON,
  exportCSV,
  printFullReport,
  printPreFinalOnly,
  printOriginalOnly,
  confirmAction
});

// Khởi chạy ứng dụng khi DOM sẵn sàng
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initFirebase);
} else {
  initFirebase();
}
