// All the facts about our demo service centre.
// Priya answers prices and timings ONLY from this file.

export const centre = {
  name: 'Sharma Auto Service',
  city: 'Hapur',
  address: 'Delhi Road, near Bus Stand, Hapur, Uttar Pradesh',
  phone: '98765 43210',

  // Timings (24-hour clock). 9 = 9 AM, 19 = 7 PM.
  openHour: 9,
  closeHour: 19,
  closedDay: 'Tuesday', // weekly off
  maxVehiclesPerSlot: 2, // slots are every 1 hour
};

// Prices in rupees. Bike and scooter share the same price list.
export const services = {
  bike: [
    { name: 'General Service', price: 599, note: 'Engine oil, air filter cleaning, chain and brake adjustment' },
    { name: 'Engine Oil Change', price: 399, note: 'Includes 1 litre engine oil' },
    { name: 'Brake Check', price: 149, note: 'Brake check and adjustment, brake shoe/pad extra if needed' },
    { name: 'Washing', price: 149, note: 'Foam wash and polish' },
    { name: 'Chain Cleaning and Lubrication', price: 99, note: '' },
    { name: 'Battery Check', price: 49, note: 'New battery price extra' },
    { name: 'Special Condition Check', price: 99, note: 'Mechanic inspection fee; repair cost told after checking' },
  ],
  car: [
    { name: 'General Service', price: 2999, note: 'Engine oil, oil filter, air filter, 25-point check' },
    { name: 'Engine Oil Change', price: 1899, note: 'Includes engine oil and oil filter' },
    { name: 'Brake Check', price: 499, note: 'Brake pads/shoes extra if needed' },
    { name: 'Washing', price: 499, note: 'Foam wash, interior vacuum and tyre polish' },
    { name: 'Wheel Alignment and Balancing', price: 699, note: '' },
    { name: 'AC Service', price: 1499, note: 'Gas top-up extra if needed' },
    { name: 'Special Condition Check', price: 199, note: 'Mechanic inspection fee; repair cost told after checking' },
  ],
};

// Bike and scooter use the bike price list.
export function priceListFor(vehicleType) {
  return vehicleType === 'car' ? services.car : services.bike;
}

// All one-hour slots in a day: ["09:00", "10:00", ..., "18:00"].
// Last slot is 6 PM because the centre closes at 7 PM.
export const allSlots = [];
for (let hour = centre.openHour; hour < centre.closeHour; hour++) {
  allSlots.push(String(hour).padStart(2, '0') + ':00');
}
