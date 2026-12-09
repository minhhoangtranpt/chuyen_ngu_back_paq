// ============================================================================
// Logic riêng cho Trang Điều phối viên (coordinator.html)
// ============================================================================

import {
  state,
  ROLE_LABELS,
  EXPERT_SCORE_RUBRIC,
  getFbUser,
  isCloudReady,
  getAccountDoc,
  getItemDoc,
  getExpertsDoc,
  getSubmissionsDoc,
  createEmptySubmissions,
  setDoc,
  deleteDoc,
  calcProgress,
  getOrderedItemIds,
  getItemOrdinal,
  getFieldSavedTime,
  formatSavedTime,
  isRoleSubmitted,
  getSubmittedItemData,
  stripLeadingNumber,
  getItemFieldValue,
  clampItemIndex,
  getFilteredItemIds,
  renderSubmissionBadge,
  renderFilterBar,
  renderItemStepperBar,
  renderSaveActionBar,
  buildPreFinalHTML,
  openModal,
  closeModal,
  openConfirmDialog,
  showToast,
  escapeHtml,
  escapeAttr,
  triggerRender,
  registerCommonWindowHandlers,
  bootPage
} from './common.js';

const COORDINATOR_TABS = ['overview', 'accounts', 'synthesis', 'forward', 'back', 'expert'];

const TAB_META = {
  overview:  { label: 'Tổng quan & Hồ sơ' },
  accounts:  { label: 'Quản lý Tài khoản' },
  synthesis: { label: 'Tổng hợp T-12' },
  forward:   { label: 'GĐ I: Dịch xuôi' },
  back:      { label: 'GĐ III: Dịch ngược' },
  expert:    { label: 'GĐ IV: Hội đồng' }
};

function setActiveTab(tab) {
  if (!COORDINATOR_TABS.includes(tab)) return;
  state.activeTab = tab;
  state.filterGroup = 'ALL';
  state.searchQuery = '';
  state.currentItemIndex = 0;
  triggerRender();
}

function switchForwardSubTab(sub) {
  state.forwardSubTab = sub;
  state.currentItemIndex = 0;
  triggerRender();
}

function switchBackSubTab(sub) {
  state.backSubTab = sub;
  state.currentItemIndex = 0;
  triggerRender();
}

// -------------------- HỒ SƠ CHUYÊN GIA --------------------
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
  if (!isCloudReady()) {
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
        triggerRender();
        showToast(`Đã cập nhật hồ sơ ${title}.`, 'success');
      } catch (err) {
        console.error('Error saving expert:', err);
        showToast('Lỗi lưu hồ sơ chuyên gia lên Firebase.', 'error');
      }
    }
  );
}

// -------------------- SAO CHÉP & CHẤM ĐIỂM HỘI ĐỒNG --------------------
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
      if (!isCloudReady()) {
        showToast('Chưa kết nối Firebase.', 'error');
        return;
      }
      try {
        const nowIso = new Date().toISOString();
        const patch = { [toField]: val, [`${toField}UpdatedAt`]: nowIso };
        await setDoc(getItemDoc(id), patch, { merge: true });
        Object.assign(state.items[id], patch);
        if (state.itemDrafts[id]) delete state.itemDrafts[id][toField];
        triggerRender();
        showToast(`Đã sao chép từ ${fromRoleKey.toUpperCase()} sang ${toField.toUpperCase()}.`, 'success');
      } catch (err) {
        console.error(err);
        showToast('Lỗi khi lưu lên Firebase.', 'error');
      }
    }
  );
}

function copyToField(id, fromField, toField) {
  const val = (state.items[id] && state.items[id][fromField]) || '';
  if (!val.trim()) {
    showToast('Nguồn sao chép đang trống!', 'error');
    return;
  }
  openConfirmDialog(
    'Xác nhận sao chép nội dung',
    `Bạn có chắc chắn muốn sao chép "${val}" sang ${toField.toUpperCase()}?`,
    async () => {
      if (!isCloudReady()) {
        showToast('Chưa kết nối Firebase.', 'error');
        return;
      }
      try {
        const nowIso = new Date().toISOString();
        const patch = { [toField]: val, [`${toField}UpdatedAt`]: nowIso };
        await setDoc(getItemDoc(id), patch, { merge: true });
        Object.assign(state.items[id], patch);
        if (state.itemDrafts[id]) delete state.itemDrafts[id][toField];
        triggerRender();
        showToast(`Đã sao chép từ ${fromField.toUpperCase()} sang ${toField.toUpperCase()}.`, 'success');
      } catch (err) {
        console.error(err);
        showToast('Lỗi khi lưu lên Firebase.', 'error');
      }
    }
  );
}

function setExpertScore(id, score) {
  if (!state.items[id] || !state.currentUser) return;
  if (!isCloudReady()) {
    showToast('Chưa kết nối Firebase.', 'error');
    return;
  }
  const rubric = EXPERT_SCORE_RUBRIC.find(r => r.score === score);
  const fbUser = getFbUser();
  const memberKey = state.currentUser.id || (fbUser && fbUser.uid);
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
        triggerRender();
        showToast(`Đã lưu điểm ${score} (${rubric.level}) cho Mục ${itemNo}.`, 'success');
      } catch (err) {
        console.error('Error saving expert score:', err);
        showToast('Lỗi lưu điểm đánh giá lên Firebase.', 'error');
      }
    }
  );
}

// -------------------- QUẢN LÝ TÀI KHOẢN --------------------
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

      if (isCloudReady()) {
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
      triggerRender();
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
      if (isCloudReady()) {
        await deleteDoc(getAccountDoc(accId));
      }
      state.accounts = state.accounts.filter(a => a.id !== accId);
      triggerRender();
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

// -------------------- QUẢN LÝ MỤC GỐC, XUẤT/NHẬP, IN BÁO CÁO & DỮ LIỆU MẪU --------------------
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
          if (isCloudReady()) {
            await setDoc(getItemDoc(id), { source: val }, { merge: true });
          }
        }
      }
      closeModal('source-modal');
      triggerRender();
      showToast('Đã cập nhật danh sách mục gốc.', 'success');
    }
  );
}

function openExportModal() {
  openModal('export-modal');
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
            if (isCloudReady()) await setDoc(getExpertsDoc(), expUpdate, { merge: true });
          }

          if (data.submissions && isCloudReady()) {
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
              if (Object.keys(patch).length > 0 && isCloudReady()) {
                await setDoc(getItemDoc(id), patch, { merge: true });
              }
            }
          }

          triggerRender();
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
      if (isCloudReady()) await setDoc(getItemDoc(id), demoSamples[id], { merge: true });
    }
  }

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
  if (isCloudReady()) await setDoc(getSubmissionsDoc(), demoSubs, { merge: true });

  triggerRender();
  showToast('Đã nạp dữ liệu mẫu lên Firebase thành công!', 'success');
}

// -------------------- RENDER CÁC TAB CỦA ĐIỀU PHỐI VIÊN --------------------
function renderOverviewTab() {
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
    },
    {
      step: 'Giai đoạn IV',
      title: 'Hội đồng chuyên gia',
      bars: [{ label: 'Tiền chính thức', val: p.preFinal, cnt: p.counts.preFinal }]
    }
  ];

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

function renderAccountsTab() {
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

function renderSynthesisTab() {
  const p = calcProgress();
  const filteredIds = getFilteredItemIds('t12', false);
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

function renderForwardTab() {
  const activeT = state.forwardSubTab;
  const noteField = activeT === 't1' ? 't1Note' : 't2Note';
  const p = calcProgress();
  const filteredIds = getFilteredItemIds(activeT, false);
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
          <button onclick="switchForwardSubTab('t1')" class="px-3 py-1.5 text-sm font-semibold rounded-xl transition ${activeT === 't1' ? 'bg-sky-500 text-white shadow-sm' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'}">Bản T1</button>
          <button onclick="switchForwardSubTab('t2')" class="px-3 py-1.5 text-sm font-semibold rounded-xl transition ${activeT === 't2' ? 'bg-sky-500 text-white shadow-sm' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'}">Bản T2</button>
          <button type="button" onclick="openOriginalPreviewModal()" class="px-3.5 py-2 text-sm font-semibold rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 shadow-sm transition">
            Xem bản gốc (EN)
          </button>
          <button type="button" onclick="confirmSubmitTranslation('${activeT}')" class="px-4 py-2 text-sm font-bold rounded-xl shadow-sm transition ${isAllDone ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-600'}">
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
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 text-sm font-bold rounded-md bg-sky-500 text-white">Mục ${itemNo}</span>
              <span class="text-sm font-medium text-sky-700">${item.groupLabel}</span>
            </div>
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
              <textarea rows="3" data-bind-item="${item.id}:${activeT}" oninput="updateItemField('${item.id}', '${activeT}', this.value)" class="w-full flex-1 min-h-[5.5rem] px-3.5 py-2.5 text-base leading-relaxed rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white text-sky-950">${escapeHtml(getItemFieldValue(item.id, activeT))}</textarea>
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

function renderBackTab() {
  const activeBT = state.backSubTab;
  const noteField = activeBT === 'bt1' ? 'bt1Note' : 'bt2Note';
  const p = calcProgress();
  const filteredIds = getFilteredItemIds(activeBT, false);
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
          <button onclick="switchBackSubTab('bt1')" class="px-3 py-1.5 text-sm font-semibold rounded-xl transition ${activeBT === 'bt1' ? 'bg-sky-500 text-white shadow-sm' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'}">Bản BT1</button>
          <button onclick="switchBackSubTab('bt2')" class="px-3 py-1.5 text-sm font-semibold rounded-xl transition ${activeBT === 'bt2' ? 'bg-sky-500 text-white shadow-sm' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'}">Bản BT2</button>
          <button type="button" onclick="confirmSubmitTranslation('${activeBT}')" class="px-4 py-2 text-sm font-bold rounded-xl shadow-sm transition ${isAllDone ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-600'}">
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
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 text-sm font-bold rounded-md bg-sky-500 text-white">Mục ${itemNo}</span>
              <span class="text-sm font-medium text-sky-700">${item.groupLabel}</span>
            </div>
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

function renderExpertTab() {
  const p = calcProgress();
  const filteredIds = getFilteredItemIds('preFinal', false);
  const safeIndex = clampItemIndex(filteredIds.length);
  const currentId = filteredIds[safeIndex];
  const item = currentId ? state.items[currentId] : null;
  const itemNo = item ? getItemOrdinal(item.id) : 0;
  const savedTime = getFieldSavedTime(item, 'preFinal');
  const fbUser = getFbUser();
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
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 text-sm font-bold rounded-md bg-sky-500 text-white">Mục ${itemNo}</span>
              <span class="text-sm font-medium text-sky-700">${item.groupLabel}</span>
            </div>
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

function renderCoordinatorPage() {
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

  const main = document.getElementById('app-content');
  if (!main) return;

  if (state.activeTab === 'overview') main.innerHTML = renderOverviewTab();
  else if (state.activeTab === 'accounts') main.innerHTML = renderAccountsTab();
  else if (state.activeTab === 'synthesis') main.innerHTML = renderSynthesisTab();
  else if (state.activeTab === 'forward') main.innerHTML = renderForwardTab();
  else if (state.activeTab === 'back') main.innerHTML = renderBackTab();
  else if (state.activeTab === 'expert') main.innerHTML = renderExpertTab();
}

registerCommonWindowHandlers({
  setActiveTab,
  switchForwardSubTab,
  switchBackSubTab,
  updateExpert,
  confirmSaveExpertProfile,
  copySubmittedToField,
  copyToField,
  setExpertScore,
  openAccountModal,
  saveAccountForm,
  confirmDeleteAccount,
  copyInviteInfo,
  openSourceModal,
  saveSourceItems,
  openExportModal,
  exportJSON,
  handleImportJSON,
  exportCSV,
  printFullReport,
  confirmAction
});
bootPage('coordinator', renderCoordinatorPage);
