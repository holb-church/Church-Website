// ─────────────────────────────────────────────────────────────
// CHURCH DETAILS — edit this one file to update the whole site.
// Leave a value as '' to hide the feature that depends on it.
// ─────────────────────────────────────────────────────────────
export const site = {
  name: 'House of Living Bread',
  // The name with "Church", used where visitors and Google need to know what we are.
  fullName: 'House of Living Bread Church',
  shortName: 'HOLB',
  // Other names people search for. Used in Google's structured data so every spelling points to this church.
  alternateNames: ['HOLB', 'HOLB Church', 'House of Living Bread Church', 'House of Living Bread Church Vancouver', 'House of Living Bread Vancouver'],
  // The live web address, no trailing slash. Used for Google, the sitemap and share previews.
  // holb.ca is the main domain. www.holb.ca, houseoflivingbread.com and holb.church redirect here (Vercel → Settings → Domains).
  url: process.env.SITE_URL || (process.env.VERCEL ? 'https://holb.ca' : 'http://localhost:4321'),

  tagline: 'A place to encounter Jesus, a family to belong to, and a life to grow in.',

  address: {
    street: '6625 Fraser St',
    city: 'Vancouver',
    region: 'BC',
    postalCode: 'V5X 3T6',
    country: 'CA',
  },
  // Where we are, in plain words. Checked against OpenStreetMap (Dec 2026): 6625 Fraser St sits in the Sunset neighbourhood.
  neighbourhood: 'Sunset',
  area: 'South Vancouver',
  crossStreets: 'between East 50th and 51st Avenue',
  // How to reach the door: it is at the back of the building, not on Fraser Street.
  // Parking is left out on purpose until the pastor has confirmed it. Photos of the route can be added later.
  entrance: {
    short: 'Around the back. Follow our sign out front.',
    steps: "Don't worry if the front of the building looks quiet. We meet around the back! Follow our sign out front, turn left onto East 50th Avenue, then left again into the lane, and you'll find the door.",
  },
  // Map pin for Google's structured data (OpenStreetMap, Dec 2026).
  geo: { lat: 49.22429, lng: -123.09121 },
  // The church's Google Business Profile on Google Maps (same listing as the review link below).
  googleMapsUrl: 'https://maps.google.com/?cid=4434609177800900453',
  // Shown in the footer, contact page and directions. Leave empty to hide every phone link.
  phone: '604-404-8556',
  // Forwards to the church Gmail (Namecheap → holb.ca → Redirect Email). Replies go out as this address via Gmail "Send mail as".
  email: 'info@holb.ca',

  // The Sunday service. `end` is when the service finishes; fellowship continues after it.
  services: [
    { name: 'Sunday Service', day: 'Sunday', dayShort: 'Su', start: '10:00', end: '11:30', label: 'Sundays at 10 a.m.' },
  ],
  // What happens around the service, shown on Plan a Visit and the home page.
  sundayFlow: [
    { time: '9:30 a.m.', title: 'Coffee is on', text: 'Come early, grab a cup and meet a few friendly faces before we start.' },
    { time: '10 a.m.', title: 'Service starts', text: 'We worship, pray and open the Bible together.' },
    { time: '11:30 a.m.', title: 'Stay a while', text: 'The service ends, but the conversation keeps going. The pastors are always around to pray with anyone who would like it.' },
  ],

  // Transit directions from major hubs, shown under the map on Plan a Visit.
  // Checked November 2026 against TransLink route and stop listings and OpenStreetMap:
  // the church is on Fraser Street between E 50th and E 51st Avenue, about 150 m south of 49th Avenue.
  // The 49 runs along 49th Avenue between Metrotown and Langara-49th Avenue stations and stops at Fraser Street.
  // The 8 runs from Waterfront Station along Main Street and Fraser Street; its southbound stop
  // "Fraser St @ E 51 Ave" (#50795) is next to the church. The R2 RapidBus links Brentwood Town Centre and Metrotown.
  transit: [
    { from: 'Metrotown Station', line: 'Expo Line', steps: 'Take the 49 bus toward UBC and get off at Fraser Street. Walk south on Fraser for about two minutes.' },
    { from: 'Langara–49th Avenue Station', line: 'Canada Line', steps: 'Take the 49 bus toward Metrotown and get off at Fraser Street. Walk south on Fraser for about two minutes.' },
    { from: 'Waterfront or Main Street–Science World', line: 'Downtown Vancouver', steps: 'Take the 8 Fraser bus heading south and get off at Fraser Street and East 51st Avenue, right by the church.' },
    { from: 'Brentwood Town Centre Station', line: 'Millennium Line', steps: 'Take the R2 RapidBus to Metrotown Station, then follow the Metrotown directions.' },
    { from: 'Surrey, New Westminster and the Expo Line', line: 'Expo Line', steps: 'Every Expo Line train stops at Metrotown Station. Get off there and follow the Metrotown directions.' },
  ],

  // Other regular gatherings, shown on the Get Involved page.
  gatherings: {
    familySunday: { name: 'Family Sunday', when: 'First Sunday of every month', time: '10 a.m.' },
    prayer: { name: 'Friday Night Prayers', when: 'Last Friday of every month', time: '6 p.m. to 7:30 p.m.' },
    houseGroups: { name: 'House Groups', when: 'Every other week', time: '' },
  },

  // Special services. Each one shows on the home page until the day after it, then hides itself.
  specialServices: [
    // `rsvp` adds an RSVP button on the home page; without it the button leads to the directions on Plan a Visit.
    // `label` is the small line above the name. `mark` picks the drawing: 'door' or, when left out, the Christmas bow.
    // For a service that ends after midnight, set `endDate` to the next day.
    { name: 'Christmas Day Service', date: '2026-12-25', time: '10 a.m.', start: '10:00', end: '13:00', coffee: '9:30 a.m.', rsvp: '/rsvp', blurb: 'Celebrate the birth of Jesus with us on Christmas morning, then stay for lunch together. Bring the whole family; everyone is welcome.' },
    { name: 'Crossover Service', label: 'New Year’s Eve', mark: 'door', date: '2026-12-31', time: '11 p.m. to 12:30 a.m.', start: '23:00', endDate: '2027-01-01', end: '00:30', blurb: 'Step into 2027 with us. We will end the year and begin the new one together in worship and prayer. Bring your friends and family; everyone is welcome.' },
  ],

  // Sundays with no service. The home page shows the next Sunday instead and says there is no service, then goes
  // back to normal by itself. Add `familySunday` when Family Sunday moves to another date.
  closedSundays: [
    { date: '2027-01-03', familySunday: '2027-01-10' },
  ],

  social: {
    youtube: 'https://www.youtube.com/@HouseofLivingBread',
    instagram: 'https://www.instagram.com/_houseoflivingbread_/',
    facebook: 'https://www.facebook.com/profile.php?id=61593240080883',
    threads: '',
    x: '',
  },

  // "Review us on Google" link, from Google Business Profile → Read reviews → Get more reviews.
  // Shown in the footer and on the contact page; leave empty to hide.
  reviewUrl: 'https://g.page/r/CWV_gjiN5Yo9EBM/review',

  // YouTube channel ID (starts with "UC"). Find it at youtube.com/account_advanced.
  // When set, the newest sermons appear on the site automatically.
  youtubeChannelId: 'UCyS4xk_5Ct_7Yk0HR08wu0Q',

  // Link to your online giving page. When set, a "Give" page and menu item appear.
  giveUrl: '',

  // Access key from web3forms.com (free; sign up with the church email).
  // When set, forms send straight to the church inbox. When empty, forms open the visitor's email app.
  formKey: 'c9258a26-2afa-4433-9f9f-2cedbb4e5c1d',

  // Christmas RSVP sheet: the Google Apps Script web app URL that adds each RSVP as a row (script in docs/rsvp-sheet.gs).
  // Leave '' to send RSVPs by email only.
  rsvpSheetUrl: 'https://script.google.com/macros/s/AKfycbwh1t2YW9GcKMASFp1nAzMRQsRbLW1WAEYgIOMq35WvQ_jpKavn5SK0La5qaFZjOrD3/exec',

  // Lead pastors. Their bio is written out on the About page (src/pages/about.astro).
  pastor: { name: 'Pastors Umesh & Sweta Koli', role: 'Founders & Lead Pastors', photo: '/pastors.jpg' },
};

// Today's date in Vancouver. The web server runs on UTC, which is already "tomorrow" by late afternoon here.
export const vancouverToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Vancouver', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

export const fullAddress = `${site.address.street}, ${site.address.city}, ${site.address.region} ${site.address.postalCode}`;
export const mapsLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.name + ', ' + fullAddress)}`;
export const mapsEmbed = `https://www.google.com/maps?q=${encodeURIComponent(fullAddress)}&output=embed`;
export const telLink = site.phone ? 'tel:+1' + site.phone.replace(/\D/g, '') : '';
