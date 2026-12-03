/** Abstração de entrada por ações. Teclado/mouse agora; toque pode ser plugado mapeando para as mesmas ações. */
export type Action =
  | 'up' | 'down' | 'left' | 'right' | 'roll' | 'interact' | 'inventory' | 'map' | 'bestiary' | 'dev' | 'escape' | 'craft'
  | 'hot1' | 'hot2' | 'hot3' | 'hot4' | 'hot5' | 'hot6' | 'hot7' | 'hot8' | 'hot9';

const BINDINGS: Record<Action, string[]> = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  roll: ['Space', 'ShiftLeft'],
  interact: ['KeyE', 'KeyF'],
  inventory: ['KeyI', 'Tab'],
  craft: ['KeyC'],
  map: ['KeyM'],
  bestiary: ['KeyB'],
  dev: ['F1', 'Backquote'],
  escape: ['Escape'],
  hot1: ['Digit1'], hot2: ['Digit2'], hot3: ['Digit3'], hot4: ['Digit4'], hot5: ['Digit5'],
  hot6: ['Digit6'], hot7: ['Digit7'], hot8: ['Digit8'], hot9: ['Digit9'],
};

export class Input {
  private down = new Set<string>();
  private pressedSet = new Set<string>();
  mouseX = 0;
  mouseY = 0;
  left = false;
  right = false;
  leftPressed = false;
  leftReleased = false;
  rightPressed = false;
  wheel = 0;
  /** Modo toque: joystick virtual + botões; a mira vira automática. */
  touchMode = false;
  joyX = 0;
  joyY = 0;
  private virtualDown = new Set<Action>();
  private virtualPressed = new Set<Action>();
  /** toque curto: soltar só depois que o jogo viu o clique */
  private releaseAfterFrame = false;
  private cleanup: (() => void)[] = [];

  attach(canvas: HTMLCanvasElement) {
    const isTyping = (e: Event) => {
      const t = e.target as HTMLElement | null;
      return !!t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA');
    };
    const kd = (e: KeyboardEvent) => {
      if (isTyping(e) && e.code !== 'Escape') return;
      this.touchMode = false;
      if (['Tab', 'F1', 'Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
      if (!this.down.has(e.code)) this.pressedSet.add(e.code);
      this.down.add(e.code);
    };
    const ku = (e: KeyboardEvent) => this.down.delete(e.code);
    const mm = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = e.clientX - r.left;
      this.mouseY = e.clientY - r.top;
    };
    const md = (e: MouseEvent) => {
      mm(e);
      if (e.button === 0) {
        this.left = true;
        this.leftPressed = true;
      } else if (e.button === 2) {
        this.right = true;
        this.rightPressed = true;
      }
    };
    const mu = (e: MouseEvent) => {
      if (e.button === 0) {
        if (this.left) this.leftReleased = true;
        this.left = false;
      } else if (e.button === 2) this.right = false;
    };
    const wh = (e: WheelEvent) => {
      this.wheel += Math.sign(e.deltaY);
    };
    const blur = () => {
      this.down.clear();
      this.left = false;
      this.right = false;
    };
    const cm = (e: Event) => e.preventDefault();
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    window.addEventListener('mousemove', mm);
    canvas.addEventListener('mousedown', md);
    window.addEventListener('mouseup', mu);
    canvas.addEventListener('wheel', wh, { passive: true });
    canvas.addEventListener('contextmenu', cm);
    window.addEventListener('blur', blur);
    this.cleanup.push(() => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      window.removeEventListener('mousemove', mm);
      canvas.removeEventListener('mousedown', md);
      window.removeEventListener('mouseup', mu);
      canvas.removeEventListener('wheel', wh);
      canvas.removeEventListener('contextmenu', cm);
      window.removeEventListener('blur', blur);
    });
  }

  detach() {
    this.cleanup.forEach((f) => f());
    this.cleanup = [];
  }

  isDown(a: Action) {
    return this.virtualDown.has(a) || BINDINGS[a].some((k) => this.down.has(k));
  }
  pressed(a: Action) {
    return this.virtualPressed.has(a) || BINDINGS[a].some((k) => this.pressedSet.has(k));
  }

  /** Botões virtuais (toque) usam as mesmas ações do teclado. */
  setVirtual(a: Action, down: boolean) {
    this.touchMode = true;
    if (down) {
      if (!this.virtualDown.has(a)) this.virtualPressed.add(a);
      this.virtualDown.add(a);
    } else this.virtualDown.delete(a);
  }

  /** Botão de ataque virtual: mesma semântica do clique esquerdo. */
  setAttack(down: boolean) {
    this.touchMode = true;
    if (down) {
      if (!this.left) this.leftPressed = true;
      this.left = true;
    } else if (this.leftPressed) {
      this.releaseAfterFrame = true;
    } else {
      if (this.left) this.leftReleased = true;
      this.left = false;
    }
  }

  setJoystick(x: number, y: number) {
    this.touchMode = true;
    this.joyX = x;
    this.joyY = y;
  }

  endFrame() {
    this.pressedSet.clear();
    this.virtualPressed.clear();
    this.leftPressed = false;
    this.leftReleased = false;
    if (this.releaseAfterFrame) {
      this.releaseAfterFrame = false;
      this.left = false;
      this.leftReleased = true;
    }
    this.rightPressed = false;
    this.wheel = 0;
  }
}
