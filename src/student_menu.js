if (!sessionStorage.getItem("studentID")) {
	location.replace("student_login.html");
}

const logoutLink = document.getElementById("logout-link");

logoutLink?.addEventListener("click", () => {
	sessionStorage.removeItem("studentID");
	sessionStorage.removeItem("studentNumber");
});