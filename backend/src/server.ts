import { createApp } from './app';
import { env } from './config/env';

const app = createApp();

app.listen(env.PORT, '0.0.0.0', () => {
  console.log(
    `[Rental House Manager API] Listening on http://0.0.0.0:${env.PORT} (${env.NODE_ENV})`,
  );
});
