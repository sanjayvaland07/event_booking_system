import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcryptjs';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { UserRole } from '../src/generated/prisma/enums.js';

const SALT_ROUNDS = 12;

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is required to seed.');
  }

  const adminName = (process.env.ADMIN_NAME ?? 'System Admin').trim();
  const adminEmail = (process.env.ADMIN_EMAIL ?? 'admin@eventpass.com')
    .trim()
    .toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'Admin@1234';

  const adapter = new PrismaPg({ connectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    const existing = await prisma.user.findFirst({
      where: {
        email: { equals: adminEmail, mode: 'insensitive' },
      },
      select: { id: true, email: true, role: true },
    });

    if (existing) {
      if (existing.role !== UserRole.admin) {
        await prisma.user.update({
          where: { id: existing.id },
          data: { role: UserRole.admin },
        });
        console.log(`Promoted existing user ${existing.email} to admin.`);
      } else {
        console.log(`Admin user ${existing.email} already exists.`);
      }
      return;
    }

    const passwordHash = await bcrypt.hash(adminPassword, SALT_ROUNDS);
    const created = await prisma.user.create({
      data: {
        name: adminName,
        email: adminEmail,
        passwordHash,
        role: UserRole.admin,
      },
      select: { id: true, name: true, email: true, role: true },
    });

    console.log(`Seeded admin user: ${created.email} (${created.role})`);
  } finally {
    await prisma.$disconnect();
  }
}

await main();
