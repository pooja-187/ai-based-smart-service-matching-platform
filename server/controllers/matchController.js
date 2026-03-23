const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const getMatchingHelpers = async (req, res) => {
    try {
        const { category } = req.query;

        if (!category) {
            return res.status(400).json({ message: 'Category is required for matching.' });
        }

        // Map skill keywords → category keys (consistent with requestController)
        const SKILL_TO_CATEGORY = {
            'electrical': 'electrical', 'electrician': 'electrical', 'wiring': 'electrical', 'elec': 'electrical', 'electrition': 'electrical',
            'plumbing': 'plumbing', 'plumber': 'plumbing', 'pipes': 'plumbing', 'plumping': 'plumbing', 'plump': 'plumbing',
            'it': 'it', 'computer': 'it', 'network': 'it', 'tech': 'it', 'software': 'it',
            'repair': 'repair', 'mechanic': 'repair', 'handyman': 'repair',
            'gardening': 'gardening', 'garden': 'gardening', 'landscaping': 'gardening',
            'cooking': 'cooking', 'chef': 'cooking', 'catering': 'cooking',
            'transport': 'transport', 'driver': 'transport', 'delivery': 'transport',
            'tutoring': 'tutoring', 'teaching': 'tutoring', 'education': 'tutoring', 'tutor': 'tutoring',
        };

        // Fetch all approved helpers
        const helpers = await prisma.user.findMany({
            where: {
                role: 'HELPER',
                helperProfile: {
                    verificationStatus: 'APPROVED'
                }
            },
            include: {
                helperProfile: true
            }
        });

        // Filter helpers by category
        const matchedHelpers = helpers.filter(helper => {
            if (!helper.helperProfile || !helper.helperProfile.skills) return false;

            const skills = helper.helperProfile.skills
                .toLowerCase()
                .split(',')
                .map(s => s.trim())
                .filter(Boolean);

            return skills.some(skill => {
                // Direct match
                if (SKILL_TO_CATEGORY[skill] === category.toLowerCase()) return true;

                // Partial match
                return Object.entries(SKILL_TO_CATEGORY).some(([key, cat]) => {
                    if (cat === category.toLowerCase() && (skill.includes(key) || key.includes(skill))) {
                        return true;
                    }
                    return false;
                });
            });
        });

        // Map to a clean response
        const results = matchedHelpers.map(h => ({
            id: h.id,
            name: h.name,
            email: h.email,
            phone: h.phone,
            skills: h.helperProfile.skills,
            experience: h.helperProfile.experienceDetails,
            isAvailable: h.helperProfile.isAvailable,
            // Add a mock rating since it's not in schema yet
            rating: (4 + Math.random()).toFixed(1)
        }));

        return res.json({ helpers: results });
    } catch (err) {
        console.error('getMatchingHelpers error:', err);
        return res.status(500).json({ message: 'Failed to find matching helpers.' });
    }
};

module.exports = {
    getMatchingHelpers
};
