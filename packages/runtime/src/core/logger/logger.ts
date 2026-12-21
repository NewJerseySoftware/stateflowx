import pino from 'pino';

/**
 * Shared Pino instance configured when this module loads. Only the exact
 * `NODE_ENV` value `production` leaves the transport unspecified. All other
 * values, including an unset variable, select colorized `pino-pretty` output
 * with time formatted as `HH:MM:ss` and PID and hostname hidden.
 */
export const logger = pino({
  transport:
    process.env.NODE_ENV !== 'production'
      ? {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'HH:MM:ss',
            ignore: 'pid,hostname',
          },
        }
      : undefined,
});
