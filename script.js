const loginScreen = document.getElementById("loginScreen");
const employeeScreen = document.getElementById("employeeScreen");
const managerScreen = document.getElementById("managerScreen");
const leaveForm = document.getElementById("leaveForm");

const leaveSection = document.getElementById("leaveSection");
const leaveFormSection = document.getElementById("leaveFormSection");

const TOTAL_LEAVE_DAYS = 30;

document.getElementById("loginForm").addEventListener("submit", function (event) {
  event.preventDefault();
  checkLogin();
});

leaveForm.addEventListener("submit", function (event) {
  event.preventDefault();
  submitLeaveRequest();
});

function checkLogin() {
  const username = document.getElementById("username").value;
  const password = document.getElementById("password").value;

  if (username === "Mitarbeiter" && password === "123") {
    login("employee");
  } else if (username === "Manager" && password === "abc") {
    login("manager");
  } else {
    alert("Benutzername oder Passwort ist falsch.");
  }
}

function login(role) {
  loginScreen.classList.add("hidden");
  leaveSection.classList.add("hidden");
  leaveFormSection.classList.add("hidden");

  employeeScreen.classList.toggle("hidden", role !== "employee");
  managerScreen.classList.toggle("hidden", role !== "manager");

  if (role === "employee") updateInfoBox();
  if (role === "manager") renderManagerRequests();
}

function logout() {
  loginScreen.classList.remove("hidden");
  employeeScreen.classList.add("hidden");
  managerScreen.classList.add("hidden");
}

function showLeaveForm() {
  leaveSection.classList.remove("hidden");
  leaveFormSection.classList.remove("hidden");

  const today = new Date().toISOString().split("T")[0];
  document.getElementById("startDate").min = today;
  document.getElementById("endDate").min = today;
}

// Only shows the request list, does NOT open the new-request form
function showLeaveStatus() {
  leaveSection.classList.remove("hidden");
  leaveFormSection.classList.add("hidden");
  renderEmployeeRequests();
}

function hideLeaveForm() {
  leaveFormSection.classList.add("hidden");
}

function submitLeaveRequest() {
  const leaveType = document.querySelector('input[name="leaveType"]:checked').value;
  const startDate = document.getElementById("startDate").value;
  const endDate = document.getElementById("endDate").value;

  if (endDate < startDate) {
    alert("Das Enddatum darf nicht vor dem Startdatum liegen.");
    return;
  }

  const requests = getLeaveRequests();
  requests.push({
    id: Date.now(),
    employeeName: "Tharun Riccardo",
    leaveType,
    startDate,
    endDate,
    status: "Pending",
  });
  saveLeaveRequests(requests);

  alert("Urlaubsantrag erfolgreich eingereicht!");
  leaveForm.reset();
  hideLeaveForm();
  renderEmployeeRequests();
  updateInfoBox();
}

// Applies newStatus only to the requests whose checkbox is checked.
// Unchecked ones are left untouched (still Pending).
function processSelectedRequests(newStatus) {
  const requests = getLeaveRequests();
  const pending = requests.filter(r => r.status === "Pending");
  const selected = pending.filter(r => document.getElementById("req-" + r.id).checked);

  if (selected.length === 0) {
    alert("Bitte mindestens einen Antrag auswählen.");
    return;
  }

  selected.forEach(r => { r.status = newStatus; });

  saveLeaveRequests(requests);
  alert(selected.length + " Antrag/Anträge " + translateStatus(newStatus) + ".");
  renderManagerRequests();
  updateInfoBox();
}

function resetProgress() {
  localStorage.removeItem("leaveRequests");
  renderEmployeeRequests();
  updateInfoBox();
}

function getLeaveRequests() {
  return JSON.parse(localStorage.getItem("leaveRequests") || "[]");
}

function saveLeaveRequests(requests) {
  localStorage.setItem("leaveRequests", JSON.stringify(requests));
}

// Renders ALL of the employee's requests, newest first
function renderEmployeeRequests() {
  const box = document.getElementById("employeeLeaveStatus");
  const requests = getLeaveRequests();

  if (requests.length === 0) {
    box.className = "status-box";
    box.innerHTML = "Noch kein Urlaubsantrag eingereicht.";
    return;
  }

  box.className = "";
  box.innerHTML = [...requests].reverse().map(r => requestCardHTML(r)).join("");
}

// Renders only PENDING requests as rows with a checkbox each
function renderManagerRequests() {
  const box = document.getElementById("managerRequestBox");
  const requests = getLeaveRequests();
  const pending = requests.filter(r => r.status === "Pending");

  if (pending.length === 0) {
    box.className = "status-box";
    box.innerHTML = "Keine offenen Urlaubsanträge vorhanden.";
    return;
  }

  box.className = "";
  box.innerHTML = pending.map(r => `
    <div class="request-row">
      <input type="checkbox" id="req-${r.id}" />
      <span>
        <strong>${r.employeeName}</strong> — ${r.leaveType}
        (${r.startDate} → ${r.endDate})
      </span>
    </div>
  `).join("");
}

// Shared HTML for one request card, used by both dashboards
function requestCardHTML(r, showName = false) {
  return `
    <div class="status-box ${statusClassName(r.status)}">
      ${showName ? `<p><strong>Mitarbeiter:</strong> ${r.employeeName}</p>` : ""}
      <p><strong>Urlaubsart:</strong> ${r.leaveType}</p>
      <p><strong>Startdatum:</strong> ${r.startDate}</p>
      <p><strong>Enddatum:</strong> ${r.endDate}</p>
      <p><strong>Status:</strong> ${translateStatus(r.status)}</p>
    </div>
  `;
}

// Calculates the 3 numbers in the info box across ALL requests
function updateInfoBox() {
  const requests = getLeaveRequests();
  const pendingCount = requests.filter(r => r.status === "Pending").length;
  const approvedCount = requests.filter(r => r.status === "Approved").length;
  const usedDays = requests
    .filter(r => r.status === "Approved" && r.leaveType === "Vacation")
    .reduce((sum, r) => sum + countDays(r.startDate, r.endDate), 0);

  document.getElementById("availableDays").textContent = TOTAL_LEAVE_DAYS - usedDays;
  document.getElementById("pendingCount").textContent = pendingCount;
  document.getElementById("approvedCount").textContent = approvedCount;
}

function countDays(startDate, endDate) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  return Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
}

function statusClassName(status) {
  if (status === "Pending") return "status-pending";
  if (status === "Approved") return "status-approved";
  if (status === "Rejected") return "status-rejected";
  return "";
}

function translateStatus(status) {
  if (status === "Pending") return "ausstehend";
  if (status === "Approved") return "genehmigt";
  if (status === "Rejected") return "abgelehnt";
  return status;
}