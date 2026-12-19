const reservationForm = document.getElementById("reservation-form");
const studentNumber = sessionStorage.getItem("studentNumber");

// 学籍番号がないまま予約画面を開いたら、ログイン画面に戻す
if (reservationForm && !studentNumber) {
    location.replace("student_login.html");
}

reservationForm?.addEventListener("submit", (event) => {
    event.preventDefault();

    // 入力欄と選択欄の name 属性を使って値を取得する
    const formData = new FormData(reservationForm);
    const reservation = {
        studentNumber,
        studentName: formData.get("name").trim(),
        faculty: formData.get("faculty").trim(),
        department: formData.get("department").trim(),
        purpose: formData.get("purpose").trim(),
        date: formData.get("date"),
        time: formData.get("time"),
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
    } catch {
        alert("予約内容を保存できませんでした。");
        return;
    }

    location.href = `student_reserve_check.html?key=${encodeURIComponent(storageKey)}`;
});