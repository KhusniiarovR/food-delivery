
/* ==============================
   DOM Elements
============================== */

const usersList = document.getElementById("users-list");
const usersEmpty = document.getElementById("users-empty");

const searchInput = document.getElementById("users-search");
const roleFilter = document.getElementById("users-role-filter");


/* ==============================
   Users State
============================== */

let allUsers = [];
let currentUser = null;

let searchQuery = "";
let selectedRole = "all";


/* ==============================
   Utility Functions
============================== */

function escapeUserHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}

function formatUserDate(dateString) {
    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
        return "Unknown date";
    }

    return new Intl.DateTimeFormat("ru-RU", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    }).format(date);
}

function getUserFullName(user) {
    const firstName = user.first_name || "";
    const lastName = user.last_name || "";

    return `${firstName} ${lastName}`.trim() || "Unnamed user";
}


/* ==============================
   Load Users
============================== */

async function loadUsers() {
    try {
        currentUser = await Auth.getCurrentUser();

        if (!currentUser || currentUser.role !== "admin") {
            window.location.replace("../customer/login.html");
            return;
        }

        allUsers = await API.request("/users/");

        renderUsers();

    } catch (error) {
        console.error("Failed to load users:", error);

        usersList.innerHTML = "";
        usersEmpty.hidden = false;

        alert("Failed to load users. Please try again.");
    }
}


/* ==============================
   Filter Users
============================== */

function getFilteredUsers() {
    return allUsers.filter(user => {
        const fullName = getUserFullName(user).toLowerCase();
        const email = (user.email || "").toLowerCase();

        const matchesSearch =
            fullName.includes(searchQuery) ||
            email.includes(searchQuery);

        const matchesRole =
            selectedRole === "all" ||
            user.role === selectedRole;

        return matchesSearch && matchesRole;
    });
}


/* ==============================
   Render Users
============================== */

function renderUsers() {
    const filteredUsers = getFilteredUsers();

    usersList.innerHTML = "";

    if (filteredUsers.length === 0) {
        usersEmpty.hidden = false;
        return;
    }

    usersEmpty.hidden = true;

    usersList.innerHTML = filteredUsers.map(user => {
        const fullName = getUserFullName(user);

        return `
            <article class="management-card">

                <div class="management-card__content">

                    <div class="management-card__header">
                        <h3>${escapeUserHTML(fullName)}</h3>
                        <span class="management-status management-status--available">
                            ${escapeUserHTML(user.role)}
                        </span>
                    </div>

                    <p class="management-card__description">
                        ${escapeUserHTML(user.email)}
                    </p>

		<div class="management-card__details">
		    <span>Registered</span>
		    <strong>${escapeUserHTML(
			formatUserDate(user.created_at)
		    )}</strong>
		</div>

		<div class="user-role-control">
		    <label for="user-role-${escapeUserHTML(user.id)}">
			User role
		    </label>

		    <select
			id="user-role-${escapeUserHTML(user.id)}"
			class="select"
			data-user-id="${escapeUserHTML(user.id)}"
			${user.id === currentUser.id ? "disabled" : ""}
		    >
			<option value="customer" ${user.role === "customer" ? "selected" : ""}>
			    Customer
			</option>
			<option value="staff" ${user.role === "staff" ? "selected" : ""}>
			    Staff
			</option>
			<option value="admin" ${user.role === "admin" ? "selected" : ""}>
			    Administrator
			</option>
		    </select>
		</div>

                </div>

            </article>
        `;
    }).join("");
}


/* ==============================
   Event Listeners
============================== */

function initUsersEvents() {
    searchInput.addEventListener("input", () => {
        searchQuery = searchInput.value.trim().toLowerCase();
        renderUsers();
    });

    roleFilter.addEventListener("change", () => {
        selectedRole = roleFilter.value;
        renderUsers();
    });

    // Change user role
    usersList.addEventListener("change", async event => {
        const select = event.target.closest("select[data-user-id]");

        if (!select) return;

        const userId = select.dataset.userId;
        const newRole = select.value;

        select.disabled = true;

        try {
            const updatedUser = await API.request(`/users/${userId}/role`, {
                method: "PATCH",
                body: {
                    role: newRole
                }
            });

            allUsers = allUsers.map(user =>
                user.id === updatedUser.id ? updatedUser : user
            );

            alert("User role updated successfully.");

        } catch (error) {
            console.error("Failed to update user role:", error);

            alert(error.message || "Failed to update user role.");

            const user = allUsers.find(user => user.id === Number(userId));

            if (user) {
                select.value = user.role;
            }

        } finally {
            select.disabled = false;
        }

        renderUsers();
    });
}


/* ==============================
   Initialize Users Page
============================== */

async function initUsersPage() {
    initUsersEvents();
    await loadUsers();
}

initUsersPage();
