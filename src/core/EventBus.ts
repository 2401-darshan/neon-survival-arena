type Handler<T> = (payload: T) => void;
type Args<E, K extends keyof E> = E[K] extends void ? [] : [E[K]];

/** Small typed pub/sub used to decouple systems, HUD, audio and VFX. */
export class TypedEventBus<E extends object> {
  private readonly handlers = new Map<keyof E, Set<Handler<never>>>();

  /** Subscribe. Returns an unsubscribe function. */
  on<K extends keyof E>(event: K, handler: Handler<E[K]>): () => void {
    let set = this.handlers.get(event);
    if (!set) {
      set = new Set();
      this.handlers.set(event, set);
    }
    set.add(handler as Handler<never>);
    return () => this.off(event, handler);
  }

  off<K extends keyof E>(event: K, handler: Handler<E[K]>): void {
    this.handlers.get(event)?.delete(handler as Handler<never>);
  }

  emit<K extends keyof E>(event: K, ...args: Args<E, K>): void {
    const set = this.handlers.get(event);
    if (!set) return;
    const payload = args[0] as never;
    // Copy so handlers may unsubscribe while being called.
    for (const handler of [...set]) handler(payload);
  }

  clear(): void {
    this.handlers.clear();
  }
}

/** Every event in the game is declared here, so payloads stay type-safe. */
export interface GameEvents {
  'app:visibility': { visible: boolean };
  'app:orientation': { portrait: boolean };
  'ui:dash': void;
  'ui:pause': void;
  'enemy:hit': { x: number; y: number; damage: number; crit: boolean; color: number };
  'enemy:killed': { x: number; y: number; score: number; color: number; isElite?: boolean; id?: string };
  'shard:collected': { value: number };
  'pickup:collected': { kind: 'repair' | 'chest'; x: number; y: number };
  'level:up': { level: number };
  'upgrade:picked': { id: string; kind: 'weapon' | 'passive' | 'evolution' | 'fallback'; level: number };
  'boss:warning': { id: string; name: string };
  'boss:spawned': { id: string; name: string; maxHp: number };
  'boss:killed': { id: string; name: string; x: number; y: number; endless: boolean };
  'player:dashed': { x: number; y: number };
  'player:damaged': { hp: number; amount: number };
  'player:died': void;
  'run:start': void;
  'run:end': { score: number; timeSeconds: number };
}

export type EventBus = TypedEventBus<GameEvents>;
export const createEventBus = (): EventBus => new TypedEventBus<GameEvents>();
