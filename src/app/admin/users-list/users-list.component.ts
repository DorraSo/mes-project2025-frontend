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
  public currentUser: any = { nom:'' , prenom:'' , username: '', email: '', role: '' };

  // Role dropdown options
  public roleOptions: string[] = [
    'admin',
    'responsable de production',
    'operateur de production'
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
 public filterUsersByRole(): any[] {
  const filtered = this.selectedRole
    ? this.users.filter(user => user.role.toLowerCase() === this.selectedRole.toLowerCase())
    : [...this.users];
  this.filteredUsers = filtered;
  return filtered;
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
      this.currentUser = {nom:'',prenom:'', email: '', password: '', role: '' };
    }
  }

  public closeForm(): void {
    this.isFormVisible = false;
  }

  public saveUser(): void {
    if (!this.currentUser.nom || !this.currentUser.prenom || !this.currentUser.email || !this.currentUser.role) {
      this.errorMessage = 'Tous les champs sont obligatoires';
      return;
    }
  
    if (this.isEditing) {
      const userToUpdate = { ...this.currentUser };
      if (!userToUpdate.password) {
        delete userToUpdate.password;
      }
  
      this.userService.updateUser(userToUpdate.id, userToUpdate).subscribe({
        next: (updatedUser) => {
          const index = this.users.findIndex(user => user.id === updatedUser.id);
          if (index !== -1) {
            this.users[index] = { ...updatedUser };
            this.filteredUsers = this.filterUsersByRole();
          }
          this.closeForm();
          this.errorMessage = null;
        },
        error: (error) => {
          console.error('Erreur lors de la mise à jour:', error);
          this.errorMessage = error.error?.message || 'Échec de la mise à jour de l\'utilisateur';
        }
      });
    } else {
      this.userService.createUser(this.currentUser).subscribe({
        next: (newUser) => {
          this.users = [...this.users, newUser];
          this.filteredUsers = this.filterUsersByRole();
          this.closeForm();
          this.errorMessage = null;
        },
        error: (error) => {
          console.error('Erreur lors de la création:', error);
          this.errorMessage = error.error?.message || 'Échec de la création de l\'utilisateur';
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
