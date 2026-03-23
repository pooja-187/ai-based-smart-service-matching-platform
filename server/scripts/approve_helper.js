const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function approveHelper(email) {
    try {
        const user = await prisma.user.findUnique({
            where: { email },
            include: { helperProfile: true }
        });
        if (!user || user.role !== 'HELPER') {
            console.log('User not found or not a helper');
            return;
        }
        await prisma.helperProfile.update({
            where: { userId: user.id },
            data: { verificationStatus: 'APPROVED', isAvailable: true }
        });
        console.log(`Helper ${email} APPROVED`);
    } catch (err) {
        console.error(err);
    } finally {
        await prisma.$disconnect();
    }
}

const email = process.argv[2];
if (email) approveHelper(email);
else console.log('Provide email');
