import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideStore } from '@ngrx/store';
import { Catalog } from './catalog';
import { CART_FEATURE_KEY, cartReducer } from '../../store/cart/cart.reducer';

describe('Catalog', () => {
  let component: Catalog;
  let fixture: ComponentFixture<Catalog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Catalog],
      providers: [provideStore({ [CART_FEATURE_KEY]: cartReducer })],
    }).compileComponents();

    fixture = TestBed.createComponent(Catalog);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('loads products from the service', () => {
    expect(component.products().length).toBeGreaterThan(0);
  });
});
