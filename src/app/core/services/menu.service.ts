import { Injectable, signal } from '@angular/core';

/* Centralized menu state service — controls sidebar toggle across role pages via signal */
@Injectable({
  providedIn: 'root',
})
export class MenuService {
  /* Reactive signal replaces plain boolean for automatic change detection */
  readonly isMenuOpen = signal(false);

  toggleMenu(): void {
    this.isMenuOpen.update(open => !open);
  }
}
