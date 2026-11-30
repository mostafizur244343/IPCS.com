import { environment } from '../../environments/environment';

/**
 * Product images — bundled 3D-style renders mapped by product name.
 *
 * The backend Product entity has a PicturePath (uploaded via
 * UploadController), but the live products have none set, so the
 * frontend falls back to these bundled renders. No backend or DB
 * change is needed: add a new product's render to
 * `public/assets/products/` and one line to PRODUCT_IMAGE_FILES.
 *
 * Matching is by normalized name (lowercase, no spaces/punctuation),
 * so 'Test-Napa-500', 'test napa 500' and 'TEST-NAPA-500' all match.
 */
const PRODUCT_IMAGE_FILES: Record<string, string> = {
  testnapa500: 'napa-500.webp',
  testamoxicillin500: 'amoxicillin-500.webp',
  testomeprazole20: 'omeprazole-20.webp',
  testcetirizine10: 'cetirizine-10.webp',
  testvitaminc250: 'vitamin-c-250.webp',
  crudproduct: 'crud-product.webp',
};

export function normalizeProductName(name: string | null | undefined): string {
  return (name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Bundled render for a product name, or null when there is none. */
export function bundledProductImage(productName: string | null | undefined): string | null {
  const file = PRODUCT_IMAGE_FILES[normalizeProductName(productName)];
  return file ? `assets/products/${file}` : null;
}

/**
 * Resolve the image URL for a product.
 * Priority: uploaded picturePath from the backend > bundled render
 * by name > null (caller shows the placeholder).
 */
export function productImageUrl(
  productName: string | null | undefined,
  picturePath?: string | null
): string | null {
  if (picturePath) {
    if (picturePath.startsWith('http') || picturePath.startsWith('data:')) {
      return picturePath;
    }
    return `${environment.fileServerUrl}${picturePath}`;
  }
  return bundledProductImage(productName);
}
