const E = (id, name, group, icon) => ({ id, name, group, icon, type: 'expense' })
export const EXPENSE_CATEGORIES = [
  E('food', 'খাবার', 'দৈনন্দিন', 'Utensils'),
  E('bazar', 'বাজার', 'দৈনন্দিন', 'ShoppingBasket'),
  E('groceries', 'সদাই', 'দৈনন্দিন', 'ShoppingBag'),
  E('snacks', 'নাস্তা', 'দৈনন্দিন', 'Cookie'),
  E('tea', 'চা', 'দৈনন্দিন', 'Coffee'),
  E('coffee', 'কফি', 'দৈনন্দিন', 'Coffee'),
  E('water', 'পানি', 'দৈনন্দিন', 'Droplets'),
  E('recharge', 'মোবাইল রিচার্জ', 'দৈনন্দিন', 'Smartphone'),
  E('internet', 'ইন্টারনেট', 'দৈনন্দিন', 'Wifi'),
  E('bus', 'বাস ভাড়া', 'দৈনন্দিন', 'Bus'),
  E('car', 'গাড়ি ভাড়া', 'দৈনন্দিন', 'Car'),
  E('rickshaw', 'রিকশা', 'দৈনন্দিন', 'Car'),
  E('transport', 'যাতায়াত', 'দৈনন্দিন', 'Bus'),
  E('parking', 'পার্কিং', 'দৈনন্দিন', 'ParkingCircle'),
  E('rent', 'বাসা ভাড়া', 'বাসা ও পরিবার', 'Home'),
  E('electricity', 'বিদ্যুৎ বিল', 'বাসা ও পরিবার', 'Zap'),
  E('gas', 'গ্যাস বিল', 'বাসা ও পরিবার', 'Flame'),
  E('waterbill', 'পানির বিল', 'বাসা ও পরিবার', 'Droplets'),
  E('family', 'পরিবারের খরচ', 'বাসা ও পরিবার', 'Users'),
  E('medical', 'চিকিৎসা', 'বাসা ও পরিবার', 'HeartPulse'),
  E('medicine', 'ওষুধ', 'বাসা ও পরিবার', 'Pill'),
  E('education', 'শিক্ষা', 'বাসা ও পরিবার', 'GraduationCap'),
  E('clothes', 'পোশাক', 'বাসা ও পরিবার', 'Shirt'),
  E('household', 'বাসার জিনিসপত্র', 'বাসা ও পরিবার', 'Home'),
  E('shopping', 'ব্যক্তিগত কেনাকাটা', 'ব্যক্তিগত', 'Tag'),
  E('entertainment', 'বিনোদন', 'ব্যক্তিগত', 'Film'),
  E('travel', 'ভ্রমণ', 'ব্যক্তিগত', 'Plane'),
  E('gift', 'উপহার', 'ব্যক্তিগত', 'Gift'),
  E('charity', 'দান', 'ব্যক্তিগত', 'HandHeart'),
  E('emergency', 'জরুরি খরচ', 'ব্যক্তিগত', 'AlertCircle'),
  E('other_expense', 'অন্যান্য', 'ব্যক্তিগত', 'MoreHorizontal'),
]
const I = (id, name, icon) => ({ id, name, icon, type: 'income', group: 'আয়' })
export const INCOME_CATEGORIES = [
  I('salary', 'বেতন', 'Briefcase'),
  I('business', 'ব্যবসা', 'Store'),
  I('freelance', 'ফ্রিল্যান্স', 'Laptop'),
  I('bonus', 'বোনাস / হাতখরচ', 'Coins'),
  I('profit', 'লভ্যাংশ', 'TrendingUp'),
  I('gift_income', 'উপহার', 'Gift'),
  I('other_income', 'অন্যান্য আয়', 'PlusCircle'),
]
export const CUSTOM_ICON_NAMES = ['Tag', 'Utensils', 'ShoppingBag', 'Car', 'Home', 'Film', 'Book', 'Music', 'Wrench', 'Fuel', 'Gift', 'Briefcase', 'Coins', 'Store']
export const PAYMENT_METHODS = ['Cash', 'bKash', 'Nagad', 'Rocket', 'Bank', 'Card', 'Other']
export const CURRENCIES = { BDT: '৳', USD: '$', INR: '₹', EUR: '€', GBP: '£', SAR: 'SAR ' }
