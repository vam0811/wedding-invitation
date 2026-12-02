/* =========================================================
   Wedding Invitation Interactive Logic & Guest Tracker
   Couple: Ritchell Molina & Joriski Rox Publico
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "ritchell_joriski_wedding_rsvps_v1";

  // DOM References
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const navLinks = document.getElementById("navLinks");

  const rsvpForm = document.getElementById("rsvpForm");
  const attendanceRadios = document.querySelectorAll('input[name="attendance"]');
  const attendingDetailsBox = document.getElementById("attendingDetailsBox");
  const primaryFullNameInput = document.getElementById("primaryFullName");
  const primaryNameError = document.getElementById("primaryNameError");
  const contactInfoInput = document.getElementById("contactInfo");
  const guestCountSelect = document.getElementById("guestCount");
  const additionalGuestsContainer = document.getElementById("additionalGuestsContainer");
  const guestMessageInput = document.getElementById("guestMessage");

  // Success State Elements
  const rsvpSuccessState = document.getElementById("rsvpSuccessState");
  const successHeading = document.getElementById("successHeading");
  const successSubtext = document.getElementById("successSubtext");
  const receiptDetails = document.getElementById("receiptDetails");
  const submitAnotherBtn = document.getElementById("submitAnotherBtn");
  const viewGuestListFromSuccessBtn = document.getElementById("viewGuestListFromSuccessBtn");

  // Host Modal Elements
  const hostModal = document.getElementById("hostModal");
  const openHostModalBtn = document.getElementById("openHostModalBtn");
  const footerHostBtn = document.getElementById("footerHostBtn");
  const closeHostModalBtn = document.getElementById("closeHostModalBtn");
  const navHeadcountBadge = document.getElementById("navHeadcountBadge");

  const statTotalAttending = document.getElementById("statTotalAttending");
  const statAcceptedParties = document.getElementById("statAcceptedParties");
  const statDeclinedParties = document.getElementById("statDeclinedParties");
  const guestTableBody = document.getElementById("guestTableBody");
  const filterTabs = document.querySelectorAll(".filter-tab");
  const guestSearchInput = document.getElementById("guestSearchInput");
  const exportCsvBtn = document.getElementById("exportCsvBtn");

  let currentFilter = "all";

  // =========================================================
  // Data Persistence Helpers (LocalStorage)
  // =========================================================
  function loadResponses() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (err) {
      console.error("Failed to read RSVP storage:", err);
    }
    return [];
  }

  function saveResponses(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (err) {
      console.error("Failed to save RSVP storage:", err);
    }
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  // =========================================================
  // Mobile Navigation Toggle
  // =========================================================
  mobileMenuBtn.addEventListener("click", () => {
    navLinks.classList.toggle("open");
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => navLinks.classList.remove("open"));
  });

  // =========================================================
  // Dynamic Guest Full Name Fields
  // =========================================================
  function renderAdditionalGuestInputs() {
    const count = parseInt(guestCountSelect.value, 10) || 1;
    additionalGuestsContainer.innerHTML = "";

    if (count <= 1) return;

    for (let i = 2; i <= count; i++) {
      const wrapper = document.createElement("div");
      wrapper.className = "additional-guest-item";
      wrapper.innerHTML = `
        <label for="guestName_${i}" class="form-label">
          Guest #${i} Full Name <span class="required">*</span>
        </label>
        <input
          type="text"
          id="guestName_${i}"
          name="additionalGuest"
          class="form-input additional-guest-input"
          placeholder="Enter full name of Guest #${i}"
          required
        />
        <span class="error-msg" id="guestError_${i}"></span>
      `;
      additionalGuestsContainer.appendChild(wrapper);
    }
  }

  guestCountSelect.addEventListener("change", renderAdditionalGuestInputs);

  // Show/Hide Headcount & Guest Names based on Attending vs Declining
  attendanceRadios.forEach((radio) => {
    radio.addEventListener("change", (e) => {
      if (e.target.value === "Attending") {
        attendingDetailsBox.classList.remove("hidden");
      } else {
        attendingDetailsBox.classList.add("hidden");
      }
    });
  });

  // =========================================================
  // RSVP Form Validation & Submission
  // =========================================================
  rsvpForm.addEventListener("submit", (e) => {
    e.preventDefault();

    let isValid = true;
    const status = document.querySelector('input[name="attendance"]:checked').value;
    const primaryName = primaryFullNameInput.value.trim();
    const contactInfo = contactInfoInput.value.trim();
    const message = guestMessageInput.value.trim();

    // Validate Primary Full Name
    if (primaryName.length < 2) {
      primaryNameError.textContent = "Please enter your full name.";
      primaryFullNameInput.classList.add("invalid");
      isValid = false;
    } else {
      primaryNameError.textContent = "";
      primaryFullNameInput.classList.remove("invalid");
    }

    let headcount = 0;
    const allGuestNames = [primaryName];

    if (status === "Attending") {
      headcount = parseInt(guestCountSelect.value, 10) || 1;
      const extraInputs = document.querySelectorAll(".additional-guest-input");

      extraInputs.forEach((input, idx) => {
        const guestNum = idx + 2;
        const errorSpan = document.getElementById(`guestError_${guestNum}`);
        const val = input.value.trim();

        if (val.length < 2) {
          errorSpan.textContent = `Please enter the full name of Guest #${guestNum}.`;
          input.classList.add("invalid");
          isValid = false;
        } else {
          errorSpan.textContent = "";
          input.classList.remove("invalid");
          allGuestNames.push(val);
        }
      });
    }

    if (!isValid) return;

    // Create Record
    const newEntry = {
      id: Date.now().toString(),
      status,
      primaryName,
      guestNames: status === "Attending" ? allGuestNames : [primaryName],
      headcount: status === "Attending" ? headcount : 0,
      contactInfo,
      message,
      submittedAt: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
      })
    };

    const responses = loadResponses();
    responses.unshift(newEntry);
    saveResponses(responses);

    updateDashboardStats();
    showConfirmationReceipt(newEntry);
  });

  function showConfirmationReceipt(entry) {
    rsvpForm.classList.add("hidden");
    rsvpSuccessState.classList.remove("hidden");

    if (entry.status === "Attending") {
      successHeading.textContent = `We Can't Wait to See You, ${entry.primaryName}!`;
      successSubtext.textContent = "Your seat reservation has been confirmed for Ritchell & Joriski's wedding.";
    } else {
      successHeading.textContent = `Thank You for Letting Us Know, ${entry.primaryName}`;
      successSubtext.textContent = "You will be dearly missed, and we appreciate your warm wishes.";
    }

    const guestsHtml =
      entry.status === "Attending"
        ? `<ol class="receipt-guests-list">${entry.guestNames
            .map((name) => `<li>${escapeHtml(name)}</li>`)
            .join("")}</ol>`
        : `<span>0 (Declined)</span>`;

    receiptDetails.innerHTML = `
      <div class="receipt-row">
        <strong>Response Status:</strong>
        <span>${escapeHtml(entry.status)}</span>
      </div>
      <div class="receipt-row">
        <strong>Confirmed Headcount:</strong>
        <span>${entry.headcount} ${entry.headcount === 1 ? "Guest" : "Guests"}</span>
      </div>
      <div class="receipt-row" style="flex-direction: column; gap: 4px;">
        <strong>Registered Full Name(s):</strong>
        ${guestsHtml}
      </div>
      ${
        entry.message
          ? `<div class="receipt-row" style="flex-direction: column; gap: 4px;">
              <strong>Your Note:</strong>
              <span>"${escapeHtml(entry.message)}"</span>
            </div>`
          : ""
      }
    `;
  }

  submitAnotherBtn.addEventListener("click", () => {
    rsvpForm.reset();
    attendingDetailsBox.classList.remove("hidden");
    renderAdditionalGuestInputs();
    rsvpSuccessState.classList.add("hidden");
    rsvpForm.classList.remove("hidden");
  });

  // =========================================================
  // Host / Invitor Guest Tracker Dashboard
  // =========================================================
  function updateDashboardStats() {
    const responses = loadResponses();
    let totalAttendingGuests = 0;
    let acceptedInvites = 0;
    let declinedInvites = 0;

    responses.forEach((item) => {
      if (item.status === "Attending") {
        totalAttendingGuests += Number(item.headcount) || 1;
        acceptedInvites += 1;
      } else {
        declinedInvites += 1;
      }
    });

    navHeadcountBadge.textContent = totalAttendingGuests;
    statTotalAttending.textContent = totalAttendingGuests;
    statAcceptedParties.textContent = acceptedInvites;
    statDeclinedParties.textContent = declinedInvites;
  }

  function renderGuestTable() {
    const responses = loadResponses();
    const searchTerm = guestSearchInput.value.trim().toLowerCase();

    const filtered = responses.filter((item) => {
      const matchesFilter = currentFilter === "all" || item.status === currentFilter;
      const matchesSearch =
        !searchTerm ||
        item.primaryName.toLowerCase().includes(searchTerm) ||
        item.guestNames.some((g) => g.toLowerCase().includes(searchTerm));
      return matchesFilter && matchesSearch;
    });

    if (filtered.length === 0) {
      guestTableBody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align: center; padding: 28px; color: #66615C;">
            No guest responses found matching this view.
          </td>
        </tr>
      `;
      return;
    }

    guestTableBody.innerHTML = filtered
      .map((item) => {
        const isAttending = item.status === "Attending";
        const badgeClass = isAttending ? "attending" : "declined";
        const memberListHtml =
          isAttending && item.guestNames.length > 1
            ? `<ol class="party-member-list">${item.guestNames
                .map((name) => `<li>${escapeHtml(name)}</li>`)
                .join("")}</ol>`
            : "";

        return `
          <tr>
            <td><span class="status-pill ${badgeClass}">${escapeHtml(item.status)}</span></td>
            <td>
              <strong>${escapeHtml(item.primaryName)}</strong>
              ${memberListHtml}
            </td>
            <td><strong>${item.headcount}</strong></td>
            <td>
              ${item.contactInfo ? `<div>${escapeHtml(item.contactInfo)}</div>` : ""}
              ${item.message ? `<small style="color:#66615C;">"${escapeHtml(item.message)}"</small>` : "-"}
            </td>
            <td>
              <button type="button" class="btn-delete-row" data-id="${item.id}">Remove</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  // Delete Entry from Host Tracker
  guestTableBody.addEventListener("click", (e) => {
    if (e.target.classList.contains("btn-delete-row")) {
      const idToRemove = e.target.getAttribute("data-id");
      const updated = loadResponses().filter((item) => item.id !== idToRemove);
      saveResponses(updated);
      updateDashboardStats();
      renderGuestTable();
    }
  });

  // Filter Tabs
  filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      filterTabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      currentFilter = tab.getAttribute("data-filter");
      renderGuestTable();
    });
  });

  // Search Input
  guestSearchInput.addEventListener("input", renderGuestTable);

  // Open & Close Modal
  function openHostModal() {
    updateDashboardStats();
    renderGuestTable();
    hostModal.classList.remove("hidden");
  }

  function closeHostModal() {
    hostModal.classList.add("hidden");
  }

  openHostModalBtn.addEventListener("click", openHostModal);
  footerHostBtn.addEventListener("click", openHostModal);
  viewGuestListFromSuccessBtn.addEventListener("click", openHostModal);
  closeHostModalBtn.addEventListener("click", closeHostModal);

  hostModal.addEventListener("click", (e) => {
    if (e.target === hostModal) closeHostModal();
  });

  // =========================================================
  // Export Guest List to CSV
  // =========================================================
  exportCsvBtn.addEventListener("click", () => {
    const responses = loadResponses();
    if (responses.length === 0) {
      alert("No RSVP responses available to export yet.");
      return;
    }

    const headers = ["Status", "Primary Guest", "Total Headcount", "All Guest Full Names", "Contact", "Message", "Date"];
    const rows = responses.map((r) => [
      `"${r.status}"`,
      `"${r.primaryName.replace(/"/g, '""')}"`,
      r.headcount,
      `"${r.guestNames.join("; ").replace(/"/g, '""')}"`,
      `"${(r.contactInfo || "").replace(/"/g, '""')}"`,
      `"${(r.message || "").replace(/"/g, '""')}"`,
      `"${r.submittedAt}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "Ritchell_Joriski_Wedding_GuestList.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  });

  // Initial Load
  updateDashboardStats();
});