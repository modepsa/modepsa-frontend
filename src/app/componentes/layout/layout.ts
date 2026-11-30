import { Component, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../servicios/auth-service';
import { Sidebar } from '../sidebar/sidebar';

@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, Sidebar],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
  host: {
    '(document:pointerdown)': 'auth.registrarActividad()',
    '(document:keydown)': 'auth.registrarActividad()',
  },
})
export class Layout {
  protected auth = inject(AuthService);
  private router = inject(Router);

  protected menuAbierto = signal(false);
  protected titulo = signal(tituloActual(this.router.routerState.snapshot.root));

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => this.titulo.set(tituloActual(this.router.routerState.snapshot.root)));
  }
}

function tituloActual(raiz: ActivatedRouteSnapshot): string {
  let ruta = raiz;
  while (ruta.firstChild) ruta = ruta.firstChild;
  return ruta.title ?? '';
}
