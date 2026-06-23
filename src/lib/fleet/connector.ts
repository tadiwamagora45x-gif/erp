const FLEET_API = process.env.FLEETCOMMAND_API_URL || 'https://fleet.mineazy.co.zw/api';

async function fetchFleet(endpoint: string): Promise<any[]> {
  const res = await fetch(`${FLEET_API}${endpoint}`);
  if (!res.ok) throw new Error(`FleetCommand API error: ${res.status}`);
  return res.json();
}

export async function fetchFleetVehicles(): Promise<any[]> {
  return fetchFleet('/trucks');
}

export async function fetchFleetDrivers(): Promise<any[]> {
  return fetchFleet('/drivers');
}

export async function fetchFleetTrips(): Promise<any[]> {
  return fetchFleet('/jobs');
}

export async function fetchFleetMaintenance(): Promise<any[]> {
  return fetchFleet('/maintenance');
}

export async function fetchFleetFuelLogs(): Promise<any[]> {
  return fetchFleet('/fuel-logs');
}

async function syncCollection(prisma: any, fetcher: () => Promise<any[]>, upsertFn: (prisma: any, item: any) => Promise<void>): Promise<number> {
  const items = await fetcher();
  for (const item of items) {
    try { await upsertFn(prisma, item); } catch (e) { /* skip duplicates */ }
  }
  return items.length;
}

export async function syncAllFleetData(prisma: any): Promise<{ vehicles: number; drivers: number; trips: number; maintenance: number; fuel: number }> {
  const [vehicles, drivers, trips, maintenance, fuel] = await Promise.all([
    syncCollection(prisma, fetchFleetVehicles, async (p, v) => {
      await p.fleetVehicle.upsert({
        where: { fleetId: v.id },
        update: {
          plateNumber: v.plateNumber || '',
          type: v.type || '',
          model: v.model || '',
          capacity: v.capacity || '',
          status: v.status || 'Idle',
          fuelRate: Number(v.fuelRate) || 0,
          mileage: Number(v.mileage) || 0,
          nextServiceMileage: Number(v.nextServiceMileage) || 20000,
          lastServiceDate: v.lastServiceDate || null,
          driverId: v.driverId || null,
          driverName: v.assignedDriverName || null,
          imageUrl: v.imageUrl || null,
        },
        create: {
          id: v.id, fleetId: v.id,
          plateNumber: v.plateNumber || '',
          type: v.type || '', model: v.model || '',
          capacity: v.capacity || '', status: v.status || 'Idle',
          fuelRate: Number(v.fuelRate) || 0,
          mileage: Number(v.mileage) || 0,
          nextServiceMileage: Number(v.nextServiceMileage) || 20000,
          lastServiceDate: v.lastServiceDate || null,
          driverId: v.driverId || null,
          driverName: v.assignedDriverName || null,
          imageUrl: v.imageUrl || null,
        },
      });
    }),
    syncCollection(prisma, fetchFleetDrivers, async (p, d) => {
      await p.fleetDriver.upsert({
        where: { fleetId: d.id },
        update: {
          name: d.name || '', status: d.status || 'Off Duty',
          licenseClass: d.licenseClass || null,
          assignedTruckId: d.assignedTruckId || null,
          assignedTruckPlate: d.assignedTruckPlate || null,
          phone: d.phone || null, email: d.email || null,
          rating: Number(d.rating) || 5.0,
          tripsCompleted: Number(d.tripsCompleted) || 0,
          idNumber: d.idNumber || null,
        },
        create: {
          id: d.id, fleetId: d.id,
          name: d.name || '', status: d.status || 'Off Duty',
          licenseClass: d.licenseClass || null,
          assignedTruckId: d.assignedTruckId || null,
          assignedTruckPlate: d.assignedTruckPlate || null,
          phone: d.phone || null, email: d.email || null,
          rating: Number(d.rating) || 5.0,
          tripsCompleted: Number(d.tripsCompleted) || 0,
          idNumber: d.idNumber || null,
        },
      });
    }),
    syncCollection(prisma, fetchFleetTrips, async (p, t) => {
      await p.fleetTrip.upsert({
        where: { fleetId: t.id },
        update: {
          title: t.title || '', cargoType: t.cargoType || null,
          weight: Number(t.weight) || 0,
          source: t.source || null, destination: t.destination || null,
          status: t.status || 'Pending',
          driverId: t.driverId || null, driverName: t.driverName || null,
          truckId: t.truckId || null, truckPlate: t.truckPlate || null,
          scheduledDate: t.scheduledDate || null,
          dispatchTime: t.dispatchTime || null,
          completionTime: t.completionTime || null,
          fuelAllocated: Number(t.fuelAllocated) || 0,
          income: Number(t.income) || 0,
        },
        create: {
          id: t.id, fleetId: t.id,
          title: t.title || '', cargoType: t.cargoType || null,
          weight: Number(t.weight) || 0,
          source: t.source || null, destination: t.destination || null,
          status: t.status || 'Pending',
          driverId: t.driverId || null, driverName: t.driverName || null,
          truckId: t.truckId || null, truckPlate: t.truckPlate || null,
          scheduledDate: t.scheduledDate || null,
          dispatchTime: t.dispatchTime || null,
          completionTime: t.completionTime || null,
          fuelAllocated: Number(t.fuelAllocated) || 0,
          income: Number(t.income) || 0,
        },
      });
    }),
    syncCollection(prisma, fetchFleetMaintenance, async (p, m) => {
      await p.fleetMaintenance.upsert({
        where: { fleetId: m.id },
        update: {
          truckId: m.truckId || '', truckPlate: m.truckPlate || null,
          serviceType: m.serviceType || '', cost: Number(m.cost) || 0,
          status: m.status || 'Scheduled',
          scheduledDate: m.scheduledDate || null,
          completedDate: m.completedDate || null,
          technicianName: m.technicianName || null,
          notes: m.notes || null, priority: m.priority || 'Medium',
        },
        create: {
          id: m.id, fleetId: m.id,
          truckId: m.truckId || '', truckPlate: m.truckPlate || null,
          serviceType: m.serviceType || '', cost: Number(m.cost) || 0,
          status: m.status || 'Scheduled',
          scheduledDate: m.scheduledDate || null,
          completedDate: m.completedDate || null,
          technicianName: m.technicianName || null,
          notes: m.notes || null, priority: m.priority || 'Medium',
        },
      });
    }),
    syncCollection(prisma, fetchFleetFuelLogs, async (p, f) => {
      await p.fleetFuelLog.upsert({
        where: { fleetId: f.id },
        update: {
          truckId: f.truckId || '', truckPlate: f.truckPlate || null,
          driverId: f.driverId || '', driverName: f.driverName || null,
          litres: Number(f.litres) || 0, cost: Number(f.cost) || 0,
          odometer: Number(f.odometer) || 0,
          location: f.location || null, date: f.date || null,
          fuelType: f.fuelType || 'Diesel',
        },
        create: {
          id: f.id, fleetId: f.id,
          truckId: f.truckId || '', truckPlate: f.truckPlate || null,
          driverId: f.driverId || '', driverName: f.driverName || null,
          litres: Number(f.litres) || 0, cost: Number(f.cost) || 0,
          odometer: Number(f.odometer) || 0,
          location: f.location || null, date: f.date || null,
          fuelType: f.fuelType || 'Diesel',
        },
      });
    }),
  ]);

  return { vehicles, drivers, trips, maintenance, fuel };
}
