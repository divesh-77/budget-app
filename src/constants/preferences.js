export const CURRENCIES = [
  { code: 'LKR', name: 'Sri Lankan Rupee', symbol: 'Rs.' },
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
];

export const ACCENT_COLORS = [
  { name: 'Ocean', value: '#2E92E4' },
  { name: 'Indigo', value: '#5856D6' },
  { name: 'Teal', value: '#008577' },
  { name: 'Rose', value: '#C44569' },
  { name: 'Amber', value: '#C57900' },
];

export const DEFAULT_PREFERENCES = {
  appearance: 'system',
  accentColor: null,
  themeId: 'classic',
  customTheme: null,
  landingPage: 'Home',
  amountsVisible: true,
  animationsEnabled: true,
  hapticsEnabled: false,
  transactionLayout: 'comfortable',
  defaultCurrency: 'LKR',
  currencyFormat: 'symbol',
  secondaryCurrencies: [],
  exchangeRates: { LKR: 1 },
};

export const LANDING_PAGES = ['Home', 'History', 'Budgets', 'Plan'];
