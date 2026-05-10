/* Supabase backend for SmartMail AI */
const SUPABASE_URL = "https://lhjfguzqcpnenosghgnp.supabase.co";
const SUPABASE_KEY = "sb_publishable_yoNgDvtoKy7KeRdb6a1-TQ_p7yn0rxa";

export let supabase = null;

function initSupabase() {
    if (SUPABASE_URL.includes("YOUR_PROJECT_ID")) {
        console.warn("Supabase URL non configurée ! Veuillez remplacer 'YOUR_PROJECT_ID' dans api.js");
        return null;
    }
    if (window.supabase) {
        return window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    }
    console.error("Supabase library not found. Check index.html script tag.");
    return null;
}

supabase = initSupabase();

let _currentUser = null;

export const api = {
    _fakeUsers: [], // Kept to avoid crashing app.js

    async initAuth() {
        if (!supabase) return null;
        try {
            const { data } = await supabase.auth.getSession();
            _currentUser = data.session?.user || null;
        } catch(e) {
            console.error("Supabase init error:", e);
        }
        return _currentUser;
    },

    currentUser() {
        // Map Supabase user to the expected format if needed
        if (!_currentUser) return null;
        return {
            id: _currentUser.id,
            email: _currentUser.email,
            name: _currentUser.user_metadata?.name || "User"
        };
    },

    async login({ email, password }) {
        console.log("Attempting login for:", email);
        if (!supabase) throw new Error("Supabase n'est pas configuré. Vérifiez SUPABASE_URL dans api.js");
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
            console.error("Login error:", error);
            throw new Error(error.message);
        }
        _currentUser = data.user;
        return { ok: true };
    },

    async logout() {
        if (!supabase) return;
        await supabase.auth.signOut();
        _currentUser = null;
    },

    async signup({ name, email, password }) {
        console.log("Attempting signup for:", email);
        if (!supabase) throw new Error("Supabase n'est pas configuré. Vérifiez SUPABASE_URL dans api.js");
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: { name }
            }
        });
        if (error) {
            console.error("Signup error:", error);
            throw new Error(error.message);
        }
        _currentUser = data.user;
        return { ok: true };
    },

    /* API Backend Calls */
    async generateEmail({ tone = "Professional", subject = "", prompt = "", signature = "" }) {
        if (!supabase) throw new Error("Supabase is not configured");
        
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (!token) throw new Error("You must be logged in to generate emails.");

        try {
            const response = await fetch("/api/generate", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({ tone, subject, prompt, signature })
            });

            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                throw new Error(errData.error || `Error ${response.status}`);
            }

            return await response.json(); // Returns { text, credits, is_pro }
        } catch (error) {
            console.error("Backend API Error:", error);
            throw new Error(error.message || "Failed to generate email.");
        }
    },

    async getProfile() {
        if (!supabase || !_currentUser) return null;
        const { data } = await supabase.from('profiles').select('credits, is_pro').eq('id', _currentUser.id).single();
        return data;
    },

    async checkout() {
        if (!supabase) throw new Error("Supabase is not configured");
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (!token) throw new Error("You must be logged in to upgrade.");

        const response = await fetch("/api/stripe-checkout", {
            method: "POST",
            headers: { "Authorization": `Bearer ${token}` }
        });

        if (!response.ok) throw new Error("Failed to initialize checkout.");
        const data = await response.json();
        window.location.href = data.url; // Redirect to Stripe
    }
};