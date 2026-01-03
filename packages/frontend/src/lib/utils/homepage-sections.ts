const STORAGE_KEY = 'pixflare:homepage-sections';

export type SectionState = 'visible' | 'collapsed' | 'hidden';

interface SectionStates {
  [sectionId: string]: SectionState;
}

function getStates(): SectionStates {
  if (typeof localStorage === 'undefined') return {};

  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : {};
  } catch {
    return {};
  }
}

function saveStates(states: SectionStates): void {
  if (typeof localStorage === 'undefined') return;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(states));
  } catch {
    // Fail silently
  }
}

export function getSectionState(sectionId: string): SectionState {
  return getStates()[sectionId] ?? 'visible';
}

export function setSectionState(sectionId: string, state: SectionState): void {
  const states = getStates();
  states[sectionId] = state;
  saveStates(states);
}

export function isSectionVisible(sectionId: string): boolean {
  return getSectionState(sectionId) !== 'hidden';
}

export function isSectionCollapsed(sectionId: string): boolean {
  return getSectionState(sectionId) === 'collapsed';
}

// Collapse state helpers (for CollapsibleSection component)
export function getCollapseState(sectionId: string): boolean | null {
  const state = getSectionState(sectionId);
  if (state === 'collapsed') return true;
  if (state === 'visible') return false;
  return null; // hidden sections don't have collapse state
}

export function setCollapseState(sectionId: string, isCollapsed: boolean): void {
  const currentState = getSectionState(sectionId);
  // If section is hidden, don't change it
  if (currentState === 'hidden') return;

  // Otherwise, toggle between visible and collapsed
  setSectionState(sectionId, isCollapsed ? 'collapsed' : 'visible');
}
