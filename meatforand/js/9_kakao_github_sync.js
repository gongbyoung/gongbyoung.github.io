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
    dataPath: "data/kakao-logs.json",
    clientsPaths: ["clients.csv", "data/clients.csv"]
  };
  const GAS_URL_STORAGE_KEY = "mf_gas_webapp_url_v1";
  const DEFAULT_GAS_WEBAPP_URL = "https://script.google.com/macros/s/AKfycby3xOKQAWdXUzDpj5FtEWAlplul_4LlzzGYw_O6rFrsGJsSenJLDrBXie9ORLVyuZKD/exec";

  function getActiveGasWebAppUrl() {
    try {
      const saved = String(localStorage.getItem(GAS_URL_STORAGE_KEY) || "").trim();
      return saved || DEFAULT_GAS_WEBAPP_URL;
    } catch (e) {
      return DEFAULT_GAS_WEBAPP_URL;
    }
  }

  function saveGasWebAppUrl() {
    const inp = document.getElementById("gasWebAppUrlInput");
    const val = String(inp ? inp.value : "").trim();
    if (val && val.indexOf("https://script.google.com/") !== 0) {
      alert("https://script.google.com/ 로 시작하는 구글 Apps Script 웹 앱 URL을 입력해주세요.");
      return;
    }
    try { localStorage.setItem(GAS_URL_STORAGE_KEY, val); } catch (e) {}
    lastPayloadSignature = "";
    if (typeof showToast === "function") {
      showToast(val ? "구글 시트 연동 URL 저장 완료! 즉시 불러옵니다." : "구글 시트 연동 해제됨 (GitHub 기본 연동)");
    }
    loadKakaoFromPrivateGithub(false);
  }

  function clearGasWebAppUrl() {
    const inp = document.getElementById("gasWebAppUrlInput");
    if (inp) inp.value = "";
    try { localStorage.removeItem(GAS_URL_STORAGE_KEY); } catch (e) {}
    lastPayloadSignature = "";
    loadKakaoFromPrivateGithub(false);
  }

  let syncIntervalId = null;
  let isSyncingNow = false;
  let lastPayloadSignature = "";
  let lastStockMessageId = "";
  let lastClientsSignature = "";
  let lastClientsFetchAt = 0;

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

  async function loadClientsFromPrivateGithub(token, isSilentAuto) {
    if (!token || typeof processClientCsvText !== "function") return false;
    const now = Date.now();
    // 자동 폴링 시에는 5분(300초) 주기로만 거래처 CSV 변경 여부를 확인
    if (isSilentAuto && lastClientsSignature && (now - lastClientsFetchAt) < 300000) {
      return false;
    }

    for (let i = 0; i < GH_CONFIG.clientsPaths.length; i++) {
      const cPath = GH_CONFIG.clientsPaths[i];
      const apiUrl =
        "https://api.github.com/repos/" +
        encodeURIComponent(GH_CONFIG.owner) + "/" +
        encodeURIComponent(GH_CONFIG.repo) +
        "/contents/" + cPath +
        "?ref=" + encodeURIComponent(GH_CONFIG.branch) +
        "&t=" + now;

      try {
        const res = await fetch(apiUrl, {
          headers: {
            Authorization: "Bearer " + token,
            Accept: "application/vnd.github.raw+json"
          }
        });
        if (res.status === 404) continue;
        if (!res.ok) return false;

        const buf = await res.arrayBuffer();
        let text = new TextDecoder("utf-8").decode(buf);
        if (text.indexOf("\ufffd") !== -1) {
          text = new TextDecoder("euc-kr").decode(buf);
        }

        const sig = (res.headers.get("etag") || "") + "|" + text.length + "|" + text.slice(0, 120);
        lastClientsFetchAt = now;
        if (sig === lastClientsSignature && typeof clientDB !== "undefined" && clientDB.length > 100) {
          return false;
        }
        lastClientsSignature = sig;

        processClientCsvText(text, true);
        if (typeof saveStateToBrowser === "function") {
          saveStateToBrowser("GitHub Private 거래처 자동 동기화");
        }
        return true;
      } catch (e) {
        return false;
      }
    }
    lastClientsFetchAt = now;
    return false;
  }

  async function fetchKakaoLogsFromGas(gasUrl, effectiveDays) {
    const sep = gasUrl.indexOf("?") >= 0 ? "&" : "?";
    const url = gasUrl + sep + "days=" + encodeURIComponent(String(effectiveDays > 0 ? effectiveDays : 0)) + "&t=" + Date.now();
    const res = await fetch(url);
    if (!res.ok) throw new Error("구글 시트 응답 오류 (HTTP " + res.status + ")");
    const data = await res.json();
    if (data && data.ok === false) throw new Error(data.error || "구글 시트 오류");
    return Array.isArray(data) ? data : (data && Array.isArray(data.logs) ? data.logs : []);
  }

  async function loadKakaoFromPrivateGithub(isSilentAuto) {
    if (isSyncingNow) return;
    const token = typeof window.getActivePrivateToken === "function"
      ? window.getActivePrivateToken()
      : (sessionStorage.getItem("mf_session_gh_token") || "");
    const gasUrl = getActiveGasWebAppUrl();

    if (!token && !gasUrl) return;

    const statusEl = document.getElementById("ghSyncStatus");
    const daysEl = document.getElementById("ghSyncDaysSelect");
    const daysVal = Number(daysEl ? daysEl.value : "2");

    isSyncingNow = true;
    if (statusEl) {
      statusEl.textContent = gasUrl
        ? "⏳ 구글 시트 실시간 카톡·재고 동기화 중..."
        : "⏳ 최신 거래처·카톡·재고 자동 동기화 중...";
    }

    try {
      // 0) Private 저장소의 clients.csv가 있으면 발주 파싱 전에 먼저 병합 (Actions 0분 소모)
      if (token) {
        await loadClientsFromPrivateGithub(token, isSilentAuto);
      }

      var kstNowWd = new Date(Date.now() + 9 * 3600000).getUTCDay();
      var effectiveDays = daysVal;
      if (daysVal > 0 && daysVal < 4 && (kstNowWd === 0 || kstNowWd === 1 || kstNowWd === 6)) {
        effectiveDays = 4;
      }

      let list = [];
      if (gasUrl) {
        list = await fetchKakaoLogsFromGas(gasUrl, effectiveDays);
      } else {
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
        list = Array.isArray(rawList) ? rawList : (rawList && (rawList.logs || rawList.messages || rawList.items || rawList.data)) || [];
      }
      window.mfIncomingKakaoLogs = list;
      try {
        var roomLogs = list.filter(function (x) { return x && /(매입|직원)/.test(String(x.room || "")); }).slice(-400);
        var otherLogs = list.filter(function (x) { return x && !/(매입|직원)/.test(String(x.room || "")); }).slice(-200);
        localStorage.setItem("mf_incoming_kakao_logs_v1", JSON.stringify(roomLogs.concat(otherLogs)));
      } catch (e) {}

      // 1) 매입방·직원방에 공유된 최신 재고현황 자동 반영
      const stockUpdated = applyAutoStockFromKakao(list);

      // 2) 발주/계근 카톡 필터링 및 반영 (매입방·직원방 메시지는 발주 파싱과 분리하여 오탐/중복제외 방지)
      const cutoff = effectiveDays > 0 ? Date.now() - effectiveDays * 86400000 : 0;
      const filtered = list.filter(function (item) {
        if (!item || !item.message) return false;
        const room = String(item.room || "");
        if (/(매입|직원)/.test(room)) return false;
        if (cutoff > 0) {
          const t = Date.parse(item.receivedAt);
          if (!isNaN(t) && t < cutoff) return false;
        }
        return true;
      });

      const nowStr = new Date().toTimeString().slice(0, 8);
      if (filtered.length === 0) {
        if (statusEl) statusEl.textContent = "자동 연동 중 · " + nowStr + " (해당 기간 매출방 0건)";
        if (stockUpdated && typeof onFilterCriteriaChange === "function") {
          onFilterCriteriaChange(true);
        }
        return;
      }

      const sig = daysVal + "|" + filtered.map(function (x) { return (x.id || "") + "@" + (x.receivedAt || ""); }).join(",");
      if (isSilentAuto && sig === lastPayloadSignature && allChatItems.length > 0 && !stockUpdated) {
        if (statusEl) statusEl.textContent = "✅ 최신 유지 중 · " + nowStr + " (" + filtered.length + "건)";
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
        const lastItem = allChatItems[allChatItems.length - 1];
        const lastOrderItem = allChatItems.slice().reverse().find(function (x) { return x.type === "발주"; }) || lastItem;
        const defaultTarget = lastOrderItem.targetDeliveryDate || lastOrderItem.dateFull;
        const targetDateEl = document.getElementById("orderTargetDate");
        if (targetDateEl && !targetDateEl.dataset.userPicked) {
          targetDateEl.value = defaultTarget;
        }
      }

      const orderCnt = allChatItems.filter(function (x) { return x.type === "발주"; }).length;
      const weightCnt = allChatItems.filter(function (x) { return x.type === "계근"; }).length;

      const msgEl = document.getElementById("kakaoLoadMsg");
      if (msgEl) {
        msgEl.innerText =
          "✅ 자동 로딩 완료 (" + filtered.length + "건 수신 → 순수발주 " + orderCnt + "건 / 계근 " + weightCnt + "건)";
      }
      if (statusEl) {
        statusEl.textContent = "✅ 자동 동기화 완료 · " + nowStr;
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
    lastClientsSignature = "";
    lastClientsFetchAt = 0;
  }

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible" && sessionStorage.getItem("mf_session_gh_token")) {
      loadKakaoFromPrivateGithub(true);
    }
  });

  window.loadClientsFromPrivateGithub = loadClientsFromPrivateGithub;
  window.loadKakaoFromPrivateGithub = loadKakaoFromPrivateGithub;
  window.saveGasWebAppUrl = saveGasWebAppUrl;
  window.clearGasWebAppUrl = clearGasWebAppUrl;
  window.startAutoKakaoSync = startAutoKakaoSync;
  window.stopAutoKakaoSync = stopAutoKakaoSync;

  function bootSyncAndUi() {
    if (typeof toggleOnlyOrder === "function") window.toggleOnlyOrder = toggleOnlyOrder;
    if (typeof toggleKnownClient === "function") window.toggleKnownClient = toggleKnownClient;

    const gasInp = document.getElementById("gasWebAppUrlInput");
    if (gasInp) gasInp.value = getActiveGasWebAppUrl();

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
