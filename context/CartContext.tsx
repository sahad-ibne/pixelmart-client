"use client"

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"

export interface CartItem {
  productId: string
  title: string
  thumbnail: string
  regularPrice: number
  discountPrice?: number
  fileType?: string
  creatorName?: string
}

interface CartContextValue {
  items: CartItem[]
  addToCart: (item: CartItem) => void
  removeFromCart: (productId: string) => void
  clearCart: () => void
}

const CartContext = createContext<CartContextValue | null>(null)
const STORAGE_KEY = "pixelmart-cart"

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    if (typeof window === "undefined") return []
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? (JSON.parse(saved) as CartItem[]) : []
    } catch {
      localStorage.removeItem(STORAGE_KEY)
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      addToCart: (item) =>
        setItems((current) =>
          current.some((cartItem) => cartItem.productId === item.productId)
            ? current
            : [...current, item]
        ),
      removeFromCart: (productId) =>
        setItems((current) =>
          current.filter((item) => item.productId !== productId)
        ),
      clearCart: () => setItems([]),
    }),
    [items]
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error("useCart must be used inside CartProvider")
  }
  return context
}
