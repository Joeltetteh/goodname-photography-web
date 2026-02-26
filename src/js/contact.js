// ========================================
// Contact Page — Form handling
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('contactForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitBtn = document.getElementById('contactSubmit');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = 'Sending...';
        submitBtn.disabled = true;

        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        try {
            await apiFetch('/api/contact', {
                method: 'POST',
                body: JSON.stringify(data),
            });
            showToast('Message sent successfully! We\'ll get back to you shortly.', 'success');
            form.reset();
        } catch (err) {
            showToast(err.message || 'Failed to send message. Please try again.', 'error');
        } finally {
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }
    });
});
