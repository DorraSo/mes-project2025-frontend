import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService, User } from '../../services/user.service';
import { TaskService, Task } from '../../services/task.service';

@Component({
  selector: 'app-taches',
  standalone: true,
  templateUrl: './taches.component.html', 
  styleUrls: ['./taches.component.css'],
  imports: [CommonModule, DatePipe, FormsModule],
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
  tasks: Task[] = [];

  // Update these properties
  draggedTask: any | null = null;
  isDragging: boolean = false;
  selectionStart: string | null = null;
  selectionEnd: string | null = null;
  isExtending: boolean = false;
  selectedUserId: number | null = null;

  constructor(
    private userService: UserService, 
    private taskService: TaskService,
    private cdr: ChangeDetectorRef
  ) {}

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
    this.updateDisplayedDates();
  }

  getUsers(): void {
    this.userService.getUsers().subscribe({
      next: (data) => {
        this.users = data.filter(user => 
          user.role === 'Opérateur de production'
        );
        this.filteredUsers = [...this.users]; // Initialize filtered users
        this.getTasks();
      },
      error: (error) => {
        console.error('Error fetching users:', error);
      }
    });
  }

  private predefinedColors = [
    '#ff8080', // Darker red
    '#ffb366', // Darker orange
    '#ffff80', // Darker yellow
    '#99ff99', // Darker green
    '#66ffff', // Darker cyan
    '#80b3ff', // Darker blue
    '#9980ff', // Darker purple
    '#ff99ff'  // Darker pink
  ];

  getTasks(): void {
    this.taskService.getTasks().subscribe({
      next: (data: Task[]) => {
        // Group tasks by userId to assign same color to same user
        const userColors = new Map<number, string>();
        
        this.tasks = data.map(task => {
          if (!userColors.has(task.userId)) {
            // Assign a new color from predefinedColors for this user
            const colorIndex = userColors.size % this.predefinedColors.length;
            userColors.set(task.userId, this.predefinedColors[colorIndex]);
          }
          
          return {
            ...task,
            color: task.color || userColors.get(task.userId)
          };
        });
        
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error fetching tasks:', error);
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
    for (let hour = 9; hour < 17; hour++) {
      this.hours.push(`${hour}h-${hour + 1}h`);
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
  getTask(userId: number | undefined, date: Date, hour: string): Task | null {
    if (!userId || !date || !this.tasks) {
      return null;
    }

    const formattedDate = this.formatDate(date);

    // For day view, check specific hour period
    if (hour?.includes('-')) {
      const task = this.tasks.find(task => {
        if (!task) return false;
        
        const matchesUser = task.userId === userId;
        const matchesDate = task.date === formattedDate;
        const matchesPeriod = this.isWithinPeriod(hour, task.period);
        

        return matchesUser && matchesDate && matchesPeriod;
      });

      if (task) {

        return { ...task, color: task.color || '#065bb6' };
      }
      return null;
    }
    
    // For month/week view, get any task for that day
    const task = this.tasks.find(task => {
      if (!task) return false;
      const matchesUser = task.userId === userId;
      const matchesDate = task.date === formattedDate;
      return matchesUser && matchesDate;
    });

    if (task) {
      // Use the same color assignment logic as in getTasks
      const existingUserTask = this.tasks.find(t => t.userId === userId && t.color);
      if (existingUserTask?.color) {
        return { ...task, color: existingUserTask.color };
      }
      
      // If no existing color, assign a new one from predefinedColors
      const userIndex = this.tasks.filter(t => t.userId === userId).length % this.predefinedColors.length;
      return { ...task, color: this.predefinedColors[userIndex] };
    }
    
    return null;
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

  onDragStart(event: DragEvent, task: Task): void {
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'copyMove';
      event.dataTransfer.setData('text/plain', task.id.toString());
    }
    
    this.draggedTask = { ...task }; // Create a copy of the task
    this.isDragging = true;
    this.isExtending = false;
    this.selectionStart = task.period.split('-')[0];
    this.selectionEnd = task.period.split('-')[1];
    this.selectedUserId = task.userId;
    
    // Add dragging class to the source element
    const element = event.target as HTMLElement;
    element.classList.add('dragging');
  }
  
  onDragOver(event: DragEvent, hour: string, userId: number): void {
    event.preventDefault();
    
    if (!this.isDragging || !this.draggedTask) return;

    // Remove drag-over class from all elements first
    document.querySelectorAll('.drag-over').forEach(el => {
      el.classList.remove('drag-over');
    });

    // Set the drop effect and update selection
    if (event.dataTransfer) {
      if (userId === this.selectedUserId) {
        event.dataTransfer.dropEffect = 'copy';
        this.isExtending = true;
        this.selectionEnd = hour;
      } else {
        event.dataTransfer.dropEffect = 'move';
        this.isExtending = false;
      }
    }

    // Add visual feedback to current drop zone
    const dropZone = event.target as HTMLElement;
    dropZone.classList.add('drag-over');
  }

  onDrop(event: DragEvent, userId: number, date: Date, hour: string): void {
    event.preventDefault();
    
    if (!this.draggedTask || !this.selectionStart) return;

    // Remove drag-over class from all elements
    document.querySelectorAll('.drag-over').forEach(el => {
      el.classList.remove('drag-over');
    });

    const updatedTask: Task = { ...this.draggedTask };

    if (this.isExtending && this.selectionEnd) {
      // Handle task extension
      const startHour = parseInt(this.selectionStart.split('h')[0]);
      const endHour = parseInt(this.selectionEnd.split('h')[0]);
      if (!isNaN(startHour) && !isNaN(endHour)) {
        const actualStart = Math.min(startHour, endHour);
        const actualEnd = Math.max(startHour, endHour);
        updatedTask.period = `${actualStart}h-${actualEnd + 1}h`;
      }

      // Update existing task
      this.taskService.updateTask(updatedTask.id, updatedTask).subscribe({
        next: (response) => {
          const idx = this.tasks.findIndex(t => t.id === response.id);
          if (idx !== -1) {
            this.tasks[idx] = response;
            this.cdr.detectChanges();
          }
        },
        error: (error) => {
          console.error('Error updating task:', error);
          this.getTasks();
        }
      });
    } else {
      // Handle task copy to new user
      const newTask: Task = { ...this.draggedTask };
      newTask.userId = userId;
      newTask.date = this.formatDate(date);
      
      // Parse the hour and set the period
      if (hour.includes('-')) {
        newTask.period = hour;
      } else {
        const hourNum = parseInt(hour);
        if (!isNaN(hourNum)) {
          newTask.period = `${hourNum}h-${hourNum + 1}h`;
        }
      }

      // Create a copy of the task for the new user
      this.taskService.copyTask(newTask).subscribe({
        next: (response) => {
          this.tasks.push(response);
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('Error copying task:', error);
        }
      });
    }

    this.resetDragState();
  }

  onDragEnd(event: DragEvent): void {
    // Remove dragging class from the source element
    const element = event.target as HTMLElement;
    element.classList.remove('dragging');

    // Remove drag-over class from all elements
    document.querySelectorAll('.drag-over').forEach(el => {
      el.classList.remove('drag-over');
    });

    this.selectedUserId = null;
    this.resetDragState();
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
}
