(function () {
  "use strict";

  const { icon } = window.RGRID;
  const {
    SUBJECT_PALETTE,
    SLOTS,
    toISODate,
    addDays,
    parseISODate,
    dayDiff,
    uid,
    computeReadiness,
    estimateRetention,
    applyRecallReview,
    generateWeeklyPlan,
    buildICS
  } = window.RGRID.data;
  const store = window.RGRID.store;

  const state = {
    doc: store.load(),
    view: "week",
    selectedColor: SUBJECT_PALETTE[0],
    editingBlockId: null
  };

  const $ = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  function subjectById(id) {
    return (
      state.doc.subjects.find((s) => s.id === id) || {
        id: "sub_fallback",
        name: "General",
        color: "#c06244",
        bg: "#fcede7"
      }
    );
  }

  function persist() {
    store.save(state.doc);
  }

  function toast(msg) {
    const region = $("toast-region");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    region.appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  function hydrateIcons() {
    $("brand-badge").innerHTML = icon("brand");
    ["btn-close-block", "btn-close-subject", "btn-close-topic", "btn-close-autoplan"].forEach(
      (id) => ($(id).innerHTML = icon("close"))
    );
    document.querySelectorAll("[data-icon]").forEach((el) => {
      el.innerHTML = icon(el.dataset.icon);
    });
  }

  function setView(v) {
    const valid = ["week", "recall", "exams", "insights"];
    state.view = valid.includes(v) ? v : "week";
    document.querySelectorAll(".rg-tab[data-view]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.view === state.view);
    });
    valid.forEach((name) => {
      $(`view-${name}`).classList.toggle("is-hidden", name !== state.view);
    });
    window.location.hash = state.view;
    render();
  }

  function renderRibbon() {
    const subs = state.doc.subjects;
    const avgReady = subs.length
      ? Math.round(
          subs.reduce((a, s) => a + computeReadiness(s, state.doc.recallTopics), 0) / subs.length
        )
      : 0;
    $("stat-readiness").textContent = `${avgReady}%`;
    $("stat-readiness-sub").textContent = `Across ${subs.length} subject${subs.length === 1 ? "" : "s"}`;

    const upcomingExams = subs
      .filter((s) => s.examDate && (dayDiff(s.examDate) ?? -1) >= 0)
      .sort((a, b) => a.examDate.localeCompare(b.examDate));
    if (upcomingExams.length) {
      const next = upcomingExams[0];
      const d = dayDiff(next.examDate);
      $("stat-next-exam").textContent = d === 0 ? "Today" : `${d} day${d === 1 ? "" : "s"}`;
      $("stat-next-exam-sub").textContent = next.name;
    } else {
      $("stat-next-exam").textContent = "—";
      $("stat-next-exam-sub").textContent = "No upcoming exam dates";
    }

    const dueRecall = state.doc.recallTopics.filter((t) => (dayDiff(t.nextReview) ?? 99) <= 0).length;
    $("stat-recall-due").textContent = String(dueRecall);
    $("due-recall-pill").textContent = String(dueRecall);

    const today = new Date();
    const weekKeys = new Set(Array.from({ length: 7 }, (_, i) => addDays(today, i)));
    const weekBlocks = state.doc.blocks.filter((b) => weekKeys.has(b.date));
    const totalMins = weekBlocks.reduce((a, b) => a + (b.duration || 60), 0);
    const doneBlocks = weekBlocks.filter((b) => b.completed).length;
    $("stat-week-hours").textContent = `${(totalMins / 60).toFixed(totalMins % 60 ? 1 : 0)}h`;
    $("stat-week-done").textContent = `${doneBlocks} of ${weekBlocks.length} blocks done`;
  }

  function render() {
    renderRibbon();
    if (state.view === "week") renderWeek();
    else if (state.view === "recall") renderRecall();
    else if (state.view === "exams") renderExams();
    else renderInsights();
  }

  /* ============================================
     VIEW 1: WEEKLY TIME-BLOCK GRID
     ============================================ */
  function renderWeek() {
    const el = $("view-week");
    const now = new Date();
    const days = Array.from({ length: 7 }, (_, i) => {
      const iso = addDays(now, i);
      const d = parseISODate(iso);
      return {
        iso,
        dayName: d.toLocaleDateString(undefined, { weekday: "short" }),
        dateNum: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        isToday: i === 0
      };
    });

    el.innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>7-Day Interleaved Study Grid</h2>
            <p>Click any block to mark studied or edit · Hover an empty cell to add a session</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-soft btn-sm" id="week-add-block">${icon("plus")} Add Session</button>
            <button type="button" class="btn btn-clay btn-sm" id="week-auto-plan">${icon("sparkles")} Re-Balance Week</button>
          </div>
        </div>

        <div class="week-grid-wrap">
          <div class="week-grid">
            <div class="wg-corner">Slot</div>
            ${days
              .map(
                (d) => `<div class="wg-day-head ${d.isToday ? "is-today" : ""}">
                  <strong>${d.isToday ? "Today" : d.dayName}</strong>
                  <span>${d.dateNum}</span>
                </div>`
              )
              .join("")}

            ${SLOTS.map(
              (slot) => `
                <div class="wg-slot-label">
                  <strong>${slot.label}</strong>
                  <span>${slot.time}</span>
                </div>
                ${days
                  .map((d) => {
                    const cellBlocks = state.doc.blocks.filter(
                      (b) => b.date === d.iso && b.slot === slot.id
                    );
                    return `<div class="wg-cell ${d.isToday ? "is-today" : ""}">
                      ${cellBlocks
                        .map((b) => {
                          const s = subjectById(b.subjectId);
                          return `<div class="study-block ${b.completed ? "is-done" : ""}"
                                    style="background:${esc(s.bg)};border-left-color:${esc(s.color)}"
                                    data-edit-block="${esc(b.id)}">
                            <div class="study-block-top" style="color:${esc(s.color)}">
                              <span>${esc(s.name)}</span>
                              <span>${b.completed ? "✓" : `${b.duration || 60}m`}</span>
                            </div>
                            <div class="study-block-title">${esc(b.title)}</div>
                          </div>`;
                        })
                        .join("")}
                      <button type="button" class="cell-add-btn" data-new-block="${d.iso}|${slot.id}">+ Add</button>
                    </div>`;
                  })
                  .join("")}
              `
            ).join("")}
          </div>
        </div>
      </div>
    `;

    $("week-add-block").onclick = () => openBlockModal();
    $("week-auto-plan").onclick = () => $("autoplan-modal").classList.remove("is-hidden");
    el.querySelectorAll("[data-edit-block]").forEach((card) => {
      card.onclick = () => openBlockModal(card.dataset.editBlock);
    });
    el.querySelectorAll("[data-new-block]").forEach((btn) => {
      const [date, slot] = btn.dataset.newBlock.split("|");
      btn.onclick = () => openBlockModal(null, { date, slot });
    });
  }

  /* ============================================
     VIEW 2: SPACED REPETITION QUEUE (SM-2)
     ============================================ */
  function miniCurveSVG(topic) {
    const stability = Math.max(1.5, (topic.intervalDays || 1) * ((topic.ease || 2.2) / 1.4));
    const pts = [];
    for (let x = 0; x <= 10; x++) {
      const days = (x / 10) * Math.max(7, (topic.intervalDays || 1) * 2.4);
      const y = 34 - Math.exp(-days / stability) * 28;
      pts.push(`${(x * 16).toFixed(1)},${y.toFixed(1)}`);
    }
    return `<svg width="160" height="38" viewBox="0 0 160 38" aria-hidden="true">
      <line x1="0" y1="34" x2="160" y2="34" stroke="#e5d8cb" stroke-width="1"/>
      <polyline points="${pts.join(" ")}" fill="none" stroke="#447885" stroke-width="2" stroke-linecap="round"/>
    </svg>`;
  }

  function renderRecall() {
    const el = $("view-recall");
    const sorted = state.doc.recallTopics
      .slice()
      .sort((a, b) => (a.nextReview || "").localeCompare(b.nextReview || ""));

    el.innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Spaced-Repetition Recall Queue</h2>
            <p>Rate how easily you recalled each concept — intervals adapt using forgetting-curve decay</p>
          </div>
          <button type="button" class="btn btn-clay btn-sm" id="btn-add-topic">${icon("plus")} Add Topic</button>
        </div>

        <div class="recall-grid">
          ${sorted
            .map((t) => {
              const s = subjectById(t.subjectId);
              const dueIn = dayDiff(t.nextReview) ?? 0;
              const isDue = dueIn <= 0;
              const ret = estimateRetention(t);
              return `<article class="recall-card ${isDue ? "is-due" : ""}">
                <div class="recall-top">
                  <span class="badge" style="background:${esc(s.bg)};color:${esc(s.color)}">${esc(s.name)}</span>
                  <span class="mono" style="font-size:11px;color:${isDue ? "var(--clay)" : "var(--ink-muted)"};font-weight:600">
                    ${isDue ? "DUE NOW" : `In ${dueIn}d`} · int ${t.intervalDays}d
                  </span>
                </div>
                <h3>${esc(t.title)}</h3>
                ${t.cue ? `<p class="recall-cue">${esc(t.cue)}</p>` : ""}
                <div class="recall-curve-row">
                  ${miniCurveSVG(t)}
                  <div style="text-align:right">
                    <span class="retention-num" style="color:${ret < 55 ? "var(--danger)" : ret < 75 ? "var(--saffron)" : "var(--green)"}">${ret}% est.</span>
                    <div style="font-size:10.5px;color:var(--ink-muted)">retention · ${t.reps || 0} reps</div>
                  </div>
                </div>
                <div class="rate-row">
                  <button type="button" class="rate-btn rate-btn--again" data-rate="${esc(t.id)}|again">Again<span>1d</span></button>
                  <button type="button" class="rate-btn rate-btn--hard" data-rate="${esc(t.id)}|hard">Hard<span>×1.2</span></button>
                  <button type="button" class="rate-btn rate-btn--good" data-rate="${esc(t.id)}|good">Good<span>next</span></button>
                  <button type="button" class="rate-btn rate-btn--easy" data-rate="${esc(t.id)}|easy">Easy<span>skip</span></button>
                </div>
                <div style="display:flex;justify-content:flex-end">
                  <button type="button" class="icon-btn" data-del-topic="${esc(t.id)}" title="Delete topic">${icon("trash")}</button>
                </div>
              </article>`;
            })
            .join("")}
        </div>
      </div>
    `;

    $("btn-add-topic").onclick = () => {
      syncSubjectSelects();
      $("topic-modal").classList.remove("is-hidden");
    };
    el.querySelectorAll("[data-rate]").forEach((btn) => {
      btn.onclick = () => {
        const [id, quality] = btn.dataset.rate.split("|");
        const idx = state.doc.recallTopics.findIndex((x) => x.id === id);
        if (idx === -1) return;
        const updated = applyRecallReview(state.doc.recallTopics[idx], quality);
        state.doc.recallTopics[idx] = updated;
        persist();
        toast(`Scheduled next review in ${updated.intervalDays} day(s) (${quality}).`);
        render();
      };
    });
    el.querySelectorAll("[data-del-topic]").forEach((btn) => {
      btn.onclick = () => {
        state.doc.recallTopics = state.doc.recallTopics.filter((x) => x.id !== btn.dataset.delTopic);
        persist();
        render();
      };
    });
  }

  /* ============================================
     VIEW 3: SUBJECTS & EXAMS
     ============================================ */
  function renderExams() {
    const el = $("view-exams");
    el.innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Subjects & Exam Readiness</h2>
            <p>Readiness formula: 50% syllabus progress + 30% confidence + 20% recall consistency</p>
          </div>
          <button type="button" class="btn btn-clay btn-sm" id="btn-add-subject">${icon("plus")} Add Subject</button>
        </div>

        <div class="subjects-grid">
          ${state.doc.subjects
            .map((s) => {
              const ready = computeReadiness(s, state.doc.recallTopics);
              const daysLeft = dayDiff(s.examDate);
              const needsAttention = daysLeft !== null && daysLeft <= 10 && ready < 65;
              return `<article class="subject-card">
                <div class="subject-card-top">
                  <div>
                    <span class="badge" style="background:${esc(s.bg)};color:${esc(s.color)}">${s.credits || 3} credits · ${daysLeft === null ? "No date" : daysLeft < 0 ? "Passed" : daysLeft === 0 ? "Exam Today" : `${daysLeft}d left`}</span>
                    <h3>${esc(s.name)}</h3>
                  </div>
                  <button type="button" class="icon-btn" data-edit-subject="${esc(s.id)}" title="Edit subject">${icon("edit")}</button>
                </div>

                <div style="display:flex;justify-content:space-between;align-items:baseline">
                  <span style="font-size:12px;color:var(--ink-muted)">Exam Readiness</span>
                  <strong class="mono" style="font-size:18px;color:${esc(s.color)}">${ready}%</strong>
                </div>
                <div class="readiness-bar">
                  <div class="readiness-fill" style="width:${ready}%;background:${esc(s.color)}"></div>
                </div>
                ${needsAttention ? `<span class="warn-pill">${icon("alert")} Needs extra blocks before exam</span>` : ""}

                <div class="subject-sliders">
                  <div class="slider-line">
                    <span>Chapters: <strong class="mono">${s.topicsDone}/${s.topicsTotal}</strong></span>
                    <div class="btn-row" style="gap:4px">
                      <button type="button" class="step-btn" data-ch-step="${esc(s.id)}|-1">−</button>
                      <button type="button" class="step-btn" data-ch-step="${esc(s.id)}|1">+</button>
                    </div>
                  </div>
                  <div class="slider-line">
                    <span>Confidence: <strong class="mono">${s.confidence}/5</strong></span>
                    <input type="range" min="1" max="5" step="1" value="${s.confidence}" data-conf-slide="${esc(s.id)}" />
                  </div>
                </div>
              </article>`;
            })
            .join("")}
        </div>
      </div>
    `;

    $("btn-add-subject").onclick = () => openSubjectModal();
    el.querySelectorAll("[data-edit-subject]").forEach((b) => {
      b.onclick = () => openSubjectModal(b.dataset.editSubject);
    });
    el.querySelectorAll("[data-ch-step]").forEach((b) => {
      b.onclick = () => {
        const [id, delta] = b.dataset.chStep.split("|");
        const s = state.doc.subjects.find((x) => x.id === id);
        if (!s) return;
        s.topicsDone = Math.max(0, Math.min(s.topicsTotal, s.topicsDone + Number(delta)));
        persist();
        render();
      };
    });
    el.querySelectorAll("[data-conf-slide]").forEach((r) => {
      r.onchange = () => {
        const s = state.doc.subjects.find((x) => x.id === r.dataset.confSlide);
        if (s) {
          s.confidence = Number(r.value);
          persist();
          render();
        }
      };
    });
  }

  /* ============================================
     VIEW 4: INSIGHTS & PORTABILITY
     ============================================ */
  function renderInsights() {
    const el = $("view-insights");
    const now = new Date();
    const days = Array.from({ length: 7 }, (_, i) => {
      const iso = addDays(now, i);
      const d = parseISODate(iso);
      const dayBlocks = state.doc.blocks.filter((b) => b.date === iso);
      return {
        label: d.toLocaleDateString(undefined, { weekday: "short" }),
        planned: dayBlocks.reduce((a, b) => a + (b.duration || 60), 0) / 60,
        done: dayBlocks.filter((b) => b.completed).reduce((a, b) => a + (b.duration || 60), 0) / 60
      };
    });
    const maxHrs = Math.max(2, ...days.map((d) => d.planned));

    // Rule-based honest study advisor
    const tips = [];
    state.doc.subjects.forEach((s) => {
      const r = computeReadiness(s, state.doc.recallTopics);
      const d = dayDiff(s.examDate);
      if (d !== null && d >= 0 && d <= 10 && r < 65) {
        tips.push({
          title: `Prioritize ${s.name} (${d}d until exam)`,
          body: `Readiness is ${r}% with ${s.topicsTotal - s.topicsDone} chapter(s) left. Run Auto-Plan to allocate extra interleaved sessions.`
        });
      }
    });
    const dueRecall = state.doc.recallTopics.filter((t) => (dayDiff(t.nextReview) ?? 99) <= 0).length;
    if (dueRecall > 0) {
      tips.push({
        title: `${dueRecall} spaced-recall card(s) ready today`,
        body: "Clearing short active-recall cards before reading new chapters improves long-term retention significantly."
      });
    }
    if (!tips.length) {
      tips.push({
        title: "Balanced week ahead",
        body: "All exams have comfortable readiness margins right now. Keep intervals steady and take one full rest slot."
      });
    }

    el.innerHTML = `
      <div class="insights-grid">
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>Next 7 Days: Planned vs Completed Hours</h2>
              <p>Keep daily load sustainable to prevent cramming fatigue</p>
            </div>
          </div>
          <svg viewBox="0 0 520 215" style="width:100%;height:auto;display:block" role="img" aria-label="Weekly study hours chart">
            ${[0, 0.5, 1]
              .map((f) => {
                const y = 165 - f * 125;
                return `<line x1="38" y1="${y}" x2="500" y2="${y}" stroke="#ece2d7" stroke-width="1"/>
                        <text x="32" y="${y + 4}" text-anchor="end" font-size="10" fill="#8c7a6e" font-family="JetBrains Mono, monospace">${(maxHrs * f).toFixed(1)}h</text>`;
              })
              .join("")}
            ${days
              .map((d, i) => {
                const x = 56 + i * 64;
                const hPlan = (d.planned / maxHrs) * 125;
                const hDone = (d.done / maxHrs) * 125;
                return `
                  <rect x="${x}" y="${165 - hPlan}" width="20" height="${Math.max(2, hPlan)}" rx="5" fill="#e6d1c6"/>
                  <rect x="${x + 22}" y="${165 - hDone}" width="20" height="${Math.max(2, hDone)}" rx="5" fill="#c06244"/>
                  <text x="${x + 21}" y="186" text-anchor="middle" font-size="11" fill="#615046">${esc(d.label)}</text>
                  <text x="${x + 21}" y="200" text-anchor="middle" font-size="9.5" fill="#8c7a6e" font-family="JetBrains Mono, monospace">${d.planned.toFixed(1)}h</text>
                `;
              })
              .join("")}
          </svg>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>Study Advisor</h2>
              <p>Rule-based nudges from your real exam & recall metrics</p>
            </div>
          </div>
          <div class="advisor-list">
            ${tips.map((t) => `<div class="advisor-item"><strong>${esc(t.title)}</strong>${esc(t.body)}</div>`).join("")}
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Export & Backup</h2>
            <p>All data stays privately in your browser's localStorage</p>
          </div>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-clay btn-sm" id="ins-ics">${icon("download")} Export Schedule (.ics)</button>
          <button type="button" class="btn btn-soft btn-sm" id="ins-json">${icon("download")} Download JSON Backup</button>
          <button type="button" class="btn btn-ghost btn-sm" id="ins-import">${icon("upload")} Restore JSON</button>
          <button type="button" class="btn btn-danger-ghost btn-sm" id="ins-reset">Reset Sample Data</button>
        </div>
      </div>
    `;

    $("ins-ics").onclick = exportICS;
    $("ins-json").onclick = () => {
      store.download(JSON.stringify(state.doc, null, 2), `recallgrid-backup-${toISODate()}.json`, "application/json");
      toast("Downloaded JSON backup.");
    };
    $("ins-import").onclick = () => $("import-json-input").click();
    $("ins-reset").onclick = () => {
      if (confirm("Reset RecallGrid back to the sample exam semester?")) {
        state.doc = window.RGRID.data.createSeedState();
        persist();
        render();
        toast("Reset to sample study plan.");
      }
    };
  }

  /* ============================================
     MODALS & EXPORTS
     ============================================ */
  function syncSubjectSelects() {
    const opts = state.doc.subjects
      .map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`)
      .join("");
    $("block-subject").innerHTML = opts;
    $("topic-subject").innerHTML = opts;
  }

  function openBlockModal(id = null, defaults = {}) {
    syncSubjectSelects();
    state.editingBlockId = id;
    const b = id ? state.doc.blocks.find((x) => x.id === id) : null;
    $("block-modal-title").textContent = b ? "Edit Study Session" : "Schedule Study Session";
    $("block-id").value = b ? b.id : "";
    $("block-title").value = b ? b.title : "";
    $("block-subject").value = b ? b.subjectId : state.doc.subjects[0]?.id || "";
    $("block-slot").value = b ? b.slot : defaults.slot || "morning";
    $("block-date").value = b ? b.date : defaults.date || toISODate();
    $("block-duration").value = String(b ? b.duration || 60 : 60);
    $("block-completed").checked = Boolean(b?.completed);
    $("btn-delete-block").classList.toggle("is-hidden", !b);
    $("block-modal").classList.remove("is-hidden");
  }

  function openSubjectModal(id = null) {
    const s = id ? state.doc.subjects.find((x) => x.id === id) : null;
    $("subject-modal-title").textContent = s ? "Edit Subject" : "Add Subject";
    $("subject-id").value = s ? s.id : "";
    $("subject-name").value = s ? s.name : "";
    $("subject-exam-date").value = s ? s.examDate : addDays(new Date(), 12);
    $("subject-topics-done").value = s ? s.topicsDone : 0;
    $("subject-topics-total").value = s ? s.topicsTotal : 6;
    $("subject-confidence").value = String(s ? s.confidence : 3);
    $("subject-credits").value = s ? s.credits || 3 : 3;
    $("btn-delete-subject").classList.toggle("is-hidden", !s || state.doc.subjects.length <= 1);
    state.selectedColor = SUBJECT_PALETTE.find((p) => p.color === s?.color) || SUBJECT_PALETTE[0];
    renderSwatches();
    $("subject-modal").classList.remove("is-hidden");
  }

  function renderSwatches() {
    const row = $("subject-swatches");
    row.innerHTML = SUBJECT_PALETTE.map(
      (p) => `<button type="button" class="swatch-btn ${state.selectedColor.id === p.id ? "is-selected" : ""}"
        style="background:${p.color}" data-sw="${p.id}" aria-label="${p.label}"></button>`
    ).join("");
    row.querySelectorAll("[data-sw]").forEach((btn) => {
      btn.onclick = () => {
        state.selectedColor = SUBJECT_PALETTE.find((p) => p.id === btn.dataset.sw) || SUBJECT_PALETTE[0];
        renderSwatches();
      };
    });
  }

  function exportICS() {
    store.download(buildICS(state.doc), `recallgrid-schedule-${toISODate()}.ics`, "text/calendar;charset=utf-8");
    toast("Exported study schedule & exam dates (.ics).");
  }

  function bindGlobal() {
    document.querySelectorAll(".rg-tab[data-view]").forEach((btn) => {
      btn.onclick = () => setView(btn.dataset.view);
    });
    $("brand-link").onclick = (e) => { e.preventDefault(); setView("week"); };
    $("btn-auto-plan").onclick = () => $("autoplan-modal").classList.remove("is-hidden");
    $("btn-export-ics").onclick = exportICS;

    // Close modals
    const closeAll = () => {
      ["block-modal", "subject-modal", "topic-modal", "autoplan-modal"].forEach((id) =>
        $(id).classList.add("is-hidden")
      );
    };
    ["btn-close-block", "btn-cancel-block", "btn-close-subject", "btn-cancel-subject", "btn-close-topic", "btn-cancel-topic", "btn-close-autoplan", "btn-cancel-autoplan"].forEach(
      (id) => ($(id).onclick = closeAll)
    );

    // Block form
    $("block-form").onsubmit = (e) => {
      e.preventDefault();
      const title = $("block-title").value.trim();
      const date = $("block-date").value;
      if (!title || !date) return;
      const payload = {
        title,
        subjectId: $("block-subject").value,
        slot: $("block-slot").value,
        date,
        duration: Number($("block-duration").value) || 60,
        completed: $("block-completed").checked
      };
      if (state.editingBlockId) {
        const idx = state.doc.blocks.findIndex((b) => b.id === state.editingBlockId);
        if (idx !== -1) state.doc.blocks[idx] = { ...state.doc.blocks[idx], ...payload };
        toast("Updated study block.");
      } else {
        state.doc.blocks.push({ id: uid("bk"), ...payload });
        toast("Added study session.");
      }
      persist();
      closeAll();
      render();
    };
    $("btn-delete-block").onclick = () => {
      if (!state.editingBlockId) return;
      state.doc.blocks = state.doc.blocks.filter((b) => b.id !== state.editingBlockId);
      persist();
      closeAll();
      render();
      toast("Removed study block.");
    };

    // Subject form
    $("subject-form").onsubmit = (e) => {
      e.preventDefault();
      const name = $("subject-name").value.trim();
      const examDate = $("subject-exam-date").value;
      if (!name || !examDate) return;
      const existingId = $("subject-id").value;
      const total = Math.max(1, Number($("subject-topics-total").value) || 6);
      const done = Math.max(0, Math.min(total, Number($("subject-topics-done").value) || 0));
      const payload = {
        name,
        examDate,
        topicsDone: done,
        topicsTotal: total,
        confidence: Number($("subject-confidence").value) || 3,
        credits: Math.max(1, Number($("subject-credits").value) || 3),
        color: state.selectedColor.color,
        bg: state.selectedColor.bg
      };
      if (existingId) {
        const idx = state.doc.subjects.findIndex((s) => s.id === existingId);
        if (idx !== -1) state.doc.subjects[idx] = { ...state.doc.subjects[idx], ...payload };
        toast(`Updated ${name}.`);
      } else {
        state.doc.subjects.push({ id: uid("sub"), ...payload });
        toast(`Added ${name}.`);
      }
      persist();
      closeAll();
      render();
    };
    $("btn-delete-subject").onclick = () => {
      const id = $("subject-id").value;
      if (!id || state.doc.subjects.length <= 1) return;
      state.doc.subjects = state.doc.subjects.filter((s) => s.id !== id);
      state.doc.blocks = state.doc.blocks.filter((b) => b.subjectId !== id);
      state.doc.recallTopics = state.doc.recallTopics.filter((t) => t.subjectId !== id);
      persist();
      closeAll();
      render();
      toast("Subject removed.");
    };

    // Recall topic form
    $("topic-form").onsubmit = (e) => {
      e.preventDefault();
      const title = $("topic-title").value.trim();
      if (!title) return;
      const delay = Number($("topic-interval").value) || 0;
      state.doc.recallTopics.push({
        id: uid("rt"),
        subjectId: $("topic-subject").value,
        title,
        cue: $("topic-cue").value.trim(),
        intervalDays: Math.max(1, delay || 1),
        ease: 2.2,
        reps: 0,
        lastReviewed: null,
        nextReview: addDays(new Date(), delay)
      });
      $("topic-form").reset();
      persist();
      closeAll();
      render();
      toast("Added recall topic.");
    };

    // Auto-plan form
    $("autoplan-form").onsubmit = (e) => {
      e.preventDefault();
      state.doc.blocks = generateWeeklyPlan(state.doc, {
        blocksPerDay: Number($("ap-blocks-day").value) || 2,
        duration: Number($("ap-duration").value) || 60,
        replaceOpen: $("ap-replace-open").checked
      });
      persist();
      closeAll();
      setView("week");
      toast("Generated adaptive interleaved study schedule!");
    };

    // JSON import
    $("import-json-input").onchange = (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (!parsed || !Array.isArray(parsed.subjects)) throw new Error("bad");
          state.doc = store.normalize(parsed);
          persist();
          render();
          toast("Backup restored.");
        } catch {
          toast("Invalid backup JSON file.");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    };

    // Legacy import
    $("btn-import-legacy").onclick = () => {
      const legacy = store.detectLegacy();
      if (legacy.length) {
        legacy.forEach((old) => {
          state.doc.recallTopics.push({
            id: uid("rt_mig"),
            subjectId: state.doc.subjects[0]?.id,
            title: old.topic,
            cue: `Imported from ${old.subject || "General"} (${old.priority || "medium"} priority).`,
            intervalDays: 1,
            ease: 2.2,
            reps: old.completed ? 2 : 0,
            lastReviewed: null,
            nextReview: toISODate()
          });
        });
        store.dismissLegacy();
        persist();
        $("legacy-banner").classList.add("is-hidden");
        render();
        toast(`Imported ${legacy.length} legacy topic(s).`);
      }
    };
    $("btn-dismiss-legacy").onclick = () => {
      store.dismissLegacy();
      $("legacy-banner").classList.add("is-hidden");
    };

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName);
      if (e.key === "Escape") { closeAll(); return; }
      if (typing) return;
      if (["1", "2", "3", "4"].includes(e.key)) {
        setView(["week", "recall", "exams", "insights"][Number(e.key) - 1]);
      } else if (e.key.toLowerCase() === "a") {
        $("autoplan-modal").classList.remove("is-hidden");
      }
    });
  }

  function init() {
    hydrateIcons();
    bindGlobal();
    const legacy = store.detectLegacy();
    if (legacy.length) {
      $("legacy-count").textContent = String(legacy.length);
      $("legacy-banner").classList.remove("is-hidden");
    }
    const h = window.location.hash.replace("#", "");
    if (["week", "recall", "exams", "insights"].includes(h)) setView(h);
    else render();
  }

  init();
})();
