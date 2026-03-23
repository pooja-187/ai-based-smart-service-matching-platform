const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const user = await prisma.user.findUnique({
        where: { email: 'saba@gmail.com' },
        select: { id: true, name: true, email: true, role: true, phone: true }
    });
    console.log('Saba user:', JSON.stringify(user, null, 2));

    // Also check messages for request 10 (the plumbing job)
    const msgs = await prisma.message.findMany({
        where: { requestId: 10 },
        include: { sender: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'asc' }
    });
    console.log(`Messages in request #10: ${msgs.length}`);
    msgs.forEach(m => console.log(`  [${m.sender.name}] ${m.text} at ${m.createdAt}`));
    
    await prisma.$disconnect();
}

main();
