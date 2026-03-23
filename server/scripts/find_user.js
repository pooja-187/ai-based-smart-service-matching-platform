const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function findUser(email) {
    try {
        const user = await prisma.user.findUnique({
            where: { email },
            include: { helperProfile: true }
        });
        if (user) {
            console.log('User found:', JSON.stringify(user, null, 2));
        } else {
            console.log('User not found:', email);
        }
    } catch (err) {
        console.error('Error:', err);
    } finally {
        await prisma.$disconnect();
    }
}

findUser('tismy@gmail.com');
