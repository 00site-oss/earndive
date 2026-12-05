function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) ? e.parameter.action : 'getPublicData';
  try {
    ensureSheetsInitialized();
    switch (action) {
      case 'getPublicData':
        return jsonResponse(getPublicData());
      case 'getQuizQuestions':
        return jsonResponse(getQuizQuestions(e.parameter.quizId));
      case 'getAdminData':
        return jsonResponse(getAdminData());
      default:
        return jsonResponse({ ok: false, error: 'Unknown GET action: ' + action });
    }
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

function doPost(e) {
  try {
    ensureSheetsInitialized();
    const payload = JSON.parse(e.postData.contents || '{}');
    const action = payload.action;

    switch (action) {
      case 'registerUser':
        return jsonResponse(registerUser(payload));
      case 'loginUser':
        return jsonResponse(loginUser(payload));
      case 'submitQuiz':
        return jsonResponse(submitQuiz(payload));
      case 'requestCashout':
        return jsonResponse(requestCashout(payload));
      case 'adminUpdateUser':
        return jsonResponse(adminUpdateUser(payload));
      case 'adminSaveQuiz':
        return jsonResponse(adminSaveQuiz(payload));
      case 'adminDeleteQuiz':
        return jsonResponse(adminDeleteQuiz(payload));
      case 'adminAddQuestion':
        return jsonResponse(adminAddQuestion(payload));
      case 'adminDeleteQuestion':
        return jsonResponse(adminDeleteQuestion(payload));
      case 'adminUpdateCashout':
        return jsonResponse(adminUpdateCashout(payload));
      case 'adminSaveSettings':
        return jsonResponse(adminSaveSettings(payload));
      default:
        return jsonResponse({ ok: false, error: 'Unknown POST action: ' + action });
    }
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function ensureSheetsInitialized() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  let usersSheet = ss.getSheetByName('Users');
  if (!usersSheet) {
    usersSheet = ss.insertSheet('Users');
    usersSheet.appendRow([
      'User ID', 'Username', 'Email', 'Password',
      'Daily Claim Rate', 'Completion Rate', 'Quiz Accuracy',
      'Anti-Cheat Score', 'User Rating', '30-Day Quizzes',
      'Overall Score', 'Tier', 'Multiplier',
      'Total Earned (pts)', 'Withdrawn (pts)', 'Cashout Balance (pts)', 'Status'
    ]);
    seedUserRow(usersSheet, 'USR_001', 'johndoe', 'john.doe@example.com', 'pass123', 80, 98, 92, 100, 5.0, 75, 0, 'Active');
    seedUserRow(usersSheet, 'USR_002', 'moneylover', 'moneylover@example.com', 'pass123', 60, 94, 85, 95, 4.8, 55, 0, 'Active');
    seedUserRow(usersSheet, 'USR_003', 'quickcash', 'quickcash@example.com', 'pass123', 24, 94, 96, 100, 5.0, 47, 0, 'Pending');
    seedUserRow(usersSheet, 'USR_004', 'testuser', 'testuser@example.com', 'pass123', 10, 88, 70, 90, 4.3, 12, 0, 'Inactive');
    seedUserRow(usersSheet, 'USR_005', 'richard88', 'richard88@example.com', 'pass123', 85, 99, 95, 100, 5.0, 90, 0, 'Active');
  }

  let quizzesSheet = ss.getSheetByName('Quizzes');
  if (!quizzesSheet) {
    quizzesSheet = ss.insertSheet('Quizzes');
    quizzesSheet.appendRow([
      'Quiz ID', 'Title', 'Category', 'Peak Boost (pts)', 'Status', 'Total Qs', 'Base + Length Offer (pts)'
    ]);
    seedQuizRow(quizzesSheet, 'QZ_001', 'SuperSurveys Daily Trivia', 'Surveys', 0.50, 'Active');
    seedQuizRow(quizzesSheet, 'QZ_002', 'MegaOffers Tech & Gaming', 'Offers', 1.00, 'Active');
    seedQuizRow(quizzesSheet, 'QZ_003', 'TrialPay Consumer IQ', 'Trials', 1.50, 'Active');
    seedQuizRow(quizzesSheet, 'QZ_004', 'Cash4Opinions Quick Poll', 'Opinions', 0.25, 'Active');
  }

  let questionsSheet = ss.getSheetByName('Questions');
  if (!questionsSheet) {
    questionsSheet = ss.insertSheet('Questions');
    questionsSheet.appendRow([
      'Quiz ID', 'Q#', 'Question Text', 'Option A', 'Option B', 'Option C', 'Option D', 'Correct Answer'
    ]);
    const sampleQuestions = [
      ['QZ_001', 1, 'Which planet is closest to the Sun?', 'Venus', 'Mercury', 'Mars', 'Earth', 'B'],
      ['QZ_001', 2, 'How many continents are on Earth?', '5', '6', '7', '8', 'C'],
      ['QZ_001', 3, 'What gas do plants absorb from the air?', 'Oxygen', 'Nitrogen', 'Carbon Dioxide', 'Helium', 'C'],
      ['QZ_002', 1, 'What does CPU stand for?', 'Central Processing Unit', 'Computer Personal Unit', 'Core Power Utility', 'Central Program User', 'A'],
      ['QZ_002', 2, 'Which company created the PlayStation?', 'Nintendo', 'Sega', 'Microsoft', 'Sony', 'D'],
      ['QZ_003', 1, 'What does APR stand for on a credit card?', 'Annual Percentage Rate', 'Average Payment Return', 'Applied Price Ratio', 'Annual Principal Reserve', 'A'],
      ['QZ_004', 1, 'Which beverage is brewed from roasted coffee beans?', 'Matcha', 'Espresso', 'Chai', 'Kombucha', 'B']
    ];
    sampleQuestions.forEach(q => questionsSheet.appendRow(q));
  }

  let logSheet = ss.getSheetByName('Quiz_Log');
  if (!logSheet) {
    logSheet = ss.insertSheet('Quiz_Log');
    logSheet.appendRow([
      'User ID', 'Quiz ID', 'Correct', 'Total Qs', 'Peak Boost (pts)',
      'Base + Length Pay', 'Accuracy Tip', 'Pre-Multiplier Offer',
      'Active Multiplier', 'Final Quiz Payout (pts)', 'Timestamp'
    ]);
  }

  let cashoutsSheet = ss.getSheetByName('Cashouts');
  if (!cashoutsSheet) {
    cashoutsSheet = ss.insertSheet('Cashouts');
    cashoutsSheet.appendRow([
      'Request ID', 'User ID', 'Username', 'Amount (pts)', 'Method', 'Destination', 'Status', 'Requested At'
    ]);
  }

  let settingsSheet = ss.getSheetByName('Settings');
  if (!settingsSheet) {
    settingsSheet = ss.insertSheet('Settings');
    settingsSheet.appendRow(['Key', 'Value']);
    settingsSheet.appendRow(['siteName', 'GetPaidNow.com - Earn Cash Online!']);
    settingsSheet.appendRow(['minCashoutPts', '10.00']);
    settingsSheet.appendRow(['pointsPerDollar', '1.00']);
    settingsSheet.appendRow(['adminPassword', 'admin123']);
    settingsSheet.appendRow(['announcement', 'This site is always under construction... more ways to earn coming soon!']);
  }
}

function seedUserRow(sheet, userId, username, email, password, claim, comp, acc, cheat, rating, q30, withdrawn, status) {
  const r = sheet.getLastRow() + 1;
  sheet.appendRow([
    userId, username, email, password,
    claim, comp, acc, cheat, rating, q30,
    `=ROUND(MIN(30,0.375*E${r})+IF(F${r}<90,0,IF(F${r}<=95,1*(F${r}-90),5+2*(F${r}-95)))+MAX(0,0.722*(G${r}-60))+(0.10*H${r})+MAX(0,12.5*(I${r}-4.2))+IF(J${r}<50,0,MIN(5,1+0.08*(J${r}-50))),0)`,
    `=IF(K${r}>=85,"Platinum",IF(K${r}>=75,"Gold",IF(K${r}>=55,"Silver","Bronze")))`,
    `=IF(K${r}>=85,1.5,IF(K${r}>=75,1.3,IF(K${r}>=55,1.15,1)))`,
    `=SUMIFS(Quiz_Log!$J$2:$J$5000,Quiz_Log!$A$2:$A$5000,A${r})`,
    withdrawn,
    `=MAX(0,N${r}-O${r})`,
    status
  ]);
}

function seedQuizRow(sheet, quizId, title, category, peakBoost, status) {
  const r = sheet.getLastRow() + 1;
  sheet.appendRow([
    quizId, title, category, peakBoost, status,
    `=COUNTIF(Questions!$A$2:$A$5000,A${r})`,
    `=ROUND(2+(F${r}*0.20)+D${r},2)`
  ]);
}

function getSettingsMap() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Settings');
  const data = sheet.getDataRange().getValues();
  const map = {};
  for (let i = 1; i < data.length; i++) {
    if (data[i][0]) map[String(data[i][0])] = String(data[i][1]);
  }
  return map;
}

function getPublicData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const settings = getSettingsMap();
  const qData = ss.getSheetByName('Quizzes').getDataRange().getValues();
  const quizzes = [];
  for (let i = 1; i < qData.length; i++) {
    if (String(qData[i][4]).toLowerCase() === 'active') {
      quizzes.push({
        quizId: qData[i][0],
        title: qData[i][1],
        category: qData[i][2],
        peakBoost: Number(qData[i][3]) || 0,
        status: qData[i][4],
        totalQs: Number(qData[i][5]) || 0,
        baseOffer: Number(qData[i][6]) || 2
      });
    }
  }
  return {
    ok: true,
    settings: {
      siteName: settings.siteName || 'GetPaidNow.com - Earn Cash Online!',
      minCashoutPts: Number(settings.minCashoutPts || 10),
      pointsPerDollar: Number(settings.pointsPerDollar || 1),
      announcement: settings.announcement || ''
    },
    quizzes: quizzes
  };
}

function getQuizQuestions(quizId) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Questions');
  const data = sheet.getDataRange().getValues();
  const questions = [];
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(quizId)) {
      questions.push({
        qNum: data[i][1],
        text: data[i][2],
        options: {
          A: data[i][3],
          B: data[i][4],
          C: data[i][5],
          D: data[i][6]
        }
      });
    }
  }
  return { ok: true, quizId: quizId, questions: questions };
}

function registerUser(payload) {
  const username = String(payload.username || '').trim();
  const email = String(payload.email || '').trim();
  const password = String(payload.password || '').trim();
  if (!username || !email || !password) {
    return { ok: false, error: 'All registration fields are required.' };
  }

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Users');
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][1]).toLowerCase() === username.toLowerCase()) {
      return { ok: false, error: 'Username already taken.' };
    }
    if (String(data[i][2]).toLowerCase() === email.toLowerCase()) {
      return { ok: false, error: 'Email already registered.' };
    }
  }

  const userId = 'USR_' + String(data.length).padStart(3, '0');
  seedUserRow(sheet, userId, username, email, password, 50, 95, 80, 100, 5.0, 0, 0, 'Active');
  SpreadsheetApp.flush();
  return loginUser({ username: username, password: password });
}

function loginUser(payload) {
  const login = String(payload.username || '').trim().toLowerCase();
  const password = String(payload.password || '').trim();
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Users');
  const data = sheet.getDataRange().getValues();

  for (let i = 1; i < data.length; i++) {
    const uName = String(data[i][1]).toLowerCase();
    const uEmail = String(data[i][2]).toLowerCase();
    if ((uName === login || uEmail === login) && String(data[i][3]) === password) {
      if (String(data[i][16]).toLowerCase() === 'inactive') {
        return { ok: false, error: 'Account is inactive. Contact support.' };
      }
      return {
        ok: true,
        user: formatUserRow(data[i])
      };
    }
  }
  return { ok: false, error: 'Invalid username/email or password.' };
}

function formatUserRow(row) {
  return {
    userId: row[0],
    username: row[1],
    email: row[2],
    dailyClaimRate: Number(row[4]) || 0,
    completionRate: Number(row[5]) || 0,
    quizAccuracy: Number(row[6]) || 0,
    antiCheatScore: Number(row[7]) || 0,
    userRating: Number(row[8]) || 5,
    quizzes30d: Number(row[9]) || 0,
    overallScore: Number(row[10]) || 0,
    tier: row[11] || 'Bronze',
    multiplier: Number(row[12]) || 1,
    totalEarned: Number(row[13]) || 0,
    withdrawn: Number(row[14]) || 0,
    balance: Number(row[15]) || 0,
    status: row[16] || 'Active'
  };
}

function submitQuiz(payload) {
  const userId = String(payload.userId || '');
  const quizId = String(payload.quizId || '');
  const answers = payload.answers || {};

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const qSheet = ss.getSheetByName('Questions');
  const qData = qSheet.getDataRange().getValues();

  let totalQs = 0;
  let correct = 0;
  for (let i = 1; i < qData.length; i++) {
    if (String(qData[i][0]) === quizId) {
      totalQs++;
      const qNum = String(qData[i][1]);
      const rightAns = String(qData[i][7]).trim().toUpperCase();
      const userAns = String(answers[qNum] || '').trim().toUpperCase();
      if (userAns && userAns === rightAns) correct++;
    }
  }

  if (totalQs === 0) {
    return { ok: false, error: 'Quiz has no questions.' };
  }

  const logSheet = ss.getSheetByName('Quiz_Log');
  const r = logSheet.getLastRow() + 1;
  logSheet.appendRow([
    userId,
    quizId,
    correct,
    `=IFERROR(VLOOKUP(B${r},Quizzes!$A$2:$G$1000,6,FALSE),0)`,
    `=IFERROR(VLOOKUP(B${r},Quizzes!$A$2:$G$1000,4,FALSE),0)`,
    `=ROUND(2+(D${r}*0.20),2)`,
    `=IF(D${r}>0,ROUND(2*(C${r}/D${r}),2),0)`,
    `=ROUND(E${r}+F${r}+G${r},2)`,
    `=IFERROR(VLOOKUP(A${r},Users!$A$2:$M$1000,13,FALSE),1)`,
    `=ROUND(H${r}*I${r},2)`,
    new Date().toISOString()
  ]);

  const usersSheet = ss.getSheetByName('Users');
  const uData = usersSheet.getDataRange().getValues();
  let updatedUser = null;
  for (let i = 1; i < uData.length; i++) {
    if (String(uData[i][0]) === userId) {
      const rowNum = i + 1;
      const oldAcc = Number(uData[i][6]) || 80;
      const oldCount = Number(uData[i][9]) || 0;
      const thisAcc = (correct / totalQs) * 100;
      const newAcc = Math.round(((oldAcc * oldCount) + thisAcc) / (oldCount + 1));
      usersSheet.getRange(rowNum, 7).setValue(newAcc);
      usersSheet.getRange(rowNum, 10).setValue(oldCount + 1);
      SpreadsheetApp.flush();
      const refreshedRow = usersSheet.getRange(rowNum, 1, 1, 17).getValues()[0];
      updatedUser = formatUserRow(refreshedRow);
      break;
    }
  }

  SpreadsheetApp.flush();
  const payout = Number(logSheet.getRange(r, 10).getValue()) || 0;
  return {
    ok: true,
    correct: correct,
    totalQs: totalQs,
    payout: payout,
    user: updatedUser
  };
}

function requestCashout(payload) {
  const userId = String(payload.userId || '');
  const amount = Number(payload.amount || 0);
  const method = String(payload.method || 'PayPal');
  const destination = String(payload.destination || '').trim();
  const settings = getSettingsMap();
  const minCashout = Number(settings.minCashoutPts || 10);

  if (!destination) return { ok: false, error: 'Please enter a payout email or address.' };
  if (amount < minCashout) return { ok: false, error: 'Minimum cashout is ' + minCashout.toFixed(2) + ' pts.' };

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const usersSheet = ss.getSheetByName('Users');
  const uData = usersSheet.getDataRange().getValues();

  for (let i = 1; i < uData.length; i++) {
    if (String(uData[i][0]) === userId) {
      const bal = Number(uData[i][15]) || 0;
      if (amount > bal) return { ok: false, error: 'Insufficient balance.' };

      const rowNum = i + 1;
      const currentWithdrawn = Number(uData[i][14]) || 0;
      usersSheet.getRange(rowNum, 15).setValue(currentWithdrawn + amount);

      const cashoutsSheet = ss.getSheetByName('Cashouts');
      const reqId = 'PAY_' + String(cashoutsSheet.getLastRow()).padStart(4, '0');
      cashoutsSheet.appendRow([
        reqId, userId, uData[i][1], amount, method, destination, 'Pending', new Date().toISOString()
      ]);

      SpreadsheetApp.flush();
      const refreshedRow = usersSheet.getRange(rowNum, 1, 1, 17).getValues()[0];
      return { ok: true, requestId: reqId, user: formatUserRow(refreshedRow) };
    }
  }
  return { ok: false, error: 'User not found.' };
}

function getAdminData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const uData = ss.getSheetByName('Users').getDataRange().getValues();
  const users = [];
  for (let i = 1; i < uData.length; i++) {
    if (uData[i][0]) users.push(formatUserRow(uData[i]));
  }

  const qData = ss.getSheetByName('Quizzes').getDataRange().getValues();
  const quizzes = [];
  for (let i = 1; i < qData.length; i++) {
    if (qData[i][0]) {
      quizzes.push({
        quizId: qData[i][0],
        title: qData[i][1],
        category: qData[i][2],
        peakBoost: Number(qData[i][3]) || 0,
        status: qData[i][4],
        totalQs: Number(qData[i][5]) || 0,
        baseOffer: Number(qData[i][6]) || 2
      });
    }
  }

  const qsData = ss.getSheetByName('Questions').getDataRange().getValues();
  const questions = [];
  for (let i = 1; i < qsData.length; i++) {
    if (qsData[i][0]) {
      questions.push({
        rowIndex: i + 1,
        quizId: qsData[i][0],
        qNum: qsData[i][1],
        text: qsData[i][2],
        optionA: qsData[i][3],
        optionB: qsData[i][4],
        optionC: qsData[i][5],
        optionD: qsData[i][6],
        correctAnswer: qsData[i][7]
      });
    }
  }

  const cData = ss.getSheetByName('Cashouts').getDataRange().getValues();
  const cashouts = [];
  for (let i = 1; i < cData.length; i++) {
    if (cData[i][0]) {
      cashouts.push({
        requestId: cData[i][0],
        userId: cData[i][1],
        username: cData[i][2],
        amount: Number(cData[i][3]) || 0,
        method: cData[i][4],
        destination: cData[i][5],
        status: cData[i][6],
        requestedAt: cData[i][7]
      });
    }
  }

  const lData = ss.getSheetByName('Quiz_Log').getDataRange().getValues();
  const logs = [];
  for (let i = 1; i < lData.length; i++) {
    if (lData[i][0]) {
      logs.push({
        userId: lData[i][0],
        quizId: lData[i][1],
        correct: lData[i][2],
        totalQs: lData[i][3],
        payout: Number(lData[i][9]) || 0,
        timestamp: lData[i][10]
      });
    }
  }

  return {
    ok: true,
    users: users,
    quizzes: quizzes,
    questions: questions,
    cashouts: cashouts,
    logs: logs,
    settings: getSettingsMap()
  };
}

function adminUpdateUser(payload) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Users');
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(payload.userId)) {
      const r = i + 1;
      if (payload.email !== undefined) sheet.getRange(r, 3).setValue(payload.email);
      if (payload.dailyClaimRate !== undefined) sheet.getRange(r, 5).setValue(Number(payload.dailyClaimRate));
      if (payload.completionRate !== undefined) sheet.getRange(r, 6).setValue(Number(payload.completionRate));
      if (payload.quizAccuracy !== undefined) sheet.getRange(r, 7).setValue(Number(payload.quizAccuracy));
      if (payload.antiCheatScore !== undefined) sheet.getRange(r, 8).setValue(Number(payload.antiCheatScore));
      if (payload.userRating !== undefined) sheet.getRange(r, 9).setValue(Number(payload.userRating));
      if (payload.quizzes30d !== undefined) sheet.getRange(r, 10).setValue(Number(payload.quizzes30d));
      if (payload.withdrawn !== undefined) sheet.getRange(r, 15).setValue(Number(payload.withdrawn));
      if (payload.status !== undefined) sheet.getRange(r, 17).setValue(payload.status);
      SpreadsheetApp.flush();
      return { ok: true };
    }
  }
  return { ok: false, error: 'User not found.' };
}

function adminSaveQuiz(payload) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Quizzes');
  const data = sheet.getDataRange().getValues();
  const quizId = String(payload.quizId || '').trim();
  if (!quizId) return { ok: false, error: 'Quiz ID is required.' };

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === quizId) {
      const r = i + 1;
      sheet.getRange(r, 2).setValue(payload.title);
      sheet.getRange(r, 3).setValue(payload.category);
      sheet.getRange(r, 4).setValue(Number(payload.peakBoost) || 0);
      sheet.getRange(r, 5).setValue(payload.status || 'Active');
      SpreadsheetApp.flush();
      return { ok: true, updated: true };
    }
  }

  seedQuizRow(sheet, quizId, payload.title, payload.category || 'Trivia', Number(payload.peakBoost) || 0, payload.status || 'Active');
  SpreadsheetApp.flush();
  return { ok: true, created: true };
}

function adminDeleteQuiz(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const qSheet = ss.getSheetByName('Quizzes');
  const qData = qSheet.getDataRange().getValues();
  const quizId = String(payload.quizId || '');

  for (let i = qData.length - 1; i >= 1; i--) {
    if (String(qData[i][0]) === quizId) {
      qSheet.deleteRow(i + 1);
    }
  }
  const qsSheet = ss.getSheetByName('Questions');
  const qsData = qsSheet.getDataRange().getValues();
  for (let i = qsData.length - 1; i >= 1; i--) {
    if (String(qsData[i][0]) === quizId) {
      qsSheet.deleteRow(i + 1);
    }
  }
  SpreadsheetApp.flush();
  return { ok: true };
}

function adminAddQuestion(payload) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Questions');
  const data = sheet.getDataRange().getValues();
  const quizId = String(payload.quizId || '').trim();
  if (!quizId || !payload.text) return { ok: false, error: 'Quiz ID and question text are required.' };

  let maxQ = 0;
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === quizId) {
      maxQ = Math.max(maxQ, Number(data[i][1]) || 0);
    }
  }

  sheet.appendRow([
    quizId,
    maxQ + 1,
    payload.text,
    payload.optionA,
    payload.optionB,
    payload.optionC,
    payload.optionD,
    String(payload.correctAnswer || 'A').toUpperCase()
  ]);
  SpreadsheetApp.flush();
  return { ok: true };
}

function adminDeleteQuestion(payload) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Questions');
  const rowIndex = Number(payload.rowIndex);
  if (rowIndex >= 2 && rowIndex <= sheet.getLastRow()) {
    sheet.deleteRow(rowIndex);
    SpreadsheetApp.flush();
    return { ok: true };
  }
  return { ok: false, error: 'Invalid question row.' };
}

function adminUpdateCashout(payload) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Cashouts');
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(payload.requestId)) {
      sheet.getRange(i + 1, 7).setValue(payload.status);
      SpreadsheetApp.flush();
      return { ok: true };
    }
  }
  return { ok: false, error: 'Cashout request not found.' };
}

function adminSaveSettings(payload) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Settings');
  const data = sheet.getDataRange().getValues();
  const updates = payload.settings || {};
  Object.keys(updates).forEach(key => {
    let found = false;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === key) {
        sheet.getRange(i + 1, 2).setValue(updates[key]);
        found = true;
        break;
      }
    }
    if (!found) sheet.appendRow([key, updates[key]]);
  });
  SpreadsheetApp.flush();
  return { ok: true };
}
