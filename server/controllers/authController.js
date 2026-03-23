const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const Tesseract = require('tesseract.js');
const canvas = require('canvas');
const faceapi = require('face-api.js');
const path = require('path');

// Patch nodejs environment for face-api
const { Canvas, Image, ImageData } = canvas;
faceapi.env.monkeyPatch({ Canvas, Image, ImageData });

const MODEL_URL = path.join(__dirname, '../models');
let modelsLoaded = false;
async function initFaceAPI() {
    if (modelsLoaded) return;
    await faceapi.nets.ssdMobilenetv1.loadFromDisk(MODEL_URL);
    await faceapi.nets.faceLandmark68Net.loadFromDisk(MODEL_URL);
    await faceapi.nets.faceRecognitionNet.loadFromDisk(MODEL_URL);
    modelsLoaded = true;
    console.log("Server-side face-api models loaded successfully");
}

const generateToken = (user) => {
    return jwt.sign(
        { id: user.id, role: user.role, email: user.email },
        process.env.JWT_SECRET || 'supersmartcommunityplatformsecret',
        { expiresIn: '24h' }
    );
};

// User Registration
exports.registerRequester = async (req, res) => {
    try {
        const { name, email, phone, password, role } = req.body;

        if (!name || !email || !password || !phone) {
            return res.status(400).json({ message: 'All fields are required.' });
        }

        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            return res.status(409).json({ message: 'Email already registered.' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        // Ensure the role is either REQUESTER or HELPER, defaults to REQUESTER
        const userRole = (role === 'HELPER') ? 'HELPER' : 'REQUESTER';

        // Additional helper details (from the registration form)
        const { skills, skillDetails } = req.body;

        let newUser;
        if (userRole === 'HELPER') {
            const data = await prisma.$transaction(async (tx) => {
                const user = await tx.user.create({
                    data: {
                        name,
                        email,
                        phone,
                        password: hashedPassword,
                        role: userRole
                    }
                });

                await tx.helperProfile.create({
                    data: {
                        userId: user.id,
                        skills: skills || '',
                        experienceDetails: skillDetails || null,
                        verificationStatus: 'MISSING', // Still missing documents
                        isAvailable: false
                    }
                });
                return user;
            });
            newUser = data;
        } else {
            newUser = await prisma.user.create({
                data: {
                    name,
                    email,
                    phone,
                    password: hashedPassword,
                    role: userRole
                }
            });
        }

        const token = generateToken(newUser);
        res.status(201).json({
            message: `${userRole === 'HELPER' ? 'Helper' : 'Requester'} registered successfully`,
            token,
            user: { id: newUser.id, name: newUser.name, role: newUser.role, email: newUser.email }
        });

    } catch (error) {
        console.error("Register Error:", error);
        res.status(500).json({ message: 'Internal server error.' });
    }
};

// ─── Direct Helper Registration with Documents ──────────────────────────────
exports.registerHelper = async (req, res) => {
    try {
        const { name, email, phone, password, skills, skillDetails } = req.body;

        if (!name || !email || !password || !phone || !skills) {
            return res.status(400).json({ message: 'All specified fields and skills are required.' });
        }

        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            return res.status(409).json({ message: 'Email already registered.' });
        }

        const idDocument = req.files && req.files['idDocument'] ? req.files['idDocument'][0] : null;
        const selfie = req.files && req.files['selfie'] ? req.files['selfie'][0] : null;
        const certificate = req.files && req.files['certificate'] ? req.files['certificate'][0] : null;

        if (!idDocument) {
            return res.status(400).json({ message: 'Government ID is required.' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        let ocrNameMatch = 'MANUAL_REVIEW_REQUIRED';

        const newUser = await prisma.$transaction(async (tx) => {
            const user = await tx.user.create({
                data: {
                    name,
                    email,
                    phone,
                    password: hashedPassword,
                    role: 'HELPER'
                }
            });

            await tx.helperProfile.create({
                data: {
                    userId: user.id,
                    skills,
                    experienceDetails: skillDetails || null,
                    documentIdUrl: `/public/uploads/${idDocument.filename}`,
                    documentSelfieUrl: selfie ? `/public/uploads/${selfie.filename}` : null,
                    certificateUrl: certificate ? `/public/uploads/${certificate.filename}` : null,
                    verificationStatus: 'PENDING',
                    ocrNameMatch,
                    isAvailable: false
                }
            });
            return user;
        });

        const token = generateToken(newUser);
        res.status(201).json({
            message: 'Helper registered successfully. Pending admin review.',
            token,
            verificationStatus: 'PENDING',
            ocrNameMatch,
            user: { id: newUser.id, name: newUser.name, role: newUser.role, email: newUser.email }
        });

    } catch (error) {
        console.error("Helper Register Error:", error);
        res.status(500).json({ message: 'Internal server error during helper registration.' });
    }
};

// ─── Helper OCR Name Verification ────────────────────────────────────────────
// Runs Tesseract on an image file path and extracts all readable text.
async function runOCR(filePath) {
    const { data: { text } } = await Tesseract.recognize(filePath, 'eng', {
        logger: () => { } // suppress verbose progress logs
    });
    return text;
}

// Checks how many name parts (words) from the registered name appear in the OCR text.
// Returns a percentage match score (0-100) and a result label.
function checkNameInOcrText(registeredName, ocrText) {
    if (!registeredName || !ocrText) return { score: 0, label: 'NAME_MISMATCH' };

    const normalizedOcr = ocrText.toLowerCase().replace(/[^a-z\s]/g, ' ');
    const nameParts = registeredName.toLowerCase().trim().split(/\s+/).filter(p => p.length > 1);

    if (nameParts.length === 0) return { score: 0, label: 'NAME_MISMATCH' };

    let matchedParts = 0;
    for (const part of nameParts) {
        // Check for exact word OR partial match (handles OCR typos like "Poojaa" vs "Pooja")
        if (normalizedOcr.includes(part)) {
            matchedParts++;
        }
    }

    const score = Math.round((matchedParts / nameParts.length) * 100);
    // Require at least 50% of name words to match for a pass
    const label = score >= 50 ? 'NAME_VERIFIED' : 'NAME_MISMATCH';
    return { score, label };
}

// Helper Profile Submission with Multi-Part Form Data
exports.submitHelperProfile = async (req, res) => {
    try {
        const { skills, skillDetails } = req.body;
        const userId = req.user.id;

        // Grab files if they exist
        const idDocument = req.files['idDocument'] ? req.files['idDocument'][0] : null;
        const selfie = req.files['selfie'] ? req.files['selfie'][0] : null;
        const certificate = req.files['certificate'] ? req.files['certificate'][0] : null;

        if (!skills) {
            return res.status(400).json({ message: 'Missing skills.' });
        }

        let ocrNameMatch = 'PENDING_MANUAL_CHECK';
        if (idDocument) {
            console.log(`[FILE] ID Document uploaded for Helper ID: ${userId}`);
            ocrNameMatch = 'MANUAL_REVIEW_REQUIRED';
        } else {
            ocrNameMatch = 'NO_ID_UPLOADED';
        }

        const profile = await prisma.helperProfile.upsert({
            where: { userId: userId },
            update: {
                skills: skills,
                experienceDetails: skillDetails || null,
                ...(idDocument && { documentIdUrl: `/public/uploads/${idDocument.filename}` }),
                ...(selfie && { documentSelfieUrl: `/public/uploads/${selfie.filename}` }),
                ...(certificate && { certificateUrl: `/public/uploads/${certificate.filename}` }),
                verificationStatus: 'PENDING',
                ocrNameMatch: ocrNameMatch
            },
            create: {
                userId: userId,
                skills: skills,
                experienceDetails: skillDetails || null,
                documentIdUrl: idDocument ? `/public/uploads/${idDocument.filename}` : null,
                documentSelfieUrl: selfie ? `/public/uploads/${selfie.filename}` : null,
                certificateUrl: certificate ? `/public/uploads/${certificate.filename}` : null,
                verificationStatus: 'PENDING',
                ocrNameMatch: ocrNameMatch,
                isAvailable: false
            }
        });

        res.status(200).json({
            message: 'Documents submitted successfully. Pending admin review.',
            verificationStatus: 'PENDING'
        });

    } catch (error) {
        console.error("Submit Profile Error:", error);
        res.status(500).json({ message: 'Internal server error during profile submission.' });
    }
};

// Common Login
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required.' });
        }

        const user = await prisma.user.findUnique({ where: { email } });

        if (!user) {
            return res.status(404).json({ message: 'User not found.' });
        }

        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) {
            return res.status(401).json({ message: 'Invalid credentials.' });
        }

        const token = generateToken(user);

        res.status(200).json({
            message: 'Login successful',
            token,
            user: { id: user.id, name: user.name, role: user.role, email: user.email }
        });

    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).json({ message: 'Internal server error.' });
    }
};

// Advanced Server-Side Identity Verification API
exports.verifyIdentity = async (req, res) => {
    try {
        const { userName } = req.body;
        const idDocument = req.files['idDocument'] ? req.files['idDocument'][0] : null;
        const selfie = req.files['selfie'] ? req.files['selfie'][0] : null;

        if (!idDocument || !selfie) {
            return res.status(400).json({ message: 'Identity document image and selfie are required.' });
        }

        console.log(`Starting secure backend verification for user: ${userName || 'Unknown'}`);
        await initFaceAPI();

        // 1. Run actual OCR on the securely uploaded file buffer stored locally 
        const { data: { text } } = await Tesseract.recognize(idDocument.path, 'eng');
        const normalizedOcrText = text.toLowerCase();

        let isNameMatch = false;
        if (userName) {
            const firstName = userName.toLowerCase().trim().split(' ')[0];
            if (firstName.length > 1 && normalizedOcrText.includes(firstName)) {
                isNameMatch = true;
            }
        }

        // 2. Perform Biometric Face Match
        console.log("Analyzing faces mathematically...");
        const img1 = await canvas.loadImage(idDocument.path);
        const img2 = await canvas.loadImage(selfie.path);

        const detections1 = await faceapi.detectSingleFace(img1).withFaceLandmarks().withFaceDescriptor();
        const detections2 = await faceapi.detectSingleFace(img2).withFaceLandmarks().withFaceDescriptor();

        let isFaceMatched = false;
        let finalDistance = 1.0;

        if (detections1 && detections2) {
            finalDistance = faceapi.euclideanDistance(detections1.descriptor, detections2.descriptor);
            isFaceMatched = finalDistance < 0.6; // Threshold matching industry standards
        } else {
            console.log("Failed to detect face on one of the documents.");
        }

        const matchAccuracy = Math.max(0, ((1 - finalDistance) * 100)).toFixed(2);
        const isOverallSuccess = isFaceMatched && isNameMatch;

        if (isOverallSuccess) {
            // (In a real app, update DB: prisma.user.update(...) where isVerified = true)
            return res.status(200).json({
                message: "Verification Successful via Backend",
                extractedText: text.substring(0, 150) + "...",
                matched: true,
                confidence: matchAccuracy,
                distance: finalDistance.toFixed(2),
                isNameMatch: isNameMatch
            });
        } else {
            return res.status(401).json({
                message: "Verification Failed via Backend",
                extractedText: text.substring(0, 50) + "...[MISMATCH]",
                matched: false,
                confidence: matchAccuracy,
                distance: finalDistance.toFixed(2),
                isNameMatch: isNameMatch
            });
        }
    } catch (error) {
        console.error("Backend Verification Protocol Failed:", error);
        res.status(500).json({ message: 'Internal Server Error during verification logic.' });
    }
};
