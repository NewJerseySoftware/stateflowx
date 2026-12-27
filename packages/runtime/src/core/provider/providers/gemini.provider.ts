import type {
  AgentProvider,
  ProviderExecutionRequest,
} from '../provider-execution-request.interface.js';

/**
 * Loads the SDK on first precheck or execution, including fallback selection.
 * Creates a client per call using `GEMINI_API_KEY`, not the request key.
 */
export class GeminiProvider implements AgentProvider {

  /**
   * Sends only the prompt to `gemini-2.5-flash` and returns the result of
   * `response.text()` without checking for empty text. Logs and rethrows
   * errors from SDK loading, client setup, generation or text extraction.
   */
  async execute(
    request: ProviderExecutionRequest
  ): Promise<string> {

    try {

      //console.log('Gemini prompt:', request.prompt);

      const { GoogleGenerativeAI } = await import('@google/generative-ai');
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
   * response text. SDK loading and generation failures reject without logging.
   */
  async precheck(): Promise<void> {

    const { GoogleGenerativeAI } = await import('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(
      process.env.GEMINI_API_KEY!
    );

    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
    });

    await model.generateContent('ping');
  }
}
