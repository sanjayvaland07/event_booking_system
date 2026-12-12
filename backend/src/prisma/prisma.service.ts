import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { PrismaClient } from "../generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
    constructor(configService: ConfigService) {
        const adapter = new PrismaPg({
            connectionString: configService.getOrThrow<string>(
                'DATABASE_URL',
            ),
        });

        super({ adapter });
    }

    async onModuleInit() {
        await this.$connect();
        console.log('PostgreSQL connected successfully!');
    }

    async onModuleDestroy() {
        await this.$disconnect();
    }
}