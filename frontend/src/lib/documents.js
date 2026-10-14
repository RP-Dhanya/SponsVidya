import { LAYERS } from './constants';

// Frontend verification layer → server document type.
export const SERVER_TYPE = { identity: 'aadhaar', enrollment: 'registration', financial: 'income' };
export const LAYER_FOR_TYPE = Object.fromEntries(Object.entries(SERVER_TYPE).map(([layer, type]) => [type, layer]));

// Converts the server's documents for one student into the frontend `verification` shape.
export function toVerification(serverDocs) {
  return Object.fromEntries(
    LAYERS.map((layer) => {
      const d = serverDocs.find((x) => x.type === SERVER_TYPE[layer] && x.status !== 'not_submitted');
      if (!d) return [layer, { status: 'not_submitted' }];
      return [
        layer,
        {
          status: d.status,
          documentId: d.id,
          document: { name: d.originalName, size: d.size, type: d.mimeType },
          submittedAt: d.uploadedAt?.slice(0, 10),
          reviewedAt: d.reviewedAt?.slice(0, 10) ?? null,
          note: d.note ?? '',
        },
      ];
    }),
  );
}
