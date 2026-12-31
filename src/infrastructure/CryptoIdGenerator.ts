import type { IIdGenerator } from '../domain/ports/IIdGenerator';

let fallbackCounter = 0;

export class CryptoIdGenerator implements IIdGenerator {
  nextId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    fallbackCounter += 1;
    return `id-${Date.now()}-${fallbackCounter}`;
  }
}
