// Get HTML Elements

let userName = document.getElementById("userName");
let userEmail = document.getElementById("userEmail");
let addUser = document.getElementById("addUser");
let usersList = document.getElementById("usersList");
let searchUser = document.getElementById("searchUser");


// Get Users From LocalStorage

let users = JSON.parse(localStorage.getItem("users")) || [];


// Save Users In LocalStorage

function saveUsers() {
    localStorage.setItem("users", JSON.stringify(users));
}


// Display Users

function displayUsers() {

    usersList.innerHTML = "";

    users.forEach(function(user, index) {

        usersList.innerHTML += `
            <div class="user-card">

                <div class="user-info">
                    <h3>${user.name}</h3>
                    <p>${user.email}</p>
                </div>

                <div class="user-actions">

                    <button class="edit-user"
                        onclick="editUser(${index})">
                        Edit
                    </button>

                    <button class="delete-user"
                        onclick="deleteUser(${index})">
                        Delete
                    </button>

                </div>

            </div>
        `;

    });

}


// Add User

addUser.addEventListener("click", function() {

    let name = userName.value.trim();
    let email = userEmail.value.trim();

    if (name === "" || email === "") {
        alert("Please enter name and email");
        return;
    }

    let user = {
        name: name,
        email: email
    };

    users.push(user);

    saveUsers();

    displayUsers();

    userName.value = "";
    userEmail.value = "";

});


// Edit User

function editUser(index) {

    let newName = prompt("Enter new name", users[index].name);

    if (newName === null || newName.trim() === "") {
        return;
    }

    let newEmail = prompt("Enter new email", users[index].email);

    if (newEmail === null || newEmail.trim() === "") {
        return;
    }

    users[index].name = newName.trim();
    users[index].email = newEmail.trim();

    saveUsers();

    displayUsers();

}


// Delete User

function deleteUser(index) {

    users.splice(index, 1);

    saveUsers();

    displayUsers();

}


// Search User

searchUser.addEventListener("input", function() {

    let search = searchUser.value.toLowerCase();

    let filteredUsers = users.filter(function(user) {

        return user.name.toLowerCase().includes(search) ||
               user.email.toLowerCase().includes(search);

    });

    usersList.innerHTML = "";

    filteredUsers.forEach(function(user) {

        usersList.innerHTML += `
            <div class="user-card">

                <div class="user-info">
                    <h3>${user.name}</h3>
                    <p>${user.email}</p>
                </div>

            </div>
        `;

    });

});


// Display Saved Users When Page Opens

displayUsers();