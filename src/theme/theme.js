export const COLORS = {
  green: '#138A63',
  red: '#E5484D',
  blue: '#2E92E4',
};

const lightSemantic = {
  text: '#182431',
  muted: '#566574',
  positive: '#176B45',
  negative: '#B4232F',
};

const darkSemantic = {
  text: '#F0F4F8',
  muted: '#BBC7D2',
  positive: '#64D6A4',
  negative: '#FF8A91',
};

function palette(mode, colors) {
  return {
    ...(mode === 'dark' ? darkSemantic : lightSemantic),
    ...colors,
  };
}

function defineTheme(id, name, light, dark) {
  return {
    id,
    name,
    light: palette('light', light),
    dark: palette('dark', dark),
  };
}

export const THEME_PRESETS = [
  defineTheme('ocean', 'Ocean',
    { bg: '#F0F6FA', card: '#FFFFFF', soft: '#E2EDF3', border: '#D3E0E8', accent: '#155E93' },
    { bg: '#0B1C28', card: '#152B39', soft: '#203B4D', border: '#2B495B', accent: '#7AC8F3' }),
  defineTheme('indigo', 'Indigo',
    { bg: '#F3F2FA', card: '#FFFFFF', soft: '#E9E7F4', border: '#DCD9EB', accent: '#494095' },
    { bg: '#171426', card: '#221E36', soft: '#302A49', border: '#403957', accent: '#B2A5FF' }),
  defineTheme('forest', 'Forest',
    { bg: '#F1F7F2', card: '#FFFFFF', soft: '#E3EEE5', border: '#D4E2D7', accent: '#21623B' },
    { bg: '#102117', card: '#1A3022', soft: '#274331', border: '#355540', accent: '#80DFA1' }),
  defineTheme('rose', 'Rose',
    { bg: '#FBF2F4', card: '#FFFFFF', soft: '#F3E4E8', border: '#EAD5DC', accent: '#A12F52' },
    { bg: '#28151D', card: '#39202B', soft: '#4A2B38', border: '#5B3746', accent: '#FF9CB4' }),
  defineTheme('amber', 'Amber',
    { bg: '#FAF5EB', card: '#FFFFFF', soft: '#F0E7D5', border: '#E4D8C0', accent: '#805000' },
    { bg: '#251D10', card: '#352A18', soft: '#493A22', border: '#5B4A2D', accent: '#FFD27D' }),
  defineTheme('violet', 'Violet',
    { bg: '#F5F1FA', card: '#FFFFFF', soft: '#ECE4F4', border: '#DED2EB', accent: '#683D91' },
    { bg: '#21172B', card: '#30213D', soft: '#42304F', border: '#554064', accent: '#D3A3FF' }),
  defineTheme('mint', 'Mint',
    { bg: '#EEF7F5', card: '#FFFFFF', soft: '#E0EFEB', border: '#CFE3DD', accent: '#006B61' },
    { bg: '#10221F', card: '#1A332F', soft: '#274740', border: '#365A51', accent: '#79E0D1' }),
  defineTheme('slate', 'Slate',
    { bg: '#F1F4F7', card: '#FFFFFF', soft: '#E5EAF0', border: '#D7DEE6', accent: '#46566A' },
    { bg: '#151B22', card: '#222B35', soft: '#303B47', border: '#414E5B', accent: '#B1C7E0' }),
  defineTheme('coral', 'Coral',
    { bg: '#FCF2EF', card: '#FFFFFF', soft: '#F4E4DE', border: '#EBD5CC', accent: '#A33A29' },
    { bg: '#291813', card: '#3A241E', soft: '#4D3028', border: '#603D33', accent: '#FFA28A' }),
  defineTheme('plum', 'Plum',
    { bg: '#F8F1F6', card: '#FFFFFF', soft: '#EFE3EC', border: '#E2D2DF', accent: '#793967' },
    { bg: '#241722', card: '#342330', soft: '#473044', border: '#59405A', accent: '#E7A5D7' }),
  defineTheme('arctic', 'Arctic',
    { bg: '#EEF7FA', card: '#FFFFFF', soft: '#E0EFF4', border: '#CFE3EA', accent: '#006884' },
    { bg: '#102129', card: '#1A303A', soft: '#27434F', border: '#365765', accent: '#8DE2F4' }),
  defineTheme('midnight', 'Midnight',
    { bg: '#F1F3F9', card: '#FFFFFF', soft: '#E4E8F2', border: '#D4DBE9', accent: '#3F508F' },
    { bg: '#161A2A', card: '#22283C', soft: '#303750', border: '#414A66', accent: '#A6B8FF' }),
  defineTheme('amoled','AMOLED',
    { bg:'#FAFAFA',card:'#FFFFFF',soft:'#EEEEEE',border:'#CCCCCC',accent:'#374596' },
    { bg:'#000000',card:'#101010',soft:'#202020',border:'#363636',accent:'#A8BBFF' }),
  defineTheme('classic', 'Classic',
    { bg:'#F1F3F6', card:'#FFFFFE', text:'#171A2B', muted:'#606574', soft:'#E3E7ED', border:'#E5E8ED', accent:'#1664A4', positive:'#10724F', negative:'#BF303A' },
    { bg:'#0F111A', card:'#1B1E2B', text:'#F1F2F8', muted:'#A3A8B4', soft:'#2B2F40', border:'#303442', accent:'#65B7FF', positive:'#48C897', negative:'#FF7278' }),
];

export const THEMES = {
  light: THEME_PRESETS[0].light,
  dark: THEME_PRESETS[0].dark,
};
