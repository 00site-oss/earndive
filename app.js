(function () {
  const STORAGE_KEY = "gpn_sheets_mirror_v1";

  function getCfg() {
    return Object.assign({
      WEB_APP_URL: "",
      SITE_URL: "",
      ADMIN_USER: "admin",
      ADMIN_PASS: "admin123",
      SITE_TITLE: "GetPaidNow.com - Earn Cash Online!",
      MIN_CASHOUT: 10.0,
      ANNOUNCEMENT: "This site is always under construction... more ways to earn coming soon!",
      CUSTOM_JS_SNIPPET: ""
    }, window.GPN_CONFIG || {});
  }

  function computeOverallScore(u) {
    const ar = Math.min(30, 0.375 * u.dailyClaimRate);
    let cr = 0;
    if (u.completionRate >= 90) {
      cr = u.completionRate <= 95 ? (u.completionRate - 90) : (5 + 2 * (u.completionRate - 95));
    }
    const ot = Math.max(0, 0.722 * (u.quizAccuracy - 60));
    const qr = 0.10 * u.antiCheatScore;
    const cust = Math.max(0, 12.5 * (u.userRating - 4.2));
    const ord = u.quizzes30d < 50 ? 0 : Math.min(5, 1 + 0.08 * (u.quizzes30d - 50));
    return Math.round(ar + cr + ot + qr + cust + ord);
  }

  function getTierInfo(score) {
    if (score >= 85) return { tier: "Platinum", multiplier: 1.5 };
    if (score >= 75) return { tier: "Gold", multiplier: 1.3 };
    if (score >= 55) return { tier: "Silver", multiplier: 1.15 };
    return { tier: "Bronze", multiplier: 1.0 };
  }

  function defaultState() {
    const cfg = getCfg();
    return {
      settings: {
        siteName: cfg.SITE_TITLE,
        minCashoutPts: Number(cfg.MIN_CASHOUT) || 10.0,
        pointsPerDollar: 1.0,
        adminUser: cfg.ADMIN_USER || "admin",
        adminPassword: cfg.ADMIN_PASS || "admin123",
        siteUrl: cfg.SITE_URL || "",
        announcement: cfg.ANNOUNCEMENT
      },
      users: [
        { userId: "USR_001", username: "johndoe", email: "john.doe@example.com", password: "pass123", dailyClaimRate: 80, completionRate: 98, quizAccuracy: 92, antiCheatScore: 100, userRating: 5.0, quizzes30d: 75, totalEarned: 12.45, withdrawn: 0, status: "Active" },
        { userId: "USR_002", username: "moneylover", email: "moneylover@example.com", password: "pass123", dailyClaimRate: 60, completionRate: 94, quizAccuracy: 85, antiCheatScore: 95, userRating: 4.8, quizzes30d: 55, totalEarned: 8.20, withdrawn: 0, status: "Active" },
        { userId: "USR_003", username: "quickcash", email: "quickcash@example.com", password: "pass123", dailyClaimRate: 24, completionRate: 94, quizAccuracy: 96, antiCheatScore: 100, userRating: 5.0, quizzes30d: 47, totalEarned: 3.10, withdrawn: 0, status: "Pending" },
        { userId: "USR_004", username: "testuser", email: "testuser@example.com", password: "pass123", dailyClaimRate: 10, completionRate: 88, quizAccuracy: 70, antiCheatScore: 90, userRating: 4.3, quizzes30d: 12, totalEarned: 0.00, withdrawn: 0, status: "Inactive" },
        { userId: "USR_005", username: "richard88", email: "richard88@example.com", password: "pass123", dailyClaimRate: 85, completionRate: 99, quizAccuracy: 95, antiCheatScore: 100, userRating: 5.0, quizzes30d: 90, totalEarned: 25.75, withdrawn: 0, status: "Active" }
      ],
      quizzes: [
        { quizId: "QZ_001", title: "SuperSurveys", category: "Surveys", description: "Share your opinion in fun surveys! Takes 10-15 minutes.", icon: "😊", peakBoost: 0.50, status: "Active" },
        { quizId: "QZ_002", title: "MegaOffers", category: "Offers", description: "Complete simple offers and get paid instantly!", icon: "🎁", peakBoost: 1.00, status: "Active" },
        { quizId: "QZ_003", title: "TrialPay Deals", category: "Trials", description: "Try free trials and get paid for it!", icon: "💻", peakBoost: 1.50, status: "Active" },
        { quizId: "QZ_004", title: "Cash4Opinions", category: "Opinions", description: "Short surveys, big rewards!", icon: "⭐", peakBoost: 0.25, status: "Active" }
      ],
      questions: [
        { rowIndex: 2, quizId: "QZ_001", qNum: 1, text: "Which planet is closest to the Sun?", optionA: "Venus", optionB: "Mercury", optionC: "Mars", optionD: "Earth", correctAnswer: "B" },
        { rowIndex: 3, quizId: "QZ_001", qNum: 2, text: "How many continents are on Earth?", optionA: "5", optionB: "6", optionC: "7", optionD: "8", correctAnswer: "C" },
        { rowIndex: 4, quizId: "QZ_001", qNum: 3, text: "What gas do plants absorb from the air?", optionA: "Oxygen", optionB: "Nitrogen", optionC: "Carbon Dioxide", optionD: "Helium", correctAnswer: "C" },
        { rowIndex: 5, quizId: "QZ_002", qNum: 1, text: "What does CPU stand for?", optionA: "Central Processing Unit", optionB: "Computer Personal Unit", optionC: "Core Power Utility", optionD: "Central Program User", correctAnswer: "A" },
        { rowIndex: 6, quizId: "QZ_002", qNum: 2, text: "Which company created the PlayStation?", optionA: "Nintendo", optionB: "Sega", optionC: "Microsoft", optionD: "Sony", correctAnswer: "D" },
        { rowIndex: 7, quizId: "QZ_003", qNum: 1, text: "What does APR stand for on a credit card?", optionA: "Annual Percentage Rate", optionB: "Average Payment Return", optionC: "Applied Price Ratio", optionD: "Annual Principal Reserve", correctAnswer: "A" },
        { rowIndex: 8, quizId: "QZ_004", qNum: 1, text: "Which beverage is brewed from roasted coffee beans?", optionA: "Matcha", optionB: "Espresso", optionC: "Chai", optionD: "Kombucha", correctAnswer: "B" }
      ],
      logs: [],
      cashouts: []
    };
  }

  function loadLocal() {
    const cfg = getCfg();
    let raw = localStorage.getItem(STORAGE_KEY);
    let state = raw ? JSON.parse(raw) : defaultState();
    state.settings.siteName = cfg.SITE_TITLE || state.settings.siteName;
    state.settings.minCashoutPts = Number(cfg.MIN_CASHOUT) || state.settings.minCashoutPts || 10;
    state.settings.adminUser = cfg.ADMIN_USER || "admin";
    state.settings.adminPassword = cfg.ADMIN_PASS || "admin123";
    state.settings.siteUrl = cfg.SITE_URL || "";
    state.settings.announcement = cfg.ANNOUNCEMENT || state.settings.announcement;

    state.users = state.users.map(u => {
      const overallScore = computeOverallScore(u);
      const { tier, multiplier } = getTierInfo(overallScore);
      const balance = Math.max(0, Number(((u.totalEarned || 0) - (u.withdrawn || 0)).toFixed(2)));
      return { ...u, overallScore, tier, multiplier, balance };
    });
    state.quizzes = state.quizzes.map(q => {
      const totalQs = state.questions.filter(qs => qs.quizId === q.quizId).length;
      const baseOffer = Number((2 + (totalQs * 0.20) + (Number(q.peakBoost) || 0)).toFixed(2));
      return { ...q, totalQs, baseOffer };
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return state;
  }

  function saveLocal(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return loadLocal();
  }

  async function callApiGet(action, params = {}) {
    const urlBase = (getCfg().WEB_APP_URL || "").trim();
    if (urlBase) {
      const qs = new URLSearchParams({ action, ...params }).toString();
      const res = await fetch(`${urlBase}?${qs}`);
      return await res.json();
    }

    const st = loadLocal();
    if (action === "getPublicData") {
      return {
        ok: true,
        settings: st.settings,
        quizzes: st.quizzes.filter(q => q.status === "Active")
      };
    }
    if (action === "getQuizQuestions") {
      const qs = st.questions
        .filter(q => q.quizId === params.quizId)
        .map(q => ({
          qNum: q.qNum,
          text: q.text,
          options: { A: q.optionA, B: q.optionB, C: q.optionC, D: q.optionD }
        }));
      return { ok: true, quizId: params.quizId, questions: qs };
    }
    if (action === "getAdminData") {
      return {
        ok: true,
        users: st.users,
        quizzes: st.quizzes,
        questions: st.questions,
        cashouts: st.cashouts,
        logs: st.logs,
        settings: st.settings
      };
    }
    return { ok: false, error: "Unsupported GET action" };
  }

  async function callApiPost(action, payload = {}) {
    const urlBase = (getCfg().WEB_APP_URL || "").trim();
    if (urlBase) {
      const res = await fetch(urlBase, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action, ...payload })
      });
      return await res.json();
    }

    const st = loadLocal();

    if (action === "registerUser") {
      const username = (payload.username || "").trim();
      const email = (payload.email || "").trim();
      const password = (payload.password || "").trim();
      if (!username || !email || !password) return { ok: false, error: "All fields are required." };
      if (st.users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
        return { ok: false, error: "Username already exists." };
      }
      const newUser = {
        userId: "USR_" + String(st.users.length + 1).padStart(3, "0"),
        username,
        email,
        password,
        dailyClaimRate: 50,
        completionRate: 95,
        quizAccuracy: 80,
        antiCheatScore: 100,
        userRating: 5.0,
        quizzes30d: 0,
        totalEarned: 0,
        withdrawn: 0,
        status: "Active"
      };
      st.users.push(newUser);
      const updated = saveLocal(st);
      return { ok: true, user: updated.users.find(u => u.userId === newUser.userId) };
    }

    if (action === "loginUser") {
      const login = (payload.username || "").trim().toLowerCase();
      const password = (payload.password || "").trim();
      const user = st.users.find(u => (u.username.toLowerCase() === login || u.email.toLowerCase() === login) && u.password === password);
      if (!user) return { ok: false, error: "Invalid username/email or password." };
      if (user.status === "Inactive") return { ok: false, error: "Your account is Inactive." };
      return { ok: true, user };
    }

    if (action === "submitQuiz") {
      const quiz = st.quizzes.find(q => q.quizId === payload.quizId);
      const qs = st.questions.filter(q => q.quizId === payload.quizId);
      const user = st.users.find(u => u.userId === payload.userId);
      if (!quiz || !user || qs.length === 0) return { ok: false, error: "Quiz or user not found." };

      let correct = 0;
      qs.forEach(q => {
        const ans = (payload.answers && payload.answers[q.qNum] || "").toUpperCase();
        if (ans === q.correctAnswer.toUpperCase()) correct++;
      });

      const basePlusLen = 2 + (qs.length * 0.20);
      const accTip = 2 * (correct / qs.length);
      const preMult = basePlusLen + (Number(quiz.peakBoost) || 0) + accTip;
      const payout = Number((preMult * user.multiplier).toFixed(2));

      user.totalEarned = Number(((user.totalEarned || 0) + payout).toFixed(2));
      const thisAcc = (correct / qs.length) * 100;
      user.quizAccuracy = Math.round(((user.quizAccuracy * user.quizzes30d) + thisAcc) / (user.quizzes30d + 1));
      user.quizzes30d += 1;

      st.logs.unshift({
        userId: user.userId,
        quizId: quiz.quizId,
        correct,
        totalQs: qs.length,
        payout,
        timestamp: new Date().toISOString()
      });

      const updated = saveLocal(st);
      return {
        ok: true,
        correct,
        totalQs: qs.length,
        payout,
        user: updated.users.find(u => u.userId === user.userId)
      };
    }

    if (action === "requestCashout") {
      const user = st.users.find(u => u.userId === payload.userId);
      const amt = Number(payload.amount || 0);
      if (!user) return { ok: false, error: "User not found." };
      if (amt < st.settings.minCashoutPts) return { ok: false, error: `Minimum cashout is $${st.settings.minCashoutPts.toFixed(2)}.` };
      if (amt > user.balance) return { ok: false, error: "Insufficient balance." };
      if (!payload.destination) return { ok: false, error: "Enter payout destination." };

      user.withdrawn = Number(((user.withdrawn || 0) + amt).toFixed(2));
      const reqId = "PAY_" + String(st.cashouts.length + 1).padStart(4, "0");
      st.cashouts.unshift({
        requestId: reqId,
        userId: user.userId,
        username: user.username,
        amount: amt,
        method: payload.method || "PayPal",
        destination: payload.destination,
        status: "Pending",
        requestedAt: new Date().toISOString()
      });
      const updated = saveLocal(st);
      return { ok: true, requestId: reqId, user: updated.users.find(u => u.userId === user.userId) };
    }

    if (action === "adminUpdateUser") {
      const user = st.users.find(u => u.userId === payload.userId);
      if (!user) return { ok: false, error: "User not found." };
      Object.assign(user, {
        email: payload.email ?? user.email,
        dailyClaimRate: payload.dailyClaimRate !== undefined ? Number(payload.dailyClaimRate) : user.dailyClaimRate,
        completionRate: payload.completionRate !== undefined ? Number(payload.completionRate) : user.completionRate,
        quizAccuracy: payload.quizAccuracy !== undefined ? Number(payload.quizAccuracy) : user.quizAccuracy,
        antiCheatScore: payload.antiCheatScore !== undefined ? Number(payload.antiCheatScore) : user.antiCheatScore,
        userRating: payload.userRating !== undefined ? Number(payload.userRating) : user.userRating,
        quizzes30d: payload.quizzes30d !== undefined ? Number(payload.quizzes30d) : user.quizzes30d,
        totalEarned: payload.totalEarned !== undefined ? Number(payload.totalEarned) : user.totalEarned,
        withdrawn: payload.withdrawn !== undefined ? Number(payload.withdrawn) : user.withdrawn,
        status: payload.status ?? user.status
      });
      saveLocal(st);
      return { ok: true };
    }

    if (action === "adminSaveQuiz") {
      const idx = st.quizzes.findIndex(q => q.quizId === payload.quizId);
      if (idx >= 0) {
        st.quizzes[idx] = {
          ...st.quizzes[idx],
          title: payload.title,
          category: payload.category,
          description: payload.description || st.quizzes[idx].description || "Complete this quiz to earn instant rewards!",
          peakBoost: Number(payload.peakBoost) || 0,
          status: payload.status || "Active"
        };
      } else {
        st.quizzes.push({
          quizId: payload.quizId,
          title: payload.title,
          category: payload.category || "Trivia",
          description: payload.description || "Complete this quiz to earn instant cash rewards!",
          icon: "🎯",
          peakBoost: Number(payload.peakBoost) || 0,
          status: payload.status || "Active"
        });
      }
      saveLocal(st);
      return { ok: true };
    }

    if (action === "adminDeleteQuiz") {
      st.quizzes = st.quizzes.filter(q => q.quizId !== payload.quizId);
      st.questions = st.questions.filter(qs => qs.quizId !== payload.quizId);
      saveLocal(st);
      return { ok: true };
    }

    if (action === "adminAddQuestion") {
      const existing = st.questions.filter(q => q.quizId === payload.quizId);
      const nextNum = existing.reduce((m, q) => Math.max(m, Number(q.qNum) || 0), 0) + 1;
      st.questions.push({
        rowIndex: st.questions.length + 2,
        quizId: payload.quizId,
        qNum: nextNum,
        text: payload.text,
        optionA: payload.optionA,
        optionB: payload.optionB,
        optionC: payload.optionC,
        optionD: payload.optionD,
        correctAnswer: (payload.correctAnswer || "A").toUpperCase()
      });
      saveLocal(st);
      return { ok: true };
    }

    if (action === "adminDeleteQuestion") {
      st.questions = st.questions.filter(q => q.rowIndex !== Number(payload.rowIndex));
      saveLocal(st);
      return { ok: true };
    }

    if (action === "adminUpdateCashout") {
      const req = st.cashouts.find(c => c.requestId === payload.requestId);
      if (req) req.status = payload.status;
      saveLocal(st);
      return { ok: true };
    }

    if (action === "adminSaveSettings") {
      Object.assign(st.settings, payload.settings || {});
      saveLocal(st);
      return { ok: true };
    }

    return { ok: false, error: "Unsupported POST action" };
  }

  if (getCfg().CUSTOM_JS_SNIPPET && getCfg().CUSTOM_JS_SNIPPET.trim()) {
    try {
      new Function(getCfg().CUSTOM_JS_SNIPPET)();
    } catch (e) {
      console.warn("Custom JS snippet warning:", e);
    }
  }

  window.GPN_API = {
    get: callApiGet,
    post: callApiPost,
    config: getCfg,
    isLiveSheets: function () {
      return Boolean((getCfg().WEB_APP_URL || "").trim());
    }
  };
})();
