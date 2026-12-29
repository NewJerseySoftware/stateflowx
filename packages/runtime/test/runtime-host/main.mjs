import 'dotenv/config';

import settings from './settings.config.json'
  with { type: 'json' };

import { bootstrapRuntimeHost } from '@stateflowx/runtime';

const { default: config } =
  await import(`./configs/${settings.config}`);

const runtime =
  await bootstrapRuntimeHost(config);
