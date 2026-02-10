const { admin } = require('../config/firebase');
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const { sendOTPEmail } = require('../services/emailService');

// --- Custom Auth ---

exports.register = async (req, res) => {
    const { name, email, password } = req.body;
    try {
        let user = await User.findOne({ where: { email } });
        if (user && user.isVerified) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const otp = Math.floor(100000 + Math.random() * 900000).toString(); // 6 digit

        // Send Email
        const emailSent = await sendOTPEmail(email, otp);
        if (!emailSent) {
            // Fallback for dev if email fails (or return error)
            console.log(`[EMAIL FAIL - FALLBACK] OTP for ${email}: ${otp}`);
            // return res.status(500).json({ message: 'Failed to send email' }); // Optional: strict mode
        } else {
             console.log(`[EMAIL SENT] OTP sent to ${email}`);
        }

        if (user) {
            // Update existing unverified user
            user.name = name;
            user.password = hashedPassword;
            user.otp = otp;
            await user.save();
        } else {
            // Create new
            user = await User.create({
                name,
                email,
                password: hashedPassword,
                otp,
                isVerified: false
            });
        }

        res.json({ message: 'OTP sent to email', email });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

exports.verifyOTP = async (req, res) => {
    const { email, otp } = req.body;
    try {
        const user = await User.findOne({ where: { email } });
        if (!user) return res.status(400).json({ message: 'User not found' });

        if (user.otp !== otp) {
            return res.status(400).json({ message: 'Invalid OTP' });
        }

        user.isVerified = true;
        user.otp = null; // Clear OTP
        await user.save();

        res.json({ message: 'Verification successful', user });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

exports.loginEmail = async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await User.findOne({ where: { email } });
        if (!user) return res.status(400).json({ message: 'User not found' });
        
        if (!user.isVerified) return res.status(400).json({ message: 'Email not verified' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: 'Invalid Credentials' });

        res.json(user);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};


// --- Firebase Auth (Keep for legacy/fallback) ---
exports.login = async (req, res) => {
  const { token, email, name, phone } = req.body;
  // ... existing firebase logic ...
  // For simplicity, just return success if reusing old endpoints
   res.status(501).json({ message: 'Use loginEmail for this flow' });
};

exports.getProfile = async (req, res) => {
    try {
        // Adapt to look up by ID instead of Firebase UID if using Custom Auth
        const userId = req.params.id; 
        const user = await User.findByPk(userId);
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.json(user);
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};
