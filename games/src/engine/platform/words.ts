export type Lang = 'en' | 'bn'
export type Words = Record<Lang, string>
export const words = (en: string, bn: string): Words => ({ en, bn })
export const ui = {
  scroller: words('The Night Walk', 'রাতের পথ'), openworld: words('Open World', 'মুক্ত দুনিয়া'),
  play: words('Walk', 'হাঁটি'), explore: words('Explore', 'ঘুরে দেখি'), book: words('Notebook', 'খাতা'),
  pause: words('Pause', 'বিরতি'), settings: words('Settings', 'সেটিংস'), resume: words('Resume', 'ফিরে যাই'),
  home: words('Title', 'প্রথম পাতা'), original: words('Original', 'মূল খেলা'), credits: words('Credits', 'কৃতজ্ঞতা'),
  save: words('Save', 'সংরক্ষণ'), load: words('Load', 'খুলি'), saves: words('Saved games', 'জমানো খেলা'),
  photo: words('Photo mode', 'ছবি তুলি'), export: words('Export', 'ডাউনলোড'), import: words('Import', 'আমদানি'),
  failed: words('Could not open this save.', 'এই সেভটি খোলা যায়নি।'),
  saved: words('Saved', 'সংরক্ষিত'), full: words('Full screen', 'পূর্ণ পর্দা'), left: words('Left handed', 'বাঁ হাতে'),
  touch: words('Classic arrows', 'তীর চিহ্ন'), haptic: words('Vibration', 'কম্পন'), size: words('Button size', 'বোতামের মাপ'),
  motion: words('Reduce motion', 'কম নড়াচড়া'), cap: words('Resolution', 'রেজোলিউশন'),
  tier: words('Quality', 'মান'), phone: words('Phone', 'ফোন'), laptop: words('Laptop', 'ল্যাপটপ'),
  jump: words('Jump', 'লাফ'), use: words('Use', 'নিই'), act: words('Swing', 'দোলাই'), run: words('Run', 'দৌড়'),
  bell: words('Bell', 'ঘণ্টা'), drop: words('Put down', 'রাখি'), back: words('Back', 'ফিরি'),
  language: words('বাংলা','English'), tune: words('Tune', 'বদলাই'), editor: words('Editor', 'সম্পাদক'),
  help: words('Controls','নিয়ন্ত্রণ'), map: words('Map','মানচিত্র'), sound: words('Sound', 'শব্দ'),
  effects: words('Effects', 'আবহ'), music: words('Music', 'সংগীত'), all: words('Master', 'সব শব্দ'),
  close: words('Close', 'বন্ধ করি'), next: words('Continue','এগিয়ে যাই'), auto: words('Auto', 'স্বয়ংক্রিয়'),
  info: words('Lanterns of Bengal  ·  Tanzir', 'বাংলার লণ্ঠন  ·  তানজির'),
  disclosure: words('Made with AI assistance. The game combines hand-coded scenery with AI-generated artwork and music made in Suno. Sound effects and field recordings are open-licensed.',
    'এআই-এর সহায়তায় তৈরি। দৃশ্যগুলো কোডে আঁকা, কিছু ছবি এআই দিয়ে আর সংগীত সুনোতে তৈরি। শব্দ আর পরিবেশের রেকর্ডিং উন্মুক্ত লাইসেন্সের।'),
  fonts: words('Doto · Intel One Mono · Baloo Da 2 · Hind Siliguri · Inter · Space Grotesk', 'ডটো · ইন্টেল ওয়ান মোনো · বালু দা ২ · হিন্দ শিলিগুড়ি · ইন্টার · স্পেস গ্রোটেস্ক'),
  landscape: words('Turn sideways for a wider view', 'আরও দেখতে ফোনটি কাত করুন'),
}
