// ============================================================================
// Logic riêng cho Trang Đăng nhập bằng Google & Tự điều hướng (index.html)
// ============================================================================

import {
  getAuthInstance,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  bootPage
} from './common.js';

function showLoginError(message) {
  const errBox = document.getElementById('login-error');
  if (!errBox) return;
  errBox.textContent = message;
  errBox.classList.remove('hidden');
}

function formatGoogleAuthError(err) {
  if (!err || !err.code) return 'Đăng nhập bằng Google thất bại. Vui lòng thử lại.';
  switch (err.code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất.';
    case 'auth/operation-not-allowed':
      return 'Phương thức đăng nhập Google chưa được bật trong Firebase Console (Authentication → Sign-in method → Google).';
    case 'auth/unauthorized-domain':
      return 'Tên miền hiện tại chưa được cấp phép trong Firebase Console (Authentication → Settings → Authorized domains).';
    case 'auth/network-request-failed':
      return 'Lỗi kết nối mạng. Vui lòng kiểm tra Internet và thử lại.';
    default:
      return `Đăng nhập bằng Google thất bại (${err.code}).`;
  }
}

async function handleGoogleLogin() {
  const errBox = document.getElementById('login-error');
  const btn = document.getElementById('google-login-btn');
  const btnText = document.getElementById('google-login-btn-text');
  const auth = getAuthInstance();

  if (!auth) {
    showLoginError('Chưa kết nối được Firebase Authentication.');
    return;
  }

  if (errBox) errBox.classList.add('hidden');
  if (btn) btn.disabled = true;
  if (btnText) btnText.textContent = 'Đang kết nối Google...';

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    await signInWithPopup(auth, provider);
  } catch (err) {
    console.error('Google login error:', err);
    // Nếu trình duyệt chặn cửa sổ bật lên (thường gặp trên điện thoại), tự động chuyển sang đăng nhập chuyển hướng
    if (err.code === 'auth/popup-blocked') {
      try {
        await signInWithRedirect(auth, provider);
        return;
      } catch (redirErr) {
        console.error('Google redirect login error:', redirErr);
        showLoginError(formatGoogleAuthError(redirErr));
      }
    } else {
      showLoginError(formatGoogleAuthError(err));
    }
    if (btn) btn.disabled = false;
    if (btnText) btnText.textContent = 'Đăng nhập bằng Google';
  }
}

// Kiểm tra lỗi nếu quay về từ luồng đăng nhập chuyển hướng (redirect)
async function checkRedirectError() {
  const auth = getAuthInstance();
  if (!auth) return;
  try {
    await getRedirectResult(auth);
  } catch (err) {
    console.error('Google redirect result error:', err);
    showLoginError(formatGoogleAuthError(err));
  }
}

window.handleGoogleLogin = handleGoogleLogin;

bootPage('login', () => {});
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', checkRedirectError);
} else {
  checkRedirectError();
}
