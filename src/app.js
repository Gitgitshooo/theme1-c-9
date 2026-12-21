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
    populateTimeOptions(document.getElementById(id), Array.from({ length: 8 }, (_, index) => index + 10));
}

for (const id of ["start-minute", "end-minute"]) {
    populateTimeOptions(document.getElementById(id), Array.from({ length: 12 }, (_, index) => index * 5));
}

// 学籍番号がないまま予約画面を開いたら、ログイン画面に戻す
if (reservationForm && !studentID) {
    location.replace("student_login.html");
}

reservationForm?.addEventListener("submit", (event) => {
    event.preventDefault();

    // 入力欄と選択欄の name 属性を使って値を取得する
    const formData = new FormData(reservationForm);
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

    if (reservation.startTime === reservation.endTime) {
        alert("希望開始時刻と希望終了時刻は異なる時刻を選択してください。");
        return;
    }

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
    } catch {
        alert("予約内容を保存できませんでした。");
        return;
    }

    if (reservationResult && reservationCheckLink) {
        reservationCheckLink.href = `student_reserve_check.html?key=${encodeURIComponent(storageKey)}`;
        reservationResult.hidden = false;
    }
});