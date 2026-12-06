// Every Nigerian state (and the FCT) with its main cities and towns, for the GetHome Services location pickers.
export const NG_LOCATIONS = {
  'Abia': ['Umuahia', 'Aba', 'Arochukwu', 'Ohafia', 'Bende'],
  'Adamawa': ['Yola', 'Mubi', 'Jimeta', 'Numan', 'Ganye'],
  'Akwa Ibom': ['Uyo', 'Eket', 'Ikot Ekpene', 'Oron', 'Abak'],
  'Anambra': ['Awka', 'Onitsha', 'Nnewi', 'Ekwulobia', 'Agulu'],
  'Bauchi': ['Bauchi', 'Azare', 'Misau', 'Katagum', 'Jama\'are'],
  'Bayelsa': ['Yenagoa', 'Brass', 'Ogbia', 'Sagbama', 'Nembe'],
  'Benue': ['Makurdi', 'Gboko', 'Otukpo', 'Katsina-Ala', 'Vandeikya'],
  'Borno': ['Maiduguri', 'Bama', 'Biu', 'Dikwa', 'Gwoza'],
  'Cross River': ['Calabar', 'Ogoja', 'Ikom', 'Obudu', 'Akamkpa'],
  'Delta': ['Asaba', 'Warri', 'Sapele', 'Ughelli', 'Agbor', 'Effurun'],
  'Ebonyi': ['Abakaliki', 'Afikpo', 'Onueke', 'Ezza', 'Ishiagu'],
  'Edo': ['Benin City', 'Auchi', 'Ekpoma', 'Uromi', 'Igarra'],
  'Ekiti': ['Ado-Ekiti', 'Ikere-Ekiti', 'Oye-Ekiti', 'Ijero-Ekiti', 'Efon-Alaaye'],
  'Enugu': ['Enugu', 'Nsukka', 'Agbani', 'Oji River', 'Awgu'],
  'FCT': ['Abuja', 'Gwagwalada', 'Kuje', 'Bwari', 'Kubwa', 'Lugbe', 'Karu', 'Nyanya', 'Abaji'],
  'Gombe': ['Gombe', 'Kumo', 'Billiri', 'Dukku', 'Bajoga'],
  'Imo': ['Owerri', 'Orlu', 'Okigwe', 'Mbaise', 'Oguta'],
  'Jigawa': ['Dutse', 'Hadejia', 'Kazaure', 'Gumel', 'Ringim'],
  'Kaduna': ['Kaduna', 'Zaria', 'Kafanchan', 'Kagoro', 'Sabon Gari'],
  'Kano': ['Kano', 'Wudil', 'Gaya', 'Rano', 'Bichi'],
  'Katsina': ['Katsina', 'Daura', 'Funtua', 'Malumfashi', 'Dutsin-Ma'],
  'Kebbi': ['Birnin Kebbi', 'Argungu', 'Yauri', 'Zuru', 'Jega'],
  'Kogi': ['Lokoja', 'Okene', 'Kabba', 'Idah', 'Ankpa'],
  'Kwara': ['Ilorin', 'Offa', 'Omu-Aran', 'Lafiagi', 'Jebba'],
  'Lagos': ['Ikeja', 'Lekki', 'Victoria Island', 'Ikoyi', 'Yaba', 'Surulere', 'Ajah', 'Ikorodu', 'Badagry', 'Epe', 'Festac', 'Gbagada', 'Maryland', 'Magodo', 'Apapa', 'Oshodi', 'Alimosho'],
  'Nasarawa': ['Lafia', 'Keffi', 'Akwanga', 'Karu', 'Nasarawa'],
  'Niger': ['Minna', 'Bida', 'Suleja', 'Kontagora', 'New Bussa'],
  'Ogun': ['Abeokuta', 'Ijebu-Ode', 'Sagamu', 'Ota', 'Ilaro', 'Mowe', 'Ifo'],
  'Ondo': ['Akure', 'Ondo', 'Owo', 'Ikare', 'Okitipupa'],
  'Osun': ['Osogbo', 'Ile-Ife', 'Ilesa', 'Ede', 'Ila-Orangun', 'Ikirun'],
  'Oyo': ['Ibadan', 'Ogbomosho', 'Oyo', 'Iseyin', 'Saki', 'Eruwa'],
  'Plateau': ['Jos', 'Bukuru', 'Pankshin', 'Shendam', 'Barkin Ladi'],
  'Rivers': ['Port Harcourt', 'Obio-Akpor', 'Bonny', 'Okrika', 'Ahoada', 'Eleme'],
  'Sokoto': ['Sokoto', 'Tambuwal', 'Wurno', 'Gwadabawa', 'Bodinga'],
  'Taraba': ['Jalingo', 'Wukari', 'Bali', 'Takum', 'Mutum Biyu'],
  'Yobe': ['Damaturu', 'Potiskum', 'Gashua', 'Nguru', 'Geidam'],
  'Zamfara': ['Gusau', 'Kaura Namoda', 'Talata Mafara', 'Anka', 'Tsafe'],
};
export const NG_STATES = Object.keys(NG_LOCATIONS);

// "Lagos State", "lagos", "Federal Capital Territory", "Abuja" -> a comparable key.
export function stateKey(s) {
  const t = String(s || '').toLowerCase().replace(/\bstate\b/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  if (t === 'fct' || t === 'abuja' || t.indexOf('federal capital') !== -1) return 'fct';
  return t;
}
// The list's own spelling of a state (so the dropdown can select it), or '' when it is not a Nigerian state.
export function canonicalState(s) {
  const k = stateKey(s);
  return NG_STATES.find(function (n) { return stateKey(n) === k; }) || '';
}
// Which state a city belongs to, when a provider left the state blank.
export function stateOfCity(city) {
  const c = String(city || '').trim().toLowerCase();
  if (!c) return '';
  return NG_STATES.find(function (st) { return NG_LOCATIONS[st].some(function (x) { return x.toLowerCase() === c; }); }) || '';
}

// Where to centre the map when a state is chosen (the state capital).
export const STATE_CENTERS = {
  'Abia': [5.5265, 7.4906], 'Adamawa': [9.2035, 12.4954], 'Akwa Ibom': [5.0377, 7.9128], 'Anambra': [6.2104, 7.0741], 'Bauchi': [10.3158, 9.8442], 'Bayelsa': [4.9267, 6.2676],
  'Benue': [7.7337, 8.5214], 'Borno': [11.8333, 13.15], 'Cross River': [4.9757, 8.3417], 'Delta': [6.1985, 6.7337], 'Ebonyi': [6.3249, 8.1137], 'Edo': [6.335, 5.6037],
  'Ekiti': [7.6211, 5.2214], 'Enugu': [6.4584, 7.5464], 'FCT': [9.0765, 7.3986], 'Gombe': [10.2897, 11.1673], 'Imo': [5.4836, 7.0333], 'Jigawa': [11.7561, 9.3388],
  'Kaduna': [10.5105, 7.4165], 'Kano': [12.0022, 8.5919], 'Katsina': [12.9908, 7.6018], 'Kebbi': [12.4539, 4.1975], 'Kogi': [7.8023, 6.7333], 'Kwara': [8.4966, 4.5421],
  'Lagos': [6.5244, 3.3792], 'Nasarawa': [8.4939, 8.5153], 'Niger': [9.6139, 6.5569], 'Ogun': [7.1475, 3.3619], 'Ondo': [7.2526, 5.1931], 'Osun': [7.7827, 4.5418],
  'Oyo': [7.3775, 3.947], 'Plateau': [9.8965, 8.8583], 'Rivers': [4.8156, 7.0498], 'Sokoto': [13.0059, 5.2476], 'Taraba': [8.8937, 11.3596], 'Yobe': [11.7469, 11.9608], 'Zamfara': [12.1704, 6.6641],
};
