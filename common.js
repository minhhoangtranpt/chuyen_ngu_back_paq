// ============================================================================
// Lõi dùng chung: Cấu hình Firebase, Xác thực, Đồng bộ Firestore & Tiện ích UI
// (common.js — được nạp bởi các tệp JS riêng của từng trang)
// ============================================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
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
  getDocs,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

export {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  setDoc,
  deleteDoc,
  serverTimestamp
};

// ============================================================================
// 1. CẤU HÌNH FIREBASE (DỰ ÁN: chuyen-ngu-back-paq)
// ============================================================================
export const MANUAL_FIREBASE_CONFIG = {
  apiKey: "AIzaSyDTcb9gUB0bNRe9EKXhk0pTdc_gLlJe4l8",
  authDomain: "chuyen-ngu-back-paq.firebaseapp.com",
  projectId: "chuyen-ngu-back-paq",
  storageBucket: "chuyen-ngu-back-paq.firebasestorage.app",
  messagingSenderId: "265825247311",
  appId: "1:265825247311:web:a4c1c38e2bec1ba82e0a3a",
  measurementId: "G-FYMM0VVRYS"
};

// Dán đường dẫn Web App từ Google Apps Script (auto_mail_gas.gs) để tự động gửi mail minh chứng
export const AUTO_MAIL_WEBHOOK_URL = "";

export const appId = typeof __app_id !== 'undefined' ? __app_id : 'chuyen-ngu-back-paq';
export const firebaseConfig =
  typeof __firebase_config !== 'undefined'
    ? JSON.parse(__firebase_config)
    : MANUAL_FIREBASE_CONFIG;

export const ROLE_PAGES = {
  coordinator: './coordinator.html',
  t12: './coordinator.html',
  t1: './t1.html',
  t2: './t2.html',
  bt1: './bt1.html',
  bt2: './bt2.html',
  expert: './expert.html'
};

export const ROLE_LABELS = {
  coordinator: 'Điều phối viên',
  t1: 'Dịch giả xuôi T1',
  t2: 'Dịch giả xuôi T2',
  t12: 'Tổng hợp T-12',
  bt1: 'Dịch giả ngược BT1',
  bt2: 'Dịch giả ngược BT2',
  expert: 'Thành viên Hội đồng chuyên gia'
};

export const DEFAULT_SOURCE_ITEMS = [
  { id: 'TITLE', group: 'A', groupLabel: 'Tiêu đề & Hướng dẫn', source: 'Back Pain Attitudes Questionnaire - 10 item' },
  { id: 'INST_1', group: 'A', groupLabel: 'Tiêu đề & Hướng dẫn', source: 'Please answer all questions' },
  { id: 'INST_2', group: 'A', groupLabel: 'Tiêu đề & Hướng dẫn', source: 'Mark your answers like this ☑' },
  { id: 'INST_3', group: 'A', groupLabel: 'Tiêu đề & Hướng dẫn', source: 'If you make a mistake, do this ☒ then tick the correct response ☑' },
  { id: 'SCALE_PROMPT', group: 'A', groupLabel: 'Tiêu đề & Hướng dẫn', source: 'Please rate each statement as:' },
  { id: 'SCALE_1', group: 'B', groupLabel: 'Thang đo 5 mức độ', source: 'False' },
  { id: 'SCALE_2', group: 'B', groupLabel: 'Thang đo 5 mức độ', source: 'Possibly False' },
  { id: 'SCALE_3', group: 'B', groupLabel: 'Thang đo 5 mức độ', source: 'Unsure' },
  { id: 'SCALE_4', group: 'B', groupLabel: 'Thang đo 5 mức độ', source: 'Possibly True' },
  { id: 'SCALE_5', group: 'B', groupLabel: 'Thang đo 5 mức độ', source: 'True' },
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

export const EXPERT_SCORE_RUBRIC = [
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
// 2. KHỞI TẠO FIREBASE & TRẠNG THÁI DÙNG CHUNG
// ============================================================================
let app = null;
let auth = null;
let db = null;
let fbUser = null;
let isCloudConnected = false;
let activeUnsubscribers = [];
let currentPageKey = 'login';
let currentRenderCallback = () => {};
let currentSubmittedModalRole = 't1';
let currentSubmittedModalAllowSwitch = false;

export function getAuthInstance() { return auth; }
export function getDb() { return db; }
export function getFbUser() { return fbUser; }
export function isCloudReady() { return isCloudConnected && Boolean(db) && Boolean(fbUser); }

export function getAccountsCol() {
  return collection(db, 'artifacts', appId, 'public', 'data', 'beaton_accounts');
}
export function getAccountDoc(id) {
  return doc(db, 'artifacts', appId, 'public', 'data', 'beaton_accounts', id);
}
export function getItemsCol() {
  return collection(db, 'artifacts', appId, 'public', 'data', 'beaton_items');
}
export function getItemDoc(itemId) {
  return doc(db, 'artifacts', appId, 'public', 'data', 'beaton_items', itemId);
}
export function getExpertsDoc() {
  return doc(db, 'artifacts', appId, 'public', 'data', 'beaton_meta', 'experts');
}
export function getSubmissionsDoc() {
  return doc(db, 'artifacts', appId, 'public', 'data', 'beaton_meta', 'submissions');
}
export function getSubmissionHistoryCol() {
  return collection(db, 'artifacts', appId, 'public', 'data', 'beaton_submission_history');
}
export function getSubmissionHistoryDoc(versionId) {
  return doc(db, 'artifacts', appId, 'public', 'data', 'beaton_submission_history', versionId);
}

export function createEmptyItemsMap() {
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

export function createEmptySubmissions() {
  return {
    t1: { submitted: false, submittedAt: '', submittedBy: '', completedCount: 0, totalCount: DEFAULT_SOURCE_ITEMS.length, snapshot: {} },
    t2: { submitted: false, submittedAt: '', submittedBy: '', completedCount: 0, totalCount: DEFAULT_SOURCE_ITEMS.length, snapshot: {} },
    bt1: { submitted: false, submittedAt: '', submittedBy: '', completedCount: 0, totalCount: DEFAULT_SOURCE_ITEMS.length, snapshot: {} },
    bt2: { submitted: false, submittedAt: '', submittedBy: '', completedCount: 0, totalCount: DEFAULT_SOURCE_ITEMS.length, snapshot: {} }
  };
}

export const state = {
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
  submissionHistory: { t1: [], t2: [], bt1: [], bt2: [] },
  items: createEmptyItemsMap(),
  itemDrafts: {},
  expertDrafts: {}
};

export function triggerRender() {
  if (typeof currentRenderCallback === 'function') {
    currentRenderCallback();
  }
}

export function sortAccountsList(list) {
  const order = ['coordinator', 't1', 't2', 't12', 'bt1', 'bt2', 'expert'];
  return [...list].sort((a, b) => {
    const ia = order.indexOf(a.role);
    const ib = order.indexOf(b.role);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
}

// ============================================================================
// 3. XÁC THỰC, PHÂN LUỒNG TRANG & LẮNG NGHE FIRESTORE THỜI GIAN THỰC
// ============================================================================
export function hideLoadingScreen() {
  const loader = document.getElementById('loading-screen');
  if (loader) loader.classList.add('hidden');
}

export function showLoginScreen() {
  hideLoadingScreen();
  const loginEl = document.getElementById('login-screen');
  if (loginEl) loginEl.classList.remove('hidden');
}

export function showWorkspace() {
  hideLoadingScreen();
  const workEl = document.getElementById('workspace-wrapper');
  if (workEl) workEl.classList.remove('hidden');
  updateHeaderUserBar();
  triggerRender();
}

export function updateHeaderUserBar() {
  if (!state.currentUser) return;
  const nameEl = document.getElementById('user-display-name');
  if (nameEl) {
    const displayName = (state.currentUser.name || '').trim();
    const loginEmail = ((fbUser && fbUser.email) || state.currentUser.email || '').trim();
    if (displayName && loginEmail && displayName.toLowerCase() !== loginEmail.toLowerCase()) {
      nameEl.innerHTML = `
        <div class="text-xs font-bold text-sky-950 leading-tight">${escapeHtml(displayName)}</div>
        <div class="text-[11px] font-mono text-sky-700 leading-tight">${escapeHtml(loginEmail)}</div>
      `;
    } else {
      nameEl.textContent = loginEmail || displayName || '—';
    }
  }

  const backCoordLink = document.getElementById('back-to-coordinator-link');
  if (backCoordLink) {
    const isCoord = state.currentUser.role === 'coordinator' || state.currentUser.role === 't12';
    backCoordLink.classList.toggle('hidden', !isCoord);
  }
}

export function stopRealtimeListeners() {
  activeUnsubscribers.forEach(fn => {
    try { fn(); } catch (_) {}
  });
  activeUnsubscribers = [];
}

function showLoadErrorOnSubpage(message) {
  const loader = document.getElementById('loading-screen');
  if (!loader) return;
  loader.classList.remove('hidden');
  loader.innerHTML = `
    <div class="max-w-md w-full bg-white rounded-2xl border border-rose-200 shadow-lg p-6 text-center space-y-3">
      <h2 class="text-base font-bold text-rose-700">Không thể tải trang</h2>
      <p class="text-sm text-slate-600">${escapeHtml(message)}</p>
      <div class="flex items-center justify-center gap-2 pt-2">
        <button type="button" onclick="window.location.reload()" class="px-4 py-2 text-xs font-semibold rounded-xl bg-sky-500 hover:bg-sky-600 text-white transition">Tải lại</button>
        <button type="button" onclick="handleLogout()" class="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 transition">Quay lại đăng nhập</button>
      </div>
    </div>
  `;
}

export function initPageAuth(pageKey, renderCallback) {
  currentPageKey = pageKey || 'login';
  currentRenderCallback = typeof renderCallback === 'function' ? renderCallback : () => {};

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
        if (currentPageKey === 'login') showLoginScreen();
        else showLoadErrorOnSubpage('Kết nối Firebase bị quá thời gian. Vui lòng kiểm tra mạng và thử lại.');
      }
    }, 5000);

    onAuthStateChanged(auth, async (user) => {
      resolvedFirstAuth = true;
      clearTimeout(fallbackTimer);

      // Chặn đăng nhập ẩn danh
      if (user && user.isAnonymous) {
        try { await signOut(auth); } catch (_) {}
        fbUser = null;
        state.currentUser = null;
        stopRealtimeListeners();
        if (currentPageKey === 'login') showLoginScreen();
        else window.location.href = './index.html';
        return;
      }

      if (!user) {
        fbUser = null;
        state.currentUser = null;
        stopRealtimeListeners();
        if (currentPageKey === 'login') showLoginScreen();
        else window.location.href = './index.html';
        return;
      }

      fbUser = user;
      try {
        await resolveUserProfileAndRoute(user);
      } catch (err) {
        console.error('Lỗi tải hồ sơ người dùng:', err);
        if (currentPageKey === 'login') {
          showLoginScreen();
          const errBox = document.getElementById('login-error');
          if (errBox) {
            errBox.textContent = 'Không thể đọc dữ liệu phân quyền từ Firestore. Vui lòng kiểm tra kết nối hoặc Firestore Rules.';
            errBox.classList.remove('hidden');
          }
        } else {
          showLoadErrorOnSubpage('Không thể đọc dữ liệu phân quyền từ Firestore. Vui lòng kiểm tra Firestore Rules hoặc thử lại.');
        }
      }
    });
  } catch (err) {
    console.error('Lỗi khởi tạo Firebase:', err);
    isCloudConnected = false;
    if (currentPageKey === 'login') showLoginScreen();
    else showLoadErrorOnSubpage('Lỗi khởi tạo Firebase.');
  }
}

async function resolveUserProfileAndRoute(user) {
  const emailLower = (user.email || '').trim().toLowerCase();
  const snap = await Promise.race([
    getDocs(getAccountsCol()),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Hết thời gian kết nối Firestore.')), 8000)
    )
  ]);
  const allAccounts = [];
  snap.forEach(d => allAccounts.push({ id: d.id, ...d.data() }));

  let matched = allAccounts.find(
    a => a.id === user.uid || (a.email && a.email.trim().toLowerCase() === emailLower)
  );

  // Ghi nhận UID Google xác thực vào hồ sơ tài khoản (nếu chưa có)
  if (matched && !matched.authUid) {
    matched = { ...matched, authUid: user.uid };
    try {
      await setDoc(getAccountDoc(matched.id), { authUid: user.uid }, { merge: true });
    } catch (_) {}
  }

  // Tài khoản đầu tiên đăng nhập khi hệ thống chưa có tài khoản nào sẽ là Điều phối viên
  if (!matched && allAccounts.length === 0) {
    matched = {
      id: user.uid,
      authUid: user.uid,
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
    if (currentPageKey === 'login') {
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

  if (currentPageKey === 'login') {
    window.location.href = targetPageUrl;
    return;
  }

  const isCoordinator = userRole === 'coordinator' || userRole === 't12';
  const hasPageAccess = isCoordinator || currentPageKey === userRole;
  if (!hasPageAccess) {
    window.location.href = targetPageUrl;
    return;
  }

  state.accounts = sortAccountsList(allAccounts);
  state.currentUser = matched;
  state.filterGroup = 'ALL';
  state.searchQuery = '';
  state.currentItemIndex = 0;

  startRealtimeListeners();
  showWorkspace();
}

function startRealtimeListeners() {
  stopRealtimeListeners();
  if (!db || !fbUser) return;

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
        updateHeaderUserBar();
        if (currentPageKey === 'coordinator' && (state.activeTab === 'accounts' || state.activeTab === 'overview')) {
          smartRefreshUI();
        }
      }
    },
    (err) => console.error('Accounts snapshot error:', err)
  );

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
        if (state.currentUser && currentPageKey === 'coordinator' && state.activeTab === 'overview') {
          smartRefreshUI();
        }
      }
    },
    (err) => console.error('Experts snapshot error:', err)
  );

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

  // Lắng nghe toàn bộ lịch sử các bản dịch đã gửi (lưu vĩnh viễn, sắp xếp từ mới tới cũ)
  const unsubSubmissionHistory = onSnapshot(
    getSubmissionHistoryCol(),
    (snap) => {
      const grouped = { t1: [], t2: [], bt1: [], bt2: [] };
      snap.forEach(d => {
        const rec = { id: d.id, ...d.data() };
        if (rec.roleKey && grouped[rec.roleKey]) {
          grouped[rec.roleKey].push(rec);
        }
      });
      ['t1', 't2', 'bt1', 'bt2'].forEach(k => {
        grouped[k].sort((a, b) => getTimestampMs(b.serverTimestamp || b.submittedAt) - getTimestampMs(a.serverTimestamp || a.submittedAt));
      });
      state.submissionHistory = grouped;
      if (state.currentUser) smartRefreshUI();
    },
    (err) => console.error('Submission history snapshot error:', err)
  );

  activeUnsubscribers = [unsubAccounts, unsubItems, unsubExperts, unsubSubmissions, unsubSubmissionHistory];
}

function smartRefreshUI() {
  const activeEl = document.activeElement;
  const isTyping = activeEl && (activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'INPUT');
  if (!isTyping) {
    triggerRender();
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

export async function handleLogout() {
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
// 4. TIỆN ÍCH DỮ LIỆU, NHÁP, LƯU & GỬI BẢN DỊCH
// ============================================================================
export function getOrderedItemIds() {
  return Object.values(state.items)
    .filter(i => i.id !== 'ATTRIBUTION')
    .sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999))
    .map(i => i.id);
}

export function getItemOrdinal(itemId) {
  const idx = getOrderedItemIds().indexOf(itemId);
  return idx >= 0 ? idx + 1 : 0;
}

export function stripLeadingNumber(text) {
  return String(text || '').replace(/^\s*\d+\.\s*/, '');
}

export function getRoleSubmissionHistory(roleKey) {
  const list = Array.isArray(state.submissionHistory[roleKey]) ? [...state.submissionHistory[roleKey]] : [];
  const latest = state.submissions[roleKey];
  if (latest && latest.submitted && (latest.serverTimestamp || latest.submittedAt)) {
    const exists = list.some(item => item.id === latest.id || (latest.submittedAt && item.submittedAt === latest.submittedAt));
    if (!exists) {
      list.push({ id: latest.id || `legacy_${roleKey}`, roleKey, ...latest });
    }
  }
  list.sort((a, b) => getTimestampMs(b.serverTimestamp || b.submittedAt) - getTimestampMs(a.serverTimestamp || a.submittedAt));
  return list;
}

export function getSubmittedItemData(roleKey, itemId) {
  const history = getRoleSubmissionHistory(roleKey);
  if (history.length > 0 && history[0].snapshot) {
    return history[0].snapshot[itemId] || { text: '', note: '' };
  }
  const sub = state.submissions[roleKey];
  if (!sub || !sub.submitted || !sub.snapshot) return null;
  return sub.snapshot[itemId] || { text: '', note: '' };
}

export function isRoleSubmitted(roleKey) {
  return getRoleSubmissionHistory(roleKey).length > 0;
}

function getTimestampMs(val) {
  if (!val) return 0;
  try {
    if (typeof val.toDate === 'function') return val.toDate().getTime();
    if (typeof val === 'object' && typeof val.seconds === 'number') return val.seconds * 1000;
    const d = new Date(val);
    return isNaN(d.getTime()) ? 0 : d.getTime();
  } catch (_) {
    return 0;
  }
}

export function formatSavedTime(val) {
  const ms = getTimestampMs(val);
  if (!ms) return '';
  try {
    const d = new Date(ms);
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

export function getFieldSavedTime(item, field) {
  if (!item) return '';
  return formatSavedTime(item[`${field}UpdatedAt`] || '');
}

export function calcProgress() {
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

export function getItemFieldValue(id, field) {
  if (state.itemDrafts[id] && field in state.itemDrafts[id]) {
    return state.itemDrafts[id][field];
  }
  return (state.items[id] && state.items[id][field]) || '';
}

export function hasItemDraft(id) {
  return Boolean(state.itemDrafts[id] && Object.keys(state.itemDrafts[id]).length > 0);
}

export function updateItemField(id, field, value) {
  if (!state.items[id]) return;
  if (!state.itemDrafts[id]) state.itemDrafts[id] = {};
  if ((state.items[id][field] || '') === value) {
    delete state.itemDrafts[id][field];
    if (Object.keys(state.itemDrafts[id]).length === 0) delete state.itemDrafts[id];
  } else {
    state.itemDrafts[id][field] = value;
  }
  const bar = document.getElementById(`save-bar-${id}`);
  if (!bar) return;
  const dirty = hasItemDraft(id);
  const badge = bar.querySelector('[data-dirty-badge]');
  const saveBtn = bar.querySelector('[data-save-btn]');
  if (badge) badge.classList.toggle('hidden', !dirty);
  if (saveBtn) saveBtn.disabled = !dirty;
}

export function confirmSaveItemDraft(id, afterSave = null) {
  if (!hasItemDraft(id)) {
    if (typeof afterSave === 'function') afterSave();
    return;
  }
  if (!isCloudReady()) {
    showToast('Chưa kết nối Firebase.', 'error');
    return;
  }
  const fieldLabels = {
    t1: 'Bản dịch T1', t1Note: 'Ghi chú',
    t2: 'Bản dịch T2', t2Note: 'Ghi chú',
    t12: 'Bản tổng hợp T-12', t12Note: 'Ghi chú',
    bt1: 'Bản dịch ngược BT1', bt1Note: 'Ghi chú',
    bt2: 'Bản dịch ngược BT2', bt2Note: 'Ghi chú',
    preFinal: 'Bản Tiền chính thức', expertNote: 'Ghi chú'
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
      ['t1', 't2', 't12', 'bt1', 'bt2', 'preFinal'].forEach(f => {
        if (f in patch || `${f}Note` in patch) patch[`${f}UpdatedAt`] = nowIso;
      });
      if ('expertNote' in patch) patch.preFinalUpdatedAt = nowIso;

      try {
        await setDoc(getItemDoc(id), patch, { merge: true });
        Object.assign(state.items[id], patch);
        delete state.itemDrafts[id];
        showToast('Đã lưu thay đổi thành công.', 'success');
        if (typeof afterSave === 'function') afterSave();
        else triggerRender();
      } catch (err) {
        console.error('Error saving item draft:', err);
        showToast('Lỗi lưu dữ liệu lên Firebase.', 'error');
      }
    }
  );
}

export function confirmSubmitTranslation(roleKey) {
  if (!isCloudReady()) {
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

  const nowIso = new Date().toISOString();
  const snapshot = {};
  orderedIds.forEach(id => {
    snapshot[id] = {
      text: getItemFieldValue(id, roleKey) || '',
      note: getItemFieldValue(id, noteKey) || ''
    };
  });

  const versionId = `${roleKey}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const pendingRecord = {
    id: versionId,
    roleKey,
    roleLabel: labelMap[roleKey] || roleKey.toUpperCase(),
    submitted: true,
    submittedAt: nowIso,
    submittedBy: (state.currentUser && (state.currentUser.name || state.currentUser.email)) || roleKey.toUpperCase(),
    submittedByEmail: (fbUser && fbUser.email) || (state.currentUser && state.currentUser.email) || '',
    submittedByUid: (fbUser && fbUser.uid) || '',
    completedCount,
    totalCount,
    snapshot
  };

  // Mở hộp thoại Ký tay + Niêm phong SHA-256 + serverTimestamp()
  openSignatureProofModal(pendingRecord);
}

// ============================================================================
// 4B. MINH CHỨNG CHỐNG CHỐI BỎ: KÝ TAY + MÃ SHA-256 + serverTimestamp()
// ============================================================================
let pendingSignatureSubmission = null;
let signatureHasStroke = false;
let isDrawingSignature = false;
let signatureCanvasBound = false;

function buildCanonicalProofString(rec) {
  const snap = rec.snapshot || {};
  const sortedKeys = Object.keys(snap).sort();
  const normalizedItems = sortedKeys.map(k => ({
    id: k,
    text: String((snap[k] && snap[k].text) || ''),
    note: String((snap[k] && snap[k].note) || '')
  }));
  return JSON.stringify({
    v: '1',
    id: String(rec.id || ''),
    roleKey: String(rec.roleKey || ''),
    submittedByUid: String(rec.submittedByUid || ''),
    submittedByEmail: String(rec.submittedByEmail || '').toLowerCase(),
    submittedAt: String(rec.submittedAt || ''),
    signatureDataUrl: String(rec.signatureDataUrl || ''),
    items: normalizedItems
  });
}

async function computeSha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  if (window.crypto && window.crypto.subtle) {
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Dự phòng nếu trình duyệt không ở ngữ cảnh HTTPS
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < bytes.length; i++) {
    h1 = Math.imul(h1 ^ bytes[i], 2654435761);
    h2 = Math.imul(h2 ^ bytes[i], 1597334677);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

// Tạo dữ liệu và tự động gửi email minh chứng cho Điều phối viên + Người dịch qua Google Apps Script
function buildAutoProofEmailPayload(record) {
  const roleNames = {
    t1: 'Dịch xuôi T1',
    t2: 'Dịch xuôi T2',
    bt1: 'Dịch ngược BT1',
    bt2: 'Dịch ngược BT2'
  };
  const roleLabel = roleNames[record.roleKey] || String(record.roleKey || '').toUpperCase();
  const isBack = record.roleKey === 'bt1' || record.roleKey === 'bt2';
  const orderedIds = getOrderedItemIds();
  const coordinatorEmails = state.accounts
    .filter(a => a.role === 'coordinator' && a.email)
    .map(a => a.email.trim().toLowerCase());

  const itemsList = orderedIds.map((id, idx) => {
    const item = state.items[id] || {};
    const snapItem = (record.snapshot && record.snapshot[id]) || { text: '', note: '' };
    return {
      stt: idx + 1,
      reference: isBack ? stripLeadingNumber(item.t12 || '') : stripLeadingNumber(item.source || ''),
      translation: stripLeadingNumber(snapItem.text || ''),
      note: snapItem.note || ''
    };
  });

  return {
    coordinatorEmails: [...new Set(coordinatorEmails)],
    translatorEmail: (record.submittedByEmail || '').trim().toLowerCase(),
    translatorName: record.submittedBy || '',
    translatorUid: record.submittedByUid || '',
    roleKey: record.roleKey || '',
    roleLabel,
    isBack,
    versionId: record.id || '',
    submittedAt: formatSavedTime(record.submittedAt) || record.submittedAt || '',
    completedCount: record.completedCount || orderedIds.length,
    totalCount: record.totalCount || orderedIds.length,
    sha256Hash: record.sha256Hash || '',
    signatureDataUrl: record.signatureDataUrl || '',
    subject: `[Minh chứng Back-PAQ-10] ${roleLabel} - ${record.submittedBy || record.submittedByEmail}`,
    items: itemsList
  };
}

async function sendAutoProofEmail(record) {
  const webhookUrl = (AUTO_MAIL_WEBHOOK_URL || '').trim();
  if (!webhookUrl) {
    return { sent: false, reason: 'not_configured' };
  }
  try {
    const payload = buildAutoProofEmailPayload(record);
    await fetch(webhookUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    return { sent: true };
  } catch (err) {
    console.error('Auto proof email error:', err);
    return { sent: false, reason: 'error' };
  }
}

function ensureSignatureProofModal() {
  let modal = document.getElementById('signature-proof-modal');
  if (modal) return modal;

  modal = document.createElement('div');
  modal.id = 'signature-proof-modal';
  modal.className = 'no-print fixed inset-0 z-50 hidden items-center justify-center bg-sky-950/40 backdrop-blur-sm p-4';
  modal.innerHTML = `
    <div class="bg-white rounded-2xl shadow-xl max-w-xl w-full overflow-hidden border border-sky-200 flex flex-col max-h-[92vh]">
      <div class="bg-sky-100 text-sky-950 border-b border-sky-200 px-5 py-4 flex items-center justify-between shrink-0">
        <h3 class="font-bold text-base">Ký xác nhận & Niêm phong bản dịch</h3>
        <button type="button" onclick="cancelSignatureProofModal()" class="text-sky-700 hover:text-sky-950 p-1 rounded-lg">✕</button>
      </div>
      <div class="p-5 space-y-4 overflow-y-auto flex-1">
        <div class="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200 text-xs space-y-1 text-sky-950">
          <div class="flex flex-wrap justify-between gap-2">
            <span><strong>Chuyên gia:</strong> <span id="sig-signer-name">—</span></span>
            <span><strong>Bản dịch:</strong> <span id="sig-role-label">—</span></span>
          </div>
          <div class="flex flex-wrap justify-between gap-2 text-slate-600">
            <span><strong>Email Google:</strong> <span id="sig-signer-email" class="font-mono">—</span></span>
            <span><strong>Hoàn thành:</strong> <span id="sig-completed-count" class="font-bold text-emerald-700">—</span></span>
          </div>
          <div class="text-[11px] text-slate-500">
            Hệ thống sẽ tự động gắn <strong>dấu thời gian máy chủ Google</strong> và tạo <strong>mã niêm phong SHA-256</strong> để bảo đảm tính nguyên bản của bản dịch.
          </div>
        </div>

        <div class="space-y-1.5">
          <div class="flex items-center justify-between">
            <label class="text-xs font-bold text-sky-950">Chữ ký tay xác nhận của người dịch *</label>
            <button type="button" onclick="clearSignatureCanvas()" class="text-xs font-semibold text-rose-600 hover:underline">Xóa ký lại</button>
          </div>
          <div class="relative rounded-xl border-2 border-dashed border-sky-300 bg-white overflow-hidden">
            <canvas id="signature-pad-canvas" width="560" height="170" style="touch-action: none;" class="w-full h-40 block cursor-crosshair bg-white"></canvas>
            <div id="sig-canvas-hint" class="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400">
              Ký tên bằng chuột hoặc ngón tay vào khung này
            </div>
          </div>
        </div>

        <label class="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50/60 border border-emerald-200 cursor-pointer select-none">
          <input id="sig-commit-checkbox" type="checkbox" onchange="updateSignatureConfirmState()" class="mt-0.5 w-4 h-4 rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500" />
          <span class="text-xs font-medium text-emerald-950 leading-relaxed">
            Tôi cam kết đây là bản dịch độc lập do chính tôi thực hiện và đồng ý niêm phong bản dịch gửi tới Điều phối viên.
          </span>
        </label>

        <div class="flex items-center justify-end gap-2 pt-2 border-t border-sky-100">
          <button type="button" onclick="cancelSignatureProofModal()" class="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 transition">
            Hủy bỏ
          </button>
          <button id="sig-finalize-btn" type="button" disabled onclick="finalizeSignatureSubmission()" class="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white shadow-sm transition">
            Ký xác nhận & Gửi bản dịch
          </button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  bindSignatureCanvasEvents();
  return modal;
}

function bindSignatureCanvasEvents() {
  if (signatureCanvasBound) return;
  const canvas = document.getElementById('signature-pad-canvas');
  if (!canvas) return;
  signatureCanvasBound = true;
  const ctx = canvas.getContext('2d');

  const getPos = (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  };

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    isDrawingSignature = true;
    const pos = getPos(e);
    ctx.strokeStyle = '#0c4a6e';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!isDrawingSignature) return;
    e.preventDefault();
    const pos = getPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    if (!signatureHasStroke) {
      signatureHasStroke = true;
      const hint = document.getElementById('sig-canvas-hint');
      if (hint) hint.classList.add('hidden');
      updateSignatureConfirmState();
    }
  });

  const endDraw = () => {
    if (!isDrawingSignature) return;
    isDrawingSignature = false;
    ctx.closePath();
  };
  canvas.addEventListener('pointerup', endDraw);
  canvas.addEventListener('pointercancel', endDraw);
}

export function clearSignatureCanvas() {
  const canvas = document.getElementById('signature-pad-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  signatureHasStroke = false;
  const hint = document.getElementById('sig-canvas-hint');
  if (hint) hint.classList.remove('hidden');
  updateSignatureConfirmState();
}

export function updateSignatureConfirmState() {
  const cb = document.getElementById('sig-commit-checkbox');
  const btn = document.getElementById('sig-finalize-btn');
  if (!cb || !btn) return;
  btn.disabled = !(signatureHasStroke && cb.checked);
}

function openSignatureProofModal(pendingRecord) {
  pendingSignatureSubmission = pendingRecord;
  ensureSignatureProofModal();

  document.getElementById('sig-signer-name').textContent = pendingRecord.submittedBy || '—';
  document.getElementById('sig-role-label').textContent = pendingRecord.roleLabel || pendingRecord.roleKey.toUpperCase();
  document.getElementById('sig-signer-email').textContent = pendingRecord.submittedByEmail || '—';
  document.getElementById('sig-completed-count').textContent = `${pendingRecord.completedCount}/${pendingRecord.totalCount} mục`;

  const cb = document.getElementById('sig-commit-checkbox');
  if (cb) cb.checked = false;
  clearSignatureCanvas();
  openModal('signature-proof-modal');
}

export function cancelSignatureProofModal() {
  pendingSignatureSubmission = null;
  clearSignatureCanvas();
  closeModal('signature-proof-modal');
}

export async function finalizeSignatureSubmission() {
  if (!pendingSignatureSubmission) return;
  const cb = document.getElementById('sig-commit-checkbox');
  const btn = document.getElementById('sig-finalize-btn');
  const canvas = document.getElementById('signature-pad-canvas');

  if (!signatureHasStroke) {
    showToast('Vui lòng ký tên vào khung chữ ký trước khi gửi.', 'error');
    return;
  }
  if (!cb || !cb.checked) {
    showToast('Vui lòng tích vào ô cam kết trước khi gửi.', 'error');
    return;
  }
  if (!isCloudReady()) {
    showToast('Chưa kết nối Firebase.', 'error');
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Đang niêm phong & lưu...';
  }

  const sub = pendingSignatureSubmission;
  const roleKey = sub.roleKey;
  const noteKey = `${roleKey}Note`;
  const orderedIds = getOrderedItemIds();
  const nowIso = new Date().toISOString();
  const signatureDataUrl = canvas ? canvas.toDataURL('image/png') : '';

  try {
    // Lưu các bản nháp còn dang dở của vai trò này lên Firestore trước khi chốt
    for (const id of orderedIds) {
      const snapItem = sub.snapshot[id] || { text: '', note: '' };
      if (state.itemDrafts[id] && (roleKey in state.itemDrafts[id] || noteKey in state.itemDrafts[id])) {
        const patch = {
          [roleKey]: snapItem.text,
          [noteKey]: snapItem.note,
          [`${roleKey}UpdatedAt`]: nowIso
        };
        await setDoc(getItemDoc(id), patch, { merge: true });
        Object.assign(state.items[id], patch);
        delete state.itemDrafts[id][roleKey];
        delete state.itemDrafts[id][noteKey];
        if (Object.keys(state.itemDrafts[id]).length === 0) {
          delete state.itemDrafts[id];
        }
      }
    }

    const baseRecord = {
      id: sub.id,
      roleKey,
      submitted: true,
      submittedAt: nowIso,
      submittedBy: sub.submittedBy,
      submittedByEmail: sub.submittedByEmail,
      submittedByUid: sub.submittedByUid,
      completedCount: sub.completedCount,
      totalCount: sub.totalCount,
      signatureDataUrl,
      snapshot: sub.snapshot
    };

    const sha256Hash = await computeSha256Hex(buildCanonicalProofString(baseRecord));

    const firestoreRecord = {
      ...baseRecord,
      sha256Hash,
      proofVersion: 'v1',
      serverTimestamp: serverTimestamp()
    };

    await setDoc(getSubmissionHistoryDoc(sub.id), firestoreRecord);
    await setDoc(getSubmissionsDoc(), { [roleKey]: firestoreRecord }, { merge: true });

    const localRecord = { ...baseRecord, sha256Hash, proofVersion: 'v1' };
    state.submissions[roleKey] = localRecord;
    if (!Array.isArray(state.submissionHistory[roleKey])) state.submissionHistory[roleKey] = [];
    state.submissionHistory[roleKey] = [
      localRecord,
      ...state.submissionHistory[roleKey].filter(x => x.id !== sub.id)
    ];

    // Tự động gửi email minh chứng bản dịch cho Điều phối viên và chính Người dịch
    const mailResult = await sendAutoProofEmail(localRecord);

    pendingSignatureSubmission = null;
    closeModal('signature-proof-modal');
    triggerRender();
    if (mailResult.sent) {
      showToast(`Đã ký xác nhận, niêm phong SHA-256 và gửi email minh chứng cho Điều phối viên & ${sub.submittedByEmail}!`, 'success');
    } else if (mailResult.reason === 'not_configured') {
      showToast(`Đã lưu bản dịch & mã SHA-256 lên Firebase (chưa cấu hình AUTO_MAIL_WEBHOOK_URL để gửi mail tự động).`, 'info');
    } else {
      showToast(`Đã lưu bản dịch lên Firebase, nhưng gửi email tự động gặp lỗi kết nối.`, 'error');
    }
  } catch (err) {
    console.error('Signature submission error:', err);
    showToast('Lỗi khi lưu bản dịch lên Firebase.', 'error');
  } finally {
    if (btn) {
      btn.textContent = 'Ký xác nhận & Gửi bản dịch';
      updateSignatureConfirmState();
    }
  }
}

export async function verifySubmissionIntegrity(roleKey, versionId) {
  const history = getRoleSubmissionHistory(roleKey);
  const sub = history.find(x => x.id === versionId);
  if (!sub || !sub.sha256Hash) {
    showToast('Bản gửi cũ này chưa có mã niêm phong SHA-256.', 'info');
    return;
  }
  const recomputed = await computeSha256Hex(buildCanonicalProofString(sub));
  if (recomputed === sub.sha256Hash) {
    showToast('Hợp lệ: Dữ liệu bản dịch & chữ ký còn nguyên vẹn 100%, khớp mã SHA-256!', 'success');
  } else {
    showToast('Cảnh báo: Mã SHA-256 không khớp! Dữ liệu có dấu hiệu đã bị thay đổi.', 'error');
  }
}

// ============================================================================
// 5. THÀNH PHẦN GIAO DIỆN DÙNG CHUNG (STEPPER 2 TẦNG, BỘ LỌC, MODAL)
// ============================================================================
export function renderSubmissionBadge(roleKey) {
  const history = getRoleSubmissionHistory(roleKey);
  if (history.length > 0) {
    const latestTime = formatSavedTime(history[0].serverTimestamp || history[0].submittedAt);
    return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">✓ Đã gửi ${history.length} bản (mới nhất: ${latestTime})</span>`;
  }
  return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-amber-50 text-amber-800 border border-amber-200">Chưa gửi cho Điều phối viên</span>`;
}

export function renderSaveActionBar(itemId) {
  const dirty = hasItemDraft(itemId);
  return `
    <div id="save-bar-${itemId}" class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-sky-100">
      <div class="flex flex-wrap items-center gap-2">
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

export function clampItemIndex(total) {
  if (total <= 0) {
    state.currentItemIndex = 0;
    return 0;
  }
  if (state.currentItemIndex < 0) state.currentItemIndex = 0;
  if (state.currentItemIndex >= total) state.currentItemIndex = total - 1;
  return state.currentItemIndex;
}

export function renderItemStepperBar(filteredIds, currentIdx, targetField) {
  const total = filteredIds.length;
  const totalAll = getOrderedItemIds().length;
  const currentId = filteredIds[currentIdx];
  const currentItemNo = getItemOrdinal(currentId);
  const statusLabel = state.filterGroup === 'UNFINISHED'
    ? `Đang xem <span class="text-sky-600">Mục ${currentItemNo}</span> <span class="text-xs font-medium text-slate-500">(${currentIdx + 1}/${total} mục chưa hoàn thành)</span>`
    : `Đang xem <span class="text-sky-600">Mục ${currentItemNo}</span> / ${totalAll}`;

  return `
    <div class="bg-white rounded-2xl p-3.5 border border-sky-100 shadow-sm space-y-3">
      <!-- Tầng 1: Thứ tự các mục (giữ đúng số thứ tự gốc khi áp bộ lọc) -->
      <div class="space-y-2">
        <div class="text-sm font-bold text-sky-950">
          ${statusLabel}
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${filteredIds.map((id, idx) => {
            const itemNo = getItemOrdinal(id);
            const isCurrent = idx === currentIdx;
            const isDone = (state.items[id]?.[targetField] || '').trim().length > 0;
            const cls = isCurrent
              ? 'bg-sky-500 text-white border-sky-600 ring-2 ring-sky-200'
              : (isDone
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                : 'bg-sky-50/40 text-slate-600 border-sky-100 hover:bg-sky-100');
            return `
              <button onclick="goToItem(${idx}, '${currentId}')" title="Mục ${itemNo}" class="px-2.5 py-1 text-xs font-semibold rounded-md border transition ${cls}">
                ${itemNo}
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

export function renderFilterBar(targetField, { showSearch = true } = {}) {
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
      ${showSearch ? `
        <div class="relative w-full sm:w-64">
          <input type="text" aria-label="Tìm kiếm" value="${escapeHtml(state.searchQuery)}" oninput="setSearchQuery(this.value)" class="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-sky-200 bg-white focus:ring-2 focus:ring-sky-400 outline-none" />
          <svg class="w-4 h-4 text-sky-400 absolute left-2.5 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
        </div>
      ` : ''}
    </div>
  `;
}

export function getFilteredItemIds(targetField, isBackBlinded = false) {
  const q = (state.searchQuery || '').trim().toLowerCase();
  return getOrderedItemIds().filter(id => {
    const item = state.items[id];
    if (state.filterGroup === 'UNFINISHED' && (item[targetField] || '').trim()) return false;
    if (!q) return true;

    if (isBackBlinded) {
      return (item.t12 || '').toLowerCase().includes(q) ||
             (item[targetField] || '').toLowerCase().includes(q);
    }
    return (item.source || '').toLowerCase().includes(q) ||
           (item[targetField] || '').toLowerCase().includes(q);
  });
}

function navigateWithDraftCheck(currentId, actionFn) {
  if (currentId && hasItemDraft(currentId)) {
    confirmSaveItemDraft(currentId, actionFn);
  } else {
    actionFn();
  }
}

export function prevItem(currentId = '') {
  if (state.currentItemIndex > 0) {
    navigateWithDraftCheck(currentId, () => {
      state.currentItemIndex -= 1;
      triggerRender();
    });
  }
}

export function nextItem(total, currentId = '') {
  if (state.currentItemIndex < total - 1) {
    navigateWithDraftCheck(currentId, () => {
      state.currentItemIndex += 1;
      triggerRender();
    });
  }
}

export function goToItem(idx, currentId = '') {
  navigateWithDraftCheck(currentId, () => {
    state.currentItemIndex = idx;
    triggerRender();
  });
}

export function setFilter(f) {
  state.filterGroup = f;
  state.currentItemIndex = 0;
  triggerRender();
}

export function setSearchQuery(q) {
  state.searchQuery = q;
  state.currentItemIndex = 0;
  triggerRender();
}

export function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('hidden');
  el.classList.add('flex');
}

export function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('hidden');
  el.classList.remove('flex');
}

export function openConfirmDialog(title, message, onConfirm) {
  const titleEl = document.getElementById('confirm-title');
  const msgEl = document.getElementById('confirm-message');
  const okBtn = document.getElementById('confirm-ok-btn');
  if (!titleEl || !msgEl || !okBtn) return;
  titleEl.textContent = title;
  msgEl.textContent = message;
  okBtn.onclick = async () => {
    closeModal('confirm-modal');
    if (typeof onConfirm === 'function') await onConfirm();
  };
  openModal('confirm-modal');
}

export function buildPreFinalHTML() {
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
          <div class="bg-sky-50 px-3 py-1.5 font-bold text-xs uppercase tracking-wide text-sky-950 rounded">${getTxt(sec.secId)}</div>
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

export function buildOriginalSourceHTML() {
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
          <div class="bg-sky-50 px-3 py-1.5 font-bold text-xs uppercase tracking-wide text-sky-950 rounded">${getSrc(sec.secId)}</div>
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

export function openPreviewModal() {
  const body = document.getElementById('preview-modal-body');
  if (body) body.innerHTML = buildPreFinalHTML();
  openModal('preview-modal');
}

export function openOriginalPreviewModal() {
  if (currentPageKey === 'bt1' || currentPageKey === 'bt2') {
    showToast('Trang dịch ngược không được phép xem bản gốc Tiếng Anh.', 'error');
    return;
  }
  const body = document.getElementById('original-preview-modal-body');
  if (body) body.innerHTML = buildOriginalSourceHTML();
  openModal('original-preview-modal');
}

// Xây dựng danh sách toàn bộ các bản dịch đã gửi (sắp xếp từ mới tới cũ, không thay thế hay xóa)
export function buildSubmittedTranslationHTML(roleKey) {
  const roleNames = {
    t1: 'Dịch xuôi T1',
    t2: 'Dịch xuôi T2',
    bt1: 'Dịch ngược BT1',
    bt2: 'Dịch ngược BT2'
  };
  const history = getRoleSubmissionHistory(roleKey);
  if (history.length === 0) {
    return `
      <div class="bg-white p-8 rounded-xl border border-sky-200 text-center space-y-2 max-w-2xl mx-auto">
        <div class="text-base font-bold text-sky-950">${roleNames[roleKey] || roleKey.toUpperCase()}</div>
        <p class="text-sm text-amber-700">Chưa có bản dịch nào được gửi cho Điều phối viên.</p>
      </div>
    `;
  }

  const isBack = roleKey === 'bt1' || roleKey === 'bt2';
  const orderedIds = getOrderedItemIds();
  const totalVersions = history.length;

  return `
    <div class="space-y-4">
      <div class="text-xs font-semibold text-sky-800">
        Tổng cộng ${totalVersions} lần gửi (sắp xếp từ mới tới cũ)
      </div>
      ${history.map((sub, vIdx) => {
        const versionNum = totalVersions - vIdx;
        const isLatest = vIdx === 0;
        const displayTime = formatSavedTime(sub.serverTimestamp || sub.submittedAt) || '—';
        const rowsHtml = orderedIds.map((id, idx) => {
          const item = state.items[id];
          const snapItem = (sub.snapshot && sub.snapshot[id]) || { text: '', note: '' };
          const referenceText = isBack
            ? (item && item.t12 ? escapeHtml(stripLeadingNumber(item.t12)) : '<em class="text-slate-400">Trống</em>')
            : (item && item.source ? escapeHtml(stripLeadingNumber(item.source)) : '<em class="text-slate-400">Trống</em>');
          const translatedText = snapItem.text
            ? escapeHtml(stripLeadingNumber(snapItem.text))
            : '<em class="text-slate-400">Trống</em>';
          const noteText = snapItem.note
            ? escapeHtml(snapItem.note)
            : '<span class="text-slate-400">—</span>';

          return `
            <tr class="border-b border-sky-100 hover:bg-sky-50/40">
              <td class="py-2.5 px-3 font-bold text-sky-900 align-top w-14 text-center">${idx + 1}</td>
              <td class="py-2.5 px-3 text-slate-700 align-top w-[35%] whitespace-pre-wrap">${referenceText}</td>
              <td class="py-2.5 px-3 text-sky-950 font-medium align-top w-[38%] whitespace-pre-wrap">${translatedText}</td>
              <td class="py-2.5 px-3 text-slate-600 text-xs align-top whitespace-pre-wrap">${noteText}</td>
            </tr>
          `;
        }).join('');

        return `
          <details ${isLatest ? 'open' : ''} class="bg-white rounded-xl border ${isLatest ? 'border-sky-300' : 'border-sky-200'} shadow-sm overflow-hidden">
            <summary class="cursor-pointer list-none px-5 py-3.5 bg-sky-50/70 hover:bg-sky-100/70 flex flex-wrap items-center justify-between gap-2 transition">
              <div class="flex flex-wrap items-center gap-2">
                <span class="px-2.5 py-0.5 rounded-lg text-xs font-bold ${isLatest ? 'bg-sky-500 text-white' : 'bg-sky-100 text-sky-900'}">
                  Lần gửi #${versionNum}${isLatest ? ' • Mới nhất' : ''}
                </span>
                <span class="text-sm font-bold text-sky-950">${roleNames[roleKey] || roleKey.toUpperCase()}</span>
                <span class="text-xs text-slate-600">
                  • Người gửi: <strong class="text-sky-900">${escapeHtml(sub.submittedBy || '—')}</strong>
                  • Lúc: <strong class="text-sky-900">${displayTime}</strong>
                </span>
              </div>
              <div class="flex items-center gap-2 flex-wrap">
                ${sub.sha256Hash ? `
                  <button type="button" onclick="event.preventDefault(); event.stopPropagation(); verifySubmissionIntegrity('${roleKey}', '${escapeAttr(sub.id)}')" class="px-2.5 py-1 rounded-lg text-xs font-semibold border border-sky-200 bg-white hover:bg-sky-50 text-sky-800 transition">
                    Kiểm tra toàn vẹn
                  </button>
                ` : ''}
                <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  ${sub.completedCount ?? orderedIds.length}/${sub.totalCount ?? orderedIds.length} mục
                </span>
              </div>
            </summary>

            ${(sub.signatureDataUrl || sub.sha256Hash) ? `
              <div class="px-5 py-3 bg-emerald-50/40 border-t border-sky-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div class="space-y-1 min-w-0">
                  <div class="font-bold text-emerald-900">Minh chứng xác thực & Niêm phong</div>
                  <div class="text-slate-600">
                    Google Email: <span class="font-mono text-sky-950">${escapeHtml(sub.submittedByEmail || '—')}</span>
                    ${sub.submittedByUid ? ` • UID: <span class="font-mono text-slate-500">${escapeHtml(sub.submittedByUid)}</span>` : ''}
                  </div>
                  <div class="text-slate-600">
                    Giờ máy chủ Google: <strong class="text-sky-950">${displayTime}</strong>
                  </div>
                  ${sub.sha256Hash ? `
                    <div class="text-slate-600 break-all">
                      Mã SHA-256: <code class="font-mono text-[11px] bg-white px-1.5 py-0.5 rounded border border-emerald-200 text-emerald-900">${escapeHtml(sub.sha256Hash)}</code>
                    </div>
                  ` : ''}
                </div>
                ${sub.signatureDataUrl ? `
                  <div class="shrink-0 bg-white border border-sky-200 rounded-xl p-2 text-center">
                    <img src="${escapeAttr(sub.signatureDataUrl)}" alt="Chữ ký tay người dịch" class="h-14 w-auto mx-auto object-contain" />
                    <div class="text-[10px] text-slate-500 mt-0.5">Chữ ký tay người dịch</div>
                  </div>
                ` : ''}
              </div>
            ` : ''}

            <div class="p-4 sm:p-5 overflow-x-auto border-t border-sky-100">
              <table class="w-full border-collapse text-sm">
                <thead>
                  <tr class="bg-sky-50 border-b border-sky-200 text-xs uppercase tracking-wider text-sky-900">
                    <th class="py-2.5 px-3 text-center w-14">STT</th>
                    <th class="py-2.5 px-3 text-left">${isBack ? 'Bản Tiếng Việt T-12' : 'Bản gốc Tiếng Anh'}</th>
                    <th class="py-2.5 px-3 text-left">${isBack ? `Bản dịch ngược ${roleKey.toUpperCase()}` : `Bản dịch ${roleKey.toUpperCase()}`}</th>
                    <th class="py-2.5 px-3 text-left">Ghi chú</th>
                  </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
          </details>
        `;
      }).join('')}
    </div>
  `;
}

function renderSubmittedModalContent() {
  const titleEl = document.getElementById('submitted-preview-modal-title');
  const bodyEl = document.getElementById('submitted-preview-modal-body');
  if (!bodyEl) return;

  if (titleEl) {
    titleEl.textContent = currentSubmittedModalAllowSwitch
      ? 'Lịch sử các bản dịch đã gửi cho Điều phối viên'
      : `Lịch sử bản dịch ${currentSubmittedModalRole.toUpperCase()} đã gửi`;
  }

  let tabsHtml = '';
  if (currentSubmittedModalAllowSwitch) {
    const roles = [
      { key: 't1', label: 'Dịch xuôi T1' },
      { key: 't2', label: 'Dịch xuôi T2' },
      { key: 'bt1', label: 'Dịch ngược BT1' },
      { key: 'bt2', label: 'Dịch ngược BT2' }
    ];
    tabsHtml = `
      <div class="flex flex-wrap items-center gap-2 mb-4">
        ${roles.map(r => {
          const active = currentSubmittedModalRole === r.key;
          const count = getRoleSubmissionHistory(r.key).length;
          return `
            <button type="button" onclick="switchSubmittedModalRole('${r.key}')" class="px-3.5 py-2 text-xs font-semibold rounded-xl border transition flex items-center gap-1.5 ${
              active
                ? 'bg-sky-500 text-white border-sky-600 shadow-sm'
                : 'bg-white text-sky-900 border-sky-200 hover:bg-sky-50'
            }">
              <span>${r.label}</span>
              <span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                active
                  ? (count > 0 ? 'bg-emerald-400/30 text-white' : 'bg-white/20 text-white')
                  : (count > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700')
              }">
                ${count > 0 ? `${count} bản` : 'Chưa gửi'}
              </span>
            </button>
          `;
        }).join('')}
      </div>
    `;
  }

  bodyEl.innerHTML = tabsHtml + buildSubmittedTranslationHTML(currentSubmittedModalRole);
}

export function openSubmittedModal(roleKey = 't1', allowSwitch = false) {
  const lockedRoles = ['t1', 't2', 'bt1', 'bt2'];
  if (lockedRoles.includes(currentPageKey)) {
    currentSubmittedModalRole = currentPageKey;
    currentSubmittedModalAllowSwitch = false;
  } else {
    currentSubmittedModalRole = roleKey || 't1';
    currentSubmittedModalAllowSwitch = Boolean(allowSwitch);
  }
  renderSubmittedModalContent();
  openModal('submitted-preview-modal');
}

export function switchSubmittedModalRole(roleKey) {
  if (!currentSubmittedModalAllowSwitch) return;
  currentSubmittedModalRole = roleKey;
  renderSubmittedModalContent();
}

export function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function escapeAttr(str) {
  return String(str || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

export function showToast(message, type = 'info') {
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

export function registerCommonWindowHandlers(extraHandlers = {}) {
  Object.assign(window, {
    handleLogout,
    openModal,
    closeModal,
    setFilter,
    setSearchQuery,
    prevItem,
    nextItem,
    goToItem,
    updateItemField,
    confirmSaveItemDraft,
    confirmSubmitTranslation,
    openPreviewModal,
    openOriginalPreviewModal,
    openSubmittedModal,
    switchSubmittedModalRole,
    clearSignatureCanvas,
    updateSignatureConfirmState,
    finalizeSignatureSubmission,
    cancelSignatureProofModal,
    verifySubmissionIntegrity,
    ...extraHandlers
  });
}

export function bootPage(pageKey, renderCallback) {
  const start = () => initPageAuth(pageKey, renderCallback);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
}
