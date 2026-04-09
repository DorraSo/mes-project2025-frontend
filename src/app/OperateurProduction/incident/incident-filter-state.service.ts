import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class IncidentFilterStateService {
  private STORAGE_KEY = 'incidentFilters';

  // Define the filter state structure
  private filterState: any = null;

  constructor() {
    this.loadFromStorage();
  }

  setFilters(filters: any) {
    this.filterState = { ...filters };
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.filterState));
  }

  getFilters(): any {
    if (!this.filterState) {
      this.loadFromStorage();
    }
    return this.filterState ? { ...this.filterState } : null;
  }

  clearFilters() {
    this.filterState = null;
    localStorage.removeItem(this.STORAGE_KEY);
  }

  private loadFromStorage() {
    const stored = localStorage.getItem(this.STORAGE_KEY);
    this.filterState = stored ? JSON.parse(stored) : null;
  }
}
