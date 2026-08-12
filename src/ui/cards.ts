/**
 * Content accepted by a card. Strings are rendered as text; DOM nodes are
 * mounted as-is so callers can provide richer, already-created content.
 */
export type CardContent = string | Node;

export type CardTransitionPhase = "open" | "close";

export interface CardTransitionEvent {
  readonly cardId: string;
  readonly phase: CardTransitionPhase;
}

export type CardTransitionCallback = (event: CardTransitionEvent) => void;

/**
 * Hook used by the Phaser side to perform a lightweight world transition.
 * CardSystem never pauses or resumes the world itself.
 */
export type WorldCardTransition = (
  phase: CardTransitionPhase,
  cardId: string | null,
) => void;

export interface CardSystemOptions {
  /** Optional mount point. Defaults to the element with id `ui-root`. */
  readonly root?: HTMLElement;
  /** Must match the CSS animation duration used by the card overlay. */
  readonly animationDurationMs?: number;
  /** Called after either the enter or exit animation completes. */
  readonly onTransitionEnd?: CardTransitionCallback;
  /** Called after a card has finished entering. */
  readonly onOpenComplete?: (cardId: string) => void;
  /** Called after a card has finished exiting. */
  readonly onCloseComplete?: (cardId: string) => void;
  /** Optional caller-owned Phaser/world transition hook. */
  readonly worldCardTransition?: WorldCardTransition;
}

type CardState = "closed" | "opening" | "open" | "closing";

interface CardElements {
  readonly overlay: HTMLDivElement;
  readonly panel: HTMLElement;
  readonly title: HTMLSpanElement;
  readonly closeButton: HTMLButtonElement;
  readonly content: HTMLDivElement;
}

const DEFAULT_ANIMATION_DURATION_MS = 480;
let nextTitleId = 0;

/**
 * DOM-only pixel card overlay for Phaser scenes.
 *
 * The class deliberately does not listen for backdrop clicks or keyboard
 * shortcuts, and does not install a timeout that closes a card. The close
 * button is the only close path; Phaser pause/resume remains the caller's
 * responsibility.
 */
export class CardSystem {
  private readonly root: HTMLElement;
  private readonly overlay: HTMLDivElement;
  private readonly panel: HTMLElement;
  private readonly title: HTMLSpanElement;
  private readonly closeButton: HTMLButtonElement;
  private readonly content: HTMLDivElement;
  private readonly animationDurationMs: number;
  private readonly onTransitionEnd?: CardTransitionCallback;
  private readonly onOpenComplete?: (cardId: string) => void;
  private onCloseComplete?: (cardId: string) => void;

  private worldCardTransition: WorldCardTransition | null;
  private activeCardId: string | null = null;
  private state: CardState = "closed";
  private transitionVersion = 0;
  private transitionTimer: number | null = null;
  private transitionCleanup: (() => void) | null = null;

  public constructor(options?: CardSystemOptions);
  public constructor(root?: HTMLElement);
  public constructor(
    rootOrOptions: CardSystemOptions | HTMLElement = {},
  ) {
    const options: CardSystemOptions =
      typeof HTMLElement !== "undefined" && rootOrOptions instanceof HTMLElement
        ? { root: rootOrOptions }
        : (rootOrOptions as CardSystemOptions);
    const root =
      options.root ??
      (typeof document !== "undefined"
        ? document.getElementById("ui-root")
        : null);

    if (!root) {
      throw new Error(
        "CardSystem requires a #ui-root mount element or options.root.",
      );
    }

    this.root = root;
    this.animationDurationMs = Math.max(
      0,
      options.animationDurationMs ?? DEFAULT_ANIMATION_DURATION_MS,
    );
    this.onTransitionEnd = options.onTransitionEnd;
    this.onOpenComplete = options.onOpenComplete;
    this.onCloseComplete = options.onCloseComplete;
    this.worldCardTransition = options.worldCardTransition ?? null;

    const elements = this.createElements(root.ownerDocument);
    this.overlay = elements.overlay;
    this.panel = elements.panel;
    this.title = elements.title;
    this.closeButton = elements.closeButton;
    this.content = elements.content;

    this.overlay.style.setProperty(
      "--pixel-card-duration",
      `${this.animationDurationMs}ms`,
    );
    this.root.appendChild(this.overlay);
  }

  /**
   * Opens or replaces the current card and starts the enter animation.
   * Calling open while another card is visible replaces its content without
   * creating a second overlay.
   */
  public open(cardId: string, content: CardContent): void {
    this.cancelTransition();

    this.activeCardId = cardId;
    this.state = "opening";
    this.title.textContent = cardId;
    this.overlay.dataset.cardId = cardId;
    this.setContent(content);
    this.overlay.setAttribute("aria-hidden", "false");

    // Remove both animation classes before forcing a reflow so a replacement
    // card gets a fresh enter animation even when the previous card was open.
    this.overlay.classList.remove("is-open", "is-closing");
    void this.overlay.offsetWidth;
    this.overlay.classList.add("is-open");

    this.waitForTransition("open", cardId);
    this.notifyWorldTransition("open", cardId);
  }

  /**
   * Starts the exit animation. No other event path calls this method.
   * `isOpen()` becomes false immediately; the close callback waits for the
   * animation to finish.
   */
  public close(): void {
    if (this.state === "closed" || this.state === "closing") {
      return;
    }

    const cardId = this.activeCardId;
    if (cardId === null) {
      return;
    }

    this.cancelTransition();
    this.state = "closing";
    this.overlay.classList.remove("is-open");
    this.overlay.classList.add("is-closing");

    this.waitForTransition("close", cardId);
    this.notifyWorldTransition("close", cardId);
  }

  /**
   * Returns the logical open state. It is false as soon as close() is called,
   * although the exit animation remains visible until it completes.
   */
  public isOpen(): boolean {
    return this.state === "opening" || this.state === "open";
  }

  /**
   * Registers a caller-owned transition hook. Passing no argument clears it.
   * The hook is invoked when an enter/exit transition starts; it does not
   * pause, resume, or otherwise mutate the Phaser world on its own.
   */
  public setWorldCardTransition(
    transition?: WorldCardTransition,
  ): void {
    this.worldCardTransition = transition ?? null;
  }

  /** Replace the caller-owned close-complete hook without rebuilding the DOM overlay. */
  public setOnCloseComplete(
    callback?: (cardId: string) => void,
  ): void {
    this.onCloseComplete = callback;
  }

  private createElements(documentRef: Document): CardElements {
    const overlay = documentRef.createElement("div");
    overlay.className = "pixel-card-overlay";
    overlay.setAttribute("aria-hidden", "true");
    overlay.setAttribute("data-card-overlay", "true");

    const panel = documentRef.createElement("section");
    panel.className = "pixel-card-shell";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.tabIndex = -1;

    const title = documentRef.createElement("span");
    title.className = "pixel-card-title";
    title.id = `pixel-card-title-${++nextTitleId}`;
    panel.setAttribute("aria-labelledby", title.id);

    const header = documentRef.createElement("header");
    header.className = "pixel-card-header";
    header.appendChild(title);

    const closeButton = documentRef.createElement("button");
    closeButton.className = "pixel-card-close";
    closeButton.type = "button";
    closeButton.setAttribute("aria-label", "Close card");
    closeButton.textContent = "×";
    closeButton.addEventListener("click", () => this.close());
    header.appendChild(closeButton);

    const content = documentRef.createElement("div");
    content.className = "pixel-card-content";
    content.setAttribute("data-card-content", "true");

    panel.appendChild(header);
    panel.appendChild(content);
    overlay.appendChild(panel);

    return { overlay, panel, title, closeButton, content };
  }

  private setContent(content: CardContent): void {
    this.content.replaceChildren();

    if (typeof content === "string") {
      this.content.textContent = content;
      return;
    }

    this.content.appendChild(content);
  }

  private waitForTransition(
    phase: CardTransitionPhase,
    cardId: string,
  ): void {
    this.cancelTransition();
    const version = this.transitionVersion;
    const animationName =
      phase === "open" ? "pixel-card-enter" : "pixel-card-exit";

    const finish = (): void => {
      if (version !== this.transitionVersion) {
        return;
      }

      this.cleanupTransition();

      if (phase === "open") {
        this.state = "open";
      } else {
        this.state = "closed";
        this.overlay.classList.remove("is-open", "is-closing");
        this.overlay.setAttribute("aria-hidden", "true");
        delete this.overlay.dataset.cardId;
        this.title.textContent = "";
        this.setContent("");
        this.activeCardId = null;
      }

      const event: CardTransitionEvent = { cardId, phase };
      this.onTransitionEnd?.(event);

      if (phase === "open") {
        this.onOpenComplete?.(cardId);
      } else {
        this.onCloseComplete?.(cardId);
      }
    };

    const onAnimationEnd = (event: AnimationEvent): void => {
      if (
        event.target === this.panel &&
        event.animationName === animationName
      ) {
        finish();
      }
    };

    this.panel.addEventListener("animationend", onAnimationEnd);
    this.transitionCleanup = () => {
      this.panel.removeEventListener("animationend", onAnimationEnd);
    };
    this.transitionTimer = window.setTimeout(
      finish,
      this.animationDurationMs + 80,
    );
  }

  private cancelTransition(): void {
    this.transitionVersion += 1;
    this.cleanupTransition();
  }

  private cleanupTransition(): void {
    if (this.transitionTimer !== null) {
      window.clearTimeout(this.transitionTimer);
      this.transitionTimer = null;
    }

    if (this.transitionCleanup !== null) {
      this.transitionCleanup();
      this.transitionCleanup = null;
    }
  }

  private notifyWorldTransition(
    phase: CardTransitionPhase,
    cardId: string,
  ): void {
    this.worldCardTransition?.(phase, cardId);
  }
}
