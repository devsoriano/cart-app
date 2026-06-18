import { Component, signal } from '@angular/core';
import { CartApp } from './components/cart-app';
// import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [CartApp],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('cart-app');
}
