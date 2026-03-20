import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create admin user
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@jewishdenver.app';
  const adminPass  = process.env.SEED_ADMIN_PASSWORD ?? 'Admin1234!';

  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existing) {
    await prisma.user.create({
      data: {
        firstName:     'Admin',
        lastName:      'User',
        email:         adminEmail,
        passwordHash:  await bcrypt.hash(adminPass, 12),
        role:          'ADMIN',
        emailVerified: true,
      },
    });
    console.log(`Created admin: ${adminEmail}`);
  } else {
    console.log(`Admin already exists: ${adminEmail}`);
  }

  // Seed amenities from mock data
  const amenities = [
    { name: 'Congregation Zera Abraham',      category: 'synagogue',        address: '1560 Winona Ct, Denver, CO 80204',                    lat: 39.7414862, lng: -105.0471977, denomination: 'Orthodox', tags: ['Orthodox','West Denver','Daily Minyan'] },
    { name: 'Denver Community Kollel',         category: 'synagogue',        address: '5080 W 14th Ave, Denver, CO 80204',                   lat: 39.7383646, lng: -105.0518150, denomination: 'Orthodox', tags: ['Orthodox','West Denver','Learning'] },
    { name: 'Bais Menachem Chabad',            category: 'synagogue',        address: '1880 S Oneida St, Denver, CO 80224',                  lat: 39.7091434, lng: -104.9219875, denomination: 'Chabad',   tags: ['Chabad','East Denver'] },
    { name: 'East Denver Orthodox Shul',       category: 'synagogue',        address: '1885 S Oneida St, Denver, CO 80224',                  lat: 39.7133428, lng: -104.9219380, denomination: 'Orthodox', tags: ['Orthodox','East Denver'] },
    { name: 'Young Israel of Denver',          category: 'synagogue',        address: '6445 E Ohio Ave, Denver, CO 80224',                   lat: 39.7084793, lng: -104.9125816, denomination: 'Orthodox', tags: ['Orthodox','East Denver'] },
    { name: 'Aish of the Rockies',             category: 'synagogue',        address: '9550 E Belleview Ave, Greenwood Village, CO 80111',   lat: 39.6237440, lng: -104.8775418, denomination: 'Modern Orthodox', tags: ['Modern Orthodox','SE Denver','Eruv'] },
    { name: 'East Side Kosher Deli',           category: 'kosher_restaurant',address: '499 S Elm St, Denver, CO 80246',                      lat: 39.7077,    lng: -104.9302,    certificationBody: 'Scroll K', certificationLevel: 'glatt', tags: ['Glatt','Deli'] },
    { name: 'Brooklyn Pizza',                  category: 'kosher_restaurant',address: '6350 E Hampden Ave, Denver, CO 80222',                lat: 39.7015,    lng: -104.9115,    certificationBody: 'Scroll K', certificationLevel: 'standard', tags: ['Pizza','Dairy'] },
    { name: 'ASLI Mediterranean Grill',        category: 'kosher_restaurant',address: '2005 E Arapahoe Rd, Centennial, CO 80122',            lat: 39.6988,    lng: -104.9072,    certificationBody: 'Scroll K', certificationLevel: 'glatt', tags: ['Mediterranean','Glatt'] },
    { name: "Rosenberg's Kosher",              category: 'bakery',           address: '725 E 26th Ave, Denver, CO 80205',                    lat: 39.6989,    lng: -104.9112,    certificationBody: 'Scroll K', certificationLevel: 'pas_yisroel', tags: ['Bakery','Pas Yisroel'] },
    { name: 'King Soopers #35 (Kosher Dept)',  category: 'kosher_grocery',   address: '500 S Oneida St, Denver, CO 80224',                   lat: 39.7007,    lng: -104.9112,    tags: ['Grocery','Scroll K'] },
    { name: 'Mikvah of West Denver',           category: 'mikveh',           address: '1404 Quitman St, Denver, CO 80204',                   lat: 39.7387999, lng: -105.0401699, phone: '(720) 881-8811', website: 'https://denvermikvah.com', tags: ['West Denver'] },
    { name: 'Mikvah of East Denver',           category: 'mikveh',           address: '290 S Leyden St, Denver, CO 80224',                   lat: 39.7116306, lng: -104.9149997, phone: '(303) 320-6633', website: 'https://mikvahofeastdenver.org', tags: ['East Denver'] },
    { name: 'Denver Jewish Day School (DJDS)', category: 'jewish_school',    address: '2450 S Wabash St, Denver, CO 80231',                  lat: 39.6722622, lng: -104.8885182, phone: '(303) 369-0663', website: 'https://www.denverjds.org', tags: ['K-12','Pluralistic'] },
    { name: 'Hillel Academy of Denver',        category: 'jewish_school',    address: '450 S Hudson St, Denver, CO 80246',                   lat: 39.7085778, lng: -104.9231056, phone: '(303) 333-1511', tags: ['Orthodox','PreK-8'] },
    { name: 'Staenberg-Loup JCC',              category: 'jewish_center',    address: '350 S Dahlia St, Denver, CO 80246',                   lat: 39.7095768, lng: -104.9298978, phone: '(303) 399-2660', website: 'https://www.denverjcc.org', tags: ['Fitness','Pool','Community'] },
    { name: 'Staybridge Suites Cherry Creek',  category: 'accommodation',    address: '4220 E Virginia Ave, Glendale, CO 80246',             lat: 39.7071774, lng: -104.9382113, phone: '(303) 321-5757', tags: ['Within Eruv','East Denver'] },
    { name: 'Hyatt Place Denver Tech Center',  category: 'accommodation',    address: '8300 E Crescent Pkwy, Greenwood Village, CO 80111',   lat: 39.6238338, lng: -104.8921095, phone: '(303) 804-0700', tags: ['Within Eruv','SE Denver'] },
  ] as const;

  let created = 0;
  for (const a of amenities) {
    const ex = await prisma.amenity.findFirst({ where: { name: a.name } });
    if (!ex) {
      await prisma.amenity.create({ data: { ...a, tags: [...a.tags], services: [] } });
      created++;
    }
  }
  console.log(`Seeded ${created} amenities (${amenities.length - created} already existed)`);
}

main()
  .then(() => { console.log('Seed complete'); process.exit(0); })
  .catch(err => { console.error('Seed failed:', err); process.exit(1); })
  .finally(() => prisma.$disconnect());
