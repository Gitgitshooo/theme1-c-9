const loginForm = document.getElementById("login-form");

loginForm?.addEventListener("submit", (event) => {
	event.preventDefault();

	const adminId = document.getElementById("admin-id").value.trim();
	const adminPassword = document.getElementById("admin-password").value;

	if (adminId && adminPassword) {
		sessionStorage.setItem("adminId", adminId);
		window.location.href = "admin_menu.html";
	}
});