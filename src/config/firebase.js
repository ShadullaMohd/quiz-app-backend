const admin = require('firebase-admin');

// Ensure you have a serviceAccountKey.json in your backend root or configured via environment variables
// For production, use environment variables to populate the credential object
// const serviceAccount = require('../../serviceAccountKey.json');

const initializeFirebase = () => {
  if (!admin.apps.length) {
    try {
        admin.initializeApp({
            credential: admin.credential.applicationDefault(), // Uses GOOGLE_APPLICATION_CREDENTIALS env var
        });
        console.log('Firebase Admin Initialized');
    } catch (error) {
        console.error('Firebase Admin Initialization Error:', error);
    }
  }
};

module.exports = { admin, initializeFirebase };
