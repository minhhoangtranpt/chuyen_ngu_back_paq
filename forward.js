// ============================================================================
// Logic cho Trang Dịch xuôi (forward.html)
// Không phân biệt T1/T2 — mỗi tài khoản đăng nhập có không gian dịch độc lập
// ============================================================================

import {
  state,
  getMyTranslatorKey,
  getSavedForwardEntry,
  getForwardFieldValue,
  getForwardItemSavedTime,
  calcForwardProgress,
  getMyForwardSubmissions,
  getFilteredForwardItemIds,
  clampItemIndex,
  getItemOrdinal,
  stripLeadingNumber,
  renderSubmissionBadge,
  renderFilterBar,
  renderItemStepperBar,
  renderSaveActionBar,
  escapeHtml,
  registerCommonWindowHandlers,
  bootPage
} from './common.js';

function renderForwardPage() {
  const main = document.getElementById('app-content');
  if (!main || !state.currentUser) return;

  const myKey = getMyTranslatorKey();
  const p = calcForwardProgress(myKey);
  const filteredIds = getFilteredForwardItemIds();
  const safeIndex = clampItemIndex(filteredIds.length);
  const currentId = filteredIds[safeIndex];
  const item = currentId ? state.items[currentId] : null;
  const itemNo = item ? getItemOrdinal(item.id) : 0;
  const savedTime = item ? getForwardItemSavedTime(item.id) : '';
  const savedText = item ? (getSavedForwardEntry(myKey, item.id).text || '') : '';
  const submitted = getMyForwardSubmissions().length > 0;
  const isAllDone = p.total > 0 && p.completed >= p.total;

  main.innerHTML = `
    <div class="space-y-4">
      <div class="bg-white rounded-2xl px-5 py-3.5 border border-sky-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 flex-wrap">
          <h2 class="text-lg font-bold text-sky-950">Dịch xuôi</h2>
          <span class="px-2.5 py-0.5 text-sm font-bold rounded-full bg-sky-100 text-sky-800 border border-sky-200">
            ${p.completed}/${p.total} (${p.percent}%)
          </span>
          ${renderSubmissionBadge()}
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <button type="button" onclick="openOriginalPreviewModal()" class="px-3.5 py-2 text-sm font-semibold rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 shadow-sm transition">
            Xem bản gốc
          </button>
          <button type="button" onclick="openSubmittedModal('MINE')" class="px-3.5 py-2 text-sm font-semibold rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 shadow-sm transition">
            Xem bản đã gửi
          </button>
          <button type="button" onclick="confirmSubmitForwardTranslation()" title="${isAllDone ? 'Gửi toàn bộ bản dịch cho Điều phối viên' : 'Cần hoàn thành tất cả các mục trước khi gửi'}" class="px-4 py-2 text-sm font-bold rounded-xl shadow-sm transition ${isAllDone ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-600'}">
            ${submitted ? 'Gửi bản dịch mới' : 'Gửi bản dịch'}
          </button>
        </div>
      </div>

      ${renderFilterBar({ showSearch: false })}

      ${!item ? `
        <div class="bg-white rounded-2xl p-6 text-center text-base text-slate-500 border border-sky-100">Không có mục nào khớp với bộ lọc hiện tại.</div>
      ` : `
        <div class="bg-white rounded-2xl p-5 border border-sky-100 shadow-sm space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="px-2.5 py-0.5 text-sm font-bold rounded-md bg-sky-100 text-sky-900">Mục ${itemNo}</span>
            <div class="flex items-center gap-2 flex-wrap">
              ${savedTime ? `<span class="text-xs font-medium text-slate-500">Lưu lúc ${savedTime}</span>` : ''}
              ${savedText.trim() ? '<span class="text-sm font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">✓ Đã dịch</span>' : '<span class="text-sm font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">Chưa dịch</span>'}
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            <div class="flex flex-col">
              <label class="block text-sm font-semibold text-sky-950 mb-1.5">Bản gốc Tiếng Anh</label>
              <div class="w-full flex-1 min-h-[5.5rem] px-3.5 py-2.5 text-base leading-relaxed rounded-xl border border-sky-200 bg-sky-50/60 text-sky-950 whitespace-pre-wrap">${escapeHtml(stripLeadingNumber(item.source))}</div>
            </div>
            <div class="flex flex-col">
              <label class="block text-sm font-semibold text-sky-950 mb-1.5">Bản dịch Tiếng Việt</label>
              <textarea rows="3" data-bind-forward="${item.id}:text" oninput="updateForwardField('${item.id}', 'text', this.value)" class="w-full flex-1 min-h-[5.5rem] px-3.5 py-2.5 text-base leading-relaxed rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 focus:border-sky-400 outline-none bg-white text-sky-950">${escapeHtml(getForwardFieldValue(item.id, 'text'))}</textarea>
            </div>
          </div>

          <div>
            <label class="block text-sm font-semibold text-slate-700 mb-1">Ghi chú</label>
            <textarea rows="2" data-bind-forward="${item.id}:note" oninput="updateForwardField('${item.id}', 'note', this.value)" class="w-full px-3.5 py-2 text-sm rounded-xl border border-sky-200 focus:ring-2 focus:ring-sky-400 focus:border-sky-400 outline-none bg-sky-50/30">${escapeHtml(getForwardFieldValue(item.id, 'note'))}</textarea>
          </div>

          ${renderSaveActionBar(item.id)}
        </div>

        ${renderItemStepperBar(filteredIds, safeIndex)}
      `}
    </div>
  `;
}

registerCommonWindowHandlers();
bootPage('forward', renderForwardPage);
