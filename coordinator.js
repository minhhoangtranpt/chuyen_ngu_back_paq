// ... existing code ...
                  ${b.subKey ? `
                    <div class="flex items-center justify-between gap-2 text-[11px] font-medium ${isRoleSubmitted(b.subKey) ? 'text-emerald-700' : 'text-amber-700'}">
                      <span>
                        ${isRoleSubmitted(b.subKey)
                          ? `✓ Đã gửi (${formatSavedTime(state.submissions[b.subKey].submittedAt)})`
                          : '○ Chưa bấm Gửi bản dịch'}
                      </span>
                      ${isRoleSubmitted(b.subKey) ? `
                        <button type="button" onclick="openSubmittedModal('${b.subKey}', true)" class="text-sky-700 hover:underline font-semibold shrink-0">
                          Xem lại
                        </button>
                      ` : ''}
                    </div>
                  ` : ''}
                </div>
// ... existing code ...
        <div class="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <button type="button" onclick="openSubmittedModal('t1', true)" class="px-2.5 py-1 rounded-lg border transition hover:opacity-85 ${t1Submitted ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}">
            T1: ${t1Submitted ? `Đã gửi (${state.submissions.t1.completedCount}/${state.submissions.t1.totalCount}) • Xem` : 'Chưa gửi'}
          </button>
          <button type="button" onclick="openSubmittedModal('t2', true)" class="px-2.5 py-1 rounded-lg border transition hover:opacity-85 ${t2Submitted ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}">
            T2: ${t2Submitted ? `Đã gửi (${state.submissions.t2.completedCount}/${state.submissions.t2.totalCount}) • Xem` : 'Chưa gửi'}
          </button>
        </div>
      </div>
// ... existing code ...
          <button type="button" onclick="openOriginalPreviewModal()" class="px-3.5 py-2 text-sm font-semibold rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 shadow-sm transition">
            Xem bản gốc (EN)
          </button>
          <button type="button" onclick="openSubmittedModal('${activeT}', true)" class="px-3.5 py-2 text-sm font-semibold rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 shadow-sm transition">
            Xem bản đã gửi
          </button>
          <button type="button" onclick="confirmSubmitTranslation('${activeT}')" class="px-4 py-2 text-sm font-bold rounded-xl shadow-sm transition ${isAllDone ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-600'}">
// ... existing code ...
          <button onclick="switchBackSubTab('bt1')" class="px-3 py-1.5 text-sm font-semibold rounded-xl transition ${activeBT === 'bt1' ? 'bg-sky-500 text-white shadow-sm' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'}">Bản BT1</button>
          <button onclick="switchBackSubTab('bt2')" class="px-3 py-1.5 text-sm font-semibold rounded-xl transition ${activeBT === 'bt2' ? 'bg-sky-500 text-white shadow-sm' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'}">Bản BT2</button>
          <button type="button" onclick="openSubmittedModal('${activeBT}', true)" class="px-3.5 py-2 text-sm font-semibold rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 shadow-sm transition">
            Xem bản đã gửi
          </button>
          <button type="button" onclick="confirmSubmitTranslation('${activeBT}')" class="px-4 py-2 text-sm font-bold rounded-xl shadow-sm transition ${isAllDone ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-600'}">
// ... existing code ...
        <div class="flex items-center gap-2.5 flex-wrap">
          <h2 class="text-lg font-bold text-sky-950">Hội đồng Chuyên gia</h2>
          <span class="px-2.5 py-0.5 text-sm font-bold rounded-full bg-sky-100 text-sky-800 border border-sky-200">
            ${p.counts.preFinal}/${p.total} (${p.preFinal}%)
          </span>
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <button type="button" onclick="openSubmittedModal('t1', true)" class="px-3.5 py-1.5 text-sm font-semibold rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 shadow-sm transition">
            Xem các bản đã gửi
          </button>
          <button onclick="openPreviewModal()" class="px-3.5 py-1.5 text-sm font-semibold rounded-xl bg-sky-500 hover:bg-sky-600 text-white shadow-sm transition">
            Xem trước Pre-final
          </button>
        </div>
      </div>
// ... existing code ...
  const actionsEl = document.getElementById('sidebar-actions');
  if (actionsEl) {
    actionsEl.innerHTML = `
      <button onclick="openSubmittedModal('t1', true)" class="w-full text-left px-3 py-2 text-xs font-semibold rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-900 transition">
        Xem các bản dịch đã gửi
      </button>
      <button onclick="openSourceModal()" class="w-full text-left px-3 py-2 text-xs font-semibold rounded-xl border border-sky-200 bg-sky-50/60 hover:bg-sky-100 text-sky-900 transition">
        Quản lý mục gốc (EN)
      </button>
// ... existing code ...
