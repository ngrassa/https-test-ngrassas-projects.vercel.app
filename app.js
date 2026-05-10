import { api } from "./api.js";

/* Simple selectors */
const $ = s => document.querySelector(s);
const $all = s => Array.from(document.querySelectorAll(s));

/* Elements */
const themeToggle = $("#themeToggle");
const authModal = $("#authModal");
const authWrap = $("#authWrap");
const tabLogin = $("#tabLogin"), tabSignup = $("#tabSignup");
const authViews = { 
    get loginView() { return $("#loginView"); }, 
    get signupView() { return $("#signupView"); } 
};

const historyEl = $("#history");
const newMailBtn = $("#newMailBtn");
const composerForm = $("#composerForm");
const promptInput = $("#promptInput");
const generateBtn = $("#generateBtn");
const regenerateBtn = $("#regenerateBtn");
const generatedEl = $("#generated");
const copyBtn = $("#copyBtn");
const downloadBtn = $("#downloadBtn");
const saveBtn = $("#saveBtn");
const clearBtn = $("#clearBtn");
const creditDisplay = $("#creditDisplay");
const upgradeBtn = $("#upgradeBtn");
const mainTitle = $("#mainTitle");
const toast = $("#toast");
const pricingLinks = $all('[data-route]');

/* State */
window._mails = JSON.parse(localStorage.getItem("smartmail_mails") || "[]");
window._users = api._fakeUsers;
let currentUser = api.currentUser();

/* Init */
init();

async function init() {
    bindUI();
    
    // Load signature
    const savedSig = localStorage.getItem("smartmail_signature");
    if (savedSig) $("#signatureInput").value = savedSig;
    
    const user = await api.initAuth(); // Initialize Supabase session
    if (user) {
        updateProfileUI();
    }
    
    renderHistory();
    updateAuthUI();
    if (window._mails && window._mails.length) openMail(window._mails[0].id);
    animateIntro();
}

async function updateProfileUI() {
    try {
        const profile = await api.getProfile();
        if (profile) {
            if (profile.is_pro) {
                creditDisplay.textContent = "Unlimited (Pro)";
                creditDisplay.style.color = "var(--accent-color)";
                generateBtn.disabled = false;
            } else {
                creditDisplay.textContent = profile.credits;
                if (profile.credits <= 0) {
                    creditDisplay.style.color = "red";
                    generateBtn.disabled = true;
                    showToast("Out of credits. Please upgrade.");
                }
            }
        }
    } catch (e) {
        console.error("Failed to load profile", e);
    }
}

/* UI bindings */
function bindUI() {
    themeToggle.addEventListener("click", toggleTheme);

    // Event delegation for auth buttons inside authWrap
    authWrap.addEventListener("click", (e) => {
        if (e.target.id === "loginBtn") openAuth("login");
        if (e.target.id === "signupBtn") openAuth("signup");
        if (e.target.id === "logoutBtn") {
            e.stopPropagation();
            (async () => {
                await api.logout();
                currentUser = null;
                if (creditDisplay) { creditDisplay.textContent = "--"; creditDisplay.style.color = ""; }
                updateAuthUI();
                showToast("Logged out");
            })();
        }
    });

    tabLogin.addEventListener("click", () => switchAuthTab("login"));
    tabSignup.addEventListener("click", () => switchAuthTab("signup"));

    const lForm = $("#loginForm");
    if (lForm) {
        lForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const email = $("#loginEmail").value;
            const password = $("#loginPassword").value;
            try {
                await api.login({ email, password });
                currentUser = api.currentUser();
                updateAuthUI();
                closeAuth();
                showToast("Logged in");
            } catch (err) {
                showToast(err.message || "Login failed");
            }
        });
    }

    const sForm = $("#signupForm");
    if (sForm) {
        sForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const name = $("#suName").value;
            const email = $("#suEmail").value;
            const password = $("#suPassword").value;
            try {
                await api.signup({ name, email, password });
                currentUser = api.currentUser();
                updateAuthUI();
                closeAuth();
                showToast("Account created");
            } catch (err) {
                showToast(err.message || "Signup failed");
            }
        });
    }

    document.addEventListener("click", (e) => {
        if (e.target.matches(".convCard")) {
            openMail(e.target.dataset.id);
        }
    });

    newMailBtn.addEventListener("click", () => {
        createMail();
    });

    composerForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        await generateEmail();
    });

    regenerateBtn.addEventListener("click", generateEmail);

    copyBtn.addEventListener("click", async () => {
        await navigator.clipboard.writeText(generatedEl.textContent || "");
        showToast("Copied to clipboard");
    });

    downloadBtn.addEventListener("click", () => {
        const text = generatedEl.textContent || "";
        if (!text) return;
        const blob = new Blob([text], { type: "text/plain" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "SmartMail_Email.txt";
        a.click();
        showToast("Downloaded as text");
    });

    // Signature auto-save
    $("#signatureInput").addEventListener("input", (e) => {
        localStorage.setItem("smartmail_signature", e.target.value);
    });

    // Templates
    $all(".templateBtn").forEach(btn => {
        btn.addEventListener("click", () => {
            $("#subject").value = btn.dataset.subject;
            promptInput.value = btn.dataset.prompt;
            showToast("Template loaded");
        });
    });

    if (upgradeBtn) {
        upgradeBtn.addEventListener("click", async () => {
            try {
                upgradeBtn.textContent = "Loading...";
                upgradeBtn.disabled = true;
                await api.checkout();
            } catch (e) {
                showToast(e.message);
                upgradeBtn.textContent = "Upgrade to Pro";
                upgradeBtn.disabled = false;
                if (e.message.includes("logged in")) {
                    openAuth("login");
                }
            }
        });
    }

    saveBtn.addEventListener("click", () => {
        saveCurrentToHistory();
        showToast("Saved to history");
    });

    clearBtn.addEventListener("click", () => {
        $("#subject").value = "";
        promptInput.value = "";
        generatedEl.textContent = "";
    });

    pricingLinks.forEach(a => {
        a.addEventListener("click", (e) => {
            e.preventDefault();
            const route = a.dataset.route;
            document.querySelectorAll('.nav-links a').forEach(x => x.classList.remove('active'));
            a.classList.add('active');
            // simple scroll/focus: pricing panel
            if (route === "pricing") {
                $("#pricingPanel").scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        });
    });
}

/* Auth helpers */
function openAuth(tab = "login") {
    authModal.classList.remove("hidden");
    switchAuthTab(tab);
}

function closeAuth() {
    authModal.classList.add("hidden");
}

function switchAuthTab(tab) {
    const isLogin = tab === "login";
    tabLogin.classList.toggle("active", isLogin);
    tabSignup.classList.toggle("active", !isLogin);
    authViews.loginView.classList.toggle("hidden", !isLogin);
    authViews.signupView.classList.toggle("hidden", isLogin);
}

/* Theme */
function toggleTheme() {
    const root = document.body;
    const cur = root.getAttribute("data-theme") || "dark";
    const next = cur === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    document.documentElement.setAttribute("data-theme", next);
    showToast(`${next} mode`);
}

/* History */
function renderHistory() {
    historyEl.innerHTML = "";
    window._mails.forEach(m => {
        const d = document.createElement("div");
        d.className = "convCard";
        d.dataset.id = m.id;
        d.innerHTML = `<div style="font-weight:600">${m.subject || "(No subject)"}</div><div class="muted" style="font-size:12px">${new Date(m.modified).toLocaleString()}</div>`;
        historyEl.appendChild(d);
    });
}

function createMail() {
    const id = "m_" + Math.random().toString(36).slice(2, 8);
    const mail = { id, subject: "New draft", prompt: "", generated: "", modified: Date.now() };
    window._mails.unshift(mail);
    persist();
    renderHistory();
    openMail(id);
}

function openMail(id) {
    const m = window._mails.find(x => x.id === id);
    if (!m) return;
    window._activeMail = m;
    $("#subject").value = m.subject || "";
    $("#promptInput").value = m.prompt || "";
    generatedEl.textContent = m.generated || "Your generated email will appear here.";
    mainTitle.textContent = m.subject || "AI Email Generator";
}

/* Generation */
async function generateEmail() {
    const tone = $("#tone").value;
    const subjectVal = $("#subject").value.trim();
    let prompt = promptInput.value.trim();
    if (!prompt) { showToast("Add some context to generate"); return; }
    
    const signature = $("#signatureInput").value.trim();
    if (signature) {
        prompt += `\n\nEnsure this signature block is added at the end of the email:\n${signature}`;
    }

    generateBtn.disabled = true;
    generateBtn.textContent = "Generating…";
    try {
        const result = await api.generateEmail({ tone, subject: subjectVal, prompt, signature });
        generatedEl.textContent = result.text;
        
        // Update credits
        if (result.is_pro) {
            creditDisplay.textContent = "Unlimited (Pro)";
        } else {
            creditDisplay.textContent = result.credits;
            if (result.credits <= 0) {
                creditDisplay.style.color = "red";
                generateBtn.disabled = true;
            }
        }
        
        saveCurrentToHistory();
    } catch (error) {
        console.error(error);
        generatedEl.textContent = "Error: " + error.message;
        if (error.message.includes("logged in")) {
            openAuth("login");
        }
    } finally {
        generateBtn.disabled = false;
        generateBtn.textContent = "Generate Email";
    }
}

function saveCurrentToHistory() {
    if (!window._activeMail) createMail();
    if (window._activeMail) {
        window._activeMail.generated = generatedEl.textContent;
        window._activeMail.modified = Date.now();
        persist();
        renderHistory();
    }
}

/* Persistence */
function persist() {
    localStorage.setItem("smartmail_mails", JSON.stringify(window._mails));
}

/* Utilities */
function showToast(t, ms = 2200) {
    toast.textContent = t;
    toast.classList.remove("hidden");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toast.classList.add("hidden"), ms);
}

function updateAuthUI() {
    currentUser = api.currentUser();
    if (currentUser) {
        authWrap.innerHTML = `<div class="small">Hi, ${currentUser.name || currentUser.email}</div> <button id="logoutBtn" class="small">Log out</button>`;
        updateProfileUI(); // Load credits / pro status
    } else {
        authWrap.innerHTML = `<button id="signupBtn" class="btn">Sign up</button><button id="loginBtn" class="btn primary">Log in</button>`;
    }
}

/* Small intro animation */
function animateIntro() {
    document.querySelectorAll('.panel').forEach((p, i) => {
        p.style.transition = 'transform .45s cubic-bezier(.2,.9,.2,1), opacity .45s';
        p.style.transform = 'translateY(10px)';
        p.style.opacity = '0';
        setTimeout(() => { p.style.transform = ''; p.style.opacity = '1'; }, 120 + i * 60);
    });
}