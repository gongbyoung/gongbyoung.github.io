/* =========================================================================
   4. [페이지 3] 발주 목록 필터링·검색·정렬 및 6열 바둑판 렌더링
   ========================================================================= */
let orderSearchQuery = localStorage.getItem('mf_order_search') || '';
let orderSortMode = localStorage.getItem('mf_order_sort') || 'time'; // 'name' | 'time' | 'distance' | 'boxes'

function formatSenderShortName(sender) {
    if (!sender) return '';
    return String(sender)
        .replace(/\(주\)\s*미트포앤|주식회사\s*미트포앤|미트포앤/g, '')
        .replace(/\(.*?\)/g, '')
        .replace(/\s*(대표님|대표|이사님|이사|부장님|부장|차장님|차장|과장님|과장|대리님|대리|님)$/g, '')
        .trim() || sender;
}

function getOrderSortMetrics(item) {
    const bodyText = String(item.displayContent || item.content || '');
    const clientName = String(item.clientName || item.officialName || '');
    const addr = item.clientObj ? String(item.clientObj.addr || '') : '';

    let distKm = 0;
    if (typeof getCoordsForClient === 'function' && typeof haversineKm === 'function' && typeof WAREHOUSE_ORIGIN !== 'undefined') {
        const coords = getCoordsForClient(clientName, addr);
        distKm = haversineKm(WAREHOUSE_ORIGIN.lat, WAREHOUSE_ORIGIN.lng, coords.lat, coords.lng);
    }

    let boxScore = 0;
    if (typeof countOrderBoxesLooseAndItems === 'function') {
        const cnt = countOrderBoxesLooseAndItems(bodyText);
        boxScore = (Number(cnt.boxes) || 0) * 100 + (Number(cnt.loose) || 0) * 10 + (Number(cnt.items) || 0);
    } else {
        const boxMatches = [...bodyText.matchAll(/(\d+(?:\.\d+)?)\s*(?:박스|빡스|박|box|b)(?![a-zA-Z가-힣])/gi)];
        boxMatches.forEach(m => { boxScore += (parseFloat(m[1]) || 0) * 100; });
    }

    return { distKm, boxScore };
}

function setOrderSearchQuery(q) {
    orderSearchQuery = String(q || '');
    try { localStorage.setItem('mf_order_search', orderSearchQuery); } catch (e) {}
    renderOrdersTable();
}

function clearOrderSearchQuery() {
    orderSearchQuery = '';
    try { localStorage.setItem('mf_order_search', ''); } catch (e) {}
    const inp = document.getElementById('orderSearchInput');
    if (inp) inp.value = '';
    renderOrdersTable();
}

function setOrderSortMode(mode) {
    if (!['name', 'time', 'distance', 'boxes'].includes(mode)) mode = 'time';
    orderSortMode = mode;
    try { localStorage.setItem('mf_order_sort', mode); } catch (e) {}
    renderOrdersTable();
}

let deletedOrderKeySet = new Set();
try {
    const savedDelKeys = JSON.parse(localStorage.getItem('mf_deleted_order_keys_v1') || '[]');
    if (Array.isArray(savedDelKeys)) deletedOrderKeySet = new Set(savedDelKeys);
} catch (e) {}

function getOrderStableKey(item) {
    return item.itemKey || `${item.dateFull || ''}_${item.timeStr || ''}_${item.clientName || ''}_${(item.idx ?? 0)}`;
}

function setOrderPrevDay(itemIdx) {
    const item = allChatItems[itemIdx];
    if (!item) return;
    const baseDate = item.targetDeliveryDate || item.dateFull;
    const prevDay = typeof getPrevBusinessDay === 'function'
        ? getPrevBusinessDay(baseDate)
        : addDaysToDateStr(baseDate, -1);
    const key = getOrderStableKey(item);
    manualDelivMap[key] = prevDay;
    try { localStorage.setItem('mf_manual_deliv_dates', JSON.stringify(manualDelivMap)); } catch (e) {}
    if (typeof inferDeliveryDatesForAllItems === 'function') {
        inferDeliveryDatesForAllItems();
    }
    if (typeof recordLastUpdatedTime === 'function') {
        recordLastUpdatedTime(`${item.clientName} 납품일 전일(${toShortDate(prevDay)}) 지정`);
    }
    onFilterCriteriaChange(true);
}

const LEARNED_ORDER_EXCLUDES_KEY = 'mf_learned_order_excludes_v1';

const MANUAL_TYPE_OVERRIDES_KEY = 'mf_manual_type_overrides_v1';

function loadManualTypeOverrides() {
    try {
        const obj = JSON.parse(localStorage.getItem(MANUAL_TYPE_OVERRIDES_KEY) || '{}');
        return (obj && typeof obj === 'object') ? obj : {};
    } catch (e) {
        return {};
    }
}

function saveManualTypeOverrides(obj) {
    try {
        localStorage.setItem(MANUAL_TYPE_OVERRIDES_KEY, JSON.stringify(obj || {}));
    } catch (e) {}
}

function applyManualTypeOverridesToItems() {
    if (!Array.isArray(allChatItems) || allChatItems.length === 0) return;
    const map = loadManualTypeOverrides();
    if (!map || typeof map !== 'object') return;
    allChatItems.forEach(it => {
        if (!it) return;
        const k = getOrderStableKey(it);
        const ov = map[k];
        if (ov === '매입' || ov === '계근' || ov === '발주') {
            it.type = ov;
            it.baseType = ov;
            it.delivReason = ov === '매입' ? '수동매입지정' : (ov === '계근' ? '수동계근지정' : '수동발주지정');
        }
    });
}


function loadLearnedOrderExcludes() {
    try {
        const list = JSON.parse(localStorage.getItem(LEARNED_ORDER_EXCLUDES_KEY) || '[]');
        return Array.isArray(list) ? list : [];
    } catch (e) {
        return [];
    }
}

function saveLearnedOrderExcludes(list) {
    try {
        localStorage.setItem(LEARNED_ORDER_EXCLUDES_KEY, JSON.stringify(list));
    } catch (e) {}
}

function buildSameDayExcludePattern(item) {
    const official = String(item.officialName || item.clientName || '미확인').trim();
    const delivDate = String(item.targetDeliveryDate || item.dateFull || '').trim();
    const rawBody = String(item.displayContent || item.content || '');
    const normBody = typeof normalizeOrderBodyForDedup === 'function'
        ? normalizeOrderBodyForDedup(rawBody)
        : rawBody.replace(/[\s\.\,\-\ㅡ●■\*\/\(\)\[\]]/g, '').toLowerCase();
    const sig = `${official}|${delivDate}|${normBody}`;
    const preview = rawBody.replace(/\s+/g, ' ').trim().slice(0, 60);
    return {
        id: 'LEX_' + btoa(unescape(encodeURIComponent(sig))).replace(/[^A-Za-z0-9]/g, '').slice(0, 20),
        sig,
        officialName: official,
        clientName: String(item.clientName || official).trim(),
        targetDeliveryDate: delivDate,
        normBody,
        preview,
        enabled: true
    };
}

function deleteOrderItem(itemIdx) {
    const item = allChatItems[itemIdx];
    if (!item) return;
    const key = getOrderStableKey(item);
    deletedOrderKeySet.add(key);
    item._isDeletedFromOrder = true;
    try { localStorage.setItem('mf_deleted_order_keys_v1', JSON.stringify([...deletedOrderKeySet])); } catch (e) {}

    // 동일 납품일(targetDeliveryDate) + 동일 거래처 + 동일 본문 패턴을 알고리즘 제외 규칙에 학습 저장
    const pat = buildSameDayExcludePattern(item);
    if (pat.normBody && pat.normBody.length >= 2 && pat.targetDeliveryDate) {
        const rules = loadLearnedOrderExcludes();
        const existingIdx = rules.findIndex(r => r && r.sig === pat.sig);
        if (existingIdx >= 0) {
            rules[existingIdx].enabled = true;
        } else {
            rules.unshift(pat);
        }
        saveLearnedOrderExcludes(rules);
    }

    if (typeof inferDeliveryDatesForAllItems === 'function') {
        inferDeliveryDatesForAllItems();
    }
    if (typeof recordLastUpdatedTime === 'function') {
        recordLastUpdatedTime(`${item.clientName} 발주목록 제외 규칙 학습`);
    }
    renderOrdersTable();
    renderLearnedOrderExcludesAdmin();
    if (typeof renderLooseItemsPage === 'function') renderLooseItemsPage();
    if (typeof renderDiffTable === 'function') renderDiffTable();
}

function renderLearnedOrderExcludesAdmin() {
    const tbody = document.getElementById('learnedOrderExcludeTableBody');
    const badge = document.getElementById('learnedOrderExcludeCountBadge');
    if (!tbody) return;

    const rules = loadLearnedOrderExcludes();
    if (badge) {
        const activeCnt = rules.filter(r => r && r.enabled !== false).length;
        badge.innerText = `활성 ${activeCnt} / 총 ${rules.length}건`;
    }

    tbody.innerHTML = '';
    if (rules.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:14px; color:#64748b;">발주목록 [✕]로 학습된 동일 납품일 제외 규칙이 없습니다.</td></tr>`;
        return;
    }

    rules.forEach(r => {
        if (!r) return;
        const isOn = r.enabled !== false;
        const tr = document.createElement('tr');
        if (!isOn) tr.style.opacity = '0.55';
        tr.innerHTML = `
            <td style="text-align:center;">
                <input type="checkbox" ${isOn ? 'checked' : ''} onchange="toggleLearnedOrderExcludeRule('${escapeHtml(r.id)}', this.checked)" title="규칙 사용 여부">
            </td>
            <td style="white-space:nowrap; font-family:monospace; font-size:11px;">${escapeHtml(r.targetDeliveryDate || '-')}</td>
            <td style="white-space:nowrap; font-weight:bold; color:var(--primary);">${escapeHtml(r.clientName || r.officialName || '-')}</td>
            <td style="font-size:11.5px; color:#111827;">${escapeHtml(r.preview || r.normBody || '')}</td>
            <td style="font-size:10.5px; font-family:monospace; color:#475569; word-break:break-all;">${escapeHtml(r.normBody || '')}</td>
            <td style="text-align:center; white-space:nowrap;">
                <button type="button" class="btn green sm" style="padding:3px 8px;" onclick="deleteLearnedOrderExcludeRule('${escapeHtml(r.id)}')">되돌리기(삭제)</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function toggleLearnedOrderExcludeRule(ruleId, checked) {
    const rules = loadLearnedOrderExcludes();
    const target = rules.find(r => r && r.id === ruleId);
    if (!target) return;
    target.enabled = Boolean(checked);
    saveLearnedOrderExcludes(rules);
    if (typeof inferDeliveryDatesForAllItems === 'function') inferDeliveryDatesForAllItems();
    renderLearnedOrderExcludesAdmin();
    renderOrdersTable();
    if (typeof renderLooseItemsPage === 'function') renderLooseItemsPage();
    if (typeof renderDiffTable === 'function') renderDiffTable();
}

function deleteLearnedOrderExcludeRule(ruleId) {
    const rules = loadLearnedOrderExcludes().filter(r => r && r.id !== ruleId);
    saveLearnedOrderExcludes(rules);
    if (typeof inferDeliveryDatesForAllItems === 'function') inferDeliveryDatesForAllItems();
    renderLearnedOrderExcludesAdmin();
    renderOrdersTable();
    if (typeof renderLooseItemsPage === 'function') renderLooseItemsPage();
    if (typeof renderDiffTable === 'function') renderDiffTable();
}

function clearAllLearnedOrderExcludeRules() {
    if (!confirm('학습된 발주 제외 규칙을 모두 삭제하고 원래대로 되돌릴까요?')) return;
    saveLearnedOrderExcludes([]);
    if (typeof inferDeliveryDatesForAllItems === 'function') inferDeliveryDatesForAllItems();
    renderLearnedOrderExcludesAdmin();
    renderOrdersTable();
    if (typeof renderLooseItemsPage === 'function') renderLooseItemsPage();
    if (typeof renderDiffTable === 'function') renderDiffTable();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderLearnedOrderExcludesAdmin);
} else {
    setTimeout(renderLearnedOrderExcludesAdmin, 0);
}

function getFilteredOrderList(forceOnlyOrder = false) {
    const targetDateStr = document.getElementById('orderTargetDate').value;
    const mode = document.getElementById('orderTimeMode').value;
    const qNorm = String(orderSearchQuery || '').trim().toLowerCase();

    const baseList = allChatItems.filter(item => {
        if (item._isDeletedFromOrder || deletedOrderKeySet.has(getOrderStableKey(item))) return false;
        if ((showOnlyOrder || forceOnlyOrder) && item.type !== '발주') return false;
        if (showOnlyKnownClient && !item.isKnownClient) return false;

        if (qNorm) {
            const hay = [
                item.clientName,
                item.officialName,
                item.sender,
                item.content,
                item.displayContent,
                item.delivShort,
                item.delivReason,
                item.clientObj ? item.clientObj.addr : '',
                item.clientObj ? item.clientObj.note : ''
            ].join(' ').toLowerCase();
            if (!hay.includes(qNorm)) return false;
        }

        if (mode === 'all' || !targetDateStr) return true;

        if (mode === 'smart') {
            if (item.type === '발주') {
                if (item.targetDeliveryDate === targetDateStr) return true;
                if (!item.isManualDeliv && item.isDualDayWindow && item.dualDayNext === targetDateStr) return true;
                return false;
            } else {
                return item.dateFull === targetDateStr;
            }
        }

        if (mode === 'fullday') {
            return item.dateFull === targetDateStr;
        }

        const prevDateStr = addDaysToDateStr(targetDateStr, -1);

        if (mode === 'prev10_to_16') {
            const isPrevFrom10 = (item.dateFull === prevDateStr && item.timeMins >= 10 * 60);
            const isCurrTo16 = (item.dateFull === targetDateStr && item.timeMins <= 16 * 60);
            return isPrevFrom10 || isCurrTo16;
        }
        if (mode === 'prev22_to_16') {
            const isPrevFrom22 = (item.dateFull === prevDateStr && item.timeMins >= 22 * 60);
            const isCurrTo16 = (item.dateFull === targetDateStr && item.timeMins <= 16 * 60);
            return isPrevFrom22 || isCurrTo16;
        }
        return true;
    });

    const sorted = [...baseList];
    if (orderSortMode === 'name') {
        sorted.sort((a, b) =>
            String(a.clientName || '').localeCompare(String(b.clientName || ''), 'ko') ||
            (a.timeMins - b.timeMins) ||
            ((a.idx || 0) - (b.idx || 0))
        );
    } else if (orderSortMode === 'distance') {
        sorted.sort((a, b) => {
            const ma = getOrderSortMetrics(a);
            const mb = getOrderSortMetrics(b);
            return (mb.distKm - ma.distKm) ||
                String(a.clientName || '').localeCompare(String(b.clientName || ''), 'ko') ||
                (a.timeMins - b.timeMins);
        });
    } else if (orderSortMode === 'boxes') {
        sorted.sort((a, b) => {
            const ma = getOrderSortMetrics(a);
            const mb = getOrderSortMetrics(b);
            return (mb.boxScore - ma.boxScore) ||
                String(a.clientName || '').localeCompare(String(b.clientName || ''), 'ko') ||
                (a.timeMins - b.timeMins);
        });
    } else {
        // 'time': 시간순
        sorted.sort((a, b) => {
            if (a.dateFull !== b.dateFull) return String(a.dateFull).localeCompare(String(b.dateFull));
            if (a.timeMins !== b.timeMins) return (a.timeMins - b.timeMins);
            return ((a.idx || 0) - (b.idx || 0));
        });
    }

    return sorted;
}

function renderOrdersTable() {
    const grid = document.getElementById('orderTileGrid');
    if (!grid) return;
    grid.innerHTML = '';

    const searchInp = document.getElementById('orderSearchInput');
    if (searchInp && searchInp.value !== orderSearchQuery) {
        searchInp.value = orderSearchQuery;
    }

    const btnMap = {
        name: document.getElementById('btnOrderSortName'),
        time: document.getElementById('btnOrderSortTime'),
        distance: document.getElementById('btnOrderSortDist'),
        boxes: document.getElementById('btnOrderSortBoxes')
    };
    Object.keys(btnMap).forEach(k => {
        if (btnMap[k]) btnMap[k].classList.toggle('active', orderSortMode === k);
    });

    const list = getFilteredOrderList(false);
    const targetDateStr = document.getElementById('orderTargetDate').value;
    const mode = document.getElementById('orderTimeMode').value;
    const modeLabel = mode === 'smart' ? `스마트 납품일(${toShortDate(targetDateStr)}) 기준` : '선택 시간범위 기준';
    const sortLabelMap = { name: '가나다순', time: '시간순', distance: '거리순', boxes: '박스순' };
    const searchSuffix = orderSearchQuery.trim() ? ` · 검색 "${orderSearchQuery.trim()}"` : '';
    document.getElementById('orderStats').innerText = `📋 조회된 내역: 총 ${list.length}건 (${modeLabel} · ${sortLabelMap[orderSortMode] || '시간순'}${searchSuffix})`;

    if (list.length === 0) {
        grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:24px; color:#dc2626; background:#fff; border-radius:8px; border:1px solid var(--border);">조건에 해당하는 발주 내역이 없습니다.</div>`;
        return;
    }

    list.forEach(item => {
        let cardTypeClass = 'is-other';
        let nonOrderTag = '';
        if (item.type === '발주') {
            cardTypeClass = '';
        } else if (item.type === '계근') {
            cardTypeClass = 'is-weight';
            nonOrderTag = `<span class="badge b-weight" style="font-size:9px; margin-left:2px;">계근</span>`;
        } else {
            nonOrderTag = `<span class="badge b-other" style="font-size:9px; margin-left:2px;">${escapeHtml(item.delivReason !== '-' ? item.delivReason : '기타')}</span>`;
        }

        const shortSender = formatSenderShortName(item.sender);
        const splitTag = item.splitTotal > 1
            ? `<span class="badge" style="background:#7c3aed; font-size:9px; margin-left:2px;">${item.splitIndex}/${item.splitTotal}</span>`
            : '';
        const mergedTag = item.mergedAddCount > 0
            ? `<span class="order-merged-tag">+추가${item.mergedAddCount}</span>`
            : '';

        let delivIconHtml = '';
        const isNextDay = item.targetDeliveryDate !== item.dateFull;
        const dualTag = (!item.isManualDeliv && item.isDualDayWindow) ? `<span class="badge" style="background:#0284c7; font-size:9px; margin-left:2px;">10~12시</span>` : '';
        const curActionVal = item.type === '계근' ? 'weigh' : (item.type === '매입' ? 'purchase' : (isNextDay ? 'next' : 'today'));
        delivIconHtml = `
            <select class="deliv-icon-btn" style="padding:1px 3px; font-size:10px; font-weight:bold; height:22px; min-height:22px; background:${isNextDay ? '#fef3c7' : '#eff6ff'}; color:${isNextDay ? '#92400e' : '#1e40af'}; border-color:${isNextDay ? '#f59e0b' : '#93c5fd'};" onchange="handleOrderCardAction(${item.idx}, this.value); this.value='';" title="발주 처리 선택">
                <option value="today" ${curActionVal === 'today' ? 'selected' : ''}>당일</option>
                <option value="next" ${curActionVal === 'next' ? 'selected' : ''}>익일</option>
                <option value="delete">삭제</option>
                <option value="purchase" ${curActionVal === 'purchase' ? 'selected' : ''}>매입</option>
                <option value="weigh" ${curActionVal === 'weigh' ? 'selected' : ''}>계근</option>
            </select>`;

        const bodyText = item.displayContent || item.content;

        const card = document.createElement('div');
        card.className = `order-tile-card ${cardTypeClass}`;
        card.innerHTML = `
            <div class="order-tile-head">
                <span class="order-tile-dt">${escapeHtml(item.dateShort)} ${escapeHtml(item.timeStr)}</span>
                <span class="order-tile-client" title="${escapeHtml(item.clientName)}">${escapeHtml(item.clientName)}${splitTag}${mergedTag}${dualTag}${nonOrderTag}</span>
                ${delivIconHtml}
                <span class="order-tile-sender">${escapeHtml(shortSender)}</span>
            </div>
            <div class="order-tile-body">${escapeHtml(bodyText)}</div>
        `;
        grid.appendChild(card);
    });
}

function updateHeaderToggleButtonsUI() {
    const btnOrder = document.getElementById('btnOnlyOrder');
    if (btnOrder) {
        btnOrder.innerText = showOnlyOrder ? "🔍 발주만: ON" : "🔍 발주만: OFF";
        btnOrder.title = showOnlyOrder ? "발주만 보기: ON (비발주 숨김)" : "발주만 보기: OFF (전체 표시)";
        btnOrder.className = showOnlyOrder ? "hdr-icon-btn active" : "hdr-icon-btn warn";
    }
    const btnClient = document.getElementById('btnOnlyKnownClient');
    if (btnClient) {
        btnClient.innerText = showOnlyKnownClient ? "🏢 거래처: ON" : "🏢 거래처: OFF";
        btnClient.title = showOnlyKnownClient ? "등록 거래처만 보기: ON" : "등록 거래처만 보기: OFF";
        btnClient.className = showOnlyKnownClient ? "hdr-icon-btn active" : "hdr-icon-btn";
    }
}

function toggleOnlyOrder() {
    showOnlyOrder = !showOnlyOrder;
    updateHeaderToggleButtonsUI();
    onFilterCriteriaChange(false);
}

function toggleKnownClient() {
    showOnlyKnownClient = !showOnlyKnownClient;
    updateHeaderToggleButtonsUI();
    onFilterCriteriaChange(false);
}


/* =========================================================================
   7-B. [페이지 4] 당일 낱개·소분·작업 목록 + 계근(문자 & 사진 OCR) 자동대조 검토
   ========================================================================= */
let looseTypeFilter = localStorage.getItem('mf_loose_type') || 'ALL';     // 'ALL' | 'WORK' | 'SIMPLE' | 'UNWEIGHED'
let looseGroupMode = localStorage.getItem('mf_loose_group') || 'client';  // 'client' | 'item' | 'vehicle'
let looseSearchQuery = localStorage.getItem('mf_loose_search') || '';
let looseSortMode = localStorage.getItem('mf_loose_sort') || 'time';      // 'name' | 'time' | 'distance' | 'weight'
let looseDoneMap = {};
try { looseDoneMap = JSON.parse(localStorage.getItem('mf_loose_done') || '{}'); } catch (e) {}

// 사진 OCR이나 수동 보완으로 추가된 계근 기록 저장소
let manualWeighinLogs = [];
try {
    const savedLogs = JSON.parse(localStorage.getItem('mf_manual_weighin_logs') || 'null');
    if (Array.isArray(savedLogs)) manualWeighinLogs = savedLogs;
} catch (e) {}

const LOOSE_UNIT_REGEX = /(?:반박스|0\.5박스|(?:한|두|세|네|다섯|\d+(?:\.\d+)?)\s*(?:마리분|두|팩|펙|판|봉지|봉|덩어리|덩이|진공|벌|마리|피스|p|개|키로|kg|킬|k)(?![a-zA-Z가-힣]))/i;
const WORK_KEYWORD_REGEX = /작업|슬라이스|세절|절단|제육|찌개|찌게|대패|수육|구이용|구이반|깍뚝|반반|소분|다짐|민찌|미리작업|썰어|등분|갈라|쪼개/i;

function detectLooseCategoryName(lineText, fallbackName) {
    const matched = matchLineItemsClean(lineText);
    if (matched.length > 0) return matched[0].key;
    if (/특미/.test(lineText)) return '특미삼';
    if (/특목/.test(lineText)) return '특목살';
    if (/알목/.test(lineText)) return '알목심';
    if (/우삼겹|우삼|차돌/.test(lineText)) return '우삼겹·차돌';
    if (/우사태|갈비살|늑간|살치|부채|홍두깨|설도|사골|우족|잡뼈|아롱|척갈비/.test(lineText)) return '소고기·기타';
    if (/목전지|볼라/.test(lineText)) return '목전지·전각';
    if (/장족|미니족|족발/.test(lineText)) return '장족·미니족';
    if (/돈피|껍데기|오돌뼈|덜미|덧살|민찌|모돈|왕구이/.test(lineText)) return '부산물·특수부위';
    if (/테니쉬|데니쉬|두메코|올리멜|토레인|바텔|고원돈|셀렉타|수입/.test(lineText)) return '수입돈육';
    return fallbackName || '기타품목';
}

function parseWeightsFromWeighinLine(line) {
    let s = String(line || '');
    s = s.replace(/\d{1,2}월\s*\d{1,2}일?/g, ' ');
    s = s.replace(/\d+\s*(?:포|대|개|각|도누|도누리)/g, ' ');
    s = s.replace(/(?:황금|정담)\d+/g, ' ');
    const matches = s.match(/\b\d{1,2}\.\d{1,2}\b/g) || [];
    return matches.map(v => parseFloat(v)).filter(v => !isNaN(v) && v > 0);
}

function collectWeighinRecordsForDate(targetDateStr) {
    const records = [];
    const prevDateStr = targetDateStr ? addDaysToDateStr(targetDateStr, -1) : '';

    // 1) 카톡에서 분리된 '계근' 메시지 수집 (전날 오후 14시 이후 ~ 당일 전체 포함)
    allChatItems.forEach(item => {
        if (item.type !== '계근') return;
        if (targetDateStr) {
            const isSameDay = item.dateFull === targetDateStr;
            const isPrevAfternoon = (item.dateFull === prevDateStr && item.timeMins >= 14 * 60);
            if (!isSameDay && !isPrevAfternoon) return;
        }

        const lines = item.content.split('\n').map(l => l.trim()).filter(Boolean);
        let lastCat = '';
        lines.forEach(line => {
            const weights = parseWeightsFromWeighinLine(line);
            const hasCat = MEAT_ANY_REGEX.test(line) || /특미|특목|알목|우삼|우사태|목전지/.test(line);
            const cat = detectLooseCategoryName(line, lastCat);
            if (hasCat) lastCat = cat;

            if (weights.length > 0) {
                records.push({
                    source: '카톡문자',
                    dateFull: item.dateFull,
                    timeStr: item.timeStr,
                    sender: formatSenderShortName(item.sender),
                    clientName: item.clientName,
                    officialName: item.officialName,
                    category: cat || '기타품목',
                    rawLine: line,
                    weights,
                    totalKg: weights.reduce((a, b) => a + b, 0)
                });
            }
        });
    });

    // 2) 사진 OCR / 수동 추가된 계근 기록 수집
    manualWeighinLogs.forEach(log => {
        if (targetDateStr && log.targetDate && log.targetDate !== targetDateStr) return;
        const lines = String(log.text || '').split('\n').map(l => l.trim()).filter(Boolean);
        let curClient = log.clientName || '미확인';
        let curOfficial = log.officialName || curClient;
        let lastCat = '';

        lines.forEach(line => {
            const hit = detectClientHeaderInLine(line, getSortedAliasPairs());
            if (hit && parseWeightsFromWeighinLine(line).length === 0) {
                curClient = hit.alias;
                curOfficial = hit.official;
                lastCat = '';
                return;
            }
            const weights = parseWeightsFromWeighinLine(line);
            const hasCat = MEAT_ANY_REGEX.test(line) || /특미|특목|알목|우삼|우사태|목전지/.test(line);
            const cat = detectLooseCategoryName(line, lastCat);
            if (hasCat) lastCat = cat;

            if (weights.length > 0) {
                records.push({
                    source: log.source || '사진OCR',
                    dateFull: log.targetDate || targetDateStr || '',
                    timeStr: log.timeStr || '',
                    sender: log.sender || 'OCR',
                    clientName: curClient,
                    officialName: curOfficial,
                    category: cat || '기타품목',
                    rawLine: line,
                    weights,
                    totalKg: weights.reduce((a, b) => a + b, 0)
                });
            }
        });
    });

    return records;
}

function isSameClientEntity(aName, aOfficial, bName, bOfficial) {
    if (aOfficial && bOfficial && aOfficial === bOfficial) return true;
    const na = String(aName || '').replace(/\s+/g, '').toLowerCase();
    const nb = String(bName || '').replace(/\s+/g, '').toLowerCase();
    if (!na || !nb) return false;
    return na === nb || (na.length >= 2 && nb.startsWith(na)) || (nb.length >= 2 && na.startsWith(nb));
}

function getLooseWeightScore(entry) {
    const weighedKg = Number(entry.weighedTotalKg) || 0;
    if (weighedKg > 0) return weighedKg;

    const txt = String(entry.lineText || '');
    const kgMatches = [...txt.matchAll(/(\d+(?:\.\d+)?)\s*(?:키로|kg|킬|k)(?![a-zA-Z가-힣])/gi)];
    if (kgMatches.length > 0) {
        return kgMatches.reduce((sum, m) => sum + (parseFloat(m[1]) || 0), 0);
    }
    return (Number(entry.reqQty) || 0) * 0.01;
}

function getLooseDistanceKm(entry, clientObj) {
    const addr = clientObj ? String(clientObj.addr || '') : '';
    if (typeof getCoordsForClient === 'function' && typeof haversineKm === 'function' && typeof WAREHOUSE_ORIGIN !== 'undefined') {
        const coords = getCoordsForClient(String(entry.clientName || ''), addr);
        return haversineKm(WAREHOUSE_ORIGIN.lat, WAREHOUSE_ORIGIN.lng, coords.lat, coords.lng);
    }
    return 0;
}

function parseTimeToMins(timeStr) {
    const m = String(timeStr || '').match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return 0;
    return (parseInt(m[1], 10) || 0) * 60 + (parseInt(m[2], 10) || 0);
}

function setLooseSearchQuery(q) {
    looseSearchQuery = String(q || '');
    try { localStorage.setItem('mf_loose_search', looseSearchQuery); } catch (e) {}
    renderLooseItemsPage();
}

function clearLooseSearchQuery() {
    looseSearchQuery = '';
    try { localStorage.setItem('mf_loose_search', ''); } catch (e) {}
    const inp = document.getElementById('looseSearchInput');
    if (inp) inp.value = '';
    renderLooseItemsPage();
}

function setLooseSortMode(mode) {
    if (!['name', 'time', 'distance', 'weight'].includes(mode)) mode = 'time';
    looseSortMode = mode;
    try { localStorage.setItem('mf_loose_sort', mode); } catch (e) {}
    renderLooseItemsPage();
}

function getFilteredLooseEntries() {
    const orders = getFilteredOrderList(true);
    const targetDateStr = document.getElementById('orderTargetDate').value;
    const weighinRecords = collectWeighinRecordsForDate(targetDateStr);
    const entries = [];
    let seqCounter = 0;

    orders.forEach(ord => {
        const txt = ord.displayContent || ord.content || '';
        if (/취소|삭제|빼달|패스/.test(txt) && !/반품/.test(txt)) return;

        const rawLines = txt.split('\n');
        let lastCategoryName = '';

        rawLines.forEach((rawLine, lineIdx) => {
            const line = rawLine.trim();
            if (!line) return;
            if (/반품|취소|삭제|빼달|패스/.test(line)) return;

            const hasMeat = MEAT_ANY_REGEX.test(line);
            const startsWithQtyOnly = /^\d+(?:\.\d+)?\s*(?:팩|펙|판|봉지|봉|덩어리|덩이|진공|벌|두|마리분|마리|피스|p|개|키로|kg|킬|k)/i.test(line);

            if (!hasMeat && !(startsWithQtyOnly && lastCategoryName)) return;

            const norm = line
                .replace(/한박스/g, '1박스')
                .replace(/한박/g, '1박')
                .replace(/반박스/g, '0.5박스')
                .replace(/한판/g, '1판')
                .replace(/한덩이/g, '1덩이')
                .replace(/한덩어리/g, '1덩어리')
                .replace(/두마리분/g, '2마리분')
                .replace(/한마리분/g, '1마리분')
                .replace(/한마리반/g, '1마리분');

            const noSpec = norm
                .replace(/\d+(?:\.\d+)?\s*~\s*\d+(?:\.\d+)?\s*(?:키로|kg)?(?:대|이상)?/gi, ' ')
                .replace(/\d+\s*(?:키로|kg)\s*(?:대|이상)/gi, ' ')
                .replace(/(미삼|삼겹|암삼|암미삼|특삼|특미삼)\s*1[5-9]\s*(?:키로|kg)\s+(\d+)/gi, '$1 $2')
                .replace(/\(\s*대략[^)]*\)/g, ' ');

            if (!/\d/.test(noSpec) && !noSpec.includes('돈피')) return;

            const catName = detectLooseCategoryName(line, lastCategoryName);
            if (hasMeat) lastCategoryName = catName;

            const hasLoose = LOOSE_UNIT_REGEX.test(noSpec);
            const hasWork = WORK_KEYWORD_REGEX.test(noSpec);

            if (hasLoose || hasWork) {
                seqCounter++;
                const entryKey = `${ord.itemKey}_L${lineIdx}_${line.substring(0, 14).replace(/\s+/g, '')}`;
                const vCode = dispatchMap[ord.clientName] || 'UNASSIGNED';
                let vLabel = '미배차';
                if (vCode.startsWith('V')) {
                    const vIdx = parseInt(vCode.substring(1), 10);
                    vLabel = `${vIdx + 1}호차`;
                } else if (vCode === 'PICKUP') {
                    vLabel = '방문/택배';
                }

                let reqQty = 1;
                let reqUnit = '';
                if (/반박스|0\.5박스/i.test(noSpec)) {
                    reqQty = 0.5;
                    reqUnit = '반박스';
                } else {
                    const qm = noSpec.match(/(\d+(?:\.\d+)?)\s*(마리분|두|팩|펙|판|봉지|봉|덩어리|덩이|진공|벌|마리|피스|p|개|키로|kg|킬|k)/i);
                    if (qm) {
                        reqQty = parseFloat(qm[1]) || 1;
                        reqUnit = qm[2];
                    } else if (/(한|두|세|네|다섯)\s*(마리분|두)/i.test(noSpec)) {
                        const kwM = noSpec.match(/(한|두|세|네|다섯)\s*(마리분|두)/i);
                        const wordMap = { '한': 1, '두': 2, '세': 3, '네': 4, '다섯': 5 };
                        reqQty = wordMap[kwM[1]] || 1;
                        reqUnit = kwM[2];
                    }
                }

                const matchedWeighins = weighinRecords.filter(w =>
                    isSameClientEntity(ord.clientName, ord.officialName, w.clientName, w.officialName) &&
                    (w.category === catName || w.rawLine.includes(catName))
                );

                const clientOtherWeighins = matchedWeighins.length === 0
                    ? weighinRecords.filter(w => isSameClientEntity(ord.clientName, ord.officialName, w.clientName, w.officialName))
                    : [];

                const weighedPieceCount = matchedWeighins.reduce((acc, w) => acc + w.weights.length, 0);
                const weighedTotalKg = matchedWeighins.reduce((acc, w) => acc + w.totalKg, 0);

                let weighStatus = 'UNWEIGHED';
                if (matchedWeighins.length > 0) {
                    if (/키로|kg|킬|k/i.test(reqUnit)) {
                        weighStatus = 'MATCHED';
                    } else if (weighedPieceCount === reqQty || matchedWeighins.length >= 1) {
                        weighStatus = (weighedPieceCount === reqQty) ? 'MATCHED' : 'DIFF';
                    }
                } else if (clientOtherWeighins.length > 0) {
                    weighStatus = 'PARTIAL_CLIENT';
                }

                const yangManagerWeighins = matchedWeighins.filter(w => /양과장|양승준/.test(String(w.sender || '')));
                const isWorkshopTakenAndWorked = yangManagerWeighins.length > 0;
                const workshopStage = isWorkshopTakenAndWorked
                    ? 'WORKSHOP_TAKEN'
                    : (hasWork ? 'TO_WORKSHOP' : 'SIMPLE_LOOSE');

                const entryObj = {
                    entryKey,
                    seqOrder: seqCounter,
                    clientName: ord.clientName,
                    officialName: ord.officialName,
                    sender: formatSenderShortName(ord.sender),
                    timeStr: ord.timeStr,
                    timeMins: ord.timeMins || parseTimeToMins(ord.timeStr),
                    delivShort: ord.delivShort,
                    category: catName,
                    lineText: line,
                    isWork: hasWork,
                    isWorkshopTakenAndWorked,
                    yangManagerWeighins,
                    workshopStage,
                    reqQty,
                    reqUnit,
                    vCode,
                    vLabel,
                    isDone: Boolean(looseDoneMap[entryKey]),
                    weighStatus,
                    matchedWeighins,
                    clientOtherWeighins,
                    weighedPieceCount,
                    weighedTotalKg
                };

                entryObj.weightScore = getLooseWeightScore(entryObj);
                entryObj.distKm = getLooseDistanceKm(entryObj, ord.clientObj);
                entries.push(entryObj);
            }
        });
    });

    const qNorm = String(looseSearchQuery || '').trim().toLowerCase();
    const searched = qNorm
        ? entries.filter(e => {
            const wText = e.matchedWeighins.map(w => w.rawLine).join(' ');
            const hay = [
                e.clientName,
                e.officialName,
                e.category,
                e.lineText,
                e.vLabel,
                wText
            ].join(' ').toLowerCase();
            return hay.includes(qNorm);
        })
        : entries;

    const sorted = [...searched];
    if (looseSortMode === 'name') {
        sorted.sort((a, b) =>
            String(a.clientName || '').localeCompare(String(b.clientName || ''), 'ko') ||
            (a.seqOrder - b.seqOrder)
        );
    } else if (looseSortMode === 'distance') {
        sorted.sort((a, b) =>
            ((b.distKm || 0) - (a.distKm || 0)) ||
            String(a.clientName || '').localeCompare(String(b.clientName || ''), 'ko') ||
            (a.seqOrder - b.seqOrder)
        );
    } else if (looseSortMode === 'weight') {
        sorted.sort((a, b) =>
            ((b.weightScore || 0) - (a.weightScore || 0)) ||
            String(a.clientName || '').localeCompare(String(b.clientName || ''), 'ko') ||
            (a.seqOrder - b.seqOrder)
        );
    } else {
        // 'time': 시간순
        sorted.sort((a, b) =>
            ((a.timeMins || 0) - (b.timeMins || 0)) ||
            (a.seqOrder - b.seqOrder)
        );
    }

    return sorted;
}

function setLooseTypeFilter(mode) {
    looseTypeFilter = mode;
    localStorage.setItem('mf_loose_type', mode);
    renderLooseItemsPage();
}

function setLooseGroupMode(mode) {
    looseGroupMode = mode;
    localStorage.setItem('mf_loose_group', mode);
    renderLooseItemsPage();
}

function toggleLooseEntryDone(entryKey) {
    looseDoneMap[entryKey] = !looseDoneMap[entryKey];
    if (!looseDoneMap[entryKey]) delete looseDoneMap[entryKey];
    localStorage.setItem('mf_loose_done', JSON.stringify(looseDoneMap));
    recordLastUpdatedTime('낱개 작업 체크');
    renderLooseItemsPage();
}

function clearLooseChecks() {
    if (!confirm('현재 체크된 낱개 완료 표시를 모두 해제할까요?')) return;
    looseDoneMap = {};
    localStorage.removeItem('mf_loose_done');
    renderLooseItemsPage();
}

function renderLooseItemsPage() {
    const grid = document.getElementById('looseTileGrid');
    const statsEl = document.getElementById('looseStats');
    if (!grid) return;
    grid.innerHTML = '';

    const searchInp = document.getElementById('looseSearchInput');
    if (searchInp && searchInp.value !== looseSearchQuery) {
        searchInp.value = looseSearchQuery;
    }

    const looseSortBtnMap = {
        name: document.getElementById('btnLooseSortName'),
        time: document.getElementById('btnLooseSortTime'),
        distance: document.getElementById('btnLooseSortDist'),
        weight: document.getElementById('btnLooseSortWeight')
    };
    Object.keys(looseSortBtnMap).forEach(k => {
        if (looseSortBtnMap[k]) looseSortBtnMap[k].classList.toggle('active', looseSortMode === k);
    });

    const allEntries = getFilteredLooseEntries();
    const workCnt = allEntries.filter(e => e.isWork).length;
    const simpleCnt = allEntries.filter(e => !e.isWork).length;
    const unweighedCnt = allEntries.filter(e => e.weighStatus === 'UNWEIGHED' || e.weighStatus === 'PARTIAL_CLIENT').length;
    const weighedOkCnt = allEntries.filter(e => e.weighStatus === 'MATCHED' || e.weighStatus === 'DIFF').length;
    const doneCnt = allEntries.filter(e => e.isDone).length;

    const btnAll = document.getElementById('btnLooseTypeAll');
    const btnWork = document.getElementById('btnLooseTypeWork');
    const btnSimple = document.getElementById('btnLooseTypeSimple');
    const btnUnweighed = document.getElementById('btnLooseTypeUnweighed');
    if (btnAll) { btnAll.classList.toggle('active', looseTypeFilter === 'ALL'); btnAll.innerText = `전체 (${allEntries.length})`; }
    if (btnWork) { btnWork.classList.toggle('active', looseTypeFilter === 'WORK'); btnWork.innerText = `🔪 작업·세절 (${workCnt})`; }
    if (btnSimple) { btnSimple.classList.toggle('active', looseTypeFilter === 'SIMPLE'); btnSimple.innerText = `⚖️ 단순낱개 (${simpleCnt})`; }
    if (btnUnweighed) { btnUnweighed.classList.toggle('active', looseTypeFilter === 'UNWEIGHED'); btnUnweighed.innerText = `🚨 미계근만 (${unweighedCnt})`; }

    const btnGC = document.getElementById('btnLooseGroupClient');
    const btnGI = document.getElementById('btnLooseGroupItem');
    const btnGV = document.getElementById('btnLooseGroupVehicle');
    if (btnGC) btnGC.classList.toggle('active', looseGroupMode === 'client');
    if (btnGI) btnGI.classList.toggle('active', looseGroupMode === 'item');
    if (btnGV) btnGV.classList.toggle('active', looseGroupMode === 'vehicle');

    const filtered = allEntries.filter(e => {
        if (looseTypeFilter === 'WORK') return e.isWork;
        if (looseTypeFilter === 'SIMPLE') return !e.isWork;
        if (looseTypeFilter === 'UNWEIGHED') return e.weighStatus === 'UNWEIGHED' || e.weighStatus === 'PARTIAL_CLIENT';
        return true;
    });

    if (statsEl) {
        statsEl.innerText = `🔪 낱개·계근 검토: 총 ${allEntries.length}건 (⚖️계근확인 ${weighedOkCnt}건 / 🚨미계근 ${unweighedCnt}건 / ✅체크 ${doneCnt}건)`;
    }

    renderPhotoWeighinLogsList();

    if (filtered.length === 0) {
        grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:24px; color:#6b7280; background:#fff; border-radius:8px; border:1px solid var(--border);">선택하신 조건에 해당하는 낱개·작업 주문이 없습니다.</div>`;
        return;
    }

    const groupMap = new Map();
    filtered.forEach(e => {
        let gKey = e.clientName;
        let gSub = e.vLabel;
        let topColor = '#1f4e79';

        if (looseGroupMode === 'item') {
            gKey = e.category;
            gSub = '품목별 묶음';
            topColor = '#047857';
        } else if (looseGroupMode === 'vehicle') {
            gKey = e.vCode;
            gSub = '배차 호차별';
            if (e.vCode.startsWith('V')) {
                const idx = parseInt(e.vCode.substring(1), 10);
                topColor = VEHICLE_COLORS[idx] || '#1f4e79';
            } else {
                topColor = '#4b5563';
            }
        } else {
            if (e.vCode.startsWith('V')) {
                const idx = parseInt(e.vCode.substring(1), 10);
                topColor = VEHICLE_COLORS[idx] || '#1f4e79';
            }
        }

        if (!groupMap.has(gKey)) {
            let titleText = gKey;
            if (looseGroupMode === 'vehicle') {
                if (gKey.startsWith('V')) {
                    titleText = vehicleNames[parseInt(gKey.substring(1), 10)] || gKey;
                } else if (gKey === 'PICKUP') {
                    titleText = '📦 직접방문 / 택배';
                } else {
                    titleText = '⚠️ 미배차';
                }
            }
            groupMap.set(gKey, { title: titleText, sub: gSub, color: topColor, items: [] });
        }
        groupMap.get(gKey).items.push(e);
    });

    const groups = Array.from(groupMap.values());
    if (looseGroupMode === 'client' && looseSortMode === 'name') {
        groups.sort((a, b) => a.title.localeCompare(b.title, 'ko'));
    }

    groups.forEach(grp => {
        const doneInGrp = grp.items.filter(x => x.isDone).length;
        const unweighedInGrp = grp.items.filter(x => x.weighStatus === 'UNWEIGHED' || x.weighStatus === 'PARTIAL_CLIENT').length;
        let rowsHtml = '';

        grp.items.forEach(it => {
            const prefixLabel = (looseGroupMode !== 'client')
                ? `<b style="color:var(--primary);">[${escapeHtml(it.clientName)}]</b> `
                : '';

            const workshopRoleTag = it.isWorkshopTakenAndWorked
                ? `<span style="background:#7c3aed; color:#fff; font-size:9.5px; padding:1px 5px; border-radius:3px; font-weight:bold;">작업장 반출·작업(양과장)</span>`
                : (it.isWork
                    ? `<span style="background:#d97706; color:#fff; font-size:9.5px; padding:1px 5px; border-radius:3px; font-weight:bold;">작업장 전달</span>`
                    : `<span style="background:#0369a1; color:#fff; font-size:9.5px; padding:1px 5px; border-radius:3px; font-weight:bold;">낱개</span>`);

            let weighVerifyHtml = '';
            if (it.weighStatus === 'MATCHED') {
                const wDetail = it.matchedWeighins.map(w => `${w.sender ? '[' + w.sender + '] ' : ''}${w.rawLine} (${w.totalKg.toFixed(2)}kg)`).join(' / ');
                weighVerifyHtml = `
                    <div class="weigh-verify-box ok">
                        <span>✅ <b>계근일치</b> (${it.weighedPieceCount}건 · 총 <b>${it.weighedTotalKg.toFixed(2)}kg</b>)</span>
                        <div style="font-size:10px; color:#065f46; margin-top:1px;">└ ${escapeHtml(wDetail)}</div>
                    </div>`;
            } else if (it.weighStatus === 'DIFF') {
                const wDetail = it.matchedWeighins.map(w => `${w.sender ? '[' + w.sender + '] ' : ''}${w.rawLine}`).join(' / ');
                weighVerifyHtml = `
                    <div class="weigh-verify-box warn">
                        <span>⚠️ <b>수량확인</b> (주문 ${it.reqQty}${escapeHtml(it.reqUnit)} vs 계근 ${it.weighedPieceCount}건 · ${it.weighedTotalKg.toFixed(2)}kg)</span>
                        <div style="font-size:10px; color:#92400e; margin-top:1px;">└ ${escapeHtml(wDetail)}</div>
                    </div>`;
            } else if (it.weighStatus === 'PARTIAL_CLIENT') {
                const otherDetail = it.clientOtherWeighins.map(w => `${w.sender ? '[' + w.sender + '] ' : ''}${w.rawLine}`).join(' / ');
                weighVerifyHtml = `
                    <div class="weigh-verify-box warn">
                        <span>🔎 <b>타품목 계근만 있음</b> (해당품목 미확인)</span>
                        <div style="font-size:10px; color:#92400e; margin-top:1px;">└ 참고: ${escapeHtml(otherDetail)}</div>
                    </div>`;
            } else {
                const missingHint = it.isWork
                    ? '🚨 <b>미계근</b> (작업장 전달 대상 · 양과장 계근 미확인)'
                    : '🚨 <b>미계근</b> (카톡 계근문자 없음)';
                weighVerifyHtml = `
                    <div class="weigh-verify-box missing">
                        <span>${missingHint}</span>
                    </div>`;
            }

            const rowCls = `loose-row ${it.isWork ? 'is-work' : ''} ${it.isDone ? 'is-done' : ''}`;
            rowsHtml += `
                <div class="${rowCls}" style="flex-direction:column; gap:3px;">
                    <label style="display:flex; align-items:flex-start; gap:5px; cursor:pointer; width:100%;">
                        <input type="checkbox" ${it.isDone ? 'checked' : ''} onchange="toggleLooseEntryDone('${escapeHtml(it.entryKey)}')">
                        <span>${workshopRoleTag} ${prefixLabel}${escapeHtml(it.lineText)}</span>
                    </label>
                    ${weighVerifyHtml}
                </div>
            `;
        });

        const statusHeaderBadge = unweighedInGrp > 0
            ? `<span style="background:#dc2626; color:#fff; font-size:9.5px; padding:1px 5px; border-radius:4px; font-weight:bold;">미계근 ${unweighedInGrp}</span>`
            : `<span style="background:#059669; color:#fff; font-size:9.5px; padding:1px 5px; border-radius:4px; font-weight:bold;">계근완료</span>`;

        const card = document.createElement('div');
        card.className = 'order-tile-card';
        card.style.borderTopColor = unweighedInGrp > 0 ? '#dc2626' : grp.color;
        card.innerHTML = `
            <div class="order-tile-head">
                <span class="order-tile-dt">${escapeHtml(grp.sub)}</span>
                <span class="order-tile-client" title="${escapeHtml(grp.title)}">${escapeHtml(grp.title)}</span>
                ${statusHeaderBadge}
                <span class="order-tile-sender">${doneInGrp}/${grp.items.length}</span>
            </div>
            <div class="loose-item-list">${rowsHtml}</div>
        `;
        grid.appendChild(card);
    });
}

/* =========================================================================
   카톡 계근 사진(1~2장) 브라우저 로컬 OCR (Tesseract.js) 및 계근 대조 보완
   ========================================================================= */
function togglePhotoWeighinPanel() {
    const panel = document.getElementById('photoWeighinOcrPanel');
    if (!panel) return;
    const willShow = panel.style.display === 'none';
    panel.style.display = willShow ? 'block' : 'none';
    if (willShow) renderPhotoWeighinLogsList();
}

async function runPhotoWeighinOcr(event) {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const statusEl = document.getElementById('photoOcrStatus');
    const outBox = document.getElementById('photoOcrTextArea');

    if (typeof Tesseract === 'undefined') {
        if (statusEl) statusEl.innerText = '⚠️ OCR 라이브러리(Tesseract.js)가 로드되지 않았습니다. 아래 입력칸에 계근 내용을 직접 입력하세요.';
        return;
    }

    let combinedText = outBox && outBox.value.trim() ? outBox.value.trim() + '\n' : '';

    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (statusEl) statusEl.innerText = `⏳ 사진 OCR 글자 인식 중... (${i + 1}/${files.length}) ${file.name}`;
        try {
            const result = await Tesseract.recognize(file, 'kor+eng', {
                logger: m => {
                    if (m.status === 'recognizing text' && statusEl) {
                        const pct = Math.round((m.progress || 0) * 100);
                        statusEl.innerText = `⏳ [${file.name}] 글자 추출 중... ${pct}%`;
                    }
                }
            });
            const extracted = (result && result.data && result.data.text) ? result.data.text.trim() : '';
            if (extracted) {
                combinedText += (combinedText ? '\n' : '') + extracted;
            }
        } catch (err) {
            console.error('OCR 오류:', err);
        }
    }

    if (outBox) outBox.value = combinedText.trim();
    if (statusEl) statusEl.innerText = `✅ 사진 ${files.length}장 글자 추출 완료! 아래 내용을 확인·수정 후 [계근 대조에 반영]을 누르세요.`;
}

function applyPhotoWeighinTextToLoose() {
    const outBox = document.getElementById('photoOcrTextArea');
    const clientInp = document.getElementById('photoOcrClientInput');
    if (!outBox || !outBox.value.trim()) {
        alert('반영할 계근 텍스트가 없습니다. 사진을 선택하거나 계근 내역을 입력해주세요.');
        return;
    }

    const targetDateStr = document.getElementById('orderTargetDate').value || '';
    const clientRaw = (clientInp?.value || '').trim();
    const matched = clientRaw ? matchClientFromText(clientRaw) : { clientName: '', officialName: '' };

    manualWeighinLogs.unshift({
        id: 'MW_' + Date.now(),
        targetDate: targetDateStr,
        timeStr: getNowTimeFormatted().slice(-8, -3),
        clientName: matched.clientName || clientRaw,
        officialName: matched.officialName || matched.clientName || clientRaw,
        text: outBox.value.trim(),
        source: '사진OCR'
    });

    localStorage.setItem('mf_manual_weighin_logs', JSON.stringify(manualWeighinLogs));
    outBox.value = '';
    if (clientInp) clientInp.value = '';
    recordLastUpdatedTime('사진 OCR 계근 내역 반영');
    renderLooseItemsPage();
    alert('✅ 사진 계근 내역이 낱개 목록의 계근 대조 검토에 즉시 반영되었습니다!');
}

function deleteManualWeighinLog(idx) {
    manualWeighinLogs.splice(idx, 1);
    localStorage.setItem('mf_manual_weighin_logs', JSON.stringify(manualWeighinLogs));
    renderLooseItemsPage();
}

function renderPhotoWeighinLogsList() {
    const listEl = document.getElementById('photoWeighinLogsList');
    if (!listEl) return;
    if (manualWeighinLogs.length === 0) {
        listEl.innerHTML = `<span style="color:#6b7280; font-size:11px;">추가된 사진 OCR 계근 내역이 없습니다.</span>`;
        return;
    }
    listEl.innerHTML = manualWeighinLogs.map((log, idx) => `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; padding:4px 6px; background:#fff; border:1px solid #cbd5e1; border-radius:5px; margin-bottom:4px; font-size:11px;">
            <span><b>[${escapeHtml(log.source)}]</b> ${log.clientName ? `<b style="color:var(--primary);">${escapeHtml(log.clientName)}</b> · ` : ''}${escapeHtml(log.text.replace(/\n/g, ' / '))}</span>
            <button type="button" class="btn red sm" style="padding:1px 6px;" onclick="deleteManualWeighinLog(${idx})">삭제</button>
        </div>
    `).join('');
}

function copyKakaoLooseListText() {
    const entries = getFilteredLooseEntries();
    if (entries.length === 0) {
        alert('복사할 당일 낱개 목록이 없습니다.');
        return;
    }
    const tDate = document.getElementById('orderTargetDate').value || '';
    const byClient = new Map();
    entries.forEach(e => {
        if (!byClient.has(e.clientName)) byClient.set(e.clientName, []);
        const statusTag = e.weighStatus === 'MATCHED' ? ` [계근완료:${e.weighedTotalKg.toFixed(2)}kg]`
            : e.weighStatus === 'DIFF' ? ` [수량확인:${e.weighedTotalKg.toFixed(2)}kg]`
            : ' [미계근]';
        byClient.get(e.clientName).push(`${e.isWork ? '[작업]' : ''}${e.lineText}${statusTag}`);
    });

    const lines = [`[낱개·계근 검토 목록 ${toShortDate(tDate)}]`];
    byClient.forEach((items, cName) => {
        lines.push(`\n${cName}`);
        items.forEach(it => lines.push(`- ${it}`));
    });

    navigator.clipboard.writeText(lines.join('\n')).then(() => {
        alert(`카톡용 낱개·계근 검토 목록(${entries.length}건)이 클립보드에 복사되었습니다!`);
    });
}

function downloadLooseCsv() {
    const entries = getFilteredLooseEntries();
    let csv = "\uFEFF납품일,배차차량,거래처명,품목분류,구분,낱개주문내용,계근검토상태,계근건수,계근총중량(kg),계근원문,완료여부\n";
    entries.forEach(e => {
        const clean = e.lineText.replace(/"/g, '""');
        const stLabel = e.weighStatus === 'MATCHED' ? '계근일치'
            : e.weighStatus === 'DIFF' ? '수량확인필요'
            : e.weighStatus === 'PARTIAL_CLIENT' ? '타품목계근만있음'
            : '미계근';
        const rawW = e.matchedWeighins.map(w => w.rawLine).join(' / ').replace(/"/g, '""');
        const wStageLabel = e.isWorkshopTakenAndWorked ? "작업장반출·작업(양과장)" : (e.isWork ? "작업장전달" : "단순낱개");
        csv += `"${e.delivShort}","${e.vLabel}","${e.clientName}","${e.category}","${wStageLabel}","${clean}","${stLabel}",${e.weighedPieceCount},${e.weighedTotalKg.toFixed(2)},"${rawW}","${e.isDone ? '완료' : '대기'}"\n`;
    });
    downloadBlob(csv, "미트포앤_낱개_계근검토목록.csv");
}

/* 전역 바인딩 (4_orders_loose.js) */
window.setOrderSearchQuery = setOrderSearchQuery;
window.clearOrderSearchQuery = clearOrderSearchQuery;
window.setOrderSortMode = setOrderSortMode;
window.setLooseTypeFilter = setLooseTypeFilter;
window.setLooseGroupMode = setLooseGroupMode;
window.setLooseSearchQuery = setLooseSearchQuery;
window.clearLooseSearchQuery = clearLooseSearchQuery;
window.setLooseSortMode = setLooseSortMode;
window.toggleLooseEntryDone = toggleLooseEntryDone;
window.clearLooseChecks = clearLooseChecks;
window.togglePhotoWeighinPanel = togglePhotoWeighinPanel;
window.runPhotoWeighinOcr = runPhotoWeighinOcr;
window.applyPhotoWeighinTextToLoose = applyPhotoWeighinTextToLoose;
window.deleteManualWeighinLog = deleteManualWeighinLog;
window.copyKakaoLooseListText = copyKakaoLooseListText;
window.downloadLooseCsv = downloadLooseCsv;

window.setOrderPrevDay = setOrderPrevDay;
window.deleteOrderItem = deleteOrderItem;

window.renderLearnedOrderExcludesAdmin = renderLearnedOrderExcludesAdmin;
window.toggleLearnedOrderExcludeRule = toggleLearnedOrderExcludeRule;
window.deleteLearnedOrderExcludeRule = deleteLearnedOrderExcludeRule;
window.clearAllLearnedOrderExcludeRules = clearAllLearnedOrderExcludeRules;

/* =========================================================================
   15. 낱개목록 탭 내 '그날 발주 들어온 품명 선택 → 출고 내역 정리'
       - 그날 발주(getFilteredOrderList(true))에 실제 들어온 품명만 자동 추출해
         드롭다운 & 빠른 선택 버튼으로 표시
       - 메이커가 명시되지 않은 건은 무조건 '재고우선'으로만 표시
       - 거래처 · 수량 · 메이커 · 출고조건을 한 표로 정리 및 복사/CSV 지원
   ========================================================================= */
let selectedLooseShipmentItem = '';

function detectExplicitMakerOnly(text) {
    const t = String(text || '');
    if (/대산/.test(t)) return '대산';
    if (/포크|농협|둔포/.test(t)) return '포크';
    if (/정담/.test(t)) return '정담';
    if (/황금/.test(t)) return '황금';
    if (/토레인/.test(t)) return '토레인';
    if (/올리멜/.test(t)) return '올리멜';
    if (/테니쉬|테니스|데니쉬/.test(t)) return '테니스';
    if (/두메코/.test(t)) return '두메코';
    if (/IBP/i.test(t)) return 'IBP';
    if (/엑셀/.test(t)) return '엑셀';
    if (/이나미트/.test(t)) return '이나미트';
    if (/삼정/.test(t)) return '삼정';
    return '재고우선';
}

function extractShipmentConditionsFromLine(line, fullMsg) {
    const raw = String(line || '').trim();
    const conds = [];

    if (/세절|썰어|컷팅|슬라이스/.test(raw)) conds.push('세절/작업');
    if (/낱개|팩|펙|판|봉지|봉|덩어리|덩이|진공|벌|두|마리분|개|키로|kg/i.test(raw) && !/\d+\s*(?:박스|빡스|박|box)/i.test(raw)) {
        conds.push('낱개/소분');
    }
    const mmMatch = raw.match(/\d+(?:\.\d+)?\s*(?:mm|미리)/i);
    if (mmMatch) conds.push(`두께 ${mmMatch[0]}`);
    const specMatch = raw.match(/\d+(?:\.\d+)?\s*~\s*\d+(?:\.\d+)?\s*(?:키로|kg)?(?:대|이상)?|\d+\s*(?:키로|kg)\s*(?:대|이상)/i);
    if (specMatch) conds.push(`중량 ${specMatch[0].trim()}`);
    if (/냉동|얼려|얼릴것/.test(raw)) conds.push('냉동');
    if (/냉장|생물/.test(raw)) conds.push('냉장');
    if (/찔이|떡지방|지방/.test(raw) || /찔이|떡지방/.test(String(fullMsg || ''))) {
        const fatM = raw.match(/(?:찔이|중간떡지방|떡지방|지방)[^\n,)]*/);
        if (fatM) conds.push(fatM[0].trim());
    }

    const parenMatches = [...raw.matchAll(/\(([^)]+)\)/g)].map(m => m[1].trim()).filter(Boolean);
    parenMatches.forEach(pm => {
        if (!conds.includes(pm)) conds.push(pm);
    });

    const msgExtraLines = String(fullMsg || '')
        .split(/\r?\n/)
        .map(l => l.trim())
        .filter(l => l && l !== raw && /찔이|떡지방|겉박스|포장|반반|선입선출|주의|부탁|참고/.test(l));
    msgExtraLines.slice(0, 2).forEach(el => {
        const shortEl = el.length > 28 ? el.slice(0, 28) + '…' : el;
        if (!conds.includes(shortEl)) conds.push(shortEl);
    });

    return conds.length > 0 ? conds.join(' · ') : '일반 출고';
}

function collectTodayOrderedItemShipments() {
    const orders = getFilteredOrderList(true);
    const byItem = {};

    orders.forEach(ord => {
        const fullTxt = ord.displayContent || ord.content || '';
        if (/취소|삭제|빼달|패스/.test(fullTxt) && !/반품/.test(fullTxt)) return;

        const lines = fullTxt.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        let msgDefaultBrand = '재고우선';
        if (/대산꺼로|대산으로/.test(fullTxt)) msgDefaultBrand = '대산';
        else if (/포크로|농협/.test(fullTxt)) msgDefaultBrand = '포크';
        else if (/정담/.test(fullTxt)) msgDefaultBrand = '정담';
        else if (/황금/.test(fullTxt)) msgDefaultBrand = '황금';
        else if (/토레인/.test(fullTxt)) msgDefaultBrand = '토레인';

        lines.forEach(line => {
            if (/반품|취소|삭제|빼달|패스/.test(line)) return;
            const parsedList = typeof parseOrderLineQuantities === 'function' ? parseOrderLineQuantities(line) : [];
            if (!parsedList || parsedList.length === 0) return;

            const lineMaker = detectExplicitMakerOnly(line);
            const maker = lineMaker !== '재고우선' ? lineMaker : msgDefaultBrand;
            const conditionText = extractShipmentConditionsFromLine(line, fullTxt);
            const clientLabel = ord.clientName || ord.officialName || '미확인거래처';

            parsedList.forEach(p => {
                const itemKey = p.key;
                if (!byItem[itemKey]) byItem[itemKey] = [];
                const qtyLabel = p.label || (p.boxes > 0 ? `${p.boxes}박` : `${p.packs}개`);
                byItem[itemKey].push({
                    clientName: clientLabel,
                    qtyLabel,
                    boxes: Number(p.boxes) || 0,
                    packs: Number(p.packs) || 0,
                    maker,
                    conditionText,
                    rawLine: line
                });
            });
        });
    });

    return byItem;
}

function selectLooseShipmentItem(itemName) {
    selectedLooseShipmentItem = itemName || '';
    renderLooseItemShipmentView();
}

function renderLooseItemShipmentView() {
    const btnWrap = document.getElementById('looseOrderedItemButtons');
    const selEl = document.getElementById('looseOrderedItemSelect');
    const tbody = document.getElementById('looseItemShipmentTableBody');
    const summaryBadge = document.getElementById('looseItemShipmentSummaryBadge');
    if (!btnWrap || !selEl || !tbody) return;

    const byItem = collectTodayOrderedItemShipments();
    const orderedItemNames = Object.keys(byItem);

    if (orderedItemNames.length === 0) {
        btnWrap.innerHTML = `<span style="font-size:11.5px; color:#64748b;">선택한 날짜에 발주 들어온 품명이 없습니다.</span>`;
        selEl.innerHTML = `<option value="">-- 발주 품명 없음 --</option>`;
        selectedLooseShipmentItem = '';
        if (summaryBadge) summaryBadge.innerText = '0건';
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:12px; color:#64748b;">그날 발주 들어온 품명이 없어 표시할 출고 내역이 없습니다.</td></tr>`;
        return;
    }

    if (!selectedLooseShipmentItem || !byItem[selectedLooseShipmentItem]) {
        selectedLooseShipmentItem = orderedItemNames[0];
    }

    selEl.innerHTML = orderedItemNames
        .map(nm => `<option value="${escapeHtml(nm)}" ${nm === selectedLooseShipmentItem ? 'selected' : ''}>${escapeHtml(nm)} (${byItem[nm].length}건)</option>`)
        .join('');

    btnWrap.innerHTML = orderedItemNames
        .map(nm => {
            const activeCls = nm === selectedLooseShipmentItem ? 'active' : '';
            return `<button type="button" class="sort-btn ${activeCls}" onclick="selectLooseShipmentItem('${escapeHtml(nm)}')">${escapeHtml(nm)} (${byItem[nm].length})</button>`;
        })
        .join('');

    const rows = byItem[selectedLooseShipmentItem] || [];
    const totalBoxes = rows.reduce((acc, r) => acc + (r.boxes || 0), 0);
    const totalLoose = rows.reduce((acc, r) => acc + (r.packs || 0), 0);
    const makerCounts = {};
    rows.forEach(r => { makerCounts[r.maker] = (makerCounts[r.maker] || 0) + 1; });
    const makerSummary = Object.keys(makerCounts).map(k => `${k} ${makerCounts[k]}건`).join(' · ');

    if (summaryBadge) {
        const looseTxt = totalLoose > 0 ? ` · 낱개/소분 ${totalLoose}건` : '';
        summaryBadge.innerText = `[${selectedLooseShipmentItem}] 총 ${rows.length}건 · ${totalBoxes}박스${looseTxt} (${makerSummary})`;
    }

    tbody.innerHTML = '';
    rows.forEach(r => {
        const isStockFirst = r.maker === '재고우선';
        const makerBadge = isStockFirst
            ? `<span class="badge b-other">재고우선</span>`
            : `<span class="badge b-order">${escapeHtml(r.maker)}</span>`;
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><b>${escapeHtml(r.clientName)}</b></td>
            <td><b>${escapeHtml(r.qtyLabel)}</b></td>
            <td>${makerBadge}</td>
            <td style="font-size:11.5px; color:#111827;">${escapeHtml(r.conditionText)} <small style="color:#64748b;">(${escapeHtml(r.rawLine)})</small></td>
        `;
        tbody.appendChild(tr);
    });
}

function copySelectedLooseItemShipmentText() {
    const byItem = collectTodayOrderedItemShipments();
    const rows = byItem[selectedLooseShipmentItem] || [];
    if (!selectedLooseShipmentItem || rows.length === 0) {
        alert('복사할 품목 출고 내역이 없습니다.');
        return;
    }
    const lines = [`[${selectedLooseShipmentItem} 출고 내역 (${rows.length}건)]`];
    rows.forEach(r => {
        lines.push(`• ${r.clientName} | ${r.qtyLabel} | 메이커: ${r.maker} | 조건: ${r.conditionText}`);
    });
    navigator.clipboard.writeText(lines.join('\n')).then(() => {
        alert(`[${selectedLooseShipmentItem}] 출고 내역이 복사되었습니다!`);
    });
}

function downloadSelectedLooseItemShipmentCsv() {
    const byItem = collectTodayOrderedItemShipments();
    const rows = byItem[selectedLooseShipmentItem] || [];
    if (!selectedLooseShipmentItem || rows.length === 0) {
        alert('다운로드할 품목 출고 내역이 없습니다.');
        return;
    }
    let csv = "\uFEFF품목,거래처,수량,메이커,출고조건,원문\n";
    rows.forEach(r => {
        csv += `"${selectedLooseShipmentItem}","${r.clientName}","${r.qtyLabel}","${r.maker}","${r.conditionText.replace(/"/g, '""')}","${r.rawLine.replace(/"/g, '""')}"\n`;
    });
    downloadBlob(csv, `미트포앤_${selectedLooseShipmentItem}_출고내역.csv`);
}

const _origRenderLooseItemsPage = renderLooseItemsPage;
renderLooseItemsPage = function() {
    _origRenderLooseItemsPage();
    renderLooseItemShipmentView();
};

window.selectLooseShipmentItem = selectLooseShipmentItem;
window.renderLooseItemShipmentView = renderLooseItemShipmentView;
window.copySelectedLooseItemShipmentText = copySelectedLooseItemShipmentText;
window.downloadSelectedLooseItemShipmentCsv = downloadSelectedLooseItemShipmentCsv;


/* =========================================================================
   16. 발주 누락/병합/중복제외/타일납품 진단 요약 바
       - 아침에 38건 중 27건만 보이는 것처럼 빠진 건의 원인을 즉시 확인
       - 버튼 클릭 시 제외·병합·정정·타일납품 건을 필터 해제 없이 바로 점검 가능
   ========================================================================= */
function computeOrderVisibilityDiagnostics() {
    const targetDateStr = document.getElementById('orderTargetDate')?.value || '';
    const stats = {
        totalRaw: allChatItems.length,
        shownNow: 0,
        mergedAdd: 0,
        dupExcluded: 0,
        corrReplaced: 0,
        learnedExcluded: 0,
        deletedManual: 0,
        otherDateOrders: 0,
        weighinCount: 0,
        otherMisc: 0
    };

    const currentShown = getFilteredOrderList(false);
    stats.shownNow = currentShown.length;

    allChatItems.forEach(it => {
        if (!it) return;
        if (it._isDeletedFromOrder || deletedOrderKeySet.has(getOrderStableKey(it))) {
            stats.deletedManual++;
            return;
        }
        const reason = String(it.delivReason || '');
        if (reason === '기존발주에 병합됨') { stats.mergedAdd++; return; }
        if (reason === '중복발주제외') { stats.dupExcluded++; return; }
        if (reason === '정정대체됨') { stats.corrReplaced++; return; }
        if (reason === '제외규칙일치') { stats.learnedExcluded++; return; }

        if (it.type === '발주') {
            const matchesDate = !targetDateStr ||
                it.targetDeliveryDate === targetDateStr ||
                (!it.isManualDeliv && it.isDualDayWindow && it.dualDayNext === targetDateStr);
            if (!matchesDate) stats.otherDateOrders++;
        } else if (it.type === '계근') {
            stats.weighinCount++;
        } else {
            stats.otherMisc++;
        }
    });

    return stats;
}

function renderOrderVisibilityDiagnostics() {
    let box = document.getElementById('orderDiagSummaryBar');
    if (!box) return;
    const s = computeOrderVisibilityDiagnostics();
    box.innerHTML = `
        <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center; font-size:11.5px;">
            <b style="color:#0f172a;">🔎 누락 점검:</b>
            <span class="badge b-order">표시 ${s.shownNow}건</span>
            <span class="badge" style="background:#0284c7; cursor:pointer;" onclick="showOrderDiagnosticMode('otherDate')" title="클릭해 다른 납품일로 넘어간 발주 보기">타일납품 ${s.otherDateOrders}건</span>
            <span class="badge" style="background:#059669; cursor:pointer;" onclick="showOrderDiagnosticMode('merged')" title="클릭해 기존발주에 병합된 추가 건 보기">병합 ${s.mergedAdd}건</span>
            <span class="badge" style="background:#d97706; cursor:pointer;" onclick="showOrderDiagnosticMode('dup')" title="클릭해 중복제외 건 보기">중복제외 ${s.dupExcluded}건</span>
            <span class="badge" style="background:#7c3aed; cursor:pointer;" onclick="showOrderDiagnosticMode('corr')" title="클릭해 정정대체 건 보기">정정대체 ${s.corrReplaced}건</span>
            <span class="badge" style="background:#dc2626; cursor:pointer;" onclick="showOrderDiagnosticMode('excluded')" title="클릭해 [✕] 제외규칙 일치 건 보기">제외규칙 ${s.learnedExcluded}건</span>
            <span class="badge b-other">계근 ${s.weighinCount} · 기타 ${s.otherMisc}</span>
            <button type="button" class="btn gray sm" style="margin-left:auto; padding:2px 8px; min-height:24px;" onclick="showAllOrdersQuickView()">전체 날짜·발주만 OFF로 보기</button>
        </div>
    `;
}

function showAllOrdersQuickView() {
    showOnlyOrder = false;
    showOnlyKnownClient = false;
    const modeEl = document.getElementById('orderTimeMode');
    if (modeEl) modeEl.value = 'all';
    if (typeof updateHeaderToggleButtonsUI === 'function') updateHeaderToggleButtonsUI();
    onFilterCriteriaChange(false);
}

function showOrderDiagnosticMode(kind) {
    const grid = document.getElementById('orderTileGrid');
    if (!grid) return;
    const targetDateStr = document.getElementById('orderTargetDate')?.value || '';

    let items = [];
    let label = '';
    if (kind === 'otherDate') {
        label = '다른 납품일로 넘어간 발주';
        items = allChatItems.filter(it => it && it.type === '발주' && !it._isDeletedFromOrder && targetDateStr && it.targetDeliveryDate !== targetDateStr && !(!it.isManualDeliv && it.isDualDayWindow && it.dualDayNext === targetDateStr));
    } else if (kind === 'merged') {
        label = '기존 발주에 병합된 추가 건';
        items = allChatItems.filter(it => it && it.delivReason === '기존발주에 병합됨');
    } else if (kind === 'dup') {
        label = '중복발주제외 건';
        items = allChatItems.filter(it => it && it.delivReason === '중복발주제외');
    } else if (kind === 'corr') {
        label = '정정대체됨 건';
        items = allChatItems.filter(it => it && it.delivReason === '정정대체됨');
    } else if (kind === 'excluded') {
        label = '[✕] 제외규칙일치 건';
        items = allChatItems.filter(it => it && it.delivReason === '제외규칙일치');
    }

    const statsEl = document.getElementById('orderStats');
    if (statsEl) statsEl.innerText = `🔎 ${label}: 총 ${items.length}건 (원래대로 보려면 상단 날짜/정렬 클릭)`;

    grid.innerHTML = '';
    if (items.length === 0) {
        grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:20px; color:#64748b; background:#fff; border-radius:8px; border:1px solid var(--border);">${label}이 없습니다.</div>`;
        return;
    }

    items.forEach(item => {
        const card = document.createElement('div');
        card.className = 'order-tile-card is-other';
        card.innerHTML = `
            <div class="order-tile-head">
                <span class="order-tile-dt">${escapeHtml(item.dateShort || '')} ${escapeHtml(item.timeStr || '')}</span>
                <span class="order-tile-client">${escapeHtml(item.clientName || '미확인')} <span class="badge b-weight" style="font-size:9px;">${escapeHtml(item.delivReason || item.type)}</span></span>
                <span class="order-tile-sender">${escapeHtml(item.delivShort || '')}</span>
            </div>
            <div class="order-tile-body">${escapeHtml(item.content || '')}</div>
        `;
        grid.appendChild(card);
    });
}

const _origRenderOrdersTableForDiag = renderOrdersTable;
renderOrdersTable = function() {
    applyManualTypeOverridesToItems();
    _origRenderOrdersTableForDiag();
    renderOrderVisibilityDiagnostics();
};

window.computeOrderVisibilityDiagnostics = computeOrderVisibilityDiagnostics;
window.renderOrderVisibilityDiagnostics = renderOrderVisibilityDiagnostics;
window.showAllOrdersQuickView = showAllOrdersQuickView;
window.showOrderDiagnosticMode = showOrderDiagnosticMode;


/* 발주 카드별 콤보박스 처리: 당일 / 익일 / 삭제 / 매입 / 계근
   - 선택 즉시 발주목록에서 반영·제외되고, 패턴 및 타입 오버라이드를 설정 저장소에 영구 보관 */
function saveOrderPatternRule(item, actionLabel) {
    const pat = buildSameDayExcludePattern(item);
    if (!pat.normBody || pat.normBody.length < 2) return;
    const rules = loadLearnedOrderExcludes();
    const ruleRec = {
        ...pat,
        action: actionLabel || '제외',
        preview: `[${actionLabel}] ${pat.preview || pat.normBody}`,
        enabled: true
    };
    const idx = rules.findIndex(r => r && r.sig === ruleRec.sig);
    if (idx >= 0) rules[idx] = ruleRec;
    else rules.unshift(ruleRec);
    saveLearnedOrderExcludes(rules);
}

function handleOrderCardAction(itemIdx, action) {
    const item = allChatItems[itemIdx];
    if (!item || !action) return;
    const key = getOrderStableKey(item);
    const typeMap = loadManualTypeOverrides();

    if (action === 'today') {
        manualDelivMap[key] = item.dateFull;
        manualDelivMap[item.itemKey] = item.dateFull;
        try { localStorage.setItem('mf_manual_deliv_dates', JSON.stringify(manualDelivMap)); } catch (e) {}
        typeMap[key] = '발주';
        saveManualTypeOverrides(typeMap);
        item.type = '발주';
        item.baseType = '발주';
        if (typeof inferDeliveryDatesForAllItems === 'function') inferDeliveryDatesForAllItems();
        applyManualTypeOverridesToItems();
        if (typeof recordLastUpdatedTime === 'function') recordLastUpdatedTime(`${item.clientName} 납품일 당일 지정`);
    } else if (action === 'next') {
        const nextDay = typeof getNextBusinessDay === 'function' ? getNextBusinessDay(item.dateFull) : addDaysToDateStr(item.dateFull, 1);
        manualDelivMap[key] = nextDay;
        manualDelivMap[item.itemKey] = nextDay;
        try { localStorage.setItem('mf_manual_deliv_dates', JSON.stringify(manualDelivMap)); } catch (e) {}
        typeMap[key] = '발주';
        saveManualTypeOverrides(typeMap);
        saveOrderPatternRule(item, `익일(${toShortDate(nextDay)})`);
        item.type = '발주';
        item.baseType = '발주';
        if (typeof inferDeliveryDatesForAllItems === 'function') inferDeliveryDatesForAllItems();
        applyManualTypeOverridesToItems();
        if (typeof recordLastUpdatedTime === 'function') recordLastUpdatedTime(`${item.clientName} 납품일 익일(${toShortDate(nextDay)}) 지정`);
    } else if (action === 'delete') {
        deleteOrderItem(itemIdx);
        return;
    } else if (action === 'purchase') {
        typeMap[key] = '매입';
        saveManualTypeOverrides(typeMap);
        saveOrderPatternRule(item, '매입');
        item.type = '매입';
        item.baseType = '매입';
        item.delivReason = '수동매입지정';
        if (typeof window.purchaseArchive !== 'undefined' && Array.isArray(window.purchaseArchive)) {
            window.purchaseArchive.unshift({
                id: 'PA_' + Date.now(),
                timeText: `${item.dateShort || ''} ${item.timeStr || ''}`.trim(),
                maker: item.clientName || '미확인',
                item: '발주전환',
                qty: '-',
                note: item.displayContent || item.content || '',
                tag: '매입'
            });
        }
        if (typeof recordLastUpdatedTime === 'function') recordLastUpdatedTime(`${item.clientName} → 매입 저장`);
    } else if (action === 'weigh') {
        typeMap[key] = '계근';
        saveManualTypeOverrides(typeMap);
        saveOrderPatternRule(item, '계근');
        item.type = '계근';
        item.baseType = '계근';
        item.delivReason = '수동계근지정';
        manualWeighinLogs.unshift({
            id: 'MW_' + Date.now(),
            targetDate: item.targetDeliveryDate || item.dateFull || '',
            timeStr: item.timeStr || '',
            clientName: item.clientName || '미확인',
            officialName: item.officialName || item.clientName || '미확인',
            text: `${item.clientName} ${item.displayContent || item.content || ''}`,
            source: '발주전환'
        });
        try { localStorage.setItem('mf_manual_weighin_logs', JSON.stringify(manualWeighinLogs)); } catch (e) {}
        if (typeof recordLastUpdatedTime === 'function') recordLastUpdatedTime(`${item.clientName} → 계근 저장`);
    }

    renderLearnedOrderExcludesAdmin();
    if (typeof saveStateToBrowser === 'function') saveStateToBrowser(`발주 콤보(${action})`);
    onFilterCriteriaChange(true);
    if (typeof renderLooseItemsPage === 'function') renderLooseItemsPage();
    if (typeof window.renderInboundPurchaseProposals === 'function') window.renderInboundPurchaseProposals();
}
window.handleOrderCardAction = handleOrderCardAction;
