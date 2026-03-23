const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkHelpers() {
    try {
        const helpers = await prisma.user.findMany({
            where: { role: 'HELPER' },
            include: { helperProfile: true }
        });
        console.log('--- HELPERS IN DB ---');
        helpers.forEach(h => {
            console.log(`- ${h.name} (${h.email}) - Status: ${h.helperProfile?.verificationStatus} - Skills: ${h.helperProfile?.skills}`);
        });
    } catch (err) {
        console.error(err);
    } finally {
        await prisma.$disconnect();
    }
}

checkHelpers();
