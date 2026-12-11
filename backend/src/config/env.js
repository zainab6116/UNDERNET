require('dotenv').config({ quiet: true });

const REQUIRED = ['DATABASE_URL', 'SESSION_SECRET'];
const missing = REQUIRED.filter((key) => !process.env[key]);

if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(', ')}`);
    console.error('Copy backend/.env.example to backend/.env and fill it in.');
    process.exit(1);
}

if (process.env.NODE_ENV === 'production' && process.env.SESSION_SECRET.length < 32) {
    console.error('SESSION_SECRET must be at least 32 characters in production.');
    process.exit(1);
}
