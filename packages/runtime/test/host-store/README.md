# Host storage contract

Build runtime and client, then from the repository root run `sh packages/runtime/test/host-store/run.sh` with Node 22.19+. The isolated consumer redirects MySQL to a local pool double; only loopback ports are used. The strict fixture is compile-only.

`bootstrapRuntimeHost` accepts `runtime.store: { type: 'memory' }` or a MySQL configuration with host, database, user and nonempty password. The host closes stores it constructs. Injected stores remain caller-owned; `false` disables storage. Direct `createRuntime` still takes instances, not descriptions.
