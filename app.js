// ============================================================================
// Hệ thống Thích nghi Xuyên văn hóa Beaton (2000) — Back-PAQ-10
// Tệp logic ứng dụng & đồng bộ Firebase (app.js)
// ============================================================================
// ... existing code ...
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
// ... existing code ...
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
  // Lưu bản nháp chưa xác nhận lưu lên Firebase
  itemDrafts: {},
  expertDrafts: {}
};

// Danh sách ID mục theo thứ tự (hỗ trợ thêm tùy ý số lượng mục)
function getOrderedItemIds() {
  return Object.values(state.items)
    .sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999))
    .map(i => i.id);
}

// Hộp thoại xác nhận dùng chung cho mọi thao tác cập nhật/chỉnh sửa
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
// ... existing code ...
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
          // Mục mới được Điều phối viên thêm vào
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
// ... existing code ...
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
    `Bạn có chắc chắn muốn lưu các chỉnh sửa cho mục "${id}" lên Firebase?`,
    async () => {
      const patch = { ...state.itemDrafts[id] };
      setSyncStatus('saving');
      try {
        await setDoc(getItemDoc(id), patch, { merge: true });
        Object.assign(state.items[id], patch);
        delete state.itemDrafts[id];
        setSyncStatus('saved');
        showToast(`Đã lưu thay đổi mục ${id} lên Firebase.`, 'success');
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
// ... existing code ...
      <div class="bg-white rounded-2xl border border-sky-100 shadow-sm overflow-hidden">
        <div class="px-5 py-3 border-b border-sky-100 bg-sky-50/70">
          <h3 class="font-bold text-base text-sky-950">Hồ sơ Chuyên gia</h3>
        </div>
        <div class="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          ${expertRoles.map(er => {
            const hasDraft = Boolean(state.expertDrafts[er.key] && Object.keys(state.expertDrafts[er.key]).length > 0);
            return `
              <div class="p-4 rounded-xl border border-sky-100 bg-sky-50/30 space-y-2.5">
                <div class="flex items-center justify-between border-b border-sky-100 pb-1.5">
                  <h4 class="font-bold text-sm text-sky-950">${er.title}</h4>
                  <button id="save-expert-btn-${er.key}" ${hasDraft ? '' : 'disabled'} onclick="confirmSaveExpertProfile('${er.key}', '${escapeAttr(er.title)}')" class="px-2.5 py-1 text-xs font-semibold rounded-lg bg-sky-500 hover:bg-sky-600 disabled:opacity-40 disabled:cursor-not-allowed text-white transition">
                    Lưu hồ sơ
                  </button>
                </div>
                <div class="grid grid-cols-2 gap-2.5">
                  <div class="col-span-2">
                    <label class="block text-xs font-medium text-slate-600 mb-0.5">Họ và tên</label>
                    <input type="text" value="${escapeHtml(getExpertFieldValue(er.key, 'name'))}" oninput="updateExpert('${er.key}', 'name', this.value)" class="w-full px-3 py-1.5 text-sm rounded-lg border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white" />
                  </div>
                  <div>
                    <label class="block text-xs font-medium text-slate-600 mb-0.5">Học vị</label>
                    <input type="text" value="${escapeHtml(getExpertFieldValue(er.key, 'degree'))}" oninput="updateExpert('${er.key}', 'degree', this.value)" class="w-full px-3 py-1.5 text-sm rounded-lg border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white" />
                  </div>
                  <div>
                    <label class="block text-xs font-medium text-slate-600 mb-0.5">Ngày thực hiện</label>
                    <input type="date" value="${escapeHtml(getExpertFieldValue(er.key, 'date'))}" oninput="updateExpert('${er.key}', 'date', this.value)" class="w-full px-3 py-1.5 text-sm rounded-lg border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white" />
                  </div>
                  <div>
                    <label class="block text-xs font-medium text-slate-600 mb-0.5">Chuyên ngành</label>
                    <input type="text" value="${escapeHtml(getExpertFieldValue(er.key, 'specialty'))}" oninput="updateExpert('${er.key}', 'specialty', this.value)" class="w-full px-3 py-1.5 text-sm rounded-lg border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white" />
                  </div>
                  <div>
                    <label class="block text-xs font-medium text-slate-600 mb-0.5">Đơn vị công tác</label>
                    <input type="text" value="${escapeHtml(getExpertFieldValue(er.key, 'org'))}" oninput="updateExpert('${er.key}', 'org', this.value)" class="w-full px-3 py-1.5 text-sm rounded-lg border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none bg-white" />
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
// ... existing code ...
function renderSaveActionBar(itemId) {
  const dirty = hasItemDraft(itemId);
  return `
    <div id="save-bar-${itemId}" class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-sky-100">
      <span data-dirty-badge class="${dirty ? '' : 'hidden'} text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
        Có thay đổi chưa lưu
      </span>
      <button data-save-btn type="button" ${dirty ? '' : 'disabled'} onclick="confirmSaveItemDraft('${itemId}')" class="ml-auto px-4 py-2 text-sm font-semibold rounded-xl bg-sky-500 hover:bg-sky-600 disabled:opacity-40 disabled:cursor-not-allowed text-white shadow-sm transition">
        Lưu thay đổi
      </button>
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
  const safeIndex = clampItemIndex(filteredIds.length);
  const currentId = filteredIds[safeIndex];
  const item = currentId ? state.items[currentId] : null;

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
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 text-sm font-bold rounded-md bg-sky-500 text-white">${item.id}</span>
              <span class="text-sm font-medium text-sky-700">${item.groupLabel}</span>
            </div>
            ${(item[activeT] || '').trim() ? '<span class="text-sm font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">✓ Đã dịch</span>' : '<span class="text-sm font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">Chưa dịch</span>'}
          </div>

          <!-- Ô Tiếng Anh bên trái, Ô Tiếng Việt bên phải cùng 1 hàng -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            <div class="p-4 rounded-xl bg-sky-50/70 border border-sky-200 flex flex-col">
              <div class="text-xs font-semibold uppercase tracking-wider text-sky-600 mb-1.5">Bản gốc Tiếng Anh</div>
              <div class="text-base font-semibold text-sky-950 leading-relaxed flex-1">${escapeHtml(item.source)}</div>
            </div>
            <div class="flex flex-col">
              <label class="block text-sm font-semibold text-sky-950 mb-1.5">Bản dịch Tiếng Việt (${activeT.toUpperCase()})</label>
              <textarea rows="3" data-bind-item="${item.id}:${activeT}" oninput="updateItemField('${item.id}', '${activeT}', this.value)" class="w-full flex-1 px-3.5 py-2.5 text-base rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 focus:border-sky-400 outline-none bg-white">${escapeHtml(getItemFieldValue(item.id, activeT))}</textarea>
            </div>
          </div>

          <!-- Ghi chú ở phía dưới -->
          <div>
            <label class="block text-sm font-semibold text-slate-700 mb-1">Ghi chú</label>
            <textarea rows="2" data-bind-item="${item.id}:${noteField}" oninput="updateItemField('${item.id}', '${noteField}', this.value)" class="w-full px-3.5 py-2 text-sm rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 focus:border-sky-400 outline-none bg-sky-50/30">${escapeHtml(getItemFieldValue(item.id, noteField))}</textarea>
          </div>

          ${renderSaveActionBar(item.id)}
        </div>

        ${renderPrevNextFooter(filteredIds.length, safeIndex, item.id)}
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

          <!-- Đối chiếu T1 và T2 -->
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

          <!-- Ô Tiếng Anh bên trái, Ô Tiếng Việt T-12 bên phải cùng 1 hàng -->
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

          <!-- Ghi chú ở phía dưới -->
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

          <!-- Đổi chỗ: Tiếng Việt (T-12) bên trái, Tiếng Anh (Dịch ngược) bên phải cùng 1 hàng -->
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

          <!-- Ghi chú ở phía dưới -->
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

          <!-- Bảng chấm điểm 1-4 của thành viên Hội đồng -->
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

          <!-- Ô Tiếng Anh bên trái, Ô Tiếng Việt Tiền chính thức bên phải cùng 1 hàng -->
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

          <!-- Ghi chú ở phía dưới -->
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
  const totalCount = getOrderedItemIds().length;
  const filters = [
    { key: 'ALL', label: `Tất cả (${totalCount})` },
    { key: 'UNFINISHED', label: 'Chưa hoàn thành' }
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
    `Bạn có chắc chắn muốn sao chép nội dung từ ${fromField.toUpperCase()} sang ${toField.toUpperCase()} cho mục "${id}" và lưu lên Firebase?`,
    async () => {
      if (!isCloudConnected || !db || !fbUser) {
        showToast('Chưa kết nối Firebase.', 'error');
        return;
      }
      setSyncStatus('saving');
      try {
        await setDoc(getItemDoc(id), { [toField]: val }, { merge: true });
        state.items[id][toField] = val;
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
// ... existing code ...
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
// ... existing code ...
function openSourceModal() {
  const body = document.getElementById('source-modal-body');
  const orderedIds = getOrderedItemIds();
  body.innerHTML = orderedIds.map((id, idx) => {
    const item = state.items[id];
    const isDefault = DEFAULT_SOURCE_ITEMS.some(d => d.id === id);
    return `
      <div class="flex flex-col sm:flex-row sm:items-center gap-2" data-source-row="${escapeHtml(item.id)}">
        <span class="w-28 shrink-0 text-xs font-bold text-sky-900">${idx + 1}. ${escapeHtml(item.id)}</span>
        <input type="text" data-source-id="${escapeHtml(item.id)}" value="${escapeHtml(item.source)}" class="flex-1 px-3 py-1.5 text-sm rounded-lg border border-sky-200 focus:ring-2 focus:ring-sky-400 outline-none" />
        ${!isDefault ? `<button type="button" onclick="confirmDeleteCustomItem('${escapeAttr(item.id)}')" class="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700">Xóa</button>` : ''}
      </div>
    `;
  }).join('');
  openModal('source-modal');
}

function addNewSourceItemRow() {
  const body = document.getElementById('source-modal-body');
  const nextNum = body.querySelectorAll('[data-source-row]').length + 1;
  const newId = `ITEM_CUSTOM_${Date.now().toString().slice(-4)}`;
  const row = document.createElement('div');
  row.className = 'flex flex-col sm:flex-row sm:items-center gap-2';
  row.setAttribute('data-source-row', newId);
  row.innerHTML = `
    <span class="w-28 shrink-0 text-xs font-bold text-emerald-700">${nextNum}. ${newId}</span>
    <input type="text" data-source-id="${newId}" data-is-new="true" value="" class="flex-1 px-3 py-1.5 text-sm rounded-lg border border-emerald-300 focus:ring-2 focus:ring-emerald-400 outline-none bg-emerald-50/30" />
    <button type="button" onclick="this.parentElement.remove()" class="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700">Bỏ</button>
  `;
  body.appendChild(row);
  row.querySelector('input').focus();
}

function confirmDeleteCustomItem(itemId) {
  openConfirmDialog(
    'Xác nhận xóa mục',
    `Bạn có chắc chắn muốn xóa mục bổ sung "${itemId}" khỏi Firebase?`,
    async () => {
      if (isCloudConnected && db) {
        await deleteDoc(getItemDoc(itemId));
      }
      delete state.items[itemId];
      openSourceModal();
      renderAll();
      showToast(`Đã xóa mục ${itemId}.`, 'info');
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
// ... existing code ...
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
// ... existing code ...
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
// ... existing code ...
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
  addNewSourceItemRow,
  confirmDeleteCustomItem,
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
