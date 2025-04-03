import { Component, OnInit } from '@angular/core';
import { UserService } from '../../services/user.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-users-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './users-list.component.html',
  styleUrls: ['./users-list.component.css']
})
export class UsersListComponent implements OnInit {
  public users: any[] = [];
  public filteredUsers: any[] = []; // Store filtered users
  public isLoading = false;
  public errorMessage: string | null = null;

  // Form control
  public isFormVisible = false;
  public isEditing = false;
  public currentUser: any = { username: '', password: '', role: '' };

  // Role dropdown options
  public roleOptions: string[] = [
    'Manager',
    'Utilisateur',
    'Opérateur de production',
    'Chef de production'
  ];

  // Filter state
  public selectedRole: string = ''; // Role filter value

  constructor(private userService: UserService) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  public loadUsers(): void {
    this.isLoading = true;
    this.errorMessage = null;

    this.userService.getUsers().subscribe({
      next: (users) => {
        this.users = users;
        this.filteredUsers = users; // Initially, show all users
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading users:', error);
        this.errorMessage = 'Failed to load users';
        this.isLoading = false;
      }
    });
  }

  // Filter users based on the selected role
  public filterUsersByRole(): void {
    if (this.selectedRole) {
      this.filteredUsers = this.users.filter(user => user.role === this.selectedRole);
    } else {
      this.filteredUsers = this.users; // If no filter is selected, show all users
    }
  }

  // Handle role selection change
  public onRoleSelect(event: any): void {
    this.selectedRole = event.target.value;
    this.filterUsersByRole(); // Filter users whenever the role is selected
  }

  public openForm(user: any = null): void {
    this.isFormVisible = true;
    if (user) {
      this.isEditing = true;
      this.currentUser = { ...user };
    } else {
      this.isEditing = false;
      this.currentUser = { username: '', password: '', role: '' };
    }
  }

  public closeForm(): void {
    this.isFormVisible = false;
  }

  public saveUser(): void {
    if (!this.currentUser.username || !this.currentUser.password || !this.currentUser.role) {
      this.errorMessage = 'Tous les champs sont obligatoires';
      return;
    }

    if (this.isEditing) {
      this.userService.updateUser(this.currentUser.id, this.currentUser).subscribe({
        next: () => {
          // Find the user in the list and update it
          const index = this.users.findIndex(user => user.id === this.currentUser.id);
          if (index !== -1) {
            this.users[index] = { ...this.currentUser }; // Update the user in the list
            this.filterUsersByRole(); // Reapply the filter after updating
          }
          this.closeForm();
        },
        error: (error) => {
          this.errorMessage = 'Échec de la mise à jour de l\'utilisateur: ' + error.message;
        }
      });
    } else {
      this.userService.createUser(this.currentUser).subscribe({
        next: (user) => {
          this.users.push(user); // Add the new user directly to the list
          this.filterUsersByRole(); // Reapply the filter after adding
          this.closeForm();
        },
        error: (error) => {
          this.errorMessage = 'Échec de la création de l\'utilisateur: ' + error.message;
        }
      });
    }
  }

  public deleteUser(id: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ?')) {
      // Optimistically remove the user from the list
      this.users = this.users.filter(user => user.id !== id);
      this.filterUsersByRole(); // Reapply the filter after deletion

      this.userService.deleteUser(id).subscribe({
        next: () => {
          // No need to call loadUsers() here since we already updated the list
        },
        error: (error) => {
          // Revert the change if the request fails
          this.errorMessage = 'Échec de la suppression de l\'utilisateur: ' + error.message;
          this.loadUsers(); // Refresh the list to revert the optimistic update
        }
      });
    }
  }
}
