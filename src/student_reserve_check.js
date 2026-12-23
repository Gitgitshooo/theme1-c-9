const reservationDate = document.getElementById("reservation-date");
const reservationStartTime = document.getElementById("reservation-start-time");
const reservationEndTime = document.getElementById("reservation-end-time");
const studentID = document.getElementById("student-id");
const studentName = document.getElementById("student-name");
const studentFaculty = document.getElementById("student-faculty");
const studentDepartment = document.getElementById("student-department");
const reservationPurpose = document.getElementById("reservation-purpose");
const reservationBooth = document.getElementById("reservation-booth");
const reservationMessage = document.getElementById("reservation-message");
const reservationTimeline = document.getElementById("reservation-timeline");
const studentIDForLookup = sessionStorage.getItem("studentID");
const storageKeyFromUrl = new URLSearchParams(location.search).get("key");

function displayReservation() {
    let storageKey = storageKeyFromUrl;

    if (!storageKey && studentIDForLookup) {
        try {
            storageKey = localStorage.getItem(
                `career-app:reservation:last:${encodeURIComponent(studentIDForLookup)}`
            );
        } catch {
            reservationMessage.textContent = "予約情報を読み込めませんでした。";
            return;
        }
    }

    if (!storageKey) {
        reservationMessage.textContent = "確認できる予約情報がありません。";
        return;
    }

    try {
        const savedReservation = localStorage.getItem(storageKey);
        if (!savedReservation) {
            reservationMessage.textContent = "予約情報が見つかりません。";
            return;
        }

        const reservation = JSON.parse(savedReservation);
        if (
            !reservation ||
            typeof reservation.date !== "string" ||
            !reservation.date.trim() ||
            typeof reservation.startTime !== "string" ||
            !reservation.startTime.trim() ||
            typeof reservation.endTime !== "string" ||
            !reservation.endTime.trim()
        ) {
            reservationMessage.textContent = "予約情報が正しくありません。";
            return;
        }

        reservationDate.textContent = reservation.date;
        reservationBooth.textContent = reservation.booth ? `ブース${reservation.booth}` : "未指定";
        reservationStartTime.textContent = reservation.startTime;
        reservationEndTime.textContent = reservation.endTime;
        studentID.textContent = reservation.studentID || "";
        studentName.textContent = reservation.studentName || "";
        studentFaculty.textContent = reservation.faculty || "";
        studentDepartment.textContent = reservation.department || "";
        reservationPurpose.textContent = reservation.purpose || "";
        reservationMessage.textContent = "予約が確定しました。";

        if (
            Number.isInteger(reservation.booth) &&
            reservation.booth >= 1 &&
            reservation.booth <= reservationStore.BOOTH_COUNT
        ) {
            document.body.dataset.timelineDate = reservation.date;
            document.body.dataset.timelineBooth = String(reservation.booth);
            document.body.dataset.timelineKey = storageKey;
            reservationTimeline.hidden = false;
        }
    } catch {
        reservationMessage.textContent = "予約情報を読み込めませんでした。";
    }
}

displayReservation();