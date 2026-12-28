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
