import "dotenv/config";
import {PrismaPg} from "@prisma/adapter-pg";
import {PrismaClient} from "@prisma/client";
import {Pool} from "pg";
import bcrypt from "bcrypt";

const connectionString = process.env.POSTGRES_URL;

if (!connectionString) {
    throw new Error("POSTGRES_URL is required to run the seed");
}

const pool = new Pool({connectionString});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({adapter});

const projectTypes = [
    {code: "web", labelEs: "Web", labelEn: "Web", icon: "globe", sortOrder: 10},
    {code: "mobile", labelEs: "Móvil", labelEn: "Mobile", icon: "phone", sortOrder: 20},
    {code: "desktop", labelEs: "Escritorio", labelEn: "Desktop", icon: "desktop", sortOrder: 30},
    {code: "game", labelEs: "Juego", labelEn: "Game", icon: "gamepad", sortOrder: 40},
    {code: "cli", labelEs: "CLI", labelEn: "CLI", icon: "terminal", sortOrder: 50},
    {code: "other", labelEs: "Otro", labelEn: "Other", icon: "sparkles", sortOrder: 60},
];

const projectStatuses = [
    {code: "finished", labelEs: "Terminado", labelEn: "Finished", icon: "check", sortOrder: 10},
    {code: "inProgress", labelEs: "En progreso", labelEn: "In progress", icon: "rocket", sortOrder: 20},
    {code: "pending", labelEs: "Pendiente", labelEn: "Pending", icon: "clock", sortOrder: 30},
    {code: "discontinued", labelEs: "Descontinuado", labelEn: "Discontinued", icon: "x-circle", sortOrder: 40},
];

const projectImageTemplates = [
    {
        code: "laptop",
        labelEs: "Laptop",
        labelEn: "Laptop",
        category: "desktop",
        metadata: {screen: {x: 13, y: 11, width: 74, height: 54, radius: 1.5}},
        sortOrder: 10,
    },
    {
        code: "monitor",
        labelEs: "Monitor",
        labelEn: "Monitor",
        category: "desktop",
        metadata: {screen: {x: 10, y: 8, width: 80, height: 55, radius: 1}},
        sortOrder: 20,
    },
    {
        code: "mobile",
        labelEs: "Móvil",
        labelEn: "Mobile",
        category: "mobile",
        metadata: {screen: {x: 18, y: 8, width: 64, height: 82, radius: 5}},
        sortOrder: 30,
    },
    {
        code: "tablet",
        labelEs: "Tablet",
        labelEn: "Tablet",
        category: "mobile",
        metadata: {screen: {x: 10, y: 8, width: 80, height: 82, radius: 3}},
        sortOrder: 40,
    },
    {
        code: "browser",
        labelEs: "Ventana web",
        labelEn: "Browser window",
        category: "web",
        metadata: {screen: {x: 4, y: 12, width: 92, height: 82, radius: 1}},
        sortOrder: 50,
    },
];

interface AdminUser {
    name: string;
    lastname: string;
    username: string;
    email: string;
    password: string;
    roleId: number;
}

async function main() {
    const env = process.env;

    const userAdmin: AdminUser = {
        name: env.ADMIN_NAME || "Super",
        lastname: env.ADMIN_LASTNAME || "Admin",
        username: env.ADMIN_USERNAME || "admin",
        email: env.ADMIN_EMAIL || "admin@example.com",
        password: env.ADMIN_PASSWORD || "admin123",
        roleId: env.ADMIN_ROLE_ID ? parseInt(env.ADMIN_ROLE_ID) : 1,
    };

    const passwordHash = await bcrypt.hash(userAdmin.password, 10);

    const adminRole = await prisma.role.upsert({
        where: { name: "admin" },
        update: {},
        create: {
            name: "admin",
            description: "Administrator role with full access",
        },
    });

    await prisma.permissionContext.createMany({
        data: [
            { name: "users", description: "User management" },
            { name: "projects", description: "Project management" },
            { name: "profiles", description: "Profile management" },
        ],
        skipDuplicates: true,
    });

    const allContexts = await prisma.permissionContext.findMany();

    for (const item of projectTypes) {
        await prisma.projectTypeOption.upsert({
            where: {code: item.code},
            update: {...item, active: true, deleted: false},
            create: item,
        });
    }

    for (const item of projectStatuses) {
        await prisma.projectStatusOption.upsert({
            where: {code: item.code},
            update: {...item, active: true, deleted: false},
            create: item,
        });
    }

    for (const item of projectImageTemplates) {
        await prisma.projectImageTemplate.upsert({
            where: {code: item.code},
            update: {...item, active: true, deleted: false},
            create: item,
        });
    }

    for (const ctx of allContexts) {
        await prisma.permission.upsert({
            where: {
                roleId_contextId: {
                    roleId: adminRole.id,
                    contextId: ctx.id,
                },
            },
            update: {},
            create: {
                name: `admin_${ctx.name}`,
                roleId: adminRole.id,
                contextId: ctx.id,
                read: true,
                write: true,
                edit: true,
                delete: true,
            },
        });
    }

    const existingAdmin = await prisma.user.findUnique({
        where: { email: userAdmin.email },
    });

    if (!existingAdmin) {
        await prisma.user.create({
            data: {
                name: userAdmin.name,
                lastname: userAdmin.lastname,
                username: userAdmin.username,
                email: userAdmin.email,
                password: passwordHash,
                roleId: adminRole.id,
            },
        });

        console.log("Seed completed");
    } else {
        console.log("Admin already exists, seed omitted");
    }
}

main()
    .catch((e) => {
        console.error("Error in seed", e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
        await pool.end();
    });

