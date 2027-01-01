export const SUBSCRIPTION_PRESETS = [
  // Entertainment
  { id: 'netflix', name: 'Netflix', group: 'Entertainment', currency: 'USD', icon: '🎬' },
  { id: 'spotify', name: 'Spotify', group: 'Entertainment', currency: 'USD', icon: '🎵' },
  { id: 'apple-music', name: 'Apple Music', group: 'Entertainment', currency: 'USD', icon: '🎵' },
  { id: 'apple-tv', name: 'Apple TV+', group: 'Entertainment', currency: 'USD', icon: '📺' },
  { id: 'youtube-premium', name: 'YouTube Premium', group: 'Entertainment', currency: 'USD', icon: '▶️' },
  { id: 'prime-video', name: 'Amazon Prime Video', group: 'Entertainment', currency: 'USD', icon: '🎞️' },
  { id: 'disney-plus', name: 'Disney+', group: 'Entertainment', currency: 'USD', icon: '🏰' },

  // Cloud Storage & Productivity
  { id: 'icloud', name: 'iCloud+', group: 'Cloud & Productivity', currency: 'USD', icon: '☁️' },
  { id: 'google-one', name: 'Google One', group: 'Cloud & Productivity', currency: 'LKR', icon: '☁️' },
  { id: 'microsoft-365', name: 'Microsoft 365', group: 'Cloud & Productivity', currency: 'USD', icon: '💼' },
  { id: 'adobe-cc', name: 'Adobe Creative Cloud', group: 'Cloud & Productivity', currency: 'USD', icon: '🎨' },
  { id: 'dropbox', name: 'Dropbox', group: 'Cloud & Productivity', currency: 'USD', icon: '📦' },
  { id: 'notion', name: 'Notion', group: 'Cloud & Productivity', currency: 'USD', icon: '📝' },

  // AI Subscriptions
  { id: 'chatgpt', name: 'ChatGPT', group: 'AI Subscriptions', currency: 'USD', icon: '🤖' },
  { id: 'claude', name: 'Claude', group: 'AI Subscriptions', currency: 'USD', icon: '🤖' },
  { id: 'google-ai', name: 'Google AI Plans', group: 'AI Subscriptions', currency: 'USD', icon: '✨' },
  { id: 'perplexity', name: 'Perplexity', group: 'AI Subscriptions', currency: 'USD', icon: '🔍' },
  { id: 'copilot', name: 'GitHub Copilot', group: 'AI Subscriptions', currency: 'USD', icon: '💻' },

  // Gaming
  { id: 'ps-plus', name: 'PlayStation Plus', group: 'Gaming', currency: 'USD', icon: '🎮' },
  { id: 'game-pass', name: 'Xbox Game Pass', group: 'Gaming', currency: 'USD', icon: '🎮' },
  { id: 'nintendo-online', name: 'Nintendo Switch Online', group: 'Gaming', currency: 'USD', icon: '🕹️' },
  { id: 'ea-play', name: 'EA Play', group: 'Gaming', currency: 'USD', icon: '🎮' },
  { id: 'ubisoft-plus', name: 'Ubisoft+', group: 'Gaming', currency: 'USD', icon: '🎮' },

  // Local & Other Memberships
  { id: 'dialog-tv', name: 'Dialog Television', group: 'Local & Other', currency: 'LKR', icon: '📡' },
  { id: 'peotv', name: 'PEOTV', group: 'Local & Other', currency: 'LKR', icon: '📡' },
  { id: 'broadband', name: 'Broadband Package', group: 'Local & Other', currency: 'LKR', icon: '🌐' },
  { id: 'mobile-data', name: 'Mobile Data Package', group: 'Local & Other', currency: 'LKR', icon: '📱' },
  { id: 'gym', name: 'Gym Membership', group: 'Local & Other', currency: 'LKR', icon: '🏋️' },
  { id: 'sports-club', name: 'Sports Club', group: 'Local & Other', currency: 'LKR', icon: '🏸' },
  { id: 'professional', name: 'Professional Membership', group: 'Local & Other', currency: 'LKR', icon: '🪪' },
  { id: 'education', name: 'Educational Subscription', group: 'Local & Other', currency: 'LKR', icon: '🎓' },
];

export const DEFAULT_EXCHANGE_RATES = {
  LKR: 1,
  USD: 300,
  EUR: 325,
  GBP: 380,
};

export function searchSubscriptionPresets(query) {
  const q = (query || '').trim().toLowerCase();
  if (!q) return SUBSCRIPTION_PRESETS;
  return SUBSCRIPTION_PRESETS.filter(
    s => s.name.toLowerCase().includes(q) || s.group.toLowerCase().includes(q)
  );
}
