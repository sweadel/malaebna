// Initial Seed Data & Bilingual Venue/Match Metadata
const STORAGE_KEY = 'malaebna_v5_state';
const DATES = [
  { id: 'Today', en: 'Today', ar: 'اليوم' },
  { id: 'Tomorrow', en: 'Tomorrow', ar: 'غداً' },
  { id: 'Fri', en: 'Fri', ar: 'الجمعة' },
  { id: 'Sat', en: 'Sat', ar: 'السبت' }
];

function createInitialState() {
  return {
    lang: 'en',
    role: 'player',
    activeTab: 'explore',
    selectedDate: 'Today',
    sport: 'all',
    area: 'all',
    search: '',
    skillFilter: 'all',
    ownerVenueId: 'v1',
    ownerDate: 'Today',
    signedIn: false,
    guestMode: false,
    accountRole: 'guest',
    user: {
      name: 'Tariq Al-Mansour',
      phone: '+962 79 000 0000',
      cliq: 'A1-A7',
      skill: 'Intermediate'
    },
    venues: [
      {
        id: 'v1',
        name: { en: '6 Yard Football', ar: 'ملاعب 6 يارد' },
        area: { en: 'Al-Madina Al-Munawwara St.', ar: 'شارع المدينة المنورة' },
        areaKey: 'Al-Madina St.',
        sport: 'Football',
        price: 30,
        rating: 4.8,
        surface: { en: 'FIFA Certified Turf · 5v5 / 6v6', ar: 'عشب معتمد من فيفا · خماسي / سداسي' },
        img: 'assets/images/six_yard_amman.jpg',
        schedule: {
          Today: [
            { time: '18:00', status: 'booked', note: 'Tariq Squad' },
            { time: '19:00', status: 'open', note: '' },
            { time: '20:00', status: 'waitlist', note: '2 waiting' },
            { time: '21:00', status: 'booked', note: 'MALA-4821 · Tariq Al-Mansour' },
            { time: '22:00', status: 'booked', note: 'Walk-In (Phone)' }
          ],
          Tomorrow: [
            { time: '18:00', status: 'open', note: '' },
            { time: '19:00', status: 'open', note: '' },
            { time: '20:00', status: 'booked', note: 'CS Dept Team' },
            { time: '21:00', status: 'booked', note: 'MALA-4821 · Tariq Al-Mansour' },
            { time: '22:00', status: 'open', note: '' }
          ],
          Fri: [
            { time: '18:00', status: 'booked', note: 'League Match' },
            { time: '19:00', status: 'waitlist', note: '1 waiting' },
            { time: '20:00', status: 'open', note: '' },
            { time: '21:00', status: 'booked', note: 'MALA-4821 · Tariq Al-Mansour' },
            { time: '22:00', status: 'open', note: '' }
          ],
          Sat: [
            { time: '18:00', status: 'open', note: '' },
            { time: '19:00', status: 'open', note: '' },
            { time: '20:00', status: 'open', note: '' },
            { time: '21:00', status: 'booked', note: 'Walk-In' },
            { time: '22:00', status: 'open', note: '' }
          ]
        }
      },
      {
        id: 'v2',
        name: { en: 'Padel Arena Jo', ar: 'بادل أرينا الأردن' },
        area: { en: 'Amman · West', ar: 'عمّان الغربية' },
        areaKey: 'West Amman',
        sport: 'Padel',
        price: 24,
        rating: 4.9,
        surface: { en: 'Panoramic Glass Courts', ar: 'ملاعب بادل زجاجية بانورامية' },
        img: 'assets/images/padel_arena_jo.webp',
        schedule: {
          Today: [
            { time: '18:00', status: 'open', note: '' },
            { time: '19:00', status: 'booked', note: 'Zaid & Omar' },
            { time: '20:00', status: 'open', note: '' },
            { time: '21:00', status: 'waitlist', note: '1 waiting' },
            { time: '22:00', status: 'open', note: '' }
          ],
          Tomorrow: [
            { time: '18:00', status: 'open', note: '' },
            { time: '19:00', status: 'open', note: '' },
            { time: '20:00', status: 'open', note: '' },
            { time: '21:00', status: 'booked', note: 'Monthly Pass' },
            { time: '22:00', status: 'open', note: '' }
          ],
          Fri: [
            { time: '18:00', status: 'open', note: '' },
            { time: '19:00', status: 'open', note: '' },
            { time: '20:00', status: 'booked', note: 'Walk-In' },
            { time: '21:00', status: 'booked', note: 'MALA-4821 · Tariq Al-Mansour' },
            { time: '22:00', status: 'open', note: '' }
          ],
          Sat: [
            { time: '18:00', status: 'open', note: '' },
            { time: '19:00', status: 'booked', note: 'Tournament' },
            { time: '20:00', status: 'open', note: '' },
            { time: '21:00', status: 'booked', note: 'MALA-4821 · Tariq Al-Mansour' },
            { time: '22:00', status: 'open', note: '' }
          ]
        }
      },
      {
        id: 'v3',
        name: { en: 'Trax Amman — Football', ar: 'تراكس عمّان — كرة قدم' },
        area: { en: 'Trax Sports Hub', ar: 'مجمع تراكس الرياضي' },
        areaKey: 'Trax',
        sport: 'Football',
        price: 35,
        rating: 4.7,
        surface: { en: '6-a-Side Turf Courts · Floodlit', ar: 'ملاعب سداسية معشبة · إنارة ليلية' },
        img: 'assets/images/trax_football_amman.webp',
        schedule: {
          Today: [
            { time: '18:00', status: 'open', note: '' },
            { time: '19:00', status: 'open', note: '' },
            { time: '20:00', status: 'booked', note: 'Engineering 7s' },
            { time: '21:00', status: 'booked', note: 'MALA-4821 · Tariq Al-Mansour' },
            { time: '22:00', status: 'open', note: '' }
          ],
          Tomorrow: [
            { time: '18:00', status: 'booked', note: 'Walk-In' },
            { time: '19:00', status: 'open', note: '' },
            { time: '20:00', status: 'open', note: '' },
            { time: '21:00', status: 'booked', note: 'MALA-4821 · Tariq Al-Mansour' },
            { time: '22:00', status: 'open', note: '' }
          ],
          Fri: [
            { time: '18:00', status: 'open', note: '' },
            { time: '19:00', status: 'open', note: '' },
            { time: '20:00', status: 'open', note: '' },
            { time: '21:00', status: 'booked', note: 'Friends Cup' },
            { time: '22:00', status: 'open', note: '' }
          ],
          Sat: [
            { time: '18:00', status: 'open', note: '' },
            { time: '19:00', status: 'open', note: '' },
            { time: '20:00', status: 'open', note: '' },
            { time: '21:00', status: 'booked', note: 'MALA-4821 · Tariq Al-Mansour' },
            { time: '22:00', status: 'open', note: '' }
          ]
        }
      },
      {
        id: 'v4',
        name: { en: 'Trax Amman — Basketball', ar: 'تراكس عمّان — كرة سلة' },
        area: { en: 'Trax Sports Hub', ar: 'مجمع تراكس الرياضي' },
        areaKey: 'Trax',
        sport: 'Basketball',
        price: 20,
        rating: 4.6,
        surface: { en: 'Full & Half Court Booking', ar: 'ملعب كامل أو نصف ملعب' },
        img: 'assets/images/trax_basketball_amman.webp',
        schedule: {
          Today: [
            { time: '18:00', status: 'open', note: '' },
            { time: '19:00', status: 'open', note: '' },
            { time: '20:00', status: 'open', note: '' },
            { time: '21:00', status: 'booked', note: 'Amman Ballers' },
            { time: '22:00', status: 'open', note: '' }
          ],
          Tomorrow: [
            { time: '18:00', status: 'open', note: '' },
            { time: '19:00', status: 'open', note: '' },
            { time: '20:00', status: 'open', note: '' },
            { time: '21:00', status: 'booked', note: 'MALA-4821 · Tariq Al-Mansour' },
            { time: '22:00', status: 'open', note: '' }
          ],
          Fri: [
            { time: '18:00', status: 'open', note: '' },
            { time: '19:00', status: 'booked', note: '3v3 Night' },
            { time: '20:00', status: 'open', note: '' },
            { time: '21:00', status: 'booked', note: 'MALA-4821 · Tariq Al-Mansour' },
            { time: '22:00', status: 'open', note: '' }
          ],
          Sat: [
            { time: '18:00', status: 'open', note: '' },
            { time: '19:00', status: 'open', note: '' },
            { time: '20:00', status: 'open', note: '' },
            { time: '21:00', status: 'booked', note: 'MALA-4821 · Tariq Al-Mansour' },
            { time: '22:00', status: 'open', note: '' }
          ]
        }
      }
    ],
    openMatches: [
      {
        id: 'om1',
        venueId: 'v1',
        date: 'Tomorrow',
        slotTime: '21:00',
        venue: { en: '6 Yard Football', ar: 'ملاعب 6 يارد' },
        sport: 'Football',
        skill: 'Intermediate',
        time: { en: 'Tomorrow · 21:00', ar: 'غداً · 21:00' },
        distance: '1.8 km',
        costPerPlayer: 3.0,
        joined: 8,
        total: 10,
        neededPos: { en: '1 GK, 1 Defender', ar: 'حارس، مدافع' },
        userJoined: false
      },
      {
        id: 'om2',
        venueId: 'v2',
        date: 'Tomorrow',
        slotTime: '19:00',
        venue: { en: 'Padel Arena Jo', ar: 'بادل أرينا الأردن' },
        sport: 'Padel',
        skill: 'Casual',
        time: { en: 'Tomorrow · 19:00', ar: 'غداً · 19:00' },
        distance: '2.4 km',
        costPerPlayer: 6.0,
        joined: 3,
        total: 4,
        neededPos: { en: 'Any Position', ar: 'أي مركز' },
        userJoined: false
      },
      {
        id: 'om3',
        venueId: 'v3',
        date: 'Fri',
        slotTime: '20:00',
        venue: { en: 'Trax Amman — Football', ar: 'تراكس عمّان — كرة قدم' },
        sport: 'Football',
        skill: 'Competitive',
        time: { en: 'Fri · 20:00', ar: 'الجمعة · 20:00' },
        distance: '0.9 km',
        costPerPlayer: 2.5,
        joined: 11,
        total: 14,
        neededPos: { en: '2 Midfielders, 1 Striker', ar: 'لاعبا وسط، مهاجم' },
        userJoined: false
      }
    ],
    bookings: [
      {
        id: 'MALA-4821',
        venueId: 'v1',
        venue: { en: '6 Yard Football', ar: 'ملاعب 6 يارد' },
        date: 'Today',
        time: '21:00',
        totalPrice: 30,
        splitCount: 10,
        openMatchmaking: true,
        missingSpots: 2,
        roster: [
          { name: 'Tariq Al-Mansour (Captain)', pos: 'MID', status: 'Paid via CliQ' },
          { name: 'Mohammad Jamal', pos: 'DEF', status: 'Paid via CliQ' },
          { name: 'Mohammad Akram', pos: 'FWD', status: 'Cash on Arrival' },
          { name: 'Mohammad Nasser', pos: 'GK', status: 'Pending' }
        ],
        requests: [
          { name: 'Zaid Al-Khatib', pos: 'DEF', rating: '96%' }
        ],
        chat: [
          { sender: 'Tariq', time: '18:10', text: { en: 'Pitch 2 is confirmed! Please bring dark shirts.', ar: 'تم تأكيد الملعب رقم 2! يا ريت تجيبوا قمصان غامقة.' } }
        ]
      }
    ],
    activeBookingIdx: 0
  };
}
