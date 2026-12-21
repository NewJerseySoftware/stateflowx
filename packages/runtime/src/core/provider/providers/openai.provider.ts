import OpenAI from 'openai';

import {
  AgentProvider,
  ProviderExecutionRequest,
} from '../provider-execution-request.interface.js';

/** Creates a client per call using `OPENAI_API_KEY`, not the request key. */
export class OpenAIProvider implements AgentProvider {

  /**
   * Sends the prompt as the sole input to `gpt-5` through the Responses API.
   * Returns `output_text` unchanged, including an empty string. Client creation
   * and request failures reject the promise without local error handling.
   */
  async execute(
    request: ProviderExecutionRequest
  ): Promise<string> {

    //console.log('OpenAI prompt:', request.prompt);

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
   * Sends `ping` through the same model and API. A resolved request completes
   * the check without inspecting the response; failures propagate to the caller.
   */
  async precheck(): Promise<void> {

    const client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    await client.responses.create({
      model: 'gpt-5',
      input: 'ping',
    });
  }
}