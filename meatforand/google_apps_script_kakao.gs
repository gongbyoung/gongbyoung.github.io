/**
 * 미트포앤 카카오톡 3개 방(매출방·매입방·직원방) 무료 실시간 저장소 (Google Apps Script)
 *
 * [설치 방법]
 * 1. 구글 드라이브에서 새 구글 스프레드시트 생성 (예: "미트포앤_카톡백업")
 * 2. 상단 메뉴 [확장 프로그램] → [Apps Script] 클릭
 * 3. 기존 코드를 모두 지우고 이 파일 내용을 그대로 붙여넣기 → 저장(Ctrl+S)
 * 4. 오른쪽 위 [배포] → [새 배포] → 유형 선택(톱니바퀴): [웹 앱]
 *    - 설명: 미트포앤 카톡 연동
 *    - 다음 사용자 권한으로 실행: 나(본인 이메일)
 *    - 액세스 권한이 있는 사용자: 모든 사용자
 * 5. [배포] 클릭 → 권한 허용 후 생성된 "웹 앱 URL (https://script.google.com/macros/s/.../exec)" 복사
 * 6. 복사한 URL을 ① 메신저봇R의 GAS_WEBAPP_URL, ② 웹앱 1단계 설정 칸에 붙여넣으면 끝!
 */

const SHEET_NAME = "kakao_logs";
// 반품관리대장 스프레드시트 ID (비워두면 반품 자동기록 비활성화)
const RETURN_SPREADSHEET_ID = "1EMuywGkNRIuPaaqFm1iKgyce-cq3bt9g_VIe5TE2pz0";
const RETURN_SHEET_GID_OR_FIRST = 0; // 첫 번째 시트 사용
// 보안을 더 강화하려면 아래 문자열을 원하는 비밀번호로 바꾸고, 메신저봇R·웹앱에도 동일하게 맞추세요. (비워두면 키 없이 사용)
const API_SECRET = "";

function getOrCreateLogSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(["id", "room", "sender", "message", "receivedAt"]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    const body = JSON.parse(raw);

    if (API_SECRET && body.secret !== API_SECRET) {
      return jsonResponse({ ok: false, error: "Unauthorized" });
    }

    const items = Array.isArray(body.items) ? body.items : [body];
    const sheet = getOrCreateLogSheet();

    // 최근 30행과 비교하여 중복 저장 방지
    const lastRow = sheet.getLastRow();
    const recentCount = Math.min(30, Math.max(0, lastRow - 1));
    const recentIds = {};
    if (recentCount > 0) {
      const recentVals = sheet.getRange(lastRow - recentCount + 1, 1, recentCount, 1).getValues();
      for (var r = 0; r < recentVals.length; r++) {
        if (recentVals[r][0]) recentIds[String(recentVals[r][0])] = true;
      }
    }

    const rowsToAppend = [];
    for (var i = 0; i < items.length; i++) {
      var item = items[i] || {};
      var msg = String(item.message || "").trim();
      var room = String(item.room || "").trim();
      if (!msg || !room) continue;

      var id = String(item.id || ("k-" + Date.now() + "-" + i));
      if (recentIds[id]) continue;
      recentIds[id] = true;

      var sender = String(item.sender || "발신자").trim();
      var receivedAt = String(item.receivedAt || new Date().toISOString());
      rowsToAppend.push([id, room, sender, msg, receivedAt]);
    }

    if (rowsToAppend.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, rowsToAppend.length, 5).setValues(rowsToAppend);
      appendReturnRowsIfMatched(rowsToAppend);
    }

    return jsonResponse({ ok: true, added: rowsToAppend.length });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (e2) {}
  }
}

function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    if (API_SECRET && params.secret !== API_SECRET) {
      return jsonResponse({ ok: false, error: "Unauthorized" });
    }

    const days = Number(params.days !== undefined ? params.days : 2);
    const cutoff = (days > 0) ? (Date.now() - days * 86400000) : 0;

    const sheet = getOrCreateLogSheet();
    const lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return jsonResponse({ ok: true, logs: [], total: 0 });
    }

    const values = sheet.getRange(2, 1, lastRow - 1, 5).getValues();
    const logs = [];
    for (var i = 0; i < values.length; i++) {
      var row = values[i];
      var msg = String(row[3] || "").trim();
      if (!msg) continue;

      var receivedAt = row[4] instanceof Date ? row[4].toISOString() : String(row[4] || "");
      if (cutoff > 0 && receivedAt) {
        var ts = Date.parse(receivedAt);
        if (!isNaN(ts) && ts < cutoff) continue;
      }

      logs.push({
        id: String(row[0] || ""),
        room: String(row[1] || ""),
        sender: String(row[2] || ""),
        message: msg,
        receivedAt: receivedAt
      });
    }

    return jsonResponse({ ok: true, logs: logs, total: logs.length });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err), logs: [] });
  }
}

/**
 * 카톡 메시지에서 반품 건을 판별해 [타임스탬프, 발생일, 구분, 거래처(매입/매출처), 품목, 수량 / 중량, 반품 사유, 담당자 / 비고] 행 생성
 */
function parseReturnRecord(room, sender, msg, receivedAt) {
  var txt = String(msg || "").trim();
  if (!txt || txt.indexOf("삭제되었습니다") !== -1) return null;
  if (!/(반품|교환|클레임)/.test(txt)) return null;

  // 발주 끝 멘트('반품 있는건 받아다주세요')나 일반 업무 지시('반품장', '반품들어왔을때', '반품잡아주셔야') 제외
  if (/반품\s*있는\s*건\s*받아|반품장|반품들어왔을때|반품잡아주/.test(txt) && !/반품입니다|반품\s*\n|만\s*반품/.test(txt)) {
    return null;
  }

  var dt = receivedAt ? new Date(receivedAt) : new Date();
  if (isNaN(dt.getTime())) dt = new Date();
  var tsStr = Utilities.formatDate(dt, "Asia/Seoul", "yyyy-MM-dd HH:mm:ss");
  var dateStr = Utilities.formatDate(dt, "Asia/Seoul", "yyyy-MM-dd");

  // 구분 판별 (매입처 반품 vs 매출처 반품 vs 교환)
  var purchaseMatch = txt.match(/(포크|정담|대산|토레인|이나미트|신선|참좋은미트|하나에프에스|삼정푸드|바른푸드|협신|색시포크)(?:\s*에|\s*반품)/);
  var category = "매출반품";
  if (room === "매입방" || purchaseMatch) {
    category = "매입반품";
  } else if (txt.indexOf("교환") !== -1 && txt.indexOf("반품") === -1) {
    category = "교환";
  }

  // 거래처 추정
  var client = "";
  if (purchaseMatch) {
    client = purchaseMatch[1];
  } else {
    var firstLine = txt.split(/\r?\n/)[0].trim();
    var mClient = firstLine.match(/^([가-힣a-zA-Z0-9\(\)\/\s]{1,20}?)\s*(?:반품입니다|반품요|반품건|반품껀|반품|교환)/);
    if (mClient && mClient[1]) {
      client = mClient[1].trim();
    } else {
      var mInline = txt.match(/([가-힣a-zA-Z0-9]{2,15})\s*반품/);
      if (mInline && mInline[1]) client = mInline[1].trim();
    }
  }

  // 품목 추출
  var meatMatch = txt.match(/(미박삼겹|미박전지|미박후지|미삼|미전지|미후지|삼겹살|삼겹|목전지|목살|목심|앞다리|뒷다리|전지|후지|등갈비|돼지갈비|소갈비|LA갈비|갈비살|갈비|등심|안심|항정살|항정|가브리살|가브리|갈매기살|갈매기|알목심|우삼겹|앞사태|속사태|사태|설도|홍두깨|늑간|등뼈|목뼈|족발|앞장족|미니족|대패|오겹)/i);
  var itemName = meatMatch ? meatMatch[1] : "";

  // 수량 / 중량 추출 (소수점 kg 또는 박스/팩/판/봉/kg)
  var qtyMatches = txt.match(/\d+(?:\.\d+)?\s*(?:박스|박|빡스|팩|판|봉|벌|덩이|kg|키로|k)|\d+\.\d+/gi);
  var qtyStr = qtyMatches ? qtyMatches.join(", ") : "";

  var reason = txt.replace(/\r?\n+/g, " / ");
  var note = "[" + room + "] " + sender;

  return [tsStr, dateStr, category, client, itemName, qtyStr, reason, note];
}

function appendReturnRowsIfMatched(rowsToAppend) {
  if (!RETURN_SPREADSHEET_ID || !rowsToAppend || rowsToAppend.length === 0) return;
  var returnRows = [];
  for (var i = 0; i < rowsToAppend.length; i++) {
    var r = rowsToAppend[i]; // [id, room, sender, msg, receivedAt]
    var parsed = parseReturnRecord(r[1], r[2], r[3], r[4]);
    if (parsed) returnRows.push(parsed);
  }
  if (returnRows.length === 0) return;

  try {
    var retSs = SpreadsheetApp.openById(RETURN_SPREADSHEET_ID);
    var retSheet = retSs.getSheets()[RETURN_SHEET_GID_OR_FIRST];
    if (!retSheet) return;
    retSheet.getRange(retSheet.getLastRow() + 1, 1, returnRows.length, 8).setValues(returnRows);
  } catch (retErr) {
    // 반품 시트 기록 실패 시에도 원본 카톡 저장은 유지
    Logger.log("Return sheet append error: " + retErr);
  }
}
