export type PortfolioPhase =
  | 'INTRO'
  | 'SURFACE'
  | 'CARD_01'
  | 'HYDRANT_EVENT'
  | 'CARD_02'
  | 'WELL_FALL'
  | 'CAVE_LANDING'
  | 'CAVE'
  | 'END_CARD';

export type PortfolioEvent =
  | 'INTRO_FINISHED'
  | 'OPEN_CARD_01'
  | 'CARD_CLOSED'
  | 'HYDRANT_HIT'
  | 'HYDRANT_BURST_FINISHED'
  | 'ENTER_WELL'
  | 'FALL_FINISHED'
  | 'CAVE_REVEAL_FINISHED'
  | 'OPEN_END_CARD';

export interface PortfolioState {
  phase: PortfolioPhase;
  hydrantHits: 0 | 1 | 2 | 3;
}

export class PortfolioFlow {
  private state: PortfolioState = { phase: 'INTRO', hydrantHits: 0 };

  get snapshot(): PortfolioState {
    return { ...this.state };
  }

  get phase(): PortfolioPhase {
    return this.state.phase;
  }

  get hydrantHits(): 0 | 1 | 2 | 3 {
    return this.state.hydrantHits;
  }

  acceptsGameplayInput(): boolean {
    return this.state.phase === 'SURFACE' || this.state.phase === 'CAVE';
  }

  dispatch(event: PortfolioEvent): boolean {
    const current = this.state.phase;

    switch (event) {
      case 'INTRO_FINISHED':
        if (current !== 'INTRO') return false;
        this.state.phase = 'SURFACE';
        return true;
      case 'OPEN_CARD_01':
        if (current !== 'SURFACE') return false;
        this.state.phase = 'CARD_01';
        return true;
      case 'HYDRANT_HIT':
        if (current !== 'SURFACE' || this.state.hydrantHits >= 3) return false;
        this.state.hydrantHits = (this.state.hydrantHits + 1) as 1 | 2 | 3;
        if (this.state.hydrantHits === 3) this.state.phase = 'HYDRANT_EVENT';
        return true;
      case 'HYDRANT_BURST_FINISHED':
        if (current !== 'HYDRANT_EVENT') return false;
        this.state.phase = 'CARD_02';
        return true;
      case 'CARD_CLOSED':
        if (current === 'CARD_01' || current === 'CARD_02') {
          this.state.phase = 'SURFACE';
          return true;
        }
        if (current === 'END_CARD') {
          this.state.phase = 'CAVE';
          return true;
        }
        return false;
      case 'ENTER_WELL':
        if (current !== 'SURFACE') return false;
        this.state.phase = 'WELL_FALL';
        return true;
      case 'FALL_FINISHED':
        if (current !== 'WELL_FALL') return false;
        this.state.phase = 'CAVE_LANDING';
        return true;
      case 'CAVE_REVEAL_FINISHED':
        if (current !== 'CAVE_LANDING') return false;
        this.state.phase = 'CAVE';
        return true;
      case 'OPEN_END_CARD':
        if (current !== 'CAVE') return false;
        this.state.phase = 'END_CARD';
        return true;
      default:
        return false;
    }
  }
}
