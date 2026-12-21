/** Client descriptor, distinct from the live socket tracked by the transport. */
export interface IWSClient {
  id: string;
  /** No format is specified. Connection metadata uses a numeric `connectedAt` instead. */
  timestamp: string;
}
