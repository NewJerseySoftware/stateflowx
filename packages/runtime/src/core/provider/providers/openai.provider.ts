import type {
  AgentProvider,
  ProviderExecutionRequest,
} from '../provider-execution-request.interface.js';

/**
 * Loads the SDK on first precheck or execution, including fallback selection.
 * Creates a client per call using `OPENAI_API_KEY`, not the request key.
 */
export class OpenAIProvider implements AgentProvider {

  /**
   * Sends the prompt as the sole input to `gpt-5` through the Responses API.
   * Returns `output_text` unchanged, including an empty string. SDK loading,
   * client creation and request failures propagate unchanged.
   */
  async execute(
    request: ProviderExecutionRequest
  ): Promise<string> {

    //console.log('OpenAI prompt:', request.prompt);

    const { default: OpenAI } = await import('openai');
    const client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    const response = await client.responses.create({
      model: 'gpt-5',
      input: request.prompt,
    });

    const text = response.output_text;

    //console.log('OpenAI response:', text);

    return text;
  }

  /**
   * Sends `ping` through the same model and API. Resolves without a value or
   * propagates the original SDK loading, client creation or request failure.
   */
  async precheck(): Promise<void> {

    const { default: OpenAI } = await import('openai');
    const client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    await client.responses.create({
      model: 'gpt-5',
      input: 'ping',
    });
  }
}
