export const EXPENSE_CATEGORIES = [
  // দৈনিক খরচ
  { id: 'food', name: 'খাবার', group: 'দৈনিক খরচ' },
  { id: 'bazar', name: 'বাজার', group: 'দৈনিক খরচ' },
  { id: 'groceries', name: 'মুদি সদাই', group: 'দৈনিক খরচ' },
  { id: 'snacks', name: 'নাস্তা', group: 'দৈনিক খরচ' },
  { id: 'tea_coffee', name: 'চা/কফি', group: 'দৈনিক খরচ' },
  { id: 'water', name: 'পানি', group: 'দৈনিক খরচ' },
  { id: 'mobile_recharge', name: 'মোবাইল রিচার্জ', group: 'দৈনিক খরচ' },
  { id: 'internet', name: 'ইন্টারনেট', group: 'দৈনিক খরচ' },
  { id: 'transport', name: 'যাতায়াত/ভাড়া', group: 'দৈনিক খরচ' },
  // বাসা ও পরিবার
  { id: 'house_rent', name: 'বাসাভাড়া', group: 'বাসা ও পরিবার' },
  { id: 'electricity', name: 'বিদ্যুৎ বিল', group: 'বাসা ও পরিবার' },
  { id: 'gas_water_bill', name: 'গ্যাস ও পানির বিল', group: 'বাসা ও পরিবার' },
  { id: 'family', name: 'পরিবারের খরচ', group: 'বাসা ও পরিবার' },
  { id: 'medical', name: 'চিকিৎসা ও ওষুধ', group: 'বাসা ও পরিবার' },
  { id: 'education', name: 'শিক্ষা', group: 'বাসা ও পরিবার' },
  // ব্যক্তিগত
  { id: 'shopping', name: 'ব্যক্তিগত কেনাকাটা', group: 'ব্যক্তিগত' },
  { id: 'entertainment', name: 'বিনোদন ও ভ্রমণ', group: 'ব্যক্তিগত' },
  { id: 'gift_charity', name: 'উপহার ও দান', group: 'ব্যক্তিগত' },
  { id: 'emergency', name: 'জরুরি খরচ', group: 'ব্যক্তিগত' },
  { id: 'other_expense', name: 'অন্যান্য', group: 'ব্যক্তিগত' },
];

export const INCOME_CATEGORIES = [
  { id: 'salary', name: 'বেতন (Salary)' },
  { id: 'business', name: 'ব্যবসা' },
  { id: 'freelance', name: 'ফ্রিল্যান্স' },
  { id: 'allowance', name: 'হাতখরচ / বোনাস' },
  { id: 'profit', name: 'লভ্যাংশ' },
  { id: 'other_income', name: 'অন্যান্য আয়' },
];

export const PAYMENT_METHODS = [
  'নগদ (Cash)',
  'বিকাশ (bKash)',
  'নগদ (Nagad)',
  'রকেট (Rocket)',
  'ব্যাংক (Bank)',
  'কার্ড (Card)',
  'অন্যান্য',
];
