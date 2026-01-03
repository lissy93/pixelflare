const STORAGE_KEY = 'dashboard-collapse-state';

interface CollapseState {
  [sectionId: string]: boolean;
}

function getStorageData(): CollapseState {
  if (typeof localStorage === 'undefined') return {};

  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : {};
  } catch {
    return {};
  }
}

function saveStorageData(data: CollapseState): void {
  if (typeof localStorage === 'undefined') return;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Fail silently if localStorage is full or unavailable
  }
}

export function getCollapseState(sectionId: string): boolean | null {
  const data = getStorageData();
  return data[sectionId] ?? null;
}

export function setCollapseState(sectionId: string, isCollapsed: boolean): void {
  const data = getStorageData();
  data[sectionId] = isCollapsed;
  saveStorageData(data);
}
