import { env } from './config/env';
import app from './app';

const PORT = env.PORT || 7008;

app.listen(PORT, () => {
  console.log(`\nServer running on http://localhost:${PORT}`);
  console.log(`Environment: ${env.NODE_ENV}`);
  console.log(`Frontend URL: ${env.FRONTEND_URL}`);
  console.log(`API Health: http://localhost:${PORT}/api/health\n`);
});
