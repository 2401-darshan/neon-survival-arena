import { WORLD_HEIGHT, WORLD_WIDTH } from '../config/constants';
import type { EventBus } from '../core/EventBus';
import type { RunState } from '../core/RunState';
import { BOSS_DEFS, BOSS_ORDER, type BossId } from '../data/enemies';
import { DIRECTOR_TUNING } from '../data/waves';
import type { Enemy } from '../entities/Enemy';
import type { Player } from '../entities/Player';
import type { EnemySystem } from './EnemySystem';
import type { PickupSystem } from './PickupSystem';
import type { SpawnDirector } from './SpawnDirector';

/** Schedules bosses every 3 minutes, manages boss HUD state, chests, and Endless Mode. */
export class BossSystem {
  private nextBossTime: number = DIRECTOR_TUNING.bossIntervalSeconds;
  private bossIndex = 0;
  private endlessCycle = 0;
  private warningSent = false;
  private readonly activeBosses: Enemy[] = [];
  readonly defeatedBossIds: string[] = [];
  private readonly offKill: () => void;

  constructor(
    private readonly enemies: EnemySystem,
    private readonly director: SpawnDirector,
    private readonly pickups: PickupSystem,
    private readonly bus: EventBus,
    private readonly state: RunState,
    private readonly doubleBosses: boolean,
  ) {
    this.offKill = bus.on('boss:killed', (e) => {
      this.defeatedBossIds.push(e.id);
      this.pickups.spawn('chest', e.x, e.y);
      if (e.id === 'overmind' && !this.state.endlessMode) {
        this.state.endlessMode = true;
        this.state.warningText = 'ENDLESS MODE ENGAGED';
        this.state.warningTimer = 4.0;
      }
    });
  }

  isBossActive(): boolean {
    return this.activeBosses.length > 0;
  }

  forceSpawnBoss(player: Player): void {
    const id = BOSS_ORDER[this.bossIndex % BOSS_ORDER.length];
    this.spawnBossPair(id, player);
  }

  update(dt: number, player: Player): void {
    if (this.state.warningTimer > 0) {
      this.state.warningTimer = Math.max(0, this.state.warningTimer - dt);
    }

    const t = this.state.time;
    const lead = DIRECTOR_TUNING.bossWarningLeadSeconds;
    if (!this.warningSent && t >= this.nextBossTime - lead) {
      this.warningSent = true;
      const id = BOSS_ORDER[this.bossIndex % BOSS_ORDER.length];
      const def = BOSS_DEFS[id];
      this.state.warningText = `WARNING: ${def.name}`;
      this.state.warningTimer = 3.2;
      this.bus.emit('boss:warning', { id, name: def.name });
    }

    if (t >= this.nextBossTime) {
      const id = BOSS_ORDER[this.bossIndex % BOSS_ORDER.length];
      this.spawnBossPair(id, player);
      this.bossIndex++;
      if (this.bossIndex % BOSS_ORDER.length === 0) {
        this.endlessCycle++;
        this.enemies.setEndlessCycle(this.endlessCycle);
      }
      this.nextBossTime += DIRECTOR_TUNING.bossIntervalSeconds;
      this.warningSent = false;
    }

    // Prune dead bosses & update HUD state
    for (let i = this.activeBosses.length - 1; i >= 0; i--) {
      if (!this.activeBosses[i].alive) this.activeBosses.splice(i, 1);
    }

    if (this.activeBosses.length > 0) {
      let hp = 0;
      let maxHp = 0;
      for (const b of this.activeBosses) {
        hp += Math.max(0, b.hp);
        maxHp += b.maxHp;
      }
      this.state.boss.active = true;
      this.state.boss.name = this.activeBosses[0].def.name + (this.activeBosses.length > 1 ? ' x2' : '');
      this.state.boss.hp = hp;
      this.state.boss.maxHp = Math.max(1, maxHp);
    } else {
      this.state.boss.active = false;
    }
  }

  private spawnBossPair(id: BossId, player: Player): void {
    const def = BOSS_DEFS[id];
    const hpMul = 1 + this.endlessCycle * 0.55;
    const speedMul = 1 + this.endlessCycle * 0.12;
    this.director.lockForBoss();

    const count = this.doubleBosses ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const angle = i === 0 ? 0 : Math.PI;
      const sx = Math.min(WORLD_WIDTH - 80, Math.max(80, player.x + Math.cos(angle) * 460));
      const sy = Math.min(WORLD_HEIGHT - 80, Math.max(80, player.y + Math.sin(angle) * 460));
      const boss = this.enemies.spawn(def, sx, sy, hpMul, speedMul);
      if (boss) {
        this.activeBosses.push(boss);
        this.bus.emit('boss:spawned', { id, name: def.name, maxHp: boss.maxHp });
      }
    }
  }

  destroy(): void {
    this.offKill();
    this.activeBosses.length = 0;
  }
}
