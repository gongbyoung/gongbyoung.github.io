/* =========================================================================
   9. GitHub Private 카톡 즉시 자동 동기화 + 모바일 초대형 UI(최대 220%) 확장
      - 페이지 로딩·로그인 시 버튼 없이 즉시 카톡 데이터를 불러와 실행합니다.
      - 60초 주기 및 화면 복귀 시 자동 갱신됩니다.
   ========================================================================= */

(function () {
  const GH_CONFIG = {
    owner: "gongbyoung",
    repo: "Private",
    branch: "main",
    dataPath: "data/kakao-logs.json"
  };

  let syncIntervalId = null;
  let isSyncingNow = false;
  let lastPayloadSignature = "";
  let lastStockMessageId = "";

  // 설정 모달 열기 & 기존 팝업 닫기 확장
  function openMfSettingsModal() {
    if (typeof window.closeAllBottomPopups === "function") {
      window.closeAllBottomPopups();
    }
    const modal = document.getElementById("mfSettingsModal");
    const backdrop = document.getElementById("bottomPopupBackdrop");
    if (modal) modal.classList.add("open");
    if (backdrop) backdrop.classList.add("open");
  }
  window.openMfSettingsModal = openMfSettingsModal;

  const origCloseAll = window.closeAllBottomPopups;
  window.closeAllBottomPopups = function () {
    const modal = document.getElementById("mfSettingsModal");
    if (modal) modal.classList.remove("open");
    if (typeof origCloseAll === "function") {
      origCloseAll();
    }
  };

  // 1) 기존 setUiZoom(최대 150% 제한)을 최대 220%까지 확장
  function setUiZoomExpanded(zoomPct, skipSave) {
    let val = parseInt(zoomPct, 10);
    if (isNaN(val)) val = window.innerWidth <= 900 ? 140 : 125;
    val = Math.max(100, Math.min(220, val));
    if (typeof currentUiZoom !== "undefined") {
      currentUiZoom = val;
    }
    document.documentElement.style.setProperty("--ui-zoom", (val / 100).toFixed(2));

    const sTop = document.getElementById("uiZoomSlider");
    const vTop = document.getElementById("uiZoomValue");
    const sP1 = document.getElementById("uiZoomSliderPage1");
    const vP1 = document.getElementById("uiZoomValuePage1");

    if (sTop) { sTop.max = "220"; sTop.value = String(val); }
    if (vTop) vTop.innerText = val + "%";
    if (sP1) { sP1.max = "220"; sP1.value = String(val); }
    if (vP1) vP1.innerText = val + "%";

    if (!skipSave) {
      try { localStorage.setItem("mf_ui_zoom", String(val)); } catch (e) {}
    }
  }
  window.setUiZoom = setUiZoomExpanded;

  function applyMobileFriendlyDefaults() {
    const isPhone = window.innerWidth <= 900;
    const savedZoom = (() => {
      try { return parseInt(localStorage.getItem("mf_ui_zoom") || "", 10); } catch (e) { return NaN; }
    })();
    if (isPhone) {
      if (typeof window.setUiMode === "function") {
        window.setUiMode("mobile", true);
      }
      setUiZoomExpanded(!isNaN(savedZoom) && savedZoom >= 120 ? savedZoom : 140, true);
    } else {
      setUiZoomExpanded(!isNaN(savedZoom) ? savedZoom : 125, true);
    }
  }

  function formatKstShort(isoStr) {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return "";
    const kst = new Date(d.getTime() + 9 * 60 * 60 * 1000);
    const mm = String(kst.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(kst.getUTCDate()).padStart(2, "0");
    const hh = String(kst.getUTCHours()).padStart(2, "0");
    const min = String(kst.getUTCMinutes()).padStart(2, "0");
    return mm + "/" + dd + " " + hh + ":" + min;
  }

  // 매입방·직원방에 공유된 최신 '재고현황' 카톡 메시지 자동 감지
  function findLatestStockMessage(list) {
    if (!Array.isArray(list) || list.length === 0) return null;
    const sorted = list.slice().sort(function (a, b) {
      return (Date.parse(b.receivedAt) || 0) - (Date.parse(a.receivedAt) || 0);
    });

    function isStockReportText(msg) {
      const text = String(msg || "").trim();
      if (!text) return false;
      const lineCount = text.split(/\r?\n/).filter(function (l) { return l.trim().length > 0; }).length;
      if (text.indexOf("재고현황") !== -1 && lineCount >= 2) return true;
      if (lineCount >= 4 && /(대산|포크|정담)/.test(text) && /(박스|박|봉|kg)/i.test(text)) return true;
      return false;
    }

    // 1순위: 매입방 또는 직원방에 공유된 재고현황 메시지
    const fromTargetRoom = sorted.find(function (item) {
      if (!item || !item.message) return false;
      const room = String(item.room || "");
      return /(매입|직원)/.test(room) && isStockReportText(item.message);
    });
    if (fromTargetRoom) return fromTargetRoom;

    // 2순위(예비): 방 이름이 달라도 3개 연동 방 중 '재고현황' 양식이 올라온 최신 메시지
    return sorted.find(function (item) {
      if (!item || !item.message) return false;
      return String(item.message).indexOf("재고현황") !== -1 && isStockReportText(item.message);
    }) || null;
  }

  function applyAutoStockFromKakao(list) {
    const stockMsg = findLatestStockMessage(list);
    const statusEl = document.getElementById("stockAutoSyncStatus");
    if (!stockMsg) {
      if (statusEl) {
        statusEl.textContent = "매입방·직원방에 공유된 최신 재고현황 카톡을 대기 중입니다.";
      }
      return false;
    }

    const msgKey = (stockMsg.id || "") + "|" + String(stockMsg.message || "").length;
    const stockArea = document.getElementById("stockTextarea");
    const roomLabel = stockMsg.room || "매입/직원방";
    const timeLabel = formatKstShort(stockMsg.receivedAt);

    if (msgKey === lastStockMessageId && typeof stockItems !== "undefined" && stockItems.length > 0) {
      if (statusEl) {
        statusEl.textContent = "✅ [" + roomLabel + "] " + timeLabel + " 재고현황 최신 유지 중";
      }
      return false;
    }

    lastStockMessageId = msgKey;
    if (stockArea) {
      stockArea.value = String(stockMsg.message || "").trim();
    }
    if (typeof parseAndApplyStock === "function") {
      parseAndApplyStock(false, true);
    }
    if (typeof renderStockOrganizationPage === "function") {
      renderStockOrganizationPage();
    }
    if (typeof renderDiffTable === "function") {
      renderDiffTable();
    }
    if (statusEl) {
      statusEl.textContent = "✅ [" + roomLabel + "] " + timeLabel + " 재고현황 자동 반영 완료";
    }
    return true;
  }

  function toKstKakaoLine(entry) {
    const d = new Date(entry.receivedAt);
    if (isNaN(d.getTime())) return null;
    const kst = new Date(d.getTime() + 9 * 60 * 60 * 1000);
    const y = kst.getUTCFullYear();
    const m = kst.getUTCMonth() + 1;
    const day = kst.getUTCDate();
    const h24 = kst.getUTCHours();
    const min = String(kst.getUTCMinutes()).padStart(2, "0");
    const ampm = h24 >= 12 ? "오후" : "오전";
    let h12 = h24 % 12;
    if (h12 === 0) h12 = 12;

    const safeSender = String(entry.sender || entry.room || "발신자")
      .replace(/[:\r\n]/g, " ")
      .trim();
    const safeMsg = String(entry.message || "").replace(/\r\n/g, "\n").trim();
    if (!safeMsg) return null;

    return {
      ts: d.getTime(),
      text: y + "년 " + m + "월 " + day + "일 " + ampm + " " + h12 + ":" + min + ", " + safeSender + " : " + safeMsg
    };
  }

  async function loadKakaoFromPrivateGithub(isSilentAuto) {
    if (isSyncingNow) return;
    const token = typeof window.getActivePrivateToken === "function"
      ? window.getActivePrivateToken()
      : (sessionStorage.getItem("mf_session_gh_token") || "");

    if (!token) return;

    const statusEl = document.getElementById("ghSyncStatus");
    const daysEl = document.getElementById("ghSyncDaysSelect");
    const daysVal = Number(daysEl ? daysEl.value : "2");

    isSyncingNow = true;
    if (statusEl) statusEl.textContent = "⏳ 최신 카톡·재고 자동 동기화 중...";

    try {
      const apiUrl =
        "https://api.github.com/repos/" +
        encodeURIComponent(GH_CONFIG.owner) + "/" +
        encodeURIComponent(GH_CONFIG.repo) +
        "/contents/" + GH_CONFIG.dataPath +
        "?ref=" + encodeURIComponent(GH_CONFIG.branch) +
        "&t=" + Date.now();

      const res = await fetch(apiUrl, {
        headers: {
          Authorization: "Bearer " + token,
          Accept: "application/vnd.github.raw+json"
        }
      });

      if (res.status === 401 || res.status === 403) {
        throw new Error("보안 키 권한 오류");
      }
      if (res.status === 404) {
        throw new Error("data/kakao-logs.json 없음");
      }
      if (!res.ok) {
        throw new Error("GitHub 오류 (HTTP " + res.status + ")");
      }

      const rawList = await res.json();
      const list = Array.isArray(rawList) ? rawList : (rawList && (rawList.logs || rawList.messages || rawList.items || rawList.data)) || [];
      window.mfIncomingKakaoLogs = list;
      try {
        var roomLogs = list.filter(function (x) { return x && /(매입|직원)/.test(String(x.room || "")); }).slice(-1000);
        var otherLogs = list.filter(function (x) { return x && !/(매입|직원)/.test(String(x.room || "")); }).slice(-200);
        localStorage.setItem("mf_incoming_kakao_logs_v1", JSON.stringify(roomLogs.concat(otherLogs)));
      } catch (e) {}

      // 1) 매입방·직원방에 공유된 최신 재고현황 자동 반영
      const stockUpdated = applyAutoStockFromKakao(list);

      // 2) 발주/계근 카톡 필터링 및 반영
      var kstNowWd = new Date(Date.now() + 9 * 3600000).getUTCDay();
      var effectiveDays = daysVal;
      if (daysVal > 0 && daysVal < 4 && (kstNowWd === 0 || kstNowWd === 1 || kstNowWd === 6)) {
        effectiveDays = 4;
      }
      const cutoff = effectiveDays > 0 ? Date.now() - effectiveDays * 86400000 : 0;
      const filtered = list.filter(function (item) {
        if (!item || !item.message) return false;
        if (cutoff > 0) {
          const t = Date.parse(item.receivedAt);
          if (!isNaN(t) && t < cutoff) return false;
        }
        return true;
      });

      const nowStr = new Date().toTimeString().slice(0, 8);
      if (filtered.length === 0) {
        if (statusEl) statusEl.textContent = "자동 연동 중 · " + nowStr + " (해당 기간 0건)";
        if (stockUpdated && typeof onFilterCriteriaChange === "function") {
          onFilterCriteriaChange(true);
        }
        if (typeof window.renderInboundPurchaseProposals === "function") window.renderInboundPurchaseProposals();
        if (typeof window.renderStaffNoticesList === "function") window.renderStaffNoticesList();
        return;
      }

      const sig = daysVal + "|" + filtered.length + "|" + (filtered[0].id || "") + "|" + (filtered[filtered.length - 1].id || "");
      if (isSilentAuto && sig === lastPayloadSignature && allChatItems.length > 0 && !stockUpdated) {
        if (statusEl) statusEl.textContent = "✅ 최신 유지 중 · " + nowStr + " (" + filtered.length + "건)";
        if (typeof window.renderInboundPurchaseProposals === "function") window.renderInboundPurchaseProposals();
        if (typeof window.renderStaffNoticesList === "function") window.renderStaffNoticesList();
        return;
      }
      lastPayloadSignature = sig;

      const lines = filtered
        .map(toKstKakaoLine)
        .filter(Boolean)
        .sort(function (a, b) { return a.ts - b.ts; })
        .map(function (x) { return x.text; });

      const combinedText = lines.join("\n");

      allChatItems = [];
      parseSingleKakaoText(combinedText);

      allChatItems.sort(function (a, b) {
        if (a.dateFull !== b.dateFull) return a.dateFull.localeCompare(b.dateFull);
        return a.timeMins - b.timeMins;
      });
      allChatItems.forEach(function (item, idx) { item.idx = idx; });

      if (typeof inferDeliveryDatesForAllItems === "function") {
        inferDeliveryDatesForAllItems();
      }
      if (allChatItems.length > 0) {
        const targetDateEl = document.getElementById("orderTargetDate");
        if (targetDateEl && !targetDateEl.dataset.userPicked) {
          targetDateEl.value = typeof getSmartCurrentOrderDate === "function"
            ? getSmartCurrentOrderDate()
            : targetDateEl.value;
        }
      }
      if (typeof updateLastOrderInputTimePill === "function") {
        updateLastOrderInputTimePill();
      }

      const orderCnt = allChatItems.filter(function (x) { return x.type === "발주"; }).length;
      const weightCnt = allChatItems.filter(function (x) { return x.type === "계근"; }).length;

      const msgEl = document.getElementById("kakaoLoadMsg");
      if (msgEl) {
        msgEl.innerText =
          "✅ 자동 로딩 완료 (" + filtered.length + "건 수신 → 순수발주 " + orderCnt + "건 / 계근 " + weightCnt + "건)";
      }
      if (statusEl) {
        let newestTs = 0;
        filtered.forEach(function (it) {
          const t = Date.parse(it && it.receivedAt);
          if (!isNaN(t) && t > newestTs) newestTs = t;
        });
        const newestStr = newestTs > 0 ? formatKstShort(new Date(newestTs).toISOString()) : "-";
        const lagHours = newestTs > 0 ? Math.floor((Date.now() - newestTs) / 3600000) : 0;
        if (lagHours >= 3) {
          statusEl.textContent = "⚠️ 동기화 완료 · 메신저봇 마지막 전송 " + newestStr + " (" + lagHours + "시간 전 — 폰 메신저봇 확인)";
          statusEl.style.color = "#b45309";
        } else {
          statusEl.textContent = "✅ 자동 동기화 완료 · 마지막 수신 " + newestStr;
          statusEl.style.color = "#047857";
        }
      }

      if (typeof saveStateToBrowser === "function") {
        saveStateToBrowser("GitHub Private 카톡·재고 자동 동기화");
      }
      if (typeof onFilterCriteriaChange === "function") {
        onFilterCriteriaChange(true);
      }
      if (typeof window.renderInboundPurchaseProposals === "function") {
        window.renderInboundPurchaseProposals();
      }
      if (typeof window.renderStaffNoticesList === "function") {
        window.renderStaffNoticesList();
      }
    } catch (err) {
      if (statusEl) statusEl.textContent = "⚠️ " + (err.message || "자동 동기화 실패");
    } finally {
      isSyncingNow = false;
    }
  }

  function startAutoKakaoSync() {
    loadKakaoFromPrivateGithub(true);
    if (syncIntervalId) clearInterval(syncIntervalId);
    syncIntervalId = setInterval(function () {
      if (document.visibilityState === "visible") {
        loadKakaoFromPrivateGithub(true);
      }
    }, 60000);
  }

  function stopAutoKakaoSync() {
    if (syncIntervalId) {
      clearInterval(syncIntervalId);
      syncIntervalId = null;
    }
    lastPayloadSignature = "";
    lastStockMessageId = "";
  }

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible" && sessionStorage.getItem("mf_session_gh_token")) {
      loadKakaoFromPrivateGithub(true);
    }
  });

  window.loadKakaoFromPrivateGithub = loadKakaoFromPrivateGithub;
  window.startAutoKakaoSync = startAutoKakaoSync;
  window.stopAutoKakaoSync = stopAutoKakaoSync;

  async function readFileAutoEncodingAsync(file) {
    const buf = await file.arrayBuffer();
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(buf);
    } catch (_) {
      try { return new TextDecoder("euc-kr").decode(buf); }
      catch (__) { return new TextDecoder("utf-8").decode(buf); }
    }
  }

  function parseKakaoExportToPrivateEntries(text, roomName) {
    const cleaned = String(text || "").replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, "");
    const lines = cleaned.split(/\r?\n/);
    const nowKst = new Date(Date.now() + 9 * 3600000);
    let curDate = nowKst.toISOString().slice(0, 10);

    const pcRe = /^(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일\s+(오전|오후)\s*(\d{1,2}:\d{2}),\s*(.*?)\s*:\s*(.*)$/;
    const dotRe = /^(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})\.?\s*(?:\([월화수목금토일]\)\s*)?(오전|오후)?\s*(\d{1,2}:\d{2}),\s*(.*?)\s*:\s*(.*)$/;
    const mobRe = /^\[(.*?)\]\s*\[(오전|오후)\s*(\d{1,2}:\d{2})\]\s*(.*)$/;
    const dateLineRe = /(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일/;

    const out = [];
    let cur = null;

    function toIsoUtc(dateStr, ampm, hmStr) {
      const parts = String(hmStr || "0:0").split(":");
      let h = parseInt(parts[0], 10) || 0;
      const m = parseInt(parts[1], 10) || 0;
      if (ampm === "오후" && h < 12) h += 12;
      if (ampm === "오전" && h === 12) h = 0;
      const kstIso = `${dateStr}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00+09:00`;
      const t = Date.parse(kstIso);
      return isNaN(t) ? new Date().toISOString() : new Date(t).toISOString();
    }

    function pushCur() {
      if (!cur) return;
      const msg = String(cur.message || "").trim();
      if (!msg || msg === "메시지가 삭제되었습니다." || /^저장한 날짜\s*:/.test(msg)) {
        cur = null;
        return;
      }
      const keySrc = `${cur.room}|${cur.receivedAt}|${cur.sender}|${msg.slice(0, 40)}`;
      let hash = 0;
      for (let i = 0; i < keySrc.length; i++) {
        hash = ((hash << 5) - hash + keySrc.charCodeAt(i)) | 0;
      }
      cur.id = `web_${Math.abs(hash).toString(36)}_${Date.parse(cur.receivedAt) || Date.now()}`;
      cur.message = msg;
      out.push(cur);
      cur = null;
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      if (/^저장한 날짜\s*:/.test(line) || line === "메시지가 삭제되었습니다." || line.includes("초대했습니다")) continue;

      if (line.includes("---") && line.includes("년")) {
        const dm = line.match(dateLineRe);
        if (dm) {
          curDate = `${dm[1]}-${String(dm[2]).padStart(2, "0")}-${String(dm[3]).padStart(2, "0")}`;
        }
        continue;
      }
      if (/^\d{4}년\s*\d{1,2}월\s*\d{1,2}일\s+(오전|오후)\s*\d{1,2}:\d{2}$/.test(line)) continue;

      const mPc = line.match(pcRe);
      if (mPc) {
        pushCur();
        curDate = `${mPc[1]}-${String(mPc[2]).padStart(2, "0")}-${String(mPc[3]).padStart(2, "0")}`;
        cur = { room: roomName, sender: mPc[6].trim(), message: mPc[7], receivedAt: toIsoUtc(curDate, mPc[4], mPc[5]) };
        continue;
      }
      const mDot = line.match(dotRe);
      if (mDot) {
        pushCur();
        curDate = `${mDot[1]}-${String(mDot[2]).padStart(2, "0")}-${String(mDot[3]).padStart(2, "0")}`;
        cur = { room: roomName, sender: mDot[6].trim(), message: mDot[7], receivedAt: toIsoUtc(curDate, mDot[4] || "", mDot[5]) };
        continue;
      }
      const mMob = line.match(mobRe);
      if (mMob) {
        pushCur();
        cur = { room: roomName, sender: mMob[1].trim(), message: mMob[4], receivedAt: toIsoUtc(curDate, mMob[2], mMob[3]) };
        continue;
      }
      if (cur) {
        cur.message += "\n" + line;
      }
    }
    pushCur();
    return out;
  }

  function decodeBase64Utf8(b64) {
    const bin = atob(String(b64 || "").replace(/\s+/g, ""));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder("utf-8").decode(bytes);
  }

  function encodeUtf8Base64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  async function uploadKakaoTxtToPrivateGithub(roomName, event) {
    const files = event && event.target && event.target.files;
    if (!files || files.length === 0) return;

    const statusEl = document.getElementById("kakaoTxtSyncStatus");
    const token = typeof window.getActivePrivateToken === "function"
      ? window.getActivePrivateToken()
      : (sessionStorage.getItem("mf_session_gh_token") || "");

    if (!token) {
      if (statusEl) statusEl.textContent = "⚠️ 로그인 토큰이 없어 Private 서버에 저장할 수 없습니다.";
      event.target.value = "";
      return;
    }

    if (statusEl) statusEl.textContent = `⏳ ${roomName} .txt 분석 및 Private 병합 중...`;

    try {
      let newEntries = [];
      for (let i = 0; i < files.length; i++) {
        const text = await readFileAutoEncodingAsync(files[i]);
        newEntries = newEntries.concat(parseKakaoExportToPrivateEntries(text, roomName));
      }

      if (newEntries.length === 0) {
        if (statusEl) statusEl.textContent = "⚠️ 선택한 파일에서 카톡 메시지를 찾지 못했습니다.";
        event.target.value = "";
        return;
      }

      const apiUrl =
        "https://api.github.com/repos/" +
        encodeURIComponent(GH_CONFIG.owner) + "/" +
        encodeURIComponent(GH_CONFIG.repo) +
        "/contents/" + GH_CONFIG.dataPath;

      const metaRes = await fetch(apiUrl + "?ref=" + encodeURIComponent(GH_CONFIG.branch) + "&t=" + Date.now(), {
        headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" }
      });
      if (!metaRes.ok) throw new Error("Private 파일 메타 조회 실패 (HTTP " + metaRes.status + ")");
      const meta = await metaRes.json();

      let rawJsonText = "";
      if (meta && meta.content) {
        rawJsonText = decodeBase64Utf8(meta.content);
      } else {
        const rawRes = await fetch(apiUrl + "?ref=" + encodeURIComponent(GH_CONFIG.branch) + "&t=" + Date.now(), {
          headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github.raw+json" }
        });
        if (!rawRes.ok) throw new Error("Private 원본 JSON 조회 실패 (HTTP " + rawRes.status + ")");
        rawJsonText = await rawRes.text();
      }

      const parsedRaw = JSON.parse(rawJsonText || "[]");
      const isWrappedObj = !Array.isArray(parsedRaw) && parsedRaw && typeof parsedRaw === "object";
      const existingList = Array.isArray(parsedRaw)
        ? parsedRaw
        : (parsedRaw.logs || parsedRaw.messages || parsedRaw.items || parsedRaw.data || []);

      const dedupKey = (it) => {
        const t = Date.parse(it.receivedAt);
        const minBucket = isNaN(t) ? String(it.receivedAt || "") : String(Math.floor(t / 60000));
        const sender = String(it.sender || "").trim();
        const msg = String(it.message || "").replace(/\s+/g, "").slice(0, 60);
        return `${minBucket}|${sender}|${msg}`;
      };

      const seen = new Set(existingList.map(dedupKey));
      let addedCount = 0;
      const merged = existingList.slice();
      newEntries.forEach((ne) => {
        const k = dedupKey(ne);
        if (!seen.has(k)) {
          seen.add(k);
          merged.push(ne);
          addedCount++;
        }
      });

      merged.sort((a, b) => (Date.parse(a.receivedAt) || 0) - (Date.parse(b.receivedAt) || 0));

      let outPayload = merged;
      if (isWrappedObj) {
        const copyObj = Object.assign({}, parsedRaw);
        if (Array.isArray(parsedRaw.logs)) copyObj.logs = merged;
        else if (Array.isArray(parsedRaw.messages)) copyObj.messages = merged;
        else if (Array.isArray(parsedRaw.items)) copyObj.items = merged;
        else copyObj.data = merged;
        outPayload = copyObj;
      }

      const putRes = await fetch(apiUrl, {
        method: "PUT",
        headers: {
          Authorization: "Bearer " + token,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: `Web 보정: ${roomName} 카톡 내보내기 +${addedCount}건 병합`,
          content: encodeUtf8Base64(JSON.stringify(outPayload, null, 2)),
          sha: meta.sha,
          branch: GH_CONFIG.branch
        })
      });

      if (!putRes.ok) {
        const errBody = await putRes.text().catch(() => "");
        throw new Error(`Private 저장 실패 (HTTP ${putRes.status}) ${errBody.slice(0, 80)}`);
      }

      lastPayloadSignature = "";
      await loadKakaoFromPrivateGithub(false);
      if (statusEl) {
        statusEl.textContent = `✅ ${roomName} 신규 ${addedCount}건 병합 → Private 저장 및 화면 반영 완료! (파일 총 ${newEntries.length}건 중 중복 제외)`;
      }
    } catch (err) {
      if (statusEl) statusEl.textContent = "⚠️ " + (err.message || "Private 업데이트 실패");
    } finally {
      event.target.value = "";
    }
  }
  window.uploadKakaoTxtToPrivateGithub = uploadKakaoTxtToPrivateGithub;

  function bootSyncAndUi() {
    if (typeof toggleOnlyOrder === "function") window.toggleOnlyOrder = toggleOnlyOrder;
    if (typeof toggleKnownClient === "function") window.toggleKnownClient = toggleKnownClient;

    // 사용자가 날짜를 직접 바꾸면 자동 덮어쓰기 방지
    const dateInput = document.getElementById("orderTargetDate");
    if (dateInput) {
      dateInput.addEventListener("change", function () {
        dateInput.dataset.userPicked = "1";
      });
    }

    applyMobileFriendlyDefaults();
    // 이미 로그인 세션이 살아있다면 페이지 로딩 즉시 실행
    if (sessionStorage.getItem("mf_session_gh_token") && sessionStorage.getItem("mf_logged_in_user_id")) {
      startAutoKakaoSync();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootSyncAndUi);
  } else {
    bootSyncAndUi();
  }
})();
