const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// ─────────────────────────────────────────────────
// POST /api/requests
// Create a new service request (REQUESTER only)
// ─────────────────────────────────────────────────
const createRequest = async (req, res) => {
    try {
        const { title, description, category, urgency, location, targetHelperIds } = req.body;

        if (!title || !description || !category) {
            return res.status(400).json({ message: 'title, description and category are required.' });
        }

        const validCategories = ['electrical', 'plumbing', 'it', 'repair', 'gardening', 'cooking', 'transport', 'tutoring', 'general'];
        const validUrgencies = ['urgent', 'normal', 'flexible'];

        if (!validCategories.includes(category.toLowerCase())) {
            return res.status(400).json({ message: `Invalid category. Must be one of: ${validCategories.join(', ')}` });
        }

        // Logic for targeted requests:
        // Connect to targeted helpers if provided
        let targetedHelpersConnect = undefined;
        if (targetHelperIds && Array.isArray(targetHelperIds) && targetHelperIds.length > 0) {
            console.log(`Request ${title} targeted to helpers: ${targetHelperIds.join(', ')}`);
            targetedHelpersConnect = {
                connect: targetHelperIds.map(id => ({ id: parseInt(id) }))
            };
        }

        const serviceRequest = await prisma.serviceRequest.create({
            data: {
                requesterId: req.user.id,
                title: title.trim(),
                description: description.trim(),
                category: category.toLowerCase(),
                urgency: validUrgencies.includes(urgency?.toLowerCase()) ? urgency.toLowerCase() : 'normal',
                status: 'OPEN',
                location: location?.trim() || null,
                ...(targetedHelpersConnect && { targetedHelpers: targetedHelpersConnect })
            },
            include: {
                requester: { select: { id: true, name: true, email: true } },
                targetedHelpers: { select: { id: true } }
            }
        });

        return res.status(201).json({
            message: 'Service request created successfully.',
            request: serviceRequest
        });
    } catch (err) {
        console.error('createRequest error:', err);
        return res.status(500).json({ message: 'Failed to create service request.' });
    }
};

// ─────────────────────────────────────────────────
// GET /api/requests/mine
// Get all requests submitted by the logged-in requester
// ─────────────────────────────────────────────────
const getMyRequests = async (req, res) => {
    try {
        const requests = await prisma.serviceRequest.findMany({
            where: { requesterId: req.user.id },
            orderBy: { createdAt: 'desc' },
            include: {
                requester: { select: { id: true, name: true } }
            }
        });

        return res.json({ requests });
    } catch (err) {
        console.error('getMyRequests error:', err);
        return res.status(500).json({ message: 'Failed to fetch your requests.' });
    }
};

// ─────────────────────────────────────────────────
// GET /api/requests/available
// Returns OPEN requests filtered by helper's skills
// ─────────────────────────────────────────────────
const getAvailableRequests = async (req, res) => {
    try {
        // Load helper profile to get their skills
        const helperUser = await prisma.user.findUnique({
            where: { id: req.user.id },
            include: { helperProfile: true }
        });

        const helperProfile = helperUser?.helperProfile;

        // Map skill keywords → category keys
        const SKILL_TO_CATEGORY = {
            'electrical': 'electrical', 'electrician': 'electrical', 'wiring': 'electrical', 'elec': 'electrical',
            'plumbing': 'plumbing', 'plumber': 'plumbing', 'pipes': 'plumbing', 'plumping': 'plumbing', 'plump': 'plumbing',
            'it': 'it', 'computer': 'it', 'network': 'it', 'tech': 'it', 'software': 'it',
            'repair': 'repair', 'mechanic': 'repair', 'handyman': 'repair',
            'gardening': 'gardening', 'garden': 'gardening', 'landscaping': 'gardening',
            'cooking': 'cooking', 'chef': 'cooking', 'catering': 'cooking',
            'transport': 'transport', 'driver': 'transport', 'delivery': 'transport',
            'tutoring': 'tutoring', 'teaching': 'tutoring', 'education': 'tutoring', 'tutor': 'tutoring',
        };

        // 1) Enforce Admin Approval
        if (helperProfile?.verificationStatus !== 'APPROVED') {
            return res.json({
                requests: [],
                matchedCategories: [],
                isFiltered: false
            });
        }

        let matchedCategories = [];

        if (helperProfile?.skills) {
            const skills = helperProfile.skills
                .toLowerCase()
                .split(',')
                .map(s => s.trim())
                .filter(Boolean); // Filter out empty strings from trailing commas

            console.log("Helper skills parsed:", skills);

            skills.forEach(skill => {
                // Direct match
                if (SKILL_TO_CATEGORY[skill]) {
                    matchedCategories.push(SKILL_TO_CATEGORY[skill]);
                } else {
                    // Partial match — check if any key is contained in the skill string
                    Object.entries(SKILL_TO_CATEGORY).forEach(([key, cat]) => {
                        if (skill.length >= 2 && (skill.includes(key) || key.includes(skill))) {
                            matchedCategories.push(cat);
                        }
                    });
                }
            });
            // Deduplicate
            matchedCategories = [...new Set(matchedCategories)];
        }

        console.log("Matched categories:", matchedCategories);

        // If the helper's skills don't match any system categories, they shouldn't see anything.
        if (matchedCategories.length === 0) {
            return res.json({
                requests: [],
                matchedCategories: [],
                isFiltered: true
            });
        }

        // Build filter — restrict strictly to matched categories
        // Ensure request is either broadcast broadly OR explicitly targeted to this helper
        const whereClause = {
            status: 'OPEN',
            category: { in: matchedCategories },
            OR: [
                { targetedHelpers: { none: {} } },
                { targetedHelpers: { some: { id: req.user.id } } }
            ]
        };

        const requests = await prisma.serviceRequest.findMany({
            where: whereClause,
            orderBy: [{ urgency: 'asc' }, { createdAt: 'desc' }],
            include: {
                requester: { select: { id: true, name: true } }
            }
        });

        return res.json({
            requests,
            matchedCategories,
            isFiltered: matchedCategories.length > 0
        });
    } catch (err) {
        console.error('getAvailableRequests error:', err);
        return res.status(500).json({ message: 'Failed to fetch available requests.' });
    }
};

// ─────────────────────────────────────────────────
// GET /api/requests/:id
// Get a single request by ID
// ─────────────────────────────────────────────────
const getRequestById = async (req, res) => {
    try {
        const { id } = req.params;
        const request = await prisma.serviceRequest.findUnique({
            where: { id: parseInt(id) },
            include: {
                requester: { select: { id: true, name: true, phone: true } },
                helper:    { select: { id: true, name: true, phone: true } }
            }
        });

        if (!request) return res.status(404).json({ message: 'Request not found.' });
        return res.json({ request });
    } catch (err) {
        console.error('getRequestById error:', err);
        return res.status(500).json({ message: 'Failed to fetch request.' });
    }
};

// ─────────────────────────────────────────────────
// PATCH /api/requests/:id/status
// Update request status (helper accept / admin manage)
// ─────────────────────────────────────────────────
const updateRequestStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const userId = req.user.id;
        const userRole = req.user.role;

        const validStatuses = ['OPEN', 'MATCHED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
        }

        const existing = await prisma.serviceRequest.findUnique({
            where: { id: parseInt(id) }
        });

        if (!existing) {
            return res.status(404).json({ message: 'Request not found.' });
        }

        // Security Checks
        if (status === 'IN_PROGRESS' || status === 'COMPLETED') {
            if (existing.helperId !== userId && userRole !== 'ADMIN') {
                return res.status(403).json({ message: 'Only the assigned helper can start or complete this job.' });
            }
        }

        if (status === 'CANCELLED') {
            if (existing.requesterId !== userId && userRole !== 'ADMIN') {
                return res.status(403).json({ message: 'Only the requester can cancel this request.' });
            }
        }

        const updated = await prisma.serviceRequest.update({
            where: { id: parseInt(id) },
            data: { status },
        });

        return res.json({ message: 'Request status updated.', request: updated });
    } catch (err) {
        console.error('updateRequestStatus error:', err);
        return res.status(500).json({ message: 'Failed to update request status.' });
    }
};

// ─────────────────────────────────────────────────
// POST /api/requests/:id/accept
// Helper accepts an open request
// ─────────────────────────────────────────────────
const acceptRequest = async (req, res) => {
    try {
        const { id } = req.params;
        const requestId = parseInt(id);

        const existing = await prisma.serviceRequest.findUnique({
            where: { id: requestId }
        });

        if (!existing) return res.status(404).json({ message: 'Request not found.' });
        if (existing.status !== 'OPEN') {
            return res.status(409).json({ message: 'This request has already been accepted by another helper.' });
        }

        const updated = await prisma.serviceRequest.update({
            where: { id: requestId },
            data: { status: 'MATCHED', helperId: req.user.id },
            include: { requester: { select: { id: true, name: true, phone: true } } }
        });

        return res.json({ message: 'Request accepted successfully.', request: updated });
    } catch (err) {
        console.error('acceptRequest error:', err);
        return res.status(500).json({ message: 'Failed to accept request.' });
    }
};

// ─────────────────────────────────────────────────
// GET /api/requests/helper-stats
// Dashboard stats for the logged-in helper
// ─────────────────────────────────────────────────
const getHelperStats = async (req, res) => {
    try {
        const helperId = req.user.id;

        const [accepted, inProgress, completed] = await Promise.all([
            prisma.serviceRequest.count({ where: { helperId, status: 'MATCHED' } }),
            prisma.serviceRequest.count({ where: { helperId, status: 'IN_PROGRESS' } }),
            prisma.serviceRequest.count({ where: { helperId, status: 'COMPLETED' } }),
        ]);

        // Jobs accepted by this helper (all statuses)
        const myJobs = await prisma.serviceRequest.findMany({
            where: { helperId },
            orderBy: { updatedAt: 'desc' },
            take: 10,
            include: { requester: { select: { id: true, name: true } } }
        });

        return res.json({ stats: { accepted, inProgress, completed, total: accepted + inProgress + completed }, myJobs });
    } catch (err) {
        console.error('getHelperStats error:', err);
        return res.status(500).json({ message: 'Failed to fetch helper stats.' });
    }
};

// ─────────────────────────────────────────────────
// GET /api/requests/poll-status
// Requester polls this every 30s to detect changes
// Returns requests updated since ?since=<ISO timestamp>
// ─────────────────────────────────────────────────
const getPollStatus = async (req, res) => {
    try {
        const { since } = req.query;
        const sinceDate = since ? new Date(since) : new Date(Date.now() - 60000);

        const updated = await prisma.serviceRequest.findMany({
            where: {
                requesterId: req.user.id,
                updatedAt: { gt: sinceDate },
            },
            select: {
                id: true,
                title: true,
                status: true,
                updatedAt: true,
                helper: {
                    select: { id: true, name: true }
                }
            }
        });

        return res.json({ updates: updated, checkedAt: new Date().toISOString() });
    } catch (err) {
        console.error('getPollStatus error:', err);
        return res.status(500).json({ message: 'Poll failed.' });
    }
};

module.exports = {
    createRequest,
    getMyRequests,
    getAvailableRequests,
    getRequestById,
    updateRequestStatus,
    acceptRequest,
    getHelperStats,
    getPollStatus,
};
