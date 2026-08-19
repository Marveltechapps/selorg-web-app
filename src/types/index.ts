/**
 * Domain types mapped from selorg-backend-v1.2's /api/v1/customer responses
 * (src/customer-backend/controllers/*). Field names mirror the API payload
 * shapes directly since the backend already returns view-friendly JSON.
 */

export interface Category {
  id: string
  name: string
  slug: string
  imageUrl: string
  thumbnailUrl: string
  cardImageUrl: string
  emoji: string
  order: number
}

export interface SubCategory {
  _id: string
  name: string
  slug: string
  emoji: string
  imageUrl: string
  thumbnailUrl: string
  cardImageUrl: string
  productCount: number
}

export interface ProductVariant {
  id: string
  productId: string
  name: string
  size: string
  price: number
  originalPrice: number
  imageUrl?: string | null
  thumbnailUrl?: string | null
  cardImageUrl?: string | null
}

/** A product card as returned by the category-products listing. */
export interface ProductSummary {
  id: string
  name: string
  size?: string | null
  tag?: string | null
  price: number
  mrp?: number | null
  imageUrl: string | null
  thumbnailUrl: string | null
  cardImageUrl: string | null
  images: string[]
  variants: ProductVariant[]
  stock?: number | null
  isSaleable?: boolean
  isActive?: boolean
  status?: string | null
  maxOrderLimit?: number | null
}

/** The full product document as returned by GET /products/:id. */
export interface ProductDetail {
  _id: string
  name: string
  description?: string | null
  size?: string | null
  price: number
  mrp?: number | null
  originalPrice?: number | null
  images: string[]
  imageUrl?: string | null
  thumbnailUrl?: string | null
  cardImageUrl?: string | null
  categoryId?: string | null
  isActive?: boolean
  isSaleable?: boolean
  deliveryInfo?: string | null
  stock?: number | null
  availableStock?: number | null
}

export interface CartItem {
  id: string
  productId: string
  productName: string
  variantId: string
  variantSize: string
  quantity: number
  price: number
  originalPrice: number
  gstRate: number
  image: string
  stock?: number
  inStock?: boolean
}

export interface Cart {
  items: CartItem[]
  itemTotal: number
  discount: number
  deliveryFee: number
  handlingCharge: number
  tax: number
  total: number
}

export interface Address {
  _id: string
  fullName?: string
  phone?: string
  line1: string
  line2?: string
  city: string
  state?: string
  pincode: string
  landmark?: string
  isDefault?: boolean
  latitude?: number | null
  longitude?: number | null
}

export interface OrderItem {
  id: string
  productId: string
  productName: string
  variantSize: string
  quantity: number
  price: number
  originalPrice: number
  image: string
  itemStatus: string
}

export interface Order {
  id: string
  orderNumber: string
  items: OrderItem[]
  status: string
  paymentStatus: string
  itemTotal: number
  totalTax: number
  deliveryFee: number
  discount: number
  totalBill: number
  createdAt: string | null
  deliveryAddress: {
    address?: string
    city?: string
    state?: string
    pincode?: string
  } | null
}

export interface AuthUser {
  _id: string
  phoneNumber?: string | null
  email?: string | null
  name?: string
  phoneVerified?: boolean
}
