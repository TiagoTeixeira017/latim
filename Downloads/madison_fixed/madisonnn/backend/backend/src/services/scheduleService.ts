import * as repo from '../repositories/scheduleRepository';

export async function findScheduled(filters: repo.ScheduleFilters) {
  const data = await repo.findScheduled(filters);
  return { data };
}
