// 学生と管理者で共通: ブースごとの予約時間をタイムラインにする
const isAdmin = document.body.dataset.role === "admin";
const isReservationCheck = document.body.dataset.role === "student-check";

const loginID = sessionStorage.getItem(isAdmin ? "adminId" : "studentID");
const dateSelect = document.getElementById("status-date");
const boothSelect = document.getElementById("status-booth");
const timeline = document.getElementById("status-timeline");
const statusMessage = document.getElementById("status-message");
const { BOOTH_COUNT, DATES, OPEN_MINUTES, CLOSE_MINUTES, toMinutes, toTime } = reservationStore;
const TIMELINE_MINUTES = CLOSE_MINUTES - OPEN_MINUTES;

if (!loginID && !isReservationCheck) {
    location.replace(isAdmin ? "admin_login.html" : "student_login.html");
}

const timelineDate = document.body.dataset.timelineDate;
const highlightedReservationKey = document.body.dataset.timelineKey;
for (const date of isReservationCheck ? [timelineDate].filter(Boolean) : DATES) {
    dateSelect.add(new Option(date, date));
}
if (isReservationCheck) {
    dateSelect.disabled = true;
}
for (let booth = 1; booth <= BOOTH_COUNT; booth++) {
    boothSelect.add(new Option(`ブース${booth}`, String(booth)));
}
if (isReservationCheck && document.body.dataset.timelineBooth) {
    boothSelect.value = document.body.dataset.timelineBooth;
}
const today = new Date();
const todayLabel = `${today.getMonth() + 1}月${today.getDate()}日`;
if (!isReservationCheck && DATES.includes(todayLabel)) {
    dateSelect.value = todayLabel;
}

function getDisplayedBooths() {
    if (window.matchMedia("(max-width: 768px)").matches) {
        return [Number(boothSelect.value)];
    }
    return Array.from({ length: BOOTH_COUNT }, (_, index) => index + 1);
}

function getRegisterUrl(booth, start) {
    const params = new URLSearchParams({ date: dateSelect.value, booth, start: toTime(start) });
    return `${isAdmin ? "admin" : "student"}_reserve_register.html?${params}`;
}

function setTimePosition(element, start, end) {
    element.style.top = `${((start - OPEN_MINUTES) / TIMELINE_MINUTES) * 100}%`;
    element.style.height = `${((end - start) / TIMELINE_MINUTES) * 100}%`;
}

function setSlotLabel(element, label, start, end) {
    const height = ((end - start) / TIMELINE_MINUTES) * 480;
    const range = `${toTime(start)}〜${toTime(end)}`;
    if (height >= 34) {
        element.textContent = `${label}\n${range}`;
    } else if (height >= 18) {
        element.textContent = range;
    }
}

function createHourAxis() {
    const axis = document.createElement("div");
    axis.className = "timeline-axis";
    axis.setAttribute("aria-label", "時刻");

    for (let hour = OPEN_MINUTES; hour <= CLOSE_MINUTES; hour += 60) {
        const label = document.createElement("span");
        label.className = "timeline-hour";
        if (hour === OPEN_MINUTES) {
            label.classList.add("is-first");
        } else if (hour === CLOSE_MINUTES) {
            label.classList.add("is-last");
        }
        label.textContent = toTime(hour);
        label.style.top = `${((hour - OPEN_MINUTES) / TIMELINE_MINUTES) * 100}%`;
        axis.append(label);
    }
    return axis;
}

function createTimelineHeader(booths) {
    const header = document.createElement("div");
    header.className = "timeline-header";
    header.style.gridTemplateColumns = booths.length === 1
        ? "48px minmax(0, 1fr)"
        : `48px repeat(${booths.length}, minmax(0, 1fr))`;

    const timeLabel = document.createElement("span");
    timeLabel.className = "timeline-corner";
    timeLabel.textContent = "時間";
    header.append(timeLabel);

    for (const booth of booths) {
        const label = document.createElement("span");
        label.className = "timeline-booth-heading";
        label.textContent = `ブース${booth}`;
        header.append(label);
    }
    return header;
}

function createOpenSlot(booth, start, end) {
    const slot = document.createElement("a");
    slot.className = "timeline-slot timeline-open-slot";
    slot.href = getRegisterUrl(booth, start);
    slot.setAttribute("aria-label", `ブース${booth} ${toTime(start)}〜${toTime(end)} 予約可能時間`);
    slot.title = `ブース${booth} ${toTime(start)}〜${toTime(end)} 予約可能`;
    setSlotLabel(slot, "予約可能", start, end);
    setTimePosition(slot, start, end);
    return slot;
}

function createReservationSlot(booth, item, start, end) {
    const isHighlighted = item.key === highlightedReservationKey;
    const isOwn = !isAdmin && item.studentID === loginID;
    const label = item.isClosure
        ? "利用停止"
        : isHighlighted
            ? "確認中の予約"
            : isOwn
                ? "自分の予約"
                : "予約済み";
    const slot = document.createElement(isAdmin ? "a" : "div");
    slot.className = "timeline-slot timeline-reservation-slot";
    if (item.isClosure) {
        slot.classList.add("is-closed");
    } else if (isHighlighted || isOwn) {
        slot.classList.add("is-highlighted");
    }
    if (isAdmin) {
        slot.href = getRegisterUrl(booth, start);
    } else {
        slot.setAttribute("role", "img");
    }
    slot.setAttribute("aria-label", `ブース${booth} ${toTime(start)}〜${toTime(end)} ${label}`);
    slot.title = `ブース${booth} ${toTime(start)}〜${toTime(end)} ${label}`;
    setSlotLabel(slot, label, start, end);
    setTimePosition(slot, start, end);
    return slot;
}

function getBoothRanges(items, booth) {
    const bookings = items
        .filter((item) => item.booth === booth)
        .map((item) => ({
            item,
            start: Math.max(toMinutes(item.startTime), OPEN_MINUTES),
            end: Math.min(toMinutes(item.endTime), CLOSE_MINUTES),
        }))
        .filter((range) => range.start < range.end)
        .sort((a, b) => a.start - b.start || a.end - b.end);

    const ranges = [];
    let cursor = OPEN_MINUTES;
    for (const booking of bookings) {
        if (booking.start > cursor) {
            ranges.push({ type: "open", start: cursor, end: booking.start });
        }
        ranges.push({ type: "booking", ...booking });
        cursor = Math.max(cursor, booking.end);
    }
    if (cursor < CLOSE_MINUTES) {
        ranges.push({ type: "open", start: cursor, end: CLOSE_MINUTES });
    }
    return ranges;
}

function renderTimeline() {
    statusMessage.textContent = "";

    let items;
    try {
        items = [
            ...reservationStore.getReservations(dateSelect.value),
            ...reservationStore.getClosures(dateSelect.value).map((closure) => ({ ...closure, isClosure: true })),
        ];
    } catch {
        timeline.replaceChildren();
        statusMessage.textContent = "予約情報を読み込めませんでした。";
        return;
    }

    const booths = getDisplayedBooths();
    timeline.classList.toggle("is-mobile", booths.length === 1);
    const header = createTimelineHeader(booths);
    const body = document.createElement("div");
    body.className = "timeline-body";
    body.style.gridTemplateColumns = booths.length === 1
        ? "48px minmax(0, 1fr)"
        : `48px repeat(${booths.length}, minmax(0, 1fr))`;
    body.append(createHourAxis());

    for (const booth of booths) {
        const lane = document.createElement("div");
        lane.className = "timeline-lane";
        if (booth === booths[0]) {
            lane.classList.add("is-first-lane");
        }
        lane.setAttribute("role", "group");
        lane.setAttribute("aria-label", `ブース${booth}`);

        for (const range of getBoothRanges(items, booth)) {
            lane.append(
                range.type === "open"
                    ? createOpenSlot(booth, range.start, range.end)
                    : createReservationSlot(booth, range.item, range.start, range.end)
            );
        }
        body.append(lane);
    }

    timeline.replaceChildren(header, body);
}

renderTimeline();
dateSelect.addEventListener("change", renderTimeline);
boothSelect.addEventListener("change", renderTimeline);
window.matchMedia("(max-width: 768px)").addEventListener("change", renderTimeline);
window.addEventListener("pageshow", renderTimeline);
window.addEventListener("storage", renderTimeline);
