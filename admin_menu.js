if (!sessionStorage.getItem("adminId")) {
    location.replace("admin_login.html");
}

const logoutLink = document.getElementById("logout-link");

logoutLink?.addEventListener("click", () => {
	sessionStorage.removeItem("adminId");
});