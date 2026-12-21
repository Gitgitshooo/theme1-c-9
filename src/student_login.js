const loginForm = document.getElementById("student-login-form");

loginForm.addEventListener("submit", (event) => {
	event.preventDefault();

	const studentID = document.getElementById("student-id").value.trim();
	const studentPassword = document.getElementById("student-password").value;

	if (studentID && studentPassword) {
		sessionStorage.setItem("studentID", studentID);
		window.location.href = "student_menu.html";
	}
});