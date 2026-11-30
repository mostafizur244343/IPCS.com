import { Component, OnInit } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ApiService } from '../../../core/services/api';
import { ProductThumbComponent } from '../../../shared/components/product-thumb/product-thumb';

/**
 * PurchaseFormComponent
 * Handles stock procurement from suppliers.
 * Allows entry of Batch numbers, Expiry dates, and Purchase costs.
 */
@Component({
  selector: 'app-purchase-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslatePipe, ProductThumbComponent],
  templateUrl: './purchase-form.html'
})
export class PurchaseFormComponent implements OnInit {
  // Main Purchase Master Object
  purchase: any = {
    supplierInvoiceNo: '',
    purchaseDate: new Date().toISOString().split('T')[0],
    branchId: 1, // Default branch
    supplierId: null,
    methodId: 1, // Default payment method
    totalAmount: 0,
    discountAmount: 0,
    netAmount: 0,
    paidAmount: 0,
    dueAmount: 0,
    paymentStatus: 'Paid',
    isShipment: false, // If true, stock won't be updated until received
    remarks: '',
    purchaseDetails: [],
    payments: [],
    extraChargeAmount: 0
  };

  // UI State Variables
  suppliers: any[] = [];
  products: any[] = [];
  units: any[] = [];
  categories: any[] = [];
  brands: any[] = [];
  generics: any[] = [];
  paymentMethods: any[] = [];
  searchTerm: string = '';
  searchResults: any[] = [];
  isLoading = false;

  // Quick Product Modal State
  showQuickProductModal = false;
  isSavingQuickProduct = false;
  quickProduct: any = this.resetQuickProduct();

  // Quick Add Toggle States
  showNewCategoryInput = false;
  showNewBrandInput = false;
  showNewGenericInput = false;
  showNewUOMInput = false;
  showNewLocationInput = false;

  constructor(private api: ApiService, private router: Router, private translate: TranslateService) {}

  ngOnInit() {
    this.loadLookups();
  }

  /**
   * Fetches lookup data for Suppliers, Units, and Payment Methods
   */
  loadLookups() {
    this.api.get<any[]>('Supplier/active').subscribe(data => this.suppliers = data);
    this.api.get<any[]>('UOM').subscribe(data => this.units = data);
    this.api.get<any[]>('PaymentMethod').subscribe(data => this.paymentMethods = data);
    this.api.get<any[]>('Category').subscribe(data => this.categories = data);
    this.api.get<any[]>('Manufacturer').subscribe(data => this.brands = data);
    this.api.get<any[]>('GenericInfo').subscribe(data => this.generics = data);
  }

  /**
   * Searches for products to add to the purchase
   */
  searchProduct() {
    if (this.searchTerm.length < 1) {
      this.searchResults = [];
      return;
    }
    this.api.get<any[]>(`Product?search=${this.searchTerm}`).subscribe(data => {
      this.searchResults = data;
    });
  }

  /**
   * Adds a product to the purchase list
   */
  addProduct(product: any) {
    this.purchase.purchaseDetails.push({
      productId: product.productId,
      productName: product.productName,
      sku: product.sku,
      batchNo: '',
      expiryDate: '',
      qty: 1,
      freeQty: 0,
      uomId: product.uomId,
      uomName: product.uomName,
      purchasePrice: 0,
      mrp: product.mrp,
      lineTotal: 0
    });
    this.searchTerm = '';
    this.searchResults = [];
  }

  /**
   * Removes an item from the purchase grid
   */
  removeItem(index: number) {
    this.purchase.purchaseDetails.splice(index, 1);
    this.calculateTotals();
  }

  /**
   * Calculates the line total for a purchase item
   */
  calculateLineTotal(item: any) {
    item.lineTotal = item.qty * item.purchasePrice;
    this.calculateTotals();
  }

  /**
   * Calculates extra charge based on selected payment method
   */
  calculateExtraCharge() {
    if (!this.purchase.methodId || this.purchase.paidAmount <= 0) {
      this.purchase.extraChargeAmount = 0;
      return;
    }
    
    const paymentMethod = this.paymentMethods.find(m => m.paymentMethodId === this.purchase.methodId);
    if (paymentMethod && paymentMethod.isDigital && paymentMethod.extraChargePercentage) {
      this.purchase.extraChargeAmount = (this.purchase.paidAmount * paymentMethod.extraChargePercentage) / 100;
    } else {
      this.purchase.extraChargeAmount = 0;
    }
  }

  /**
   * Calculates grand totals for the purchase
   */
  calculateTotals() {
    this.purchase.totalAmount = this.purchase.purchaseDetails.reduce((sum: number, item: any) => sum + item.lineTotal, 0);
    this.purchase.netAmount = this.purchase.totalAmount - this.purchase.discountAmount;
    this.calculateExtraCharge();
    this.purchase.dueAmount = this.purchase.netAmount - this.purchase.paidAmount;
    this.purchase.paymentStatus = this.purchase.dueAmount <= 0 ? 'Paid' : 'Due';
  }

  /**
   * Quick Product Creation Logic
   */
  resetQuickProduct() {
     return {
       productName: '',
       sku: '',
       mrp: 0,
       salesPrice: 0,
       uomId: null,
       baseUOMId: null,
       categoryId: null,
       brandId: null,
       genericId: null,
       newCategoryName: '',
       newBrandName: '',
       newGenericName: '',
       newUOMName: '',
       isActive: true
     };
  }

  openQuickProductModal() {
    this.quickProduct = this.resetQuickProduct();
    this.showQuickProductModal = true;
    this.showNewCategoryInput = false;
    this.showNewBrandInput = false;
    this.showNewGenericInput = false;
    this.showNewUOMInput = false;
    this.showNewLocationInput = false;
  }

  saveQuickProduct() {
      if (!this.quickProduct.productName) {
          alert(this.translate.instant('purchase.messages.productNameRequired'));
          return;
      }
      
      this.isSavingQuickProduct = true;

      // Handle UOM consistency if new UOM is added
      if (this.showNewUOMInput && this.quickProduct.newUOMName) {
          this.quickProduct.uomId = 0;
          this.quickProduct.baseUOMId = 0;
      } else if (this.quickProduct.uomId) {
          this.quickProduct.baseUOMId = this.quickProduct.uomId;
      }

      this.api.post('Product', this.quickProduct).subscribe({
          next: (res: any) => {
              alert(res.message || this.translate.instant('purchase.messages.productCreated'));
              this.showQuickProductModal = false;
              this.isSavingQuickProduct = false;
              
              // Find the newly created product and add to purchase
              this.api.get<any[]>(`Product?search=${this.quickProduct.productName}`).subscribe(data => {
                  if (data && data.length > 0) {
                      // Find exact match or first item
                      const newProd = data.find(p => p.productName === this.quickProduct.productName) || data[0];
                      this.addProduct(newProd);
                  }
                  this.loadLookups(); // Refresh lookups for future use
              });
          },
          error: (err) => {
              alert(err.error?.message || this.translate.instant('purchase.messages.productCreateFailed'));
              this.isSavingQuickProduct = false;
          }
      });
  }

  /**
   * Submits the purchase record to the API
   */
  onSubmit() {
    if (this.purchase.purchaseDetails.length === 0) {
      alert(this.translate.instant('purchase.messages.addAtLeastOneProduct'));
      return;
    }

    this.isLoading = true;
    
    // Preparing payment info
    this.purchase.payments = [{
      paymentMethodId: this.purchase.methodId,
      amount: this.purchase.paidAmount,
      paymentDate: this.purchase.purchaseDate
    }];

    this.api.post('Purchase', this.purchase).subscribe({
      next: (res: any) => {
        alert(res.message);
        this.router.navigate(['/dashboard/purchase']);
      },
      error: (err) => {
        alert(err.error?.message || this.translate.instant('purchase.messages.purchaseFailed'));
        this.isLoading = false;
      }
    });
  }
}
