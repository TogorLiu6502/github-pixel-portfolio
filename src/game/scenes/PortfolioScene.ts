import Phaser from 'phaser';
import { CARD_CONTENT, type CardId, type Content } from '../config/content';
import {
  CAMERA_CONFIG,
  HYDRANT_CONFIG,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  PLAYER_CONFIG,
  WORLD_CONFIG,
} from '../config/constants';
import { FinalCard } from '../entities/FinalCard';
import { Hydrant } from '../entities/Hydrant';
import { Player } from '../entities/Player';
import { PortfolioFlow } from '../flow/PortfolioFlow';
import { AudioSystem } from '../systems/AudioSystem';
import { CameraEffects } from '../systems/CameraEffects';
import { LightingSystem } from '../systems/LightingSystem';
import { ParticleSystem } from '../systems/ParticleSystem';
import { WaterSystem } from '../systems/WaterSystem';
import { CardSystem } from '../../ui/cards';

export class PortfolioScene extends Phaser.Scene {
  private readonly flow = new PortfolioFlow();
  private cardSystem!: CardSystem;
  private audioSystem!: AudioSystem;
  private effects!: CameraEffects;
  private particles!: ParticleSystem;
  private water!: WaterSystem;
  private lighting!: LightingSystem;
  private player!: Player;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private surfaceArt!: Phaser.GameObjects.Graphics;
  private caveArt!: Phaser.GameObjects.Graphics;
  private wellArt!: Phaser.GameObjects.Graphics;
  private dizzyArt!: Phaser.GameObjects.Graphics;
  private cassette!: Phaser.Physics.Arcade.Sprite;
  private hydrant!: Hydrant;
  private hydrantLandmark!: Phaser.GameObjects.Rectangle;
  private finalCard: FinalCard | null = null;
  private readonly hydrantWorldX = HYDRANT_CONFIG.position.x + 260;

  private pointerWorldX: number = PLAYER_CONFIG.spawn.x;
  private previousBottom = PLAYER_CONFIG.spawn.y + 10;
  private cassetteTaken = false;
  private cassetteClock = 0;
  private hydrantCooldown = 0;
  private eventClock = 0;
  private cardTwoQueued = false;
  private wellMode = false;
  private wellClock = 0;
  private caveLandingClock = 0;
  private finalCardTriggered = false;
  private introClock = 0;
  private introFinished = false;
  private introOverlay!: HTMLElement;
  private transitionOverlay!: HTMLElement;

  constructor() {
    super('PortfolioScene');
  }

  create(): void {
    this.cardSystem = this.registry.get('cardSystem') as CardSystem;
    this.audioSystem = this.registry.get('audioSystem') as AudioSystem;
    this.effects = new CameraEffects(this);
    this.particles = new ParticleSystem(this);
    this.water = new WaterSystem(this, this.particles);
    this.platforms = this.physics.add.staticGroup();
    this.introOverlay = document.querySelector<HTMLElement>('#intro-overlay') ?? document.body;
    this.transitionOverlay = document.querySelector<HTMLElement>('#transition-overlay') ?? document.body;
    this.introOverlay.style.display = 'block';
    this.transitionOverlay.classList.remove('is-visible');

    this.createSurface();
    this.player = new Player(this, PLAYER_CONFIG.spawn.x, PLAYER_CONFIG.spawn.y);
    this.player.setInputEnabled(false);
    this.physics.add.collider(this.player, this.platforms);
    this.cameraFollowPlayer();
    this.setupInput();
    this.startIntro();
  }

  override update(_time: number, delta: number): void {
    this.particles.update(delta, 166);
    this.effects.setDistortion(this.wellMode ? Math.min(1.8, this.wellClock / 1000) : 0);

    if (!this.introFinished) {
      this.updateIntro(delta);
      this.previousBottom = this.player.y + 10;
      return;
    }

    if (this.wellMode) {
      this.updateWellFall(delta);
      return;
    }

    if (this.flow.phase === 'CAVE_LANDING') {
      this.updateCaveLanding(delta);
      this.lighting.update(delta);
      return;
    }

    if (this.flow.phase === 'HYDRANT_EVENT') {
      this.updateHydrantEvent(delta);
      this.lighting.update(delta);
      return;
    }

    if (this.flow.phase === 'CARD_01' || this.flow.phase === 'CARD_02' || this.flow.phase === 'END_CARD') {
      this.lighting.update(delta);
      return;
    }

    if (this.flow.phase !== 'SURFACE' && this.flow.phase !== 'CAVE') {
      return;
    }

    const targetX = this.getPointerWorldX();
    this.pointerWorldX = targetX;
    this.player.updateMovement(targetX, delta);
    this.hydrantCooldown = Math.max(0, this.hydrantCooldown - delta);
    if (this.flow.phase === 'SURFACE') {
      this.cassetteClock += delta;
      this.cassette.y = 151 + Math.sin(this.cassetteClock * 0.005) * 2;
    }

    if (this.flow.phase === 'SURFACE') {
      this.updateSurface(delta);
    } else {
      this.updateCave(delta);
    }

    this.lighting.update(delta);
    this.previousBottom = this.player.y + 10;
  }

  private setupInput(): void {
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.pointerWorldX = this.getPointerWorldX(pointer);
    });
    this.input.on('pointerdown', () => {
      this.audioSystem.unlock();
      if (!this.flow.acceptsGameplayInput()) return;
      this.player.requestJump();
      this.audioSystem.play('jump');
    });
  }

  private createSurface(): void {
    this.physics.world.setBounds(0, 0, WORLD_CONFIG.surfaceWidth, LOGICAL_HEIGHT);
    this.cameras.main.setBounds(0, 0, WORLD_CONFIG.surfaceWidth, LOGICAL_HEIGHT);
    this.cameras.main.setZoom(CAMERA_CONFIG.zoom / 3);

    this.surfaceArt = this.add.graphics().setDepth(0);
    this.drawSurfaceArt();
    this.caveArt = this.add.graphics().setDepth(0).setVisible(false);
    this.wellArt = this.add.graphics().setScrollFactor(0).setDepth(120).setVisible(false);
    this.dizzyArt = this.add.graphics().setDepth(45).setVisible(false);

    this.createPlatform(0, 161, 1420, 12, 0x1c1a28);
    this.createPlatform(1518, 161, WORLD_CONFIG.surfaceWidth - 1518, 12, 0x1c1a28);

    this.cassette = this.physics.add.sprite(188, 151, 'cassette').setDepth(16);
    this.cassette.setImmovable(true);
    const cassetteBody = this.cassette.body as Phaser.Physics.Arcade.Body;
    cassetteBody.allowGravity = false;
    cassetteBody.setSize(17, 10);
    this.hydrant = new Hydrant(this, this.hydrantWorldX, 161);
    this.hydrantLandmark = this.add.rectangle(this.hydrantWorldX, 151, 16, 20, 0xa74337, 1).setDepth(19);
    this.lighting = new LightingSystem(this);
    this.lighting.setCaveActive(false);

  }

  private drawSurfaceArt(): void {
    const art = this.surfaceArt;
    const width = WORLD_CONFIG.surfaceWidth;
    art.fillStyle(0x090b16, 1);
    art.fillRect(0, 0, width, LOGICAL_HEIGHT);
    art.fillStyle(0x111326, 1);
    art.fillRect(0, 117, width, 44);
    art.fillStyle(0x161a2d, 1);
    art.fillCircle(72, 42, 19);
    art.fillStyle(0x090b16, 1);
    art.fillCircle(80, 38, 18);

    for (let x = 0; x < width; x += 72) {
      const buildingHeight = 13 + ((x * 17) % 28);
      art.fillStyle(x % 144 === 0 ? 0x15182a : 0x111426, 1);
      art.fillRect(x, 117 - buildingHeight, 54, buildingHeight);
      art.fillStyle(0xb6904d, 0.2);
      art.fillRect(x + 8, 126 - buildingHeight, 3, 5);
      art.fillRect(x + 19, 135 - buildingHeight, 3, 5);
      art.fillRect(x + 35, 123 - buildingHeight, 3, 5);
    }

    for (let index = 0; index < 52; index += 1) {
      const x = (index * 97) % width;
      const y = 14 + ((index * 41) % 90);
      art.fillStyle(index % 5 === 0 ? 0x8ec5c8 : 0x535375, index % 5 === 0 ? 0.5 : 0.25);
      art.fillRect(x, y, 1, 1);
    }

    art.fillStyle(0x0a0c16, 1);
    art.fillRect(0, 157, width, 4);
    art.fillStyle(0x352c37, 1);
    art.fillRect(0, 166, width, 14);
    art.fillStyle(0x211c2c, 1);
    for (let x = 0; x < width; x += 18) art.fillRect(x, 168, 11, 1);
    art.fillStyle(0x62514a, 0.45);
    art.fillRect(300, 159, 90, 2);
    art.fillRect(505, 159, 72, 2);
    art.fillRect(1110, 159, 100, 2);

    // A subdued flowerbed gives the hydrant event a readable landmark without
    // breaking the nocturnal palette.
    art.fillStyle(0x172b2a, 1);
    art.fillRect(this.hydrantWorldX - 48, 156, 96, 5);
    art.fillStyle(0x273d36, 0.9);
    art.fillRect(this.hydrantWorldX - 42, 153, 4, 4);
    art.fillRect(this.hydrantWorldX + 34, 153, 5, 4);
    art.fillStyle(0x705053, 0.8);
    art.fillRect(this.hydrantWorldX - 28, 151, 2, 2);
    art.fillRect(this.hydrantWorldX + 22, 149, 2, 2);
    art.fillStyle(0x9a7891, 0.65);
    art.fillRect(this.hydrantWorldX - 29, 149, 1, 2);
    art.fillRect(this.hydrantWorldX + 23, 147, 1, 2);

    // The well is the only break in the otherwise calm surface silhouette.
    art.fillStyle(0x05050b, 1);
    art.fillEllipse(1478, 159, 52, 15);
    art.lineStyle(2, 0x3c3543, 1);
    art.strokeEllipse(1478, 157, 46, 12);
    art.fillStyle(0x6d5a4b, 0.7);
    art.fillRect(1450, 151, 6, 4);
    art.fillRect(1502, 153, 8, 3);
    art.fillStyle(0x2d4d47, 0.8);
    art.fillRect(1445, 148, 2, 8);
    art.fillRect(1511, 146, 2, 10);
  }

  private updateSurface(delta: number): void {
    this.water.update(delta);
    this.hydrant.update(delta);

    if (!this.cassetteTaken && Phaser.Math.Distance.Between(this.player.x, this.player.y, this.cassette.x, this.cassette.y) < 14) {
      this.collectCassette();
    }

    if (this.hydrantCooldown <= 0 && this.hydrant.isStomped(
      this.previousBottom,
      this.player.y + 10,
      this.player.x,
      this.player.verticalSpeed,
    )) {
      this.hitHydrant();
    }

    if (this.flow.hydrantHits === 3 && this.player.x > 1436 && this.player.y > 150) {
      this.enterWell();
    }
  }

  private collectCassette(): void {
    this.cassetteTaken = true;
    this.cassette.setVisible(false);
    this.audioSystem.play('cassettePickup');
    if (!this.flow.dispatch('OPEN_CARD_01')) return;
    this.player.setInputEnabled(false);
    this.openCard('CARD_01');
  }

  private hitHydrant(): void {
    if (!this.flow.dispatch('HYDRANT_HIT')) return;
    this.hydrantCooldown = 280;
    this.hydrant.registerHit();
    const hit = this.flow.hydrantHits;
    this.player.bounce(this.player.x < this.hydrant.x ? -58 : 58);
    this.particles.burst(this.hydrant.x, this.hydrant.topY, hit === 3 ? 0xc5573d : 0x9a6a4e, hit === 3 ? 18 : 5, 42, 160);
    this.effects.shake(hit === 1 ? 100 : hit === 2 ? 150 : 260, hit === 1 ? 0.002 : hit === 2 ? 0.003 : 0.006);
    this.audioSystem.play(hit === 1 ? 'hydrantHit1' : hit === 2 ? 'hydrantHit2' : 'hydrantHit3');
    if (hit === 3) {
      this.eventClock = 0;
      this.player.setInputEnabled(false);
    }
  }

  private updateHydrantEvent(delta: number): void {
    this.eventClock += delta;
    this.hydrant.update(delta);
    this.water.update(delta);
    if (this.eventClock >= 90 && !this.hydrant.broken) {
      this.hydrant.breakApart();
      this.hydrantLandmark.setVisible(false);
      this.water.start(this.hydrant.x);
      this.particles.burst(this.hydrant.x, this.hydrant.topY, 0xb94d3a, 38, 110, 220);
      this.particles.burst(this.hydrant.x, this.hydrant.topY, 0x4e2a27, 12, 72, 220);
      this.effects.flash(110, 0xffe3b0);
      this.effects.shake(360, 0.009);
      this.audioSystem.play('hydrantBreak');
      this.audioSystem.play('waterBurst');
    }
    if (this.eventClock >= 1100 && !this.cardTwoQueued) {
      this.cardTwoQueued = true;
      this.openCard('CARD_02');
    }
  }

  private openCard(id: CardId): void {
    if (id === 'CARD_02') {
      if (!this.flow.dispatch('HYDRANT_BURST_FINISHED')) return;
    }
    this.cardSystem.setOnCloseComplete(() => this.finishCard(id));
    this.cardSystem.setWorldCardTransition((phase) => {
      if (phase === 'open') this.audioSystem.play('cardOpen');
      if (phase === 'close') this.audioSystem.play('cardClose');
    });
    this.cardSystem.open(id, this.buildCardNode(CARD_CONTENT[id]));
  }

  private finishCard(id: CardId): void {
    if (id === 'CARD_01' || id === 'CARD_02') {
      if (this.flow.phase !== 'CARD_01' && this.flow.phase !== 'CARD_02') return;
      this.flow.dispatch('CARD_CLOSED');
      this.player.setInputEnabled(true);
      return;
    }
    if (this.flow.phase === 'END_CARD') {
      this.flow.dispatch('CARD_CLOSED');
      this.player.setInputEnabled(true);
    }
  }

  private enterWell(): void {
    if (!this.flow.dispatch('ENTER_WELL')) return;
    this.wellMode = true;
    this.wellClock = 0;
    this.player.setInputEnabled(false);
    this.player.setVelocity(0, 28);
    this.player.setGravityEnabled(false);
    this.wellArt.setVisible(true);
    this.audioSystem.play('wellEnter');
    this.audioSystem.play('fallWind');
  }

  private updateWellFall(delta: number): void {
    this.wellClock += delta;
    const t = Math.min(1, this.wellClock / 2450);
    this.wellArt.clear();
    this.wellArt.fillStyle(0x020208, 0.92);
    this.wellArt.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    for (let index = 0; index < 30; index += 1) {
      const x = (index * 47 + this.wellClock * (0.025 + index * 0.001)) % LOGICAL_WIDTH;
      const length = 8 + ((index * 13) % 25) * t;
      this.wellArt.fillStyle(index % 4 === 0 ? 0x8dd1cc : 0x625676, 0.16 + t * 0.22);
      this.wellArt.fillRect(x, (index * 23 + this.wellClock * 0.08) % LOGICAL_HEIGHT, 1, length);
    }
    if (this.wellClock > 220) {
      this.player.setVisible(true);
      this.player.setPosition(LOGICAL_WIDTH / 2 + Math.sin(this.wellClock * 0.012) * 6, 65 + t * 150);
      this.player.setAngle(Math.sin(this.wellClock * 0.009) * 12);
      this.player.setScale(1 + t * 0.55);
    }
    if (this.wellClock > 1980) this.transitionOverlay.classList.add('is-visible');
    if (this.wellClock >= 2450) {
      this.enterCave();
    }
  }

  private enterCave(): void {
    this.wellMode = false;
    this.wellArt.setVisible(false);
    this.transitionOverlay.classList.remove('is-visible');
    this.effects.reset();
    this.flow.dispatch('FALL_FINISHED');
    this.surfaceArt.setVisible(false);
    this.caveArt.setVisible(true);
    this.cassette.destroy();
    this.hydrant.destroy();
    this.hydrantLandmark.destroy();
    this.water.destroy();
    this.platforms.clear(true, true);
    this.physics.world.setBounds(0, 0, WORLD_CONFIG.caveWidth, LOGICAL_HEIGHT);
    this.cameras.main.setBounds(0, 0, WORLD_CONFIG.caveWidth, LOGICAL_HEIGHT);
    this.createCaveArt();
    this.createPlatform(0, 161, WORLD_CONFIG.caveWidth, 12, 0x161523);
    this.createPlatform(260, 142, 72, 6, 0x242334);
    this.createPlatform(540, 132, 70, 6, 0x222233);
    this.createPlatform(840, 146, 88, 6, 0x242536);
    this.createPlatform(1090, 136, 76, 6, 0x202131);
    this.player.setPosition(45, 120);
    this.player.setAngle(0);
    this.player.setScale(1);
    this.player.setGravityEnabled(true);
    this.player.setInputEnabled(false);
    this.player.setVisible(true);
    this.cameras.main.stopFollow();
    this.cameras.main.setScroll(0, 0);
    this.cameraFollowPlayer();
    this.lighting.destroy();
    this.lighting = new LightingSystem(this);
    this.lighting.attachPlayer(this.player);
    this.lighting.setCaveActive(true);
    for (const candle of [286, 612, 898, 1138]) this.lighting.addCandle(candle, 153);
    this.finalCard = new FinalCard(this, 1328, 148);
    this.caveLandingClock = 0;
    this.dizzyArt.setVisible(true);
    this.audioSystem.startAmbience('cave');
    this.audioSystem.play('caveImpact');
    this.audioSystem.play('dizzy');
    this.effects.shake(360, 0.009);
    this.particles.burst(this.player.x, 160, 0x877c93, 18, 45, 170);
  }

  private createCaveArt(): void {
    const art = this.caveArt;
    const width = WORLD_CONFIG.caveWidth;
    art.clear();
    art.fillStyle(0x03040a, 1);
    art.fillRect(0, 0, width, LOGICAL_HEIGHT);
    art.fillStyle(0x080a13, 1);
    art.fillRect(0, 135, width, 26);
    for (let x = 0; x < width; x += 46) {
      const height = 20 + ((x * 11) % 34);
      art.fillStyle(x % 92 === 0 ? 0x0c0e1a : 0x0a0c16, 1);
      art.fillTriangle(x, 133, x + 20, 133 - height, x + 46, 133);
    }
    for (let index = 0; index < 28; index += 1) {
      const x = (index * 77) % width;
      const y = 18 + ((index * 31) % 105);
      art.fillStyle(index % 3 === 0 ? 0x28363e : 0x1a1c2b, 0.5);
      art.fillRect(x, y, 2 + (index % 3), 1);
    }
    art.fillStyle(0x151823, 1);
    art.fillRect(0, 166, width, 14);
    art.fillStyle(0x2a2835, 0.7);
    for (let x = 0; x < width; x += 25) art.fillRect(x, 168 + (x % 5), 11, 1);
  }

  private updateCaveLanding(delta: number): void {
    this.caveLandingClock += delta;
    this.dizzyArt.clear();
    const radius = 11 + Math.sin(this.caveLandingClock * 0.005) * 1.5;
    for (let index = 0; index < 3; index += 1) {
      const angle = this.caveLandingClock * 0.006 + index * (Math.PI * 2 / 3);
      this.dizzyArt.fillStyle(0xd8b64f, 0.88);
      this.dizzyArt.fillRect(this.player.x + Math.cos(angle) * radius, this.player.y - 18 + Math.sin(angle) * 4, 3, 2);
      this.dizzyArt.fillRect(this.player.x + Math.cos(angle) * radius - 1, this.player.y - 19 + Math.sin(angle) * 4, 1, 4);
    }
    this.player.setInputEnabled(false);
    this.player.setVelocityX(0);
    if (this.caveLandingClock >= 1050) {
      this.dizzyArt.setVisible(false);
      this.flow.dispatch('CAVE_REVEAL_FINISHED');
      this.player.setInputEnabled(true);
    }
  }

  private updateCave(_delta: number): void {
    if (this.lighting.igniteNear(this.player.x, this.player.y + 4)) {
      this.audioSystem.play('candleIgnite');
      this.particles.burst(this.player.x, this.player.y - 8, 0xd9b45f, 5, 18, 70);
    }
    this.finalCard?.update(_delta);
    if (this.finalCard && !this.finalCardTriggered && Phaser.Math.Distance.Between(this.player.x, this.player.y, this.finalCard.sprite.x, this.finalCard.sprite.y) < 16) {
      this.triggerFinalCard();
    }
  }

  private triggerFinalCard(): void {
    if (!this.finalCard || this.finalCardTriggered || !this.flow.dispatch('OPEN_END_CARD')) return;
    this.finalCardTriggered = true;
    this.player.setInputEnabled(false);
    this.audioSystem.play('finalCardPickup');
    this.effects.flash(240, 0xffe8ae);
    this.finalCard.flyToCamera(() => {
      this.openCard('CARD_03');
    });
  }

  private cameraFollowPlayer(): void {
    this.cameras.main.setDeadzone(CAMERA_CONFIG.deadzoneWidth, CAMERA_CONFIG.deadzoneHeight);
    this.cameras.main.startFollow(this.player, true, CAMERA_CONFIG.followLerp, CAMERA_CONFIG.followLerp);
  }

  private getPointerWorldX(pointer = this.input.activePointer): number {
    const point = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    return Phaser.Math.Clamp(point.x, 0, this.physics.world.bounds.width);
  }

  private createPlatform(x: number, y: number, width: number, height: number, color: number): void {
    const platform = this.add.rectangle(x + width / 2, y + height / 2, width, height, color, 1).setDepth(5);
    this.physics.add.existing(platform, true);
    this.platforms.add(platform);
  }

  private startIntro(): void {
    this.introClock = 0;
    this.introFinished = false;
    this.setIntroMask(0, 0);
  }

  private updateIntro(delta: number): void {
    this.introClock += delta;
    if (this.introClock < 420) {
      this.setIntroMask(0, 0);
      return;
    }
    if (this.introClock < 1360) {
      const t = Phaser.Math.Clamp((this.introClock - 420) / 940, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3) + Math.sin(t * Math.PI) * 0.08;
      this.setIntroMask(PLAYER_CONFIG.spawn.x * eased - 18, 25);
      return;
    }
    if (this.introClock < 2320) {
      this.setIntroMask(PLAYER_CONFIG.spawn.x, 25);
      return;
    }
    const t = Phaser.Math.Clamp((this.introClock - 2320) / 760, 0, 1);
    const radius = 25 + (1 - Math.pow(1 - t, 3)) * 280;
    this.setIntroMask(PLAYER_CONFIG.spawn.x, radius);
    if (t >= 1) this.finishIntro();
  }

  private finishIntro(): void {
    if (this.introFinished) return;
    this.introFinished = true;
    this.introOverlay.style.display = 'none';
    this.flow.dispatch('INTRO_FINISHED');
    this.player.setInputEnabled(true);
    this.audioSystem.startAmbience('surface');
    this.audioSystem.play('introReveal');
  }

  private setIntroMask(internalX: number, internalRadius: number): void {
    const xPercent = Phaser.Math.Clamp((internalX / LOGICAL_WIDTH) * 100, -30, 130);
    const scale = Math.min(window.innerWidth / LOGICAL_WIDTH, window.innerHeight / LOGICAL_HEIGHT);
    this.introOverlay.style.setProperty('--intro-x', `${xPercent}%`);
    this.introOverlay.style.setProperty('--intro-y', '50%');
    this.introOverlay.style.setProperty('--intro-r', `${internalRadius * scale}px`);
  }

  private buildCardNode(content: Content): Node {
    const fragment = document.createDocumentFragment();
    const eyebrow = document.createElement('p');
    eyebrow.className = 'card-eyebrow';
    eyebrow.textContent = content.eyebrow;
    const heading = document.createElement('h2');
    heading.className = 'card-heading';
    heading.textContent = content.title;
    const description = document.createElement('p');
    description.className = 'card-description';
    description.textContent = content.description;
    fragment.append(eyebrow, heading, description);
    const body = document.createElement('div');
    body.className = 'card-body-copy';
    for (const line of content.body) {
      const paragraph = document.createElement('p');
      paragraph.textContent = line;
      body.appendChild(paragraph);
    }
    fragment.appendChild(body);
    const links = document.createElement('nav');
    links.className = 'card-links';
    for (const link of content.links) {
      const anchor = document.createElement('a');
      anchor.className = 'card-link';
      anchor.href = link.href;
      anchor.target = '_blank';
      anchor.rel = 'noreferrer';
      anchor.textContent = `[ ${link.label} ]`;
      links.appendChild(anchor);
    }
    fragment.appendChild(links);
    return fragment;
  }

}
