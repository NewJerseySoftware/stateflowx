import { AgentProvider } from "./provider-execution-request.interface.js";

/** Registration retained by reference when passed directly to `ProviderManager.register`. */
export interface RegisteredAgentProvider {
    /** Registry key used for explicit selection and fallback exclusion. */
    name: string;

    /** Lower numbers run first during automatic selection; ties keep registry order. */
    priority?: number; //optional at registrtion time

    /** Execution policy for this provider only. Precheck does not use it. */
    retry: {
        /** Total calls allowed, including the initial call. */
        attempts: number;
        /** Milliseconds to wait between failed and subsequent attempts. */
        delay: number;
    };

    /** Stored on the registration but not enforced by the manager or retry helper. */
    timeout: number;

    provider: AgentProvider;
}