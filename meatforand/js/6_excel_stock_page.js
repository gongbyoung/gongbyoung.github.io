/* =========================================================================
   6. [페이지 2] 엑셀 재고파악 자동 완성 & 한장 요약표 + 금일 전체 발주량 표
      (pds_summary (1).html 영구 고정 JSON 알고리즘 반영 + 금일 전체 발주량 표 추가)
   ========================================================================= */
const PDS_EMBEDDED_PERMANENT_MAPPINGS = [
    { col: 1, item: "삼겹", supplier: "(대산)", codes: "1564", erpName: "돈삼겹f(대산)", suffix: "", type: "standard" },
    { col: 1, item: "삼겹", supplier: "(포크)", codes: "6917", erpName: "돈삼겹f(포크빌리지)", suffix: "", type: "standard" },
    { col: 1, item: "삼겹", supplier: "(정담)", codes: "7046", erpName: "돈삼겹f(정담한돈)", suffix: "", type: "standard" },
    { col: 1, item: "암삼겹", supplier: "(대산)", codes: "1575", erpName: "돈삼겹f(대산)암", suffix: "", type: "standard" },
    { col: 1, item: "암삼겹", supplier: "(포크)", codes: "6918", erpName: "돈삼겹f(포크빌리지)암", suffix: "", type: "standard" },
    { col: 1, item: "특삼겹", supplier: "(대산)", codes: "6627", erpName: "돈삼겹f(특)대산", suffix: "", type: "standard" },
    { col: 1, item: "특삼겹", supplier: "(포크)", codes: "6921", erpName: "돈삼겹f(특)(포크빌리지)", suffix: "", type: "standard" },
    { col: 1, item: "빵삼겹", supplier: "(포크)", codes: "6956", erpName: "돈빵삼겹f(포크빌리지)", suffix: "", type: "standard" },
    { col: 1, item: "미삼", supplier: "(대산)", codes: "1572", erpName: "돈미삼f(대산)", suffix: "", type: "standard" },
    { col: 1, item: "미삼", supplier: "(포크)", codes: "6919", erpName: "돈미삼f(포크빌리지)", suffix: "", type: "standard" },
    { col: 1, item: "미삼", supplier: "(정담)", codes: "7047", erpName: "돈미삼f(정담한돈)", suffix: "", type: "standard" },
    { col: 1, item: "암미삼", supplier: "(대산)", codes: "1609", erpName: "돈미삼f(대산)암", suffix: "", type: "standard" },
    { col: 1, item: "암미삼", supplier: "(포크)", codes: "6920", erpName: "돈미삼f(포크빌리지)암", suffix: "", type: "standard" },
    { col: 1, item: "특미삼", supplier: "(대산)", codes: "1988", erpName: "돈미삼f(특)대산", suffix: "", type: "standard" },
    { col: 1, item: "특미삼", supplier: "(포크)", codes: "6922", erpName: "돈미삼f(특)(포크빌리지)", suffix: "", type: "standard" },
    { col: 1, item: "목살", supplier: "(대산)", codes: "1565", erpName: "돈목살f(대산)", suffix: "", type: "standard" },
    { col: 1, item: "목살", supplier: "(포크)", codes: "6923", erpName: "돈목살f(포크빌리지)", suffix: "", type: "standard" },
    { col: 1, item: "목살", supplier: "(정담)", codes: "7048", erpName: "돈목살f(정담한돈)", suffix: "", type: "standard" },
    { col: 1, item: "특목살", supplier: "(대산)", codes: "1777", erpName: "돈목살f(특)대산", suffix: "", type: "standard" },
    { col: 1, item: "특목살", supplier: "(포크)", codes: "6924", erpName: "돈목살f(특)(포크빌리지)", suffix: "", type: "standard" },
    { col: 1, item: "B목살", supplier: "(정담)", codes: "7066", erpName: "돈B목살f(정담한돈)", suffix: "", type: "standard" },

    { col: 2, item: "미전지", supplier: "(대산)", codes: "1573", erpName: "돈미전지f(대산)", suffix: "", type: "standard" },
    { col: 2, item: "미전지", supplier: "(포크)", codes: "6925", erpName: "돈미전지f(포크빌리지)", suffix: "", type: "standard" },
    { col: 2, item: "미전지", supplier: "(정담)", codes: "7050", erpName: "돈미전지f(정담한돈)", suffix: "", type: "standard" },
    { col: 2, item: "전지", supplier: "(대산)", codes: "1620", erpName: "돈전지f(대산)", suffix: "", type: "standard" },
    { col: 2, item: "전지", supplier: "(포크)", codes: "6927", erpName: "돈전지f(포크빌리지)", suffix: "", type: "standard" },
    { col: 2, item: "전지", supplier: "(정담)", codes: "7049", erpName: "돈전지f(정담한돈)", suffix: "", type: "standard" },
    { col: 2, item: "지전지", supplier: "(대산)", codes: "1866", erpName: "돈전지f(대산)스키너", suffix: "", type: "standard" },
    { col: 2, item: "갈비", supplier: "(대산)", codes: "1566", erpName: "돈갈비f(대산)", suffix: "", type: "standard" },
    { col: 2, item: "갈비", supplier: "(포크)", codes: "6928", erpName: "돈갈비f(포크빌리지)", suffix: "", type: "standard" },
    { col: 2, item: "갈비", supplier: "(정담)", codes: "7058", erpName: "돈갈비f(정담한돈)", suffix: "", type: "standard" },
    { col: 2, item: "갈비", supplier: "(황금)", codes: "6174", erpName: "돈갈비f(황금)", suffix: "", type: "standard" },
    { col: 2, item: "등갈비", supplier: "(대산)", codes: "1574", erpName: "돈등갈비f(대산)", suffix: "", type: "standard" },
    { col: 2, item: "등갈비", supplier: "(포크)", codes: "6929", erpName: "돈등갈비f(포크빌리지)", suffix: "", type: "standard" },
    { col: 2, item: "등갈비", supplier: "(정담)", codes: "7061", erpName: "돈등갈비f(정담한돈)", suffix: "", type: "standard" },
    { col: 2, item: "등심", supplier: "(대산)", codes: "1568", erpName: "돈등심f(대산)", suffix: "", type: "standard" },
    { col: 2, item: "등심", supplier: "(포크)", codes: "6931", erpName: "돈등심f(포크빌리지)", suffix: "", type: "standard" },
    { col: 2, item: "등심", supplier: "(정담)", codes: "7062", erpName: "돈등심f(정담한돈)", suffix: "", type: "standard" },
    { col: 2, item: "안심", supplier: "(대산)", codes: "1567", erpName: "돈안심f(대산)", suffix: "", type: "standard" },
    { col: 2, item: "안심", supplier: "(포크)", codes: "6930", erpName: "돈안심f(포크빌리지)", suffix: "", type: "standard" },
    { col: 2, item: "안심", supplier: "(정담)", codes: "7068", erpName: "돈안심f(정담한돈)", suffix: "", type: "standard" },
    { col: 2, item: "사태", supplier: "(대산)", codes: "1603", erpName: "돈사태f(대산)", suffix: "", type: "standard" },
    { col: 2, item: "사태", supplier: "(포크)", codes: "6932", erpName: "돈사태f(포크빌리지)", suffix: "", type: "standard" },
    { col: 2, item: "사태", supplier: "(정담)", codes: "7053", erpName: "돈사태f(정담한돈)", suffix: "", type: "standard" },
    { col: 2, item: "앞미사태", supplier: "(대산)", codes: "1670", erpName: "돈미앞사태f(대산)", suffix: "", type: "standard" },
    { col: 2, item: "앞미사태", supplier: "(포크)", codes: "6933", erpName: "돈미앞사태f(포크빌리지)", suffix: "", type: "standard" },

    { col: 3, item: "항정", supplier: "(대산)", codes: "1570", erpName: "돈항정f(대산)", suffix: "", type: "standard" },
    { col: 3, item: "항정", supplier: "(포크)", codes: "6934", erpName: "돈항정f(포크빌리지)", suffix: "", type: "standard" },
    { col: 3, item: "항정", supplier: "(정담)", codes: "7055", erpName: "돈항정f(정담한돈)", suffix: "", type: "standard" },
    { col: 3, item: "가브리", supplier: "(대산)", codes: "1571", erpName: "돈가브리f(대산)", suffix: "", type: "standard" },
    { col: 3, item: "가브리", supplier: "(포크)", codes: "6935", erpName: "돈가브리f(포크빌리지)", suffix: "", type: "standard" },
    { col: 3, item: "가브리", supplier: "(정담)", codes: "7051", erpName: "돈가브리f(정담한돈)", suffix: "", type: "standard" },
    { col: 3, item: "갈매기", supplier: "(대산)", codes: "1569", erpName: "돈갈매기f(대산)", suffix: "", type: "standard" },
    { col: 3, item: "갈매기", supplier: "(포크)", codes: "6936", erpName: "돈갈매기f(포크빌리지)", suffix: "", type: "standard" },
    { col: 3, item: "갈매기", supplier: "(정담)", codes: "7052", erpName: "돈갈매기f(정담한돈)", suffix: "", type: "standard" },
    { col: 3, item: "미후지", supplier: "(황금)", codes: "1378", erpName: "돈미후지f(황금)", suffix: "", type: "standard" },
    { col: 3, item: "미후지", supplier: "(포크)", codes: "6938", erpName: "돈미후지f(포크빌리지)", suffix: "", type: "standard" },
    { col: 3, item: "미후지", supplier: "(정담)", codes: "7059", erpName: "돈미후지f(정담한돈)", suffix: "", type: "standard" },
    { col: 3, item: "후지", supplier: "(황금)", codes: "6294", erpName: "돈후지f(황금)", suffix: "", type: "standard" },
    { col: 3, item: "후지", supplier: "(정담)", codes: "7060", erpName: "돈후지3mmf(정담한돈)", suffix: "", type: "standard" },
    { col: 3, item: "등뼈", supplier: "(대산)", codes: "1563", erpName: "돈등뼈f(대산)", suffix: "", type: "standard" },
    { col: 3, item: "등뼈", supplier: "(포크)", codes: "6937", erpName: "돈등뼈f(포크빌리지)", suffix: "", type: "standard" },
    { col: 3, item: "등뼈", supplier: "(정담)", codes: "7054", erpName: "돈등뼈f(정담한돈)", suffix: "", type: "standard" },
    { col: 3, item: "토레인 삼겹", supplier: "(토레인)", codes: "1003", erpName: "돈삼겹f(토레인)", suffix: "", type: "standard" },
    { col: 3, item: "알목심f PR", supplier: "IBP", codes: "4775", erpName: "알목심f(IBP)PR", suffix: "~1/18", type: "import_block" },
    { col: 3, item: "살치f PR", supplier: "엑셀", codes: "4243", erpName: "살치f(엑셀)", suffix: "~1/26", type: "import_block" },
    { col: 3, item: "늑간f CH NBP", supplier: "-", codes: "4462", erpName: "늑간(NBP-냉장)", suffix: "~1/17", type: "import_inline" },
    { col: 3, item: "냉장 수입 올리멜 삼겹", supplier: "올리멜", codes: "3086", erpName: "수입삼겹f(올리멜)", suffix: "~12/24", type: "import_inline" },
    { col: 3, item: "냉장 수입 올리멜 목살", supplier: "올리멜", codes: "3124", erpName: "수입목살f(올리멜)", suffix: "~12/26", type: "import_inline" }
];

const PDS_FROZEN_MAPPINGS = [
    { group: "hanwoo", item: "한우사골", supplier: "", codes: "2206,2218", mode: "box_loose", gapAfter: false },
    { group: "hanwoo", item: "한우 잡뼈", supplier: "", codes: "2207,2276", mode: "box_loose", gapAfter: false },
    { group: "hanwoo", item: "한우 꼬리", supplier: "", codes: "2293", mode: "box_loose", gapAfter: false },
    { group: "hanwoo", item: "한우 우족", supplier: "", codes: "2210", mode: "box_loose", gapAfter: false },
    { group: "hanwoo", item: "한우 홍두깨", supplier: "", codes: "2452", mode: "hanwoo_mari", gapAfter: false },
    { group: "hanwoo", item: "한우 차돌박이", supplier: "", codes: "2005", mode: "deongi", gapAfter: true },
    { group: "pork", item: "돈냉동삼겹", supplier: "(포크)", codes: "6966", mode: "box_loose", gapAfter: true },
    { group: "pork", item: "돈목살냉동", supplier: "(정담)", codes: "7074", mode: "box_loose", gapAfter: true },
    { group: "pork", item: "돈갈비냉동", supplier: "(정담)", codes: "7045", mode: "box_loose", gapAfter: true },
    { group: "pork", item: "돈등갈비냉동", supplier: "(대산)", codes: "1690", mode: "box_loose", gapAfter: true },
    { group: "pork", item: "돈등뼈냉동", supplier: "(포크)", codes: "6942", mode: "box_star", gapAfter: false },
    { group: "pork", item: "돈등뼈냉동", supplier: "(대산)", codes: "1678", mode: "box_loose", gapAfter: true },
    { group: "pork", item: "돈등심냉동", supplier: "(포크)", codes: "6972", mode: "box_loose", gapAfter: true },
    { group: "pork", item: "돈미후지냉동", supplier: "(토레인)", codes: "6795", mode: "box_loose", gapAfter: false },
    { group: "pork", item: "돈미후지냉동", supplier: "(황금)", codes: "6783", mode: "box_star", gapAfter: true },
    { group: "pork", item: "돈미전지냉동", supplier: "(자연순)", codes: "7017", mode: "box_loose", gapAfter: true },
    { group: "pork", item: "돈전지냉동", supplier: "(정담)", codes: "6996", mode: "box_loose", gapAfter: false },
    { group: "pork", item: "돈전지냉동", supplier: "(자연순)", codes: "7016", mode: "box_loose", gapAfter: true },
    { group: "pork", item: "돈사태냉동", supplier: "(포크)", codes: "6979", mode: "box_loose", gapAfter: true },
    { group: "pork", item: "돈항정냉동", supplier: "", codes: "1924,6356", mode: "box_loose", gapAfter: true },
    { group: "pork", item: "돈후지3mm", supplier: "(천하제일)", codes: "7071", mode: "box_loose", gapAfter: false },
    { group: "pork", item: "돈후지3mm", supplier: "(정담한돈)", codes: "7075", mode: "box_star", gapAfter: true },
    { group: "pork", item: "돈왕구이8mm(高)", supplier: "", codes: "5108", mode: "box_loose", gapAfter: false },
    { group: "pork", item: "돈왕구이(홍왕생)", supplier: "", codes: "5122", mode: "box_loose", gapAfter: true },
    { group: "pork", item: "모돈삼겹냉동", supplier: "", codes: "1886", mode: "box_loose", gapAfter: true },
    { group: "pork", item: "미니족", supplier: "", codes: "1142", mode: "kg_beol", gapAfter: true },
    { group: "pork", item: "A지방", supplier: "(토레인)", codes: "6993", mode: "box_loose", gapAfter: false },
    { group: "pork", item: "A지방", supplier: "(황금)", codes: "1867", mode: "box_loose", gapAfter: true },
    { group: "pork", item: "돈피냉동", supplier: "(포크)", codes: "6943", mode: "box_loose", gapAfter: false },
    { group: "pork", item: "돈피냉동", supplier: "(황금)", codes: "6053", mode: "box_loose", gapAfter: true },
    { group: "pork", item: "돈연골(오돌뼈)", supplier: "", codes: "6661", mode: "box_loose", gapAfter: true },
    { group: "pork", item: "돈사골", supplier: "(포크)", codes: "6992", mode: "box_loose", gapAfter: true }
];

const PDS_OFFSITE_BOARD = [
    { item: "냉동등갈비", supplier: "대산", box: 20, tag: "유상(7/9)", deductCode: "1690", priority: false },
    { item: "냉동등뼈", supplier: "대산", box: 30, tag: "유상(8/11)", deductCode: "1678", priority: false },
    { item: "냉동전지", supplier: "자연순포크", box: 56, tag: "유상(8/19)", deductCode: "7016", priority: true },
    { item: "냉동전지", supplier: "자연순포크", box: 56, tag: "유상(10/13)", deductCode: "7016", priority: false },
    { item: "냉동미전지", supplier: "자연순포크", box: 60, tag: "유상(8/27)", deductCode: "7017", priority: false },
    { item: "냉동갈비", supplier: "정담한돈", box: 80, tag: "유상(10/8)", deductCode: "7045", priority: true },
    { item: "냉동갈비", supplier: "대산", box: 300, tag: "유상(10/15)", deductCode: "1930", priority: false },
    { item: "냉동갈비", supplier: "정담한돈", box: 112, tag: "유상(10/27)", deductCode: "7045", priority: false },
    { item: "냉동등갈비", supplier: "포크", box: 144, tag: "유상(11/11)", deductCode: "6948", priority: false },
    { item: "냉동삼겹", supplier: "(테니스)", box: 380, tag: "프라자(9/13)", deductCode: "3080", priority: false },
    { item: "냉동삼겹", supplier: "(테니스)", box: 660, tag: "프라자(10/14)", deductCode: "3080", priority: false }
];

const SAMJUNG_CODE_MAP = {
    "20011": "삼겹", "20016": "미삼", "20021": "목살", "20022": "B목살",
    "20031": "갈비", "20032": "등갈비", "20042": "미전지", "20051": "후지",
    "20055": "미후지", "20071": "등심", "20081": "가브리", "20082": "갈매기",
    "20083": "항정", "20092": "사태", "23512": "앞장족", "23521": "등뼈",
    "23531": "A지방", "23551": "돈피"
};

window.MEATFORAND_PRODUCT_CODES = {
    chilledMappings: PDS_EMBEDDED_PERMANENT_MAPPINGS,
    frozenMappings: PDS_FROZEN_MAPPINGS,
    offsiteBoard: PDS_OFFSITE_BOARD,
    samjungCodeMap: SAMJUNG_CODE_MAP
};

const PDS_OVERRIDE_STORAGE_KEY = "vatpda_mapping_user_override_v2";
let pdsPermanentBaseMappings = JSON.parse(JSON.stringify(PDS_EMBEDDED_PERMANENT_MAPPINGS));
let pdsTemplateData = JSON.parse(JSON.stringify(pdsPermanentBaseMappings));
let pdsIsExternalJsonLoaded = false;
let pdsLastParsedWorkbook = null;
let pdsInsertAfterIdx = null;
let pdsInitialized = false;

async function initPdsExcelPage() {
    if (!pdsInitialized) {
        pdsInitialized = true;
        try {
            const res = await fetch("./inventory_mapping.json?v=" + Date.now(), { cache: "no-store" });
            if (res.ok) {
                const data = await res.json();
                const list = Array.isArray(data) ? data : (Array.isArray(data.chilledMappings) ? data.chilledMappings : (Array.isArray(data.mappings) ? data.mappings : null));
                if (list && list.length > 0) {
                    pdsPermanentBaseMappings = JSON.parse(JSON.stringify(list));
                    pdsIsExternalJsonLoaded = true;
                }
            }
        } catch (e) {}

        try {
            const savedOverride = localStorage.getItem(PDS_OVERRIDE_STORAGE_KEY);
            if (savedOverride) {
                const parsed = JSON.parse(savedOverride);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    pdsTemplateData = parsed;
                } else {
                    pdsTemplateData = JSON.parse(JSON.stringify(pdsPermanentBaseMappings));
                }
            } else {
                pdsTemplateData = JSON.parse(JSON.stringify(pdsPermanentBaseMappings));
            }
        } catch (e) {
            pdsTemplateData = JSON.parse(JSON.stringify(pdsPermanentBaseMappings));
        }

        const dropzone = document.getElementById("pdsDropzone");
        const fileInput = document.getElementById("pdsFileInput");
        if (dropzone && fileInput) {
            dropzone.addEventListener("click", () => fileInput.click());
            dropzone.addEventListener("dragover", (e) => { e.preventDefault(); dropzone.classList.add("dragover"); });
            dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
            dropzone.addEventListener("drop", (e) => {
                e.preventDefault();
                dropzone.classList.remove("dragover");
                if (e.dataTransfer.files.length) pdsHandleFile(e.dataTransfer.files[0]);
            });
            fileInput.addEventListener("change", (e) => {
                if (e.target.files.length) pdsHandleFile(e.target.files[0]);
            });
        }
    }

    pdsUpdateJsonStatusBadge();
    pdsRenderMappingTable();
    if (pdsLastParsedWorkbook) {
        pdsProcessWorkbook(pdsLastParsedWorkbook);
    } else {
        pdsRenderEmptySummary();
    }
    renderTodayOrderVolumeTable();
}

function pdsIsRowDifferentFromBase(row) {
    return !pdsPermanentBaseMappings.some(b =>
        b.col === row.col &&
        b.item === row.item &&
        b.supplier === row.supplier &&
        b.codes === row.codes &&
        (b.suffix || "") === (row.suffix || "") &&
        b.type === row.type
    );
}

function pdsHasAnyCustomModification() {
    if (pdsTemplateData.length !== pdsPermanentBaseMappings.length) return true;
    return pdsTemplateData.some((row, i) => {
        const b = pdsPermanentBaseMappings[i];
        return !b || b.col !== row.col || b.item !== row.item || b.supplier !== row.supplier ||
               b.codes !== row.codes || (b.suffix || "") !== (row.suffix || "") || b.type !== row.type;
    });
}

function pdsUpdateJsonStatusBadge() {
    const badge = document.getElementById("pdsJsonStatusBadge");
    if (!badge) return;
    const modified = pdsHasAnyCustomModification();
    if (modified) {
        badge.className = "badge b-weight";
        badge.textContent = "✏️ JSON 기준 + 추가/수정됨";
    } else {
        badge.className = "badge b-order";
        badge.textContent = pdsIsExternalJsonLoaded
            ? "🔒 inventory_mapping.json 고정 적용됨"
            : "🔒 고정 JSON 기준 적용됨";
    }
}

function pdsSaveUserOverride() {
    if (pdsHasAnyCustomModification()) {
        try { localStorage.setItem(PDS_OVERRIDE_STORAGE_KEY, JSON.stringify(pdsTemplateData)); } catch (e) {}
    } else {
        try { localStorage.removeItem(PDS_OVERRIDE_STORAGE_KEY); } catch (e) {}
    }
    pdsUpdateJsonStatusBadge();
}

function pdsExportMappingJSON() {
    const payload = {
        version: "1.0",
        updatedAt: new Date().toISOString().slice(0, 10),
        description: "미트포앤 재고현황 고정 상품코드 매핑표",
        mappings: pdsTemplateData.map(r => ({
            col: Number(r.col) || 1,
            item: r.item || "",
            supplier: r.supplier || "",
            codes: r.codes || "",
            erpName: r.erpName || "",
            suffix: r.suffix || "",
            type: r.type || "standard"
        }))
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "inventory_mapping.json";
    a.click();

    pdsPermanentBaseMappings = JSON.parse(JSON.stringify(payload.mappings));
    try { localStorage.removeItem(PDS_OVERRIDE_STORAGE_KEY); } catch (e) {}
    pdsUpdateJsonStatusBadge();
    pdsRenderMappingTable();
    pdsShowToast("inventory_mapping.json 파일이 저장되었습니다!");
}

function pdsImportMappingJSON(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const parsed = JSON.parse(e.target.result);
            const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.mappings) ? parsed.mappings : null);
            if (!list || list.length === 0) {
                pdsShowToast("올바른 매핑 JSON 파일이 아닙니다.");
                return;
            }
            pdsPermanentBaseMappings = JSON.parse(JSON.stringify(list));
            pdsTemplateData = JSON.parse(JSON.stringify(list));
            pdsIsExternalJsonLoaded = true;
            try { localStorage.removeItem(PDS_OVERRIDE_STORAGE_KEY); } catch (e) {}
            pdsUpdateJsonStatusBadge();
            pdsRenderMappingTable();
            pdsReparseCurrent();
            pdsShowToast(`'${file.name}' 매핑(${list.length}개)을 불러왔습니다!`);
        } catch (err) {
            pdsShowToast("JSON 파일을 읽는 중 오류가 발생했습니다.");
        }
    };
    reader.readAsText(file, "utf-8");
    event.target.value = "";
}

function pdsResetToPermanentJSON() {
    if (!confirm("임시 수정·추가한 내용을 초기화하고 고정된 JSON 기준으로 되돌릴까요?")) return;
    pdsTemplateData = JSON.parse(JSON.stringify(pdsPermanentBaseMappings));
    pdsInsertAfterIdx = null;
    try { localStorage.removeItem(PDS_OVERRIDE_STORAGE_KEY); } catch (e) {}
    pdsUpdateJsonStatusBadge();
    pdsRenderMappingTable();
    pdsReparseCurrent();
    pdsShowToast("고정 JSON 기준으로 복원되었습니다.");
}

function pdsResetMapping() {
    pdsResetToPermanentJSON();
}

function pdsOpenInsertAt(idx) {
    pdsInsertAfterIdx = idx;
    pdsRenderMappingTable();
    setTimeout(() => {
        const el = document.getElementById("pds_new_supplier_input");
        if (el) el.focus();
    }, 20);
}

function pdsCloseInsert() {
    pdsInsertAfterIdx = null;
    pdsRenderMappingTable();
}

function pdsConfirmInsert() {
    const item = document.getElementById("pds_new_item_input").value.trim();
    const supplier = document.getElementById("pds_new_supplier_input").value.trim();
    const codes = document.getElementById("pds_new_codes_input").value.trim();
    const erpName = document.getElementById("pds_new_erp_input").value.trim();
    const suffix = document.getElementById("pds_new_suffix_input").value.trim();
    const col = Number(document.getElementById("pds_new_col_input").value) || 1;
    const type = document.getElementById("pds_new_type_input").value || "standard";

    if (!item) {
        pdsShowToast("품목명을 입력해주세요.");
        document.getElementById("pds_new_item_input").focus();
        return;
    }

    pdsTemplateData.splice(pdsInsertAfterIdx + 1, 0, { col, item, supplier, codes, erpName, suffix, type });
    pdsInsertAfterIdx = null;
    pdsSaveUserOverride();
    pdsRenderMappingTable();
    pdsReparseCurrent();
    pdsShowToast(`'${item} ${supplier}' 항목이 추가되었습니다!`);
}

function pdsMoveRow(idx, dir) {
    const target = idx + dir;
    if (target < 0 || target >= pdsTemplateData.length) return;
    const temp = pdsTemplateData[idx];
    pdsTemplateData[idx] = pdsTemplateData[target];
    pdsTemplateData[target] = temp;
    pdsSaveUserOverride();
    pdsRenderMappingTable();
    pdsReparseCurrent();
}

function pdsDeleteRow(idx) {
    const row = pdsTemplateData[idx];
    if (!confirm(`'${row.item} ${row.supplier}' 항목을 삭제할까요?`)) return;
    pdsTemplateData.splice(idx, 1);
    if (pdsInsertAfterIdx === idx) pdsInsertAfterIdx = null;
    pdsSaveUserOverride();
    pdsRenderMappingTable();
    pdsReparseCurrent();
    pdsShowToast("삭제되었습니다.");
}

function pdsCreateInsertEditorRow(afterIdx) {
    const refRow = afterIdx >= 0 && pdsTemplateData[afterIdx]
        ? pdsTemplateData[afterIdx]
        : (pdsTemplateData[0] || { item: "", col: 1, type: "standard" });

    const tr = document.createElement("tr");
    tr.className = "pds-insert-row";
    tr.innerHTML = `
      <td colspan="7">
        <div class="pds-insert-label">➕ 신규 항목 끼워 넣기 (${afterIdx < 0 ? "맨 위" : `'${escapeHtml(refRow.item)} ${escapeHtml(refRow.supplier)}' 바로 아래`})</div>
        <div style="display:grid; grid-template-columns: 1fr 0.9fr 0.95fr 1.2fr 0.75fr 0.65fr 0.85fr auto; gap:4px; align-items:center;">
          <input id="pds_new_item_input" class="pds-tbl-input bold" value="${escapeHtml(refRow.item)}" placeholder="품목 (예: 삼겹)" />
          <input id="pds_new_supplier_input" class="pds-tbl-input" placeholder="메이커 (예: (선진))" />
          <input id="pds_new_codes_input" class="pds-tbl-input" placeholder="상품코드" />
          <input id="pds_new_erp_input" class="pds-tbl-input" placeholder="ERP 상품명 메모" />
          <input id="pds_new_suffix_input" class="pds-tbl-input" placeholder="고정표기" />
          <select id="pds_new_col_input" class="pds-tbl-select">
            <option value="1" ${refRow.col === 1 ? "selected" : ""}>1열</option>
            <option value="2" ${refRow.col === 2 ? "selected" : ""}>2열</option>
            <option value="3" ${refRow.col === 3 ? "selected" : ""}>3열</option>
          </select>
          <select id="pds_new_type_input" class="pds-tbl-select">
            <option value="standard" ${refRow.type === "standard" ? "selected" : ""}>일반형</option>
            <option value="import_block" ${refRow.type === "import_block" ? "selected" : ""}>수입2줄</option>
            <option value="import_inline" ${refRow.type === "import_inline" ? "selected" : ""}>수입1줄</option>
          </select>
          <div style="display:flex; gap:3px;">
            <button type="button" class="btn sm" onclick="pdsConfirmInsert()">추가</button>
            <button type="button" class="btn gray sm" onclick="pdsCloseInsert()">취소</button>
          </div>
        </div>
      </td>
    `;
    tr.querySelectorAll("input").forEach(inp => {
        inp.addEventListener("keydown", (e) => {
            if (e.key === "Enter") pdsConfirmInsert();
            if (e.key === "Escape") pdsCloseInsert();
        });
    });
    return tr;
}

function pdsRenderMappingTable() {
    const tbody = document.getElementById("pdsMappingBody");
    if (!tbody) return;
    tbody.innerHTML = "";

    if (pdsInsertAfterIdx === -1) tbody.appendChild(pdsCreateInsertEditorRow(-1));

    pdsTemplateData.forEach((row, idx) => {
        const isCustom = pdsIsRowDifferentFromBase(row);
        const tr = document.createElement("tr");
        if (isCustom) tr.style.background = "#fffbeb";
        tr.innerHTML = `
          <td><input class="pds-tbl-input bold" value="${escapeHtml(row.item)}" data-idx="${idx}" data-field="item" /></td>
          <td><input class="pds-tbl-input" value="${escapeHtml(row.supplier)}" data-idx="${idx}" data-field="supplier" placeholder="(거래처)" /></td>
          <td><input class="pds-tbl-input" value="${escapeHtml(row.codes)}" data-idx="${idx}" data-field="codes" placeholder="코드" /></td>
          <td>
            <div style="display:flex; align-items:center; gap:4px;">
              <input class="pds-tbl-input" value="${escapeHtml(row.erpName || "")}" data-idx="${idx}" data-field="erpName" placeholder="ERP상품명" />
              ${isCustom ? '<span style="background:#fef3c7;color:#b45309;border:1px solid #fde68a;font-size:10px;padding:1px 4px;border-radius:3px;font-weight:bold;white-space:nowrap;">추가/수정</span>' : ''}
            </div>
          </td>
          <td><input class="pds-tbl-input" value="${escapeHtml(row.suffix)}" data-idx="${idx}" data-field="suffix" placeholder="~12/18" /></td>
          <td>
            <select class="pds-tbl-select" data-idx="${idx}" data-field="col">
              <option value="1" ${row.col === 1 ? "selected" : ""}>1열</option>
              <option value="2" ${row.col === 2 ? "selected" : ""}>2열</option>
              <option value="3" ${row.col === 3 ? "selected" : ""}>3열</option>
            </select>
          </td>
          <td>
            <div class="pds-row-actions">
              <button type="button" class="pds-icon-btn add" title="바로 아래에 추가" onclick="pdsOpenInsertAt(${idx})">+</button>
              <button type="button" class="pds-icon-btn" title="위로" onclick="pdsMoveRow(${idx}, -1)">▲</button>
              <button type="button" class="pds-icon-btn" title="아래로" onclick="pdsMoveRow(${idx}, 1)">▼</button>
              <button type="button" class="pds-icon-btn del" title="삭제" onclick="pdsDeleteRow(${idx})">×</button>
            </div>
          </td>
        `;
        tbody.appendChild(tr);

        if (pdsInsertAfterIdx === idx) tbody.appendChild(pdsCreateInsertEditorRow(idx));
    });

    tbody.querySelectorAll("input[data-idx], select[data-idx]").forEach(el => {
        el.addEventListener("change", (e) => {
            const idx = Number(e.target.dataset.idx);
            const field = e.target.dataset.field;
            pdsTemplateData[idx][field] = field === "col" ? Number(e.target.value) : e.target.value.trim();
            pdsSaveUserOverride();
            pdsRenderMappingTable();
            pdsReparseCurrent();
            pdsShowToast("수정 사항이 반영되었습니다.");
        });
    });
}

function pdsHandleFile(file) {
    if (typeof XLSX === "undefined") {
        alert("⚠️ 엑셀 라이브러리(SheetJS)가 로드되지 않았습니다. 인터넷 연결을 확인해주세요.");
        return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
        const data = new Uint8Array(e.target.result);
        const wb = XLSX.read(data, { type: "array" });
        pdsLastParsedWorkbook = wb;
        pdsProcessWorkbook(wb);
        const badge = document.getElementById("pdsStatusBadge");
        if (badge) badge.textContent = `적용 완료: ${file.name}`;
        recordLastUpdatedTime(`엑셀 재고파악(${file.name})`);
    };
    reader.readAsArrayBuffer(file);
}

function pdsReparseCurrent() {
    if (!pdsLastParsedWorkbook) {
        pdsRenderEmptySummary();
        return;
    }
    pdsProcessWorkbook(pdsLastParsedWorkbook);
}

function pdsExtractDay(row) {
    const trace = String(row.trace || "").trim();
    const mTrace = trace.match(/^L1\d{4}(\d{2})/);
    if (mTrace) return String(parseInt(mTrace[1], 10));

    const mfg = String(row.mfgDate || "").trim();
    const mMfg = mfg.match(/^\d{4}\.\d{2}\.(\d{2})/);
    if (mMfg) return String(parseInt(mMfg[1], 10));

    const buy = String(row.buyDate || "").trim();
    const mBuy = buy.match(/^\d{4}\.\d{2}\.(\d{2})/);
    if (mBuy) return String(parseInt(mBuy[1], 10));

    return "";
}

// pds_summary (1).html 핵심 판별 알고리즘 (국내산 2번째 소수점 발생 + 중량 하락 낱개 감지)
function pdsAnalyzeRowStock(row) {
    const bBox = Number(row.buyBox) || 0;
    const bKg = Number(row.buyKg) || 0;
    const cBox = Number(row.curBox) || 0;
    const cKg = Number(row.curKg) || 0;

    if (cBox <= 0 && cKg <= 0) return { fullBoxes: 0, hasLoose: false };
    if (cBox === 0 && cKg > 0) return { fullBoxes: 0, hasLoose: true };

    const buyC2 = Math.round(bKg * 100) % 10;
    const curC2 = Math.round(cKg * 100) % 10;
    const isDomestic = (row.origin === "국내산");

    const becameTwoDecimal = isDomestic && (bBox > 0) && (buyC2 === 0) && (curC2 !== 0);

    let weightDropLoose = false;
    if (bBox > 0 && bKg > 0) {
        const unitBuyKg = bKg / bBox;
        const unitCurKg = cKg / cBox;
        const expectedKg = cBox * unitBuyKg;
        if (cBox === 1 && unitCurKg < unitBuyKg * 0.90) {
            weightDropLoose = true;
        } else if (cBox > 1 && (expectedKg - cKg > unitBuyKg * 0.30) && (unitCurKg < unitBuyKg * 0.90)) {
            weightDropLoose = true;
        }
    }

    if (becameTwoDecimal || weightDropLoose) {
        return { fullBoxes: Math.max(0, cBox - 1), hasLoose: true };
    }
    return { fullBoxes: cBox, hasLoose: false };
}

function pdsMeasureUnits(str) {
    let u = 0;
    for (const ch of str) {
        if (/[가-힣]/.test(ch)) u += 1.0;
        else if (ch === " ") u += 0.30;
        else u += 0.55;
    }
    return u;
}

function pdsMakeMinimalIndent(targetUnits, useFullWidth) {
    if (!useFullWidth) return " ".repeat(Math.max(1, Math.round(targetUnits / 0.45)));
    const full = Math.floor(targetUnits);
    const rem = targetUnits - full;
    const half = Math.max(0, Math.round(rem / 0.30));
    return "\u3000".repeat(full) + " ".repeat(half);
}

function pdsProcessWorkbook(wb) {
    let reportDateTitle = "재고현황";
    const codeMap = {};
    const allCodesInFile = new Set();

    if (wb) {
        const sheetName = wb.SheetNames[0];
        const sheet = wb.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });

        for (let i = 0; i < Math.min(10, rows.length); i++) {
            const cellA = String(rows[i][0] || "");
            const mDate = cellA.match(/(\d{1,2})월\s*(\d{1,2})일/);
            if (mDate) {
                reportDateTitle = `${parseInt(mDate[1], 10)}월 ${parseInt(mDate[2], 10)}일 재고현황`;
                break;
            }
        }

        for (let i = 5; i < rows.length; i++) {
            const r = rows[i];
            if (String(r[0] || "").trim() !== "본점") continue;
            const code = String(r[1] || "").trim();
            if (!code) continue;
            allCodesInFile.add(code);

            const entry = {
                code,
                origin: String(r[5] || "").trim(),
                buyDate: String(r[7] || "").trim(),
                buyBox: Number(r[8]) || 0,
                buyKg: Number(r[9]) || 0,
                curBox: Number(r[10]) || 0,
                curKg: Number(r[11]) || 0,
                trace: String(r[14] || "").trim(),
                mfgDate: String(r[16] || "").trim()
            };
            if (!codeMap[code]) codeMap[code] = [];
            codeMap[code].push(entry);
        }
    }

    const hideZeroSup = document.getElementById("pdsHideZeroSupplierChk")?.checked ?? true;
    const useFullWidth = document.getElementById("pdsKakaoAlignChk")?.checked ?? true;
    const BASE_COL_UNITS = 4.6;
    const supplierIndent = pdsMakeMinimalIndent(BASE_COL_UNITS, useFullWidth);

    const usedCodes = new Set();
    const lines = [reportDateTitle, ""];
    const summaryRows = [];

    const groupedItems = [];
    pdsTemplateData.forEach(t => {
        const last = groupedItems[groupedItems.length - 1];
        if (last && last.item === t.item && t.type === "standard" && last.type === "standard") {
            last.entries.push(t);
        } else {
            groupedItems.push({ item: t.item, col: t.col, type: t.type, entries: [t] });
        }
    });

    groupedItems.forEach(group => {
        if (group.type === "standard") {
            const itemU = pdsMeasureUnits(group.item);
            const padUnits = Math.max(0.30, BASE_COL_UNITS - itemU);
            const actualSupColUnits = itemU + padUnits;

            const evaluated = group.entries.map(entry => {
                const codes = entry.codes.split(",").map(s => s.trim()).filter(Boolean);
                codes.forEach(c => usedCodes.add(c));
                const rawRows = codes.flatMap(c => codeMap[c] || []);
                const dayItems = pdsGetDaySummaryList(rawRows, entry.suffix);
                return {
                    entry,
                    rawRows,
                    dayItems,
                    hasStock: dayItems.length > 0
                };
            });

            const anyStockInGroup = evaluated.some(e => e.hasStock);
            const visibleEntries = (hideZeroSup && anyStockInGroup)
                ? evaluated.filter(e => e.hasStock)
                : (hideZeroSup && !anyStockInGroup ? [evaluated[0]] : evaluated);

            let firstLineOfItem = true;
            visibleEntries.forEach(ev => {
                const { entry, dayItems } = ev;
                const formattedParts = dayItems.map(d => d.text);

                const prefix = firstLineOfItem
                    ? (group.item + pdsMakeMinimalIndent(padUnits, useFullWidth))
                    : supplierIndent;
                firstLineOfItem = false;

                const showSup = anyStockInGroup || evaluated.length > 1;
                const supStr = (showSup && entry.supplier) ? `${entry.supplier} ` : "";
                const subDateIndent = pdsMakeMinimalIndent(actualSupColUnits + pdsMeasureUnits(supStr), useFullWidth);

                if (formattedParts.length === 0) {
                    lines.push(`${prefix}${supStr}0박${entry.suffix ? " " + entry.suffix : ""}`);
                } else {
                    lines.push(`${prefix}${supStr}${formattedParts[0]}`);
                    for (let k = 1; k < formattedParts.length; k++) {
                        lines.push(`${subDateIndent}${formattedParts[k]}`);
                    }
                }
            });
            lines.push("");

            evaluated.forEach((ev, eIdx) => {
                summaryRows.push({
                    col: ev.entry.col,
                    item: group.item,
                    rowSpan: eIdx === 0 ? evaluated.length : 0,
                    supplier: ev.entry.supplier,
                    dayItems: ev.dayItems,
                    rawBox: ev.rawRows.reduce((s, r) => s + r.curBox, 0),
                    rawKg: ev.rawRows.reduce((s, r) => s + r.curKg, 0),
                    suffix: ev.entry.suffix
                });
            });
        } else if (group.type === "import_block") {
            const entry = group.entries[0];
            const codes = entry.codes.split(",").map(s => s.trim()).filter(Boolean);
            codes.forEach(c => usedCodes.add(c));
            const rawRows = codes.flatMap(c => codeMap[c] || []);
            const summary = pdsSummarizeImportStock(rawRows);
            const indent = useFullWidth ? "\u3000" : "  ";
            lines.push(entry.item);
            lines.push(`${indent}${entry.supplier} ${summary.text}${entry.suffix ? " " + entry.suffix : ""}`);
            lines.push("");

            summaryRows.push({
                col: entry.col,
                item: entry.item,
                rowSpan: 1,
                supplier: entry.supplier,
                dayItems: summary.hasStock ? [{ text: `${summary.text}${entry.suffix ? " " + entry.suffix : ""}`, hasLoose: summary.anyLoose }] : [],
                rawBox: rawRows.reduce((s, r) => s + r.curBox, 0),
                rawKg: rawRows.reduce((s, r) => s + r.curKg, 0),
                suffix: entry.suffix
            });
        } else {
            const entry = group.entries[0];
            const codes = entry.codes.split(",").map(s => s.trim()).filter(Boolean);
            codes.forEach(c => usedCodes.add(c));
            const rawRows = codes.flatMap(c => codeMap[c] || []);
            const summary = pdsSummarizeImportStock(rawRows);
            lines.push(`${entry.item} ${summary.text}${entry.suffix ? " " + entry.suffix : ""}`);
            lines.push("");

            summaryRows.push({
                col: entry.col,
                item: entry.item,
                rowSpan: 1,
                supplier: entry.supplier,
                dayItems: summary.hasStock ? [{ text: `${summary.text}${entry.suffix ? " " + entry.suffix : ""}`, hasLoose: summary.anyLoose }] : [],
                rawBox: rawRows.reduce((s, r) => s + r.curBox, 0),
                rawKg: rawRows.reduce((s, r) => s + r.curKg, 0),
                suffix: entry.suffix
            });
        }
    });

    const outEl = document.getElementById("pdsOutput");
    if (outEl) outEl.value = lines.join("\n").trim();
    pdsRenderOnePageTable(summaryRows, `${reportDateTitle} 전체 요약표`);

    const unmapped = [...allCodesInFile].filter(c => !usedCodes.has(c));
    const infoBox = document.getElementById("pdsUnmappedInfo");
    if (infoBox) {
        if (unmapped.length > 0) {
            const chips = unmapped.slice(0, 24).map(c => `<span class="pds-unmapped-chip" onclick="pdsCopyCode('${escapeHtml(c)}')">${escapeHtml(c)}</span>`).join("");
            const extra = unmapped.length > 24 ? ` 외 ${unmapped.length - 24}개` : "";
            infoBox.style.display = "block";
            infoBox.innerHTML = `<b>미매핑 상품코드 (${unmapped.length}개 · 클릭 시 복사):</b><br/>${chips}${extra}`;
        } else {
            infoBox.style.display = "none";
        }
    }
}

function pdsCopyCode(code) {
    navigator.clipboard.writeText(code).then(() => pdsShowToast(`상품코드 '${code}' 복사됨!`));
}

function pdsGetDaySummaryList(rawRows, suffix) {
    if (!rawRows || rawRows.length === 0) return [];
    const byDay = new Map();
    rawRows.forEach(r => {
        const day = pdsExtractDay(r) || "미상";
        const { fullBoxes, hasLoose } = pdsAnalyzeRowStock(r);
        if (!byDay.has(day)) byDay.set(day, { day, fullBoxes: 0, hasLoose: false });
        const acc = byDay.get(day);
        acc.fullBoxes += fullBoxes;
        if (hasLoose) acc.hasLoose = true;
    });

    const results = [];
    byDay.forEach(item => {
        const looseStr = item.hasLoose ? " 낱" : "";
        const dayStr = item.day !== "미상" ? ` ${item.day}` : "";
        const sufStr = suffix ? ` ${suffix}` : "";
        results.push({ text: `${item.fullBoxes}박${looseStr}${dayStr}${sufStr}`, hasLoose: item.hasLoose });
    });
    return results;
}

function pdsSummarizeImportStock(rawRows) {
    if (!rawRows || rawRows.length === 0) return { text: "0박", hasStock: false, anyLoose: false };
    let totalFull = 0, anyLoose = false, totalKg = 0;
    rawRows.forEach(r => {
        const { fullBoxes, hasLoose } = pdsAnalyzeRowStock(r);
        totalFull += fullBoxes;
        totalKg += r.curKg;
        if (hasLoose) anyLoose = true;
    });
    return {
        text: `${totalFull}박${anyLoose ? " 낱" : ""}`,
        hasStock: totalFull > 0 || anyLoose || totalKg > 0,
        anyLoose
    };
}

function pdsRenderOnePageTable(summaryRows, titleText) {
    const titleEl = document.getElementById("pdsSheetTitle");
    const grid = document.getElementById("pdsOnepageGrid");
    if (!grid) return;
    if (titleEl) titleEl.textContent = titleText;
    grid.innerHTML = "";

    let activeCount = 0, totalBox = 0, totalKg = 0;
    summaryRows.forEach(r => {
        if (r.dayItems.length > 0 || r.rawBox > 0 || r.rawKg > 0) activeCount++;
        totalBox += r.rawBox;
        totalKg += r.rawKg;
    });

    const elAct = document.getElementById("pdsStatActiveCount");
    const elTot = document.getElementById("pdsStatTotalCount");
    const elBox = document.getElementById("pdsStatTotalBox");
    const elKg = document.getElementById("pdsStatTotalKg");
    if (elAct) elAct.textContent = activeCount;
    if (elTot) elTot.textContent = summaryRows.length;
    if (elBox) elBox.textContent = totalBox.toLocaleString();
    if (elKg) elKg.textContent = totalKg.toFixed(1);

    [1, 2, 3].forEach(colNum => {
        const colRows = summaryRows.filter(r => r.col === colNum);
        const table = document.createElement("table");
        table.className = "pds-summary-tbl";
        table.innerHTML = `
          <thead>
            <tr>
              <th style="width:23%">품목</th>
              <th style="width:17%">거래처</th>
              <th style="width:40%">재고 현황 (박스 / 일자)</th>
              <th style="width:20%">실중량</th>
            </tr>
          </thead>
          <tbody></tbody>
        `;
        const tbody = table.querySelector("tbody");

        colRows.forEach((r, idx) => {
            const tr = document.createElement("tr");
            const hasStock = r.dayItems.length > 0 || r.rawBox > 0 || r.rawKg > 0;
            if (!hasStock) tr.className = "row-zero";

            let span = 0;
            const isPrevSame = idx > 0 && colRows[idx - 1].item === r.item && r.rowSpan !== 1;
            if (!isPrevSame) {
                span = 1;
                if (r.rowSpan !== 1) {
                    while (idx + span < colRows.length && colRows[idx + span].item === r.item && colRows[idx + span].rowSpan !== 1) {
                        span++;
                    }
                }
            }

            const itemTd = span > 0 ? `<td class="col-item" rowspan="${span}">${escapeHtml(r.item)}</td>` : "";
            const stockHtml = r.dayItems.length > 0
                ? r.dayItems.map(d => `<span class="pds-stock-chip ${d.hasLoose ? "loose" : ""}">${escapeHtml(d.text)}</span>`).join("")
                : `<span class="pds-stock-zero">0박${r.suffix ? " " + escapeHtml(r.suffix) : ""}</span>`;
            const kgHtml = hasStock ? `${r.rawBox}박 / ${r.rawKg.toFixed(1)}kg` : "-";

            tr.innerHTML = `
              ${itemTd}
              <td class="col-sup">${escapeHtml(r.supplier || "-")}</td>
              <td class="col-stock">${stockHtml}</td>
              <td class="col-kg">${kgHtml}</td>
            `;
            tbody.appendChild(tr);
        });

        grid.appendChild(table);
    });
}

function pdsRenderEmptySummary() {
    const rows = pdsTemplateData.map(t => ({
        col: t.col,
        item: t.item,
        rowSpan: t.type === "standard" ? 2 : 1,
        supplier: t.supplier,
        dayItems: [],
        rawBox: 0,
        rawKg: 0,
        suffix: t.suffix
    }));
    pdsRenderOnePageTable(rows, "전체 재고 현황 요약표 (한장 보기)");
}

/* =========================================================================
   금일 전체 발주량 표 (2. 엑셀 재고파악 하단 렌더링 + 카톡복사 + CSV 저장)
   ========================================================================= */
function renderTodayOrderVolumeTable() {
    const tbody = document.getElementById("todayOrderVolumeBody");
    const badgeEl = document.getElementById("todayOrderVolumeSummaryBadge");
    if (!tbody) return;

    const targetDateStr = document.getElementById("orderTargetDate")?.value || "";
    const summaryMap = typeof computeOrderAggregation === "function" ? computeOrderAggregation() : {};
    const keys = Object.keys(summaryMap);

    let grandBoxes = 0;
    let grandPacks = 0;
    let activeItems = 0;
    const rowsData = [];

    keys.forEach(itemName => {
        const g = summaryMap[itemName];
        const dBox = g["대산"]?.orderBox || 0;
        const pBox = g["포크"]?.orderBox || 0;
        const oBox = g["기타"]?.orderBox || 0;
        const totBox = dBox + pBox + oBox;

        const dPack = g["대산"]?.orderPack || 0;
        const pPack = g["포크"]?.orderPack || 0;
        const oPack = g["기타"]?.orderPack || 0;
        const totPack = dPack + pPack + oPack;

        const allClients = [
            ...(g["대산"]?.clients || []),
            ...(g["포크"]?.clients || []),
            ...(g["기타"]?.clients || [])
        ];

        if (totBox > 0 || totPack > 0) {
            activeItems++;
            grandBoxes += totBox;
            grandPacks += totPack;
            rowsData.push({
                itemName,
                dBox,
                pBox,
                oBox,
                totBox,
                totPack,
                clientsText: allClients.join(", ")
            });
        }
    });

    if (badgeEl) {
        const dLabel = targetDateStr ? toShortDate(targetDateStr) : "금일";
        badgeEl.innerText = `${dLabel} 기준 · ${activeItems}개 품목 · 총 ${grandBoxes}박스${grandPacks > 0 ? ` + 낱개 ${grandPacks}건` : ""}`;
    }

    tbody.innerHTML = "";
    if (rowsData.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:14px; color:#64748b;">금일 집계된 발주 품목이 없습니다.</td></tr>`;
        return;
    }

    rowsData.forEach(r => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><b style="color:var(--primary);">${escapeHtml(r.itemName)}</b></td>
            <td style="text-align:right;">${r.dBox > 0 ? `<b>${r.dBox}박</b>` : `<span class="num-zero">-</span>`}</td>
            <td style="text-align:right;">${r.pBox > 0 ? `<b>${r.pBox}박</b>` : `<span class="num-zero">-</span>`}</td>
            <td style="text-align:right;">${r.oBox > 0 ? `<b>${r.oBox}박</b>` : `<span class="num-zero">-</span>`}</td>
            <td style="text-align:right; background:#eff6ff;"><b style="color:#1d4ed8;">${r.totBox}박</b></td>
            <td style="text-align:right;">${r.totPack > 0 ? `<b style="color:#d97706;">${r.totPack}건(팩)</b>` : `<span class="num-zero">-</span>`}</td>
            <td style="font-size:11px; color:#374151;">${escapeHtml(r.clientsText)}</td>
        `;
        tbody.appendChild(tr);
    });

    const trTot = document.createElement("tr");
    trTot.style.background = "#f1f5f9";
    trTot.style.fontWeight = "bold";
    trTot.innerHTML = `
        <td style="color:#0f172a;">합 계</td>
        <td style="text-align:right;">${rowsData.reduce((s, x) => s + x.dBox, 0)}박</td>
        <td style="text-align:right;">${rowsData.reduce((s, x) => s + x.pBox, 0)}박</td>
        <td style="text-align:right;">${rowsData.reduce((s, x) => s + x.oBox, 0)}박</td>
        <td style="text-align:right; color:#1d4ed8; font-size:13px;">총 ${grandBoxes}박</td>
        <td style="text-align:right; color:#d97706;">${grandPacks > 0 ? `${grandPacks}건(팩)` : "-"}</td>
        <td style="font-size:11px; color:#475569;">발주 품목 총 ${activeItems}종</td>
    `;
    tbody.appendChild(trTot);
}

function downloadTodayOrderVolumeCsv() {
    const summaryMap = typeof computeOrderAggregation === "function" ? computeOrderAggregation() : {};
    let csv = "\uFEFF품목명,대산(박스),포크(박스),기타(박스),총발주(박스),낱개/소분(건),발주거래처내역\n";
    Object.keys(summaryMap).forEach(itemName => {
        const g = summaryMap[itemName];
        const dBox = g["대산"]?.orderBox || 0;
        const pBox = g["포크"]?.orderBox || 0;
        const oBox = g["기타"]?.orderBox || 0;
        const totBox = dBox + pBox + oBox;
        const totPack = (g["대산"]?.orderPack || 0) + (g["포크"]?.orderPack || 0) + (g["기타"]?.orderPack || 0);
        if (totBox === 0 && totPack === 0) return;
        const clients = [
            ...(g["대산"]?.clients || []),
            ...(g["포크"]?.clients || []),
            ...(g["기타"]?.clients || [])
        ].join(" / ");
        csv += `"${itemName}",${dBox},${pBox},${oBox},${totBox},${totPack},"${clients.replace(/"/g, '""')}"\n`;
    });
    downloadBlob(csv, "미트포앤_금일전체발주량표.csv");
}

function pdsToggleFullscreen() {
    const sec = document.getElementById("pdsOnePageSection");
    const btn = document.getElementById("pdsFullscreenBtn");
    if (!sec) return;
    const isFull = sec.classList.toggle("fullscreen-mode");
    if (btn) btn.textContent = isFull ? "✖ 전체화면 닫기 (ESC)" : "🖥️ 한장 전체화면 보기";
}

async function pdsSaveSummaryAsImage() {
    const sec = document.getElementById("pdsOnePageSection");
    if (!sec) return;
    if (typeof window.html2canvas !== "function") {
        alert("이미지 변환 라이브러리(html2canvas)가 아직 로드되지 않았습니다. 새로고침 후 다시 시도해주세요.");
        return;
    }

    const btn = document.getElementById("pdsSaveImageBtn");
    const origText = btn ? btn.textContent : "";
    if (btn) {
        btn.disabled = true;
        btn.textContent = "⏳ 저장중...";
    }

    try {
        const canvas = await window.html2canvas(sec, {
            backgroundColor: "#ffffff",
            scale: 2,
            useCORS: true,
            windowWidth: 1280,
            onclone: (clonedDoc) => {
                const clonedSec = clonedDoc.getElementById("pdsOnePageSection");
                if (!clonedSec) return;
                clonedSec.style.width = "1240px";
                clonedSec.style.maxWidth = "1240px";
                clonedSec.style.padding = "16px";
                clonedSec.style.background = "#ffffff";
                const clonedGrid = clonedDoc.getElementById("pdsOnepageGrid");
                if (clonedGrid) {
                    clonedGrid.style.display = "grid";
                    clonedGrid.style.gridTemplateColumns = "repeat(3, 1fr)";
                    clonedGrid.style.gap = "10px";
                    clonedGrid.style.alignItems = "start";
                }
                // 사진에는 버튼(전체화면/사진저장/인쇄)과 유통기한 빈 입력칸 테두리 정리
                clonedSec.querySelectorAll("button").forEach(b => { b.style.display = "none"; });
            }
        });

        const titleText = (document.getElementById("pdsSheetTitle")?.textContent || "").trim();
        const mDate = titleText.match(/(\d{1,2})월\s*(\d{1,2})일/);
        const mmdd = mDate
            ? `${String(mDate[1]).padStart(2, "0")}${String(mDate[2]).padStart(2, "0")}`
            : new Date().toISOString().slice(5, 10).replace("-", "");
        const filename = `미트포앤_재고현황_요약표_${mmdd}.png`;

        const dataUrl = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        pdsShowToast(`📸 '${filename}' 사진 1장으로 저장되었습니다!`);
    } catch (err) {
        alert("이미지 저장 중 오류가 발생했습니다: " + (err?.message || err));
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.textContent = origText;
        }
    }
}
window.pdsSaveSummaryAsImage = pdsSaveSummaryAsImage;

function pdsCopyOutput() {
    const textarea = document.getElementById("pdsOutput");
    if (!textarea || !textarea.value.trim()) {
        pdsShowToast("복사할 내용이 없습니다.");
        return;
    }
    textarea.select();
    navigator.clipboard.writeText(textarea.value).then(() => {
        pdsShowToast("카톡 공유용 재고현황이 복사되었습니다!");
    });
}

function pdsApplyToErpStock() {
    const textarea = document.getElementById("pdsOutput");
    if (!textarea || !textarea.value.trim()) {
        alert("먼저 엑셀 재고 파일을 업로드하여 재고현황 텍스트를 생성해주세요.");
        return;
    }
    const mainStockBox = document.getElementById("stockTextarea");
    if (mainStockBox) {
        mainStockBox.value = textarea.value;
        parseAndApplyStock(false);
        renderStockOrganizationPage();
        renderDiffTable();
        pdsShowToast("✅ 사내 전산재고에 즉시 반영되었습니다!");
    }
}

function pdsShowToast(msg) {
    const t = document.getElementById("pdsToast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 2200);
}

/* 전역 바인딩 (6_excel_stock_page.js) */
window.initPdsExcelPage = initPdsExcelPage;
window.pdsOpenInsertAt = pdsOpenInsertAt;
window.pdsCloseInsert = pdsCloseInsert;
window.pdsConfirmInsert = pdsConfirmInsert;
window.pdsMoveRow = pdsMoveRow;
window.pdsDeleteRow = pdsDeleteRow;
window.pdsResetMapping = pdsResetMapping;
window.pdsResetToPermanentJSON = pdsResetToPermanentJSON;
window.pdsExportMappingJSON = pdsExportMappingJSON;
window.pdsImportMappingJSON = pdsImportMappingJSON;
window.pdsReparseCurrent = pdsReparseCurrent;
window.pdsCopyCode = pdsCopyCode;
window.pdsToggleFullscreen = pdsToggleFullscreen;
window.pdsCopyOutput = pdsCopyOutput;
window.pdsApplyToErpStock = pdsApplyToErpStock;
window.renderTodayOrderVolumeTable = renderTodayOrderVolumeTable;
window.downloadTodayOrderVolumeCsv = downloadTodayOrderVolumeCsv;

/* =========================================================================
   16. 월~금 요일별 발주 통계 (발주건수 · 발주거래처 수 · 나간박스/낱개)
       & 주소 미등록 거래처 추가 및 수정 CSV 다운로드
   ========================================================================= */
function computeWeekdayOrderStats() {
    const dayOrder = [
        { wd: 1, key: "MON", label: "월요일", short: "월" },
        { wd: 2, key: "TUE", label: "화요일", short: "화" },
        { wd: 3, key: "WED", label: "수요일", short: "수" },
        { wd: 4, key: "THU", label: "목요일", short: "목" },
        { wd: 5, key: "FRI", label: "금요일", short: "금" }
    ];

    const statsMap = {};
    dayOrder.forEach(d => {
        statsMap[d.wd] = {
            ...d,
            orderCount: 0,
            clients: new Set(),
            boxes: 0,
            packs: 0
        };
    });

    const sourceList = (typeof allChatItems !== "undefined" && Array.isArray(allChatItems))
        ? allChatItems.filter(it => {
            if (!it || it.type !== "발주") return false;
            if (it._isDeletedFromOrder) return false;
            if (typeof deletedOrderKeySet !== "undefined" && typeof getOrderStableKey === "function") {
                if (deletedOrderKeySet.has(getOrderStableKey(it))) return false;
            }
            return true;
        })
        : [];

    const seenOrderKeys = new Set();

    sourceList.forEach(ord => {
        const uniqKey = ord.itemKey || `${ord.targetDeliveryDate || ord.dateFull}|${ord.officialName || ord.clientName}|${ord.idx ?? ""}`;
        if (seenOrderKeys.has(uniqKey)) return;
        seenOrderKeys.add(uniqKey);

        const dateStr = ord.targetDeliveryDate || ord.dateFull || "";
        const dt = new Date(dateStr + "T00:00:00");
        if (isNaN(dt.getTime())) return;
        const wd = dt.getDay();
        if (!statsMap[wd]) return; // 월~금(1~5)만 집계

        const st = statsMap[wd];
        st.orderCount += 1;
        const cLabel = (ord.officialName || ord.clientName || "").trim();
        if (cLabel && cLabel !== "미확인") {
            st.clients.add(cLabel);
        }

        const txt = String(ord.displayContent || ord.content || "");
        if (/취소|삭제|빼달|패스/.test(txt) && !/반품/.test(txt)) return;

        const lines = txt.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        let parsedAny = false;
        lines.forEach(line => {
            if (typeof parseOrderLineQuantities === "function") {
                const res = parseOrderLineQuantities(line);
                if (res && res.length > 0) {
                    parsedAny = true;
                    res.forEach(r => {
                        st.boxes += Number(r.boxes) || 0;
                        st.packs += Number(r.packs) || 0;
                    });
                }
            }
        });

        if (!parsedAny && typeof countOrderBoxesLooseAndItems === "function") {
            const fallback = countOrderBoxesLooseAndItems(txt);
            st.boxes += Number(fallback.boxes) || 0;
            st.packs += Number(fallback.loose) || 0;
        }
    });

    return dayOrder.map(d => {
        const s = statsMap[d.wd];
        return {
            wd: s.wd,
            label: s.label,
            short: s.short,
            orderCount: s.orderCount,
            clientCount: s.clients.size,
            clientNames: [...s.clients],
            boxes: Number(s.boxes.toFixed(1)),
            packs: Number(s.packs.toFixed(1))
        };
    });
}

function renderWeekdayOrderStatsTable() {
    const tbody = document.getElementById("weekdayOrderStatsBody");
    const badge = document.getElementById("weekdayStatsSummaryBadge");
    if (!tbody) return;

    const rows = computeWeekdayOrderStats();
    const totOrders = rows.reduce((a, r) => a + r.orderCount, 0);
    const totBoxes = rows.reduce((a, r) => a + r.boxes, 0);
    const totPacks = rows.reduce((a, r) => a + r.packs, 0);
    const uniqueAllClients = new Set();
    rows.forEach(r => r.clientNames.forEach(n => uniqueAllClients.add(n)));

    if (badge) {
        badge.innerText = `월~금 발주 ${totOrders}건 · 거래처 ${uniqueAllClients.size}곳 · 총 ${totBoxes}박스` + (totPacks > 0 ? ` · 낱개 ${totPacks}` : "");
    }

    tbody.innerHTML = "";
    rows.forEach(r => {
        const tr = document.createElement("tr");
        const looseTxt = r.packs > 0 ? ` + 낱개 ${r.packs}` : "";
        tr.innerHTML = `
            <td><b>${escapeHtml(r.label)}</b></td>
            <td style="text-align:right;"><b>${r.orderCount}건</b></td>
            <td style="text-align:right;"><b style="color:var(--primary);">${r.clientCount}곳</b></td>
            <td style="text-align:right;"><b style="color:var(--accent);">${r.boxes}박</b>${escapeHtml(looseTxt)}</td>
            <td style="font-size:11px; color:#4b5563;">${escapeHtml(r.clientNames.join(", ") || "-")}</td>
        `;
        tbody.appendChild(tr);
    });
}

function downloadWeekdayOrderStatsCsv() {
    const rows = computeWeekdayOrderStats();
    let csv = "\uFEFF요일,발주건수,발주거래처수,나간수량(박스),낱개/소분,발주거래처목록\n";
    rows.forEach(r => {
        csv += `"${r.label}",${r.orderCount},${r.clientCount},${r.boxes},${r.packs},"${r.clientNames.join(", ").replace(/"/g, '""')}"\n`;
    });
    downloadBlob(csv, "미트포앤_월화수목금_발주통계.csv");
}

function getMissingAddressClients() {
    const list = [];
    const seen = new Set();

    if (typeof clientDB !== "undefined" && Array.isArray(clientDB)) {
        clientDB.forEach(c => {
            if (!c || !c.name) return;
            const addr = String(c.addr || "").trim();
            if (!addr || addr === "-") {
                const key = c.name.trim();
                if (!seen.has(key)) {
                    seen.add(key);
                    list.push({
                        name: key,
                        ceo: c.ceo || "",
                        phone: c.phone || "",
                        addr: "",
                        alias: Array.isArray(c.alias) && c.alias.length > 0 ? c.alias : [key],
                        note: c.note || "",
                        source: "거래처DB"
                    });
                }
            }
        });
    }

    if (typeof allChatItems !== "undefined" && Array.isArray(allChatItems)) {
        allChatItems.forEach(it => {
            if (!it || it.type !== "발주") return;
            const nm = String(it.officialName || it.clientName || "").trim();
            if (!nm || nm === "미확인" || seen.has(nm)) return;
            const hasAddr = it.clientObj && String(it.clientObj.addr || "").trim();
            if (!hasAddr) {
                seen.add(nm);
                list.push({
                    name: nm,
                    ceo: it.clientObj?.ceo || "",
                    phone: it.clientObj?.phone || "",
                    addr: "",
                    alias: [nm],
                    note: it.clientObj?.note || "",
                    source: "발주목록"
                });
            }
        });
    }

    return list;
}

function renderMissingAddressClientsTable() {
    const tbody = document.getElementById("missingAddrClientsBody");
    const badge = document.getElementById("missingAddrCountBadge");
    if (!tbody) return;

    const missingList = getMissingAddressClients();
    if (badge) badge.innerText = `${missingList.length}곳`;

    tbody.innerHTML = "";
    if (missingList.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:12px; color:#047857; font-weight:bold;">✅ 주소가 없는 거래처가 없습니다.</td></tr>`;
        return;
    }

    missingList.forEach((c, idx) => {
        const inputId = `missing_addr_inp_${idx}`;
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><b>${escapeHtml(c.name)}</b></td>
            <td><span class="badge b-other">${escapeHtml(c.source)}</span></td>
            <td><input type="text" id="${inputId}" placeholder="도로명/지번 주소 입력" style="width:100%; min-width:170px;" onkeydown="if(event.key==='Enter') saveMissingClientAddress(${idx}, '${escapeHtml(c.name)}')"></td>
            <td style="text-align:center; white-space:nowrap;"><button type="button" class="btn green sm" onclick="saveMissingClientAddress(${idx}, '${escapeHtml(c.name)}')">저장</button></td>
        `;
        tbody.appendChild(tr);
    });
}

function saveMissingClientAddress(rowIdx, clientName) {
    const inp = document.getElementById(`missing_addr_inp_${rowIdx}`);
    const addrVal = String(inp?.value || "").trim();
    if (!addrVal) {
        alert("주소를 입력해주세요.");
        return;
    }
    if (typeof upsertClientRecord === "function") {
        upsertClientRecord({
            name: clientName,
            ceo: "",
            phone: "",
            addr: addrVal,
            alias: [clientName],
            note: ""
        });
    }
    if (typeof cleanedCsvRowsForExport !== "undefined" && Array.isArray(cleanedCsvRowsForExport)) {
        const existingIdx = cleanedCsvRowsForExport.findIndex(r => r && r[0] === clientName);
        if (existingIdx >= 0) {
            cleanedCsvRowsForExport[existingIdx][3] = addrVal;
        } else {
            cleanedCsvRowsForExport.push([clientName, "", "", addrVal, clientName, ""]);
        }
    }
    if (typeof saveStateToBrowser === "function") {
        saveStateToBrowser(`거래처 주소 추가(${clientName})`);
    }
    renderMissingAddressClientsTable();
    if (typeof renderDispatchPage === "function") {
        renderDispatchPage();
    }
    alert(`✅ '${clientName}' 주소가 저장되었습니다. 상단 [📥 6열 CSV 저장]으로 CSV 파일도 내려받을 수 있습니다.`);
}

function addNewClientWithAddress() {
    const name = String(document.getElementById("newClientNameInput")?.value || "").trim();
    const addr = String(document.getElementById("newClientAddrInput")?.value || "").trim();
    const phone = String(document.getElementById("newClientPhoneInput")?.value || "").trim();
    const aliasRaw = String(document.getElementById("newClientAliasInput")?.value || "").trim();

    if (!name) {
        alert("거래처명을 입력해주세요.");
        return;
    }
    const aliases = [name].concat(aliasRaw ? aliasRaw.split(/[|,]/).map(s => s.trim()).filter(Boolean) : []);
    const uniqueAliases = [...new Set(aliases)];

    if (typeof upsertClientRecord === "function") {
        upsertClientRecord({
            name,
            ceo: "",
            phone,
            addr,
            alias: uniqueAliases,
            note: ""
        });
    }
    if (typeof cleanedCsvRowsForExport !== "undefined" && Array.isArray(cleanedCsvRowsForExport)) {
        const idx = cleanedCsvRowsForExport.findIndex(r => r && r[0] === name);
        const row = [name, "", phone, addr, uniqueAliases.join("|"), ""];
        if (idx >= 0) cleanedCsvRowsForExport[idx] = row;
        else cleanedCsvRowsForExport.push(row);
    }
    if (typeof saveStateToBrowser === "function") {
        saveStateToBrowser(`신규 거래처 추가(${name})`);
    }
    document.getElementById("newClientNameInput").value = "";
    document.getElementById("newClientAddrInput").value = "";
    document.getElementById("newClientPhoneInput").value = "";
    document.getElementById("newClientAliasInput").value = "";

    renderMissingAddressClientsTable();
    if (typeof renderDispatchPage === "function") {
        renderDispatchPage();
    }
    alert(`✅ '${name}' 거래처가 추가되었습니다.`);
}

function downloadUpdatedClientsCsvNow() {
    let rows = (typeof cleanedCsvRowsForExport !== "undefined" && Array.isArray(cleanedCsvRowsForExport) && cleanedCsvRowsForExport.length > 0)
        ? cleanedCsvRowsForExport
        : [];
    if (rows.length === 0 && typeof clientDB !== "undefined" && Array.isArray(clientDB)) {
        rows = clientDB.map(c => [
            c.name || "",
            c.ceo || "",
            c.phone || "",
            c.addr || "",
            Array.isArray(c.alias) ? c.alias.join("|") : (c.name || ""),
            c.note || ""
        ]);
    }
    let csv = "\uFEFF거래처,대표자,전화번호,주소,별명,비고\n";
    rows.forEach(r => {
        csv += r.map(v => `"${String(v || "").replace(/"/g, '""')}"`).join(",") + "\n";
    });
    downloadBlob(csv, "clients.csv");
}

const _origInitPdsExcelPage = initPdsExcelPage;
initPdsExcelPage = async function() {
    await _origInitPdsExcelPage();
    renderWeekdayOrderStatsTable();
    renderMissingAddressClientsTable();
};

const _origRenderTodayOrderVolumeTable = renderTodayOrderVolumeTable;
renderTodayOrderVolumeTable = function() {
    _origRenderTodayOrderVolumeTable();
    renderWeekdayOrderStatsTable();
    renderMissingAddressClientsTable();
};

window.computeWeekdayOrderStats = computeWeekdayOrderStats;
window.renderWeekdayOrderStatsTable = renderWeekdayOrderStatsTable;
window.downloadWeekdayOrderStatsCsv = downloadWeekdayOrderStatsCsv;
window.renderMissingAddressClientsTable = renderMissingAddressClientsTable;
window.saveMissingClientAddress = saveMissingClientAddress;
window.addNewClientWithAddress = addNewClientWithAddress;
window.downloadUpdatedClientsCsvNow = downloadUpdatedClientsCsvNow;
