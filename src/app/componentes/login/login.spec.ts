import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Login } from './login';

describe('Login', () => {
  let fixture: ComponentFixture<Login>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(Login);
    await fixture.whenStable();
  });

  it('muestra el formulario de acceso', () => {
    const html = fixture.nativeElement as HTMLElement;
    expect(html.querySelector('#correo')).toBeTruthy();
    expect(html.querySelector('#password')).toBeTruthy();
    expect(html.textContent).toContain('Acceso al sistema');
  });

  it('marca los campos obligatorios si se envía vacío', async () => {
    const html = fixture.nativeElement as HTMLElement;
    (html.querySelector('#correo') as HTMLInputElement).value = '';
    html.querySelector('#correo')!.dispatchEvent(new Event('input'));
    (html.querySelector('button[type=submit]') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(html.querySelector('#password-error')?.textContent).toContain('Ingrese su contraseña');
  });
});
