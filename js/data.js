(function (global) {
  "use strict";

  const SUBJECT_PALETTE = [
    { id: "clay", label: "Clay Terracotta", color: "#c06244", bg: "#fcede7" },
    { id: "fjord", label: "Fjord Teal", color: "#447885", bg: "#e6f2f5" },
    { id: "saffron", label: "Warm Saffron", color: "#c49033", bg: "#fbf3e1" },
    { id: "eucalyptus", label: "Eucalyptus", color: "#488565", bg: "#e5f3eb" },
    { id: "plum", label: "Muted Berry", color: "#8c5674", bg: "#f5eaf0" },
    { id: "slate", label: "Indigo Slate", color: "#54679c", bg: "#eaedf7" }
  ];

  const SLOTS = [
    { id: "morning", label: "Morning", time: "08:30" },
    { id: "afternoon", label: "Afternoon", time: "14:00" },
    { id: "evening", label: "Evening", time: "19:00" }
  ];

  function toISODate(date = new Date()) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function addDays(base = new Date(), days = 0) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    d.setDate(d.getDate() + days);
    return toISODate(d);
  }

  function parseISODate(str) {
    if (!str || typeof str !== "string") return null;
    const p = str.split("-").map(Number);
    if (p.length !== 3 || p.some(Number.isNaN)) return null;
    return new Date(p[0], p[1] - 1, p[2]);
  }

  function dayDiff(str, base = new Date()) {
    const target = parseISODate(str);
    if (!target) return null;
    const today = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    return Math.round((target.getTime() - today.getTime()) / 86400000);
  }

  function uid(prefix = "rg") {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function createSeedState(baseDate = new Date()) {
    const subjects = [
      {
        id: "sub_algo",
        name: "Algorithms",
        examDate: addDays(baseDate, 6),
        topicsDone: 4,
        topicsTotal: 8,
        confidence: 2,
        credits: 4,
        color: "#c06244",
        bg: "#fcede7"
      },
      {
        id: "sub_dbms",
        name: "Database Systems",
        examDate: addDays(baseDate, 10),
        topicsDone: 5,
        topicsTotal: 7,
        confidence: 4,
        credits: 4,
        color: "#447885",
        bg: "#e6f2f5"
      },
      {
        id: "sub_os",
        name: "Operating Systems",
        examDate: addDays(baseDate, 14),
        topicsDone: 3,
        topicsTotal: 7,
        confidence: 3,
        credits: 3,
        color: "#c49033",
        bg: "#fbf3e1"
      },
      {
        id: "sub_cn",
        name: "Computer Networks",
        examDate: addDays(baseDate, 18),
        topicsDone: 5,
        topicsTotal: 6,
        confidence: 4,
        credits: 3,
        color: "#488565",
        bg: "#e5f3eb"
      }
    ];

    const recallTopics = [
      {
        id: "rt_1",
        subjectId: "sub_algo",
        title: "Master Theorem & Recurrence Trees",
        cue: "State the three cases of T(n) = aT(n/b) + f(n) and give one example where Case 2 applies.",
        intervalDays: 1,
        ease: 2.1,
        reps: 1,
        lastReviewed: addDays(baseDate, -2),
        nextReview: addDays(baseDate, 0)
      },
      {
        id: "rt_2",
        subjectId: "sub_algo",
        title: "Dijkstra vs Bellman-Ford Complexity",
        cue: "Why does Dijkstra fail with negative-weight edges, and what is Bellman-Ford's worst-case runtime?",
        intervalDays: 2,
        ease: 2.2,
        reps: 2,
        lastReviewed: addDays(baseDate, -2),
        nextReview: addDays(baseDate, 0)
      },
      {
        id: "rt_3",
        subjectId: "sub_os",
        title: "Banker's Algorithm Safety Check",
        cue: "Walk through Need = Max − Allocation and explain why finding one safe sequence prevents deadlock.",
        intervalDays: 3,
        ease: 2.3,
        reps: 2,
        lastReviewed: addDays(baseDate, -3),
        nextReview: addDays(baseDate, 0)
      },
      {
        id: "rt_4",
        subjectId: "sub_dbms",
        title: "BCNF vs 3NF Decomposition",
        cue: "When can a schema satisfy 3NF without being in BCNF, and which property might BCNF sacrifice?",
        intervalDays: 5,
        ease: 2.5,
        reps: 3,
        lastReviewed: addDays(baseDate, -4),
        nextReview: addDays(baseDate, 1)
      },
      {
        id: "rt_5",
        subjectId: "sub_cn",
        title: "TCP Slow Start & Congestion Avoidance",
        cue: "Compare how cwnd grows before and after reaching ssthresh, and what happens on triple duplicate ACK.",
        intervalDays: 7,
        ease: 2.6,
        reps: 4,
        lastReviewed: addDays(baseDate, -3),
        nextReview: addDays(baseDate, 4)
      }
    ];

    const blocks = [
      {
        id: "bk_1",
        subjectId: "sub_algo",
        title: "Dynamic Programming — Knapsack & LCS",
        date: addDays(baseDate, -1),
        slot: "morning",
        duration: 60,
        completed: true
      },
      {
        id: "bk_2",
        subjectId: "sub_dbms",
        title: "Indexing & B+ Tree Node Splits",
        date: addDays(baseDate, -1),
        slot: "evening",
        duration: 60,
        completed: true
      },
      {
        id: "bk_3",
        subjectId: "sub_algo",
        title: "Greedy vs DP Practice Set",
        date: addDays(baseDate, 0),
        slot: "morning",
        duration: 60,
        completed: true
      },
      {
        id: "bk_4",
        subjectId: "sub_os",
        title: "Deadlock Recovery & Banker's Algo",
        date: addDays(baseDate, 0),
        slot: "evening",
        duration: 60,
        completed: false
      },
      {
        id: "bk_5",
        subjectId: "sub_dbms",
        title: "ACID Transactions & Serializability",
        date: addDays(baseDate, 1),
        slot: "morning",
        duration: 60,
        completed: false
      },
      {
        id: "bk_6",
        subjectId: "sub_algo",
        title: "Graph Shortest Paths Timed Drill",
        date: addDays(baseDate, 1),
        slot: "afternoon",
        duration: 60,
        completed: false
      },
      {
        id: "bk_7",
        subjectId: "sub_cn",
        title: "CIDR Subnetting & Routing Tables",
        date: addDays(baseDate, 2),
        slot: "afternoon",
        duration: 45,
        completed: false
      },
      {
        id: "bk_8",
        subjectId: "sub_os",
        title: "Virtual Memory & LRU Page Faults",
        date: addDays(baseDate, 3),
        slot: "morning",
        duration: 60,
        completed: false
      }
    ];

    return {
      version: 2,
      subjects,
      recallTopics,
      blocks
    };
  }

  /**
   * Transparent Exam Readiness Score (0–100):
   *   50% syllabus completion + 30% confidence (1..5) + 20% recall consistency
   */
  function computeReadiness(subject, recallTopics = []) {
    const sylRatio = subject.topicsTotal > 0 ? Math.min(1, subject.topicsDone / subject.topicsTotal) : 0;
    const confRatio = Math.max(0, Math.min(1, (subject.confidence || 3) / 5));
    const subTopics = recallTopics.filter((t) => t.subjectId === subject.id);
    const recallRatio = subTopics.length
      ? subTopics.reduce((acc, t) => acc + Math.min(1, (t.reps || 0) / 4), 0) / subTopics.length
      : confRatio * 0.7;
    return Math.round(sylRatio * 50 + confRatio * 30 + recallRatio * 20);
  }

  /**
   * Estimated forgetting-curve retention: R = exp(-elapsedDays / stability)
   * stability scales with intervalDays & ease factor.
   */
  function estimateRetention(topic, baseDate = new Date()) {
    const last = topic.lastReviewed ? parseISODate(topic.lastReviewed) : null;
    if (!last) return 55;
    const elapsed = Math.max(0, Math.round((new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate()).getTime() - last.getTime()) / 86400000));
    const stability = Math.max(1.5, (topic.intervalDays || 1) * ((topic.ease || 2.2) / 1.4));
    const r = Math.exp(-elapsed / stability);
    return Math.max(12, Math.min(99, Math.round(r * 100)));
  }

  /**
   * SM-2 inspired spaced-repetition review update.
   * quality: "again" | "hard" | "good" | "easy"
   */
  function applyRecallReview(topic, quality, baseDate = new Date()) {
    const prevInt = Math.max(1, topic.intervalDays || 1);
    let ease = topic.ease || 2.2;
    let reps = topic.reps || 0;
    let nextInt = 1;

    if (quality === "again") {
      reps = 0;
      ease = Math.max(1.3, ease - 0.25);
      nextInt = 1;
    } else if (quality === "hard") {
      reps += 1;
      ease = Math.max(1.3, ease - 0.1);
      nextInt = Math.max(1, Math.round(prevInt * 1.2));
    } else if (quality === "easy") {
      reps += 1;
      ease = Math.min(3.2, ease + 0.15);
      nextInt = reps === 1 ? 4 : Math.max(3, Math.round(prevInt * ease * 1.25));
    } else {
      // good
      reps += 1;
      nextInt = reps === 1 ? 2 : reps === 2 ? 5 : Math.max(2, Math.round(prevInt * ease));
    }

    return {
      ...topic,
      intervalDays: nextInt,
      ease: Number(ease.toFixed(2)),
      reps,
      lastReviewed: toISODate(baseDate),
      nextReview: addDays(baseDate, nextInt)
    };
  }

  /**
   * Adaptive Interleaved Auto-Planner:
   * Weights each subject by exam proximity, syllabus gap, and low confidence,
   * then fills the next 7 days avoiding back-to-back identical subjects.
   */
  function generateWeeklyPlan(doc, { blocksPerDay = 2, duration = 60, replaceOpen = true, baseDate = new Date() } = {}) {
    const subjects = doc.subjects || [];
    if (!subjects.length) return doc.blocks || [];

    const today = toISODate(baseDate);
    const preserved = replaceOpen
      ? (doc.blocks || []).filter((b) => b.completed || b.date < today)
      : (doc.blocks || []).slice();

    const weights = subjects.map((s) => {
      const daysLeft = Math.max(1, dayDiff(s.examDate, baseDate) ?? 20);
      const urgency = 18 / Math.max(3, daysLeft);
      const gap = s.topicsTotal > 0 ? Math.max(0.1, 1 - s.topicsDone / s.topicsTotal) : 0.4;
      const confNeed = (6 - Math.max(1, Math.min(5, s.confidence || 3))) / 5;
      const weight = urgency * 2.2 + gap * 1.8 + confNeed * 1.6;
      return { subject: s, weight, assigned: 0 };
    });

    const totalWeight = weights.reduce((a, w) => a + w.weight, 0);
    const totalSlots = 7 * Math.max(1, Math.min(3, blocksPerDay));
    const slotOrder = blocksPerDay === 1 ? ["afternoon"] : blocksPerDay === 2 ? ["morning", "evening"] : ["morning", "afternoon", "evening"];

    const studyPrompts = [
      "Core concept summary & active recall",
      "Timed past-paper problem drill",
      "Weak-spot review & error log",
      "Flashcards & formula checkpoint",
      "Full chapter synthesis notes"
    ];

    const generated = [];
    let lastSubId = null;

    for (let d = 0; d < 7; d++) {
      const dateStr = addDays(baseDate, d);
      for (const slot of slotOrder) {
        if (preserved.some((b) => b.date === dateStr && b.slot === slot)) continue;

        // Pick subject most behind its target share, avoiding immediate repeat if possible
        const scored = weights
          .map((w) => {
            const targetShare = (w.weight / totalWeight) * totalSlots;
            const deficit = targetShare - w.assigned;
            const repeatPenalty = w.subject.id === lastSubId && weights.length > 1 ? 0.65 : 0;
            return { w, score: deficit - repeatPenalty };
          })
          .sort((a, b) => b.score - a.score);

        const chosen = scored[0].w;
        chosen.assigned += 1;
        lastSubId = chosen.subject.id;

        generated.push({
          id: uid("bk"),
          subjectId: chosen.subject.id,
          title: `${chosen.subject.name}: ${studyPrompts[(chosen.assigned - 1) % studyPrompts.length]}`,
          date: dateStr,
          slot,
          duration: Number(duration) || 60,
          completed: false,
          autoPlanned: true
        });
      }
    }

    return [...preserved, ...generated];
  }

  function buildICS(doc) {
    const subMap = new Map((doc.subjects || []).map((s) => [s.id, s]));
    const esc = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,");
    const slotTime = { morning: "083000", afternoon: "140000", evening: "190000" };
    const slotEnd = { morning: "093000", afternoon: "150000", evening: "200000" };
    const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//RecallGrid//Smart Study Planner//EN",
      "CALSCALE:GREGORIAN"
    ];

    (doc.blocks || []).forEach((b) => {
      if (!b.date) return;
      const dClean = b.date.replace(/-/g, "");
      const sub = subMap.get(b.subjectId);
      const tStart = slotTime[b.slot] || "090000";
      const tEnd = slotEnd[b.slot] || "100000";
      lines.push("BEGIN:VEVENT");
      lines.push(`UID:${b.id}@recallgrid.app`);
      lines.push(`DTSTAMP:${stamp}`);
      lines.push(`DTSTART:${dClean}T${tStart}`);
      lines.push(`DTEND:${dClean}T${tEnd}`);
      lines.push(`SUMMARY:${esc(sub ? `[${sub.name}] ${b.title}` : b.title)}`);
      lines.push("END:VEVENT");
    });

    (doc.subjects || []).forEach((s) => {
      if (!s.examDate) return;
      const dClean = s.examDate.replace(/-/g, "");
      lines.push("BEGIN:VEVENT");
      lines.push(`UID:exam_${s.id}@recallgrid.app`);
      lines.push(`DTSTAMP:${stamp}`);
      lines.push(`DTSTART;VALUE=DATE:${dClean}`);
      lines.push(`SUMMARY:${esc(`EXAM: ${s.name}`)}`);
      lines.push("PRIORITY:1");
      lines.push("END:VEVENT");
    });

    lines.push("END:VCALENDAR");
    return lines.join("\r\n");
  }

  global.RGRID = global.RGRID || {};
  global.RGRID.data = {
    SUBJECT_PALETTE,
    SLOTS,
    toISODate,
    addDays,
    parseISODate,
    dayDiff,
    uid,
    createSeedState,
    computeReadiness,
    estimateRetention,
    applyRecallReview,
    generateWeeklyPlan,
    buildICS
  };
})(typeof window !== "undefined" ? window : globalThis);
