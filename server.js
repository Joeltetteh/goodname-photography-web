// ============================================
// GoodName Multimedia — Express API Server
// ============================================
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'gn-secret-key-change-in-production-' + crypto.randomBytes(16).toString('hex');

// ── Middleware ──
app.use(express.json());
app.use(helmet({ contentSecurityPolicy: false }));

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
});
app.use('/api/', limiter);

// ── In-Memory Database ──
const db = {
    users: [],
    contacts: [],
    bookings: [],
    messages: [],
    galleries: [],
};

// ── Seed Demo Data ──
function seedDemoData() {
    const demoId = 'demo-user-001';

    // Demo user: demo@goodname.com / Demo1234!
    db.users.push({
        id: demoId,
        firstName: 'Sarah',
        lastName: 'Johnson',
        email: 'demo@goodname.com',
        phone: '+1 (555) 123-4567',
        password: hashPassword('Demo1234!'),
        createdAt: '2026-01-15T10:30:00.000Z',
    });

    // Sample galleries
    db.galleries.push(
        {
            id: uuidv4(), userId: demoId,
            name: 'Engagement Session — Central Park',
            description: 'A beautiful autumn engagement shoot in Central Park.',
            imageCount: 48, createdAt: '2026-01-20T14:00:00.000Z',
        },
        {
            id: uuidv4(), userId: demoId,
            name: 'Johnson Family Portraits',
            description: 'Annual family portrait session at the studio.',
            imageCount: 32, createdAt: '2026-02-05T11:00:00.000Z',
        },
        {
            id: uuidv4(), userId: demoId,
            name: 'Corporate Headshots — TechCorp',
            description: 'Professional headshots for the executive team.',
            imageCount: 15, createdAt: '2026-02-10T09:00:00.000Z',
        },
    );

    // Sample bookings
    db.bookings.push(
        {
            id: uuidv4(), userId: demoId,
            type: 'wedding', date: '2026-04-15',
            location: 'The Grand Ballroom, Manhattan',
            notes: 'Full-day coverage, 2 photographers',
            status: 'confirmed', createdAt: '2026-01-10T08:00:00.000Z',
        },
        {
            id: uuidv4(), userId: demoId,
            type: 'portrait', date: '2026-03-08',
            location: 'GoodName Studio',
            notes: 'Family session with 2 kids',
            status: 'confirmed', createdAt: '2026-02-01T12:00:00.000Z',
        },
        {
            id: uuidv4(), userId: demoId,
            type: 'event', date: '2026-05-20',
            location: 'Riverside Convention Center',
            notes: 'Annual charity gala, evening event',
            status: 'pending', createdAt: '2026-02-18T16:00:00.000Z',
        },
    );

    // Sample messages
    db.messages.push(
        {
            id: uuidv4(), userId: demoId,
            text: 'Hi! I wanted to check on the status of my wedding booking for April.',
            fromUser: true, createdAt: '2026-02-15T10:00:00.000Z',
        },
        {
            id: uuidv4(), userId: demoId,
            text: "Hi Sarah! Great news — your April 15th wedding is confirmed. We've assigned two photographers for full-day coverage. We'll reach out next month to discuss the shot list and timeline. 📸",
            fromUser: false, createdAt: '2026-02-15T10:30:00.000Z',
        },
        {
            id: uuidv4(), userId: demoId,
            text: 'That sounds perfect! Can we also add a pre-wedding shoot?',
            fromUser: true, createdAt: '2026-02-16T09:00:00.000Z',
        },
        {
            id: uuidv4(), userId: demoId,
            text: "Absolutely! A pre-wedding shoot is a great idea. We have availability in late March. I'll send you some location suggestions shortly. 💫",
            fromUser: false, createdAt: '2026-02-16T09:45:00.000Z',
        },
    );

    console.log('   📦 Demo data seeded (demo@goodname.com / Demo1234!)');
}

// ── Helpers ──
function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
    return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
    const [salt, hash] = stored.split(':');
    const verify = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
    return hash === verify;
}

function generateToken(user) {
    return jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
}

function sanitizeUser(user) {
    return {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
    };
}

// ── Auth Middleware ──
function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Authentication required' });
    }

    try {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = db.users.find(u => u.id === decoded.id);
        if (!req.user) {
            return res.status(401).json({ error: 'User not found' });
        }
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
}

// ═══════════════════════════════════════
// API Routes
// ═══════════════════════════════════════

// ── Auth: Register ──
app.post('/api/auth/register', (req, res) => {
    const { firstName, lastName, email, phone, password } = req.body;

    if (!firstName || !lastName || !email || !password) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    if (password.length < 8) {
        return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    if (db.users.find(u => u.email === email)) {
        return res.status(400).json({ error: 'An account with this email already exists' });
    }

    const user = {
        id: uuidv4(),
        firstName,
        lastName,
        email,
        phone: phone || '',
        password: hashPassword(password),
        createdAt: new Date().toISOString(),
    };

    db.users.push(user);

    const token = generateToken(user);
    res.status(201).json({ token, user: sanitizeUser(user) });
});

// ── Auth: Login ──
app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = db.users.find(u => u.email === email);
    if (!user || !verifyPassword(password, user.password)) {
        return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = generateToken(user);
    res.json({ token, user: sanitizeUser(user) });
});

// ── Auth: Update Profile ──
app.put('/api/auth/profile', authMiddleware, (req, res) => {
    const { firstName, lastName, phone } = req.body;

    if (firstName) req.user.firstName = firstName;
    if (lastName) req.user.lastName = lastName;
    if (phone !== undefined) req.user.phone = phone;

    res.json({ user: sanitizeUser(req.user) });
});

// ── Auth: Update Password ──
app.put('/api/auth/password', authMiddleware, (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (!verifyPassword(currentPassword, req.user.password)) {
        return res.status(400).json({ error: 'Current password is incorrect' });
    }

    if (newPassword.length < 8) {
        return res.status(400).json({ error: 'New password must be at least 8 characters' });
    }

    req.user.password = hashPassword(newPassword);
    res.json({ message: 'Password updated successfully' });
});

// ── Contact Form ──
app.post('/api/contact', (req, res) => {
    const { name, email, phone, service, message } = req.body;

    if (!name || !email || !message) {
        return res.status(400).json({ error: 'Name, email, and message are required' });
    }

    const contact = {
        id: uuidv4(),
        name,
        email,
        phone: phone || '',
        service: service || '',
        message,
        createdAt: new Date().toISOString(),
    };

    db.contacts.push(contact);
    res.status(201).json({ message: 'Message received successfully' });
});

// ── Bookings ──
app.get('/api/bookings', authMiddleware, (req, res) => {
    const bookings = db.bookings.filter(b => b.userId === req.user.id);
    res.json({ bookings });
});

app.post('/api/bookings', authMiddleware, (req, res) => {
    const { type, date, location, notes } = req.body;

    if (!type || !date) {
        return res.status(400).json({ error: 'Session type and date are required' });
    }

    const booking = {
        id: uuidv4(),
        userId: req.user.id,
        type,
        date,
        location: location || '',
        notes: notes || '',
        status: 'pending',
        createdAt: new Date().toISOString(),
    };

    db.bookings.push(booking);
    res.status(201).json({ booking });
});

// ── Galleries ──
app.get('/api/galleries', authMiddleware, (req, res) => {
    const galleries = db.galleries.filter(g => g.userId === req.user.id);
    res.json({ galleries });
});

// ── Messages ──
app.get('/api/messages', authMiddleware, (req, res) => {
    const messages = db.messages.filter(m => m.userId === req.user.id);
    res.json({ messages });
});

app.post('/api/messages', authMiddleware, (req, res) => {
    const { text } = req.body;

    if (!text || !text.trim()) {
        return res.status(400).json({ error: 'Message text is required' });
    }

    const message = {
        id: uuidv4(),
        userId: req.user.id,
        text: text.trim(),
        fromUser: true,
        createdAt: new Date().toISOString(),
    };

    db.messages.push(message);

    // Auto-reply after a short delay
    setTimeout(() => {
        db.messages.push({
            id: uuidv4(),
            userId: req.user.id,
            text: "Thanks for reaching out! We've received your message and will get back to you shortly. 📸",
            fromUser: false,
            createdAt: new Date().toISOString(),
        });
    }, 1500);

    res.status(201).json({ message });
});

// ── Dashboard Overview ──
app.get('/api/dashboard/overview', authMiddleware, (req, res) => {
    const userId = req.user.id;
    const galleryCount = db.galleries.filter(g => g.userId === userId).length;
    const bookingCount = db.bookings.filter(b => b.userId === userId).length;
    const messageCount = db.messages.filter(m => m.userId === userId).length;
    const unreadMessages = db.messages.filter(m => m.userId === userId && !m.fromUser && !m.read).length;

    const recentActivity = [];
    const userBookings = db.bookings.filter(b => b.userId === userId).slice(-3).reverse();
    userBookings.forEach(b => {
        recentActivity.push({
            text: `Booking request for ${b.type} photography — ${b.status}`,
            color: b.status === 'confirmed' ? 'var(--color-success)' : 'var(--color-warning)',
        });
    });

    const upcoming = db.bookings
        .filter(b => b.userId === userId && new Date(b.date) > new Date())
        .slice(0, 3)
        .map(b => ({
            type: `${b.type.charAt(0).toUpperCase() + b.type.slice(1)} Photography`,
            date: new Date(b.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
            location: b.location || 'TBD',
        }));

    res.json({
        galleryCount,
        bookingCount,
        messageCount,
        unreadMessages,
        recentActivity,
        upcoming,
    });
});

// ── Serve Static Files (Production) ──
if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
        res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
}

// ── Start Server ──
app.listen(PORT, () => {
    seedDemoData();
    console.log(`✨ GoodName Multimedia API running at http://localhost:${PORT}`);
    console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
});
