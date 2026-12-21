/**
 * Requires an ID, type and creation time but defines no file content field.
 * A filename and MIME type are optional. The runtime artifact
 * initialization hook does not create or register these records.
 */
export interface Artifact {
  id: string;

  type: string;

  filename?: string;

  mimeType?: string;

  metadata?: Record<string, unknown>;

  createdAt: number;
}
