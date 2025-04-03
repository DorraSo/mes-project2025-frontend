import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { UserService, User } from '../../services/user.service';

@Component({
  selector: 'app-taches',
  standalone: true,
  templateUrl: './taches.component.html',
  styleUrls: ['./taches.component.css'],
  imports: [CommonModule, DatePipe],
})
export class TachesComponent implements OnInit {
  viewType: 'month' | 'week' | 'day' = 'month'; // Default view type
  currentDate: Date = new Date();
  displayedDates: (Date | null)[] = []; // For week/day view dates
  displayedDates2: { day: Date | null; tasks: string[] }[][] = []; // Month view (weeks with tasks)
  users: User[] = []; // Array of users fetched from the service

  hours: string[] = []; // Hourly slots for day view
  tasks = [
    { userId: 17, date: '2025-03-27', period: '9h-11h', taskName: 'Production Task A', color: '#ffeb3b' },
    { userId: 16, date: '2025-03-27', period: '10h-12h', taskName: 'Maintenance Task B', color: '#64b5f6' }
  ];

  constructor(private userService: UserService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.updateDisplayedDates();
    this.getUsers(); // Fetch users when the component initializes
  }

  getUsers(): void {
    this.userService.getUsers().subscribe((data) => {
      this.users = data; // Populate the users array with the response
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

    this.displayedDates = [];
    for (let i = 0; i < 7; i++) {
      this.displayedDates.push(new Date(startOfWeek)); // Create new Date instances
      startOfWeek.setDate(startOfWeek.getDate() + 1);
    }
  }

  generateDayView(): void {
    this.displayedDates = [this.currentDate]; // Show only the current date
    this.generateHoursForDay(); // Populate hourly slots
  }

  generateHoursForDay(): void {
    this.hours = [];
    for (let hour = 9; hour < 17; hour++) {
      this.hours.push(`${hour}h-${hour + 1}h`);
    }
  }

  changeDate(offset: number): void {
    if (this.viewType === 'month') {
      this.currentDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() + offset, this.currentDate.getDate());
    } else {
      const dayOffset = offset * (this.viewType === 'week' ? 7 : 1);
      this.currentDate = new Date(this.currentDate.getTime() + dayOffset * 24 * 60 * 60 * 1000);
    }
    this.updateDisplayedDates();
    this.cdr.detectChanges(); // Ensure dynamic updates in the view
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
  getTask(userId: number | undefined, date: Date, hour: string) {
    if (!userId) {
      return null; // If userId is undefined, return null
    }
    return this.tasks.find(task =>
      task.userId === userId && // Ensure the task belongs to the correct user
      task.date === this.formatDate(date) && // Match the date
      this.isWithinPeriod(hour, task.period) // Check if time falls in the specified period
    );
  }
  

  isWithinPeriod(hour: string, period: string): boolean {
    const [start, end] = period.split('-').map(p => parseInt(p.replace('h', ''), 10)); // Convert '9h' to 9
    const currentHour = parseInt(hour.split('h')[0], 10); // Parse the hour from '9h-10h'
    return currentHour >= start && currentHour < end;
  }
  

  formatDate(date: Date) {
    return date.toISOString().split('T')[0]; // YYYY-MM-DD
  }

  draggedTask: any | null = null; // Temporarily store the dragged task

  onDragStart(event: DragEvent, task: any): void {
    this.draggedTask = task; // Store the dragged task
    event.dataTransfer?.setData('text/plain', JSON.stringify(task)); // Pass task data if needed
  }
  
  onDragOver(event: DragEvent): void {
    event.preventDefault(); // Allow drop by preventing the default behavior
  }
  
  onDrop(event: DragEvent, userId: number, date: Date, hour: string): void {
    if (!this.draggedTask) return;
  
    event.preventDefault();
  
    // Update the dragged task's values
    this.draggedTask.userId = userId; // Assign the new user
    this.draggedTask.date = this.formatDate(date); // Assign the new date
    this.draggedTask.period = hour; // Assign the new time period
  
    // Clear the dragged task and update the UI
    this.draggedTask = null;
    this.updateDisplayedDates(); // Refresh the displayed tasks
  }
  
  
}
