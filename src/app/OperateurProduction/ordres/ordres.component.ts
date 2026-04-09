import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule, DatePipe } from '@angular/common';
import { TaskService, Tache } from '../../services/task.service';
import { HttpClientModule } from '@angular/common/http';

@Component({
  selector: 'app-ordres',
  standalone: true,
  templateUrl: './ordres.component.html',
  styleUrls: ['./ordres.component.css'],
  imports: [CommonModule, DatePipe, HttpClientModule]
})
export class OrdresComponent implements OnInit {
  // Map to store color for each order
  private orderColors = new Map<number, string>();

  viewType: 'month' | 'week' | 'day' = 'month';
  currentDate: Date = new Date();
  displayedDates: Date[] = [];
  displayedDates2: { day: Date | null }[][] = [];
  hours: string[] = [];
  tasks: Tache[] = [];
  datePickerOpen: boolean = false;
  dragOverCell: string | null = null;

  constructor(
    private taskService: TaskService,
    private router: Router
  ) {}

  // Generate a random pastel color (same logic as Task component)
  private generatePastelColor(): string {
    const hue = Math.floor(Math.random() * 360);
    const saturation = 35 + Math.floor(Math.random() * 15); // 35–50%
    const lightness = 70 + Math.floor(Math.random() * 10);  // 70–80%
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
  }

  // Get or generate color for an order
  getOrderColor(orderId: number | undefined): string {
    if (!orderId) {
      return 'hsl(0, 0%, 90%)'; // Default light gray color
    }
    if (!this.orderColors.has(orderId)) {
      this.orderColors.set(orderId, this.generatePastelColor());
    }
    return this.orderColors.get(orderId)!;
  }

  ngOnInit() {
    this.setViewType('month');
    this.fetchTasks();
  }

  setViewType(type: 'month' | 'week' | 'day') {
    this.viewType = type;
    if (type === 'month') {
      this.generateMonthView();
    } else if (type === 'week') {
      this.generateWeekView();
    } else {
      this.generateDayView();
    }
  }

  // --- Added Methods for Navigation and Display ---

  goToTaskDetails(task: Tache) {
    this.router.navigate(['/Operateur-production/ordres/task', task.id]);
  }

  changeDate(direction: number) {
    if (this.viewType === 'month') {
      this.currentDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() + direction, 1);
      this.generateMonthView();
    } else if (this.viewType === 'week') {
      const newDate = new Date(this.currentDate);
      newDate.setDate(this.currentDate.getDate() + direction * 7);
      this.currentDate = newDate;
      this.generateWeekView();
    } else {
      const newDate = new Date(this.currentDate);
      newDate.setDate(this.currentDate.getDate() + direction);
      this.currentDate = newDate;
      this.generateDayView();
    }
  }

  onDateChange(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.value) return;
    if (this.viewType === 'month') {
      const [year, month] = input.value.split('-');
      this.currentDate = new Date(parseInt(year), parseInt(month) - 1, 1);
      this.generateMonthView();
    } else if (this.viewType === 'week') {
      const [year, week] = input.value.split('-W');
      this.currentDate = this.getDateFromWeek(parseInt(year), parseInt(week));
      this.generateWeekView();
    } else {
      this.currentDate = new Date(input.value);
      this.generateDayView();
    }
  }

  getWeekInputValue(): string {
    const year = this.currentDate.getFullYear();
    // Calculate ISO week number
    const date = new Date(this.currentDate.getTime());
    date.setHours(0, 0, 0, 0);
    // Thursday in current week decides the year
    date.setDate(date.getDate() + 3 - ((date.getDay() + 6) % 7));
    const week1 = new Date(date.getFullYear(), 0, 4);
    // Calculate full weeks to nearest Thursday
    const weekNo = 1 + Math.round(((date.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
    return `${year}-W${weekNo < 10 ? '0' : ''}${weekNo}`;
  }

  goToToday() {
    this.currentDate = new Date();
    if (this.viewType === 'month') {
      this.generateMonthView();
    } else if (this.viewType === 'week') {
      this.generateWeekView();
    } else {
      this.generateDayView();
    }
  }

  isCurrentDay(): boolean {
    const today = new Date();
    return this.currentDate.toDateString() === today.toDateString();
  }

  isCurrentDate(date: Date): boolean {
    const today = new Date();
    return date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();
  }

  getDateFromWeek(year: number, week: number): Date {
    const simple = new Date(year, 0, 1 + (week - 1) * 7);
    const dow = simple.getDay();
    const ISOweekStart = simple;
    if (dow <= 4)
      ISOweekStart.setDate(simple.getDate() - simple.getDay() + 1);
    else
      ISOweekStart.setDate(simple.getDate() + 8 - simple.getDay());
    return ISOweekStart;
  }

  isCurrentHour(hour: string): boolean {
    const now = new Date();
    const currentHour = now.getHours();
    const [startHour] = hour.split('-')[0].split(':');
    return currentHour === parseInt(startHour);
  }

  getCellKey(ligne: any, date: Date, hour?: string): string {
    if (hour) {
      return `${ligne.id}-${date.toISOString()}-${hour}`;
    }
    return `${ligne.id}-${date.toISOString()}`;
  }
  // --- End Added Methods ---

  fetchTasks() {
    const userStr = localStorage.getItem('currentUser');
    if (!userStr) {
      console.error('No user found in local storage');
      return;
    }

    const user = JSON.parse(userStr);
    if (!user || !user.id) {
      console.error('Invalid user data in local storage');
      return;
    }

    this.taskService.getTasksByOperator(user.id).subscribe({
      next: (tasks) => {
        this.tasks = tasks;
        // Update the view after fetching tasks
        if (this.viewType === 'month') {
          this.generateMonthView();
        } else if (this.viewType === 'week') {
          this.generateWeekView();
        } else {
          this.generateDayView();
        }
      },
      error: (error) => {
        console.error('Error fetching tasks:', error);
      }
    });
  }

  getTasksForDay(date: Date): Tache[] {
    return this.tasks.filter(task => {
      const taskDate = new Date(task.dateDebutEstime);
      return taskDate.getDate() === date.getDate() &&
             taskDate.getMonth() === date.getMonth() &&
             taskDate.getFullYear() === date.getFullYear();
    });
  }

  getTasksForDayAndHour(date: Date, hour: string): Tache[] {
    return this.tasks.filter(task => {
      if (!task.dateDebutEstime || !task.dateFinEstime) return false;
      
      const start = new Date(task.dateDebutEstime);
      const end = new Date(task.dateFinEstime);
      const [startHour] = hour.split('-')[0].split(':');
      const currentHour = parseInt(startHour);
      
      // Create date objects for comparison with current hour
      const currentDateWithHour = new Date(date);
      currentDateWithHour.setHours(currentHour, 0, 0, 0);
      
      const nextHour = new Date(currentDateWithHour);
      nextHour.setHours(currentHour + 1, 0, 0, 0);
      
      // Check if task overlaps with current hour
      const taskStartsInThisHour = start.getTime() >= currentDateWithHour.getTime() && 
                                 start.getTime() < nextHour.getTime();
      
      // Only show task in the hour it starts
      return taskStartsInThisHour;
    });
  }

  stripTime(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  generateMonthView() {
    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const weeks: { day: Date | null }[][] = [];
    let week: { day: Date | null }[] = [];
    let dayOfWeek = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;
    for (let i = 0; i < dayOfWeek; i++) {
      week.push({ day: null });
    }
    for (let d = 1; d <= lastDay.getDate(); d++) {
      week.push({ day: new Date(year, month, d) });
      if (week.length === 7) {
        weeks.push(week);
        week = [];
      }
    }
    if (week.length > 0) {
      while (week.length < 7) {
        week.push({ day: null });
      }
      weeks.push(week);
    }
    this.displayedDates2 = weeks;
  }

  generateWeekView() {
    const start = new Date(this.currentDate);
    start.setDate(start.getDate() - (start.getDay() === 0 ? 6 : start.getDay() - 1));
    this.displayedDates = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(start);
      date.setDate(start.getDate() + i);
      this.displayedDates.push(date);
    }
  }

  generateDayView() {
    this.hours = [];
    for (let h = 0; h < 24; h++) {
      const startHour = h.toString().padStart(2, '0');
      const endHour = ((h + 1) % 24).toString().padStart(2, '0');
      this.hours.push(`${startHour}:00-${endHour}:00`);
    }
  }

  getTaskDuration(task: Tache, currentHour: string): number {
    if (!task.dateDebutEstime || !task.dateFinEstime) return 1;
    
    const start = new Date(task.dateDebutEstime);
    const end = new Date(task.dateFinEstime);
    const [startHour] = currentHour.split('-')[0].split(':');
    const currentHourNum = parseInt(startHour);
    
    // Calculate duration in hours
    const durationMs = end.getTime() - start.getTime();
    const durationHours = Math.ceil(durationMs / (1000 * 60 * 60));
    
    return Math.max(1, durationHours);
  }

  getTaskTimeRange(task: Tache): string {
    if (!task.dateDebutEstime || !task.dateFinEstime) return '';
    
    const start = new Date(task.dateDebutEstime);
    const end = new Date(task.dateFinEstime);
    
    const formatTime = (date: Date) => {
      return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    };
    
    return `${formatTime(start)} - ${formatTime(end)}`;
  }
}
