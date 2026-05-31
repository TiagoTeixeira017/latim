import { Router } from 'express';
import * as doctors     from '../controllers/doctorController';
import * as patients    from '../controllers/patientController';
import * as rooms       from '../controllers/roomController';
import * as surgeries   from '../controllers/surgeryController';
import * as hpr         from '../controllers/hprController';
import * as schedule    from '../controllers/scheduleController';
import * as optimization from '../controllers/optimizationController';

const router = Router();

// ── Doctors ──────────────────────────────────────────────────────────────────
router.get   ('/doctors',     doctors.getAll);
router.post  ('/doctors',     doctors.post);
router.get   ('/doctors/:id', doctors.getOne);
router.put   ('/doctors/:id', doctors.put);
router.delete('/doctors/:id', doctors.del);

// ── Patients ─────────────────────────────────────────────────────────────────
router.get   ('/patients',     patients.getAll);
router.post  ('/patients',     patients.post);
router.get   ('/patients/:id', patients.getOne);
router.put   ('/patients/:id', patients.put);
router.delete('/patients/:id', patients.del);

// ── Rooms ────────────────────────────────────────────────────────────────────
router.get   ('/rooms',     rooms.getAll);
router.post  ('/rooms',     rooms.post);
router.get   ('/rooms/:id', rooms.getOne);
router.put   ('/rooms/:id', rooms.put);
router.delete('/rooms/:id', rooms.del);

// ── Surgeries (dispara otimizador automaticamente em writes) ──────────────────
router.get   ('/surgeries',     surgeries.getAll);
router.post  ('/surgeries',     surgeries.post);
router.get   ('/surgeries/:id', surgeries.getOne);
router.put   ('/surgeries/:id', surgeries.put);
router.delete('/surgeries/:id', surgeries.del);

// ── HPR ──────────────────────────────────────────────────────────────────────
router.get   ('/hpr',     hpr.getAll);
router.post  ('/hpr',     hpr.post);
router.get   ('/hpr/:id', hpr.getOne);
router.put   ('/hpr/:id', hpr.put);
router.delete('/hpr/:id', hpr.del);

// ── Schedule ─────────────────────────────────────────────────────────────────
router.get('/schedule', schedule.getSchedule);

// ── Optimization Logs + execução manual ──────────────────────────────────────
router.get ('/optimization/logs',     optimization.getLogs);
router.get ('/optimization/logs/:id', optimization.getLog);
router.post('/optimization/run',      optimization.runOptimizer);

export default router;
