import prisma from '../prismaClient';

export async function findAll(page: number, pageSize: number) {
  const skip = (page - 1) * pageSize;
  const [data, total] = await Promise.all([
    prisma.optimizationLog.findMany({
      skip,
      take: pageSize,
      orderBy: { createdAt: 'desc' },
      select: {
        id:             true,
        triggeredBy:    true,
        surgeryId:      true,
        status:         true,
        durationMs:     true,
        scheduledCount: true,
        failedCount:    true,
        objectiveValue: true,
        errorMsg:       true,
        createdAt:      true,
      },
    }),
    prisma.optimizationLog.count(),
  ]);
  return { data, total };
}

export async function findById(id: string) {
  return prisma.optimizationLog.findUnique({
    where: { id },
    select: {
      id:             true,
      triggeredBy:    true,
      surgeryId:      true,
      status:         true,
      durationMs:     true,
      scheduledCount: true,
      failedCount:    true,
      objectiveValue: true,
      errorMsg:       true,
      createdAt:      true,
    },
  });
}
