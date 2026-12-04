import { AlertCircle, Book, Briefcase, Bus, Car, Coffee, Coins, Cookie, Droplets, Film, Flame, Fuel, Gift, GraduationCap, HandHeart, HeartPulse, Home, Laptop, MoreHorizontal, Music, ParkingCircle, Pill, Plane, PlusCircle, Shirt, ShoppingBag, ShoppingBasket, Smartphone, Store, Tag, TrendingUp, Users, Utensils, Wifi, Wrench, Zap } from 'lucide-react'
const MAP = { AlertCircle, Book, Briefcase, Bus, Car, Coffee, Coins, Cookie, Droplets, Film, Flame, Fuel, Gift, GraduationCap, HandHeart, HeartPulse, Home, Laptop, MoreHorizontal, Music, ParkingCircle, Pill, Plane, PlusCircle, Shirt, ShoppingBag, ShoppingBasket, Smartphone, Store, Tag, TrendingUp, Users, Utensils, Wifi, Wrench, Zap }
export default function CategoryIcon({ name, className = 'h-4 w-4' }) {
  const Icon = MAP[name] || Tag
  return <Icon className={className} />
}
