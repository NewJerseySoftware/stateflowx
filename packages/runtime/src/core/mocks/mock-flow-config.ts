import { FlowConfig } from "@stateflowx/common";


/**
 * Weather fixture for the orchestrator's disabled mock branch. Importing
 * it does not register `weather.execute` or supply its dependencies.
 *
 * The `weather` service feeds a prompt requesting Gemini first. The MySQL
 * set writes the provider result to `weather:last-result` and forwards that
 * same value to `weather-consumer`, whose result becomes the route output.
 */
export const mockFlows:
    FlowConfig[] = [
        {
            name: 'Weather Analysis',
            route: 'weather.execute',
            actions: [
                {
                    id: 'weather-service',
                    type: 'service',
                    service: 'weather',
                    log: true,

                    outputConnectors: [
                        {
                            actionId:
                                'weather-provider',
                        },
                    ],
                },
                {
                    id: 'weather-provider',
                    type: 'provider',
                    provider: 'gemini',
                    log: true,

                    prompt: `
                    Return ONLY valid JSON.

                    Return exactly one array item.

                    Schema:

                    [
                        {
                        "city": string,
                        "temperature": number,
                        "condition": string
                        }
                    ]

                    Use the supplied weather data from {{weather-service}}
                    `,


                    outputConnectors: [
                        {
                            actionId:
                                'weather-store',
                        },
                    ],
                },
                {
                    id: 'weather-store',
                    type: 'store',
                    store: 'mysql',
                    operation: 'set',
                    key: 'weather:last-result',
                    log: true,

                    outputConnectors: [
                        {
                            actionId:
                                'weather-consumer',
                        },
                    ],
                },
                {
                    id: 'weather-consumer',
                    type: 'service',
                    service:
                        'weather-consumer',

                    log: true,
                    output: true,
                },
            ],
        },
    ];







// export const mockFlows: FlowConfig[] = [
//     {
//         name: 'Weather Analysis',
//         route: 'weather.execute',

//         actions: [
//             {
//                 id: 'weather-service',
//                 type: 'service',
//                 service: 'weather',
//                 log: true,

//                 outputConnectors: [
//                     {
//                         actionId: 'weather-provider'
//                     }
//                 ]
//             },
//             {
//                 id: 'weather-provider',
//                 type: 'provider',
//                 provider: 'gemini',
//                 log: true,

//                 prompt: `
//                 Return ONLY valid JSON.

//                 Return exactly one array item.

//                 Schema:

//                 [
//                 {
//                     "city": string,
//                     "temperature": number,
//                     "condition": string
//                 }
//                 ]

//                 Use the supplied weather data from {{weather-service}}
//             `,

//                 outputConnectors: [
//                     {
//                         actionId: 'weather-store'
//                     }
//                 ]
//             },
//             {
//                 id: 'weather-store',
//                 type: 'store',
//                 store: 'mysql',
//                 operation: 'set',
//                 key: 'weather:last-result',
//                 log: true,
//                 output: true
//             }
//         ]
//     }
// ];