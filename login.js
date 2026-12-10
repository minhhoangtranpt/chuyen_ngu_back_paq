// ============================================================================
// Logic riêng cho Trang Đăng nhập & Tự điều hướng (index.html)
// ============================================================================

import {
  getAuthInstance,
  signInWithEmailAndPassword,
  signOut,
  setAutoLoginPending,
  completeAutoLoginRouting,
  showLoginScreen,
  bootPage
} from './common.js';

// Giải mã chuỗi Base64 an toàn URL từ link tự động đăng nhập (#auto=... hoặc ?auto=...)
function extractAutoLoginPayload() {
  let token = '';
  const hash = window.location.hash || '';
  const hashMatch = hash.match(/auto=([^&]+)/);
  if (hashMatch && hashMatch[1]) {
    token = decodeURIComponent(hashMatch[1]);
  } else {
    const params = new URLSearchParams(window.location.search);
    if (params.has('auto')) {
      token = params.get('auto') || '';
    }
  }
  if (!token) return null;

  // Xóa ngay mã đăng nhập khỏi thanh địa chỉ để đảm bảo an toàn
  try {
    window.history.replaceState(null, '', window.location.pathname);
  } catch (_) {}

  try {
    let b64 = token.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    const jsonStr = decodeURIComponent(escape(atob(b64)));
    const parsed = JSON.parse(jsonStr);
    if (parsed && parsed.e && parsed.p) {
      return { email: String(parsed.e).trim().toLowerCase(), password: String(parsed.p) };
    }
  } catch (err) {
    console.error('Không thể giải mã link tự động đăng nhập:', err);
  }
  return null;
}

async function runAutoLogin(payload) {
  const subtitle = document.getElementById('loading-subtitle');
  if (subtitle) subtitle.textContent = `Đang tự động đăng nhập tài khoản ${payload.email}...`;

  // Chờ Firebase Auth khởi tạo xong
  let auth = getAuthInstance();
  let tries = 0;
  while (!auth && tries < 40) {
    await new Promise(r => setTimeout(r, 100));
    auth = getAuthInstance();
    tries += 1;
  }

  if (!auth) {
    setAutoLoginPending(false);
    showLoginScreen();
    const errBox = document.getElementById('login-error');
    if (errBox) {
      errBox.textContent = 'Không thể khởi tạo Firebase Authentication để tự động đăng nhập.';
      errBox.classList.remove('hidden');
    }
    return;
  }

  try {
    // Nếu trên máy đang đăng nhập sẵn tài khoản khác, đăng xuất trước
    if (auth.currentUser && (auth.currentUser.email || '').toLowerCase() !== payload.email) {
      await signOut(auth);
    }
    const cred = await signInWithEmailAndPassword(auth, payload.email, payload.password);
    await completeAutoLoginRouting(cred.user);
  } catch (err) {
    console.error('Auto login error:', err);
    setAutoLoginPending(false);
    showLoginScreen();
    const emailEl = document.getElementById('login-email');
    if (emailEl) emailEl.value = payload.email;
    const errBox = document.getElementById('login-error');
    if (errBox) {
      errBox.textContent = 'Link tự động đăng nhập không hợp lệ hoặc mật khẩu đã thay đổi. Vui lòng nhập mật khẩu thủ công.';
      errBox.classList.remove('hidden');
    }
  }
}

async function handleLoginSubmit(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim().toLowerCase();
  const password = document.getElementById('login-password').value;
  const errBox = document.getElementById('login-error');
  const submitBtn = document.getElementById('login-submit-btn');
  const auth = getAuthInstance();

  if (!auth) {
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

window.handleLoginSubmit = handleLoginSubmit;

const autoPayload = extractAutoLoginPayload();
if (autoPayload) {
  setAutoLoginPending(true);
}
bootPage('login', () => {});
if (autoPayload) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => runAutoLogin(autoPayload));
  } else {
    runAutoLogin(autoPayload);
  }
}
