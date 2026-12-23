// 学生と管理者で共通: ブース × 30分ごとの空き状況を表にする
// <body data-role="admin"> の画面は、管理者用として動く
const isAdmin = document.body.dataset.role === "admin";
const SLOT_MINUTES = 30;

const loginID = sessionStorage.getItem(isAdmin ? "adminId" : "studentID");
const dateSelect = document.getElementById("status-date");
const tableHead = document.getElementById("status-head");
const tableBody = document.getElementById("status-body");
const statusDetail = document.getElementById("status-detail");
const statusMessage = document.getElementById("status-message");
const { BOOTH_COUNT, DATES, OPEN_MINUTES, CLOSE_MINUTES, toMinutes, toTime } = reservationStore;

if (!loginID) {
    location.replace(isAdmin ? "admin_login.html" : "student_login.html");
}

for (const date of DATES) {
    dateSelect.add(new Option(date, date));
}
const today = new Date();
const todayLabel = `${today.getMonth() + 1}月${today.getDate()}日`;
if (DATES.includes(todayLabel)) {
    dateSelect.value = todayLabel;
}

function createHeaderCell(text, scope) {
    const cell = document.createElement("th");
    cell.scope = scope;
    cell.textContent = text;
    return cell;
}

function renderHead() {
    const row = document.createElement("tr");
    const timeHeader = createHeaderCell("時間", "col");
    timeHeader.className = "time-column";
    row.append(timeHeader);
    for (let booth = 1; booth <= BOOTH_COUNT; booth++) {
        const cell = createHeaderCell(String(booth), "col");
        cell.setAttribute("aria-label", `ブース${booth}`);
        row.append(cell);
    }
    tableHead.replaceChildren(row);
}

// 1マス内の予約済みの範囲(開始順)と、残りの空き範囲を求める
function getSlotRanges(items, slotStart) {
    const slotEnd = slotStart + SLOT_MINUTES;
    const booked = items
        .map((item) => ({
            start: Math.max(toMinutes(item.startTime), slotStart),
            end: Math.min(toMinutes(item.endTime), slotEnd),
            isOwn: !isAdmin && item.studentID === loginID,
            isClosure: item.isClosure === true,
        }))
        .filter((range) => range.start < range.end)
        .sort((a, b) => a.start - b.start);

    const free = [];
    let cursor = slotStart;
    for (const range of booked) {
        if (range.start > cursor) {
            free.push({ start: cursor, end: range.start });
        }
        cursor = Math.max(cursor, range.end);
    }
    if (cursor < slotEnd) {
        free.push({ start: cursor, end: slotEnd });
    }
    return { booked, free };
}

// 予約済みの時間の範囲だけを、上から下へ向かって塗る
function createGradient(booked, slotStart) {
    const percent = (minutes) => `${((minutes - slotStart) / SLOT_MINUTES) * 100}%`;
    const stops = booked.flatMap(({ start, end, isOwn, isClosure }) => {
        const color = isClosure ? "#cccccc" : isOwn ? "#c9b6f5" : "#f5b5cf";
        return [
            `transparent ${percent(start)}`,
            `${color} ${percent(start)}`,
            `${color} ${percent(end)}`,
            `transparent ${percent(end)}`,
        ];
    });
    return `linear-gradient(to bottom, ${stops.join(", ")})`;
}

function getRegisterUrl(booth, start) {
    const params = new URLSearchParams({ date: dateSelect.value, booth, start: toTime(start) });
    return `${isAdmin ? "admin" : "student"}_reserve_register.html?${params}`;
}

function showDetail(booth, free) {
    const title = document.createElement("p");
    title.textContent = `ブース${booth}の空き時間(選ぶと予約画面へ進みます)`;
    const links = free.map(({ start, end }) => {
        const link = document.createElement("a");
        link.href = getRegisterUrl(booth, start);
        link.textContent = `${toTime(start)}〜${toTime(end)} を予約する`;
        return link;
    });
    statusDetail.replaceChildren(title, ...links);
    statusDetail.scrollIntoView({ block: "nearest" });
}

function getState(booked, free) {
    if (booked.length === 0) {
        return "空き";
    }
    if (free.length > 0) {
        return "一部空き";
    }
    return booked.every((range) => range.isClosure) ? "利用停止" : "予約済み";
}

function createSlotButton(booth, slotStart, items) {
    const { booked, free } = getSlotRanges(items, slotStart);
    const hasOwn = booked.some((range) => range.isOwn);
    const state = getState(booked, free);

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = hasOwn ? "★" : { 空き: "○", 一部空き: "△", 予約済み: "×", 利用停止: "休" }[state];
    button.setAttribute(
        "aria-label",
        `ブース${booth} ${toTime(slotStart)} ${state}${hasOwn ? " 自分の予約あり" : ""}`
    );
    button.classList.toggle("is-full", state === "予約済み");
    button.classList.toggle("is-closed", state === "利用停止");

    if (booked.length > 0) {
        button.style.backgroundImage = createGradient(booked, slotStart);
    }

    // 管理者は、状態を編集できるようにどのマスからでも予約登録画面へ進む
    if (isAdmin || state === "空き") {
        button.addEventListener("click", () => {
            location.href = getRegisterUrl(booth, free[0]?.start ?? slotStart);
        });
    } else if (state === "一部空き") {
        button.addEventListener("click", () => showDetail(booth, free));
    } else {
        button.disabled = true;
    }
    return button;
}

function renderBody() {
    statusDetail.replaceChildren();
    statusMessage.textContent = "";

    let items;
    try {
        items = [
            ...reservationStore.getReservations(dateSelect.value),
            ...reservationStore.getClosures(dateSelect.value).map((closure) => ({ ...closure, isClosure: true })),
        ];
    } catch {
        // 読み込めないときに「空き」と表示しないよう、表は空にする
        tableBody.replaceChildren();
        statusMessage.textContent = "予約情報を読み込めませんでした。";
        return;
    }

    const rows = [];
    for (let slot = OPEN_MINUTES; slot < CLOSE_MINUTES; slot += SLOT_MINUTES) {
        const row = document.createElement("tr");
        row.append(createHeaderCell(toTime(slot), "row"));
        for (let booth = 1; booth <= BOOTH_COUNT; booth++) {
            const cell = document.createElement("td");
            const boothItems = items.filter((item) => item.booth === booth);
            cell.append(createSlotButton(booth, slot, boothItems));
            row.append(cell);
        }
        rows.push(row);
    }
    tableBody.replaceChildren(...rows);
}

renderHead();
dateSelect.addEventListener("change", renderBody);
// 「戻る」で表示し直した場合や、別のタブで予約した場合も最新にする
window.addEventListener("pageshow", renderBody);
window.addEventListener("storage", renderBody);
