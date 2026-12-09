// ============================================================================
// Logic riêng cho Trang Đăng nhập & Tự điều hướng (index.html)
// ============================================================================

import {
  getAuthInstance,
  signInWithEmailAndPassword,
  bootPage
} from './common.js';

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
bootPage('login', () => {});
