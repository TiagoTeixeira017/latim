import prisma from '../prismaClient';

export interface ScheduleFilters {
  date?: string;
  roomId?: string;
  doctorId?: string;
}

const include = {
  patient: true,
  doctor: true,
  room: true,
};

export async function findScheduled(filters: ScheduleFilters) {
  const where: Record<string, unknown> = { status: 'SCHEDULED' };

  if (filters.roomId) {
    where.assignedRoomId = filters.roomId;
  }

  if (filters.doctorId) {
    where.assignedDoctorId = filters.doctorId;
  }

  if (filters.date) {
    const dayStart = new Date(`${filters.date}T00:00:00.000Z`);
    const dayEnd = new Date(`${filters.date}T23:59:59.999Z`);
    where.scheduledStart = { gte: dayStart, lte: dayEnd };
  }

  return prisma.surgery.findMany({
    where,
    orderBy: [{ assignedRoomId: 'asc' }, { scheduledStart: 'asc' }],
    include,
  });
}
