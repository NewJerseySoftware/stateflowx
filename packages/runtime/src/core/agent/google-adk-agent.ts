import { Agent } from '@stateflowx/common';

/** Runs an ephemeral Google ADK session with a new model, agent and runner per call. */
export class GoogleADKAgent implements Agent {

  /** Supplies the ADK agent name. Priority is retained but not used during execution. */
  constructor(
    public readonly name: string,
    public readonly priority?: number
  ) { }

  /**
   * Passes the payload key to Gemini and uses the prompt as both instruction
   * and message for user `stateflowx`. Only the message defaults to `Hello`
   * when the prompt is nullish. An omitted or null payload rejects on the
   * initial prompt read. The SDK loads on first use after that read,
   * before model construction.
   *
   * @remarks
   * Logs the prompt, each JSON-serialized event and the returned text. Event
   * serialization precedes error handling. A truthy error code rejects with
   * the event message or, if nullish, the code, even after earlier text.
   *
   * @returns The first string part of the last non-user event containing
   * a string part, after iteration ends. Parts are not concatenated. Missing
   * or empty final text rejects with the number of events consumed.
   */
  async execute(
    payload?: unknown
  ): Promise<unknown> {

    const input = payload as {
      prompt?: string;
      data?: unknown;
      apiKey?: string;
    };

    console.log(
      '[ADK INPUT PROMPT]',
      input.prompt
    );

    const { LlmAgent, InMemoryRunner, Gemini } = await import('@google/adk');

    //
    // Gemini model used by Google ADK
    //
    const model = new Gemini({
      model: 'gemini-2.5-flash',
      apiKey: input?.apiKey,
    });

    //
    // Google ADK agent
    //
    const agent = new LlmAgent({
      name: this.name,
      model,
      instruction: input?.prompt,
    });

    //
    // Ephemeral ADK runner
    //
    const runner = new InMemoryRunner({
      agent,
    });

    let eventCount = 0;
    let responseText: string | undefined;

    //
    // Execute through Google ADK.
    //
    for await (
      const event of runner.runEphemeral({
        userId: 'stateflowx',

        newMessage: {
          parts: [
            {
              text:
                input.prompt ??
                'Hello',
            },
          ],
        },
      })
    ) {

      eventCount++;

      console.log(
        `[ADK EVENT ${eventCount}]`,
        JSON.stringify(
          event,
          null,
          2
        )
      );

      //
      // Surface ADK/model errors.
      //
      if (event.errorCode) {
        throw new Error(
          event.errorMessage ??
          event.errorCode
        );
      }

      //
      // Capture text produced by the model.
      //
      const textPart =
        event.content?.parts?.find(
          (part: any) =>
            typeof part.text ===
            'string'
        );

      if (
        textPart &&
        event.author !== 'user'
      ) {
        responseText =
          textPart.text;
      }
    }

    if (responseText) {
      console.log(
        '[ADK RESPONSE]',
        responseText
      );

      return responseText;
    }

    throw new Error(
      `Google ADK completed without a response after ${eventCount} events.`
    );
  }
}
