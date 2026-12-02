const WORDS = [
  ['meat', 'meat', 'мясо', 'm__t'],
  ['potatoes', 'potatoes', 'картофель', 'p_tat_es'],
  ['biscuits', 'biscuits', 'печенье', 'b_sc_its'],
  ['milk', 'milk', 'молоко', 'm_l_'],
  ['cake', 'cake', 'торт', 'c_k_'],
  ['orange-juice', 'orange juice', 'апельсиновый сок', 'or_nge j_ice'],
  ['pasta', 'pasta', 'макароны', 'p_st_'],
  ['carrots', 'carrots', 'морковь', 'c_rr_ts'],
  ['sausages', 'sausages', 'сосиски', 's_us_ges'],
  ['rice', 'rice', 'рис', 'r_c_'],
  ['popcorn', 'popcorn', 'попкорн', 'p_pc_rn'],
  ['coke', 'Coke', 'кола', 'C_k_']
].map(([id, en, ru, mask]) => ({id, en, ru, mask}));

const MISSIONS = [
  { title: 'Picture Match', scene: 'cold', room: 'Cold room', guide: 'bob', icon: 'banana' },
  { title: 'Food Conveyor', scene: 'conveyor', room: 'Sorting hall', guide: 'kevin', icon: 'empty', tip: 'Pick an English word. Then pick its pair.' },
  { title: 'Fix the Labels', scene: 'labels', room: 'Label workshop', guide: 'stuart', icon: 'printer', tip: 'Type the missing letters.' },
  { title: 'Pack the Lunchbox', scene: 'packing', room: 'Packing station', guide: 'bob', icon: 'lunchbox', tip: 'Type the whole English word.' }
];
