export type Lang = 'en' | 'hi' | 'ur';

// Three groups per language, from short to long. The Hindi words use only letters that Kruti Dev types with ordinary keys.
export const WORDS: Record<Lang, [string, string, string]> = {
  en: [
    'sun map bus cup hat tree road milk lamp bird fish rain moon star book door ship farm gold wind leaf hill king ball snow cake',
    'train river green apple mango cloud light water house chair table smile music paper plant bread sugar horse tiger window garden orange yellow market bridge summer',
    'station journey railway teacher student picture kitchen morning evening holiday village mountain elephant umbrella keyboard computer language football beautiful adventure important passenger newspaper butterfly chocolate knowledge',
  ],
  hi: [
    'घर जल फल कल नल बस आम कमल कलम नमक मटर बतख नगर शहर पवन गगन कमरा राजा नाक कान हाथ पानी माला ताला नाव चाय रात दिन तारा बाजा',
    'किताब भारत सूरज बादल बारिश तितली मछली हिरन बिजली कागज चावल दुकान मकान किसान सितारा गुलाब बाजार मौसम जंगल दोपहर समोसा खिलौना नारियल कहानी कविता दीवार मेहनत',
    'स्कूल स्टेशन हिन्दी नमस्ते शिक्षा प्रकाश इतिहास पुस्तक अध्यापक राजस्थान वैज्ञानिक व्यायाम कम्प्यूटर समाचार परिवार जन्मदिन अनुशासन पुस्तकालय सप्ताह मित्र चित्र अच्छा बच्चे प्रतियोगिता',
  ],
  ur: [
    'گھر آم پل دن رات کام نام پانی چاند پھل قلم ہوا آگ بس نمک شہر باغ پھول دریا روٹی چائے ہاتھ کان بال سڑک',
    'کتاب درخت بازار دوست سورج گاڑی بادل بارش مچھلی تتلی استاد کہانی دکان مکان کسان ستارہ جنگل موسم پرندہ دروازہ کاغذ تصویر سبزی خوشی آسمان انار گلاب',
    'اسٹیشن اسکول تعلیم تاریخ سائنس کمپیوٹر خاندان ٹیلیفون شاعری موسیقی کھلاڑی امتحان زندگی دوپہر خوبصورت مسافر سمندر روشنی پہاڑ اخبار مضمون غبارہ قدرت ہندوستان',
  ],
};

export const STATIONS: Record<Lang, string[]> = {
  en: ['Green Hill', 'River Side', 'Mango Town', 'Blue Lake', 'Old Fort', 'Rose Garden', 'Sun Valley', 'Silk Bazaar', 'Star City', 'Snow Peak', 'Lotus Bay', 'Skillence Central'],
  hi: ['हरी पहाड़ी', 'नदी किनारा', 'आम नगर', 'नीली झील', 'पुराना किला', 'गुलाब बाग', 'सूरज घाटी', 'रेशम बाजार', 'सितारा शहर', 'बर्फ चोटी', 'कमल तट', 'स्किलेंस सेंट्रल'],
  ur: ['سبز پہاڑی', 'دریا کنارہ', 'آم نگر', 'نیلی جھیل', 'پرانا قلعہ', 'گلاب باغ', 'سورج وادی', 'ریشم بازار', 'ستارہ شہر', 'برف چوٹی', 'کنول ساحل', 'اسکلینس سینٹرل'],
};
export const LAST_STATION = STATIONS.en.length;

export const TEXT: Record<Lang, { station: string; left(n: number): string; speed: string; accuracy: string; score: string; hint: string; start: string; arrived: string; stopped: string; all: string; next: string; again: string; menu: string; best: string; login: string }> = {
  en: { station: 'Station', left: n => `${n} to go`, speed: 'Speed', accuracy: 'Accuracy', score: 'Score', hint: 'Type the word to break the rock', start: 'Start', arrived: 'You reached the station!', stopped: 'The train has stopped', all: 'You finished the whole journey!', next: 'Next station', again: 'Play again', menu: 'Choose language', best: 'New best score!', login: 'Log in for the next station' },
  hi: { station: 'स्टेशन', left: n => `${n} शब्द बाकी`, speed: 'गति', accuracy: 'शुद्धता', score: 'अंक', hint: 'पत्थर तोड़ने के लिए शब्द टाइप करें', start: 'शुरू करें', arrived: 'स्टेशन आ गया!', stopped: 'ट्रेन रुक गई', all: 'पूरा सफर पूरा हुआ!', next: 'अगला स्टेशन', again: 'फिर से खेलें', menu: 'भाषा चुनें', best: 'नया सबसे अच्छा स्कोर!', login: 'आगे खेलने के लिए लॉगिन करें' },
  ur: { station: 'اسٹیشن', left: n => `${n} الفاظ باقی`, speed: 'رفتار', accuracy: 'درستگی', score: 'اسکور', hint: 'پتھر توڑنے کے لیے لفظ ٹائپ کریں', start: 'شروع کریں', arrived: 'اسٹیشن آ گیا!', stopped: 'ٹرین رک گئی', all: 'پورا سفر مکمل ہوا!', next: 'اگلا اسٹیشن', again: 'دوبارہ کھیلیں', menu: 'زبان منتخب کریں', best: 'نیا بہترین اسکور!', login: 'آگے کھیلنے کے لیے لاگ ان کریں' },
};
