import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TaskService, Tache } from '../../services/task.service';
import { Location } from '@angular/common';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';

@Component({
  selector: 'app-task-details',
  standalone: true,
  templateUrl: './task-details.component.html',
  styleUrls: ['./task-details.component.css'],
  imports: [CommonModule, HttpClientModule]
})
export class TaskDetailsComponent implements OnInit {
  taskId!: number;
  task?: any;
  loading = true;
  error = '';
  actionLoading = false;
  confirmStart = false;
  confirmEnd = false;

  constructor(
    private route: ActivatedRoute,
    private taskService: TaskService,
    private location: Location,
    private router: Router
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.taskId = +id;
      this.fetchTask();
    } else {
      this.error = "ID de tâche non fourni.";
      this.loading = false;
    }
  }

  fetchTask() {
    this.loading = true;
    this.taskService.getTaskById(this.taskId).subscribe({
      next: (data) => {
        this.task = data;
        this.loading = false;
      },
      error: (err) => {
        this.error = "Erreur lors du chargement de la tâche.";
        this.loading = false;
      }
    });
  }

  goBack() {
    this.location.back();
  }

  startTask() {
    if (!this.task) return;
    this.actionLoading = true;
    const updated = { ...this.task, statut: 'EN_COURS', dateDebut: new Date().toISOString() };
    this.taskService.updateTask(this.task.id!, updated).subscribe({
      next: (t) => {
        this.task = t;
        this.actionLoading = false;
      },
      error: () => {
        this.actionLoading = false;
      }
    });
  }

  pauseTask() {
    if (!this.task) return;
    this.actionLoading = true;
    const isPaused = this.task.statut === 'EN_PAUSE';
    const updated = { ...this.task, statut: isPaused ? 'EN_COURS' : 'EN_PAUSE' };
    this.taskService.updateTask(this.task.id!, updated).subscribe({
      next: (t) => {
        this.task = t;
        this.actionLoading = false;
      },
      error: () => {
        this.actionLoading = false;
      }
    });
  }

  endTask() {
    if (!this.task) return;
    this.actionLoading = true;
    const updated = { ...this.task, statut: 'TERMINE', dateFin: new Date().toISOString() };
    this.taskService.updateTask(this.task.id!, updated).subscribe({
      next: (t) => {
        this.task = t;
        this.actionLoading = false;
      },
      error: () => {
        this.actionLoading = false;
      }
    });
  }
}
