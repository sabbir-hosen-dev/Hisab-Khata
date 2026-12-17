export const REMINDER_TYPES = [['debt', 'ঋণ পরিশোধ'], ['receivable', 'পাওনা আদায়'], ['bill', 'বিল পরিশোধ'], ['dailyExpense', 'দৈনিক খরচ লেখা'], ['budget', 'বাজেট পর্যালোচনা'], ['groupSettlement', 'গ্রুপ Settlement'], ['kitabEntry', 'হিসাব কিতাব এন্ট্রি'], ['backup', 'ব্যাকআপ']]
export const reminderLabel = (type) => REMINDER_TYPES.find(([k]) => k === type)?.[1] || type
