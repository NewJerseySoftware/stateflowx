/**
 * Returns a fresh descriptor containing only the `mongodbMcpToolset` type.
 * Calling the factory neither opens a MongoDB connection nor registers tools.
 */
export function mongodbMcpToolset() {
  return {
    type: 'mongodbMcpToolset',
  };
}
