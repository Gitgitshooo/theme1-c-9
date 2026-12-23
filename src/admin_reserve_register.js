// 管理者予約登録画面: 選択中の日付・ブースの状態を表示して、変更する
// 時刻の選択肢と予約の登録は app.js が行う
const boothStateSummary = document.getElementById("booth-state-summary");
const boothStateList = document.getElementById("booth-state-list");
const dateField = document.getElementById("date");
const boothField = document.getElementById("booth");

function getSelectedTime(prefix) {
    const hour = document.getElementById(`${prefix}-hour`).value;
    const minute = document.getElementById(`${prefix}-minute`).value;
    return hour && minute ? `${hour.padStart(2, "0")}:${minute.padStart(2, "0")}` : "";
}

function createStateItem(text, buttonText, key) {
    const item = document.createElement("li");
    const label = document.createElement("span");
    label.textContent = text;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = buttonText;
    button.addEventListener("click", () => {
        if (!confirm(`${text}\n「${buttonText}」を実行しますか?`)) {
            return;
        }
        try {
            reservationStore.remove(key);
        } catch {
            alert("変更を保存できませんでした。");
        }
        renderBoothState();
    });
    item.append(label, button);
    return item;
}

function renderBoothState() {
    const date = dateField.value;
    const booth = Number(boothField.value);
    boothStateList.replaceChildren();
    if (!date || !booth) {
        boothStateSummary.textContent = "日付とブースを選択してください。";
        return;
    }

    let reservations;
    let closures;
    try {
        reservations = reservationStore.getReservations(date).filter((item) => item.booth === booth);
        closures = reservationStore.getClosures(date).filter((item) => item.booth === booth);
    } catch {
        boothStateSummary.textContent = "予約情報を読み込めませんでした。";
        return;
    }

    const isEmpty = reservations.length === 0 && closures.length === 0;
    boothStateSummary.textContent = `${date} ブース${booth}: ${isEmpty ? "終日空き" : "以下のとおりです。"}`;
    boothStateList.append(
        ...reservations.map((item) =>
            createStateItem(
                `${item.startTime}〜${item.endTime} 予約あり(${item.studentID} ${item.studentName} / ${item.purpose})`,
                "予約を取り消す",
                item.key
            )
        ),
        ...closures.map((item) =>
            createStateItem(`${item.startTime}〜${item.endTime} 利用停止`, "利用停止を解除", item.key)
        )
    );
}

document.getElementById("close-booth").addEventListener("click", () => {
    const closure = {
        date: dateField.value,
        booth: Number(boothField.value),
        startTime: getSelectedTime("start"),
        endTime: getSelectedTime("end"),
    };
    if (Object.values(closure).some((value) => !value)) {
        alert("日付・ブース・開始時刻・終了時刻を選択してください。");
        return;
    }
    const timeError = getTimeValidationMessage();
    if (timeError) {
        alert(timeError);
        return;
    }

    try {
        if (reservationStore.hasOverlap(closure)) {
            alert("その時間帯には予約があります。先に予約を取り消してください。");
            return;
        }
        if (reservationStore.isClosed(closure)) {
            alert("その時間帯は、すでに利用停止になっています。");
            return;
        }
        reservationStore.saveClosure(closure);
    } catch {
        alert("変更を保存できませんでした。");
        return;
    }
    renderBoothState();
});

dateField.addEventListener("change", renderBoothState);
boothField.addEventListener("change", renderBoothState);
reservationForm.addEventListener("reservation-saved", renderBoothState);
window.addEventListener("storage", renderBoothState);
renderBoothState();
