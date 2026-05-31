import app from './app';
import { logger } from './middlewares/logger';
import prisma from './prismaClient';

const PORT = parseInt(process.env.PORT ?? '3000', 10);

async function main() {
  try {
    await prisma.$connect();
    logger.info('Connected to PostgreSQL');

    app.listen(PORT, () => {
      logger.info(`API running on http://localhost:${PORT}`);
      logger.info(`Optimizer expected at ${process.env.OPTIMIZER_URL ?? 'http://localhost:8000'}`);
    });
  } catch (err) {
    logger.error('Failed to start server', { err });
    process.exit(1);
  }
}

process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

main();
