const logoutLink = document.getElementById("logout-link");

logoutLink?.addEventListener("click", () => {
	sessionStorage.removeItem("studentID");
	sessionStorage.removeItem("studentNumber");
});