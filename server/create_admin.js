const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const prisma = new PrismaClient();

async function main() {
    const email = 'admin@admin.com';
    const password = 'admin';
    const hashedPassword = await bcrypt.hash(password, 10);

    const existingAdmin = await prisma.user.findUnique({ where: { email } });

    if (existingAdmin) {
        console.log('Admin already exists!');
        console.log('Email:', existingAdmin.email);
        console.log('You can use the password you originally set. If you forgot, let me know and I can reset it.');
    } else {
        const admin = await prisma.user.create({
            data: {
                name: 'Super Admin',
                email,
                phone: '0000000000',
                password: hashedPassword,
                role: 'ADMIN'
            }
        });
        console.log('Admin created successfully!');
        console.log('Email:', email);
        console.log('Password:', password);
    }
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
