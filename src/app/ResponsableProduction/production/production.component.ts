import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LigneDeProductionService } from '../../services/ligne-de-production.service';
import { LigneDeProduction } from '../../models/ligne-de-production.model';
import { OrdreProductionService } from '../../services/ordre-production.service';

@Component({
  selector: 'app-production',
  standalone: true,
  templateUrl: './production.component.html',
  styleUrls: ['./production.component.css'],
  imports: [CommonModule, DatePipe, FormsModule],
})
export class ProductionComponent implements OnInit {
  orders: any[] = []; // Orders for the current responsable

  viewType: 'month' | 'week' | 'day' = 'month'; // Default view type
  currentDate: Date = new Date();
  displayedDates: Date[] = []; // For week/day view dates
  displayedDates2: { day: Date | null; tasks: string[] }[][] = []; // Month view (weeks with tasks)
  lignes: LigneDeProduction[] = [];
  filteredLignes: LigneDeProduction[] = [];
  searchQuery: string = '';
  searchFocused: boolean = false;
  datePickerOpen: boolean = false;
  isSearching: boolean = false;
  isNewDate: boolean = false;
  private searchDebounceTime: number = 300;
  private searchTimeout: any;

  hours: string[] = []; // Hourly slots for day view
  nonPlanifiees: any[] = [];
  draggedOrdre: any = null;
  plannedOrdres: { [key: string]: any } = {};
  dragOverCell: string | null = null;
  enAttenteOrdres: any[] = [];

  resizeState: {
    ordre: any | null,
    edge: 'start' | 'end' | null,
    initialX: number,
    initialDate: Date | null,
    resizeGuide: HTMLElement | null,
    cellWidth: number,
    snapPoints: number[]
  } = { 
    ordre: null, 
    edge: null, 
    initialX: 0, 
    initialDate: null,
    resizeGuide: null,
    cellWidth: 0,
    snapPoints: []
  };

  dayViewPlannedOrdres: { [key: string]: any } = {};

  resizeDayViewState: {
    ordre: any | null,
    edge: 'start' | 'end' | null,
    ligne: any | null,
    date: Date | null,
    initialHourIdx: number,
    initialX: number
  } = {
    ordre: null,
    edge: null,
    ligne: null,
    date: null,
    initialHourIdx: 0,
    initialX: 0
  };

  // Add state for animation and highlight
  dayTransitionDirection: 'left' | 'right' | null = null;
  highlightOrderId: number | null = null;

  _originalResizeOrder: { dateDebutEstime: string, dateFinEstime: string } | null = null;

  constructor(
    private ligneService: LigneDeProductionService,
    private ordreService: OrdreProductionService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.getLignes();
    this.getNonPlanifiees();
    this.getEnAttenteOrdres();
    this.updateDisplayedDates();
    this.getOrdersByResponsable();
  }

  getLignes(): void {
    this.ligneService.getAllLignesDeProduction().subscribe({
      next: (lignes) => {
        this.lignes = lignes;
        this.filteredLignes = lignes;
      },
      error: (error) => {
        console.error('Error fetching lignes de production:', error);
      }
    });
  }

  getNonPlanifiees(): void {
    // Get responsable id from localStorage
    const userStr = localStorage.getItem('currentUser');
    let responsableId: number | null = null;
    if (userStr) {
      const userObj = JSON.parse(userStr);
      if (userObj && userObj.id) {
        responsableId = userObj.id;
      }
    }
    if (responsableId == null) {
      console.error('No responsableId found. Cannot load incidents.');
      return;
    }
    this.ordreService.getOrdresByResponsable(responsableId).subscribe({
      next: (ordres) => {
        this.nonPlanifiees = ordres.filter(o => o.statut === 'NON_PLANIFIEE');
      },
      error: (error) => {
        console.error('Error fetching ordres de production:', error);
      }
    });
  }

  getEnAttenteOrdres(): void {
    this.ordreService.getOrdres().subscribe({
      next: (ordres) => {
        // Assign a unique, darker color to each order for visual comfort
        const palette = [
          '#3F51B5', // Indigo
          '#64B5F6', // Light Blue
          '#4DB6AC', // Teal
          '#81C784', // Light Green
          '#DCE775', // Lime
          '#FFD54F', // Amber
          '#FFB74D', // Orange
          '#A1887F', // Brown
          '#90A4AE', // Blue Grey
          '#BA68C8', // Light Purple
          '#7986CB', // Soft Blue
          '#4FC3F7', // Sky Blue
          '#AED581', // Green Apple
          '#FFF176', // Yellow
          '#FF8A65', // Salmon
          '#E0E0E0', // Light Grey
          '#CE93D8', // Orchid
          '#F48FB1', // Pink
          '#B0BEC5', // Mist Blue
          '#FFCC80'  // Soft Orange
        ];
        
        this.enAttenteOrdres = ordres.filter(o => o.statut === 'EN_ATTENTE').map(o => {
          // Always assign a color based on order id for consistency
          const idx = Math.abs(o.id) % palette.length;
          o._cardColor = palette[idx];
          return o;
        });
      },
      error: (error) => {
        console.error('Error fetching ordres de production:', error);
      }
    });
  }

  getOrdersByResponsable(): void {
    const responsableStr = localStorage.getItem('responsable');
    let responsableId: number | null = null;
    if (responsableStr) {
      try {
        const responsable = JSON.parse(responsableStr);
        responsableId = responsable.id;
      } catch (e) {
        console.error('Failed to parse responsable from localStorage:', e);
      }
    }
    if (responsableId != null) {
      this.ordreService.getOrdresByResponsable(responsableId).subscribe({
        next: (orders) => {
          this.orders = orders;
        },
        error: (error) => {
          console.error('Error fetching orders by responsable:', error);
        }
      });
    } else {
      this.orders = [];
    }
  }

  getRandomColor(): string {
    // Generate a pastel random color
    const hue = Math.floor(Math.random() * 360);
    return `hsl(${hue}, 70%, 85%)`;
  }

  setViewType(type: 'month' | 'week' | 'day'): void {
    this.viewType = type;
    this.updateDisplayedDates();
  }

  updateDisplayedDates(): void {
    if (this.viewType === 'month') {
      this.generateMonthView();
    } else if (this.viewType === 'week') {
      this.generateWeekView();
    } else {
      this.generateDayView();
    }
  }

  generateMonthView(): void {
    const startOfMonth = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), 1);
    const endOfMonth = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() + 1, 0);

    const startDay = startOfMonth.getDay();
    const totalDays = endOfMonth.getDate();

    let week: { day: Date | null; tasks: string[] }[] = [];
    this.displayedDates2 = [];

    // Add padding for days before the first of the month
    for (let i = 0; i < startDay; i++) {
      week.push({ day: null, tasks: [] });
    }

    // Add all days of the current month
    for (let day = 1; day <= totalDays; day++) {
      const date = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), day);
      week.push({ day: date, tasks: [] });

      if (week.length === 7) {
        this.displayedDates2.push(week);
        week = [];
      }
    }

    // Add padding for days after the last day of the month
    if (week.length > 0) {
      while (week.length < 7) {
        week.push({ day: null, tasks: [] });
      }
      this.displayedDates2.push(week);
    }
  }

  generateWeekView(): void {
    const startOfWeek = new Date(this.currentDate);
    startOfWeek.setDate(this.currentDate.getDate() - this.currentDate.getDay());

    this.displayedDates = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      return date;
    });
  }

  generateDayView(): void {
    this.displayedDates = [this.currentDate];
    this.generateHoursForDay();
    // Clear existing planned orders
    this.dayViewPlannedOrdres = {};
    // For each line, get orders for the current day and place them in the dayViewPlannedOrdres
    this.filteredLignes.forEach(ligne => {
      const orders = this.getOrdersForDayAndLigne(ligne, this.currentDate);
      orders.forEach(ordre => {
        const startDate = new Date(ordre.dateDebutEstime);
        const endDate = new Date(ordre.dateFinEstime);
        const currentDay = new Date(this.currentDate);
        
        // Set start hour based on whether the order starts on the current day or before
        let startHour = 0;
        if (this.isSameDay(startDate, currentDay)) {
          startHour = startDate.getHours();
        }
        
        // Set end hour
        let endHour = 24; // Default to end of day
        if (this.isSameDay(endDate, currentDay)) {
          endHour = endDate.getHours();
          // If the end time is not exactly at the start of the hour, include the last slot
          if (endDate.getMinutes() > 0 || endDate.getSeconds() > 0 || endDate.getMilliseconds() > 0) {
            endHour += 1;
          }
        } else if (
          endDate.getFullYear() === currentDay.getFullYear() &&
          endDate.getMonth() === currentDay.getMonth() &&
          endDate.getDate() === currentDay.getDate() + 1 &&
          endDate.getHours() === 0 && endDate.getMinutes() === 0 && endDate.getSeconds() === 0 && endDate.getMilliseconds() === 0
        ) {
          // If the order ends exactly at 00:00 the next day, include the 23:00-24:00 slot
          endHour = 24;
        }
        
        if (endHour > 24) endHour = 24;
        
        for (let hour = startHour; hour < endHour; hour++) {
          const startTime = `${hour.toString().padStart(2, '0')}:00`;
          const endTime = hour + 1 === 24 ? '24:00' : `${(hour + 1).toString().padStart(2, '0')}:00`;
          const key = this.getCellKey(ligne, this.currentDate, `${startTime}-${endTime}`);
          this.dayViewPlannedOrdres[key] = ordre;
        }
      });
    });
  }
  
  isSameDay(date1: Date, date2: Date): boolean {
    return date1.getFullYear() === date2.getFullYear() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getDate() === date2.getDate();
  }

  generateHoursForDay(): void {
    this.hours = [];
    for (let hour = 0; hour < 24; hour++) {
      const nextHour = hour + 1;
      const startTime = `${hour.toString().padStart(2, '0')}:00`;
      const endTime = nextHour === 24 ? '24:00' : `${nextHour.toString().padStart(2, '0')}:00`;
      this.hours.push(`${startTime}-${endTime}`);
    }
  }

  goToToday(): void {
    this.currentDate = new Date();
    this.updateDisplayedDates();
  }

  goToPrevious(): void {
    if (this.viewType === 'month') {
      this.currentDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() - 1, 1);
    } else if (this.viewType === 'week') {
      const newDate = new Date(this.currentDate);
      newDate.setDate(this.currentDate.getDate() - 7);
      this.currentDate = newDate;
    } else {
      const newDate = new Date(this.currentDate);
      newDate.setDate(this.currentDate.getDate() - 1);
      this.currentDate = newDate;
    }
    this.updateDisplayedDates();
  }

  goToNext(): void {
    if (this.viewType === 'month') {
      this.currentDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() + 1, 1);
    } else if (this.viewType === 'week') {
      const newDate = new Date(this.currentDate);
      newDate.setDate(this.currentDate.getDate() + 7);
      this.currentDate = newDate;
    } else {
      const newDate = new Date(this.currentDate);
      newDate.setDate(this.currentDate.getDate() + 1);
      this.currentDate = newDate;
    }
    this.updateDisplayedDates();
  }

  isCurrentDay(): boolean {
    const today = new Date();
    return this.currentDate.toDateString() === today.toDateString();
  }

  getWeekNumber(date: Date): number {
    const startOfYear = new Date(date.getFullYear(), 0, 1);
    const pastDaysOfYear = (date.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24);
    return Math.ceil((pastDaysOfYear + startOfYear.getDay() + 1) / 7);
  }

  getWeekNumbers(): number[] {
    if (!this.displayedDates2.length) return [];
    return this.displayedDates2.map(week => {
      const firstValidDay = week.find(day => day.day !== null);
      return firstValidDay && firstValidDay.day ? this.getWeekNumber(firstValidDay.day) : 0;
    });
  }

  getTodayButtonText(): string {
    return this.isCurrentDay() ? "Aujourd'hui" : "Aller à aujourd'hui";
  }

  isCurrentDate(date: Date): boolean {
    const today = new Date();
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
  }

  isCurrentHour(hour: string): boolean {
    const now = new Date();
    const currentHour = now.getHours();
    const hourNumber = parseInt(hour.split(':')[0], 10);
    return currentHour === hourNumber;
  }

  onDateChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.value) return;

    if (this.viewType === 'month') {
      const [year, month] = input.value.split('-');
      this.currentDate = new Date(parseInt(year), parseInt(month) - 1, 1);
    } else if (this.viewType === 'week') {
      const [year, week] = input.value.split('-W');
      this.currentDate = this.getDateFromWeek(parseInt(year), parseInt(week));
    } else {
      this.currentDate = new Date(input.value);
    }

    this.updateDisplayedDates();
  }

  getDateFromWeek(year: number, week: number): Date {
    const firstDayOfYear = new Date(year, 0, 1);
    const pastDaysOfYear = (week - 1) * 7;
    const firstDayOfWeek = new Date(firstDayOfYear);
    firstDayOfWeek.setDate(firstDayOfYear.getDate() + pastDaysOfYear);
    return firstDayOfWeek;
  }

  searchUsers(event: Event): void {
    const searchValue = (event.target as HTMLInputElement).value.toLowerCase();
    this.searchQuery = searchValue;
    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
    }
    this.isSearching = true;
    this.searchTimeout = setTimeout(() => {
      if (searchValue) {
        this.filteredLignes = this.lignes.filter(ligne =>
          ligne.nom.toLowerCase().includes(searchValue) ||
          ligne.description.toLowerCase().includes(searchValue)
        );
      } else {
        this.filteredLignes = this.lignes;
      }
      this.isSearching = false;
      const resultsCount = document.querySelector('.search-results-count');
      if (resultsCount) {
        resultsCount.classList.add('show');
        setTimeout(() => resultsCount.classList.remove('show'), 300);
      }
    }, this.searchDebounceTime);
  }

  clearSearch(): void {
    this.searchQuery = '';
    this.filteredLignes = this.lignes;
    this.isSearching = false;
    const input = document.querySelector('.search-control input') as HTMLInputElement;
    if (input) {
      input.focus();
    }
  }

  changeDate(direction: number): void {
    const newDate = new Date(this.currentDate);
    switch (this.viewType) {
      case 'month':
        newDate.setMonth(newDate.getMonth() + direction);
        break;
      case 'week':
        newDate.setDate(newDate.getDate() + (direction * 7));
        break;
      case 'day':
        newDate.setDate(newDate.getDate() + direction);
        break;
    }
    this.currentDate = newDate;
    this.updateDisplayedDates();
    this.isNewDate = true;
    const dateElement = document.querySelector('.date-input');
    if (dateElement) {
      dateElement.classList.add('date-change');
      setTimeout(() => {
        dateElement.classList.remove('date-change');
        this.isNewDate = false;
      }, 300);
    }
  }

  getWeekInputValue(): string {
    const year = this.currentDate.getFullYear();
    const week = this.getWeekNumber(this.currentDate);
    return `${year}-W${week.toString().padStart(2, '0')}`;
  }

  getCellKey(ligne: any, date: Date, hour?: string): string {
    // Use ISO string for date, and include hour if present
    return ligne.id + '_' + date.toISOString().split('T')[0] + (hour ? '_' + hour : '');
  }

  /** Start dragging: set order id in DataTransfer */
  onDragStartOrdre(ordre: any, event?: DragEvent) {
    this.draggedOrdre = ordre;
    if (event && event.dataTransfer) {
      event.dataTransfer.setData('text/plain', ordre.id.toString());
      event.dataTransfer.effectAllowed = 'move';
      // Add a class to the dragged element
      if (event.target) {
        (event.target as HTMLElement).classList.add('dragging');
      }
    }
  }

  /** End dragging: clear drag state */
  onDragEndOrdre() {
    this.draggedOrdre = null;
    this.dragOverCell = null;
    // Remove dragging class from all elements
    document.querySelectorAll('.dragging').forEach(el => {
      el.classList.remove('dragging');
    });
  }

  /** Highlight cell on drag over if it is empty */
  onDragOverCell(ligne: any, date: Date, hour?: string, event?: DragEvent) {
    if (!date) return;
    if (event) event.preventDefault();
    const key = this.getCellKey(ligne, date, hour);
    
    // For month and week views, check if the day has any orders
    if (this.viewType === 'month' || this.viewType === 'week') {
      const ordersForDay = this.getOrdersForDayAndLigne(ligne, date);
      if (ordersForDay.length > 0) {
        // Don't allow drag over if the day already has orders
        return;
      }
    }
    
    // For day view, check specific hour slot
    if (this.viewType === 'day') {
      const existingOrder = this.dayViewPlannedOrdres[key];
      if (existingOrder && (!this.draggedOrdre || existingOrder.id !== this.draggedOrdre.id)) {
        return; // Don't allow drag over if slot is occupied by different order
      }
    }
    
    this.dragOverCell = key;
  }

  /** Remove highlight from cell on drag leave */
  onDragLeaveCell() {
    this.dragOverCell = null;
  }

  /** Drop order into cell using DataTransfer id, update UI immediately */
  onDropOrderDayView(ligne: any, date: Date, hour: string, event?: DragEvent) {
    if (event) event.preventDefault();
    if (!date || !this.draggedOrdre) return;

    // For month and week views
    if (this.viewType === 'month' || this.viewType === 'week') {
      const ordersForDay = this.getOrdersForDayAndLigne(ligne, date);
      if (ordersForDay.length > 0) {
        this.showToast('Cette journée contient déjà des ordres de production.');
        return;
      }

      // Find first available hour in the day
      const hours = Array.from({length: 24}, (_, i) => i);
      let startHour = null;
      for (const h of hours) {
        const startTime = `${h.toString().padStart(2, '0')}:00`;
        const endTime = h + 1 === 24 ? '24:00' : `${(h + 1).toString().padStart(2, '0')}:00`;
        const cellKey = this.getCellKey(ligne, date, `${startTime}-${endTime}`);
        if (!this.dayViewPlannedOrdres[cellKey]) {
          startHour = h;
          break;
        }
      }

      if (startHour === null) {
        this.showToast('Aucune plage horaire disponible ce jour-là.');
        return;
      }

      // Update order properties
      const ordre = this.draggedOrdre;
      ordre.ligneDeProductionId = ligne.id;
      ordre.ligneDeProduction = ligne;
      ordre.statut = 'EN_ATTENTE';
      ordre.dateDebutEstime = new Date(date.getFullYear(), date.getMonth(), date.getDate(), startHour, 0, 0, 0).toISOString();
      
      // Set end time to one hour later
      const endDate = new Date(date);
      endDate.setHours(startHour + 1);
      ordre.dateFinEstime = endDate.toISOString();

      // Assign a random palette color if not already assigned
      const palette = [
        '#3F51B5', // Indigo
        '#64B5F6', // Light Blue
        '#4DB6AC', // Teal
        '#81C784', // Light Green
        '#DCE775', // Lime
        '#FFD54F', // Amber
        '#FFB74D', // Orange
        '#A1887F', // Brown
        '#90A4AE', // Blue Grey
        '#BA68C8', // Light Purple
        '#7986CB', // Soft Blue
        '#4FC3F7', // Sky Blue
        '#AED581', // Green Apple
        '#FFF176', // Yellow
        '#FF8A65', // Salmon
        '#E0E0E0', // Light Grey
        '#CE93D8', // Orchid
        '#F48FB1', // Pink
        '#B0BEC5', // Mist Blue
        '#FFCC80'  // Soft Orange
      ];
      if (!ordre._cardColor) {
        ordre._cardColor = palette[Math.floor(Math.random() * palette.length)];
      }

      // Remove from previous cells
      for (const prevKey of Object.keys(this.dayViewPlannedOrdres)) {
        if (this.dayViewPlannedOrdres[prevKey] && this.dayViewPlannedOrdres[prevKey].id === ordre.id) {
          delete this.dayViewPlannedOrdres[prevKey];
        }
      }

      // Add to only the specific hour cell
      const startTime = `${startHour.toString().padStart(2, '0')}:00`;
      const endTime = startHour + 1 === 24 ? '24:00' : `${(startHour + 1).toString().padStart(2, '0')}:00`;
      const cellKey = this.getCellKey(ligne, date, `${startTime}-${endTime}`);
      this.dayViewPlannedOrdres[cellKey] = ordre;

      // Update in enAttenteOrdres array
      const idx = this.enAttenteOrdres.findIndex(o => o.id === ordre.id);
      if (idx !== -1) {
        this.enAttenteOrdres[idx] = ordre;
      } else {
        this.enAttenteOrdres.push(ordre);
      }

      // Remove from nonPlanifiees if present
      const npIdx = this.nonPlanifiees.findIndex(o => o.id === ordre.id);
      if (npIdx !== -1) {
        this.nonPlanifiees.splice(npIdx, 1);
      }

      // Clear drag state
      this.draggedOrdre = null;
      this.dragOverCell = null;

      // Update UI
      this.cdr.detectChanges();

      // Persist to backend
      this.ordreService.updateOrdre(ordre.id, ordre).subscribe({
        next: (response) => {
          console.log('Order updated successfully:', response);
        },
        error: (error) => {
          console.error('Error updating order:', error);
          // Revert changes on error
          this.updateDisplayedDates();
        }
      });
      return;
    }

    // For day view
    const key = this.getCellKey(ligne, date, hour);
    const ordre = this.draggedOrdre;

    // Check if dropping on the same line and time slot
    const existingOrder = this.dayViewPlannedOrdres[key];
    if (existingOrder && existingOrder.id === ordre.id) {
      return; // No change needed
    }

    // Check if the target slot is occupied
    if (existingOrder && existingOrder.id !== ordre.id) {
      this.showToast('Cette plage horaire est déjà occupée.');
      return;
    }

    // Update order properties
    ordre.ligneDeProductionId = ligne.id;
    ordre.ligneDeProduction = ligne;
    ordre.statut = 'EN_ATTENTE';
    const startHour = parseInt(hour.split(':')[0], 10);
    
    // Set start time
    ordre.dateDebutEstime = new Date(date.getFullYear(), date.getMonth(), date.getDate(), startHour, 0, 0, 0).toISOString();
    
    // Set end time (1 hour later)
    const endDate = new Date(date);
    endDate.setHours(startHour + 1);
    ordre.dateFinEstime = endDate.toISOString();

    // Assign a random palette color if not already assigned
    const palette = [
      '#3F51B5', // Indigo
      '#64B5F6', // Light Blue
      '#4DB6AC', // Teal
      '#81C784', // Light Green
      '#DCE775', // Lime
      '#FFD54F', // Amber
      '#FFB74D', // Orange
      '#A1887F', // Brown
      '#90A4AE', // Blue Grey
      '#BA68C8', // Light Purple
      '#7986CB', // Soft Blue
      '#4FC3F7', // Sky Blue
      '#AED581', // Green Apple
      '#FFF176', // Yellow
      '#FF8A65', // Salmon
      '#E0E0E0', // Light Grey
      '#CE93D8', // Orchid
      '#F48FB1', // Pink
      '#B0BEC5', // Mist Blue
      '#FFCC80'  // Soft Orange
    ];
    if (!ordre._cardColor) {
      ordre._cardColor = palette[Math.floor(Math.random() * palette.length)];
    }

    // Remove from previous cells
    for (const prevKey of Object.keys(this.dayViewPlannedOrdres)) {
      if (this.dayViewPlannedOrdres[prevKey] && this.dayViewPlannedOrdres[prevKey].id === ordre.id) {
        delete this.dayViewPlannedOrdres[prevKey];
      }
    }

    // Add to new cell
    this.dayViewPlannedOrdres[key] = ordre;

    // Update in enAttenteOrdres array
    const idx = this.enAttenteOrdres.findIndex(o => o.id === ordre.id);
    if (idx !== -1) {
      this.enAttenteOrdres[idx] = ordre;
    } else {
      this.enAttenteOrdres.push(ordre);
    }

    // Remove from nonPlanifiees if present
    const npIdx = this.nonPlanifiees.findIndex(o => o.id === ordre.id);
    if (npIdx !== -1) {
      this.nonPlanifiees.splice(npIdx, 1);
    }

    // Clear drag state
    this.draggedOrdre = null;
    this.dragOverCell = null;

    // Update UI
    this.cdr.detectChanges();

    // Persist to backend
    this.ordreService.updateOrdre(ordre.id, ordre).subscribe({
      next: (response) => {
        console.log('Order updated successfully:', response);
      },
      error: (error) => {
        console.error('Error updating order:', error);
        // Revert changes on error
        this.updateDisplayedDates();
      }
    });
  }

  showToast(message: string) {
    // Simple toast/snackbar implementation
    const toast = document.createElement('div');
    toast.textContent = message;
    toast.style.position = 'fixed';
    toast.style.bottom = '32px';
    toast.style.left = '50%';
    toast.style.transform = 'translateX(-50%)';
    toast.style.background = '#232946';
    toast.style.color = '#fff';
    toast.style.padding = '16px 32px';
    toast.style.borderRadius = '8px';
    toast.style.fontSize = '1.1rem';
    toast.style.boxShadow = '0 4px 24px rgba(0,0,0,0.18)';
    toast.style.zIndex = '9999';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2500);
  }

  onDropOrdreBackToList() {
    this.draggedOrdre = null;
    this.dragOverCell = null;
  }

  isOrderInCell(ordre: any, ligne: any, cellDate: Date, hour: string): boolean {
    if (!ordre.ligneDeProduction || ordre.ligneDeProduction.id !== ligne.id) return false;
    if (!ordre.dateDebutEstime || !ordre.dateFinEstime) return false;
    
    const debut = new Date(ordre.dateDebutEstime);
    const fin = new Date(ordre.dateFinEstime);
    const [startTime] = hour.split('-');
    const [startHour] = startTime.split(':');
    
    const cellStart = new Date(cellDate);
    cellStart.setHours(Number(startHour), 0, 0, 0);
    const cellEnd = new Date(cellStart);
    cellEnd.setHours(cellStart.getHours() + 1);
    
    return (cellStart < fin && cellEnd > debut);
  }

  getHourIndex(hour: string): number {
    return parseInt(hour.split(':')[0], 10);
  }

  getOrderColspan(ordre: any): number {
    if (!ordre.dateDebutEstime || !ordre.dateFinEstime) return 1;
    const debut = new Date(ordre.dateDebutEstime);
    const fin = new Date(ordre.dateFinEstime);

    // Clamp to current day
    const day = this.currentDate;
    const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 0, 0, 0);
    const dayEnd = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 23, 59, 59, 999);

    // If the order starts before today, start at 0
    const startHour = debut < dayStart ? 0 : debut.getHours();
    // If the order ends after today, end at 24
    let endHour = fin > dayEnd ? 24 : fin.getHours();
    // If end is exactly at 00:00 next day, treat as 24
    if (fin.getHours() === 0 && fin.getMinutes() === 0 && fin.getSeconds() === 0 && fin.getMilliseconds() === 0 && fin > debut) {
      endHour = 24;
    }
    return Math.max(1, endHour - startHour);
  }

  shouldRenderOrderCard(ordre: any, ligne: any, cellDate: Date, hour: string): boolean {
    if (!ordre.ligneDeProduction || ordre.ligneDeProduction.id !== ligne.id) return false;
    if (!ordre.dateDebutEstime || !ordre.dateFinEstime) return false;
    
    const debut = new Date(ordre.dateDebutEstime);
    const fin = new Date(ordre.dateFinEstime);
    const day = cellDate;
    const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 0, 0, 0);
    
    // If the order started before today, render at 0h
    const [startTime] = hour.split('-');
    const [startHour] = startTime.split(':');
    if (debut < dayStart && Number(startHour) === 0) return true;
    
    // Otherwise, render at the actual start hour
    const cellStart = new Date(cellDate);
    cellStart.setHours(Number(startHour), 0, 0, 0);
    return cellStart.getTime() === new Date(debut.getFullYear(), debut.getMonth(), debut.getDate(), debut.getHours()).getTime();
  }

  getDayCellsForLigne(ligne: any): any[] {
    const cells = [];
    const date = this.currentDate;
    let hourIdx = 0;
    while (hourIdx < this.hours.length) {
      const hour = this.hours[hourIdx];
      const ordre = this.enAttenteOrdres.find(ordre =>
        this.shouldRenderOrderCard(ordre, ligne, date, hour)
      );
      if (ordre) {
        const colspan = this.getOrderColspan(ordre);
        cells.push({
          type: 'order',
          ordre,
          colspan,
          hourIdx
        });
        hourIdx += colspan;
      } else {
        cells.push({
          type: 'normal',
          hour: this.hours[hourIdx],
          hourIdx
        });
        hourIdx += 1;
      }
    }
    return cells;
  }

  onResizeStart(event: MouseEvent, ordre: any, edge: 'start' | 'end') {
    // Get the cell width for snapping
    const cell = document.querySelector('td[data-hour]');
    const cellWidth = cell ? cell.getBoundingClientRect().width : 50;
    
    // Create and position the resize guide
    const guide = document.createElement('div');
    guide.className = 'resize-guide';
    guide.style.left = `${event.clientX}px`;
    document.body.appendChild(guide);

    // Create overlay to block other actions
    const overlay = document.createElement('div');
    overlay.className = 'resize-overlay';
    document.body.appendChild(overlay);
    document.body.style.cursor = 'ew-resize';
    document.body.classList.add('no-select');

    // Create tooltip for time
    const tooltip = document.createElement('div');
    tooltip.className = 'resize-tooltip';
    document.body.appendChild(tooltip);

    // Calculate snap points based on hour cells
    const table = document.querySelector('.table');
    const snapPoints: number[] = [];
    if (table) {
      const cells = table.querySelectorAll('td[data-hour]');
      cells.forEach(cell => {
        const rect = cell.getBoundingClientRect();
        snapPoints.push(rect.left);
        snapPoints.push(rect.right);
      });
    }

    // Add resizing class to the order card
    const orderElement = (event.target as HTMLElement).closest('.order-card');
    if (orderElement) {
      orderElement.classList.add('resizing');
    }

    this.resizeState = {
      ordre,
      edge,
      initialX: event.clientX,
      initialDate: edge === 'start' ? new Date(ordre.dateDebutEstime) : new Date(ordre.dateFinEstime),
      resizeGuide: guide,
      cellWidth,
      snapPoints
    };

    // Add active class to the handle
    const handle = event.target as HTMLElement;
    handle.classList.add('active');

    window.addEventListener('mousemove', this.onResizing);
    window.addEventListener('mouseup', this.onResizeEnd);
  }

  onResizing = (event: MouseEvent) => {
    if (!this.resizeState.ordre || !this.resizeState.edge || !this.resizeState.initialDate || !this.resizeState.resizeGuide) return;

    // Find nearest snap point
    let nearestSnap = event.clientX;
    const snapThreshold = 15; // pixels
    this.resizeState.snapPoints.forEach(point => {
      if (Math.abs(event.clientX - point) < snapThreshold) {
        nearestSnap = point;
      }
    });

    // Update resize guide position with animation
    this.resizeState.resizeGuide.style.transition = 'left 0.08s cubic-bezier(.4,2,.6,1)';
    this.resizeState.resizeGuide.style.left = `${nearestSnap}px`;

    // Calculate time delta based on snapped position
    const deltaX = nearestSnap - this.resizeState.initialX;
    const hourDelta = Math.round(deltaX / this.resizeState.cellWidth);
    let newDate = new Date(this.resizeState.initialDate);

    // Minimum duration of 1 hour
    const minDuration = 60 * 60 * 1000; // 1 hour in milliseconds

    let showTime: string = '';
    if (this.resizeState.edge === 'start') {
      newDate.setHours(newDate.getHours() + hourDelta);
      const endDate = new Date(this.resizeState.ordre.dateFinEstime);
      // Ensure minimum duration and prevent start from going after end
      if (newDate < endDate && (endDate.getTime() - newDate.getTime()) >= minDuration) {
        this.resizeState.ordre.dateDebutEstime = newDate.toISOString();
        showTime = newDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
    } else {
      newDate.setHours(newDate.getHours() + hourDelta);
      const startDate = new Date(this.resizeState.ordre.dateDebutEstime);
      // Ensure minimum duration and prevent end from going before start
      if (newDate > startDate && (newDate.getTime() - startDate.getTime()) >= minDuration) {
        this.resizeState.ordre.dateFinEstime = newDate.toISOString();
        showTime = newDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
    }

    // Animate card width
    const orderElement = document.querySelector('.order-card.resizing') as HTMLElement;
    if (orderElement) {
      orderElement.style.transition = 'width 0.1s cubic-bezier(.4,2,.6,1)';
    }

    // Move tooltip
    const tooltip = document.querySelector('.resize-tooltip') as HTMLElement;
    if (tooltip && showTime) {
      tooltip.textContent = showTime;
      tooltip.style.left = `${event.clientX + 12}px`;
      tooltip.style.top = `${event.clientY - 32}px`;
      tooltip.style.display = 'block';
    }

    this.cdr.detectChanges();
  };

  onResizeEnd = () => {
    if (this.resizeState.ordre) {
      // Remove resize guide
      if (this.resizeState.resizeGuide) {
        this.resizeState.resizeGuide.remove();
      }
      // Remove overlay, tooltip, and reset cursor
      const overlay = document.querySelector('.resize-overlay');
      if (overlay) overlay.remove();
      const tooltip = document.querySelector('.resize-tooltip');
      if (tooltip) tooltip.remove();
      document.body.style.cursor = '';
      document.body.classList.remove('no-select');

      // Remove resizing class from order card
      const orderCards = document.querySelectorAll('.order-card.resizing');
      orderCards.forEach(card => card.classList.remove('resizing'));

      // Remove active class from resize handles
      const activeHandles = document.querySelectorAll('.resize-handle.active');
      activeHandles.forEach(handle => handle.classList.remove('active'));

      // Prepare updated ordre with correct LocalDateTime format
      const updatedOrdre = {
        ...this.resizeState.ordre,
        dateDebutEstime: this.resizeState.ordre.dateDebutEstime,
        dateFinEstime: this.resizeState.ordre.dateFinEstime
      };

      // Persist changes to backend with optimistic update
      const originalOrdre = { ...updatedOrdre };
      const idx = this.enAttenteOrdres.findIndex(o => o.id === updatedOrdre.id);
      if (idx !== -1) {
        this.enAttenteOrdres[idx] = updatedOrdre;
        this.cdr.detectChanges();
      }

      this.ordreService.updateOrdre(updatedOrdre.id, updatedOrdre).subscribe({
        next: (response) => {
          // Update was successful, no need to do anything as we already updated optimistically
        },
        error: (error) => {
          console.error('Error updating ordre:', error);
          // Revert to original state on error
          if (idx !== -1) {
            this.enAttenteOrdres[idx] = originalOrdre;
            this.cdr.detectChanges();
          }
        }
      });
    }

    // Reset resize state
    this.resizeState = { 
      ordre: null, 
      edge: null, 
      initialX: 0, 
      initialDate: null,
      resizeGuide: null,
      cellWidth: 0,
      snapPoints: []
    };

    window.removeEventListener('mousemove', this.onResizing);
    window.removeEventListener('mouseup', this.onResizeEnd);
  };

  // Helper for template: checks if an order starts at 0h
  isOrderStartOfDay(ordre: any): boolean {
    return ordre && ordre.dateDebutEstime && new Date(ordre.dateDebutEstime).getHours() === 0;
  }

  // Helper for template: checks if an order ends in the current cell
  isOrderEndInCell(ordre: any, ligne: any, cellDate: Date, hour: string): boolean {
    if (!ordre.ligneDeProduction || ordre.ligneDeProduction.id !== ligne.id) return false;
    if (!ordre.dateDebutEstime || !ordre.dateFinEstime) return false;

    const fin = new Date(ordre.dateFinEstime);
    const [startTime] = hour.split('-');
    const [startHour] = startTime.split(':');
    const cellStart = new Date(cellDate);
    cellStart.setHours(Number(startHour), 0, 0, 0);
    const cellEnd = new Date(cellStart);
    cellEnd.setHours(cellStart.getHours() + 1);

    // Check if the order ends exactly at the end of this cell
    return fin.getTime() === cellEnd.getTime();
  }

  // Returns the oldest planned order for a given line and day, or null if none
  getOldestOrderForDay(ligne: any, day: Date): any | null {
    const orders: any[] = [];
    for (let h = 0; h < 24; h++) {
      const key = this.getCellKey(ligne, day, h.toString().padStart(2, '0') + 'h-' + (h+1).toString().padStart(2, '0') + 'h');
      if (this.plannedOrdres[key] && !orders.includes(this.plannedOrdres[key])) {
        orders.push(this.plannedOrdres[key]);
      }
    }
    if (orders.length === 0) return null;
    return orders.reduce((oldest, curr) =>
      new Date(curr.dateDebutEstime) < new Date(oldest.dateDebutEstime) ? curr : oldest
    );
  }

  getOrderStartHour(ordre: any): number {
    return ordre && ordre.dateDebutEstime ? new Date(ordre.dateDebutEstime).getHours() : 0;
  }

  isDateInRange(targetDate: Date, startDate: string, endDate: string): boolean {
    const target = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
    const start = new Date(startDate);
    const end = new Date(endDate);
    const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    let endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());
    // If ends at 00:00, do not include the end day itself
    if (
      end.getHours() === 0 &&
      end.getMinutes() === 0 &&
      end.getSeconds() === 0 &&
      end.getMilliseconds() === 0 &&
      end > start
    ) {
      endDay.setDate(endDay.getDate() - 1);
    }
    return target >= startDay && target <= endDay;
  }

  getOrdersForDayAndLigne(ligne: any, day: Date): any[] {
    // Collect all orders for this line and this day that either:
    // 1. Start on this day
    // 2. End on this day
    // 3. Span over this day
    return this.enAttenteOrdres.filter(ordre => {
      if (!ordre.ligneDeProduction || ordre.ligneDeProduction.id !== ligne.id) return false;
      if (!ordre.dateDebutEstime || !ordre.dateFinEstime) return false;
      
      return this.isDateInRange(day, ordre.dateDebutEstime, ordre.dateFinEstime);
    }).sort((a, b) => {
      // Sort by start time
      const timeA = new Date(a.dateDebutEstime).getTime();
      const timeB = new Date(b.dateDebutEstime).getTime();
      return timeA - timeB;
    });
  }

  onResizeStartDayView(event: MouseEvent, ordre: any, edge: 'start' | 'end', ligne: any, date: Date, hourIdx: number) {
    event.preventDefault();
    this.resizeDayViewState = {
      ordre,
      edge,
      ligne,
      date,
      initialHourIdx: hourIdx,
      initialX: event.clientX
    };
    // Store original start/end for revert
    this._originalResizeOrder = {
      dateDebutEstime: ordre.dateDebutEstime,
      dateFinEstime: ordre.dateFinEstime
    };
    window.addEventListener('mousemove', this.onResizingDayView);
    window.addEventListener('mouseup', this.onResizeEndDayView);
  }

  // Helper to animate day transition
  animateDayTransition(direction: 'left' | 'right', newDate: Date, highlightOrderId: number | null = null, updateOrderCallback?: () => void) {
    this.dayTransitionDirection = direction;
    setTimeout(() => {
      this.currentDate = newDate;
      this.updateDisplayedDates();
      this.dayTransitionDirection = null;
      if (highlightOrderId !== null) {
        this.highlightOrderId = highlightOrderId;
        setTimeout(() => {
          this.highlightOrderId = null;
        }, 1200);
      }
      if (updateOrderCallback) updateOrderCallback();
    }, 350); // match CSS animation duration
  }

  // Update onResizingDayView to extend order when crossing day boundary
  onResizingDayView = (event: MouseEvent) => {
    if (!this.resizeDayViewState.ordre || !this.resizeDayViewState.edge) return;
    const delta = Math.round((event.clientX - this.resizeDayViewState.initialX) / 50); // 50px per hour cell
    let newHourIdx = this.resizeDayViewState.initialHourIdx + delta;
    // Clamp to current day
    newHourIdx = Math.max(0, Math.min(24, newHourIdx));
    const ordre = this.resizeDayViewState.ordre;
    const date = this.resizeDayViewState.date!;
    const ligne = this.resizeDayViewState.ligne;
    let startHour = new Date(ordre.dateDebutEstime).getHours();
    let endHour = new Date(ordre.dateFinEstime).getHours();
    let proposedStart = startHour;
    let proposedEnd = endHour;
    
    if (this.resizeDayViewState.edge === 'start') {
      if (newHourIdx < endHour) {
        proposedStart = newHourIdx;
      } else {
        return;
      }
    } else {
      if (newHourIdx > startHour) {
        proposedEnd = newHourIdx;
      } else {
        return;
      }
    }
    
    // Prevent less than 1 hour
    if (proposedEnd - proposedStart < 1) return;
    
    // Check for collisions in the same line only
    for (let hour = proposedStart; hour < proposedEnd; hour++) {
      const startTime = `${hour.toString().padStart(2, '0')}:00`;
      const endTime = hour + 1 === 24 ? '24:00' : `${(hour + 1).toString().padStart(2, '0')}:00`;
      const key = this.getCellKey(ligne, date, `${startTime}-${endTime}`);
      const existing = this.dayViewPlannedOrdres[key];
      if (existing && existing.id !== ordre.id) {
        return; // Do not update if overlap
      }
    }
    
    // If valid, update the order preview in UI
    if (this.resizeDayViewState.edge === 'start') {
      ordre.dateDebutEstime = new Date(date.getFullYear(), date.getMonth(), date.getDate(), proposedStart, 0, 0, 0).toISOString();
    } else {
      ordre.dateFinEstime = new Date(date.getFullYear(), date.getMonth(), date.getDate(), proposedEnd, 0, 0, 0).toISOString();
    }
    this.updateDayViewOrderCells(ordre, ligne, date);
    this.cdr.detectChanges();
  };

  onResizeEndDayView = () => {
    if (this.resizeDayViewState.ordre && this.resizeDayViewState.ligne && this.resizeDayViewState.date) {
      const ordre = this.resizeDayViewState.ordre;
      // Validate final state
      const startHour = new Date(ordre.dateDebutEstime).getHours();
      const endHour = new Date(ordre.dateFinEstime).getHours();
      if (endHour - startHour < 1) {
        // Revert to original if available
        if (this._originalResizeOrder) {
          ordre.dateDebutEstime = this._originalResizeOrder.dateDebutEstime;
          ordre.dateFinEstime = this._originalResizeOrder.dateFinEstime;
        }
        this.updateDayViewOrderCells(ordre, this.resizeDayViewState.ligne, this.resizeDayViewState.date!);
        this.cdr.detectChanges();
      } else {
        // Check for overlap again before commit
        let overlap = false;
        for (let hour = startHour; hour < endHour; hour++) {
          const key = this.getCellKey(this.resizeDayViewState.ligne, this.resizeDayViewState.date!, `${hour.toString().padStart(2, '0')}h-${(hour+1 === 24 ? '24' : (hour+1).toString().padStart(2, '0'))}h`);
          const existing = this.dayViewPlannedOrdres[key];
          if (existing && existing.id !== ordre.id) {
            overlap = true;
            break;
          }
        }
        if (overlap) {
          if (this._originalResizeOrder) {
            ordre.dateDebutEstime = this._originalResizeOrder.dateDebutEstime;
            ordre.dateFinEstime = this._originalResizeOrder.dateFinEstime;
          }
          this.updateDayViewOrderCells(ordre, this.resizeDayViewState.ligne, this.resizeDayViewState.date!);
          this.cdr.detectChanges();
        } else {
          // Commit to backend
          this.ordreService.updateOrdre(ordre.id, ordre).subscribe();
        }
      }
    }
    this.resizeDayViewState = {
      ordre: null,
      edge: null,
      ligne: null,
      date: null,
      initialHourIdx: 0,
      initialX: 0
    };
    this._originalResizeOrder = null;
    window.removeEventListener('mousemove', this.onResizingDayView);
    window.removeEventListener('mouseup', this.onResizeEndDayView);
  };

  updateDayViewOrderCells(ordre: any, ligne: any, date: Date) {
    // Remove ordre from all cells for this line/date
    for (let hour = 0; hour < 24; hour++) {
      const startTime = `${hour.toString().padStart(2, '0')}:00`;
      const endTime = hour + 1 === 24 ? '24:00' : `${(hour + 1).toString().padStart(2, '0')}:00`;
      const key = this.getCellKey(ligne, date, `${startTime}-${endTime}`);
      if (this.dayViewPlannedOrdres[key] && this.dayViewPlannedOrdres[key].id === ordre.id) {
        delete this.dayViewPlannedOrdres[key];
      }
    }
    
    // Add ordre to new range
    const startHour = new Date(ordre.dateDebutEstime).getHours();
    let endHour = new Date(ordre.dateFinEstime).getHours();
    const fin = new Date(ordre.dateFinEstime);
    
    // If the end is exactly at 00:00 of the next day, treat as 24
    if (fin.getHours() === 0 && fin.getMinutes() === 0 && fin.getSeconds() === 0 && fin.getMilliseconds() === 0 && fin > new Date(ordre.dateDebutEstime)) {
      endHour = 24;
    }
    
    for (let hour = startHour; hour < endHour; hour++) {
      const startTime = `${hour.toString().padStart(2, '0')}:00`;
      const endTime = hour + 1 === 24 ? '24:00' : `${(hour + 1).toString().padStart(2, '0')}:00`;
      const key = this.getCellKey(ligne, date, `${startTime}-${endTime}`);
      this.dayViewPlannedOrdres[key] = ordre;
    }
  }

  /**
   * Returns the EN_ATTENTE order for a given line, date, and hour slot in day view.
   * @param ligne The production line
   * @param date The date (should be the current day in day view)
   * @param hour The hour slot string, e.g., '08h-09h'
   * @returns The order if present, otherwise null
   */
  getEnAttenteOrderForDayCell(ligne: any, date: Date, hour: string): any | null {
    return this.enAttenteOrdres.find(ordre =>
      ordre.ligneDeProduction &&
      ordre.ligneDeProduction.id === ligne.id &&
      ordre.dateDebutEstime &&
      ordre.dateFinEstime &&
      this.isOrderInCell(ordre, ligne, date, hour)
    ) || null;
  }

  /**
   * Returns the colspan (number of days) for an order in the week view.
   * @param ordre The order object
   * @param weekDates The array of Date objects for the current week
   */
  getOrderColspanForWeek(ordre: any, weekDates: Date[]): number {
    const start = new Date(ordre.dateDebutEstime);
    const end = new Date(ordre.dateFinEstime);
    // Clamp to the current week
    const weekStart = weekDates[0];
    const weekEnd = weekDates[weekDates.length - 1];
    const orderStart = start < weekStart ? weekStart : start;
    const orderEnd = end > weekEnd ? weekEnd : end;
    // Calculate days spanned (inclusive)
    const days = Math.floor((orderEnd.getTime() - orderStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    return Math.max(1, days);
  }

  removeOrderFromPlanning(ordre: any, event: Event) {
    event.stopPropagation(); // Prevent event bubbling
    
    // Update order status to NON_PLANIFIEE
    ordre.statut = 'NON_PLANIFIEE';
    ordre.ligneDeProductionId = null;
    ordre.ligneDeProduction = null;
    ordre.dateDebutEstime = null;
    ordre.dateFinEstime = null;

    // Remove from dayViewPlannedOrdres
    for (const key of Object.keys(this.dayViewPlannedOrdres)) {
      if (this.dayViewPlannedOrdres[key] && this.dayViewPlannedOrdres[key].id === ordre.id) {
        delete this.dayViewPlannedOrdres[key];
      }
    }

    // Remove from enAttenteOrdres
    const idx = this.enAttenteOrdres.findIndex(o => o.id === ordre.id);
    if (idx !== -1) {
      this.enAttenteOrdres.splice(idx, 1);
    }

    // Add to nonPlanifiees
    this.nonPlanifiees.push(ordre);

    // Update UI
    this.cdr.detectChanges();

    // Persist to backend
    this.ordreService.updateOrdre(ordre.id, ordre).subscribe({
      next: (response) => {
        console.log('Order removed from planning:', response);
        this.showToast('Ordre retiré du planning');
      },
      error: (error) => {
        console.error('Error removing order from planning:', error);
        // Revert changes on error
        this.updateDisplayedDates();
        this.showToast('Erreur lors du retrait de l\'ordre');
      }
    });
  }
}