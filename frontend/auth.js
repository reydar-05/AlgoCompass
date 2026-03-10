const API_URL = "http://localhost:8000"; // Try this instead

// Check if already logged in
window.onload = () => {
    if (localStorage.getItem("algo_token")) {
        window.location.href = "dashboard.html";
    }
}

function toggleView(view) {
    document.getElementById('loginForm').classList.toggle('hidden', view !== 'login');
    document.getElementById('signupForm').classList.toggle('hidden', view !== 'signup');
    document.getElementById('alertBox').classList.add('hidden'); // Clear alerts on toggle
}

function showAlert(message, isError = true) {
    const alertBox = document.getElementById('alertBox');
    alertBox.textContent = message;
    alertBox.className = `mb-4 p-3 rounded-lg text-sm text-center font-bold ${isError ? 'bg-rose-500/20 text-rose-400 border border-rose-500/50' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50'}`;
    alertBox.classList.remove('hidden');
}

async function handleAuth(event, type) {
    event.preventDefault();
    
    let url, payload, options;

    if (type === 'login') {
        url = `${API_URL}/login`;
        // FastAPI's OAuth2PasswordBearer expects form data for login
        payload = new URLSearchParams();
        payload.append('username', document.getElementById('loginUsername').value);
        payload.append('password', document.getElementById('loginPassword').value);
        
        options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: payload
        };
    } else {
        url = `${API_URL}/signup`;
        payload = {
            username: document.getElementById('signupUsername').value,
            email: document.getElementById('signupEmail').value,
            password: document.getElementById('signupPassword').value
        };
        
        options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        };
    }

    try {
        const response = await fetch(url, options);
        const data = await response.json();

        if (!response.ok) {
            showAlert(data.detail || "Authentication failed");
            return;
        }

        // Success! Save token and redirect to the protected dashboard
        localStorage.setItem("algo_token", data.access_token);
        localStorage.setItem("algo_user", type === 'login' ? document.getElementById('loginUsername').value : payload.username);
        
        showAlert("Success! Redirecting...", false);
        setTimeout(() => { window.location.href = "dashboard.html"; }, 1000);

    } catch (error) {
        showAlert("Cannot connect to server.");
    }
}