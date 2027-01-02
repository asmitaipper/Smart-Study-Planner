(function (global) {
  "use strict";

  const USERS_KEY = "recallgrid_users_v2";
  const SESSION_KEY = "recallgrid_session_v2";
  const DEMO = { email: "asmita@recallgrid.edu", password: "Study2027!" };

  function saltHex() {
    const a = new Uint8Array(10);
    if (global.crypto?.getRandomValues) global.crypto.getRandomValues(a);
    else for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
    return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function hashPw(pw, salt) {
    const txt = `${salt}:${pw}`;
    if (global.crypto?.subtle && typeof TextEncoder !== "undefined") {
      const buf = await global.crypto.subtle.digest("SHA-256", new TextEncoder().encode(txt));
      return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
    }
    let h = 2166136261;
    for (let i = 0; i < txt.length; i++) h = Math.imul(h ^ txt.charCodeAt(i), 16777619);
    return "fb_" + (h >>> 0).toString(16);
  }

  const getUsers = () => { try { return JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); } catch { return []; } };
  const saveUsers = (arr) => localStorage.setItem(USERS_KEY, JSON.stringify(arr));
  const initials = (n) => {
    const p = String(n || "ST").trim().split(/\s+/).filter(Boolean);
    return p.length >= 2 ? (p[0][0] + p[p.length - 1][0]).toUpperCase() : (p[0] || "ST").slice(0, 2).toUpperCase();
  };

  async function ensureSeed() {
    const users = getUsers();
    if (!users.some((u) => u.email === DEMO.email)) {
      const salt = saltHex();
      users.push({ id: "rg_asmita", name: "Asmita Ipper", email: DEMO.email, semester: "Spring 2027", salt, hash: await hashPw(DEMO.password, salt) });
      saveUsers(users);
    }
  }

  function getSession() {
    try {
      const s = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
      const u = s?.id && getUsers().find((x) => x.id === s.id);
      return u ? { id: u.id, name: u.name, email: u.email, semester: u.semester || "Spring 2027", initials: initials(u.name) } : null;
    } catch { return null; }
  }

  async function signIn(email, pw) {
    await ensureSeed();
    const u = getUsers().find((x) => x.email.toLowerCase() === String(email || "").trim().toLowerCase());
    if (!u) return { ok: false, error: "No account found. Try the demo credentials or register." };
    if ((await hashPw(pw, u.salt)) !== u.hash) return { ok: false, error: "Incorrect password." };
    localStorage.setItem(SESSION_KEY, JSON.stringify({ id: u.id }));
    return { ok: true, user: getSession() };
  }

  async function register({ name, email, password, semester }) {
    await ensureSeed();
    const em = String(email || "").trim().toLowerCase();
    if (!name || name.trim().length < 2) return { ok: false, error: "Enter your full name." };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return { ok: false, error: "Enter a valid email." };
    if (!password || password.length < 6) return { ok: false, error: "Password needs 6+ characters." };
    const users = getUsers();
    if (users.some((x) => x.email === em)) return { ok: false, error: "Email already exists." };
    const salt = saltHex();
    const u = { id: `rg_${Date.now().toString(36)}`, name: name.trim(), email: em, semester: semester || "Spring 2027", salt, hash: await hashPw(password, salt) };
    users.push(u); saveUsers(users);
    localStorage.setItem(SESSION_KEY, JSON.stringify({ id: u.id }));
    return { ok: true, user: getSession() };
  }

  function signOut() {
    localStorage.removeItem(SESSION_KEY);
    window.location.href = "login.html";
  }

  global.RGRID = global.RGRID || {};
  global.RGRID.auth = { DEMO, ensureSeed, getSession, signIn, register, signOut };
})(window);
