// ========================================
// Dashboard — Client Portal Interactivity
// ========================================

// Auth guard — redirect if not logged in
if (!isLoggedIn()) {
    window.location.href = '/login.html';
}

document.addEventListener('DOMContentLoaded', () => {
    const user = getUser();

    // Set greeting
    const greeting = document.getElementById('userGreeting');
    if (greeting && user) {
        greeting.textContent = `Welcome, ${user.firstName}`;
    }

    // Logout
    document.getElementById('logoutBtn')?.addEventListener('click', logout);

    // Sidebar navigation
    const sidebarLinks = document.querySelectorAll('.sidebar-link');
    const tabs = document.querySelectorAll('.dash-tab');

    sidebarLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const tabId = link.dataset.tab;

            sidebarLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');

            tabs.forEach(tab => {
                tab.classList.remove('active');
                if (tab.id === `tab-${tabId}`) {
                    tab.classList.add('active');
                }
            });

            // Load tab data
            if (tabId === 'galleries') loadGalleries();
            if (tabId === 'bookings') loadBookings();
            if (tabId === 'messages') loadMessages();
            if (tabId === 'settings') loadSettings();
        });
    });

    // New Booking
    const newBookingBtn = document.getElementById('newBookingBtn');
    const bookingFormWrapper = document.getElementById('bookingFormWrapper');
    const cancelBooking = document.getElementById('cancelBooking');

    newBookingBtn?.addEventListener('click', () => {
        bookingFormWrapper.classList.toggle('hidden');
    });

    cancelBooking?.addEventListener('click', () => {
        bookingFormWrapper.classList.add('hidden');
    });

    // Booking Form
    const bookingForm = document.getElementById('bookingForm');
    bookingForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(bookingForm);
        const data = Object.fromEntries(formData.entries());

        try {
            await apiFetch('/api/bookings', {
                method: 'POST',
                body: JSON.stringify(data),
            });
            showToast('Booking request submitted successfully!', 'success');
            bookingForm.reset();
            bookingFormWrapper.classList.add('hidden');
            loadBookings();
        } catch (err) {
            showToast(err.message || 'Failed to submit booking', 'error');
        }
    });

    // Message Form
    const messageForm = document.getElementById('messageForm');
    messageForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = document.getElementById('messageInput');
        const text = input.value.trim();
        if (!text) return;

        try {
            await apiFetch('/api/messages', {
                method: 'POST',
                body: JSON.stringify({ text }),
            });
            input.value = '';
            loadMessages();
        } catch (err) {
            showToast(err.message || 'Failed to send message', 'error');
        }
    });

    // Settings Form
    const settingsForm = document.getElementById('settingsForm');
    settingsForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
            const updatedUser = await apiFetch('/api/auth/profile', {
                method: 'PUT',
                body: JSON.stringify({
                    firstName: document.getElementById('settingsFirstName').value,
                    lastName: document.getElementById('settingsLastName').value,
                    phone: document.getElementById('settingsPhone').value,
                }),
            });
            localStorage.setItem('gn_user', JSON.stringify(updatedUser.user));
            showToast('Profile updated successfully!', 'success');
        } catch (err) {
            showToast(err.message || 'Failed to update profile', 'error');
        }
    });

    // Password Form
    const passwordForm = document.getElementById('passwordForm');
    passwordForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const newPass = document.getElementById('newPassword').value;
        const confirmPass = document.getElementById('confirmNewPassword').value;

        if (newPass !== confirmPass) {
            showToast('Passwords do not match', 'error');
            return;
        }

        try {
            await apiFetch('/api/auth/password', {
                method: 'PUT',
                body: JSON.stringify({
                    currentPassword: document.getElementById('currentPassword').value,
                    newPassword: newPass,
                }),
            });
            showToast('Password updated successfully!', 'success');
            passwordForm.reset();
        } catch (err) {
            showToast(err.message || 'Failed to update password', 'error');
        }
    });

    // Initial load
    loadOverview();
});

async function loadOverview() {
    try {
        const data = await apiFetch('/api/dashboard/overview');
        document.getElementById('statGalleries').textContent = data.galleryCount || 0;
        document.getElementById('statBookings').textContent = data.bookingCount || 0;
        document.getElementById('statMessages').textContent = data.messageCount || 0;

        // Activity
        const activityList = document.getElementById('activityList');
        if (data.recentActivity && data.recentActivity.length > 0) {
            activityList.innerHTML = data.recentActivity.map(a => `
        <div class="activity-item">
          <div class="activity-dot" style="background: ${a.color || 'var(--color-accent)'}"></div>
          <span>${a.text}</span>
        </div>
      `).join('');
        }

        // Upcoming
        const upcomingList = document.getElementById('upcomingList');
        if (data.upcoming && data.upcoming.length > 0) {
            upcomingList.innerHTML = data.upcoming.map(u => `
        <div class="activity-item">
          <div class="activity-dot" style="background: var(--color-info)"></div>
          <span><strong>${u.type}</strong> — ${u.date} at ${u.location || 'TBD'}</span>
        </div>
      `).join('');
        }

        // Message badge
        const badge = document.getElementById('msgBadge');
        if (badge && data.unreadMessages > 0) {
            badge.textContent = data.unreadMessages;
        }
    } catch (err) {
        // Overview fails silently — default values are shown
    }
}

async function loadGalleries() {
    const container = document.getElementById('galleriesList');
    try {
        const data = await apiFetch('/api/galleries');
        if (data.galleries && data.galleries.length > 0) {
            container.innerHTML = data.galleries.map(g => `
        <div class="gallery-card">
          <div class="gallery-card-thumb">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
          </div>
          <div class="gallery-card-info">
            <h3>${g.name}</h3>
            <p>${g.description || ''}</p>
            <div class="gallery-meta">
              <span>${g.imageCount || 0} photos</span>
              <span>${new Date(g.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      `).join('');
        }
    } catch (err) {
        // Keep empty state
    }
}

async function loadBookings() {
    const container = document.getElementById('bookingsList');
    try {
        const data = await apiFetch('/api/bookings');
        if (data.bookings && data.bookings.length > 0) {
            container.innerHTML = data.bookings.map(b => `
        <div class="booking-item">
          <div class="booking-info">
            <h4>${b.type.charAt(0).toUpperCase() + b.type.slice(1)} Photography</h4>
            <p>${new Date(b.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} ${b.location ? '• ' + b.location : ''}</p>
          </div>
          <span class="booking-status ${b.status}">${b.status}</span>
        </div>
      `).join('');
        }
    } catch (err) {
        // Keep empty state
    }
}

async function loadMessages() {
    const thread = document.getElementById('messagesThread');
    try {
        const data = await apiFetch('/api/messages');
        if (data.messages && data.messages.length > 0) {
            thread.innerHTML = data.messages.map(m => `
        <div class="message-bubble ${m.fromUser ? 'sent' : 'received'}">
          <div>${m.text}</div>
          <div class="message-time">${new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
        </div>
      `).join('');
            thread.scrollTop = thread.scrollHeight;
        }
    } catch (err) {
        // Keep empty state
    }
}

function loadSettings() {
    const user = getUser();
    if (!user) return;
    document.getElementById('settingsFirstName').value = user.firstName || '';
    document.getElementById('settingsLastName').value = user.lastName || '';
    document.getElementById('settingsEmail').value = user.email || '';
    document.getElementById('settingsPhone').value = user.phone || '';
}
