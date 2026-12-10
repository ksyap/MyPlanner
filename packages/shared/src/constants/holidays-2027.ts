export type HolidayRegion = 'national' | 'kl' | 'selangor' | 'custom';

export interface SeedHoliday2027 {
  date: string;
  name: string;
  region: Exclude<HolidayRegion, 'custom'>;
  isReplacement: boolean;
  notes?: string;
}

/**
 * 2027 Malaysian Public Holidays (National + Kuala Lumpur + Selangor).
 * Islamic lunar dates (Hari Raya Aidilfitri, Aidiladha, Awal Muharram, Maulidur Rasul)
 * are based on the official astronomical calendar and may shift by 1 day upon moonsighting;
 * all records are editable/toggleable in the Calendar module.
 */
export const MALAYSIA_HOLIDAYS_2027: readonly SeedHoliday2027[] = [
  {
    date: '2027-01-01',
    name: "New Year's Day",
    region: 'national',
    isReplacement: false,
    notes: 'Observed in KL, Selangor, and most Malaysian states.',
  },
  {
    date: '2027-01-22',
    name: 'Thaipusam',
    region: 'national',
    isReplacement: false,
    notes: 'Observed in Kuala Lumpur, Selangor, Penang, Perak, Johor, Negeri Sembilan & Putrajaya.',
  },
  {
    date: '2027-02-01',
    name: 'Federal Territory Day',
    region: 'kl',
    isReplacement: false,
    notes: 'Observed in Kuala Lumpur, Putrajaya, and Labuan.',
  },
  {
    date: '2027-02-06',
    name: 'Chinese New Year (Day 1)',
    region: 'national',
    isReplacement: false,
  },
  {
    date: '2027-02-07',
    name: 'Chinese New Year (Day 2)',
    region: 'national',
    isReplacement: false,
  },
  {
    date: '2027-02-08',
    name: 'Chinese New Year (Replacement Holiday)',
    region: 'national',
    isReplacement: true,
    notes: 'Replacement for Day 2 falling on Sunday.',
  },
  {
    date: '2027-02-24',
    name: 'Nuzul al-Quran',
    region: 'national',
    isReplacement: false,
    notes: 'Observed in KL, Selangor, and most states (subject to Islamic calendar).',
  },
  {
    date: '2027-03-10',
    name: 'Hari Raya Aidilfitri (Day 1)',
    region: 'national',
    isReplacement: false,
    notes: 'Subject to official moonsighting.',
  },
  {
    date: '2027-03-11',
    name: 'Hari Raya Aidilfitri (Day 2)',
    region: 'national',
    isReplacement: false,
    notes: 'Subject to official moonsighting.',
  },
  {
    date: '2027-05-01',
    name: 'Labour Day',
    region: 'national',
    isReplacement: false,
  },
  {
    date: '2027-05-17',
    name: 'Hari Raya Aidiladha',
    region: 'national',
    isReplacement: false,
    notes: 'Subject to official moonsighting.',
  },
  {
    date: '2027-05-20',
    name: 'Wesak Day',
    region: 'national',
    isReplacement: false,
  },
  {
    date: '2027-06-06',
    name: 'Awal Muharram (Maal Hijrah)',
    region: 'national',
    isReplacement: false,
    notes: 'Islamic New Year (1 Muharram 1449H).',
  },
  {
    date: '2027-06-07',
    name: "Yang di-Pertuan Agong's Official Birthday",
    region: 'national',
    isReplacement: false,
    notes: 'First Monday of June; also coincides with Awal Muharram Sunday replacement.',
  },
  {
    date: '2027-08-15',
    name: 'Maulidur Rasul',
    region: 'national',
    isReplacement: false,
    notes: "Prophet Muhammad's Birthday (12 Rabiulawal 1449H).",
  },
  {
    date: '2027-08-16',
    name: 'Maulidur Rasul (Replacement Holiday)',
    region: 'national',
    isReplacement: true,
    notes: 'Replacement for Maulidur Rasul falling on Sunday (applicable in KL & Selangor).',
  },
  {
    date: '2027-08-31',
    name: 'National Day (Hari Merdeka)',
    region: 'national',
    isReplacement: false,
  },
  {
    date: '2027-09-16',
    name: 'Malaysia Day',
    region: 'national',
    isReplacement: false,
  },
  {
    date: '2027-10-28',
    name: 'Deepavali',
    region: 'national',
    isReplacement: false,
    notes: 'National holiday except Sarawak.',
  },
  {
    date: '2027-12-11',
    name: 'Birthday of the Sultan of Selangor',
    region: 'selangor',
    isReplacement: false,
    notes: 'Observed in Selangor.',
  },
  {
    date: '2027-12-25',
    name: 'Christmas Day',
    region: 'national',
    isReplacement: false,
  },
];
