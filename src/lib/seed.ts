import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from './prisma';

async function seed() {
  console.log('Seeding database...');

  // ── Admin user ─────────────────────────────────────────────
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@jewishdenver.app';
  const adminPass  = process.env.SEED_ADMIN_PASSWORD ?? 'Admin123!';

  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existing) {
    await prisma.user.create({
      data: {
        email:         adminEmail,
        passwordHash:  await bcrypt.hash(adminPass, 12),
        firstName:     'Admin',
        lastName:      'User',
        role:          'ADMIN',
        emailVerified: true,
      },
    });
    console.log(`Created admin: ${adminEmail}`);
  }

  // ── Amenities ─────────────────────────────────────────────

  const amenities = [
    // Synagogues — West Denver
    { name: 'Congregation Zera Abraham', category: 'synagogue' as const, address: '1560 Winona Ct, Denver, CO 80204', lat: 39.7414862, lng: -105.0471977, phone: '(303) 825-7517', website: 'https://www.zeraabraham.com', denomination: 'Orthodox', description: 'Historic West Denver Orthodox synagogue serving the community since 1959.', tags: ['Orthodox', 'West Denver', 'Daily Minyan', 'Historic'] },
    { name: 'Denver Community Kollel', category: 'synagogue' as const, address: '5080 W 14th Ave, Denver, CO 80204', lat: 39.7383646, lng: -105.0518150, phone: '(303) 623-5655', website: 'https://www.denverkollel.org', denomination: 'Orthodox', description: 'Torah learning center and synagogue in West Denver.', tags: ['Orthodox', 'West Denver', 'Torah Learning'] },
    { name: 'Yeshiva Toras Chaim', category: 'synagogue' as const, address: '1555 Stuart St, Denver, CO 80204', lat: 39.7418161, lng: -105.0438035, denomination: 'Orthodox', description: 'Orthodox yeshiva and synagogue in West Denver.', tags: ['Orthodox', 'West Denver', 'Yeshiva'] },
    // Synagogues — East Denver
    { name: 'Bais Menachem Chabad', category: 'synagogue' as const, address: '6100 E Colfax Ave, Denver, CO 80220', lat: 39.7091434, lng: -104.9219875, phone: '(303) 388-4448', website: 'https://www.chabaddenver.com', denomination: 'Chabad', description: 'Chabad house serving East Denver with daily minyan and outreach.', tags: ['Chabad', 'East Denver', 'Daily Minyan'] },
    { name: 'Young Israel of Denver', category: 'synagogue' as const, address: '6445 E Ohio Ave, Denver, CO 80224', lat: 39.7084793, lng: -104.9125816, phone: '(303) 756-2521', website: 'https://www.youngisraeldenver.com', denomination: 'Orthodox', description: 'Modern Orthodox synagogue in East Denver.', tags: ['Orthodox', 'East Denver', 'Modern Orthodox'] },
    { name: 'BMH-BJ / Shaarei Simcha', category: 'synagogue' as const, address: '560 S Monaco Pkwy, Denver, CO 80224', lat: 39.7057127, lng: -104.9123091, phone: '(303) 388-4210', website: 'https://www.bmhbj.org', denomination: 'Orthodox', description: 'One of Denver\'s largest Orthodox synagogues.', tags: ['Orthodox', 'East Denver', 'Large Congregation'] },
    // Kosher Food
    { name: 'East Side Kosher Deli', category: 'kosher_restaurant' as const, address: '499 S Elm St, Denver, CO 80246', lat: 39.7077, lng: -104.9302, phone: '(303) 322-9862', website: 'https://www.eastsidekosherdeli.com', certificationBody: 'Scroll K', certificationLevel: 'glatt' as const, description: 'Denver\'s premier kosher deli — glatt meat, takeout, catering.', tags: ['Glatt', 'Deli', 'Catering', 'East Denver'] },
    { name: 'Brooklyn Pizza', category: 'kosher_restaurant' as const, address: '6250 E Yale Ave, Denver, CO 80222', lat: 39.7015, lng: -104.9115, certificationBody: 'Scroll K', certificationLevel: 'cholov_yisroel' as const, description: 'Kosher dairy pizza. Cholov Yisroel.', tags: ['Dairy', 'Pizza', 'CY', 'East Denver'] },
    { name: "Rosenberg's Kosher", category: 'bakery' as const, address: '6450 E Hampden Ave, Denver, CO 80222', lat: 39.6989, lng: -104.9112, certificationBody: 'Scroll K', certificationLevel: 'pas_yisroel' as const, description: 'Kosher bakery. Pas Yisroel. Friday and Sunday only.', hours: { 'Fri': '6:00 AM – 2:00 PM', 'Sun': '7:00 AM – 1:00 PM' }, tags: ['Bakery', 'Pas Yisroel', 'Challahs'] },
    // Groceries
    { name: 'King Soopers #35 (Kosher Bakery)', category: 'kosher_grocery' as const, address: '500 S Monaco Pkwy, Denver, CO 80224', lat: 39.7007, lng: -104.9112, phone: '(303) 333-0400', certificationBody: 'Scroll K', description: 'Full kosher bakery department.', tags: ['Grocery', 'Kosher Bakery', 'East Denver'] },
    // Mikvaos
    { name: 'Mikvah of West Denver', category: 'mikveh' as const, address: '1404 Quitman St, Denver, CO 80204', lat: 39.7387999, lng: -105.0401699, phone: '(720) 881-8811', website: 'https://denvermikvah.com', description: 'West Denver mikvah serving the Orthodox community.', tags: ['West Denver', 'By Appointment'] },
    { name: 'Mikvah of East Denver', category: 'mikveh' as const, address: '290 S Leyden St, Denver, CO 80224', lat: 39.7116306, lng: -104.9149997, phone: '(303) 320-6633', website: 'https://mikvahofeastdenver.org', description: 'Beautiful, modern mikvah in East Denver.', rating: 5.0, reviewCount: 6, tags: ['East Denver', 'By Appointment', 'Modern'] },
    // Schools
    { name: 'Denver Jewish Day School (DJDS)', category: 'jewish_school' as const, address: '2450 S Wabash St, Denver, CO 80231', lat: 39.6722622, lng: -104.8885182, phone: '(303) 369-0663', website: 'https://www.denverjds.org', denomination: 'Pluralistic / Community', description: 'Rocky Mountain region\'s only K-12 community Jewish day school.', tags: ['PreK-12', 'Pluralistic', 'College Prep'] },
    { name: 'Hillel Academy of Denver', category: 'jewish_school' as const, address: '450 S Hudson St, Denver, CO 80246', lat: 39.7085778, lng: -104.9231056, phone: '(303) 333-1511', website: 'https://hillelacademyofdenver.com', denomination: 'Orthodox', description: 'Orthodox Jewish day school, PreK–8.', tags: ['Orthodox', 'PreK-8', 'Torah Umesorah'] },
    { name: 'Denver Academy of Torah (DAT)', category: 'jewish_school' as const, address: '6825 E Alameda Ave, Denver, CO 80224', lat: 39.7121047, lng: -104.9090042, phone: '(720) 859-6806', website: 'https://www.datcampus.org', denomination: 'Orthodox', description: 'Orthodox co-ed day school in East Denver.', tags: ['Orthodox', 'East Denver', 'Co-ed'] },
    // JCC
    { name: 'Staenberg-Loup Jewish Community Center', category: 'jewish_center' as const, address: '350 S Dahlia St, Denver, CO 80246', lat: 39.7095768, lng: -104.9298978, phone: '(303) 399-2660', website: 'https://www.denverjcc.org', description: 'Denver\'s hub for Jewish life — fitness, pools, arts, childcare, camps.', rating: 4.4, reviewCount: 196, tags: ['Fitness', 'Pool', 'Childcare', 'Theatre'] },
    // Accommodations
    { name: 'Extended Stay America — Cherry Creek (within Eruv)', category: 'accommodation' as const, address: '4444 Leetsdale Dr, Glendale, CO 80246', lat: 39.7099495, lng: -104.9361019, phone: '(303) 388-3880', website: 'https://www.extendedstayamerica.com', description: 'Extended stay hotel within the East Denver Eruv.', rating: 4.0, reviewCount: 1482, tags: ['Hotel', 'East Denver', 'Within Eruv', 'Kitchen'] },
    { name: 'Staybridge Suites Denver–Cherry Creek (within Eruv)', category: 'accommodation' as const, address: '4220 E Virginia Ave, Glendale, CO 80246', lat: 39.7071774, lng: -104.9382113, phone: '(303) 321-5757', description: 'All-suite hotel within the East Denver Eruv. Free breakfast.', rating: 4.0, reviewCount: 779, tags: ['Hotel', 'East Denver', 'Within Eruv', 'Free Breakfast'] },
    { name: 'Hyatt Place Denver Tech Center (within Eruv)', category: 'accommodation' as const, address: '8300 E Crescent Pkwy, Greenwood Village, CO 80111', lat: 39.6238338, lng: -104.8921095, phone: '(303) 804-0700', description: 'Within SE Denver Eruv, 0.8 miles from Aish of the Rockies.', rating: 4.2, reviewCount: 1004, tags: ['Hotel', 'SE Denver', 'Within Eruv', 'Near Aish'] },
    { name: 'Hampton Inn & Suites Denver Tech Center (within Eruv)', category: 'accommodation' as const, address: '5001 S Ulster St, Denver, CO 80237', lat: 39.6265606, lng: -104.8964568, phone: '(303) 804-9900', description: 'Within SE Denver Eruv, 1.1 miles from Aish. Free breakfast.', rating: 4.4, reviewCount: 1231, tags: ['Hotel', 'SE Denver', 'Within Eruv', 'Free Breakfast'] },
  ];

  let created = 0;
  for (const a of amenities) {
    const ex = await prisma.amenity.findFirst({ where: { name: a.name } });
    if (!ex) { await prisma.amenity.create({ data: a }); created++; }
  }
  console.log(`Created ${created} amenities (${amenities.length - created} already existed)`);

  console.log('Seed complete!');
}

seed()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
