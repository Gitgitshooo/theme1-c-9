// ログイン画面の入力チェックと画面遷移(認証はしていない)
function setUpLogin(formId, nextPage, onSuccess) {
	const form = document.getElementById(formId);
	if (!form) return; // このページにないフォームは無視する

	form.addEventListener("submit", (event) => {
		event.preventDefault();

		// 空白だけの入力も未入力として扱う
		const values = [...new FormData(form).values()];
		if (values.some((value) => value.trim() === "")) {
			alert("すべての項目を入力・選択してください。");
			return;
		}

		if (onSuccess) onSuccess(new FormData(form));
		location.href = nextPage;
	});
}

setUpLogin("student-login-form", "index.html", (formData) => {
	// 予約画面に引き継ぐ(同じタブの中だけで保持される)
	sessionStorage.setItem("studentNumber", formData.get("student-number").trim());
});
setUpLogin("login-form", "admin.html");
