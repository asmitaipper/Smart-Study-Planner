(function (global) {
  "use strict";

  const NAV = [
    { href: "index.html", id: "dashboard", label: "Dashboard" },
    { href: "schedule.html", id: "schedule", label: "Study Grid" },
    { href: "recall.html", id: "recall", label: "Recall Studio" },
    { href: "exams.html", id: "exams", label: "Subjects & Exams" },
    { href: "insights.html", id: "insights", label: "Insights & Export" }
  ];

  function toast(msg) {
    let reg = document.getElementById("rg-toasts");
    if (!reg) {
      reg = document.createElement("div"); reg.id = "rg-toasts"; reg.className = "toast-region";
      document.body.appendChild(reg);
    }
    const el = document.createElement("div"); el.className = "toast"; el.textContent = msg;
    reg.appendChild(el); setTimeout(() => el.remove(), 2900);
  }

  async function mount({ pageId, title, subtitle }) {
    await global.RGRID.auth.ensureSeed();
    const user = global.RGRID.auth.getSession();
    if (!user) { window.location.href = "login.html"; return null; }

    const doc = global.RGRID.store.load();
    const dueRecall = doc.recallTopics.filter((t) => (global.RGRID.data.dayDiff(t.nextReview) ?? 99) <= 0).length;

    const side = document.getElementById("shell-sidebar");
    if (side) {
      side.innerHTML = `
        <a href="index.html" class="rg-brand">
          <img src="assets/favicon.svg" alt="" width="34" height="34" />
          <div><strong>RecallGrid</strong><span>Adaptive Study Planner</span></div>
        </a>
        <nav class="rg-nav">
          <div class="rg-nav-label">Workspace</div>
          ${NAV.map((n) => `<a href="${n.href}" class="${n.id === pageId ? "is-active" : ""}">
            <span>${n.label}</span>
            ${n.id === "recall" && dueRecall ? `<span class="badge mono" style="background:var(--clay-soft);color:var(--clay);">${dueRecall}</span>` : ""}
          </a>`).join("")}
        </nav>
        <div class="rg-user">
          <div style="display:flex;align-items:center;gap:9px;">
            <span class="rg-avatar">${user.initials}</span>
            <div><strong style="display:block;font-size:13px;">${user.name}</strong><span style="font-size:11px;color:var(--clay);font-weight:600;">${user.semester}</span></div>
          </div>
          <button type="button" class="btn btn-ghost btn-sm btn-block" id="rg-logout">Sign Out</button>
        </div>
      `;
      document.getElementById("rg-logout").onclick = () => global.RGRID.auth.signOut();
    }

    const top = document.getElementById("shell-topbar");
    if (top) {
      top.innerHTML = `
        <div style="display:flex;align-items:center;gap:12px;">
          <button type="button" class="rg-mob-btn" id="rg-mob">☰ Menu</button>
          <div><h1>${title}</h1><p>${subtitle}</p></div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <a href="schedule.html" class="btn btn-soft btn-sm">Study Grid</a>
          <a href="recall.html" class="btn btn-clay btn-sm">Review (${dueRecall})</a>
        </div>
      `;
      document.getElementById("rg-mob").onclick = () => side.classList.toggle("is-open");
    }

    return { user, doc };
  }

  global.RGRID = global.RGRID || {};
  global.RGRID.shell = { toast, mount };
})(window);
