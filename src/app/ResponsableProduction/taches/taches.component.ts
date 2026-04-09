import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService, User } from '../../services/user.service';
import { TaskService, Tache, OrdreDeProduction } from '../../services/task.service';
import { MachineService } from '../../services/machine.service';
import { Machine } from '../../models/machine.model';
import { OrdreProductionService } from '../../services/ordre-production.service';
import { trigger, transition, style, animate } from '@angular/animations';

interface ResizeState {
  task: Tache | null;
  edge: 'start' | 'end' | null;
  initialX: number;
  initialStartHour: number;
  initialEndHour: number;
  resizeGuide: HTMLElement | null;
  cellWidth: number;
  snapPoints: number[];
  selectedCells: number[];
}

@Component({
  selector: 'app-taches',
  standalone: true,
  templateUrl: './taches.component.html', 
  styleUrls: ['./taches.component.css'],
  imports: [CommonModule, DatePipe, FormsModule],
  animations: [
    trigger('fadeInOut', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('200ms ease-out', style({ opacity: 1 }))
      ]),
      transition(':leave', [
        animate('200ms ease-in', style({ opacity: 0 }))
      ])
    ])
  ]
}) 
export class TachesComponent implements OnInit {
  viewType: 'month' | 'week' | 'day' = 'month'; // Default view type
  currentDate: Date = new Date();
  displayedDates: Date[] = []; // For week/day view dates
  displayedDates2: { day: Date | null; tasks: string[] }[][] = []; // Month view (weeks with tasks)
  users: User[] = []; // Array of users fetched from the service
  filteredUsers: User[] = []; // Filtered users based on search
  searchQuery: string = ''; // Search input value
  searchFocused: boolean = false;
  datePickerOpen: boolean = false;
  isSearching: boolean = false;
  isNewDate: boolean = false;
  private searchDebounceTime: number = 300;

  hours: string[] = []; // Hourly slots for day view
  taches: Tache[] = [];
  machines: Machine[] = [];
  pendingOrders: OrdreDeProduction[] = [];
  selectedOrder: OrdreDeProduction | null = null;
  selectedOrderId: number | null = null;
  availableMachines: Machine[] = [];
  selectedMachine: Machine | null = null;
  isDraggingMachine: Machine | null = null;
  dragOverHour: string | null = null;
  dragOverUserId: number | null = null;

  // Update these properties
  draggedTask: Tache | null = null;
  isDragging: boolean = false;
  selectionStart: string | null = null;
  selectionEnd: string | null = null;
  isExtending: boolean = false;
  selectedUserId: number | null = null;
  selectedHour: string | null = null;

  resizingTask: Tache | null = null;
  resizeStartHour: string | null = null;
  resizeEndHour: string | null = null;
  isResizing: boolean = false;

  private resizeState: ResizeState = {
    task: null,
    edge: null,
    initialX: 0,
    initialStartHour: 0,
    initialEndHour: 0,
    resizeGuide: null,
    cellWidth: 0,
    snapPoints: [],
    selectedCells: []
  };

  showDeleteDialog = false;
  taskToDelete: Tache | null = null;

  // Add a map to store task colors
  private taskColors = new Map<number, string>();

  constructor(
    private userService: UserService, 
    private taskService: TaskService,
    private machineService: MachineService,
    private ordreProductionService: OrdreProductionService,
    private cdr: ChangeDetectorRef
  ) {}

  // Add method to generate random pastel color
  private generatePastelColor(): string{
    const hue = Math.floor(Math.random() * 360);
    const saturation = 35 + Math.floor(Math.random() * 15); // 35–50%
    const lightness = 70 + Math.floor(Math.random() * 10);  // 70–80%
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
  }
  

  // Add method to get or generate color for a task
  getTaskColor(taskId: number | undefined): string {
    if (!taskId) {
      return 'hsl(0, 0%, 90%)'; // Default light gray color for undefined task IDs
    }
    if (!this.taskColors.has(taskId)) {
      this.taskColors.set(taskId, this.generatePastelColor());
    }
    return this.taskColors.get(taskId)!;
  }

  searchUsers(event: Event): void {
    const searchValue = (event.target as HTMLInputElement).value.toLowerCase();
    this.searchQuery = searchValue;
    
    // Clear previous timeout if exists
    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
    }

    // Show searching state immediately
    this.isSearching = true;

    this.searchTimeout = setTimeout(() => {
      if (searchValue) {
        this.filteredUsers = this.users.filter(user =>
          user.nom.toLowerCase().includes(searchValue) ||
          user.prenom.toLowerCase().includes(searchValue) ||
          user.email.toLowerCase().includes(searchValue)
        );
      } else {
        this.filteredUsers = this.users;
      }

      // Hide searching state after results are filtered
      this.isSearching = false;

      // Animate results count
      const resultsCount = document.querySelector('.search-results-count');
      if (resultsCount) {
        resultsCount.classList.add('show');
        setTimeout(() => resultsCount.classList.remove('show'), 300);
      }
    }, this.searchDebounceTime);
  }

  clearSearch(): void {
    this.searchQuery = '';
    this.filteredUsers = this.users;
    this.isSearching = false;
    const input = document.querySelector('.search-control input') as HTMLInputElement;
    if (input) {
      input.focus();
    }
  }

  private searchTimeout: any;

  ngOnInit(): void {
    this.getUsers();
    this.getMachines();
    this.getOrders();
    this.updateDisplayedDates();
  }

  getMachines(): void {
    this.machineService.getMachines().subscribe({
      next: (data) => {
        this.machines = data;
      },
      error: (error) => {
        console.error('Error fetching machines:', error);
      }
    });
  }

  getOrders(): void {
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
      console.error('No responsableId found. Cannot load orders.');
      return;
    }
    this.ordreProductionService.getOrdresByResponsable(responsableId).subscribe({
      next: (data) => {
        // Filter orders with EN_ATTENTE status
        this.pendingOrders = data.filter(order => order.statut === 'EN_ATTENTE');
      },
      error: (error) => {
        console.error('Error fetching orders:', error);
      }
    });
  }

  updateAvailableMachines(): void {
    if (!this.selectedOrder?.ligneDeProduction?.id) {
      console.error('Cannot fetch machines: No line ID available');
      this.availableMachines = [];
      return;
    }

    const lineId = this.selectedOrder.ligneDeProduction.id;
    console.log('Fetching machines for line ID:', lineId);

    this.machineService.getMachinesByLigne(lineId).subscribe({
      next: (machines) => {
        console.log('Received machines:', machines);
        this.availableMachines = machines;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error fetching machines for line:', error);
        this.availableMachines = [];
        this.cdr.detectChanges();
      }
    });
  }

  getUsers(): void {
    this.userService.getUsers().subscribe({
      next: (data) => {
        // Filter users with role 'operateur de production'
        this.users = data.filter(user => 
          user.role === 'operateur de production'
        );
        this.filteredUsers = [...this.users];
        this.getTasks();
      },
      error: (error) => {
        console.error('Error fetching users:', error);
      }
    });
  }

  getTasks(): void {
    // Clear existing tasks first
    this.taches = [];
    
    // Fetch tasks for each operator
    this.filteredUsers.forEach(user => {
      if (user.id) {
        console.log(`Fetching tasks for operator ${user.id}`);
        this.taskService.getTasksByOperator(user.id).subscribe({
          next: (data: Tache[]) => {
            console.log(`Received tasks for operator ${user.id}:`, data);
            // Add tasks to the array
            this.taches = [...this.taches, ...data];
            this.cdr.detectChanges();
          },
          error: (error: Error) => {
            console.error(`Error fetching tasks for operator ${user.id}:`, error);
          }
        });
      }
    });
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
    const startOfMonth = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), 1); // First day of the month
    const endOfMonth = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() + 1, 0); // Last day of the month

    const startDay = startOfMonth.getDay(); // Day of the week for the 1st of the month (0 = Sunday)
    const totalDays = endOfMonth.getDate(); // Total number of days in the month

    let week: { day: Date | null; tasks: string[] }[] = [];
    this.displayedDates2 = []; // Reset month view data

    // Add padding for days before the first of the month
    for (let i = 0; i < startDay; i++) {
      week.push({ day: null, tasks: [] }); // Null represents empty slots
    }

    // Add all days of the current month
    for (let day = 1; day <= totalDays; day++) {
      const date = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), day);
      week.push({ day: date, tasks: [] });

      // Push week into displayedDates2 once it has 7 days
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
    startOfWeek.setDate(this.currentDate.getDate() - this.currentDate.getDay()); // Start from Sunday

    this.displayedDates = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      return date;
    });
  }

  generateDayView(): void {
    this.displayedDates = [new Date(this.currentDate)]; // Create a new Date instance for the current date
    this.generateHoursForDay(); // Populate hourly slots
  }

  generateHoursForDay(): void {
    this.hours = [];
    for (let hour = 0; hour < 24; hour++) {
      const startHour = hour.toString().padStart(2, '0');
      const endHour = ((hour + 1) % 24).toString().padStart(2, '0');
      this.hours.push(`${startHour}:00-${endHour}:00`);
    }
    console.log('Generated hours:', this.hours);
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

    // Add smooth animation class
    const dateElement = document.querySelector('.date-input');
    if (dateElement) {
      dateElement.classList.add('date-change');
      setTimeout(() => {
        dateElement.classList.remove('date-change');
        this.isNewDate = false;
      }, 300);
    }
  }

  goToToday(): void {
    if (this.isCurrentDay()) return;
    
    this.currentDate = new Date();
    this.updateDisplayedDates();
    
    // Add highlight animation
    const todayBtn = document.querySelector('.today-btn');
    if (todayBtn) {
      todayBtn.classList.add('highlight');
      setTimeout(() => todayBtn.classList.remove('highlight'), 300);
    }
  }

  getTodayButtonText(): string {
    switch (this.viewType) {
      case 'month':
        return 'Ce mois';
      case 'week':
        return 'Cette semaine';
      case 'day':
        return "Aujourd'hui";
      default:
        return "Aujourd'hui";
    }
  }

  isCurrentDay(): boolean {
    const today = new Date();
    return this.currentDate.toDateString() === today.toDateString();
  }

  getWeekNumber(date: Date): number {
    const startOfYear = new Date(date.getFullYear(), 0, 1); // January 1st of the year
    const pastDaysOfYear = (date.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24); // Days since Jan 1
    return Math.ceil((pastDaysOfYear + startOfYear.getDay() + 1) / 7); // Calculate week number
  }

  getWeekNumbers(): number[] {
    return this.displayedDates2.map(week =>
      week.find(dayObj => dayObj.day)?.day // Find the first non-null day in the week
        ? this.getWeekNumber(week.find(dayObj => dayObj.day)!.day!) // Calculate week number
        : 0 // Default to 0 for empty weeks
    );
  }

  getTaskRows(): number[] {
    const maxTasks = Math.max(
      ...this.displayedDates2.flatMap(week =>
        week.map(dayObj => (dayObj.day ? dayObj.tasks.length : 0))
      )
    );
    return Array.from({ length: maxTasks }, (_, i) => i);
  }

  // Drag and drop process
  getTask(userId: number | undefined, date: Date, hour: string): Tache | null {
    if (!userId || !date) {
      return null;
    }

    const task = this.taches.find(task => {
      const taskStartDate = new Date(task.dateDebutEstime);
      const taskEndDate = new Date(task.dateFinEstime);
      
      // Compare dates without time
      const taskStartDateStr = taskStartDate.toDateString();
      const currentDateStr = date.toDateString();
      
      return task.operateur.id === userId && taskStartDateStr === currentDateStr;
    });

    return task || null;
  }
  
  isWithinPeriod(hour: string, period: string | undefined): boolean {
    if (!period || !hour) return false;
    
    try {
      // Extract start and end hours from period
      const [periodStart, periodEnd] = period.split('-');
      if (!periodStart || !periodEnd) return false;
      
      const start = parseInt(periodStart.replace('h', ''), 10);
      const end = parseInt(periodEnd.replace('h', ''), 10);
      if (isNaN(start) || isNaN(end)) return false;

      // For month/week view, any hour means it's within period
      if (!hour.includes('-')) {
        return true;
      }

      // For day view, check specific hour
      const [hourStart] = hour.split('-');
      if (!hourStart) return false;
      
      const currentHour = parseInt(hourStart.replace('h', ''), 10);
      if (isNaN(currentHour)) return false;

      return currentHour >= start && currentHour < end;
    } catch (error) {
      return false;
    }
  }
  
  formatDate(date: Date) {
    return date.toISOString().split('T')[0]; // YYYY-MM-DD
  }

  onDragStart(event: DragEvent, tache: Tache) {
    if (event.dataTransfer) {
      event.dataTransfer.setData('text/plain', JSON.stringify(tache));
      this.selectedUserId = tache.operateur.id || null;
      this.isDragging = true;
    }
  }

  onDragOver(event: DragEvent, hour: string, userId: number | undefined): void {
    event.preventDefault();
    if (this.isDraggingMachine && userId) {
      const table = document.querySelector('.table');
      if (!table) return;

      const tableRect = table.getBoundingClientRect();
      const cellWidth = tableRect.width / 24;
      
      // Calculate the drop position relative to the table
      const relativeX = event.clientX - tableRect.left;
      const hourIndex = Math.max(0, Math.min(23, Math.floor(relativeX / cellWidth)));
      
      // Update the drag over state with the calculated hour
      this.dragOverHour = `${hourIndex.toString().padStart(2, '0')}:00-${(hourIndex + 1).toString().padStart(2, '0')}:00`;
      this.dragOverUserId = userId;
    }
  }

  onDrop(event: DragEvent, userId: number | undefined, date: Date, hour: string) {
    event.preventDefault();
    if (!this.isDraggingMachine || !this.selectedOrder || !this.availableMachines.length || !userId) return;

    const user = this.users.find(u => u.id === userId);
    const machine = this.isDraggingMachine;

    if (user && machine) {
      const [hours, minutes] = hour.split(':').map(Number);
      const startDate = new Date(date);
      startDate.setHours(hours, minutes, 0, 0);
      
      const endDate = new Date(startDate);
      endDate.setHours(hours + 1, minutes, 0, 0);

      const newTache: Tache = {
        id: 0, // This will be set by the backend
        operateur: user,
        machine: machine,
        ordreDeProduction: this.selectedOrder,
        dateDebutEstime: startDate.toISOString(),
        dateDebut: startDate.toISOString(),
        dateFinEstime: endDate.toISOString(),
        dateFin: endDate.toISOString(),
        statut: 'EN_ATTENTE'
      };

      this.taskService.createTask(newTache).subscribe(
        (createdTask) => {
          this.taches.push(createdTask);
          this.cdr.detectChanges();
        },
        (error) => {
          console.error('Error creating task:', error);
        }
      );
    }

    this.isDraggingMachine = null;
    this.dragOverHour = null;
    this.dragOverUserId = null;
  }

  onDragEnd(event: DragEvent): void {
    this.isDraggingMachine = null;
    this.dragOverHour = null;
    this.dragOverUserId = null;
    this.cdr.detectChanges();
  }

  resetDragState(): void {
    this.isDragging = false;
    this.isExtending = false;
    this.draggedTask = null;
    this.selectionStart = null;
    this.selectionEnd = null;
    this.cdr.detectChanges();
  }

  isHourInSelection(hour: string): boolean {
    if (!this.isDragging || !this.draggedTask || !this.selectionStart || !this.selectionEnd || !this.isExtending) return false;

    const currentHour = parseInt(hour.split('h')[0]);
    const startHour = parseInt(this.selectionStart.split('h')[0]);
    const endHour = parseInt(this.selectionEnd.split('h')[0]);

    const minHour = Math.min(startHour, endHour);
    const maxHour = Math.max(startHour, endHour);

    return currentHour >= minHour && currentHour <= maxHour;
  }

  isCurrentHour(hour: string): boolean {
    const now = new Date();
    const currentHour = now.getHours();
    const hourNumber = parseInt(hour.split(':')[0]);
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
    const firstDayOfYear = new Date(year, 0, 1); // January 1st of the year
    const pastDaysOfYear = (week - 1) * 7;
    const firstDayOfWeek = new Date(firstDayOfYear);
    firstDayOfWeek.setDate(firstDayOfYear.getDate() + pastDaysOfYear);
    return firstDayOfWeek;
  }

  getWeekInputValue(): string {
    const year = this.currentDate.getFullYear();
    const week = this.getWeekNumber(this.currentDate);
    return `${year}-W${week.toString().padStart(2, '0')}`;
  }

  isCurrentDate(date: Date): boolean {
    const today = new Date();
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
  }

  isCurrentWeek(date: Date): boolean {
    const today = new Date();
    const currentWeek = this.getWeekNumber(today);
    const dateWeek = this.getWeekNumber(date);
    return date.getFullYear() === today.getFullYear() && 
           date.getMonth() === today.getMonth() && 
           currentWeek === dateWeek;
  }

  isCurrentDayHeader(date: Date): boolean {
    const today = new Date();
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
  }

  onOrderChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const selectedValue = select.value;
    console.log('Selected value:', selectedValue);
    
    if (selectedValue) {
      // Parse the value correctly - it comes as "2: 19" format
      const orderId = parseInt(selectedValue.split(':')[1].trim());
      console.log('Selected order ID:', orderId);
      
      // Get the order directly from the service
      this.ordreProductionService.getOrdreById(orderId).subscribe({
        next: (order) => {
          console.log('Retrieved order:', order);
          this.selectedOrder = order;
          
          // Check if order and its properties exist
          if (order && order.ligneDeProduction && order.ligneDeProduction.id) {
            console.log('Order has production line:', order.ligneDeProduction);
            this.updateAvailableMachines();
          } else {
            console.error('Selected order has no production line or production line has no ID');
            this.availableMachines = [];
          }
          this.getTasks();
        },
        error: (error) => {
          console.error('Error fetching order:', error);
          this.selectedOrder = null;
          this.availableMachines = [];
        }
      });
    } else {
      this.selectedOrder = null;
      this.availableMachines = [];
      this.taches = [];
    }
  }

  onMachineDragStart(event: DragEvent, machine: Machine): void {
    if (!event.dataTransfer) return;
    event.dataTransfer.setData('machine', JSON.stringify(machine));
    this.isDraggingMachine = machine;
  }

  onMachineDrop(event: DragEvent, hour: string, userId: number): void {
    event.preventDefault();
    if (!event.dataTransfer || !this.isDraggingMachine) return;

    const machineData = event.dataTransfer.getData('machine');
    if (!machineData) return;

    const machine: Machine = JSON.parse(machineData);
    
    // Parse the hour string correctly from format "HH:00-HH:00"
    const [startTime] = hour.split('-');
    const startHour = parseInt(startTime.split(':')[0]);
    
    const user = this.users.find(u => u.id === userId);
    
    if (!user || !this.selectedOrder) {
      console.error('Cannot create task: Missing user or order');
      return;
    }

    // Get the table element to calculate cell width
    const table = document.querySelector('.table');
    if (!table) return;
    
    const tableRect = table.getBoundingClientRect();
    const cellWidth = tableRect.width / 24;

    // Calculate the drop position relative to the table
    const relativeX = event.clientX - tableRect.left;
    const hourIndex = Math.max(0, Math.min(23, Math.floor(relativeX / cellWidth)));

    // Create start and end dates using the calculated hour
    const startDate = new Date(this.currentDate);
    startDate.setHours(hourIndex, 0, 0, 0);
    
    const endDate = new Date(this.currentDate);
    endDate.setHours(hourIndex + 1, 0, 0, 0);

    // Format dates for LocalDateTime (YYYY-MM-DDTHH:mm:ss)
    const formatDateForBackend = (date: Date): string => {
      return date.toISOString().slice(0, 19); // Remove milliseconds and timezone
    };

    const newTask: Tache = {
      id: 0,
      operateur: user,
      machine: machine,
      ordreDeProduction: this.selectedOrder,
      dateDebutEstime: formatDateForBackend(startDate),
      dateDebut: formatDateForBackend(startDate),
      dateFinEstime: formatDateForBackend(endDate),
      dateFin: formatDateForBackend(endDate),
      statut: 'EN_ATTENTE'
    };

    this.taskService.createTask(newTask).subscribe({
      next: (createdTask) => {
        this.taches.unshift(createdTask);
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error creating task:', error);
      }
    });

    this.isDraggingMachine = null;
    this.dragOverHour = null;
    this.dragOverUserId = null;
  }

  isDragOver(hour: string, userId: number): boolean {
    return this.isDraggingMachine !== null && 
           this.dragOverHour === hour && 
           this.dragOverUserId === userId;
  }

  getTaskForHour(userId: number, hour: string): Tache | null {
    if (!userId || !hour) return null;

    // Parse the hour string in format "HH:00-HH:00"
    const [startTime] = hour.split('-');
    const cellHour = parseInt(startTime.split(':')[0]);

    // Find tasks for this operator
    const operatorTasks = this.taches.filter(task => task.operateur.id === userId);

    const task = operatorTasks.find(task => {
      const taskStartDate = new Date(task.dateDebutEstime);
      const taskEndDate = new Date(task.dateFinEstime);
      
      // Compare dates without time
      const taskStartDateStr = taskStartDate.toDateString();
      const currentDateStr = this.currentDate.toDateString();
      
      if (taskStartDateStr !== currentDateStr) return false;
      
      const taskStartHour = taskStartDate.getHours();
      const taskEndHour = taskEndDate.getHours();
      
      // Show task in all cells it spans
      return cellHour >= taskStartHour && cellHour < taskEndHour;
    });

    return task || null;
  }

  onResizeStart(event: MouseEvent, task: Tache, edge: 'start' | 'end'): void {
    event.preventDefault();
    event.stopPropagation();

    const table = document.querySelector('.table');
    if (!table) return;

    const tableRect = table.getBoundingClientRect();
    const cellWidth = tableRect.width / 24;

    // Create resize guide
    const guide = document.createElement('div');
    guide.className = 'resize-guide';
    guide.style.left = `${event.clientX}px`;
    document.body.appendChild(guide);

    // Create overlay
    const overlay = document.createElement('div');
    overlay.className = 'resize-overlay';
    document.body.appendChild(overlay);

    // Calculate snap points
    const snapPoints = Array.from({ length: 25 }, (_, i) => 
      tableRect.left + (i * cellWidth)
    );

    // Store initial state
    const startDate = new Date(task.dateDebutEstime);
    const endDate = new Date(task.dateFinEstime);

    this.resizeState = {
      task: { ...task },
      edge,
      initialX: event.clientX,
      initialStartHour: startDate.getHours(),
      initialEndHour: endDate.getHours(),
      resizeGuide: guide,
      cellWidth,
      snapPoints,
      selectedCells: []
    };

    // Add event listeners
    window.addEventListener('mousemove', this.onResizeMove);
    window.addEventListener('mouseup', this.onResizeEnd);

    // Update UI
    document.body.style.cursor = 'ew-resize';
    document.body.classList.add('no-select');
  }

  private onResizeMove = (event: MouseEvent): void => {
    if (!this.resizeState.task || !this.resizeState.edge) return;

    const table = document.querySelector('.table');
    if (!table) return;

    const tableRect = table.getBoundingClientRect();
    
    // Find nearest snap point
    const nearestSnapPoint = this.resizeState.snapPoints.reduce((prev, curr) => 
      Math.abs(curr - event.clientX) < Math.abs(prev - event.clientX) ? curr : prev
    );

    // Calculate hour index
    const hourIndex = Math.max(0, Math.min(23, 
      Math.floor((nearestSnapPoint - tableRect.left) / this.resizeState.cellWidth)
    ));

    // Update resize guide
    if (this.resizeState.resizeGuide) {
      this.resizeState.resizeGuide.style.left = `${nearestSnapPoint}px`;
    }

    const task = this.resizeState.task;
    let isValidResize = true;
    let selectedCells: number[] = [];

    if (this.resizeState.edge === 'start') {
      // Handle start edge resize
      if (hourIndex < this.resizeState.initialEndHour) {
        const newStartDate = new Date(task.dateDebutEstime);
        newStartDate.setHours(hourIndex, 0, 0, 0);
        task.dateDebutEstime = newStartDate.toISOString();
        
        selectedCells = Array.from(
          { length: this.resizeState.initialEndHour - hourIndex },
          (_, i) => hourIndex + i
        );
      } else {
        isValidResize = false;
      }
    } else {
      // Handle end edge resize
      if (hourIndex > this.resizeState.initialStartHour) {
        const newEndDate = new Date(task.dateFinEstime);
        newEndDate.setHours(hourIndex, 0, 0, 0);
        task.dateFinEstime = newEndDate.toISOString();
        
        selectedCells = Array.from(
          { length: hourIndex - this.resizeState.initialStartHour },
          (_, i) => this.resizeState.initialStartHour + i
        );
      } else {
        isValidResize = false;
      }
    }

    // Update selected cells
    this.resizeState.selectedCells = selectedCells;

    // Update visual feedback
    this.updateResizeVisualFeedback(task, selectedCells, isValidResize);
  }

  private updateResizeVisualFeedback(task: Tache, selectedCells: number[], isValid: boolean): void {
    // Remove previous selection
    document.querySelectorAll('.cell-selected').forEach(cell => {
      cell.classList.remove('cell-selected', 'cell-selected-invalid');
    });

    // Update task cell appearance
    const taskCell = document.querySelector(`.task-cell[data-task-id="${task.id}"]`);
    if (taskCell) {
      taskCell.classList.toggle('invalid-resize', !isValid);
      taskCell.classList.toggle('resizing', true);
    }

    // Add new selection
    selectedCells.forEach(hourIndex => {
      const cells = document.querySelectorAll(`td[data-hour="${hourIndex}"]`);
      cells.forEach(cell => {
        cell.classList.add('cell-selected');
        if (!isValid) {
          cell.classList.add('cell-selected-invalid');
        }
      });
    });

    this.cdr.detectChanges();
  }

  private onResizeEnd = (): void => {
    if (!this.resizeState.task || !this.resizeState.edge) {
      this.resetResizeState();
      return;
    }

    const task = this.resizeState.task;
    const startDate = new Date(task.dateDebutEstime);
    const endDate = new Date(task.dateFinEstime);

    // Validate minimum duration
    if (endDate.getHours() - startDate.getHours() < 1) {
      // Revert to initial state
      startDate.setHours(this.resizeState.initialStartHour, 0, 0, 0);
      endDate.setHours(this.resizeState.initialEndHour, 0, 0, 0);
      task.dateDebutEstime = startDate.toISOString();
      task.dateFinEstime = endDate.toISOString();
    } else if (task.id) {
      // Update task in backend
      this.taskService.updateTask(task.id, task).subscribe({
        next: (response) => {
          const index = this.taches.findIndex(t => t.id === response.id);
          if (index !== -1) {
            this.taches[index] = response;
          }
        },
        error: (error) => {
          console.error('Error updating task:', error);
          // Revert on error
          startDate.setHours(this.resizeState.initialStartHour, 0, 0, 0);
          endDate.setHours(this.resizeState.initialEndHour, 0, 0, 0);
          task.dateDebutEstime = startDate.toISOString();
          task.dateFinEstime = endDate.toISOString();
        }
      });
    }

    this.resetResizeState();
  }

  private resetResizeState(): void {
    // Remove resize guide and overlay
    if (this.resizeState.resizeGuide) {
      this.resizeState.resizeGuide.remove();
    }
    const overlay = document.querySelector('.resize-overlay');
    if (overlay) {
      overlay.remove();
    }

    // Remove selection classes
    document.querySelectorAll('.cell-selected, .cell-selected-invalid').forEach(cell => {
      cell.classList.remove('cell-selected', 'cell-selected-invalid');
    });

    // Reset task cell classes
    document.querySelectorAll('.task-cell.resizing, .task-cell.invalid-resize').forEach(cell => {
      cell.classList.remove('resizing', 'invalid-resize');
    });

    // Reset body styles
    document.body.style.cursor = '';
    document.body.classList.remove('no-select');

    // Reset resize state
    this.resizeState = {
      task: null,
      edge: null,
      initialX: 0,
      initialStartHour: 0,
      initialEndHour: 0,
      resizeGuide: null,
      cellWidth: 0,
      snapPoints: [],
      selectedCells: []
    };

    // Remove event listeners
    window.removeEventListener('mousemove', this.onResizeMove);
    window.removeEventListener('mouseup', this.onResizeEnd);

    this.cdr.detectChanges();
  }

  getHourFromDate(date: Date): string {
    return `${date.getHours().toString().padStart(2, '0')}:00`;
  }

  isTaskStart(task: Tache, hour: string): boolean {
    const [startTime] = hour.split('-');
    const cellHour = parseInt(startTime.split(':')[0]);
    const taskStartHour = new Date(task.dateDebutEstime).getHours();
    return cellHour === taskStartHour;
  }

  isTaskEnd(task: Tache, hour: string): boolean {
    const [startTime] = hour.split('-');
    const cellHour = parseInt(startTime.split(':')[0]);
    const taskEndHour = new Date(task.dateFinEstime).getHours();
    return cellHour === taskEndHour - 1;
  }

  confirmDeleteTask(task: Tache, event: Event): void {
    event.stopPropagation(); // Prevent event bubbling
    this.taskToDelete = task;
    this.showDeleteDialog = true;
  }

  cancelDelete(): void {
    this.showDeleteDialog = false;
    this.taskToDelete = null;
  }

  deleteTask(): void {
    if (!this.taskToDelete?.id) {
      console.error('Cannot delete task: No task ID');
      return;
    }

    this.taskService.deleteTask(this.taskToDelete.id).subscribe({
      next: () => {
        // Remove task from the array
        this.taches = this.taches.filter(t => t.id !== this.taskToDelete?.id);
        this.showDeleteDialog = false;
        this.taskToDelete = null;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error deleting task:', error);
        // You might want to show an error message to the user here
      }
    });
  }
}
