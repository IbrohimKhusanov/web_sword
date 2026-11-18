import dotenv from 'dotenv';
import { createApp } from '../src/server/app.ts';

dotenv.config();

const app = createApp();

export default app;
