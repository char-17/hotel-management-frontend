import { Component } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';

/* Home landing page — only needs the card layout; the menu comes from the app shell */
@Component({
    selector: 'app-home',
    templateUrl: './home.component.html',
    styleUrl: './home.component.css',
    imports: [
        MatCardModule,
        MatButtonModule,
    ]
})
export class HomeComponent {}
