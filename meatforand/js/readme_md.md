# 🥩 (주)미트포앤 사내 통합 시스템 — 개발자 & 유지보수 아키텍처 가이드

Google AI Studio로 업그레이드된 현재 버전(`v20261128d`)의 **폴더 구조, JS 모듈별 기능, `index.html` ↔ `JS` 간 호출 함수·전역 변수 매핑, 그리고 향후 부분 수정 시 점검이 필요한 포인트**를 정리한 기술 문서입니다.

## 1. 전체 파일 구조 및 스크립트 로딩 순서

`index.html` 하단에서 아래 순서대로 9개의 JS 파일을 로드합니다. 앞선 파일에서 선언한 전역 변수와 함수를 뒤쪽 파일이 참조하므로 **로딩 순서가 매우 중요**합니다.

```
meatforand/
├── index.html                  # 메인 UI, 초대형 모바일 CSS(#mfMobileBigUiStyle), 모달 및 스크립트 로더
├── README.md                   # 본 개발·유지보수 명세서
└── js/
    ├── 1_state_utils.js        # [1단계] 기본 거래처 DB, 전역 상태 변수, UI 모드/배율, 브라우저 저장/복원, CSV 유틸
    ├── 2_auth_admin.js         # [2단계] SHA-256 PIN + GitHub Private 토큰 이중 보안 로그인, 사원 권한 관리
    ├── 3_kakao_parser.js       # [3단계] 카톡 대화 파서, 다중 거래처 분할, 스마트 납품일 추론, 중복/●추가 병합
    ├── 4_orders_loose.js       # [4단계] 3.발주(6열 바둑판) & 4.낱개(계근 자동대조 + 사진 OCR) 렌더링
    ├── 5_stock_barcode.js      # [5단계] 일일 재고 파서, 잔여재고 차감표, 창고 3단 랙(L/C/R), 바코드 스캔/인쇄
    ├── 6_excel_stock_page.js   # [6단계] 2.엑셀 재고파악 (ERP 엑셀 → 카톡 전각 줄맞춤 & 3열 한장 요약표)
    ├── 7_dispatch_map.js       # [7단계] 7.배송처 배차 (1~6호차 권역·동선 자동배차, 냉창 4곳, VWorld 지도)
    ├── 8_bgm_nav_init.js       # [8단계] 하단 팝업 메뉴 전환(switchTab), 유튜브·틱톡·MP3 BGM 플레이어, 초기화
    └── 9_kakao_github_sync.js  # [9단계] GitHub Private(kakao-logs.json) 60초 자동 동기화, 매입/직원방 재고 자동감지, 설정 모달

```

## 2. JS 모듈별 상세 기능 및 주요 함수·변수

### ① `js/1_state_utils.js` (공통 상태 · 저장소 · UI 제어)

* **주요 전역 변수:**

  * `DEFAULT_CLIENTS`, `clientDB`: 거래처명·별명 매핑 배열 (`clients.csv` 로드 시 병합)

  * `allChatItems`: 파싱된 전체 카톡 메시지 배열

  * `stockItems`: 현재 적용된 일일 재고 품목 배열 (`대산`, `포크`, `기타` 브랜드별 박스 수량)

  * `showOnlyOrder` (`true`), `showOnlyKnownClient` (`false`): 발주 필터 플래그

  * `vehicleNames`, `coldStorages`, `dispatchMap`, `manualDelivMap`, `dispatchSortMode`: 배차·납품일 관련 `localStorage` 상태

  * `currentUiMode` (`mobile`/`tablet`/`desktop`), `currentUiZoom`: 화면 모드 및 배율

* **주요 함수:**

  * `setUiMode(mode, skipSave)` / `setUiZoom(zoomPct, skipSave)`: 화면 레이아웃 및 `--ui-zoom` 조절 *(주의: `9_kakao_github_sync.js`에서 `setUiZoom`을 최대 220%까지 확장 오버라이드함)*

  * `saveStateToBrowser(actionLabel)` / `restoreStateFromBrowser()` / `clearSavedBrowserData()`: 브라우저 자동 저장·복원·초기화

  * `recordLastUpdatedTime(customAction)`: 우측 상단 `#pillUpdated` 시각 갱신

  * `escapeHtml(str)`, `downloadBlob(csvContent, filename)`, `downloadOrdersCsv()`, `downloadStockCsv()`

### ② `js/2_auth_admin.js` (이중 보안 로그인 · 사원 권한 관리)

* **주요 전역 변수:**

  * `GH_PRIVATE_AUTH_REPO`: `{ owner: "gongbyoung", repo: "Private" }`

  * `DEFAULT_USER_ACCOUNTS`, `userAccountsDB`: 사원별 `id`, `pinHash`(SHA-256), `role`(`admin`/`user`), `menus` 권한 객체

  * `currentSessionUser`: 현재 로그인한 사용자 객체

* **주요 함수:**

  * `initAuthSystem()`: `sessionStorage` 확인 후 자동 로그인 복원 또는 `lockSystemScreen()` 호출

  * `handleSystemLogin()` / `verifyGithubPrivateAccess(token)`: 사원 성명 + PIN 해시 검증 + GitHub Private 저장소 접근 권한 실시간 검증

  * `completeUserLogin(userObj, isRestore)`: 로그인 완료 후 관리자 전용 UI 노출 및 `startAutoKakaoSync()` 실행

  * `applyMenuPermissionsForUser(userObj)`: 허용된 메뉴만 노출하고 첫 업무 탭(`page2` 등)으로 자동 이동

  * `openAdminPermModal()`, `toggleUserMenuPerm()`, `changeUserRole()`, `changeUserPin()`, `addNewStaffAccount()`, `deleteStaffAccount()`

  * `handleSystemLogout()`, `clearSavedPrivateAccessKey()`, `getActivePrivateToken()`

### ③ `js/3_kakao_parser.js` (카톡 텍스트 파싱 · 납품일 추론)

* **주요 정규식·상수:**

  * `MEAT_START_REGEX`, `MEAT_ANY_REGEX`: 육류 품목 판별 정규식

* **주요 함수:**

  * `loadKakaoFiles(event)` / `parseSingleKakaoText(text)`: PC·모바일 카톡 `.txt` 내보내기 및 GitHub 동기화 텍스트 파싱

  * `splitMultiOrderMessage(content)`: 한 메시지에 여러 거래처 발주/계근이 섞여 있을 때 거래처별로 자동 분할

  * `classifyChatItem(item)`: 메시지를 `발주` / `계근` / `기타`로 자동 분류

  * `inferDeliveryDatesForAllItems()`: 정오(12:00) 마감선, 요일/날짜 지정, `내일`/`오늘` 키워드, 정정(`이거로 정정`), 중복 발주 제거, `●추가` 기존 카드 병합 처리

  * `toggleItemDeliveryDate(itemIdx)`: 카드 헤더 `[🚚당 / ⏭익]` 클릭 시 당일 ↔ 익일 수동 전환

  * `loadClientCsvFile(event)`, `loadCsvFromGithub()`, `processClientCsvText()`, `matchClientFromText(text)`

### ④ `js/4_orders_loose.js` (발주 6열 바둑판 & 낱개·계근 대조)

* **주요 전역 변수:**

  * `looseTypeFilter` (`ALL`/`UNWEIGHED`/`WORK`/`SIMPLE`), `looseGroupMode` (`client`/`item`/`vehicle`), `looseDoneMap`, `manualWeighinLogs`

* **주요 함수:**

  * `getFilteredOrderList(forceOnlyOrder)`: 선택된 날짜(`#orderTargetDate`)와 시간 모드(`#orderTimeMode`)에 맞는 발주 필터링

  * `renderOrdersTable()`: `3. 발주 추출 목록`(`#orderTileGrid`) 6열 바둑판 렌더링

  * `toggleOnlyOrder()`, `toggleKnownClient()`, `updateHeaderToggleButtonsUI()`

  * `renderLooseItemsPage()` / `getFilteredLooseEntries()`: `4. 낱개 목록` 렌더링 및 카톡 계근 문자·사진 OCR 내역과 자동 대조(`계근일치` / `수량확인` / `미계근`)

  * `togglePhotoWeighinPanel()`, `runPhotoWeighinOcr(event)` (`Tesseract.js` 로컬 OCR), `applyPhotoWeighinTextToLoose()`

  * `setLooseTypeFilter()`, `setLooseGroupMode()`, `toggleLooseEntryDone()`, `clearLooseChecks()`, `copyKakaoLooseListText()`, `downloadLooseCsv()`

### ⑤ `js/5_stock_barcode.js` (재고 파서 · 잔여재고 · 창고 3단 랙 · 바코드)

* **주요 전역 변수:**

  * `DEFAULT_STANDARD_ITEM_NAMES`, `ITEM_MATCH_RULES`: 표준 품목 매칭 규칙

  * `warehouseRackMap`, `physicalStockMap`, `stockLotRackMap`, `stockOrgCheckedMap`

  * `barcodeDB`, `barcodeScanHistory`

* **주요 함수:**

  * `parseAndApplyStock(goTab, skipSave)`: 재고현황 텍스트 파싱 → `stockItems` 생성

  * `computeOrderAggregation()` / `renderDiffTable()`: `현재 재고 - 금일 발주` 차감 계산 및 `6. 발주차감 잔여재고` 렌더링

  * `renderStockOrganizationPage()`, `renderWarehouseRackMap()`, `autoPopulateRacksFromStock()`, `adjustRackBoxCount()`, `promptEditRackSlot()`, `applyPhysicalStockToMain()`

  * `openQuickBarcodeModal()`, `handleBarcodeScanSubmit()`, `toggleCameraBarcodeScanner()`, `registerNewBarcodeFromForm()`, `barcodeStockAdjust()`, `printAllBarcodeLabels()` (`JsBarcode`)

### ⑥ `js/6_excel_stock_page.js` (엑셀 재고파악 & 한장 요약표)

* **주요 전역 변수:**

  * `PDS_DEFAULT_TEMPLATE`, `pdsTemplateData`, `pdsLastParsedWorkbook`

* **주요 함수:**

  * `initPdsExcelPage()`: 드래그앤드롭 및 파일 선택 이벤트 바인딩

  * `pdsProcessWorkbook(wb)`: SheetJS(`XLSX`)로 본점 재고 시트를 읽어 카카오톡 전각 줄맞춤 텍스트 생성

  * `pdsRenderOnePageTable(summaryRows, titleText)`: 3열 한장 요약표 렌더링

  * `pdsApplyToErpStock()`: 추출된 재고 텍스트를 `#stockTextarea`에 넣고 `parseAndApplyStock(false)`를 호출하여 사내 전산재고에 즉시 반영

  * `pdsOpenInsertAt()`, `pdsConfirmInsert()`, `pdsMoveRow()`, `pdsDeleteRow()`, `pdsCopyOutput()`, `pdsToggleFullscreen()`

### ⑦ `js/7_dispatch_map.js` (1\~6호차 스마트 배차 & VWorld 지도)

* **주요 전역 변수:**

  * `WAREHOUSE_ORIGIN`, `VWORLD_API_KEY`, `VEHICLE_COLORS`, `geoCache`, `vworldMapInstance`

* **주요 함수:**

  * `getAggregatedDeliveryDestinations()` / `analyzeZoneAndRoute()`: 거래처별 발주 합산 및 6대 권역·동선 순번 계산

  * `autoDispatchByZoneAndRoute(showAlert)`: 권역·동선 기준 스마트 자동배차

  * `renderDispatchPage()`: 상단 6열 기사별 배차 목록(`#driverSixColGrid`) + 하단 6열 전체 배송처 배정 카드(`#allDestSixGrid`) 렌더링

  * `renderVehicleConfigInputs()`, `renderColdStorageInputs()`, `assignVehicle()`, `setDispatchSortMode()`, `toggleAddressDrawer()`

  * `initVworldMap()`, `refreshVworldMapMarkers()`, `geocodeMissingDestinations()`, `toggleVworldSatellite()`, `toggleMapCollapse()`

### ⑧ `js/8_bgm_nav_init.js` (네비게이션 · BGM · 앱 초기화)

* **주요 전역 변수:**

  * `PAGE_LABELS`, `ALL_MENU_KEYS`, `bgmQueue`, `bgmCurrentIndex`, `bgmIsPlaying`, `ytPlayer`

* **주요 함수:**

  * `switchTab(pageId, btnEl)`: 권한 확인 후 해당 `.tab-page` 활성화 및 페이지별 렌더링 함수 호출

  * `onFilterCriteriaChange(skipSave)`: 날짜·필터 변경 시 발주/낱개/재고정리/잔여재고/배차 화면 일괄 갱신

  * `toggleBottomTabPopup()`, `toggleBottomBgmPopup()`, `closeAllBottomPopups()`

  * `addBgmUrlFromInput()`, `loadLocalAudioFiles()`, `playBgmAtIndex()`, `bgmTogglePlayPause()`, `bgmPrevTrack()`, `bgmNextTrack()`, `bgmStopAll()`, `setBgmVolume()`

  * `DOMContentLoaded` 리스너: 초기 UI, 차량/냉창 입력폼, 브라우저 복원, BGM, 바코드, 엑셀, 인증 시스템 순차 초기화

### ⑨ `js/9_kakao_github_sync.js` (GitHub Private 자동 동기화 & UI 확장 패치)

* **주요 전역 변수:**

  * `GH_CONFIG` (`gongbyoung/Private`, `data/kakao-logs.json`), `syncIntervalId`, `lastPayloadSignature`, `lastStockMessageId`

* **주요 함수:**

  * `loadKakaoFromPrivateGithub(isSilentAuto)`: GitHub API로 `data/kakao-logs.json`을 받아와 최신 재고현황 자동 반영(`applyAutoStockFromKakao`) 및 발주/계근 메시지 갱신

  * `startAutoKakaoSync()` / `stopAutoKakaoSync()`: 60초 주기 및 탭 활성화(`visibilitychange`) 시 자동 동기화

  * `openMfSettingsModal()`: 하단 독의 `⚙️ 설정` 버튼 클릭 시 `#mfSettingsModal` 열기

  * `setUiZoomExpanded()`: `window.setUiZoom`을 100%\~220% 범위로 재정의

  * `applyMobileFriendlyDefaults()`: 모바일 화면 감지 시 기본 확대 배율 자동 설정

## 3. `index.html`에서 직접 호출하는 주요 함수 및 DOM ID 매핑

HTML의 `onclick`, `onchange`, `oninput`, `onkeydown` 속성에서 직접 호출하는 전역 함수 목록입니다. 함수명을 변경할 경우 `index.html`도 함께 수정해야 합니다.

| 영역 | `index.html` 요소 ID / 위치 | 호출하는 JS 함수 | 정의된 파일 | 
| ----- | ----- | ----- | ----- | 
| **로그인 게이트** | `#loginGateScreen`, `#btnSystemLoginSubmit` | `handleSystemLogin()`, `clearSavedPrivateAccessKey()` | `2_auth_admin.js` | 
| **상단 슬림 헤더** | `#orderTargetDate` | `onFilterCriteriaChange()` | `8_bgm_nav_init.js` | 
| **하단 고정 독** | `#btnBottomMenuTrigger`, `#btnBottomSettingsTrigger`, `#btnBottomBgmTrigger` | `toggleBottomTabPopup()`, `openMfSettingsModal()`, `toggleBottomBgmPopup()` | `8_bgm_nav_init.js`, `9_kakao_github_sync.js` | 
| **하단 메뉴 팝업** | `#bottomTabPopup` (`.bottom-tab-item`) | `switchTab(pageId, this)` | `8_bgm_nav_init.js` | 
| **설정 모달** | `#mfSettingsModal` (`#orderTimeMode`, `#btnOnlyOrder`, `#btnOnlyKnownClient`, `#uiZoomSlider`) | `onFilterCriteriaChange()`, `toggleOnlyOrder()`, `toggleKnownClient()`, `openQuickBarcodeModal()`, `setUiMode()`, `setUiZoom()`, `openAdminPermModal()`, `handleSystemLogout()`, `clearSavedBrowserData()` | `1_state_utils.js`, `2_auth_admin.js`, `4_orders_loose.js`, `5_stock_barcode.js`, `9_kakao_github_sync.js` | 
| **1. 데이터 입력** | `#page1` (`#ghSyncDaysSelect`, `#stockTextarea`, `#clientCsvInput`) | `loadKakaoFromPrivateGithub(true)`, `parseAndApplyStock(true)`, `loadCsvFromGithub()`, `loadClientCsvFile(event)`, `exportCleanedClientsCsv()` | `3_kakao_parser.js`, `5_stock_barcode.js`, `9_kakao_github_sync.js` | 
| **2. 엑셀 재고** | `#pageExcelStock` (`#pdsDropzone`, `#pdsOutput`) | `pdsCopyOutput()`, `pdsApplyToErpStock()`, `pdsReparseCurrent()`, `pdsOpenInsertAt()`, `pdsResetMapping()`, `pdsToggleFullscreen()` | `6_excel_stock_page.js` | 
| **3. 발주 목록** | `#page2` (`#orderTileGrid`) | `downloadOrdersCsv()`, 카드 내부 `toggleItemDeliveryDate(idx)` | `1_state_utils.js`, `3_kakao_parser.js` | 
| **4. 낱개 목록** | `#pageLoose` (`#looseTileGrid`, `#photoWeighinOcrPanel`) | `setLooseTypeFilter()`, `setLooseGroupMode()`, `togglePhotoWeighinPanel()`, `runPhotoWeighinOcr()`, `applyPhotoWeighinTextToLoose()`, `clearLooseChecks()`, `copyKakaoLooseListText()`, `downloadLooseCsv()` | `4_orders_loose.js` | 
| **5. 재고정리** | `#pageStockOrg` (`#stockOrgBarcodeInput`, `#warehouseThreeZoneGrid`) | `handleBarcodeScanSubmit()`, `openQuickBarcodeModal()`, `printAllBarcodeLabels()`, `autoPopulateRacksFromStock()`, `clearAllRackSlots()`, `applyPhysicalStockToMain()`, `copyKakaoStockOrgReport()`, `downloadStockOrgCsv()`, `registerNewBarcodeFromForm()` | `5_stock_barcode.js` | 
| **6. 잔여재고** | `#page5` (`#diffTableBody`) | `downloadDiffCsv()` | `5_stock_barcode.js` | 
| **7. 배송처 배차** | `#page6` (`#driverSixColGrid`, `#vworldMapCanvas`, `#allDestSixGrid`) | `autoDispatchByZoneAndRoute(true)`, `resetCurrentDispatch()`, `downloadDispatchCsv()`, `refreshVworldMapMarkers()`, `geocodeMissingDestinations()`, `toggleVworldSatellite()`, `toggleMapCollapse()`, `setDispatchSortMode()` | `7_dispatch_map.js` | 

## 4. 현재 상태 점검 및 업그레이드가 필요한 부분 (Bug / 개선 포인트)

현재 코드(`index.html` + `js/1~9`)를 교차 검증한 결과, 아래 5가지 부분을 수정·보완하면 완성도와 안정성이 크게 올라갑니다.

1. **하단 메뉴 UI 불일치 (`index.html` vs `2_auth_admin.js` / `8_bgm_nav_init.js`)**

   * **현상:** 이전 단계에서 하단 콤보 팝업(`#bottomTabPopup`) 대신 하단 상시 고정 메뉴 바(`.bottom-always-bar` / `.bottom-nav-pill`)로 개편했으나, Google AI Studio 업그레이드 과정에서 `index.html`이 다시 이전의 콤보 팝업(`#bottomTabPopup`) 구조로 되돌아갔습니다.

   * **개선 필요:** 원하시는 UI 방향에 맞춰 **하단 상시 고정 메뉴 바**로 다시 통일하거나, 현재의 **초대형 콤보 팝업 + `⚙️ 설정` 버튼** 구조를 유지할지 결정 후 `2_auth_admin.js`의 `.bottom-tab-item` 선택자와 일치시켜야 합니다.

2. **입고 내역 사진 자동화 서브탭 UI 누락 (`index.html` vs `6_excel_stock_page.js`)**

   * **현상:** `index.html`의 `#pageExcelStock` 영역에 `2. 입고 내역 사진 → 목록 자동화` 서브탭과 육안선별(`→특목살`, `→특삼겹`, `→빵삼겹`, `분할`) UI가 빠져 있고 기존 엑셀 재고 UI만 남아 있습니다.

   * **개선 필요:** `6_excel_stock_page.js`와 `index.html`에 입고 사진 OCR 및 육안선별 전환/분할 기능을 다시 통합해야 합니다.

3. **모바일 초대형 스타일(`#mfMobileBigUiStyle`)과 CSS 변수(`--ui-zoom`) 중복 확대**

   * **현상:** `index.html` 상단 `<style>`에 `#mfMobileBigUiStyle`이 추가되어 버튼·글자 크기를 강제로 키운 상태에서, `9_kakao_github_sync.js`가 모바일 기본 `--ui-zoom`을 `140%`로 동시에 적용하고 있습니다.

   * **개선 필요:** 일부 스마트폰 화면에서 표나 버튼이 과도하게 커져 가로 스크롤이 생길 수 있으므로, 모바일 기본 배율(`100%~115%`)과 `#mfMobileBigUiStyle`의 폰트 크기를 균형 있게 조정해야 합니다.

4. **로그인 후 `1. 데이터 입력` 탭의 로컬 카톡 파일 업로드 버튼 제거 여부**

   * **현상:** `9_kakao_github_sync.js`가 `gongbyoung/Private`에서 카톡 로그를 자동 동기화하도록 바뀌면서 `#page1`에서 수동 `.txt` 파일 업로드 영역(`#kakaoFileInput`)이 제거되었습니다.

   * **개선 필요:** 만약 네트워크 오류나 과거 날짜 백업 `.txt` 파일을 수동으로 올려야 할 상황이 있다면, `#page1` 하단이나 `<details>` 접이식 메뉴 안에 **수동 `.txt` 파일 업로드 백업 버튼**을 살려두는 것이 안전합니다.

5. **캐시 버스팅(`?v=`) 버전 통일**

   * **현상:** `index.html` 하단에서 `2_auth_admin.js`와 `9_kakao_github_sync.js`만 `?v=20261128d`이고 나머지 7개 파일은 `?v=20261125`입니다.

   * **개선 필요:** 특정 JS 파일을 수정할 때마다 해당 파일의 `?v=` 쿼리 숫자를 올려주어야 현장 스마트폰 브라우저에 즉시 반영됩니다.