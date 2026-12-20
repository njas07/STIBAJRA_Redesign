// Kalender bulan: https://www.kalenderbali.online/purnama-tilem/2026 dan /2027
const baliDates = (() => {
  const events = [];
  function add(title,color,date) {
    events.push({date,title,color,kind:'bali',start:''});
  }
  function lunar(year,dates,firstFull) {
    dates.split(' ').forEach((md,i) => {
      const full = (i % 2 === 0) === firstFull;
      add(full?'Purnama':'Tilem',full?'#e7b638':'#9982ec',year+'-'+md);
    });
  }
  lunar(2026,'01-03 01-18 02-02 02-16 03-03 03-18 04-02 04-16 05-01 05-16 05-31 06-14 06-29 07-14 07-29 08-12 08-27 09-11 09-26 10-11 10-25 11-09 11-24 12-09 12-23',true);
  lunar(2027,'01-07 01-22 02-06 02-20 03-07 03-22 04-06 04-20 05-05 05-20 06-04 06-19 07-03 07-18 08-02 08-17 08-31 09-15 09-30 10-15 10-29 11-13 11-28 12-13 12-28',false);
  // Pawukon 210 hari, Kajeng Kliwon 15 hari.
  function repeat(title,color,first,days = 210) {
    const d = new Date('2026-'+first+'T00:00:00Z');
    while (d.getUTCFullYear() <= 2027) {
      add(title,color,d.toISOString().slice(0,10));
      d.setUTCDate(d.getUTCDate()+days);
    }
  }
  repeat('Kajeng Kliwon','#20b4b0','01-13',15);
  repeat('Galungan','#cf5187','06-17');
  repeat('Kuningan','#5296ed','06-27');
  const other = '#65ad63';
  repeat('Saraswati',other,'04-04');
  repeat('Banyu Pinaruh',other,'04-05');
  repeat('Pagerwesi',other,'04-08');
  repeat('Tumpek Landep',other,'04-18');
  repeat('Penampahan Galungan',other,'06-16');
  repeat('Umanis Galungan',other,'06-18');
  repeat('Penampahan Kuningan',other,'06-26');
  for (const date of ['2026-01-17','2027-01-06']) add('Siwaratri',other,date);
  for (const date of ['2026-03-18','2027-03-07']) add('Tawur Kesanga',other,date);
  for (const date of ['2026-03-20','2027-03-09']) add('Ngembak Geni',other,date);
  return events;
})();
