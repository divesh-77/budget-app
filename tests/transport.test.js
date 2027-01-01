import test from 'node:test';
import assert from 'node:assert/strict';
import { getTransportAnalytics } from '../src/utils/transport.js';

test('getTransportAnalytics separates Uber/PickMe ride-hailing from food delivery', () => {
  const now = new Date('2027-01-15T10:00:00.000Z');
  const items = [
    { type: 'expense', category: 'Transport', merchant: 'Uber', amount: 1200, date: '2027-01-10T10:00:00.000Z' },
    { type: 'expense', category: 'Food', subcategory: 'Food Delivery', merchant: 'Uber Eats', amount: 2500, date: '2027-01-10T12:00:00.000Z' },
    { type: 'expense', category: 'Transport', merchant: 'PickMe', amount: 800, date: '2027-01-11T10:00:00.000Z' },
    { type: 'expense', category: 'Fuel', merchant: 'Ceypetco', amount: 5000, date: '2027-01-12T10:00:00.000Z' },
  ];
  const stats = getTransportAnalytics(items, now);
  assert.equal(stats.uber, 1200);
  assert.equal(stats.pickme, 800);
  assert.equal(stats.rideHailing, 2000);
  assert.equal(stats.foodDelivery, 2500);
  assert.equal(stats.fuel, 5000);
});
