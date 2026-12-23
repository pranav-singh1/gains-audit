// Every claim the app makes points here. PMIDs were checked against PubMed on 22 and 23 Dec 2026.
const pm = id => `https://pubmed.ncbi.nlm.nih.gov/${id}/`;
export const EVIDENCE = {
  volume: { cite: 'Pelland et al. 2026, Sports Medicine', url: pm(41343037), note: '67 studies. The 4, 5 to 10, 11 to 18 and 19+ lines come from the preprint of this paper.' },
  session: { cite: 'Remmert et al. 2026, Sports Medicine', url: pm(43155272), note: 'Its authors say to read the 11 set line cautiously.' },
  frequency: { cite: 'Schoenfeld et al. 2019, Journal of Sports Sciences', url: pm(30558493), note: '25 studies. A 2026 preprint agrees but rates the certainty low.' },
  failure: { cite: 'Robinson et al. 2024, Sports Medicine', url: pm(38970765), note: 'Closeness to failure was estimated from study descriptions, so the exact curve is unclear.' },
  reps: { cite: 'Lopez et al. 2021, Medicine & Science in Sports & Exercise', url: pm(33433148), note: '28 studies, all with sets taken to failure.' },
  partials: { cite: 'Wolf et al. 2025, PeerJ', url: pm(39959841), note: '30 trained lifters, 8 weeks, upper body.' },
  legcurl: { cite: 'Maeo et al. 2021, Medicine & Science in Sports & Exercise', url: pm(33009197), note: '20 healthy adults, 12 weeks.' },
  overhead: { cite: 'Maeo et al. 2023, European Journal of Sport Science', url: pm(35819335), note: '21 adults, 12 weeks.' },
  calf: { cite: 'Kinoshita et al. 2023, Frontiers in Physiology', url: pm(38156065), note: '14 untrained adults, 12 weeks.' },
  rest: { cite: 'Singer et al. 2024, Frontiers in Sports and Active Living', url: pm(39205815), note: '9 studies, only 3 with trained lifters.' },
  protein: { cite: 'Morton et al. 2018, British Journal of Sports Medicine', url: pm(28698222), note: '49 studies, 1,863 people.' },
  overlap: { cite: 'Kassiano et al. 2022, Journal of Strength and Conditioning Research', url: pm(35438660), note: '8 studies, 241 young men. Some planned variety helped. Swapping exercises constantly may not.' },
  pressfly: { cite: "Dell'Avanzi et al. 2026, Journal of Strength and Conditioning Research", url: pm(43044059), note: '26 trained men, 10 weeks. Dumbbell press and dumbbell fly grew the chest about the same.' },
  incline: { cite: 'Chaves et al. 2020, International Journal of Exercise Science', url: pm(32922646), note: '47 untrained men, 8 weeks. Incline grew the upper chest more at one of three spots measured.' },
  pressing: { cite: 'Brandão et al. 2020, Journal of Strength and Conditioning Research', url: pm(32149887), note: '43 young men. Bench press grew the lateral head more, lying triceps presses grew the long head more.' },
  reserve: { cite: 'Refalo et al. 2024, Journal of Sports Sciences', url: pm(38393985), note: '18 trained lifters, 8 weeks, legs only. Stopping 1 to 2 reps short matched going to failure.' },
  onesets: { cite: 'Hermann et al. 2025, Medicine & Science in Sports & Exercise', url: pm(40249908), note: '42 trained lifters doing one set per exercise. Failure may have had a small edge.' },
  recovery: { cite: 'Sousa et al. 2024, Journal of Human Kinetics', url: pm(38689583), note: 'Review of 24 studies. Training to failure may lengthen recovery.' },
  surplus: { cite: 'Helms et al. 2023, Sports Medicine Open', url: pm(37914977), note: 'Only 17 trained lifters finished. Gaining weight faster mostly added fat.' },
  deficit: { cite: 'Murphy and Koehler 2022, Scandinavian Journal of Medicine & Science in Sports', url: pm(34623696), note: 'Lean mass gains were smaller in a calorie deficit. Strength gains were similar.' },
};
