import type { LegalDocumentDocument } from './schemas/legal-document.schema';

export interface LegalListItem {
  id: string;
  title: string;
  slug: string;
  isVisible: boolean;
  sortOrder: number;
  version: number;
  isConsentDocument: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface LegalDocumentResponse extends LegalListItem {
  content: string;
}

export function toLegalListItem(doc: LegalDocumentDocument): LegalListItem {
  return {
    id: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    isVisible: doc.isVisible,
    sortOrder: doc.sortOrder,
    version: doc.version ?? 1,
    isConsentDocument: doc.isConsentDocument ?? false,
    createdAt: (doc as unknown as { createdAt?: Date }).createdAt,
    updatedAt: (doc as unknown as { updatedAt?: Date }).updatedAt,
  };
}

export function toLegalDocumentResponse(
  doc: LegalDocumentDocument,
): LegalDocumentResponse {
  return { ...toLegalListItem(doc), content: doc.content };
}
