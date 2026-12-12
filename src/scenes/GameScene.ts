import Phaser from 'phaser';
import {
  MAX_PASSIVE_SLOTS,
  MAX_WEAPON_SLOTS,
  SCENE,
  TEXTURE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../config/constants';
import { COLOR } from '../config/palette';
import { Rng } from '../core/Rng';
import { createRunState, type RunState } from '../core/RunState';
import { Services } from '../core/Services';
import { PALETTE_GRID_COLORS, TRAIL_COLORS } from '../data/achievements';
import { CHASSIS_MAP } from '../data/chassis';
import { hangarCost as _unused, computeCoresEarned } from '../data/hangar';
import { modifierCoreMultiplier } from '../data/modifiers';
import { UPGRADE_TUNING } from '../data/upgrades';
import { Player } from '../entities/Player';
import { DamageNumbers } from '../fx/DamageNumbers';
import { ParticlePresets } from '../fx/ParticlePresets';
import { InputManager } from '../input/InputManager';
import { BossSystem } from '../systems/BossSystem';
import { CameraFx } from '../systems/CameraFx';
import { CollisionSystem } from '../systems/CollisionSystem';
import { ComboSystem } from '../systems/ComboSystem';
import { EnemySystem } from '../systems/EnemySystem';
import { PickupSystem } from '../systems/PickupSystem';
import { ProjectileSystem } from '../systems/ProjectileSystem';
import { ScoreSystem } from '../systems/ScoreSystem';
import { SpawnDirector } from '../systems/SpawnDirector';
import { UpgradeSystem, type UpgradeApplyTarget } from '../systems/UpgradeSystem';
import { WeaponSystem } from '../systems/WeaponSystem';
import { XpSystem } from '../systems/XpSystem';
import { joystickRadiusFor } from '../ui/layout';
import { FrameMonitor } from '../utils/perf';
import type { WeaponContext } from '../weapons/Weapon';
import type { GameOverData } from './GameOverScene';
import type { LevelUpSceneData } from './LevelUpScene';

void _unused;

export class GameScene extends Phaser.Scene {
  private state!: RunState;
  private player!: Player;
  private enemies!: EnemySystem;
  private projectiles!: ProjectileSystem;
  private collisions!: CollisionSystem;
  private director!: SpawnDirector;
  private pickups!: PickupSystem;
  private bosses!: BossSystem;
  private combo!: ComboSystem;
  private score!: ScoreSystem;
  private xp!: XpSystem;
  private weapons!: WeaponSystem;
  private upgrades!: UpgradeSystem;
  private upgradeTarget!: UpgradeApplyTarget;
  private controls!: InputManager;
  private weaponCtx!: WeaponContext;
  private cameraFx!: CameraFx;
  private fx!: ParticlePresets;
  private damageNumbers!: DamageNumbers;
  private frameMonitor!: FrameMonitor;
  private unsubs: Array<() => void> = [];
  private dead = false;
  private frame = 0;
  private dashTrailTimer = 0;

  constructor() {
    super(SCENE.Game);
  }

  create(): void {
    const bus = Services.get('bus');
    const platform = Services.get('platform');
    const saveMgr = Services.get('save');
    const save = saveMgr.data;
    const audio = Services.get('audio');
    const music = Services.get('music');
    const desktop = this.sys.game.device.os.desktop;
    const rng = new Rng();

    this.dead = false;
    this.frame = 0;
    this.dashTrailTimer = 0;
    this.unsubs = [];

    const chassisId = save.selectedChassis;
    const chassis = CHASSIS_MAP[chassisId];
    const settings = save.settings;
    const trailColor = TRAIL_COLORS[save.selectedTrail] ?? COLOR.player;
    const gridColor = PALETTE_GRID_COLORS[save.selectedPalette] ?? COLOR.grid;

    // Arena
    const cam = this.cameras.main;
    cam.setBackgroundColor(COLOR.bg);
    cam.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    const grid = this.add.tileSprite(0, 0, WORLD_WIDTH, WORLD_HEIGHT, TEXTURE.GridTile).setOrigin(0, 0);
    grid.setTint(settings.highContrast ? COLOR.player : gridColor);
    if (settings.highContrast) grid.setAlpha(0.32);

    this.add
      .graphics()
      .lineStyle(4, COLOR.player, 0.65)
      .strokeRect(2, 2, WORLD_WIDTH - 4, WORLD_HEIGHT - 4)
      .setDepth(1);

    // State & Player
    this.state = createRunState(!desktop, chassisId, [...save.activeModifiers]);
    this.state.joystick.radius = joystickRadiusFor(settings.joystickSize);
    this.state.rerolls = UPGRADE_TUNING.startingRerolls + saveMgr.getHangarTier('extraReroll');
    if (!save.tutorialSeen) {
      this.state.tutorialTimer = 20;
      save.tutorialSeen = true;
      void saveMgr.save();
    }

    this.player = new Player(this, WORLD_WIDTH / 2, WORLD_HEIGHT / 2, chassisId, bus);
    const dashCharges = 1 + Math.min(2, saveMgr.getHangarTier('dashCharges'));
    this.player.dashMaxCharges = dashCharges;
    this.player.dashCharges = dashCharges;
    this.state.dashMaxCharges = dashCharges;
    this.state.dashCharges = dashCharges;

    // Upgrades & Stats
    this.upgrades = new UpgradeSystem(rng, chassis.startWeapon, MAX_WEAPON_SLOTS, MAX_PASSIVE_SLOTS, {
      baseMaxHp: chassis.baseHp,
      baseSpeed: chassis.baseSpeed,
      baseArmor: chassis.baseArmor,
      glassCannon: save.activeModifiers.includes('glass-cannon'),
      hangarTiers: save.hangarTiers,
    });
    this.upgrades.recomputeStats(this.player.stats);
    this.player.hp = this.player.stats.maxHp;
    this.state.hp = this.player.hp;
    this.state.maxHp = this.player.stats.maxHp;
    this.state.dashCooldownMax = this.player.effectiveDashCooldown();

    // Systems
    this.enemies = new EnemySystem(this, bus);
    this.enemies.maxActive = desktop ? 220 : 140;
    this.projectiles = new ProjectileSystem(this);
    this.enemies.setHelpers(this.projectiles, rng);
    this.collisions = new CollisionSystem(this.enemies, this.projectiles, bus);
    this.director = new SpawnDirector(rng);
    this.pickups = new PickupSystem(this, bus, rng);
    this.bosses = new BossSystem(
      this.enemies,
      this.director,
      this.pickups,
      bus,
      this.state,
      save.activeModifiers.includes('double-bosses'),
    );
    this.combo = new ComboSystem(bus, this.state);
    this.score = new ScoreSystem(bus, this.state);
    this.xp = new XpSystem(this, bus, this.state, rng);
    this.weapons = new WeaponSystem(this);
    this.weapons.addOrUpgrade(chassis.startWeapon, 1);
    this.state.weapons = this.upgrades.getWeaponSlots();
    this.state.passives = this.upgrades.getPassiveSlots();

    this.upgradeTarget = {
      stats: this.player.stats,
      heal: (amount) => this.player.heal(amount),
      setWeaponLevel: (id, level) => this.weapons.addOrUpgrade(id, level),
      evolveWeapon: (id) => this.weapons.evolve(id),
      addScore: (amount) => {
        this.state.score += amount;
      },
      syncBuild: (weapons, passives) => {
        this.state.weapons = weapons;
        this.state.passives = passives;
      },
    };

    this.controls = new InputManager(this, bus, this.state, settings.joystickSide);
    this.weaponCtx = {
      scene: this,
      player: this.player,
      enemies: this.enemies,
      projectiles: this.projectiles,
      rng,
      onShot: () => audio.play('shot'),
    };

    // Juice & Performance
    this.cameraFx = new CameraFx(cam);
    this.cameraFx.enabled = settings.screenshake;
    this.cameraFx.reducedMotion = settings.reducedFlashing;

    this.fx = new ParticlePresets(this);
    this.fx.reducedFlash = settings.reducedFlashing;

    this.damageNumbers = new DamageNumbers(this);
    this.damageNumbers.enabled = settings.damageNumbers;

    this.frameMonitor = new FrameMonitor(settings.performanceTier);

    cam.centerOn(this.player.x, this.player.y);
    cam.startFollow(this.player, true, 0.12, 0.12);

    // Events
    this.unsubs.push(
      bus.on('enemy:hit', (e) => {
        this.damageNumbers.spawn(e.x, e.y, e.damage, e.crit);
        audio.play('hit');
      }),
      bus.on('enemy:killed', (e) => {
        if (e.score > 0) {
          this.fx.burst(e.x, e.y, e.color, e.isElite ? 16 : 9);
          audio.play('kill');
          if (e.isElite) this.cameraFx.addTrauma(0.22);
        } else {
          this.fx.burst(e.x, e.y, e.color, 14);
          this.fx.ring(e.x, e.y, e.color, 115, 0.25);
        }
      }),
      bus.on('shard:collected', () => {
        audio.play('shard');
      }),
      bus.on('pickup:collected', (e) => {
        this.fx.ring(e.x, e.y, e.kind === 'chest' ? COLOR.gold : COLOR.lime, 120, 0.35);
        audio.play(e.kind === 'chest' ? 'chest' : 'pick');
      }),
      bus.on('player:dashed', (e) => {
        this.fx.dashTrail(e.x, e.y, trailColor);
        this.fx.ring(e.x, e.y, trailColor, 58, 0.22);
        audio.play('dash');
      }),
      bus.on('boss:warning', () => {
        audio.play('bossWarn');
        music.setIntensity('boss');
      }),
      bus.on('boss:killed', (e) => {
        this.fx.burst(e.x, e.y, COLOR.gold, 30);
        this.fx.ring(e.x, e.y, COLOR.gold, 280, 0.5);
        this.cameraFx.addTrauma(0.75);
        this.cameraFx.triggerHitStop(0.055);
        audio.play('bossDie');
      }),
      bus.on('player:damaged', () => {
        this.cameraFx.addTrauma(0.45);
        audio.play('hurt');
        if (this.player.hp <= 0) this.die();
      }),
      bus.on('app:visibility', (v) => {
        if (!v.visible && this.scene.isActive() && !this.dead && !this.scene.isActive(SCENE.LevelUp)) {
          this.pauseGame();
        }
      }),
      bus.on('app:orientation', (o) => {
        if (o.portrait && this.scene.isActive() && !this.dead && !this.scene.isActive(SCENE.LevelUp)) {
          this.pauseGame();
        }
      }),
    );

    if (import.meta.env.DEV) {
      this.input.keyboard?.on('keydown-L', this.debugGrantLevel, this);
      this.input.keyboard?.on('keydown-X', this.debugSpawnShards, this);
      this.input.keyboard?.on('keydown-B', this.debugSpawnBoss, this);
      this.input.keyboard?.on('keydown-T', this.debugAdvanceMinute, this);
      this.input.keyboard?.on('keydown-G', this.debugToggleGod, this);
    }

    music.setPaused(false);
    music.setIntensity('calm');
    this.scene.launch(SCENE.Hud, { state: this.state });
    platform.gameplayStart();
    bus.emit('run:start');

    const onResize = (size: Phaser.Structs.Size) => {
      cam.setSize(size.width, size.height);
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, onResize);

    this.events.on(Phaser.Scenes.Events.PAUSE, () => platform.gameplayStop());
    this.events.on(Phaser.Scenes.Events.RESUME, () => {
      this.controls.reset();
      platform.gameplayStart();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, onResize);
      if (import.meta.env.DEV) {
        this.input.keyboard?.off('keydown-L', this.debugGrantLevel, this);
        this.input.keyboard?.off('keydown-X', this.debugSpawnShards, this);
        this.input.keyboard?.off('keydown-B', this.debugSpawnBoss, this);
        this.input.keyboard?.off('keydown-T', this.debugAdvanceMinute, this);
        this.input.keyboard?.off('keydown-G', this.debugToggleGod, this);
      }
      this.unsubs.forEach((u) => u());
      this.controls.destroy();
      this.weapons.destroy();
      this.xp.destroy();
      this.pickups.destroy();
      this.bosses.destroy();
      this.combo.destroy();
      this.score.destroy();
      this.fx.destroy();
      this.damageNumbers.destroy();
      platform.gameplayStop();
      bus.emit('run:end', { score: this.score.finalScore(), timeSeconds: this.state.time });
      this.scene.stop(SCENE.Hud);
      this.scene.stop(SCENE.LevelUp);
      this.events.off(Phaser.Scenes.Events.PAUSE);
      this.events.off(Phaser.Scenes.Events.RESUME);
    });
  }

  override update(_time: number, delta: number): void {
    const rawDt = Math.min(delta / 1000, 0.05);
    const intent = this.controls.poll();
    if (this.dead) return;
    if (intent.pause) {
      this.pauseGame();
      return;
    }

    // Adaptive quality & music run smoothly even during hit-stop
    const low = this.frameMonitor.record(delta);
    this.state.qualityLow = low;
    this.fx.qualityLow = low;
    this.damageNumbers.maxActive = low ? 20 : 55;
    this.enemies.maxActive = low ? 130 : this.sys.game.device.os.desktop ? 220 : 140;

    const music = Services.get('music');
    music.setIntensity(this.bosses.isBossActive() ? 'boss' : this.enemies.list.length > 18 ? 'combat' : 'calm');

    if (this.cameraFx.consumeHitStop(rawDt)) return;

    const dt = rawDt;
    const s = this.state;
    s.time += dt;
    if (s.tutorialTimer > 0) s.tutorialTimer = Math.max(0, s.tutorialTimer - dt);

    this.player.tick(dt, intent);
    if (this.player.isDashing()) {
      this.dashTrailTimer -= dt;
      if (this.dashTrailTimer <= 0) {
        this.dashTrailTimer = 0.035;
        const trailColor = TRAIL_COLORS[Services.get('save').data.selectedTrail] ?? COLOR.player;
        this.fx.dashTrail(this.player.x, this.player.y, trailColor);
      }
    }

    this.weapons.update(dt, this.weaponCtx);

    const spawns = this.director.update(dt, {
      time: s.time,
      playerX: this.player.x,
      playerY: this.player.y,
      playerHpRatio: s.maxHp > 0 ? this.player.hp / s.maxHp : 1,
      recentKillsPerSec: this.combo.killsPerSecond,
      activeCount: this.enemies.list.length,
      maxActive: this.enemies.maxActive,
      swarmNight: s.activeModifiers.includes('swarm-night'),
      spawnMinDist: Math.max(660, this.scale.width * 0.56),
    });
    for (let i = 0; i < spawns.length; i++) {
      const sp = spawns[i];
      this.enemies.spawn(sp.def, sp.x, sp.y, sp.hpMul, sp.speedMul, sp.isElite);
    }

    this.bosses.update(dt, this.player);
    this.enemies.update(dt, this.player);
    this.projectiles.update(dt, this.enemies);
    this.collisions.update(this.player);
    this.xp.update(dt, this.player);
    this.pickups.update(dt, this.player);
    this.combo.update(dt);
    this.fx.update(dt);
    this.damageNumbers.update(dt);
    this.cameraFx.update(dt, this.player, this.enemies.list.length, this.bosses.isBossActive());

    s.hp = Math.max(0, this.player.hp);
    s.maxHp = this.player.stats.maxHp;
    s.dashCooldown = this.player.dashCooldown;
    s.dashCooldownMax = this.player.effectiveDashCooldown();
    s.dashCharges = this.player.dashCharges;
    s.dashMaxCharges = this.player.dashMaxCharges;

    if (this.pickups.hasPendingChest()) {
      this.openUpgradeModal('chest');
      return;
    }

    if (this.xp.hasPendingLevelUp()) {
      this.openUpgradeModal('levelup');
      return;
    }

    if (import.meta.env.DEV && ++this.frame % 10 === 0) {
      this.game.registry.set(
        'debugInfo',
        `enemies ${this.enemies.list.length}  bolts ${this.projectiles.list.length}  shards ${this.xp.list.length}  lv ${s.level}  budget ${this.director.budget.toFixed(1)}${low ? '  [LOW]' : ''}`,
      );
    }
  }

  private openUpgradeModal(mode: 'levelup' | 'chest'): void {
    if (mode === 'chest') {
      if (!this.pickups.consumeChest()) return;
    } else {
      if (!this.xp.consumeLevelUp()) return;
      this.fx.ring(this.player.x, this.player.y, COLOR.shard, 180, 0.4);
    }

    const payload: LevelUpSceneData = {
      mode,
      state: this.state,
      upgrades: this.upgrades,
      target: this.upgradeTarget,
      bus: Services.get('bus'),
      onDone: () => {
        this.state.hp = Math.max(0, this.player.hp);
        this.state.maxHp = this.player.stats.maxHp;
        this.scene.resume(SCENE.Game);
      },
    };
    this.scene.launch(SCENE.LevelUp, payload);
    this.scene.pause();
  }

  private debugGrantLevel(): void {
    if (this.dead || !this.scene.isActive()) return;
    this.xp.addXp(Math.max(1, this.state.xpToNext - this.state.xp));
  }

  private debugSpawnShards(): void {
    if (this.dead || !this.scene.isActive()) return;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      this.xp.spawn(this.player.x + Math.cos(a) * 140, this.player.y + Math.sin(a) * 140, 2);
    }
  }

  private debugSpawnBoss(): void {
    if (this.dead || !this.scene.isActive()) return;
    this.bosses.forceSpawnBoss(this.player);
  }

  private debugAdvanceMinute(): void {
    if (this.dead || !this.scene.isActive()) return;
    this.state.time += 60;
  }

  private debugToggleGod(): void {
    if (this.dead || !this.scene.isActive()) return;
    this.player.godMode = !this.player.godMode;
  }

  private pauseGame(): void {
    this.scene.launch(SCENE.Pause);
    this.scene.pause();
  }

  private die(): void {
    if (this.dead) return;
    this.dead = true;
    Services.get('bus').emit('player:died');
    this.player.setVisible(false);
    this.fx.burst(this.player.x, this.player.y, COLOR.player, 40);
    this.fx.ring(this.player.x, this.player.y, COLOR.player, 240, 0.55);
    this.cameraFx.addTrauma(0.95);

    const finalScore = this.score.finalScore();
    const coreMul = modifierCoreMultiplier(this.state.activeModifiers);
    const coresEarned = computeCoresEarned(
      this.state.time,
      this.state.kills,
      this.bosses.defeatedBossIds.length,
      coreMul,
    );
    const saveResult = Services.get('save').recordRun({
      score: finalScore,
      timeSeconds: this.state.time,
      kills: this.state.kills,
      bossesDefeated: this.bosses.defeatedBossIds,
      coresEarned,
    });

    const data: GameOverData = {
      score: finalScore,
      timeSeconds: this.state.time,
      kills: this.state.kills,
      level: this.state.level,
      coresEarned,
      newBestScore: saveResult.newBestScore,
      newBestTime: saveResult.newBestTime,
      weapons: this.state.weapons,
      passives: this.state.passives,
      newlyUnlockedAchievements: saveResult.newlyUnlockedAchievements,
    };

    this.time.delayedCall(1050, () => {
      this.scene.start(SCENE.GameOver, data);
    });
  }
}
