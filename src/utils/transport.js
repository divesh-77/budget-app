export const TRANSPORT_MERCHANTS = [
  { id: 'uber', name: 'Uber', category: 'Transport', subcategory: 'Ride-hailing', icon: '🚗', aliases: ['uber ride', 'uber trip'] },
  { id: 'uber-eats', name: 'Uber Eats', category: 'Food', subcategory: 'Food Delivery', icon: '🍔', aliases: ['ubereats'] },
  { id: 'pickme', name: 'PickMe', category: 'Transport', subcategory: 'Ride-hailing', icon: '🚕', aliases: ['pickme ride', 'pickme tuk'] },
  { id: 'pickme-food', name: 'PickMe Food', category: 'Food', subcategory: 'Food Delivery', icon: '🍱', aliases: ['pickmefood'] },
  { id: 'three-wheeler', name: 'Three-wheeler', category: 'Three-Wheelers', subcategory: 'Metered Tuk', icon: '🛺', aliases: ['tuk', 'tuktuk'] },
  { id: 'sltb', name: 'SLTB Bus', category: 'Transport', subcategory: 'SLTB Bus', icon: '🚌', aliases: ['ctb', 'sltb'] },
  { id: 'private-bus', name: 'Private Bus', category: 'Transport', subcategory: 'Private Bus', icon: '🚌', aliases: ['bus'] },
  { id: 'railways', name: 'Sri Lanka Railways', category: 'Transport', subcategory: 'Train', icon: '🚆', aliases: ['train', 'railway'] },
  { id: 'taxi', name: 'Taxi Service', category: 'Transport', subcategory: 'Taxi', icon: '🚖', aliases: ['kangaroo cabs', 'cab'] },
  { id: 'ceypetco', name: 'Ceypetco', category: 'Fuel', subcategory: 'Petrol 92', icon: '⛽', aliases: ['cpc', 'ceypetco shed'] },
  { id: 'lanka-ioc', name: 'Lanka IOC', category: 'Fuel', subcategory: 'Petrol 95', icon: '⛽', aliases: ['ioc', 'lioc'] },
  { id: 'sinopec', name: 'Sinopec', category: 'Fuel', subcategory: 'Petrol 92', icon: '⛽', aliases: ['sinopec fuel'] },
  { id: 'parking', name: 'Parking', category: 'Transport', subcategory: 'Parking', icon: '🅿️', aliases: [] },
  { id: 'highway-toll', name: 'Highway Toll', category: 'Transport', subcategory: 'Highway Tolls', icon: '🛣️', aliases: ['expressway', 'southern expressway'] },
  { id: 'vehicle-service', name: 'Vehicle Servicing', category: 'Vehicle Maintenance', subcategory: 'Service', icon: '🔧', aliases: ['auto miraj', 'service'] },
];

export function getTransportAnalytics(items = [], today = new Date()) {
  const monthItems = items.filter(i => {
    const d = new Date(i.date);
    return i.type === 'expense' && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
  });

  let rideHailing = 0;
  let foodDelivery = 0;
  let fuel = 0;
  let publicTransport = 0;
  let uber = 0;
  let pickme = 0;

  for (const item of monthItems) {
    const amt = Number(item.amount || 0);
    const merchant = (item.merchant || item.note || '').toLowerCase();
    const isFoodDelivery = item.subcategory === 'Food Delivery' || merchant.includes('eats') || merchant.includes('pickme food');

    if (isFoodDelivery) {
      foodDelivery += amt;
    } else if (item.category === 'Fuel') {
      fuel += amt;
    } else if (['SLTB Bus', 'Private Bus', 'Train'].includes(item.subcategory)) {
      publicTransport += amt;
    } else if (item.category === 'Transport' || item.category === 'Three-Wheelers') {
      rideHailing += amt;
      if (merchant.includes('uber')) uber += amt;
      if (merchant.includes('pickme')) pickme += amt;
    }
  }

  return { rideHailing, foodDelivery, fuel, publicTransport, uber, pickme };
}
