import express from 'express';
import cors from 'cors';
import { requestLogger } from './middlewares/logger';
import { errorHandler, notFound } from './middlewares/errorHandler';
import router from './routes/index';

const app = express();

app.use(cors());

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(requestLogger);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api', router);

app.use(notFound);
app.use(errorHandler);

export default app;
