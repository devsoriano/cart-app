import { Injectable } from '@angular/core';
import { ProductModel } from '../models/product.model';
import { productsData } from '../data/products.data';

@Injectable({ providedIn: 'root' })
export class ProductService {
  findAll(): ProductModel[] {
    return productsData;
  }
}
