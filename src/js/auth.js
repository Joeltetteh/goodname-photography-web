// ========================================
// Auth — Login & Register
// ========================================

// Redirect if already logged in
if (isLoggedIn()) {
    window.location.href = '/dashboard.html';
}

document.addEventListener('DOMContentLoaded', () => {
    const loginCard = document.getElementById('loginCard');
    const registerCard = document.getElementById('registerCard');
    const showRegisterBtn = document.getElementById('showRegister');
    const showLoginBtn = document.getElementById('showLogin');

    // Fill demo credentials button
    document.getElementById('fillDemoBtn')?.addEventListener('click', () => {
        document.getElementById('loginEmail').value = 'demo@goodname.com';
        document.getElementById('loginPassword').value = 'Demo1234!';
        showToast('Demo credentials filled! Click Sign In to continue.', 'info');
    });

    // Toggle forms
    showRegisterBtn?.addEventListener('click', (e) => {
        e.preventDefault();
        loginCard.classList.add('hidden');
        registerCard.classList.remove('hidden');
    });

    showLoginBtn?.addEventListener('click', (e) => {
        e.preventDefault();
        registerCard.classList.add('hidden');
        loginCard.classList.remove('hidden');
    });

    // Password visibility toggle
    setupPasswordToggle('loginPassword', 'loginPasswordToggle');
    setupPasswordToggle('regPassword', 'regPasswordToggle');

    // Password strength
    const regPassword = document.getElementById('regPassword');
    const strengthFill = document.getElementById('strengthFill');
    const strengthText = document.getElementById('strengthText');

    regPassword?.addEventListener('input', () => {
        const { strength, label } = checkPasswordStrength(regPassword.value);
        strengthFill.className = 'strength-fill ' + strength;
        strengthText.textContent = label;
        strengthText.style.color = {
            weak: 'var(--color-error)',
            fair: 'var(--color-warning)',
            good: 'var(--color-info)',
            strong: 'var(--color-success)',
        }[strength] || 'var(--color-text-muted)';
    });

    // Login form
    const loginForm = document.getElementById('loginForm');
    loginForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const loginError = document.getElementById('loginError');
        const submitBtn = document.getElementById('loginSubmit');
        loginError.classList.add('hidden');
        submitBtn.textContent = 'Signing in...';
        submitBtn.disabled = true;

        try {
            const data = await apiFetch('/api/auth/login', {
                method: 'POST',
                body: JSON.stringify({
                    email: document.getElementById('loginEmail').value,
                    password: document.getElementById('loginPassword').value,
                }),
            });

            localStorage.setItem('gn_token', data.token);
            localStorage.setItem('gn_user', JSON.stringify(data.user));
            showToast('Login successful! Redirecting...', 'success');
            setTimeout(() => window.location.href = '/dashboard.html', 1000);
        } catch (err) {
            loginError.textContent = err.message;
            loginError.classList.remove('hidden');
            submitBtn.textContent = 'Sign In';
            submitBtn.disabled = false;
        }
    });

    // Register form
    const registerForm = document.getElementById('registerForm');
    registerForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const registerError = document.getElementById('registerError');
        const submitBtn = document.getElementById('registerSubmit');
        registerError.classList.add('hidden');

        const password = document.getElementById('regPassword').value;
        const confirm = document.getElementById('regConfirm').value;

        if (password !== confirm) {
            registerError.textContent = 'Passwords do not match';
            registerError.classList.remove('hidden');
            return;
        }

        submitBtn.textContent = 'Creating account...';
        submitBtn.disabled = true;

        try {
            const data = await apiFetch('/api/auth/register', {
                method: 'POST',
                body: JSON.stringify({
                    firstName: document.getElementById('regFirstName').value,
                    lastName: document.getElementById('regLastName').value,
                    email: document.getElementById('regEmail').value,
                    phone: document.getElementById('regPhone').value,
                    password,
                }),
            });

            localStorage.setItem('gn_token', data.token);
            localStorage.setItem('gn_user', JSON.stringify(data.user));
            showToast('Account created! Redirecting to dashboard...', 'success');
            setTimeout(() => window.location.href = '/dashboard.html', 1000);
        } catch (err) {
            registerError.textContent = err.message;
            registerError.classList.remove('hidden');
            submitBtn.textContent = 'Create Account';
            submitBtn.disabled = false;
        }
    });
});

function setupPasswordToggle(inputId, toggleId) {
    const input = document.getElementById(inputId);
    const toggle = document.getElementById(toggleId);
    if (!input || !toggle) return;

    toggle.addEventListener('click', () => {
        const type = input.type === 'password' ? 'text' : 'password';
        input.type = type;
        toggle.innerHTML = type === 'password'
            ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>'
            : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
    });
}

function checkPasswordStrength(password) {
    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^a-zA-Z0-9]/.test(password)) score++;

    if (score <= 1) return { strength: 'weak', label: 'Weak' };
    if (score === 2) return { strength: 'fair', label: 'Fair' };
    if (score === 3) return { strength: 'good', label: 'Good' };
    return { strength: 'strong', label: 'Strong' };
}
