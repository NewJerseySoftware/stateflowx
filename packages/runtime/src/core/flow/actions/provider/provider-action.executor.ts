import { ProviderAction } from '@stateflowx/common';
import { RuntimeContext } from '../../../runtime/runtime-context.interface.js';


/** Resolves a flow prompt and delegates provider selection to the runtime. */
export class ProviderActionExecutor {

    constructor(
        private readonly runtime: RuntimeContext
    ) { }

    /**
     * Reads prior results in connector order without changing the action or map.
     * Each input supplies a JSON replacement string for the first matching
     * `{{actionId}}` in the current prompt. Sequences such as `$&` expand.
     * Missing or undefined inputs and serialization errors reject before
     * dispatch, even if the prompt has no corresponding token.
     *
     * Logs the resolved prompt when requested, then passes the runtime's
     * current API key and prompt to the manager. Its result or rejection
     * propagates without parsing the response.
     */
    async execute(
        action: ProviderAction,
        results: Map<string, unknown>
    ): Promise<unknown> {

        let resolvedPrompt = action.prompt;

        for (const connector of action.inputConnectors ?? []) {

            const input =
                results.get(connector.actionId);

            if (input === undefined) {
                throw new Error(
                    `Input not available: ${connector.actionId}`
                );
            }

            resolvedPrompt = resolvedPrompt.replace(
                `{{${connector.actionId}}}`,
                JSON.stringify(input)
            );
        }

        if (action.log) {
            console.log(
                '[RESOLVED PROMPT]',
                resolvedPrompt
            );
        }

        const result =
            await this.runtime.providers.execute(
                action.provider,
                {
                    prompt: resolvedPrompt,
                    apiKey: this.runtime.apiKey,
                }
            );

        return result;
    }
}