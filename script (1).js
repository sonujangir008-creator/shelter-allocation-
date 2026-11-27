
// ==================================
// SHELTER ALLOCATION SYSTEM
// SHELTER MANAGEMENT MODULE
// ==================================

// Load saved shelters from LocalStorage
let shelters = JSON.parse(
    localStorage.getItem("shelters")
) || [];
// Load registered people
let people = JSON.parse(
    localStorage.getItem("people")
) || [];

// Track person being edited
let editingPersonId = null;

// Get HTML elements
const shelterModal = document.getElementById("shelterModal");
const shelterForm = document.getElementById("shelterForm");

const openShelterModal = document.getElementById("openShelterModal");
const closeShelterModal = document.getElementById("closeShelterModal");
const cancelShelter = document.getElementById("cancelShelter");

const shelterTable = document.getElementById("shelterTable");

// Track the shelter currently being edited
let editingShelterId = null;


// Save shelters to browser storage
function saveShelters() {
    localStorage.setItem("shelters", JSON.stringify(shelters));
}


// Safely display text entered by users
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function(character) {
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


// Open the shelter form
function openModal() {
    shelterForm.reset();

    editingShelterId = null;

    document.getElementById("modalTitle").textContent = "Add New Shelter";
    document.getElementById("saveShelterBtn").textContent = "Save Shelter";

    shelterModal.classList.add("show");
}


// Close the shelter form
function closeModal() {
    shelterModal.classList.remove("show");
    shelterForm.reset();
    editingShelterId = null;
}


// Open button
openShelterModal.addEventListener("click", openModal);


// Close buttons
closeShelterModal.addEventListener("click", closeModal);
cancelShelter.addEventListener("click", closeModal);


// Close when clicking outside the form
shelterModal.addEventListener("click", function(event) {
    if (event.target === shelterModal) {
        closeModal();
    }
});


// ADD OR UPDATE SHELTER
shelterForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const name = document.getElementById("shelterName").value.trim();

    const location = document.getElementById("shelterLocation").value.trim();

    const capacity = Number(
        document.getElementById("shelterCapacity").value
    );

    const facilities = Array.from(
        document.querySelectorAll('input[name="facility"]:checked')
    ).map(input => input.value);

    if (!name || !location || !Number.isSafeInteger(capacity) || capacity < 1) {
        alert("Please enter valid shelter details.");
        return;
    }

    // Prevent duplicate shelter names
    const duplicate = shelters.some(shelter =>
        shelter.name.toLowerCase() === name.toLowerCase() &&
        shelter.id !== editingShelterId
    );

    if (duplicate) {
        alert("A shelter with this name already exists.");
        return;
    }

    if (editingShelterId !== null) {

        // Update existing shelter
        const shelter = shelters.find(
            item => item.id === editingShelterId
        );

        if (capacity < shelter.occupied) {
            alert("Capacity cannot be lower than current occupancy.");
            return;
        }

        shelter.name = name;
        shelter.location = location;
        shelter.capacity = capacity;
        shelter.facilities = facilities;

        alert("Shelter updated successfully!");

    } else {

        // Create new shelter
        const newShelter = {
            id: Date.now().toString(),
            name: name,
            location: location,
            capacity: capacity,
            occupied: 0,
            facilities: facilities
        };

        shelters.push(newShelter);

        alert("New shelter added successfully!");
    }

    saveShelters();
    displayShelters();
    updateDashboard();

    closeModal();

});


// DISPLAY ALL SHELTERS
function displayShelters() {

    shelterTable.innerHTML = "";

    if (shelters.length === 0) {

        shelterTable.innerHTML = `
            <tr>
                <td colspan="7" class="empty-message">
                    No shelters registered yet.
                </td>
            </tr>
        `;

        return;
    }

    shelters.forEach(shelter => {

        const available = shelter.capacity - shelter.occupied;

        const isFull = available === 0;

        const facilityText = shelter.facilities.length
            ? shelter.facilities.join(", ")
            : "No special facilities";

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>
                <strong>${escapeHTML(shelter.name)}</strong><br>
                <small>${escapeHTML(facilityText)}</small>
            </td>

            <td>${escapeHTML(shelter.location)}</td>

            <td>${shelter.capacity}</td>

            <td>${shelter.occupied}</td>

            <td>${available}</td>

            <td>
                <span class="status-label ${isFull ? "status-full" : "status-available"}">
                    ${isFull ? "Full" : "Available"}
                </span>
            </td>

            <td>
                <button class="action-btn edit-btn" data-action="edit" data-id="${shelter.id}">
                    Edit
                </button>

                <button class="action-btn delete-btn" data-action="delete" data-id="${shelter.id}">
                    Delete
                </button>
            </td>
        `;

        shelterTable.appendChild(row);

    });

}


// EDIT AND DELETE BUTTONS
shelterTable.addEventListener("click", function(event) {

    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === "edit") {
        editShelter(id);
    }

    if (action === "delete") {
        deleteShelter(id);
    }

});


// EDIT SHELTER
function editShelter(id) {

    const shelter = shelters.find(item => item.id === id);

    if (!shelter) return;

    editingShelterId = id;

    document.getElementById("shelterName").value = shelter.name;

    document.getElementById("shelterLocation").value = shelter.location;

    document.getElementById("shelterCapacity").value = shelter.capacity;

    document.querySelectorAll('input[name="facility"]').forEach(input => {
        input.checked = shelter.facilities.includes(input.value);
    });

    document.getElementById("modalTitle").textContent = "Edit Shelter";

    document.getElementById("saveShelterBtn").textContent = "Update Shelter";

    shelterModal.classList.add("show");

}


// DELETE SHELTER
function deleteShelter(id) {

    const shelter = shelters.find(item => item.id === id);

    if (!shelter) return;

    if (shelter.occupied > 0) {
        alert("This shelter has occupants. Reallocate them before deleting it.");
        return;
    }

    const confirmation = confirm(
        "Are you sure you want to delete " + shelter.name + "?"
    );

    if (!confirmation) return;

    shelters = shelters.filter(item => item.id !== id);

    saveShelters();

    displayShelters();

    updateDashboard();

    alert("Shelter deleted successfully!");

}




// UPDATE DASHBOARD STATISTICS
function updateDashboard() {

    const totalCapacity = shelters.reduce(
        (sum, shelter) => sum + shelter.capacity, 0
    );

    const occupied = shelters.reduce(
        (sum, shelter) => sum + shelter.occupied, 0
    );

    const totalPeople = people.reduce(
        (sum, person) => sum + person.members, 0
    );

    const pending = people
    .filter(person => person.status === "Pending")
    .reduce((sum, person) => sum + person.members, 0);

    document.getElementById("totalShelters").textContent =
        shelters.length;

    document.getElementById("totalPeople").textContent =
        totalPeople;

    document.getElementById("occupiedSpaces").textContent =
        occupied;

    document.getElementById("availableSpaces").textContent =
        totalCapacity - occupied;

    document.getElementById("pendingPeople").textContent =
        pending;
}



// INITIALIZE APPLICATION
displayShelters();
updateDashboard();


// ==================================
// PEOPLE REGISTRATION MODULE
// ==================================

const peopleForm = document.getElementById("peopleForm");
const peopleTable = document.getElementById("peopleTable");

const cancelPersonEdit = document.getElementById("cancelPersonEdit");
const savePersonBtn = document.getElementById("savePersonBtn");


// SAVE PEOPLE DATA
function savePeople() {
    localStorage.setItem("people", JSON.stringify(people));
}


// RESET REGISTRATION FORM
function resetPeopleForm() {

    peopleForm.reset();

    editingPersonId = null;

    savePersonBtn.textContent = "Register Person";

    cancelPersonEdit.hidden = true;
}


// REGISTER OR UPDATE PERSON
peopleForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const name = document.getElementById("personName").value.trim();

    const phone = document.getElementById("personPhone").value.trim();

    const members = Number(document.getElementById("familySize").value);

    const requirements = Array.from(
        document.querySelectorAll('input[name="requirement"]:checked')
    ).map(input => input.value);

    if (!name || !/^\d{10}$/.test(phone) ||
        !Number.isSafeInteger(members) || members < 1 || members > 30) {

        alert("Please enter valid registration details.");
        return;
    }

    if (editingPersonId !== null) {

        const person = people.find(
            item => item.id === editingPersonId
        );

        if (!person) return;

        person.name = name;
        person.phone = phone;
        person.members = members;
        person.requirements = requirements;

        alert("Person details updated successfully!");

    } else {

        const newPerson = {
            id: Date.now().toString(),
            name: name,
            phone: phone,
            members: members,
            requirements: requirements,
            status: "Pending",
            shelterId: null
        };

        people.push(newPerson);

        alert("Person registered successfully!");
    }

    savePeople();

    displayPeople();

    updateDashboard();

    resetPeopleForm();

});


// DISPLAY REGISTERED PEOPLE
function displayPeople() {

    peopleTable.innerHTML = "";

    if (people.length === 0) {

        peopleTable.innerHTML = `
            <tr>
                <td colspan="6" class="empty-message">
                    No people registered yet.
                </td>
            </tr>
        `;

        return;
    }

    people.forEach(person => {

        const requirementText = (person.requirements || []).length
            ? person.requirements.join(", ")
            : "No special requirements";

        const assignedShelter = shelters.find(
            shelter => shelter.id === person.shelterId
        );

        const shelterText = person.status === "Allocated"
            ? (assignedShelter ? assignedShelter.name : "Shelter unavailable")
            : "Not assigned";

        const allocateButton = person.status === "Pending"
            ? `<button class="allocate-btn" data-person-action="allocate" data-id="${person.id}">Allocate</button>`
            : `<span class="allocation-complete">Allocated</span>`;

        const row = document.createElement("tr");

        row.innerHTML = `
            <td><strong>${escapeHTML(person.name)}</strong></td>

            <td>${escapeHTML(person.phone)}</td>

            <td>${Number(person.members || 1)}</td>

            <td>${escapeHTML(requirementText)}</td>

            <td>${escapeHTML(shelterText)}</td>

            <td>
                <span class="${person.status === "Allocated" ? "allocated-label" : "pending-label"}">
                    ${escapeHTML(person.status)}
                </span>
            </td>

            <td>
                ${allocateButton}
                <button class="action-btn edit-btn"
                    data-person-action="edit"
                    data-id="${person.id}">
                    Edit
                </button>

                <button class="action-btn delete-btn"
                    data-person-action="delete"
                    data-id="${person.id}">
                    Delete
                </button>
            </td>
        `;

        peopleTable.appendChild(row);

    });

}


// EDIT OR DELETE PERSON
peopleTable.addEventListener("click", function(event) {

    const button = event.target.closest("button[data-person-action]");

    if (!button) return;

    const id = button.dataset.id;

    const action = button.dataset.personAction;

    if (action === "edit") {
        editPerson(id);
    }

    if (action === "delete") {
        deletePerson(id);
    }

    if (action === "allocate") {
        allocatePerson(id);
    }

});


// EDIT PERSON
function editPerson(id) {

    const person = people.find(item => item.id === id);

    if (!person) return;

    if (person.status === "Allocated") {
        alert("Reallocate this person before editing their family size or requirements.");
        return;
    }

    editingPersonId = id;

    document.getElementById("personName").value = person.name;

    document.getElementById("personPhone").value = person.phone;

    document.getElementById("familySize").value = person.members;

    document.querySelectorAll('input[name="requirement"]').forEach(input => {

        input.checked = person.requirements.includes(input.value);

    });

    savePersonBtn.textContent = "Update Person";

    cancelPersonEdit.hidden = false;

    document.getElementById("people").scrollIntoView({
        behavior: "smooth"
    });

}


// DELETE PERSON
function deletePerson(id) {

    const person = people.find(item => item.id === id);

    if (!person) return;

    // Ask for confirmation before changing any data.
    if (!confirm("Delete registration for " + person.name + "?")) {
        return;
    }

    // If the person was allocated, release their family spaces
    // from the shelter before deleting their registration.
    if (person.status === "Allocated") {

        const assignedShelter = shelters.find(
            shelter => shelter.id === person.shelterId
        );

        // Do not delete the record if its shelter cannot be found,
        // because the occupancy could not be updated safely.
        if (!assignedShelter) {
            alert("The assigned shelter could not be found. The person was not deleted.");
            return;
        }

        const familySize = Number(person.members || 1);

        assignedShelter.occupied = Math.max(
            0,
            Number(assignedShelter.occupied || 0) - familySize
        );

        saveShelters();
    }

    // Remove the person's registration.
    people = people.filter(item => item.id !== id);

    savePeople();

    // Refresh all sections affected by the deletion.
    displayShelters();
    displayPeople();
    displayAllocations();
    updateDashboard();

    alert("Registration deleted successfully!");

}


// ==================================
// STEP 7 - AUTOMATIC SHELTER ALLOCATION
// ==================================

function findSuitableShelter(person) {
    const requiredFacilities = person.requirements || [];
    const familySize = Number(person.members || 1);

    const suitableShelters = shelters.filter(shelter => {
        const capacity = Number(shelter.capacity || 0);
        const occupied = Number(shelter.occupied || 0);
        const available = capacity - occupied;

        const hasEnoughSpace = available >= familySize;
        const facilities = shelter.facilities || [];
        const hasRequiredFacilities = requiredFacilities.every(
            requirement => facilities.includes(requirement)
        );

        return hasEnoughSpace && hasRequiredFacilities;
    });

    // Choose the suitable shelter with the least remaining space
    // after allocation, helping preserve larger shelters.
    suitableShelters.sort((a, b) => {
        const availableA = Number(a.capacity || 0) - Number(a.occupied || 0);
        const availableB = Number(b.capacity || 0) - Number(b.occupied || 0);
        return availableA - availableB;
    });

    return suitableShelters[0] || null;
}


function allocatePerson(id, showMessage = true) {
    const person = people.find(item => item.id === id);

    if (!person || person.status === "Allocated") {
        return false;
    }

    const shelter = findSuitableShelter(person);

    if (!shelter) {
        if (showMessage) {
            alert("No suitable shelter has enough space and all required facilities.");
        }
        return false;
    }

    shelter.occupied = Number(shelter.occupied || 0) + Number(person.members || 1);
    person.status = "Allocated";
    person.shelterId = shelter.id;
    person.allocatedAt = new Date().toISOString();

    saveShelters();
    savePeople();
    displayShelters();
    displayPeople();
    displayAllocations();
    updateDashboard();

    if (showMessage) {
        alert(person.name + " has been allocated to " + shelter.name + ".");
    }

    return true;
}


function allocateAllPending() {
    const pendingPeople = people
        .filter(person => person.status === "Pending")
        .sort((a, b) => Number(b.members || 1) - Number(a.members || 1));

    if (pendingPeople.length === 0) {
        alert("There are no pending requests to allocate.");
        return;
    }

    let allocatedCount = 0;

    pendingPeople.forEach(person => {
        if (allocatePerson(person.id, false)) {
            allocatedCount++;
        }
    });

    displayShelters();
    displayPeople();
    displayAllocations();
    updateDashboard();

    const remaining = pendingPeople.length - allocatedCount;
    alert(
        allocatedCount + " registration(s) allocated successfully." +
        (remaining > 0 ? "\\n" + remaining + " registration(s) could not be allocated because no suitable shelter was available." : "")
    );
}


function displayAllocations() {
    const allocationsContainer = document.getElementById("recentAllocations");
    if (!allocationsContainer) return;
    const allocatedPeople = people
        .filter(person => person.status === "Allocated")
        .sort((a, b) => new Date(b.allocatedAt || 0) - new Date(a.allocatedAt || 0));
    if (allocatedPeople.length === 0) {
        allocationsContainer.className = "empty-state";
        allocationsContainer.innerHTML = `
            <div class="empty-icon">⇄</div>
            <p>No allocations available yet.</p>
        `;
        return;
    }
    allocationsContainer.className = "allocation-list";
    allocationsContainer.innerHTML = allocatedPeople.map(person => {
        const shelter = shelters.find(item => item.id === person.shelterId);
        const shelterName = shelter ? shelter.name : "Shelter unavailable";
        return `
            <div class="allocation-item">
                <div>
                    <strong>${escapeHTML(person.name)}</strong>
                    <p>${Number(person.members || 1)} family member(s) · ${escapeHTML(shelterName)}</p>
                </div>
                <span class="allocation-complete">Allocated</span>
            </div>
        `;
    }).join("");
}
const allocateAllBtn = document.getElementById("allocateAllBtn");
if (allocateAllBtn) {
    allocateAllBtn.addEventListener("click", allocateAllPending);
}
// CANCEL EDIT
cancelPersonEdit.addEventListener("click", resetPeopleForm);
// INITIALIZE PEOPLE MODULE
displayPeople();
displayAllocations();
updateDashboard();

