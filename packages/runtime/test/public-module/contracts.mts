import type { bootstrapRuntime, RuntimeApp, RuntimeContext } from '@stateflowx/runtime';

type App = Parameters<typeof bootstrapRuntime>[0][number];
type Context = Parameters<App['register']>[0];
type Assignable<Target, Source extends Target> = Source;

export type Checks = [
  Assignable<App, RuntimeApp>,
  Assignable<RuntimeApp, App>,
  Assignable<Context, RuntimeContext>,
  Assignable<RuntimeContext, Context>,
];
