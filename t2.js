// ============================================================================
// Logic riêng cho Trang Dịch xuôi T2 (t2.html)
// ============================================================================

import {
  state,
  calcProgress,
  getFilteredItemIds,
  clampItemIndex,
  getItemOrdinal,
  getFieldSavedTime,
  isRoleSubmitted,
  stripLeadingNumber,
  getItemFieldValue,
  renderSubmissionBadge,
  renderFilterBar,
  renderItemStepperBar,
  renderSaveActionBar,
  escapeHtml,
  registerCommonWindowHandlers,
  bootPage
} from './common.js';

const ROLE_KEY = 't2';
const NOTE_FIELD = 't2Note';

function renderT2Page() {
  const main = document.getElementById('app-content');
  if (!main) return;

  const p = calcProgress();
  const filteredIds = getFilteredItemIds(ROLE_KEY, false);
  const safeIndex = clampItemIndex(filteredIds.length);
  const currentId = filteredIds[safeIndex];
  const item = currentId ? state.items[currentId] : null;
  const itemNo = item ? getItemOrdinal(item.id) : 0;
  const savedTime = getFieldSavedTime(item, ROLE_KEY);
  const submitted = isRoleSubmitted(ROLE_KEY);
  const isAllDone = p.total > 0 && p.counts[ROLE_KEY] >= p.total;

  main.innerHTML = `
    <div class="space-y-4">
      <div class="bg-white rounded-2xl px-5 py-3.5 border border-sky-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 flex-wrap">
          <h2 class="text-lg font-bold text-sky-950">Dịch xuôi (T2)</h2>
          <span class="px-2.5 py-0.5 text-sm font-bold rounded-full bg-sky-100 text-sky-800 border border-sky-200">
            ${p.counts[ROLE_KEY]}/${p.total} (${p[ROLE_KEY]}%)
          </span>
          ${renderSubmissionBadge(ROLE_KEY)}
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <button type="button" onclick="openOriginalPreviewModal()" class="px-3.5 py-2 text-sm font-semibold rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 shadow-sm transition">
            Xem bản gốc
          </button>
          <button type="button" onclick="downloadCurrentTranslationExcel('${ROLE_KEY}')" class="px-3.5 py-2 text-sm font-semibold rounded-xl border border-sky-200 bg-white hover:bg-sky-50 text-sky-900 shadow-sm transition">
            Tải Excel
          </button>
          <button type="button" onclick="openSubmittedModal('${ROLE_KEY}', false)" class="px-3.5 py-2 text-sm font-semibold rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 shadow-sm transition">
            Xem bản đã gửi
          </button>
          <button type="button" onclick="confirmSubmitTranslation('${ROLE_KEY}')" title="${isAllDone ? 'Gửi toàn bộ bản dịch cho Điều phối viên' : 'Cần hoàn thành tất cả các mục trước khi gửi'}" class="px-4 py-2 text-sm font-bold rounded-xl shadow-sm transition ${isAllDone ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-600'}">
            ${submitted ? 'Gửi bản dịch mới' : 'Gửi bản dịch'}
          </button>
        </div>
      </div>

      ${renderFilterBar(ROLE_KEY, { showSearch: false })}

      ${!item ? `
        <div class="bg-white rounded-2xl p-6 text-center text-base text-slate-500 border border-sky-100">Không có mục nào khớp với bộ lọc hiện tại.</div>
      ` : `
        <div class="bg-white rounded-2xl p-5 border border-sky-100 shadow-sm space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="px-2.5 py-0.5 text-sm font-bold rounded-md bg-sky-100 text-sky-900">Mục ${itemNo}</span>
            <div class="flex items-center gap-2 flex-wrap">
              ${savedTime ? `<span class="text-xs font-medium text-slate-500">Lưu lúc ${savedTime}</span>` : ''}
              ${(item[ROLE_KEY] || '').trim() ? '<span class="text-sm font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">✓ Đã dịch</span>' : '<span class="text-sm font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">Chưa dịch</span>'}
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            <div class="flex flex-col">
              <label class="block text-sm font-semibold text-sky-950 mb-1.5">Bản gốc Tiếng Anh</label>
              <div class="w-full flex-1 min-h-[5.5rem] px-3.5 py-2.5 text-base leading-relaxed rounded-xl border border-sky-200 bg-sky-50/60 text-sky-950 whitespace-pre-wrap">${escapeHtml(stripLeadingNumber(item.source))}</div>
            </div>
            <div class="flex flex-col">
              <label class="block text-sm font-semibold text-sky-950 mb-1.5">Bản dịch Tiếng Việt (T2)</label>
              <textarea rows="3" data-bind-item="${item.id}:${ROLE_KEY}" oninput="updateItemField('${item.id}', '${ROLE_KEY}', this.value)" class="w-full flex-1 min-h-[5.5rem] px-3.5 py-2.5 text-base leading-relaxed rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 focus:border-sky-400 outline-none bg-white text-sky-950">${escapeHtml(getItemFieldValue(item.id, ROLE_KEY))}</textarea>
            </div>
          </div>

          <div>
            <label class="block text-sm font-semibold text-slate-700 mb-1">Ghi chú</label>
            <textarea rows="2" data-bind-item="${item.id}:${NOTE_FIELD}" oninput="updateItemField('${item.id}', '${NOTE_FIELD}', this.value)" class="w-full px-3.5 py-2 text-sm rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 focus:border-sky-400 outline-none bg-sky-50/30">${escapeHtml(getItemFieldValue(item.id, NOTE_FIELD))}</textarea>
          </div>

          ${renderSaveActionBar(item.id)}
        </div>

        ${renderItemStepperBar(filteredIds, safeIndex, ROLE_KEY)}
      `}
    </div>
  `;
}

registerCommonWindowHandlers();
bootPage('t2', renderT2Page);
