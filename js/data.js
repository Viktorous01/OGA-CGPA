// ─── GRADE POINTS ───
const GP = { A: 5, B: 4, C: 3, D: 2, E: 1, F: 0 };

// ─── LEVEL PILL CSS CLASSES ───
const PILL_CLASS = {
  100: 'pill-100',
  200: 'pill-200',
  300: 'pill-300',
  400: 'pill-400',
  500: 'pill-500',
};

// ─── DEGREE CLASS COLORS ───
const CLASS_COLORS = {
  'First Class':      { color: '#9B93FF', bg: 'rgba(108,99,255,0.12)',  border: 'rgba(108,99,255,0.25)' },
  '2nd Class Upper':  { color: '#22C97A', bg: 'rgba(34,201,122,0.12)', border: 'rgba(34,201,122,0.25)' },
  '2nd Class Lower':  { color: '#4DA6FF', bg: 'rgba(77,166,255,0.12)', border: 'rgba(77,166,255,0.25)' },
  'Third Class':      { color: '#F5A623', bg: 'rgba(245,166,35,0.12)', border: 'rgba(245,166,35,0.25)' },
  'Pass':             { color: '#FF9F43', bg: 'rgba(255,159,67,0.12)', border: 'rgba(255,159,67,0.25)' },
  'Fail':             { color: '#FF5A5A', bg: 'rgba(255,90,90,0.12)',  border: 'rgba(255,90,90,0.25)'  },
};

// ─── STATE ───
let levels = [];
let _uid = 0;

function uid() {
  return 'c' + (++_uid);
}
