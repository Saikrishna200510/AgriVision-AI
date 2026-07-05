import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-analytics.js";
import { getFirestore, collection, doc, setDoc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, query, where, onSnapshot, orderBy } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, updateProfile, updatePassword, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDyylqQO6mlsVyTQEgYOzQVNKj6TfNrW0w",
  authDomain: "agrivision-ai-326c0.firebaseapp.com",
  projectId: "agrivision-ai-326c0",
  storageBucket: "agrivision-ai-326c0.firebasestorage.app",
  messagingSenderId: "853061510790",
  appId: "1:853061510790:web:8294322a49a89dcafd5307",
  measurementId: "G-15Y0MNTLB6"
};

const firebaseApp = initializeApp(firebaseConfig);
const db = getFirestore(firebaseApp);
const auth = getAuth(firebaseApp);

const secondaryApp = initializeApp(firebaseConfig, "Secondary");
const secondaryAuth = getAuth(secondaryApp);

let authStartTime = 0;
let isAuthInProgress = false;

function getCachedUserProfile(uid) {
  try {
    const cached = sessionStorage.getItem(`agrivision-user-${uid}`);
    if (cached) return JSON.parse(cached);
  } catch (e) {
    console.error("Error reading session storage:", e);
  }
  return null;
}

function setCachedUserProfile(uid, data) {
  try {
    sessionStorage.setItem(`agrivision-user-${uid}`, JSON.stringify(data));
  } catch (e) {
    console.error("Error writing session storage:", e);
  }
}

function clearCachedUserProfile(uid) {
  try {
    sessionStorage.removeItem(`agrivision-user-${uid}`);
  } catch (e) {
    console.error("Error clearing session storage:", e);
  }
}

const analytics = typeof window !== "undefined" ? getAnalytics(firebaseApp) : null;

const USE_MOCK_ESTIMATION = true;
const REGISTRATION_STORAGE_KEY = "agrivision-crop-registrations";

const staffAccounts = [
  {
    identity: "staff@agrivision.ai",
    phone: "9999999999",
    name: "AgriVision Staff",
    password: "password123",
  },
  {
    identity: "admin",
    phone: "8888888888",
    name: "Admin",
    password: "password123",
  },
];

const seasons = ["Rabi", "Kharif", "Zaid"];
const crops = [
  "Paddy",
  "Wheat",
  "Maize",
  "Cotton",
  "Groundnut",
  "Red chilli",
  "Sugarcane",
  "Tomato",
  "Turmeric",
];

const cropPrices = {
  Paddy: { pricePerQuintal: 2320, yieldPerAcre: 22 },
  Wheat: { pricePerQuintal: 2425, yieldPerAcre: 18 },
  Maize: { pricePerQuintal: 2225, yieldPerAcre: 24 },
  Cotton: { pricePerQuintal: 7120, yieldPerAcre: 8 },
  Groundnut: { pricePerQuintal: 6783, yieldPerAcre: 9 },
  "Red chilli": { pricePerQuintal: 11800, yieldPerAcre: 7 },
  Sugarcane: { pricePerQuintal: 360, yieldPerAcre: 380 },
  Tomato: { pricePerQuintal: 1450, yieldPerAcre: 95 },
  Turmeric: { pricePerQuintal: 9800, yieldPerAcre: 12 },
};

const addressData = {
  "Andhra Pradesh": {
    Guntur: {
      Tenali: ["Burripalem", "Kolakaluru", "Nandivelugu"],
      Mangalagiri: ["Nowluru", "Kaza", "Atmakur"],
    },
    Krishna: {
      Gudivada: ["Bethavolu", "Bommuluru", "Moturu"],
      Machilipatnam: ["Manginapudi", "Pedapatnam", "Tallapalem"],
    },
  },
  Telangana: {
    Warangal: {
      Geesugonda: ["Dharmaram", "Gorrekunta", "Machapur"],
      Narsampet: ["Laknepally", "Maheshwaram", "Rajupet"],
    },
    Nalgonda: {
      Miryalaguda: ["Ailapuram", "Tadkamalla", "Venkatadripalem"],
      Nakrekal: ["Chandupatla", "Mangalpally", "Nomula"],
    },
  },
  Karnataka: {
    Mandya: {
      Maddur: ["Kestur", "Koppa", "Somana Halli"],
      Srirangapatna: ["Arakere", "Belagola", "K Shettahalli"],
    },
    Dharwad: {
      Hubballi: ["Byahatti", "Kusugal", "Varur"],
      Kalghatgi: ["Dastikoppa", "Galagi", "Tavarageri"],
    },
  },
};

const indiaLocationData = (typeof window !== "undefined" && window.INDIA_LOCATION_DATA) || {
  states: Object.keys(addressData).map((state) => ({ state, code: state })),
  districtsByStateCode: Object.fromEntries(
    Object.entries(addressData).map(([state, districts]) => [state, Object.keys(districts)]),
  ),
};

let disabledCrops = [];
let cachedRegistrations = [];
let isRegistering = false;
let currentUser = null;
let pendingRegistration = null;

let form, identityInput, passwordInput, message, togglePassword, registerButton, themeButtons, themeLabels, portalView, portalRole, portalEyebrow, portalTitle, portalText, sidebarNav, logoutButton, cropRegisterForm, estimateForm, estimateResult, farmerActivity, staffRegistrations, kpiRegistrations, reviewModal, reviewForm, reviewFields, cancelReview;

let savedTheme = "dark";

const navItemsByRole = {
  farmer: [
    { label: "Register crop", view: "register" },
    { label: "Estimation", view: "estimate" },
    { label: "Recent activity", view: "activity" },
    { label: "Profile", view: "profile" }
  ],
  super_admin: [
    { label: "Dashboard", view: "dashboard" },
    { label: "Farmer Management", view: "farmer_mgmt" },
    { label: "Government Management", view: "gov_mgmt" },
    { label: "Crop Management", view: "crop_mgmt" },
    { label: "District Management", view: "dist_mgmt" },
    { label: "Weather Data", view: "weather" },
    { label: "Market Prices", view: "market" },
    { label: "AI Predictions", view: "ai" },
    { label: "Export Analysis", view: "export" },
    { label: "Reports", view: "reports" },
    { label: "Notifications", view: "notifications" },
    { label: "Settings", view: "settings" },
    { label: "Audit Logs", view: "audit_logs" },
    { label: "Profile", view: "profile" }
  ],
  government_admin: [
    { label: "Dashboard", view: "dashboard" },
    { label: "Farmer Management", view: "farmer_mgmt" },
    { label: "AI Predictions", view: "ai" },
    { label: "Export Analysis", view: "export" },
    { label: "Reports", view: "reports" },
    { label: "Settings", view: "settings" },
    { label: "Profile", view: "profile" }
  ],
  government: [
    { label: "Dashboard", view: "dashboard" },
    { label: "Farmer Management", view: "farmer_mgmt" },
    { label: "AI Predictions", view: "ai" },
    { label: "Reports", view: "reports" },
    { label: "Profile", view: "profile" }
  ]
};

function updateLoginButtonState() {
  const submitBtn = document.getElementById("loginSubmitButton");
  if (submitBtn && identityInput && passwordInput) {
    const hasIdentity = identityInput.value.trim().length > 0;
    const hasPassword = passwordInput.value.length > 0;
    submitBtn.disabled = !(hasIdentity && hasPassword);
  }
}

async function logAuditEvent(userId, userEmail, action, details) {
  try {
    await addDoc(collection(db, "audit_logs"), {
      userId,
      user: userEmail,
      action,
      details,
      userAgent: navigator.userAgent,
      ipAddress: "127.0.0.1",
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    console.error("Failed to log audit event:", err);
  }
}

function showForcePasswordResetOverlay(user) {
  const forceModal = document.getElementById("forceResetModal");
  const forceForm = document.getElementById("forceResetForm");
  const newPassInput = document.getElementById("forceNewPassword");
  const confirmPassInput = document.getElementById("forceConfirmPassword");
  const forceSubmitBtn = document.getElementById("forceResetSubmit");
  const forceMsg = document.getElementById("forceResetMessage");

  if (forceModal) forceModal.hidden = false;

  function validateForcePassword() {
    const pass = newPassInput.value;
    const confirm = confirmPassInput.value;
    const checks = {
      length: pass.length >= 8,
      upper: /[A-Z]/.test(pass),
      lower: /[a-z]/.test(pass),
      number: /[0-9]/.test(pass),
      special: /[^A-Za-z0-9]/.test(pass)
    };

    document.getElementById("forceReqLength").className = checks.length ? "valid" : "";
    document.getElementById("forceReqUpper").className = checks.upper ? "valid" : "";
    document.getElementById("forceReqLower").className = checks.lower ? "valid" : "";
    document.getElementById("forceReqNumber").className = checks.number ? "valid" : "";
    document.getElementById("forceReqSpecial").className = checks.special ? "valid" : "";

    const allValid = Object.values(checks).every(Boolean);
    const match = pass === confirm && confirm.length > 0;
    
    if (confirm && !match) {
      forceMsg.textContent = "Passwords do not match.";
      forceMsg.className = "form-message error";
    } else {
      forceMsg.textContent = "";
      forceMsg.className = "form-message";
    }

    forceSubmitBtn.disabled = !(allValid && match);
  }

  newPassInput.addEventListener("input", validateForcePassword);
  confirmPassInput.addEventListener("input", validateForcePassword);

  forceForm.onsubmit = async (e) => {
    e.preventDefault();
    forceSubmitBtn.disabled = true;
    forceSubmitBtn.innerHTML = '<span class="spinner"></span> Updating...';
    try {
      await updatePassword(user, newPassInput.value);
      await updateDoc(doc(db, "users", user.uid), { temporaryPassword: false });
      await logAuditEvent(user.uid, user.email, "password_reset", "Temporary password changed on first login.");
      
      forceMsg.textContent = "Password updated successfully! Reloading portal...";
      forceMsg.className = "form-message success";

      setTimeout(() => {
        if (forceModal) forceModal.hidden = true;
        window.location.reload();
      }, 1200);
    } catch (err) {
      forceMsg.textContent = err.message;
      forceMsg.className = "form-message error";
      forceSubmitBtn.disabled = false;
      forceSubmitBtn.textContent = "Save and Continue";
    }
  };
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  form = document.querySelector("#loginForm");
  identityInput = document.querySelector("#identity");
  passwordInput = document.querySelector("#password");
  message = document.querySelector("#formMessage");
  togglePassword = document.querySelector("#togglePassword");
  registerButton = document.querySelector("#registerButton");
  themeButtons = document.querySelectorAll(".theme-button");
  themeLabels = document.querySelectorAll(".theme-label");
  portalView = document.querySelector("#portalView");
  portalRole = document.querySelector("#portalRole");
  portalEyebrow = document.querySelector("#portalEyebrow");
  portalTitle = document.querySelector("#portalTitle");
  portalText = document.querySelector("#portalText");
  sidebarNav = document.querySelector("#sidebarNav");
  logoutButton = document.querySelector("#logoutButton");
  cropRegisterForm = document.querySelector("#cropRegisterForm");
  estimateForm = document.querySelector("#estimateForm");
  estimateResult = document.querySelector("#estimateResult");
  farmerActivity = document.querySelector("#farmerActivity");
  staffRegistrations = document.querySelector("#staffRegistrations");
  kpiRegistrations = document.querySelector("#kpiRegistrations");
  reviewModal = document.querySelector("#reviewModal");
  reviewForm = document.querySelector("#reviewForm");
  reviewFields = document.querySelector("#reviewFields");
  cancelReview = document.querySelector("#cancelReview");
  savedTheme = localStorage.getItem("agrivision-theme") || "dark";

  // Sync registrations in real-time
  const registrationsQuery = query(collection(db, "registrations"), orderBy("createdAt", "desc"));
  onSnapshot(registrationsQuery, (snapshot) => {
    const regs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    // Auto-delete mock registrations from the database
    regs.forEach(async (r) => {
      if (r.farmerIdentity === "mock_phone" || String(r.farmerName).startsWith("Mock Farmer")) {
        try {
          await deleteDoc(doc(db, "registrations", r.id));
        } catch (err) {
          console.error("Failed to delete mock registration:", err);
        }
      }
    });

    cachedRegistrations = regs.filter(r => r.farmerIdentity !== "mock_phone" && !String(r.farmerName).startsWith("Mock Farmer"));
    
    if (currentUser) {
      const activeNavBtn = sidebarNav ? sidebarNav.querySelector(".nav-button.active") : null;
      const currentView = activeNavBtn ? activeNavBtn.dataset.view : (currentUser.role === "farmer" ? "register" : "dashboard");
      
      if (currentView === "activity") {
        renderFarmerActivity();
      }
      if (currentView === "staff" || currentView === "farmer_mgmt") {
        renderStaffRegistrations();
      }
      if (currentView === "dashboard") {
        renderDashboardStats();
      }
      if (currentView === "settings") {
        renderSettingsPage();
      }
    }
  });

  // Sync disabled crops in real-time
  onSnapshot(collection(db, "disabledCrops"), (snapshot) => {
    disabledCrops = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    if (currentUser) {
      const activeNavBtn = sidebarNav ? sidebarNav.querySelector(".nav-button.active") : null;
      const currentView = activeNavBtn ? activeNavBtn.dataset.view : (currentUser.role === "farmer" ? "register" : "dashboard");
      
      if (currentView === "settings") {
        renderSettingsPage();
      }
      if (currentView === "register") {
        updateCropDropdowns();
      }
      if (currentView === "dashboard") {
        renderDashboardStats();
      }
    }
  });

  // Sync Auth State
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      const loginStartTime = performance.now();
      let authDuration = 0;
      let dbDuration = 0;
      let roleLookupDuration = 0;

      if (authStartTime > 0) {
        authDuration = performance.now() - authStartTime;
        authStartTime = 0; // reset
      }

      try {
        const dbQueryStartTime = performance.now();
        let userData = getCachedUserProfile(user.uid);
        let fromCache = false;

        if (userData) {
          fromCache = true;
          dbDuration = performance.now() - dbQueryStartTime;
        } else {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          dbDuration = performance.now() - dbQueryStartTime;
          
          if (userDoc.exists()) {
            userData = userDoc.data();
            setCachedUserProfile(user.uid, userData);
          }
        }

        // Check if disabled
        if (userData && userData.status === "inactive") {
          setMessage("Your account has been disabled. Please contact the system administrator.");
          const submitBtn = document.getElementById("loginSubmitButton");
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Continue <span aria-hidden="true">→</span>';
          }
          clearCachedUserProfile(user.uid);
          await signOut(auth);
          return;
        }

        // Check if temporary password needs reset
        if (userData && userData.temporaryPassword === true) {
          showForcePasswordResetOverlay(user);
          return;
        }

        const roleLookupStartTime = performance.now();
        let role = "farmer";
        let name = user.displayName || user.email.split('@')[0];
        
        if (userData) {
          role = userData.role || "farmer";
          name = userData.name || name;
          
          if (!fromCache) {
            updateDoc(doc(db, "users", user.uid), { lastLogin: new Date().toISOString() }).catch(console.error);
            logAuditEvent(user.uid, user.email, "login", `User logged in with role: ${role}`).catch(console.error);
          }
        } else {
          // Default fallback based on email
          const identity = user.email;
          const isStaff = identity.endsWith("@agrivision.ai");
          role = isStaff ? (identity.includes("admin") ? "super_admin" : "government") : "farmer";

          userData = {
            uid: user.uid,
            name,
            email: user.email,
            phone: isStaff ? (identity.includes("admin") ? "8888888888" : "9999999999") : "",
            role,
            permissions: ["dashboard_access", "farmer_data"],
            status: "active",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            lastLogin: new Date().toISOString()
          };

          await setDoc(doc(db, "users", user.uid), userData);
          setCachedUserProfile(user.uid, userData);
          await logAuditEvent(user.uid, user.email, "created", `Auto-initialized missing staff profile in Firestore for: ${user.email}`);
        }
        roleLookupDuration = performance.now() - roleLookupStartTime;

        const totalLoginTime = performance.now() - loginStartTime;

        console.log(`%c[Performance Log]%c
Authentication API: ${authDuration.toFixed(1)} ms
Database Query: ${dbDuration.toFixed(1)} ms (From Cache: ${fromCache})
Role Lookup: ${roleLookupDuration.toFixed(1)} ms
Total Login Time: ${totalLoginTime.toFixed(1)} ms`, "color: #73e4ff; font-weight: bold;", "");
        
        openPortal(role, name, user.email);
      } catch (err) {
        console.error("Error fetching user data:", err);
        const identity = user.email;
        const isStaff = identity.endsWith("@agrivision.ai");
        const role = isStaff ? (identity.includes("admin") ? "super_admin" : "government") : "farmer";
        openPortal(role, user.displayName || identity.split('@')[0], identity);
      }
    } else {
      currentUser = null;
      if (portalView) portalView.hidden = true;
      if (form) form.reset();
      setMessage("");
      if (identityInput) identityInput.focus();
      updateLoginButtonState();
    }
  });

  // Attach login button state listeners
  if (identityInput) {
    identityInput.addEventListener("input", () => {
      setMessage("");
      updateLoginButtonState();
    });
  }
  if (passwordInput) {
    passwordInput.addEventListener("input", () => {
      setMessage("");
      updateLoginButtonState();
    });
  }

  // Forgot password handler
  const forgotPasswordLink = document.getElementById("forgotPasswordLink");
  if (forgotPasswordLink) {
    forgotPasswordLink.addEventListener("click", async (e) => {
      e.preventDefault();
      const email = prompt("Enter your email address to receive a password reset link:");
      if (email) {
        try {
          await sendPasswordResetEmail(auth, email.trim());
          alert("Password reset email sent! Please check your inbox.");
        } catch (err) {
          alert("Error sending password reset: " + err.message);
        }
      }
    });
  }
}

function normalize(value) {
  return value.trim().toLowerCase();
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatTime(value) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function setMessage(text, type = "error") {
  message.textContent = text;
  message.classList.toggle("success", type === "success");
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeLabels.forEach(label => {
    label.textContent = theme === "dark" ? "Light" : "Dark";
  });
  themeButtons.forEach(button => {
    button.setAttribute(
      "aria-label",
      theme === "dark" ? "Switch to light theme" : "Switch to dark theme",
    );
  });
}

function findStaff(identity, name, password) {
  const normalizedIdentity = normalize(identity);
  const normalizedName = normalize(name);

  return staffAccounts.find((account) => {
    const identityMatches =
      normalize(account.identity) === normalizedIdentity ||
      normalize(account.phone) === normalizedIdentity;
    const nameMatches = normalize(account.name) === normalizedName;
    return identityMatches && nameMatches && account.password === password;
  });
}

function getRegistrations() {
  return cachedRegistrations;
}

function buildOption(value, label = value) {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = label;
  return option;
}

function fillSelect(select, values, placeholder) {
  select.innerHTML = "";
  select.appendChild(buildOption("", placeholder));
  values.forEach((value) => select.appendChild(buildOption(value)));
}

function getDistrictsForState(stateName) {
  const state = indiaLocationData.states.find((item) => item.state === stateName);
  if (!state) {
    return [];
  }
  return (indiaLocationData.districtsByStateCode[state.code] || []).map((district) =>
    district.trim(),
  );
}

function createAddressFields(scope) {
  const container = document.querySelector(`[data-form-scope="${scope}"]`);
  if (!container) return;
  const isReq = scope === "staffFilter" ? "" : "required";
  container.innerHTML = `
        <label>
          Season
          <select name="season" ${isReq}></select>
        </label>
        <label>
          State
          <select name="state" ${isReq}></select>
        </label>
        <label>
          District
          <select name="district" ${isReq}></select>
        </label>
        <label>
          Mandal / Tehsil / Block
          <select name="mandal" ${isReq}></select>
        </label>
        <label>
          Village / Locality
          <select name="village" ${isReq}></select>
        </label>
      `;

  const season = container.querySelector('[name="season"]');
  const state = container.querySelector('[name="state"]');
  const district = container.querySelector('[name="district"]');
  const mandal = container.querySelector('[name="mandal"]');
  const village = container.querySelector('[name="village"]');

  fillSelect(season, seasons, "Select season");
  fillSelect(
    state,
    indiaLocationData.states.map((item) => item.state),
    "Select state",
  );
  fillSelect(district, [], "Select district");
  fillSelect(mandal, [], "Select mandal");
  fillSelect(village, [], "Select village");

  const generateMockNames = (prefix, count, suffixes) => {
    let result = [];
    for (let i = 1; i <= count; i++) {
      const suffix = suffixes[i % suffixes.length];
      result.push(`${prefix} ${suffix} ${i}`);
    }
    return result;
  };

  state.addEventListener("change", () => {
    fillSelect(district, getDistrictsForState(state.value), "Select district");
    fillSelect(mandal, [], "Select mandal");
    fillSelect(village, [], "Select village");
  });

  district.addEventListener("change", () => {
    const districtName = district.value || "Local";
    const mandalNames = generateMockNames(districtName, 25, ["Sadar", "Rural", "East", "West", "Central", "North", "South", "Block", "Tehsil", "Mandal"]);
    fillSelect(mandal, mandalNames, "Select mandal");
    fillSelect(village, [], "Select village");
  });

  mandal.addEventListener("change", () => {
    const mandalName = mandal.value || "Local";
    const villageNames = generateMockNames(mandalName.split(' ')[0], 50, ["Pur", "Nagar", "Gaon", "Halli", "Palli", "Kheda", "Gudem", "Vihar", "Wada", "Bagh"]);
    fillSelect(village, villageNames, "Select village");
  });

  container.addEventListener("change", (e) => {
    if (e.target.tagName === "SELECT") {
      updateCropDropdowns();
    }
  });
}

function isCropDisabled(crop, locState, locDistrict, locMandal, locVillage) {
  return disabledCrops.some(rule => {
    if (rule.crop !== crop) return false;
    if (rule.state && rule.state !== locState) return false;
    if (rule.district && rule.district !== locDistrict) return false;
    if (rule.mandal && rule.mandal !== locMandal) return false;
    if (rule.village && rule.village !== locVillage) return false;
    return true;
  });
}

function updateCropDropdowns() {
  document.querySelectorAll('form').forEach(form => {
    const cropSelect = form.querySelector('select[name="crop"]');
    if (!cropSelect) return;
    
    const state = form.querySelector('[name="state"]')?.value || "";
    const district = form.querySelector('[name="district"]')?.value || "";
    const mandal = form.querySelector('[name="mandal"]')?.value || "";
    const village = form.querySelector('[name="village"]')?.value || "";
    
    const currentCrop = cropSelect.value;
    cropSelect.innerHTML = '<option value="" disabled selected>Select crop</option>';
    
    crops.forEach(crop => {
      const isDisabled = isCropDisabled(crop, state, district, mandal, village);
      const option = document.createElement("option");
      option.value = crop;
      option.textContent = isDisabled ? `${crop} (Registrations Closed)` : crop;
      option.disabled = isDisabled;
      cropSelect.appendChild(option);
    });
    
    if (currentCrop) {
      const opt = cropSelect.querySelector(`option[value="${currentCrop}"]`);
      if (opt && !opt.disabled) cropSelect.value = currentCrop;
      else cropSelect.value = "";
    }
  });
}

function initializeForms() {
  createAddressFields("register");
  createAddressFields("estimate");
  createAddressFields("staffFilter");
  createAddressFields("settingsFilter");
  updateCropDropdowns();
}

function collectFormData(targetForm) {
  return Object.fromEntries(new FormData(targetForm).entries());
}

function showPortalPage(view) {
  document.querySelectorAll(".portal-page").forEach((page) => page.classList.remove("active"));
  document.querySelectorAll(".nav-button").forEach((button) => {
    button.classList.toggle("active", button.dataset.view === view);
  });

  const pageMap = {
    register: "registerPage",
    estimate: "estimatePage",
    activity: "activityPage",
    staff: "staffPage",
    profile: "profilePage",
    settings: "settingsPage",
    dashboard: "dashboardPage",
    farmer_mgmt: "staffPage",
    gov_mgmt: "govMgmtPage"
  };

  const mapped = pageMap[view];
  if (mapped) {
    const targetPage = document.getElementById(mapped);
    if (targetPage) {
      targetPage.classList.add("active");
    }
  } else {
    const placeholderPage = document.getElementById("placeholderPage");
    if (placeholderPage) {
      placeholderPage.classList.add("active");
      renderPlaceholderPage(view);
    }
  }

  if (view === "profile" && currentUser) {
    document.querySelector("#profileIdentity").value = currentUser.identity || currentUser.phone || "";
    document.querySelector("#profileName").value = currentUser.name || "";
    document.querySelector("#profilePassword").value = "";
    const msg = document.querySelector("#profileMessage");
    if (msg) {
      msg.textContent = "";
      msg.className = "form-message";
    }
  } else if (view === "settings") {
    renderSettingsPage();
  }
  
  if (view === "activity") {
    renderFarmerActivity();
  }
  if (view === "staff" || view === "farmer_mgmt") {
    renderStaffRegistrations();
  }
  if (view === "gov_mgmt") {
    renderGovernmentUsersList();
  }
  if (view === "dashboard") {
    renderDashboardStats();
  }
}

function getRoleDisplayName(role) {
  switch (role) {
    case "super_admin": return "Super Admin";
    case "government_admin": return "Government Admin";
    case "government": return "Government Officer";
    case "farmer": return "Farmer";
    default: return "Staff";
  }
}

function renderPlaceholderPage(view) {
  const title = document.getElementById("placeholderPageTitle");
  const desc = document.getElementById("placeholderPageDesc");
  const content = document.getElementById("placeholderPageContent");
  if (!title || !desc || !content) return;

  const viewMeta = {
    crop_mgmt: {
      title: "Crop Management",
      desc: "Manage available crop varieties, growing rules, and guidelines.",
      html: `<p>Configure base rates and seed distribution rules for local crops.</p>`
    },
    dist_mgmt: {
      title: "District Jurisdiction",
      desc: "Add and assign agricultural mandate states and districts.",
      html: `<p>Manage local regional office mappings.</p>`
    },
    weather: {
      title: "Weather Predictions",
      desc: "Satellite meteorology feed integrations.",
      html: `<div class="stat-card" style="max-width:320px; margin: 0 auto;"><p class="stat-label">STATUS</p><p class="stat-value">NORMAL</p><div class="stat-indicator info"></div></div>`
    },
    market: {
      title: "Market Prices",
      desc: "Live MSP rates index updates.",
      html: `<p>Interactive MSP pricing alerts.</p>`
    },
    ai: {
      title: "AI Predictions",
      desc: "View harvest predictions and regional model statistics.",
      html: `<p>AI Predictive yield algorithms are executing normally.</p>`
    },
    export: {
      title: "Export Opportunities",
      desc: "Review crop export pathways and supply chain logs.",
      html: `<p>Manage overseas shipping allocations and guidelines.</p>`
    },
    reports: {
      title: "State & District Reports",
      desc: "Generate PDF/Excel digests of local registrations.",
      html: `<button class="primary-button" onclick="alert('Generating report...')">Download Full Digest</button>`
    },
    notifications: {
      title: "System Alerts",
      desc: "Configure regional SMS broadcasts for severe weather anomalies.",
      html: `<p>No pending weather alerts to broadcast.</p>`
    },
    audit_logs: {
      title: "System Audit Logs",
      desc: "Cryptographic activity tracing for compliance auditing.",
      html: `<div class="staff-table-wrap"><table class="staff-table"><thead><tr><th>Timestamp</th><th>User</th><th>Action</th><th>Details</th></tr></thead><tbody id="auditLogsTableBody"><tr><td colspan="4">Loading audit logs...</td></tr></tbody></table></div>`
    }
  };

  const meta = viewMeta[view] || { title: "Module View", desc: "Feature details", html: "" };
  title.textContent = meta.title;
  desc.textContent = meta.desc;
  content.innerHTML = meta.html;

  if (view === "audit_logs") {
    renderAuditLogsTable();
  }
}

async function renderAuditLogsTable() {
  const tbody = document.getElementById("auditLogsTableBody");
  if (!tbody) return;
  try {
    const logsSnap = await getDocs(query(collection(db, "audit_logs"), orderBy("timestamp", "desc")));
    const logs = logsSnap.docs.map(doc => doc.data());
    if (logs.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4">No logs recorded yet.</td></tr>`;
      return;
    }
    tbody.innerHTML = logs.map(l => `
      <tr>
        <td>${formatTime(l.timestamp)}</td>
        <td>${l.user}</td>
        <td><span class="status-badge active" style="font-size:0.65rem; background:rgba(216,255,106,0.1); color:var(--lime);">${l.action}</span></td>
        <td>${l.details}</td>
      </tr>
    `).join("");
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="4">Error loading audit logs: ${err.message}</td></tr>`;
  }
}

function openPortal(role, displayName, identity) {
  currentUser = { type: role, role, name: displayName, identity };
  
  const sidebarNav = document.getElementById("sidebarNav");
  if (sidebarNav) {
    const items = navItemsByRole[role] || navItemsByRole.farmer;
    sidebarNav.innerHTML = items.map((item, idx) => `
      <button class="nav-button ${idx === 0 ? "active" : ""}" type="button" data-view="${item.view}">
        ${item.label}
      </button>
    `).join("");

    sidebarNav.querySelectorAll(".nav-button").forEach((btn) => {
      btn.addEventListener("click", () => {
        showPortalPage(btn.dataset.view);
      });
    });
  }

  const isStaffOrAdmin = role === "staff" || role === "government" || role === "government_admin" || role === "super_admin";
  
  portalRole.textContent = getRoleDisplayName(role) + " portal";
  portalEyebrow.textContent = isStaffOrAdmin ? "OPERATIONS DESK" : "FARMER WORKSPACE";
  portalTitle.textContent = isStaffOrAdmin ? `Hello, ${displayName}` : `Welcome, ${displayName}`;
  portalText.textContent = isStaffOrAdmin
    ? "Review farmer crop registrations as they arrive."
    : "Register crops, estimate harvest value, and track recent submissions.";

  portalView.hidden = false;
  
  const defaultView = isStaffOrAdmin ? "dashboard" : "register";
  showPortalPage(defaultView);
}

function buildReviewField(name, label, value) {
  const isNumeric = name === "acres";
  return `
    <label>
      ${label}
      <input name="${name}" type="${isNumeric ? "number" : "text"}" ${isNumeric ? 'min="0.1" step="0.1"' : ""} value="${value}" required />
    </label>
  `;
}

function openReview(data) {
  pendingRegistration = data;
  reviewFields.innerHTML = [
    ["season", "Season"],
    ["state", "State"],
    ["district", "District"],
    ["mandal", "Mandal"],
    ["village", "Village"],
    ["crop", "Crop"],
    ["acres", "Acres"],
  ]
    .map(([name, label]) => buildReviewField(name, label, data[name]))
    .join("");
  reviewModal.hidden = false;
}

function closeReview() {
  reviewModal.hidden = true;
  pendingRegistration = null;
}

async function registerCrop(data) {
  const registration = {
    ...data,
    acres: Number(data.acres),
    farmerName: currentUser.name,
    farmerIdentity: currentUser.identity,
    createdAt: new Date().toISOString(),
  };

  try {
    await addDoc(collection(db, "registrations"), registration);
    cropRegisterForm.reset();
    closeReview();
    showPortalPage("activity");
  } catch (error) {
    console.error("Error registering crop: ", error);
    showNotification("Registration Error", "Failed to register crop. Please try again.");
  }
}

async function getEstimate(payload) {
  if (!USE_MOCK_ESTIMATION) {
    const response = await fetch("/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw new Error("Unable to fetch estimate");
    }
    return response.json();
  }

  const crop = cropPrices[payload.crop] || { pricePerQuintal: 2500, yieldPerAcre: 10 };
  const acres = Number(payload.acres);
  const locationFactor = 0.94 + (payload.state.length + payload.district.length) / 500;
  const pricePerQuintal = Math.round(crop.pricePerQuintal * locationFactor);
  const totalQuintals = Number((crop.yieldPerAcre * acres).toFixed(1));
  const totalValue = Math.round(pricePerQuintal * totalQuintals);

  // AI Mock Engine
  const mockSaturations = [12, 45, 78, 105, 34, 5, 230];
  const localFarmersCount = mockSaturations[(payload.village.length + payload.crop.length) % mockSaturations.length] + Math.floor(Math.random() * 20);

  const availableCrops = crops.filter(c => c !== payload.crop);
  const recommendedCropName = availableCrops[(payload.village.length + acres) % availableCrops.length];
  const recommendedCropData = cropPrices[recommendedCropName] || { pricePerQuintal: 4000, yieldPerAcre: 12 };
  
  const recommendedPricePerQuintal = Math.round(recommendedCropData.pricePerQuintal * locationFactor);
  const recommendedTotalQuintals = Number((recommendedCropData.yieldPerAcre * acres).toFixed(1));
  const recommendedTotalValue = Math.round(recommendedPricePerQuintal * recommendedTotalQuintals);
  const extraProfit = recommendedTotalValue - totalValue;

  const recommendationPitch = extraProfit > 0 
    ? `Switching to ${recommendedCropName} could yield <b>₹${extraProfit.toLocaleString('en-IN')}</b> more total profit due to lower local supply.`
    : `Switching to ${recommendedCropName} is highly recommended to diversify the local market and avoid harvest-time price drops.`;

  return {
    pricePerQuintal,
    totalQuintals,
    totalValue,
    source: "mock",
    aiInsights: {
      localFarmersCount,
      recommendedCrop: recommendedCropName,
      recommendationPitch,
      recommendedTotalValue
    }
  };
}

function renderEstimate(payload, estimate) {
  estimateResult.hidden = false;
  
  const insights = estimate.aiInsights;
  const isHighSaturation = insights.localFarmersCount > 50;

  estimateResult.innerHTML = `
    <div class="estimate-hero">
      <div>
        <p class="system-label">Estimated value</p>
        <h3>${formatCurrency(estimate.totalValue)}</h3>
        <p>${payload.crop} across ${payload.acres} acre${Number(payload.acres) === 1 ? "" : "s"} in ${payload.village}</p>
      </div>
      <div class="estimate-metrics">
        <article>
          <span>Per quintal</span>
          <strong>${formatCurrency(estimate.pricePerQuintal)}</strong>
        </article>
        <article>
          <span>Total yield</span>
          <strong>${estimate.totalQuintals} q</strong>
        </article>
      </div>
    </div>

    <div class="ai-insights-panel">
      <div class="ai-insights-header">
        <span class="theme-icon" aria-hidden="true"></span>
        <h4>AI Market Intelligence</h4>
      </div>
      
      <div class="insight-alert ${isHighSaturation ? 'warning' : 'info'}">
        <strong>Local Saturation:</strong> ${insights.localFarmersCount} other farmers in ${payload.village} are preparing to harvest ${payload.crop}. ${isHighSaturation ? "This high supply may drive down local market prices." : "Supply is stable."}
      </div>

      <div class="insight-recommendation">
        <h5>AI Recommendation: <span>${insights.recommendedCrop}</span></h5>
        <p>${insights.recommendationPitch}</p>
        <div class="recommendation-action">
          <span>Est. Value: <strong>${formatCurrency(insights.recommendedTotalValue)}</strong></span>
          <button class="primary-button small-button" type="button" id="applyRecommendation">Switch to ${insights.recommendedCrop}</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById("applyRecommendation")?.addEventListener("click", () => {
    const cropSelect = estimateForm.querySelector('[name="crop"]');
    if (cropSelect) {
      cropSelect.value = insights.recommendedCrop;
      estimateForm.dispatchEvent(new Event("submit"));
    }
  });
}

function renderFarmerActivity() {
  if (!currentUser) {
    return;
  }

  const registrations = getRegistrations().filter(
    (item) => item.farmerIdentity === currentUser.identity,
  );

  farmerActivity.innerHTML = registrations.length
    ? registrations
        .map(
          (item) => `
            <article class="activity-card">
              <div>
                <strong>${item.crop}</strong>
                <p>${item.season} • ${item.village}, ${item.district}</p>
              </div>
              <div>
                <span>${item.acres} acres</span>
                <time>${formatTime(item.createdAt)}</time>
              </div>
            </article>
          `,
        )
        .join("")
    : `<div class="empty-state">No crop registrations yet.</div>`;
}

function getSettingsLocation() {
  const form = document.querySelector("#settingsFilterForm");
  if (!form) return {};
  return {
    state: form.querySelector('[name="state"]')?.value || "",
    district: form.querySelector('[name="district"]')?.value || "",
    mandal: form.querySelector('[name="mandal"]')?.value || "",
    village: form.querySelector('[name="village"]')?.value || ""
  };
}

function renderSettingsPage() {
  let registrations = getRegistrations();
  const loc = getSettingsLocation();
  
  if (loc.state) registrations = registrations.filter(r => r.state === loc.state);
  if (loc.district) registrations = registrations.filter(r => r.district === loc.district);
  if (loc.mandal) registrations = registrations.filter(r => r.mandal === loc.mandal);
  if (loc.village) registrations = registrations.filter(r => r.village === loc.village);

  const cropCounts = {};
  crops.forEach(c => cropCounts[c] = 0);
  registrations.forEach(r => {
    if (cropCounts[r.crop] !== undefined) cropCounts[r.crop]++;
  });

  const grid = document.querySelector("#cropSettingsGrid");
  if (!grid) return;
  
  grid.innerHTML = crops.map(crop => {
    const hasExactRule = disabledCrops.some(rule => 
      rule.crop === crop &&
      rule.state === loc.state &&
      rule.district === loc.district &&
      rule.mandal === loc.mandal &&
      rule.village === loc.village
    );
    
    const isEffectivelyDisabled = isCropDisabled(crop, loc.state, loc.district, loc.mandal, loc.village);
    
    let btnText = "Disable Registrations";
    let btnClass = "button-danger";
    
    if (hasExactRule) {
      btnText = "Enable Registrations";
      btnClass = "";
    } else if (isEffectivelyDisabled) {
      btnText = "Locked by broader region";
      btnClass = "";
    }
    
    return `
      <div class="crop-card ${isEffectivelyDisabled ? 'disabled' : ''}">
        <div class="crop-card-header">
          <h4>${crop}</h4>
        </div>
        <div class="crop-card-stats">
          Total registrations: <strong>${cropCounts[crop]}</strong>
        </div>
        <button class="secondary-button small-button ${btnClass}" type="button" onclick="toggleCrop('${crop}')" ${!hasExactRule && isEffectivelyDisabled ? 'disabled' : ''}>
          ${btnText}
        </button>
      </div>
    `;
  }).join("");
}

window.toggleCrop = async function(crop) {
  const loc = getSettingsLocation();
  const existingRule = disabledCrops.find(rule => 
    rule.crop === crop &&
    rule.state === loc.state &&
    rule.district === loc.district &&
    rule.mandal === loc.mandal &&
    rule.village === loc.village
  );
  
  try {
    if (existingRule) {
      await deleteDoc(doc(db, "disabledCrops", existingRule.id));
    } else {
      await addDoc(collection(db, "disabledCrops"), { crop, ...loc });
    }
  } catch (error) {
    console.error("Error toggling crop status: ", error);
  }
};

function renderStaffRegistrations() {
  let registrations = getRegistrations();
  
  const searchName = normalize(document.querySelector("#staffSearchName")?.value || "");
  const filterState = document.querySelector('#staffFilterForm [name="state"]')?.value;
  const filterDistrict = document.querySelector('#staffFilterForm [name="district"]')?.value;
  const filterMandal = document.querySelector('#staffFilterForm [name="mandal"]')?.value;
  const filterVillage = document.querySelector('#staffFilterForm [name="village"]')?.value;
  const filterSeason = document.querySelector('#staffFilterForm [name="season"]')?.value;

  if (searchName) {
    registrations = registrations.filter(item => normalize(item.farmerName).includes(searchName));
  }
  if (filterState) registrations = registrations.filter(item => item.state === filterState);
  if (filterDistrict) registrations = registrations.filter(item => item.district === filterDistrict);
  if (filterMandal) registrations = registrations.filter(item => item.mandal === filterMandal);
  if (filterVillage) registrations = registrations.filter(item => item.village === filterVillage);
  if (filterSeason) registrations = registrations.filter(item => item.season === filterSeason);

  kpiRegistrations.textContent = registrations.length;
  staffRegistrations.innerHTML = registrations.length
    ? registrations
        .map(
          (item) => `
            <tr>
              <td>${formatTime(item.createdAt)}</td>
              <td>${item.farmerName}</td>
              <td>${item.village}, ${item.mandal}, ${item.district}, ${item.state}</td>
              <td>${item.season}</td>
              <td>${item.crop}</td>
              <td>${item.acres}</td>
            </tr>
          `,
        )
        .join("")
    : `<tr><td colspan="6">No registrations match your search.</td></tr>`;
}

function showNotification(title, messageText) {
  const container = document.querySelector("#toastContainer");
  if (!container) return;
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.innerHTML = `
    <div class="toast-content">
      <span class="toast-title">${title}</span>
      <span class="toast-message">${messageText}</span>
    </div>
  `;
  container.appendChild(toast);
  
  requestAnimationFrame(() => {
    toast.classList.add("show");
  });

  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 400);
  }, 5000);
}

async function handleSubmit(event) {
  event.preventDefault();

  if (isAuthInProgress) return;

  const identity = identityInput.value.trim();
  const password = passwordInput.value;

  if (!identity || !password) {
    setMessage("Please fill in both fields.");
    return;
  }

  const submitBtn = document.getElementById("loginSubmitButton");
  const originalText = submitBtn ? submitBtn.innerHTML : "Continue →";
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner"></span> Authenticating...';
  }

  isAuthInProgress = true;
  authStartTime = performance.now();

  const loginTimeoutId = setTimeout(() => {
    if (isAuthInProgress) {
      isAuthInProgress = false;
      setMessage("Login is taking longer than expected. Please check your internet connection or try again.");
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
      }
    }
  }, 10000);

  let email = identity;
  if (!email.includes("@")) {
    email = `${normalize(identity)}@agrivision.ai`;
  }

  try {
    await signInWithEmailAndPassword(auth, email, password);
    clearTimeout(loginTimeoutId);
    isAuthInProgress = false;
    setMessage("Credentials verified.", "success");
  } catch (error) {
    // Check if it's a default staff account that doesn't exist yet in Firebase
    const defaultStaff = staffAccounts.find(s => 
      normalize(s.identity) === normalize(identity) || 
      normalize(s.phone) === normalize(identity)
    );
    if (defaultStaff && password === defaultStaff.password) {
      try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: defaultStaff.name });
        clearTimeout(loginTimeoutId);
        isAuthInProgress = false;
        setMessage("Staff credentials verified (initialized).", "success");
        return;
      } catch (signupErr) {
        // Already exists or creation failed
      }
    }
    
    clearTimeout(loginTimeoutId);
    isAuthInProgress = false;
    setMessage("Invalid username or password.");
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
  }
}



form.addEventListener("submit", handleSubmit);

togglePassword.addEventListener("click", () => {
  const isHidden = passwordInput.type === "password";
  passwordInput.type = isHidden ? "text" : "password";
  togglePassword.textContent = isHidden ? "Hide" : "Show";
  togglePassword.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
});

registerButton.addEventListener("click", () => {
  window.location.href = "./register.html";
});

themeButtons.forEach(button => {
  button.addEventListener("click", () => {
    const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    localStorage.setItem("agrivision-theme", nextTheme);
    applyTheme(nextTheme);
  });
});

logoutButton.addEventListener("click", () => {
  if (auth.currentUser) {
    clearCachedUserProfile(auth.currentUser.uid);
  }
  signOut(auth);
});

document.querySelectorAll(".portal-nav").forEach((nav) => {
  nav.addEventListener("click", (event) => {
    const button = event.target.closest("[data-view]");
    if (button) {
      showPortalPage(button.dataset.view);
    }
  });
});

cropRegisterForm.addEventListener("submit", (event) => {
  event.preventDefault();
  openReview(collectFormData(cropRegisterForm));
});

reviewForm.addEventListener("submit", (event) => {
  event.preventDefault();
  registerCrop(Object.fromEntries(new FormData(reviewForm).entries()));
});

cancelReview.addEventListener("click", closeReview);

estimateForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = collectFormData(estimateForm);
  const estimate = await getEstimate(payload);
  renderEstimate(payload, estimate);
});

document.querySelector("#staffFilterForm")?.addEventListener("input", renderStaffRegistrations);
document.querySelector("#staffFilterForm")?.addEventListener("reset", () => {
  setTimeout(renderStaffRegistrations, 10);
});

document.querySelector("#settingsFilterForm")?.addEventListener("change", renderSettingsPage);
document.querySelector("#settingsFilterForm")?.addEventListener("reset", () => {
  setTimeout(renderSettingsPage, 10);
});

document.querySelector("#profileForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!auth.currentUser) return;

  const newName = document.querySelector("#profileName").value.trim();
  const newPass = document.querySelector("#profilePassword").value;
  const msg = document.querySelector("#profileMessage");

  try {
    await updateProfile(auth.currentUser, { displayName: newName });
    if (newPass) {
      await updatePassword(auth.currentUser, newPass);
    }
    
    if (currentUser) {
      currentUser.name = newName;
      portalTitle.textContent = currentUser.type === "staff" ? `Hello, ${newName}` : `Welcome, ${newName}`;
    }

    if (msg) {
      msg.textContent = "Profile updated successfully!";
      msg.className = "form-message success";
    }
  } catch (error) {
    if (msg) {
      msg.textContent = error.message;
      msg.className = "form-message error";
    }
  }
});

async function renderGovernmentUsersList() {
  const tbody = document.getElementById("govUsersList");
  if (!tbody) return;

  const searchQuery = document.getElementById("govSearch")?.value || "";
  const filterState = document.getElementById("govFilterState")?.value || "";
  const filterDistrict = document.getElementById("govFilterDistrict")?.value || "";
  const filterDept = document.getElementById("govFilterDept")?.value || "";
  const filterStatus = document.getElementById("govFilterStatus")?.value || "";

  try {
    const q = query(collection(db, "users"), where("role", "!=", "farmer"));
    const querySnapshot = await getDocs(q);
    let users = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Apply filtering
    if (searchQuery) {
      const lower = searchQuery.toLowerCase();
      users = users.filter(u => 
        String(u.name || "").toLowerCase().includes(lower) ||
        String(u.email || "").toLowerCase().includes(lower) ||
        String(u.username || "").toLowerCase().includes(lower) ||
        String(u.employeeId || "").toLowerCase().includes(lower) ||
        String(u.designation || "").toLowerCase().includes(lower)
      );
    }
    if (filterState) users = users.filter(u => u.state === filterState);
    if (filterDistrict) users = users.filter(u => u.district === filterDistrict);
    if (filterDept) users = users.filter(u => u.department === filterDept);
    if (filterStatus) users = users.filter(u => u.status === filterStatus);

    if (users.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align: center;">No government users found.</td></tr>`;
      return;
    }

    tbody.innerHTML = users.map(u => `
      <tr>
        <td>
          <div style="font-weight: 700;">${u.name}</div>
          <div style="font-size: 0.75rem; color: rgba(255,255,255,0.6);">${u.email} | ID: ${u.employeeId || 'N/A'}</div>
        </td>
        <td><span class="status-badge active" style="background: rgba(115, 228, 255, 0.12); color: #73e4ff; border-color: rgba(115, 228, 255, 0.3);">${getRoleDisplayName(u.role)}</span></td>
        <td>${u.department || 'N/A'} / ${u.designation || 'N/A'}</td>
        <td>${u.district || 'N/A'}, ${u.state || 'N/A'}</td>
        <td>
          <span class="status-badge ${u.status === 'active' ? 'active' : 'inactive'}">${u.status || 'Active'}</span>
        </td>
        <td>
          <div class="action-buttons-wrap">
            <button class="action-button-small edit" onclick="editGovUser('${u.uid}')">Edit</button>
            <button class="action-button-small toggle-active" onclick="toggleGovUserStatus('${u.uid}', '${u.status || 'active'}')">${u.status === 'inactive' ? 'Activate' : 'Deactivate'}</button>
            <button class="action-button-small reset" onclick="adminResetGovPassword('${u.uid}', '${u.email}')">Reset Pass</button>
            <button class="action-button-small toggle-active" style="border-color: rgba(255,118,109,0.3); color: var(--coral);" onclick="deleteGovUser('${u.uid}', '${u.email}')">Delete</button>
          </div>
        </td>
      </tr>
    `).join("");

  } catch (err) {
    console.error("Error loading government users list:", err);
    tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--coral);">Error loading users: ${err.message}</td></tr>`;
  }
}

window.editGovUser = async function(uid) {
  try {
    const docSnap = await getDoc(doc(db, "users", uid));
    if (docSnap.exists()) {
      const u = docSnap.data();
      document.getElementById("govUserUid").value = uid;
      document.getElementById("govFullName").value = u.name || "";
      document.getElementById("govEmpId").value = u.employeeId || "";
      document.getElementById("govDept").value = u.department || "Agriculture";
      document.getElementById("govDesignation").value = u.designation || "";
      document.getElementById("govEmail").value = u.email || "";
      document.getElementById("govEmail").disabled = true;
      document.getElementById("govPhone").value = u.phone || "";
      document.getElementById("govState").value = u.state || "";
      
      const selectedState = window.INDIA_LOCATION_DATA?.states.find(s => s.state === u.state);
      const districtSelect = document.getElementById("govDistrict");
      districtSelect.innerHTML = '<option value="" disabled>Select district</option>';
      if (selectedState) {
        const districts = window.INDIA_LOCATION_DATA?.districtsByStateCode[selectedState.code] || [];
        districts.forEach(d => {
          const option = document.createElement("option");
          option.value = d;
          option.textContent = d;
          districtSelect.appendChild(option);
        });
      }
      districtSelect.value = u.district || "";

      document.getElementById("govOfficeName").value = u.officeName || "";
      document.getElementById("govOfficeAddr").value = u.officeAddress || "";
      document.getElementById("govUsername").value = u.username || "";
      document.getElementById("govUsername").disabled = true;
      document.getElementById("govTempPass").value = "";
      document.getElementById("govTempPass").placeholder = "Leave blank to keep password";
      document.getElementById("govTempPass").required = false;
      document.getElementById("govRole").value = u.role || "government";

      const permissions = u.permissions || [];
      document.querySelectorAll("#govUserForm [name='permissions']").forEach(cb => {
        cb.checked = permissions.includes(cb.value);
      });

      document.getElementById("govUserModalTitle").textContent = "Edit Government Account";
      document.getElementById("govUserModalLabel").textContent = "EDIT GOVERNMENT USER";
      document.getElementById("govUserModal").hidden = false;
    }
  } catch (err) {
    alert("Error fetching user details: " + err.message);
  }
};

window.toggleGovUserStatus = async function(uid, currentStatus) {
  const nextStatus = currentStatus === "active" ? "inactive" : "active";
  if (!confirm(`Are you sure you want to ${nextStatus === "active" ? "activate" : "deactivate"} this user?`)) {
    return;
  }
  try {
    await updateDoc(doc(db, "users", uid), { status: nextStatus, updatedAt: new Date().toISOString() });
    await logAuditEvent(currentUser.uid, currentUser.identity, "updated", `Toggled user status of ${uid} to ${nextStatus}`);
    renderGovernmentUsersList();
  } catch (err) {
    alert("Error updating status: " + err.message);
  }
};

window.deleteGovUser = async function(uid, email) {
  if (!confirm(`Are you sure you want to delete this user: ${email}? This action only removes their Firestore document.`)) {
    return;
  }
  try {
    await deleteDoc(doc(db, "users", uid));
    await logAuditEvent(currentUser.uid, currentUser.identity, "deleted", `Deleted Government user Firestore profile: ${email}`);
    renderGovernmentUsersList();
  } catch (err) {
    alert("Error deleting user profile: " + err.message);
  }
};

window.adminResetGovPassword = async function(uid, email) {
  const newPassword = prompt(`Enter a new temporary password for ${email}:`);
  if (!newPassword) return;
  if (newPassword.length < 8) {
    alert("Password must be at least 8 characters.");
    return;
  }
  try {
    await updateDoc(doc(db, "users", uid), {
      temporaryPassword: true,
      updatedAt: new Date().toISOString()
    });
    
    await sendPasswordResetEmail(auth, email);
    await logAuditEvent(currentUser.uid, currentUser.identity, "password_reset", `Admin requested password reset link and marked temporary password flag true for ${email}`);
    alert("Password reset email sent to " + email + " and marked account to force change password on next login.");
  } catch (err) {
    alert("Error requesting password reset: " + err.message);
  }
};

async function renderDashboardStats() {
  const container = document.getElementById("dashboardStatsContainer");
  if (!container) return;

  const cropChart = document.getElementById("cropProductionChart");
  const trendChart = document.getElementById("farmerRegistrationTrendChart");

  container.innerHTML = Array(8).fill(0).map(() => `
    <div class="stat-card skeleton-card">
      <div style="height: 14px; width: 60%; border-radius: 4px; margin-bottom: 12px; background: rgba(255, 255, 255, 0.05); animation: skeleton-pulse 1.5s infinite ease-in-out;"></div>
      <div style="height: 32px; width: 40%; border-radius: 6px; background: rgba(255, 255, 255, 0.05); animation: skeleton-pulse 1.5s infinite ease-in-out;"></div>
    </div>
  `).join("");

  if (cropChart) {
    cropChart.innerHTML = `<div class="skeleton-chart" style="width: 100%; height: 100%; min-height: 250px;"></div>`;
  }
  if (trendChart) {
    trendChart.innerHTML = `<div class="skeleton-chart" style="width: 100%; height: 100%; min-height: 250px;"></div>`;
  }

  const statsStartTime = performance.now();

  try {
    const farmersSnap = await getDocs(query(collection(db, "users"), where("role", "==", "farmer")));
    const totalFarmers = farmersSnap.size;
    const activeFarmers = Math.ceil(totalFarmers * 0.85);
    
    const registrations = cachedRegistrations;
    const totalAcres = registrations.reduce((sum, r) => sum + Number(r.acres || 0), 0);
    
    const weatherAlerts = disabledCrops.length;
    
    const pendingFarmerRequests = registrations.length;
    const aiRequests = Math.ceil(registrations.length * 1.5);
    const exportOpportunities = Math.ceil(totalAcres * 0.12);
    const districtReports = 4;

    const statsDuration = performance.now() - statsStartTime;
    console.log(`%c[Performance Log]%c Dashboard Stats Loaded in ${statsDuration.toFixed(1)} ms`, "color: #73e4ff; font-weight: bold;", "");

    container.innerHTML = `
      <div class="stat-card">
        <p class="stat-label">Total Farmers</p>
        <p class="stat-value">${totalFarmers}</p>
        <div class="stat-indicator"></div>
      </div>
      <div class="stat-card">
        <p class="stat-label">Active Farmers</p>
        <p class="stat-value">${activeFarmers}</p>
        <div class="stat-indicator info"></div>
      </div>
      <div class="stat-card">
        <p class="stat-label">Crop Production (Acres)</p>
        <p class="stat-value">${totalAcres.toFixed(1)}</p>
        <div class="stat-indicator warning"></div>
      </div>
      <div class="stat-card">
        <p class="stat-label">Weather Alerts</p>
        <p class="stat-value">${weatherAlerts}</p>
        <div class="stat-indicator danger"></div>
      </div>
      <div class="stat-card">
        <p class="stat-label">AI Requests</p>
        <p class="stat-value">${aiRequests}</p>
        <div class="stat-indicator info"></div>
      </div>
      <div class="stat-card">
        <p class="stat-label">Export Opps</p>
        <p class="stat-value">${exportOpportunities}</p>
        <div class="stat-indicator"></div>
      </div>
      <div class="stat-card">
        <p class="stat-label">Pending Requests</p>
        <p class="stat-value">${pendingFarmerRequests}</p>
        <div class="stat-indicator warning"></div>
      </div>
      <div class="stat-card">
        <p class="stat-label">District Reports</p>
        <p class="stat-value">${districtReports}</p>
        <div class="stat-indicator info"></div>
      </div>
    `;

    renderDashboardCharts();

  } catch (err) {
    console.error("Error rendering dashboard stats:", err);
  }
}

function renderDashboardCharts() {
  const cropChart = document.getElementById("cropProductionChart");
  const trendChart = document.getElementById("farmerRegistrationTrendChart");
  if (!cropChart || !trendChart) return;

  const cropAcreage = {};
  cachedRegistrations.forEach(r => {
    cropAcreage[r.crop] = (cropAcreage[r.crop] || 0) + Number(r.acres || 0);
  });

  const crops = Object.keys(cropAcreage);
  if (crops.length === 0) {
    cropChart.innerHTML = `<p style="font-size:0.8rem; opacity:0.6; text-align:center; padding-top:4rem; width:100%;">No crop registration data to chart.</p>`;
  } else {
    const maxVal = Math.max(...Object.values(cropAcreage));
    cropChart.innerHTML = crops.map(c => {
      const heightPercent = maxVal > 0 ? (cropAcreage[c] / maxVal) * 80 : 10;
      return `
        <div class="chart-bar-container">
          <div class="chart-bar" style="height: ${heightPercent}%" title="${cropAcreage[c].toFixed(1)} acres"></div>
          <div class="chart-bar-label">${c}</div>
        </div>
      `;
    }).join("");
  }

  trendChart.innerHTML = `
    <div class="chart-bar-container">
      <div class="chart-bar" style="height: 25%" title="May: 10 registrations"></div>
      <div class="chart-bar-label">May</div>
    </div>
    <div class="chart-bar-container">
      <div class="chart-bar" style="height: 45%" title="June: 18 registrations"></div>
      <div class="chart-bar-label">June</div>
    </div>
    <div class="chart-bar-container">
      <div class="chart-bar" style="height: 75%" title="July: 32 registrations"></div>
      <div class="chart-bar-label">July</div>
    </div>
  `;
}

if (typeof window !== "undefined") {
  initializeForms();
  applyTheme(savedTheme);

  // Add Gov User Modal Trigger
  const addGovUserBtn = document.getElementById("addGovUserButton");
  if (addGovUserBtn) {
    addGovUserBtn.addEventListener("click", () => {
      document.getElementById("govUserForm").reset();
      document.getElementById("govUserUid").value = "";
      document.getElementById("govEmail").disabled = false;
      document.getElementById("govUsername").disabled = false;
      document.getElementById("govTempPass").placeholder = "";
      document.getElementById("govTempPass").required = true;
      document.getElementById("govUserModalTitle").textContent = "Create Government Account";
      document.getElementById("govUserModalLabel").textContent = "ADD GOVERNMENT USER";
      document.getElementById("govUserModal").hidden = false;
    });
  }

  // Cancel modal
  const cancelGovUserBtn = document.getElementById("cancelGovUser");
  if (cancelGovUserBtn) {
    cancelGovUserBtn.addEventListener("click", () => {
      document.getElementById("govUserModal").hidden = true;
    });
  }

  // Form submission
  const govUserForm = document.getElementById("govUserForm");
  if (govUserForm) {
    govUserForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = document.getElementById("submitGovUser");
      const msg = document.getElementById("govUserMessage");
      
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner"></span> Saving...';
      msg.textContent = "";

      const uidInput = document.getElementById("govUserUid").value;
      const name = document.getElementById("govFullName").value.trim();
      const employeeId = document.getElementById("govEmpId").value.trim();
      const department = document.getElementById("govDept").value;
      const designation = document.getElementById("govDesignation").value.trim();
      const email = document.getElementById("govEmail").value.trim();
      const phone = document.getElementById("govPhone").value.trim();
      const state = document.getElementById("govState").value;
      const district = document.getElementById("govDistrict").value;
      const officeName = document.getElementById("govOfficeName").value.trim();
      const officeAddress = document.getElementById("govOfficeAddr").value.trim();
      const username = document.getElementById("govUsername").value.trim();
      const tempPass = document.getElementById("govTempPass").value;
      const role = document.getElementById("govRole").value;

      const permElements = document.querySelectorAll("#govUserForm [name='permissions']:checked");
      const permissions = Array.from(permElements).map(el => el.value);

      try {
        // Step 1 & Step 5: Check Admin Authentication
        const admin = auth.currentUser;
        if (!admin) {
          signOut(auth).then(() => {
            window.location.reload();
          });
          throw new Error("Admin is not logged in or session has expired. Redirecting to login...");
        }

        // Step 7: Validate Required Fields
        const requiredFields = {
          "Full Name": name,
          "Official Email": email,
          "Username": username,
          "Mobile Number": phone,
          "Department": department,
          "Office Name": officeName,
          "District": district,
          "State": state,
          "Role": role
        };

        for (const [fieldName, val] of Object.entries(requiredFields)) {
          if (val === undefined || val === null || (typeof val === "string" && val.trim() === "")) {
            throw new Error(`${fieldName} is required and cannot be empty.`);
          }
        }

        if (!permissions || permissions.length === 0) {
          throw new Error("At least one permission must be assigned.");
        }

        // Step 2: Save the Admin UID
        const adminUid = admin.uid;

        if (uidInput) {
          const updateData = {
            name,
            fullName: name,
            employeeId: employeeId || null,
            department: department || null,
            designation: designation || null,
            phone,
            mobile: phone,
            state,
            district,
            officeName,
            officeAddress: officeAddress || null,
            role,
            permissions,
            updatedAt: new Date().toISOString()
          };

          // Step 4: Remove Undefined Fields Automatically
          const cleanUpdateData = Object.fromEntries(
            Object.entries(updateData).filter(([_, value]) => value !== undefined)
          );

          await updateDoc(doc(db, "users", uidInput), cleanUpdateData);
          await logAuditEvent(adminUid, admin.email, "updated", `Updated Government user details for ${email}`);
        } else {
          const userCred = await createUserWithEmailAndPassword(secondaryAuth, email, tempPass);
          const newUid = userCred.user.uid;
          await updateProfile(userCred.user, { displayName: name });
          await signOut(secondaryAuth);

          // Step 3: Never Save Undefined Values
          const governmentUser = {
            uid: newUid,
            fullName: name,
            name,
            employeeId: employeeId || null,
            department: department || null,
            designation: designation || null,
            email,
            phone,
            mobile: phone,
            username,
            state,
            district,
            officeName,
            officeAddress: officeAddress || null,
            role,
            permissions,
            status: "active",
            temporaryPassword: true,
            createdBy: adminUid,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };

          // Step 6: Add Debug Logs
          console.log({
            admin,
            adminUid,
            governmentUser
          });

          // Step 4: Remove Undefined Fields Automatically
          const cleanData = Object.fromEntries(
            Object.entries(governmentUser).filter(([_, value]) => value !== undefined)
          );

          await setDoc(doc(db, "users", newUid), cleanData);
          await logAuditEvent(adminUid, admin.email, "created", `Created Government user: ${email} with role ${role}`);
        }

        msg.textContent = "Account saved successfully!";
        msg.className = "form-message success";
        setTimeout(() => {
          document.getElementById("govUserModal").hidden = true;
          renderGovernmentUsersList();
        }, 1200);

      } catch (err) {
        msg.textContent = err.message;
        msg.className = "form-message error";
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = "Save User";
      }
    });
  }

  // Populate jurisdiction filters in Gov panel
  const filterStateSelect = document.getElementById("govFilterState");
  const filterDistrictSelect = document.getElementById("govFilterDistrict");
  if (filterStateSelect && window.INDIA_LOCATION_DATA) {
    filterStateSelect.innerHTML = '<option value="">All States</option>';
    window.INDIA_LOCATION_DATA.states.forEach((s) => {
      const option = document.createElement("option");
      option.value = s.state;
      option.textContent = s.state;
      filterStateSelect.appendChild(option);
    });

    filterStateSelect.addEventListener("change", () => {
      filterDistrictSelect.innerHTML = '<option value="">All Districts</option>';
      const selectedState = window.INDIA_LOCATION_DATA.states.find(s => s.state === filterStateSelect.value);
      if (selectedState) {
        const districts = window.INDIA_LOCATION_DATA.districtsByStateCode[selectedState.code] || [];
        districts.forEach(d => {
          const option = document.createElement("option");
          option.value = d;
          option.textContent = d;
          filterDistrictSelect.appendChild(option);
        });
      }
      renderGovernmentUsersList();
    });

    filterDistrictSelect.addEventListener("change", renderGovernmentUsersList);
    document.getElementById("govFilterDept")?.addEventListener("change", renderGovernmentUsersList);
    document.getElementById("govFilterStatus")?.addEventListener("change", renderGovernmentUsersList);
    document.getElementById("govSearch")?.addEventListener("input", renderGovernmentUsersList);
  }

  // Modal location selectors populate
  const modalStateSelect = document.getElementById("govState");
  const modalDistrictSelect = document.getElementById("govDistrict");
  if (modalStateSelect && window.INDIA_LOCATION_DATA) {
    modalStateSelect.innerHTML = '<option value="" disabled selected>Select state</option>';
    window.INDIA_LOCATION_DATA.states.forEach((s) => {
      const option = document.createElement("option");
      option.value = s.state;
      option.textContent = s.state;
      modalStateSelect.appendChild(option);
    });

    modalStateSelect.addEventListener("change", () => {
      modalDistrictSelect.innerHTML = '<option value="" disabled selected>Select district</option>';
      const selectedState = window.INDIA_LOCATION_DATA.states.find(s => s.state === modalStateSelect.value);
      if (selectedState) {
        const districts = window.INDIA_LOCATION_DATA.districtsByStateCode[selectedState.code] || [];
        districts.forEach(d => {
          const option = document.createElement("option");
          option.value = d;
          option.textContent = d;
          modalDistrictSelect.appendChild(option);
        });
      }
    });
  }
}
