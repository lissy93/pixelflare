import { browser } from '$app/environment';

class SidebarStore {
  collapsed = $state(false);

  constructor() {
    if (browser) {
      const saved = localStorage.getItem('PF_SIDEBAR_COLLAPSED');
      this.collapsed = saved === 'true';
    }
  }

  toggle() {
    this.collapsed = !this.collapsed;
    if (browser) {
      localStorage.setItem('PF_SIDEBAR_COLLAPSED', String(this.collapsed));
    }
  }

  setCollapsed(value: boolean) {
    this.collapsed = value;
    if (browser) {
      localStorage.setItem('PF_SIDEBAR_COLLAPSED', String(value));
    }
  }
}

export const sidebarStore = new SidebarStore();
