import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { productImageUrl } from '../../../core/product-images';

/**
 * ProductThumbComponent
 * Small square product thumbnail used everywhere a product appears:
 * product list PICTURE column, sales picker + invoice lines,
 * purchase picker + purchase lines.
 *
 * Resolution: uploaded picturePath (backend) > bundled 3D render
 * by product name > placeholder. A broken image URL falls back to
 * the placeholder instead of showing a broken-image icon.
 *
 * `fallback="initial"` renders the product's first letter (used by
 * the purchase picker, which previously showed a letter tile);
 * the default `fallback="icon"` renders a grey image icon.
 */
@Component({
  selector: 'app-product-thumb',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="product-thumb" [style.width.px]="size" [style.height.px]="size">
      <img *ngIf="src && !failed" [src]="src" [alt]="name" (error)="failed = true" />
      <span *ngIf="!src || failed" class="thumb-fallback" [style.font-size.px]="size * 0.45">
        <ng-container *ngIf="fallback === 'initial'">{{ (name || '?').charAt(0) }}</ng-container>
        <svg *ngIf="fallback !== 'initial'" xmlns="http://www.w3.org/2000/svg" [attr.width]="size * 0.5" [attr.height]="size * 0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
          <circle cx="8.5" cy="8.5" r="1.5"></circle>
          <polyline points="21 15 16 10 5 21"></polyline>
        </svg>
      </span>
    </span>
  `,
  styles: [`
    .product-thumb {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 8px;
      overflow: hidden;
      background: #f1f5f9;
      flex: none;
    }
    .product-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .thumb-fallback {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
      color: #94a3b8;
      font-weight: 800;
    }
  `]
})
export class ProductThumbComponent {
  @Input() name = '';
  @Input() picturePath: string | null = null;
  @Input() size = 44;
  @Input() fallback: 'icon' | 'initial' = 'icon';

  failed = false;

  get src(): string | null {
    return productImageUrl(this.name, this.picturePath);
  }
}
