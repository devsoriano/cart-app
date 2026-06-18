import { Service } from '@angular/core';
import { ProductModel } from '../models/product.model';
import { productsData } from '../data/products.data';

@Service()
export class ProductService {
  constructor() {}

  findAll(): ProductModel[] {
    return productsData;
  }
}
