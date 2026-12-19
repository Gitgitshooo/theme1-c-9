const reservationDate = document.getElementById("reservation-date");
const reservationTime = document.getElementById("reservation-time");
const reservationMessage = document.getElementById("reservation-message");
const storageKey = new URLSearchParams(location.search).get("key");

function displayReservation() {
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
            typeof reservation.time !== "string" ||
            !reservation.time.trim()
        ) {
            reservationMessage.textContent = "予約情報が正しくありません。";
            return;
        }

        reservationDate.textContent = reservation.date;
        reservationTime.textContent = reservation.time;
        reservationMessage.textContent = "予約が確定しました。";
    } catch {
        reservationMessage.textContent = "予約情報を読み込めませんでした。";
    }
}

displayReservation();