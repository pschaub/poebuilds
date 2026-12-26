import type { Plan, TreeData } from '../data/types';
import { KIND, type TreeModel, type TreeSide } from './model';

// Neuere Fassungen enthalten die Bilder nur als DDS, das Browser nicht anzeigen.
const IMAGES = 'https://raw.githubusercontent.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/v0.26.0/src/TreeData/1_0/';
const SIZES = [55, 83, 115, 73, 170, 101, 145];
const FRAMES = ['PSSkillFrame', 'NotableFrame', 'KeystoneFrame', 'JewelFrame', 'AscendancyMiddle'];
const MIN_ZOOM = 0.006;
const MAX_ZOOM = 1.35;

const GLIDE = 260;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
type Point = [number, number];

export interface Camera {
  x: number;
  y: number;
  zoom: number;
}

interface TreeViewOptions {
  canvas: HTMLCanvasElement;
  data: TreeData;
  model: TreeModel;
  plan: Plan;
  title: (id: number) => string;
  onSelect: (id: number) => void;
  /** Knoten unter der Maus mit seiner Lage im Bild, id 0 für keinen */
  onHover?: (id: number, x: number, y: number) => void;
  /** Von Hand gewählter Ausschnitt, undefined nach dem Zentrieren */
  onCamera: (camera: Camera | undefined) => void;
}

/** Zeichnet den Passivbaum und kümmert sich um Zoom, Verschieben und Auswahl. */
export class TreeView {
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly images: Record<'skills' | 'frames' | 'art' | 'masteries' | 'quests', HTMLImageElement>;
  private readonly rewards: Set<number>;
  private readonly observer: ResizeObserver;
  private readonly pointers = new Map<number, Point>();
  private frame = 0;
  private width = 1;
  private height = 1;
  private scale = 1;
  private zoomLevel = 0.12;
  private cx = 0;
  private cy = 0;
  /** Gezeichneter Ausschnitt. Er gleitet bei Sprüngen zum Ziel, statt hart umzuschalten. */
  private drawn: Camera = { x: 0, y: 0, zoom: 0.12 };
  private from?: Camera & { time: number };
  private side: TreeSide = 'main';
  private active = new Set<number>();
  private found = new Set<number>();
  private selected = 0;
  private hovered = 0;
  private dragged = false;
  private pressed: Point = [0, 0];
  /** Solange niemand zoomt oder schiebt, bleibt der Pfad bei Größenänderungen im Bild. */
  private fitted = true;
  private shown = false;

  constructor(private readonly o: TreeViewOptions) {
    const { canvas, data } = o;
    this.ctx = canvas.getContext('2d');
    this.rewards = new Set(o.plan.quests);
    const image = (url: string) => {
      const img = new Image();
      img.onload = () => this.queue();
      img.src = url;
      return img;
    };
    this.images = {
      skills: image(IMAGES + 'skills.webp'),
      frames: image(IMAGES + 'frame.webp'),
      art: image(IMAGES + data.art),
      masteries: image(IMAGES + 'mastery-effect-active.webp'),
      quests: image('art/quest-rewards.webp'),
    };
    this.observer = new ResizeObserver(() => {
      if (canvas.clientWidth === this.width && canvas.clientHeight === this.height) return;
      this.resize();
      // Die neue Größe leert die Fläche. Sofort zeichnen, sonst blitzt sie leer auf.
      this.advance();
      this.paint();
    });
    this.observer.observe(canvas);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    canvas.addEventListener('pointerdown', this.onDown);
    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerup', this.onUp);
    canvas.addEventListener('pointercancel', this.onCancel);
    canvas.addEventListener('pointerleave', this.onLeave);
    canvas.addEventListener('dblclick', this.onDouble);
    canvas.addEventListener('keydown', this.onKey);
    this.resize();
  }

  destroy(): void {
    const { canvas } = this.o;
    this.observer.disconnect();
    cancelAnimationFrame(this.frame);
    for (const img of Object.values(this.images)) img.onload = null;
    canvas.removeEventListener('wheel', this.onWheel);
    canvas.removeEventListener('pointerdown', this.onDown);
    canvas.removeEventListener('pointermove', this.onMove);
    canvas.removeEventListener('pointerup', this.onUp);
    canvas.removeEventListener('pointercancel', this.onCancel);
    canvas.removeEventListener('pointerleave', this.onLeave);
    canvas.removeEventListener('dblclick', this.onDouble);
    canvas.removeEventListener('keydown', this.onKey);
  }

  /** Zeigt eine Seite des Baums mit den ersten `position` Punkten. Der Ausschnitt ändert sich nur beim Wechsel der Seite. */
  show(side: TreeSide, position: number, camera?: Camera): void {
    const path = this.o.model.path[side];
    const changed = !this.shown || side !== this.side;
    this.shown = true;
    this.side = side;
    this.active = new Set(path.slice(0, position + 1));
    this.selected = path[position];
    this.hover(0);
    if (!changed) this.queue();
    else if (camera) {
      this.cx = camera.x;
      this.cy = camera.y;
      this.zoomLevel = camera.zoom;
      this.fitted = false;
      this.queue();
    } else {
      this.center();
      this.from = undefined;
    }
  }

  /** Merkt sich den Ausschnitt als von Hand gewählt. */
  private moved(): void {
    this.fitted = false;
    this.o.onCamera({ x: this.cx, y: this.cy, zoom: this.zoomLevel });
    this.queue();
  }

  /** Startet eine weiche Fahrt vom gezeigten Ausschnitt zum neuen Ziel. */
  private glide(): void {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.from = { ...this.drawn, time: performance.now() };
  }

  private advance(): void {
    const target = { x: this.cx, y: this.cy, zoom: this.zoomLevel };
    const { from } = this;
    const done = from ? (performance.now() - from.time) / GLIDE : 1;
    if (!from || done >= 1) {
      this.from = undefined;
      this.drawn = target;
      return;
    }
    const k = 1 - (1 - Math.max(0, done)) ** 3;
    this.drawn = {
      x: from.x + (target.x - from.x) * k,
      y: from.y + (target.y - from.y) * k,
      zoom: from.zoom * (target.zoom / from.zoom) ** k,
    };
    this.queue();
  }

  private hover(id: number): void {
    if (id === this.hovered) return;
    this.hovered = id;
    this.o.canvas.style.cursor = id ? 'pointer' : '';
    this.o.onHover?.(id, ...(id ? this.position(id) : [0, 0] as Point));
    this.queue();
  }

  highlight(ids: number[]): void {
    this.found = new Set(ids);
    this.queue();
  }

  select(id: number, move = false): void {
    this.selected = id;
    if (move) {
      this.hover(0);
      this.glide();
      const [x, y] = this.o.data.nodes[id];
      this.cx = x;
      this.cy = y;
      // Ein selbst gewählter Zoom bleibt. Aus der Gesamtansicht geht es einmal näher heran.
      if (this.fitted) this.zoomLevel = Math.max(this.zoomLevel, 0.33);
      this.moved();
    } else this.queue();
  }

  center(): void {
    this.glide();
    this.fitted = true;
    this.o.onCamera(undefined);
    this.fit(this.side === 'ascendancy' ? this.o.model.ids.ascendancy : [...this.active]);
  }

  showAll(): void {
    this.glide();
    this.fit(this.o.model.ids[this.side]);
    this.moved();
  }

  /** Zoom über Knopf, Taste oder Doppelklick */
  zoomSmooth(factor: number, x?: number, y?: number): void {
    this.glide();
    this.zoom(factor, x, y);
  }

  zoom(factor: number, x = this.width / 2, y = this.height / 2): void {
    const next = clamp(this.zoomLevel * factor, MIN_ZOOM, MAX_ZOOM);
    this.cx += (x - this.width / 2) * (1 / this.zoomLevel - 1 / next);
    this.cy += (y - this.height / 2) * (1 / this.zoomLevel - 1 / next);
    this.zoomLevel = next;
    this.moved();
  }

  private pan(dx: number, dy: number): void {
    this.cx += dx / this.zoomLevel;
    this.cy += dy / this.zoomLevel;
    this.moved();
  }

  private fit(ids: number[]): void {
    if (!ids.length) return;
    let [x1, y1, x2, y2] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const id of ids) {
      const [x, y] = this.o.data.nodes[id];
      x1 = Math.min(x1, x);
      x2 = Math.max(x2, x);
      y1 = Math.min(y1, y);
      y2 = Math.max(y2, y);
    }
    this.zoomLevel = clamp(Math.min((this.width - 90) / (x2 - x1 + 290), (this.height - 68) / (y2 - y1 + 290)), MIN_ZOOM, 0.62);
    this.cx = (x1 + x2) / 2 + 16 / this.zoomLevel;
    this.cy = (y1 + y2) / 2;
    this.queue();
  }

  private resize(): void {
    const { canvas } = this.o;
    this.width = canvas.clientWidth || 1;
    this.height = canvas.clientHeight || 1;
    this.scale = Math.min(window.devicePixelRatio, 2);
    canvas.width = Math.round(this.width * this.scale);
    canvas.height = Math.round(this.height * this.scale);
    if (this.fitted && this.active.size) {
      this.center();
      this.from = undefined;
    } else this.queue();
  }

  private queue(): void {
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0;
      this.advance();
      this.paint();
    });
  }

  private position(id: number): Point {
    const [x, y] = this.o.data.nodes[id];
    const { drawn } = this;
    return [(x - drawn.x) * drawn.zoom + this.width / 2, (y - drawn.y) * drawn.zoom + this.height / 2];
  }

  private paint(): void {
    const { ctx, width: w, height: h } = this;
    const { x: cx, y: cy, zoom: z } = this.drawn;
    if (!ctx) return;
    const { data, model, plan } = this.o;
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const inAscendancy = this.side === 'ascendancy';
    // In der Mitte des Baums liegt das Bild der Aszendenz, sobald eine gewählt ist.
    const chosen = model.path.ascendancy.length ? data.ascendancies[plan.ascendancy!] : undefined;
    const picture = chosen ?? data.base;
    const place = inAscendancy ? picture : data.base;
    ctx.globalAlpha = inAscendancy ? 0.56 : 0.69;
    this.sprite(this.images.art, picture.rect, (place.x - cx) * z + w / 2, (place.y - cy) * z + h / 2, picture.rect[2] * z);
    ctx.globalAlpha = 1;

    const lit: [Point, Point, number][] = [];
    const dim: [Point, Point, number][] = [];
    for (const [a, b, r] of model.links[this.side]) {
      const p = this.position(a);
      const q = this.position(b);
      if (Math.max(p[0], q[0]) < -120 || Math.min(p[0], q[0]) > w + 120 || Math.max(p[1], q[1]) < -120 || Math.min(p[1], q[1]) > h + 120) continue;
      (this.active.has(a) && this.active.has(b) ? lit : dim).push([p, q, r]);
    }
    this.lines(dim, '#555453', Math.max(0.75, z * 5));
    this.lines(lit, '#945123', Math.max(3.3, z * 14));
    this.lines(lit, '#ffdb85', Math.max(1.7, z * 7));

    // Questbelohnungen gehören zur Stufe, unabhängig vom Regler für den Pfad.
    for (const id of model.ids[this.side]) if (!this.active.has(id)) this.node(id, this.rewards.has(id), picture.rect);
    for (const id of this.active) this.node(id, true, picture.rect);
    // Beim Zeigen mit der Maus erscheint stattdessen das Hinweisfenster.
    if (!this.hovered) this.label(this.selected);
    this.pointer(this.selected);
  }

  /** Pfeil am Rand, wenn der gewählte Punkt außerhalb des Ausschnitts liegt. */
  private pointer(id: number): void {
    const [x, y] = this.position(id);
    const { width: w, height: h } = this;
    if (x > 0 && x < w && y > 0 && y < h) return;
    const ctx = this.ctx!;
    const angle = Math.atan2(y - h / 2, x - w / 2);
    const reach = Math.min((w / 2 - 22) / Math.abs(Math.cos(angle)), (h / 2 - 22) / Math.abs(Math.sin(angle) || 1e-6));
    ctx.save();
    ctx.translate(w / 2 + Math.cos(angle) * reach, h / 2 + Math.sin(angle) * reach);
    ctx.rotate(angle);
    this.disc(0, 0, 15, '#090d0fee');
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-5, -7);
    ctx.lineTo(-5, 7);
    ctx.fillStyle = '#8cfff3';
    ctx.fill();
    ctx.restore();
  }

  private lines(list: [Point, Point, number][], color: string, thickness: number): void {
    const ctx = this.ctx!;
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    for (const [[x1, y1], [x2, y2], r] of list) {
      ctx.moveTo(x1, y1);
      const dx = x2 - x1;
      const dy = y2 - y1;
      const length = Math.hypot(dx, dy);
      const radius = Math.abs(r) * this.drawn.zoom;
      if (!r || length > radius * 2 + 0.1 || length < 0.01) {
        ctx.lineTo(x2, y2);
        continue;
      }
      // Kreisbogen durch beide Punkte, das Vorzeichen gibt die Seite an.
      const k = (Math.sqrt(Math.max(0, radius ** 2 - length ** 2 / 4)) / length) * Math.sign(r);
      const x = (x1 + x2) / 2 + dy * k;
      const y = (y1 + y2) / 2 - dx * k;
      ctx.arc(x, y, radius, Math.atan2(y1 - y, x1 - x), Math.atan2(y2 - y, x2 - x), r > 0);
    }
    ctx.stroke();
  }

  private node(id: number, on: boolean, picture: [number, number, number, number]): void {
    const { data, model, plan } = this.o;
    const ctx = this.ctx!;
    const [x, y] = this.position(id);
    if (x < -100 || y < -100 || x > this.width + 100 || y > this.height + 100) return;
    const inAscendancy = this.side === 'ascendancy';
    const kind = data.nodes[id][2];
    const symbol = data.nodes[id][3];
    const found = this.found.has(id);
    const focus = this.selected === id || this.hovered === id || found;
    const smallest = (kind === KIND.notable || kind === KIND.keystone ? 9 : 5) * (on ? 1.27 : 0.66);
    let size = Math.max(smallest, SIZES[kind] * this.drawn.zoom * (inAscendancy ? 1.45 : 1));
    if (focus) size = Math.max(found && this.selected !== id ? 11 : 16, size);
    const r = size / 2;

    if (kind === KIND.mastery) {
      ctx.globalAlpha = 0.44;
      this.sprite(this.images.masteries, data.icons[symbol], x, y, size);
      ctx.globalAlpha = 1;
      return;
    }
    if (on) this.disc(x, y, r + 1.5, '#ffcb70');
    this.disc(x, y, r, on ? '#472f17' : '#1c2021');

    ctx.globalAlpha = on || focus ? 1 : 0.56;
    if (size > 4 || on) {
      ctx.save();
      this.circle(x, y, r * 0.92);
      ctx.clip();
      if (id === model.root || kind === KIND.ascendancy) this.sprite(this.images.art, kind === KIND.start ? data.base.rect : picture, x, y, size);
      else {
        const attribute = plan.attr?.[id];
        const index = attribute ? data.attrs[attribute] : symbol;
        const sheet = index >= data.questIconStart ? this.images.quests : this.images.skills;
        this.sprite(sheet, data.icons[index], x, y, size * 0.9);
      }
      ctx.restore();
    }
    if (size <= 5 || !this.sprite(this.images.frames, data.frames[this.frameName(kind, on)], x, y, size * 1.1)) {
      this.ring(x, y, r, on ? '#fcca76' : '#778078', 1);
    }
    ctx.globalAlpha = 1;
    if (focus) this.ring(x, y, r + 5, this.hovered === id ? '#fcfcff' : this.selected === id ? '#8cfff3' : '#c9a4ff', 2);
  }

  private frameName(kind: number, on: boolean): string {
    if (kind === KIND.start || kind === KIND.ascendancy) return 'AscendancyMiddle';
    const state = on ? 'Allocated' : 'Unallocated';
    if (this.side === 'ascendancy') return (kind === KIND.notable ? 'AscendancyFrameNotable' : 'AscendancyFrameNormal') + state;
    return FRAMES[kind] + (kind === KIND.small ? (on ? 'Active' : '') : state);
  }

  private label(id: number): void {
    const ctx = this.ctx!;
    const [x, y] = this.position(id);
    if (x <= 0 || x >= this.width || y <= 0 || y >= this.height) return;
    ctx.font = '600 14px "Source Sans 3 Variable", sans-serif';
    const text = this.o.title(id);
    const width = Math.min(this.width - 22, ctx.measureText(text).width + 18);
    const left = clamp(x - width / 2, 6, Math.max(6, this.width - width - 6));
    const top = y < 55 ? y + 26 : y - 50;
    ctx.fillStyle = '#090d0fee';
    ctx.fillRect(left, top, width, 25);
    ctx.fillStyle = '#ffeac2';
    ctx.textAlign = 'center';
    ctx.fillText(text, left + width / 2, top + 17, width - 10);
  }

  private circle(x: number, y: number, r: number): void {
    this.ctx!.beginPath();
    this.ctx!.arc(x, y, r, 0, Math.PI * 2);
  }
  private disc(x: number, y: number, r: number, color: string): void {
    this.circle(x, y, r);
    this.ctx!.fillStyle = color;
    this.ctx!.fill();
  }
  private ring(x: number, y: number, r: number, color: string, width: number): void {
    this.circle(x, y, r);
    this.ctx!.strokeStyle = color;
    this.ctx!.lineWidth = width;
    this.ctx!.stroke();
  }
  private sprite(image: HTMLImageElement, rect: [number, number, number, number] | undefined, x: number, y: number, size: number): boolean {
    if (!image.naturalWidth || !rect) return false;
    this.ctx!.drawImage(image, ...rect, x - size / 2, y - size / 2, size, size);
    return true;
  }

  private hit(x: number, y: number): number {
    let best = Infinity;
    let chosen = 0;
    for (const id of this.o.model.ids[this.side]) {
      const kind = this.o.data.nodes[id][2];
      if (kind === KIND.mastery) continue;
      const [px, py] = this.position(id);
      const distance = Math.hypot(px - x, py - y);
      const reach = Math.max(11, (kind ? 60 : 34) * this.drawn.zoom * (this.side === 'ascendancy' ? 1.5 : 1));
      if (distance <= reach && distance < best) {
        best = distance;
        chosen = id;
      }
    }
    return chosen;
  }

  private at(event: MouseEvent): Point {
    const box = this.o.canvas.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  }

  private readonly onWheel = (event: WheelEvent) => {
    // Am Anschlag scrollt das Mausrad wieder die Seite.
    if (event.deltaY > 0 ? this.zoomLevel <= MIN_ZOOM : this.zoomLevel >= MAX_ZOOM) return;
    event.preventDefault();
    this.from = undefined;
    this.hover(0);
    this.zoom(Math.exp(-clamp(event.deltaY, -180, 180) * 0.0025), ...this.at(event));
  };

  private readonly onDown = (event: PointerEvent) => {
    this.o.canvas.setPointerCapture(event.pointerId);
    this.pressed = this.at(event);
    this.pointers.set(event.pointerId, this.pressed);
    this.dragged = this.pointers.size > 1;
    this.from = undefined;
  };

  private readonly onMove = (event: PointerEvent) => {
    const [x, y] = this.at(event);
    const last = this.pointers.get(event.pointerId);
    if (!last) {
      if (event.pointerType !== 'mouse') return;
      this.hover(this.hit(x, y));
      return;
    }
    this.pointers.set(event.pointerId, [x, y]);
    if (this.pointers.size === 2) {
      const [ox, oy] = [...this.pointers].find(([id]) => id !== event.pointerId)![1];
      this.zoom(Math.hypot(ox - x, oy - y) / Math.max(1, Math.hypot(ox - last[0], oy - last[1])), (ox + x) / 2, (oy + y) / 2);
      this.dragged = true;
    } else if (this.pointers.size === 1) {
      if (Math.hypot(this.pressed[0] - x, this.pressed[1] - y) > 3) this.dragged = true;
      if (this.dragged) {
        this.hover(0);
        this.pan(last[0] - x, last[1] - y);
      }
    }
  };

  private readonly onUp = (event: PointerEvent) => {
    this.pointers.delete(event.pointerId);
    const id = this.dragged ? 0 : this.hit(...this.at(event));
    if (!id) return;
    this.select(id);
    this.o.onSelect(id);
  };

  private readonly onCancel = (event: PointerEvent) => {
    this.pointers.delete(event.pointerId);
  };

  private readonly onLeave = () => this.hover(0);

  private readonly onDouble = (event: MouseEvent) => {
    const [x, y] = this.at(event);
    if (this.hit(x, y)) return;
    this.zoomSmooth(1.8, x, y);
  };

  private readonly onKey = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const moves: Record<string, () => void> = {
      '+': () => this.zoomSmooth(1.4),
      '=': () => this.zoomSmooth(1.4),
      '-': () => this.zoomSmooth(0.7),
      ArrowLeft: () => this.pan(-60, 0),
      ArrowRight: () => this.pan(60, 0),
      ArrowUp: () => this.pan(0, -60),
      ArrowDown: () => this.pan(0, 60),
      Home: () => this.center(),
    };
    if (!moves[event.key]) return;
    event.preventDefault();
    moves[event.key]();
  };
}
