const reservationForm = document.getElementById("reservation-form");
const studentID = sessionStorage.getItem("studentID");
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

// 学籍番号がないまま予約画面を開いたら、ログイン画面に戻す
if (reservationForm && !studentID) {
    location.replace("student_login.html");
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
        studentID,
        studentName: formData.get("name").trim(),
        faculty: formData.get("faculty").trim(),
        department: formData.get("department").trim(),
        purpose: formData.get("purpose").trim(),
        date: formData.get("date"),
        startTime: `${formData.get("startHour").padStart(2, "0")}:${formData.get("startMinute").padStart(2, "0")}`,
        endTime: `${formData.get("endHour").padStart(2, "0")}:${formData.get("endMinute").padStart(2, "0")}`,
    };

    // 空白だけの入力も未入力として扱う
    if (Object.values(reservation).some((value) => value === "")) {
        alert("すべての項目を入力・選択してください。");
        return;
    }

    // 予約ごとに異なるキーでブラウザに保存する
    let storageKey;
    try {
        storageKey = `career-app:reservation:${crypto.randomUUID()}`;
        localStorage.setItem(storageKey, JSON.stringify(reservation));
        localStorage.setItem(
            `career-app:reservation:last:${encodeURIComponent(studentID)}`,
            storageKey
        );
    } catch {
        alert("予約内容を保存できませんでした。");
        return;
    }

    if (reservationResult && reservationCheckLink) {
        reservationCheckLink.href = `student_reserve_check.html?key=${encodeURIComponent(storageKey)}`;
        reservationResult.hidden = false;
    }
});