import type { IExamPack } from '../domain/types/pack';

export class PackRegistry {
  private readonly packs = new Map<string, IExamPack>();
  private defaultPackId: string | null = null;

  register(pack: IExamPack, isDefault = false): void {
    this.packs.set(pack.id, pack);
    if (isDefault || this.defaultPackId === null) {
      this.defaultPackId = pack.id;
    }
  }

  getPack(id: string): IExamPack {
    const pack = this.packs.get(id);
    if (!pack) {
      throw new Error(`Exam pack not found: "${id}".`);
    }
    return pack;
  }

  getDefaultPack(): IExamPack {
    if (!this.defaultPackId) {
      throw new Error('No exam packs are registered.');
    }
    return this.getPack(this.defaultPackId);
  }

  listPacks(): readonly IExamPack[] {
    return Array.from(this.packs.values());
  }
}
