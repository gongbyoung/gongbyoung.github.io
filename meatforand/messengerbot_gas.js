// 메신저봇R (안드로이드) - 지정한 3개 단체방 메시지를 Google Apps Script(구글 시트)로 무료 누적
// (GitHub Actions 사용량 0분 · 토큰 만료 없음)

// ▼ 구글 Apps Script 배포 후 받은 "웹 앱 URL"을 아래 따옴표 안에 붙여넣으세요.
const GAS_WEBAPP_URL = "여기에_구글_앱스_스크립트_웹앱_URL_붙여넣기";
// ▼ Code.gs에 API_SECRET을 설정했다면 동일하게 입력 (비워두면 미사용)
const API_SECRET = "";

const TARGET_ROOMS = ["매출방", "매입방", "직원방"];
const FALLBACK_WHEN_NO_ROOM_NAME = true;

var RECENT_SENT = {};

function toStr(v) {
  if (v === null || v === undefined) return "";
  return String(v).trim();
}

function matchTargetRoom(name) {
  var s = toStr(name);
  if (!s) return "";
  for (var i = 0; i < TARGET_ROOMS.length; i++) {
    var t = toStr(TARGET_ROOMS[i]);
    if (!t) continue;
    if (s === t || s.indexOf(t + " ") === 0 || s.indexOf(t + "(") === 0) {
      return t;
    }
  }
  return "";
}

function isDuplicateRecent(room, sender, msg) {
  var now = Date.now();
  var key = room + "|" + sender + "|" + msg;
  if (RECENT_SENT[key] && (now - RECENT_SENT[key]) < 5000) {
    return true;
  }
  RECENT_SENT[key] = now;
  var keys = Object.keys(RECENT_SENT);
  if (keys.length > 80) {
    for (var i = 0; i < keys.length; i++) {
      if (now - RECENT_SENT[keys[i]] > 15000) delete RECENT_SENT[keys[i]];
    }
  }
  return false;
}

function sendToGoogleSheet(room, sender, msg) {
  if (!room || !msg) return;
  if (!GAS_WEBAPP_URL || GAS_WEBAPP_URL.indexOf("https://script.google.com/") !== 0) {
    Log.e("[설정필요] GAS_WEBAPP_URL에 구글 Apps Script 웹 앱 URL을 입력하세요.");
    return;
  }
  if (isDuplicateRecent(room, sender, msg)) return;

  Log.i("[구글시트 전송] 방=[" + room + "] 보낸이=[" + sender + "]");

  new java.lang.Thread({
    run: function () {
      var conn = null;
      try {
        var url = new java.net.URL(GAS_WEBAPP_URL);
        conn = url.openConnection();
        conn.setRequestMethod("POST");
        conn.setInstanceFollowRedirects(true);
        conn.setConnectTimeout(12000);
        conn.setReadTimeout(12000);
        conn.setDoOutput(true);
        conn.setRequestProperty("Content-Type", "application/json; charset=UTF-8");
        conn.setRequestProperty("User-Agent", "Android-Kakao3Rooms-GAS");

        var payloadObj = {
          id: "k-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
          room: room,
          sender: sender,
          message: msg,
          receivedAt: new Date().toISOString()
        };
        if (API_SECRET) payloadObj.secret = API_SECRET;

        var os = conn.getOutputStream();
        var writer = new java.io.OutputStreamWriter(os, "UTF-8");
        writer.write(JSON.stringify(payloadObj));
        writer.flush();
        writer.close();
        os.close();

        var code = conn.getResponseCode();
        // Google Apps Script POST는 정상 처리 후 302 리다이렉트 또는 200 응답을 반환함
        if (code >= 200 && code < 400) {
          Log.i("[전송성공 HTTP " + code + "] 방=[" + room + "] 보낸이=[" + sender + "]");
        } else {
          Log.e("[전송실패 HTTP " + code + "] GAS 웹 앱 URL 및 '모든 사용자' 배포 권한을 확인하세요.");
        }
      } catch (e) {
        Log.e("[구글시트 전송 오류] " + e);
      } finally {
        if (conn !== null) conn.disconnect();
      }
    }
  }).start();
}

function onNotificationPosted(sbn, sm) {
  try {
    if (!sbn || String(sbn.getPackageName()) !== "com.kakao.talk") return;
    var notif = sbn.getNotification();
    if (!notif || !notif.extras) return;
    if ((notif.flags & 512) !== 0) return;

    var extras = notif.extras;
    var subText = toStr(extras.get("android.subText"));
    var convTitle = toStr(extras.get("android.conversationTitle"));
    var hiddenConv = toStr(extras.get("android.hiddenConversationTitle"));
    var summaryText = toStr(extras.get("android.summaryText"));
    var titleBig = toStr(extras.get("android.title.big"));
    var title = toStr(extras.get("android.title"));
    var msg = toStr(extras.get("android.bigText")) || toStr(extras.get("android.text"));

    var msgSender = "";
    try {
      var msgs = extras.getParcelableArray("android.messages");
      if (msgs && msgs.length > 0) {
        var lastB = msgs[msgs.length - 1];
        if (lastB) {
          if (!msg) msg = toStr(lastB.get("text"));
          msgSender = toStr(lastB.get("sender"));
          if (!msgSender && lastB.get("sender_person")) {
            msgSender = toStr(lastB.get("sender_person").getName());
          }
        }
      }
    } catch (mErr) {}

    if (!msg) return;

    var matchedRoom =
      matchTargetRoom(subText) ||
      matchTargetRoom(convTitle) ||
      matchTargetRoom(hiddenConv) ||
      matchTargetRoom(summaryText) ||
      matchTargetRoom(titleBig) ||
      matchTargetRoom(title);

    var hasExplicitRoomField = Boolean(subText || convTitle || hiddenConv || summaryText);
    if (!matchedRoom && hasExplicitRoomField) {
      return;
    }

    if (!matchedRoom) {
      if (!FALLBACK_WHEN_NO_ROOM_NAME) return;
      if (extras.containsKey("android.isGroupConversation") && !extras.getBoolean("android.isGroupConversation")) {
        return;
      }
      matchedRoom = (msg.indexOf("재고현황") !== -1) ? (TARGET_ROOMS[1] || "매입방") : (TARGET_ROOMS[0] || "매출방");
    }

    var sender = msgSender || ((title && title !== matchedRoom) ? title : "발신자");
    sendToGoogleSheet(matchedRoom, sender, msg);
  } catch (e) {
    Log.e("[알림파싱 오류] " + e);
  }
}

function response(room, msg, sender, isGroupChat) {
  try {
    if (!room || !msg) return;
    var matchedRoom = matchTargetRoom(room);
    if (!matchedRoom) {
      if (room === "DEBUG ROOM") {
        Log.i("[디버그방 안내] 방 이름을 " + TARGET_ROOMS.join(" / ") + " 중 하나로 바꿔 보내세요.");
        return;
      }
      if (FALLBACK_WHEN_NO_ROOM_NAME && isGroupChat !== false) {
        matchedRoom = (toStr(msg).indexOf("재고현황") !== -1) ? (TARGET_ROOMS[1] || "매입방") : (TARGET_ROOMS[0] || "매출방");
      } else {
        return;
      }
    }
    sendToGoogleSheet(matchedRoom, toStr(sender) || "발신자", toStr(msg));
  } catch (topErr) {
    Log.e("[실행 오류] " + topErr);
  }
}
