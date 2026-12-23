// 予約データの読み書きをまとめたファイル。
// 保存先を変える場合(サーバーなど)は、このファイルを差し替える。
const reservationStore = (() => {
    const KEY_PREFIX = "career-app:reservation:";
    const LAST_KEY_PREFIX = `${KEY_PREFIX}last:`;
    const CLOSURE_PREFIX = "career-app:closure:";
    const BOOTH_COUNT = 8;
    const DATES = Array.from({ length: 8 }, (_, index) => `12月${index + 20}日`);
    const OPEN_MINUTES = 9 * 60;
    const CLOSE_MINUTES = 17 * 60;

    // "09:30" → 570
    function toMinutes(time) {
        const [hour, minute] = time.split(":").map(Number);
        return hour * 60 + minute;
    }

    // 570 → "09:30"
    function toTime(minutes) {
        const hour = String(Math.floor(minutes / 60)).padStart(2, "0");
        const minute = String(minutes % 60).padStart(2, "0");
        return `${hour}:${minute}`;
    }

    // ブース番号のない以前の予約は、表と重複チェックの対象にしない
    function isValid(reservation) {
        return (
            Number.isInteger(reservation?.booth) &&
            reservation.booth >= 1 &&
            reservation.booth <= BOOTH_COUNT &&
            typeof reservation.date === "string" &&
            /^\d{2}:\d{2}$/.test(reservation.startTime) &&
            /^\d{2}:\d{2}$/.test(reservation.endTime) &&
            toMinutes(reservation.startTime) < toMinutes(reservation.endTime)
        );
    }

    // 指定した日付のデータを、保存キー(key)を付けて返す
    function getItems(prefix, date) {
        const items = [];
        for (let index = 0; index < localStorage.length; index++) {
            const key = localStorage.key(index);
            if (!key.startsWith(prefix) || key.startsWith(LAST_KEY_PREFIX)) {
                continue;
            }
            try {
                const item = JSON.parse(localStorage.getItem(key));
                if (isValid(item) && item.date === date) {
                    items.push({ ...item, key });
                }
            } catch {
                // 壊れたデータは読み飛ばす
            }
        }
        return items.sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
    }

    const getReservations = (date) => getItems(KEY_PREFIX, date);
    // 利用停止(管理者が設定する)
    const getClosures = (date) => getItems(CLOSURE_PREFIX, date);

    // 同じブースで時間が重なるか(10:00終了と10:00開始は重ならない)
    function overlaps(items, target) {
        return items.some(
            (item) =>
                item.booth === target.booth &&
                toMinutes(target.startTime) < toMinutes(item.endTime) &&
                toMinutes(item.startTime) < toMinutes(target.endTime)
        );
    }

    const hasOverlap = (target) => overlaps(getReservations(target.date), target);
    const isClosed = (target) => overlaps(getClosures(target.date), target);

    function saveClosure({ date, booth, startTime, endTime }) {
        localStorage.setItem(
            `${CLOSURE_PREFIX}${crypto.randomUUID()}`,
            JSON.stringify({ date, booth, startTime, endTime })
        );
    }

    // 予約の取り消しと、利用停止の解除に使う
    function remove(key) {
        localStorage.removeItem(key);
    }

    // 予約ごとに異なるキーで保存し、そのキーを返す
    function saveReservation(reservation) {
        const storageKey = `${KEY_PREFIX}${crypto.randomUUID()}`;
        localStorage.setItem(storageKey, JSON.stringify(reservation));
        localStorage.setItem(
            `${LAST_KEY_PREFIX}${encodeURIComponent(reservation.studentID)}`,
            storageKey
        );
        return storageKey;
    }

    return {
        BOOTH_COUNT,
        DATES,
        OPEN_MINUTES,
        CLOSE_MINUTES,
        toMinutes,
        toTime,
        getReservations,
        getClosures,
        hasOverlap,
        isClosed,
        saveReservation,
        saveClosure,
        remove,
    };
})();
