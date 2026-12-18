/* config.js — jedyne miejsce z zakresami, wartościami domyślnymi, okresami promocyjnymi i kontaktem.
   Po zmianie zapisz plik (commit) — Cloudflare Pages opublikuje nową wersję automatycznie.
   Błąd w tym pliku (brak wartości, wartość spoza zakresu) pojawi się w konsoli przeglądarki
   jako komunikat zaczynający się od "[config.js]". */
window.CONFIG = {
  // Nowa stała stopa (%): zakres suwaka, krok i wartość startowa.
  newRate:     { min: 4.50, max: 6.00,  step: 0.01, default: 5.51 },
  // Obecne oprocentowanie (%).
  currentRate: { min: 1.00, max: 11.00, step: 0.01, default: 6.61 },
  // Pozostałe saldo (PLN); step = krok suwaka.
  balance:     { min: 50000, max: 3000000, step: 1000, default: 400000 },
  // Pozostały okres (lata).
  years:       { min: 1, max: 35, step: 1, default: 6 },

  // AKTUALIZACJA KWARTALNA — okresy promocyjne.
  // Pusta tablica [] = selektor okresu i sugestia stopy są ukryte.
  // Każdy wpis to jeden okres i sugerowana dla niego stopa:
  //   periodMonths — długość okresu w miesiącach (liczba całkowita, np. 60 = 5 lat)
  //   rate         — stopa w %, musi mieścić się w zakresie newRate (min–max) powyżej
  // Wzór wpisu (uzupełnij własnymi wartościami, wpisy oddzielaj przecinkiem):
  //   promoSuggestions: [
  //     { periodMonths: <MIESIĄCE>, rate: <STOPA> },
  //     { periodMonths: <MIESIĄCE>, rate: <STOPA> }
  //   ],
  promoSuggestions: [],

  phone: "+48691500797",            // link tel:, format międzynarodowy z "+"
  whatsapp: "48691500797",          // same cyfry, format międzynarodowy, bez "+" i spacji
  email: "bartosz.trzcianowski@mfinanse.pl",
  bookingUrl: "https://mfinanse.pl/ekspert/bartosz-trzcianowski/",
  mainSiteUrl: "https://bartoszfinanse.pl/"
};
