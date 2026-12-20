// SKB 3 Menteri 2026 dan 2027, serta hasil sidang isbat Kemenag 2026.
// https://www.setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2026
// https://www2.kemenkopmk.go.id/sites/default/files/pengumuman/2026-09/SKB%20Libur%20Nasional%20dan%20Cuti%20Bersama%20Tahun%202027.pdf
// https://bimasislam.kemenag.go.id/artikel/pemerintah-tetapkan-1-ramadan-1447-h-jatuh-pada-kamis-19-februari-2026
const nationalDates = [
  // Nama, tanggal libur, tanggal cuti bersama
  ['Tahun Baru Masehi','2026-01-01 2027-01-01'],
  ['Isra Mikraj Nabi Muhammad','2026-01-16 2027-01-05 2027-12-26'],
  ['Tahun Baru Imlek','2026-02-17 2027-02-06','2026-02-16 2027-02-05'],
  ['Hari Suci Nyepi','2026-03-19 2027-03-08','2026-03-18'],
  ['Idulfitri','2026-03-21 2026-03-22 2027-03-10 2027-03-11','2026-03-20 2026-03-23 2026-03-24 2027-03-09 2027-03-12 2027-03-15'],
  ['Wafat Yesus Kristus','2026-04-03 2027-03-26','2027-03-25'],
  ['Paskah','2026-04-05 2027-03-28'],
  ['Hari Buruh Internasional','2026-05-01 2027-05-01'],
  ['Kenaikan Yesus Kristus','2026-05-14 2027-05-06','2026-05-15'],
  ['Iduladha','2026-05-27 2027-05-17','2026-05-28 2027-05-18'],
  ['Hari Raya Waisak','2026-05-31 2027-05-20','2027-05-19'],
  ['Hari Lahir Pancasila','2026-06-01 2027-06-01'],
  ['Tahun Baru Islam','2026-06-16 2027-06-06'],
  ['Hari Kemerdekaan Indonesia','2026-08-17 2027-08-17'],
  ['Maulid Nabi Muhammad','2026-08-25 2027-08-15'],
  ['Hari Natal','2026-12-25 2027-12-25','2026-12-24 2027-12-24']
].flatMap(([title, holidays, leave]) => {
  const entries = (dates,kind,color) => dates.split(' ').map(date => ({
    date, title, kind, color, start:'', bali:title === 'Hari Suci Nyepi'
  }));
  return entries(holidays,'holiday','#df6169').concat(leave ? entries(leave,'leave','#d28a42') : []);
});
nationalDates.push({date:'2026-02-19',title:'Awal Ramadan 1447 H',kind:'observance',color:'#489d91',start:''});
