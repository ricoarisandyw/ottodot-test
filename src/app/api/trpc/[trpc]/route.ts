import { fetchRequestHandler } from '@trpc/server/adapters/fetch';
import { appRouter } from '@/server/routers/_app';
import { createTRPCContext } from '@/server/trpc';
import { logger } from '@/lib/logger';


const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: '/api/trpc',
    req,
    router: appRouter,
    createContext: () => createTRPCContext(),
    onError: ({ path, error }) => {
      logger.error(`❌ tRPC failed on ${path ?? '<no-path>'}:`, {
        path,
        error: error.message,
        stack: error.stack,
      });
    },
  });

export { handler as GET, handler as POST };


