import { GoogleGenerativeAI } from '@google/generative-ai';

import {
  AgentProvider,
  ProviderExecutionRequest,
} from '../provider-execution-request.interface.js';

/** Creates a Gemini client per call using `GEMINI_API_KEY`, not the request key. */
export class GeminiProvider implements AgentProvider {

  /**
   * Sends only the prompt to `gemini-2.5-flash` and returns the result of
   * `response.text()` without checking for empty text. Logs and rethrows
   * errors from client setup, generation or text extraction.
   */
  async execute(
    request: ProviderExecutionRequest
  ): Promise<string> {

    try {

      //console.log('Gemini prompt:', request.prompt);

      const genAI = new GoogleGenerativeAI(
        process.env.GEMINI_API_KEY!
      );

      const model = genAI.getGenerativeModel({
        model: 'gemini-2.5-flash',
      });

      const result =
        await model.generateContent(request.prompt);

      const text = result.response.text();

      //console.log('Gemini response:', text);

      return text;

    } catch (error) {

      console.error(
        'Gemini execution failed:',
        error
      );

      throw error;
    }
  }

  /**
   * Sends `ping` to the same model and waits for generation without extracting
   * response text. Failures reject without the execution method's error log.
   */
  async precheck(): Promise<void> {

    const genAI = new GoogleGenerativeAI(
      process.env.GEMINI_API_KEY!
    );

    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
    });

    await model.generateContent('ping');
  }
}
