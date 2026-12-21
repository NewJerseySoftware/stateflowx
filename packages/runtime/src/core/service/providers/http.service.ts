import {
  logger,
} from '../../logger/logger.js';

/** Request settings retained by the service returned from `createHttpService`. */
export interface HttpServiceConfig {
  name: string;

  type: 'http';

  /** Defaults to GET, which sends neither the execution input nor the configured body. */
  method?: 'GET' | 'POST';

  /** `mock://weather` and `mock://echo` resolve locally without a request. */
  url: string;

  /** Merged after the default JSON header, so an exact `Content-Type` key overrides it. */
  headers?: Record<string, string>;

  /** POST fallback when execution input is `undefined`. An explicit `null` overrides it. */
  body?: unknown;
}

/**
 * Copies the registration name and reads request settings from the supplied
 * configuration on each execution. Creation makes no HTTP request.
 *
 * @throws Synchronously if computing the debug length of a truthy body
 * fails during JSON serialization or produces no string, even for GET or mocks.
 */
export function createHttpService(
  config: HttpServiceConfig
) {
  logger.debug(
    {
      name: config.name,

      body: config.body
        ? JSON.stringify(
          config.body
        ).length
        : 0,
    },
    'Http service created'
  );

  return {
    name: config.name,

    /**
     * Weather returns a fixed observation; echo wraps the input as `received`.
     * For HTTP, a defined POST body is JSON-stringified. Non-OK responses
     * reject with status and status text. Every OK response is parsed as JSON,
     * so empty or invalid JSON rejects along with encoding and fetch failures.
     */
    async execute(
      input?: unknown
    ) {
      //
      // MOCK SERVICES
      //
      if (
        config.url ===
        'mock://weather'
      ) {
        logger.info(
          {
            service: config.name,
          },
          'Executing mock weather service'
        );

        return {
          current_weather: {
            temperature: 72,
            weathercode: 1,
            city: 'Newark',
            condition: 'Clear',
          },
        };
      }


      if (config.url === 'mock://echo') {
        logger.info(
          {
            service: config.name,
          },
          'Executing mock echo service'
        );

        return {
          received: input,
        };
      }


      const method =
        config.method ?? 'GET';

      const requestBody =
        input !== undefined
          ? input
          : config.body;

      const response =
        await fetch(config.url, {
          method,

          headers: {
            ...(requestBody !==
              undefined &&
              method !== 'GET'
              ? {
                'Content-Type':
                  'application/json',
              }
              : {}),

            ...config.headers,
          },

          body:
            requestBody !==
              undefined &&
              method !== 'GET'
              ? JSON.stringify(
                requestBody
              )
              : undefined,
        });

      if (!response.ok) {
        throw new Error(
          `HTTP ${response.status}: ${response.statusText}`
        );
      }

      return response.json();
    },
  };
}
