/* Swim Club data: seasons, times, age groups and pricing.
   Dates, prices (KD per week) and times are sample values: edit them here. */

export type Lang = 'en' | 'ar';
export type IconName = 'snow' | 'sprout' | 'sun' | 'moon' | 'star';

export interface Period { id: 'p1' | 'p2' | 'full'; name: string; nameAr: string; start: string; end: string; weeks: number }
export interface Season { id: string; name: string; nameAr: string; year: number; icon: IconName; tint: string; ic: string; tag: string; tagAr: string; hot?: boolean; periods: Period[] }
export interface Shift { id: string; name: string; nameAr: string; days: number[]; dayLabel: string; dayLabelAr: string; time: string; icon: IconName }
export interface Group { id: string; name: string; nameAr: string; min: number; max: number; focus: string; focusAr: string; mins: number; weekly: number; color: string; pool: string; poolAr: string }

export const CLUB = { en: 'Swim Club', ar: 'نادي السباحة' };
export const CUR = { en: 'KD', ar: 'د.ك' };
/** Children per class (one age group, one time, one period). */
export const CAP = 8;

export const SEASONS: Season[] = [
  { id: 'win27', name: 'Winter', nameAr: 'شتاء', year: 2027, icon: 'snow', tint: '#E0F2FE', ic: '#0369A1', tag: 'Booking open', tagAr: 'الحجز مفتوح',
    periods: [
      { id: 'p1', name: 'Period 1', nameAr: 'الفترة الأولى', start: '2027-01-03', end: '2027-02-13', weeks: 6 },
      { id: 'p2', name: 'Period 2', nameAr: 'الفترة الثانية', start: '2027-02-14', end: '2027-03-27', weeks: 6 },
      { id: 'full', name: 'Full season', nameAr: 'الموسم كاملًا', start: '2027-01-03', end: '2027-03-27', weeks: 12 } ] },
  { id: 'spr27', name: 'Spring', nameAr: 'ربيع', year: 2027, icon: 'sprout', tint: '#DCFCE7', ic: '#15803D', tag: 'Booking open', tagAr: 'الحجز مفتوح',
    periods: [
      { id: 'p1', name: 'Period 1', nameAr: 'الفترة الأولى', start: '2027-04-04', end: '2027-05-15', weeks: 6 },
      { id: 'p2', name: 'Period 2', nameAr: 'الفترة الثانية', start: '2027-05-16', end: '2027-06-26', weeks: 6 },
      { id: 'full', name: 'Full season', nameAr: 'الموسم كاملًا', start: '2027-04-04', end: '2027-06-26', weeks: 12 } ] },
  { id: 'sum27', name: 'Summer', nameAr: 'صيف', year: 2027, icon: 'sun', tint: '#FFEDD5', ic: '#C2410C', tag: 'Early bird', tagAr: 'حجز مبكر', hot: true,
    periods: [
      { id: 'p1', name: 'July', nameAr: 'يوليو', start: '2027-07-04', end: '2027-07-31', weeks: 4 },
      { id: 'p2', name: 'August', nameAr: 'أغسطس', start: '2027-08-01', end: '2027-08-28', weeks: 4 },
      { id: 'full', name: 'Full summer', nameAr: 'الصيف كاملًا', start: '2027-07-04', end: '2027-08-28', weeks: 8 } ] },
];

export const SHIFTS: Shift[] = [
  { id: 'aft', name: 'Afternoon', nameAr: 'العصر', days: [0, 2], dayLabel: 'Sun & Tue', dayLabelAr: 'الأحد والثلاثاء', time: '16:30', icon: 'sun' },
  { id: 'eve', name: 'Evening', nameAr: 'المساء', days: [1, 3], dayLabel: 'Mon & Wed', dayLabelAr: 'الاثنين والأربعاء', time: '18:00', icon: 'moon' },
  { id: 'wkd', name: 'Weekend', nameAr: 'نهاية الأسبوع', days: [5, 6], dayLabel: 'Fri & Sat', dayLabelAr: 'الجمعة والسبت', time: '10:00', icon: 'star' },
];

export const GROUPS: Group[] = [
  { id: 'tad', name: 'Tadpoles', nameAr: 'الشراغيف', min: 3, max: 5, focus: 'Water confidence & play', focusAr: 'الثقة بالماء واللعب', mins: 30, weekly: 6, color: '#C2571A', pool: 'Learner pool', poolAr: 'مسبح التعليم' },
  { id: 'min', name: 'Minnows', nameAr: 'الأسماك الصغيرة', min: 6, max: 8, focus: 'Learn to swim', focusAr: 'تعلّم السباحة', mins: 45, weekly: 7, color: '#A16207', pool: 'Learner pool', poolAr: 'مسبح التعليم' },
  { id: 'dol', name: 'Dolphins', nameAr: 'الدلافين', min: 9, max: 12, focus: 'Strokes & technique', focusAr: 'الضربات والتقنية', mins: 45, weekly: 7.5, color: '#0E7490', pool: 'Main pool', poolAr: 'المسبح الرئيسي' },
  { id: 'sha', name: 'Sharks', nameAr: 'أسماك القرش', min: 13, max: 17, focus: 'Squad & fitness', focusAr: 'الفريق واللياقة', mins: 60, weekly: 8.5, color: '#4338CA', pool: 'Main pool', poolAr: 'المسبح الرئيسي' },
];

export const BRING = {
  en: ['Swimsuit', 'Swim cap', 'Goggles', 'Towel', 'Water bottle'],
  ar: ['ملابس السباحة', 'قبعة السباحة', 'نظارة السباحة', 'منشفة', 'قارورة ماء'],
};

/** Sample: seats already taken by other families. A real app reads these from the club's server. */
export const FULL_SAMPLE: Record<string, number> = {
  'win27|p1|aft|dol': 8, 'win27|p1|eve|min': 8, 'win27|p2|aft|tad': 8, 'spr27|p1|wkd|sha': 8, 'sum27|p1|aft|min': 8,
};

export const season = (id: string) => SEASONS.find(s => s.id === id)!;
export const group = (id: string) => GROUPS.find(g => g.id === id)!;
export const shift = (id: string) => SHIFTS.find(s => s.id === id)!;
export const periodOf = (sId: string, pId: string) => season(sId).periods.find(p => p.id === pId)!;
