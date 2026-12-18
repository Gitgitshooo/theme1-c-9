const loginForm = document.getElementById("student-login-form");

loginForm.addEventListener("submit", (event) => {
	event.preventDefault();

	const studentNumber = document.getElementById("student-number").value.trim();
	const password = document.getElementById("student-password").value;

	if (studentNumber && password) {
		sessionStorage.setItem("studentNumber", studentNumber);
		window.location.href = "index.html";
	}
});