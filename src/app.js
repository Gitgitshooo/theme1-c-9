const reservationForm = document.getElementById("reservation-form");
// <body data-role="admin"> の画面は、管理者が学生の代わりに予約する
const isAdminPage = document.body.dataset.role === "admin";
const studentID = sessionStorage.getItem("studentID");
const loginID = isAdminPage ? sessionStorage.getItem("adminId") : studentID;
const reservationResult = document.getElementById("reservation-result");
const reservationCheckLink = document.getElementById("reservation-check-link");

function populateTimeOptions(select, values) {
    values.forEach((value) => {
        const option = document.createElement("option");
        option.value = String(value);
        option.textContent = String(value).padStart(2, "0");
        select.append(option);
    });
}

for (const id of ["start-hour", "end-hour"]) {
    populateTimeOptions(document.getElementById(id), Array.from({ length: 9 }, (_, index) => index + 9));
}

for (const id of ["start-minute", "end-minute"]) {
    populateTimeOptions(document.getElementById(id), Array.from({ length: 12 }, (_, index) => index * 5));
}

function getTimeValidationMessage() {
    const startHour = document.getElementById("start-hour").value;
    const startMinute = document.getElementById("start-minute").value;
    const endHour = document.getElementById("end-hour").value;
    const endMinute = document.getElementById("end-minute").value;

    if (
        (startHour === "17" && startMinute !== "" && startMinute !== "0") ||
        (endHour === "17" && endMinute !== "" && endMinute !== "0")
    ) {
        return "17時は00分のみ選択できます。";
    }

    if (!startHour || !startMinute || !endHour || !endMinute) {
        return "";
    }

    const startTime = Number(startHour) * 60 + Number(startMinute);
    const endTime = Number(endHour) * 60 + Number(endMinute);

    if (endTime < startTime) {
        return "希望終了時刻は希望開始時刻より後の時刻を選択してください。";
    }

    if (endTime === startTime) {
        return "希望開始時刻と希望終了時刻は異なる時刻を選択してください。";
    }

    return "";
}

function showTimeValidationAlert() {
    const message = getTimeValidationMessage();
    if (message) {
        alert(message);
    }
}

for (const id of ["start-hour", "start-minute", "end-hour", "end-minute"]) {
    document.getElementById(id).addEventListener("change", showTimeValidationAlert);
}

// 予約状況の表から開いた場合は、URL の日付・ブース・開始時刻を初期値にする
function selectIfExists(id, value) {
    const select = document.getElementById(id);
    if (select && Array.from(select.options).some((option) => option.value === value)) {
        select.value = value;
    }
}

const params = new URLSearchParams(location.search);
selectIfExists("date", params.get("date"));
selectIfExists("booth", params.get("booth"));

const startParam = /^(\d{2}):(\d{2})$/.exec(params.get("start") ?? "");
if (startParam) {
    selectIfExists("start-hour", String(Number(startParam[1])));
    selectIfExists("start-minute", String(Number(startParam[2])));
}

// ログインしないまま予約画面を開いたら、ログイン画面に戻す
if (reservationForm && !loginID) {
    location.replace(isAdminPage ? "admin_login.html" : "student_login.html");
} else if (reservationForm && !(params.has("date") && params.has("booth") && params.has("start"))) {
    // 予約画面は、予約状況の表から開く
    location.replace(isAdminPage ? "admin_reserve_status.html" : "student_reserve_status.html");
}

reservationForm?.addEventListener("submit", (event) => {
    event.preventDefault();

    // 入力欄と選択欄の name 属性を使って値を取得する
    const formData = new FormData(reservationForm);
    const timeError = getTimeValidationMessage();
    if (timeError) {
        alert(timeError);
        return;
    }

    const reservation = {
        studentID: isAdminPage ? formData.get("studentID").trim() : studentID,
        studentName: formData.get("name").trim(),
        faculty: formData.get("faculty").trim(),
        department: formData.get("department").trim(),
        purpose: formData.get("purpose").trim(),
        date: formData.get("date"),
        booth: Number(formData.get("booth")),
        startTime: `${formData.get("startHour").padStart(2, "0")}:${formData.get("startMinute").padStart(2, "0")}`,
        endTime: `${formData.get("endHour").padStart(2, "0")}:${formData.get("endMinute").padStart(2, "0")}`,
    };

    // 空白だけの入力も未入力として扱う
    if (!reservation.booth || Object.values(reservation).some((value) => value === "")) {
        alert("すべての項目を入力・選択してください。");
        return;
    }

    let storageKey;
    try {
        if (reservationStore.hasOverlap(reservation)) {
            alert("選択したブースは、その時間帯にすでに予約があります。");
            return;
        }
        if (reservationStore.isClosed(reservation)) {
            alert("選択したブースは、その時間帯は利用停止です。");
            return;
        }
        storageKey = reservationStore.saveReservation(reservation);
    } catch {
        alert("予約内容を保存できませんでした。");
        return;
    }

    if (reservationCheckLink) {
        reservationCheckLink.href = `student_reserve_check.html?key=${encodeURIComponent(storageKey)}`;
    }
    if (reservationResult) {
        reservationResult.hidden = false;
    }
    reservationForm.dispatchEvent(new Event("reservation-saved"));
});
