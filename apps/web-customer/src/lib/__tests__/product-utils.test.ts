import { describe, it, expect } from 'vitest'
import { formatProduct } from '../product-utils'

describe('formatProduct', () => {
  it('should format a product with basic info correctly', () => {
    const rawProduct = {
      id: '123',
      name: 'Test Product',
      base_price: 1000,
      compare_at_price: 1500,
      primary_image_url: 'test.jpg',
      slug: 'test-product',
      created_at: new Date().toISOString(),
      product_variants: []
    }

    const formatted = formatProduct(rawProduct)

    expect(formatted.id).toBe('123')
    expect(formatted.price).toBe(1000)
    expect(formatted.originalPrice).toBe(1500)
    expect(formatted.image).toBe('test.jpg')
    expect(formatted.inStock).toBe(true) // No variants = true in logic
  })

  it('should use fallback image if no image provided', () => {
    const rawProduct = {
      id: '123',
      name: 'Test Product',
      base_price: 1000,
      created_at: new Date().toISOString(),
      product_variants: []
    }

    const formatted = formatProduct(rawProduct)
    expect(formatted.image).toContain('unsplash.com')
  })
})
